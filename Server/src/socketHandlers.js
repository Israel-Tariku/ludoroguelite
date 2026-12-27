// Server/src/socketHandlers.js — event wiring
import { createRoom, joinRoom, startGame, getRoom } from './rooms.js';
import { rollDice, moveToken, resolveCardOffer } from './game/engine.js';

export function attachSocketHandlers(io, socket) {
  socket.on('room:create', ({ name, character }, ack) => {
    const { code, playerId } = createRoom(name, character);
    const room = getRoom(code);
    room.players[0].socketId = socket.id;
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
    if (result.error) return socket.emit('error', result.error);

    io.to(code).emit('turn:rolled', {
      playerId,
      rolled: result.rolled,
      legalMoves: result.moves || (result.autoMove ? [result.autoMove] : []),
      autoMoveTokenId: result.autoMove?.tokenId ?? null,
      forfeit: result.forfeit || false,
      noMoves: result.noMoves || false,
      bonusRoll: result.bonusRoll || false,
      nextPlayerId: result.nextPlayerId,
    });
    io.to(code).emit('game:state', room.state);
  });

  socket.on('turn:move', ({ code, playerId, tokenId }) => {
    const room = getRoom(code);
    if (!room?.state) return;

    const result = moveToken(room.state, playerId, tokenId);
    if (result.error) {
      // If duplicate/invalid move arrives, resync client state instead of leaving it stuck
      socket.emit('game:state', room.state);
      return socket.emit('error', result.error);
    }

    io.to(code).emit('turn:moved', result.moved);
    if (result.cardOffer) {
      io.to(code).emit('card:offer', result.cardOffer);
    }
    if (result.gameOver) {
      io.to(code).emit('game:over', result.gameOver);
    }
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

    io.to(code).emit('card:resolved', result.resolved);
    if (result.gameOver) io.to(code).emit('game:over', result.gameOver);
    io.to(code).emit('game:state', room.state);
  });
}