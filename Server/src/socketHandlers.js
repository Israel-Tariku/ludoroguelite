// Server/src/socketHandlers.js — event wiring
import { createRoom, joinRoom, startGame, getRoom, deleteRoom } from './rooms.js';
import {
  rollDice,
  chooseRoll,
  moveToken,
  applyBonusStep,
  resolveCardOffer,
  resolveCardTarget,
  getLegalMoves,
  removePlayer,
} from './game/engine.js';

export function attachSocketHandlers(io, socket) {
  socket.on('room:create', ({ name, character }, ack) => {
    const { code, playerId } = createRoom(name, character);
    const room = getRoom(code);
    room.players[0].socketId = socket.id;
    socket.join(code);
    ack?.({ code, playerId, players: room.players });
  });

  // pass-and-play: every seat belongs to this one connection
  socket.on('room:createLocal', ({ names } = {}, ack) => {
    if (!Array.isArray(names) || names.length < 2 || names.length > 4) return;
    const { code, playerId } = createRoom(String(names[0]), 'vanguard');
    for (const name of names.slice(1)) joinRoom(code, String(name), 'vanguard');
    const room = getRoom(code);
    room.players.forEach(p => { p.socketId = socket.id; });
    socket.join(code);
    ack?.({ code, playerId, players: room.players });
  });

  socket.on('room:join', ({ code, name, character }, ack) => {
    const res = joinRoom(code, name, character);
    if (res.error) return ack?.({ error: res.error });
    const room = getRoom(code);
    const player = room.players[room.players.length - 1];
    player.socketId = socket.id;
    socket.join(code);
    io.to(code).emit('room:players', room.players);
    ack?.({ code, playerId: player.id, players: room.players });
  });

  socket.on('room:rejoin', ({ code, playerId } = {}, ack) => {
    const room = getRoom(code);
    const player = room?.players.find(p => p.id === playerId);
    if (!player) return ack?.({ error: 'ROOM_NOT_FOUND' });
    player.socketId = socket.id;
    socket.join(code);
    ack?.({ code, playerId, players: room.players });

    const s = room.state;
    if (!s) return;
    socket.emit('game:state', s);
    const { currentPlayerId, diceValue } = s.turn;
    if (diceValue !== null && !s.cardOffer && !s.pendingTarget && !s.pendingBonusStep) {
      socket.emit('turn:rolled', {
        playerId: currentPlayerId,
        rolled: diceValue,
        legalMoves: getLegalMoves(s, currentPlayerId, diceValue),
      });
    }
    if (s.winnerId) {
      const winner = room.players.find(p => p.id === s.winnerId);
      socket.emit('game:over', { winnerId: s.winnerId, winnerName: winner?.name });
    }
  });

  // player ids are visible to everyone, so also check the connection
  const ownsSeat = (room, id) => room.players.some(p => p.id === id && p.socketId === socket.id);

  const removeFromRoom = (room, code, playerId) => {
    room.players = room.players.filter(p => p.id !== playerId);
    io.to(code).emit('room:players', room.players);
    if (room.state) {
      removePlayer(room.state, playerId);
      if (room.state.players.length < 2 && !room.state.winnerId) {
        room.state = null;
        io.to(code).emit('game:aborted');
      } else {
        io.to(code).emit('game:state', room.state);
      }
    }
  };

  socket.on('room:kick', ({ code, playerId, targetId } = {}) => {
    const room = getRoom(code);
    if (!room || playerId !== room.hostId || targetId === room.hostId || !ownsSeat(room, playerId)) return;
    const target = room.players.find(p => p.id === targetId);
    if (!target) return;
    io.to(target.socketId).emit('room:kicked');
    io.in(target.socketId).socketsLeave(code);
    removeFromRoom(room, code, targetId);
  });

  socket.on('room:leave', ({ code, playerId } = {}, ack) => {
    const room = getRoom(code);
    if (!room || !ownsSeat(room, playerId)) return ack?.({ ok: true });
    socket.leave(code);

    if (playerId === room.hostId) {
      io.to(code).emit('room:closed');
      io.in(code).socketsLeave(code);
      deleteRoom(code);
      return ack?.({ ok: true });
    }

    removeFromRoom(room, code, playerId);
    ack?.({ ok: true });
  });

  socket.on('game:start', ({ code }, ack) => {
    const res = startGame(code);
    if (res.error) return ack?.({ error: res.error });
    io.to(code).emit('game:state', res.state);
    ack?.({ ok: true });
  });

  socket.on('turn:roll', ({ code, playerId }) => {
    const room = getRoom(code);
    if (!room?.state) return;
    const result = rollDice(room.state, playerId);
    if (result.error) {
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    if (result.rollChoice) {
      io.to(code).emit('turn:rollChoice', {
        playerId,
        diceA: result.rollChoice.diceA,
        diceB: result.rollChoice.diceB,
      });
      return;
    }

    io.to(code).emit('turn:rolled', {
      playerId,
      rolled: result.rolled,
      legalMoves: result.moves || [],
      forfeit: result.forfeit || false,
      noMoves: result.noMoves || false,
      skipped: result.skipped || false,
      bonusRoll: result.bonusRoll || false,
      nextPlayerId: result.nextPlayerId,
    });
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });

  socket.on('roll:choose', ({ code, playerId, chosen }) => {
    const room = getRoom(code);
    if (!room?.state) return;
    const result = chooseRoll(room.state, playerId, chosen);
    if (result.error) {
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    io.to(code).emit('turn:rolled', {
      playerId,
      rolled: result.rolled,
      legalMoves: result.moves || [],
      forfeit: result.forfeit || false,
      noMoves: result.noMoves || false,
      bonusRoll: result.bonusRoll || false,
      nextPlayerId: result.nextPlayerId,
    });
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });

  socket.on('turn:move', ({ code, playerId, tokenId }) => {
    const room = getRoom(code);
    if (!room?.state) return;
    const result = moveToken(room.state, playerId, tokenId);
    if (result.error) {
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    io.to(code).emit('turn:moved', result.moved);
    if (result.cardOffer) io.to(code).emit('card:offer', result.cardOffer);
    if (result.bonusPending) io.to(code).emit('bonus:pending', result.bonusPending);
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });

  socket.on('bonus:step', ({ code, playerId, tokenId }) => {
    const room = getRoom(code);
    if (!room?.state) return;
    const result = applyBonusStep(room.state, playerId, tokenId);
    if (result.error) {
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    io.to(code).emit('turn:moved', result.moved);
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });

  socket.on('card:pick', ({ code, playerId, cardId }) => {
    const room = getRoom(code);
    if (!room?.state) return;
    const result = resolveCardOffer(room.state, playerId, cardId);
    if (result.error) {
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    if (result.pendingTarget) {
      io.to(code).emit('card:targetRequest', result.pendingTarget);
      return;
    }

    io.to(code).emit('card:resolved', result.resolved);
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });

  socket.on('card:target', ({ code, playerId, targetId }) => {
    const room = getRoom(code);
    if (!room?.state) return;
    const result = resolveCardTarget(room.state, playerId, targetId);
    if (result.error) {
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    io.to(code).emit('card:resolved', result.resolved);
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });
}