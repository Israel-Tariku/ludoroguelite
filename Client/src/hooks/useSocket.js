// Client/src/hooks/useSocket.js
import { io } from 'socket.io-client';
import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';
import { sfx } from '../sound';
import { HOP_MS } from '../timing';

// listens alongside the store; compares states so card-driven captures are heard too
function attachSounds(socket) {
  let prev = null;
  let wait = 0; // let the hopping finish before the result sound
  const count = (s, zone) => s.players.flatMap(p => p.tokens).filter(t => t.pos.zone === zone).length;
  socket.on('turn:rolled', (r) => { sfx.roll(); if (r.noMoves || r.forfeit) sfx.noMove(); });
  socket.on('turn:rollChoice', sfx.roll);
  socket.on('turn:moved', (m) => { wait = ((m.rolled || 4) + 1) * HOP_MS / 1000; });
  socket.on('card:offer', () => sfx.cardOffer(wait));
  socket.on('card:resolved', (r) => { if (r.card) sfx.cardPick(); });
  socket.on('game:over', sfx.win);
  socket.on('game:state', (s) => {
    if (prev) {
      if (count(s, 'base') > count(prev, 'base')) sfx.capture(wait);
      if (count(s, 'home') > count(prev, 'home')) sfx.home(wait);
      const turn = s.turn.currentPlayerId;
      if (turn !== prev.turn.currentPlayerId && !useGameStore.getState().local && turn === useGameStore.getState().playerId) sfx.yourTurn(wait);
    }
    prev = s;
    wait = 0;
  });
}

export function useSocket() {
  useEffect(() => {
    const socket = io(import.meta.env.VITE_SERVER_URL ||
      (import.meta.env.PROD ? window.location.origin : 'http://localhost:4000'), {
      transports: ['websocket', 'polling'],
    });
    const store = useGameStore.getState();

    socket.on('game:state', store.setState);
    socket.on('room:players', store.setPlayers);
    socket.on('turn:rolled', store.onRolled);
    socket.on('turn:rollChoice', store.onRollChoice);
    socket.on('turn:moved', store.onMoved);
    socket.on('card:offer', store.onCardOffer);
    socket.on('card:targetRequest', store.onCardTargetRequest);
    socket.on('card:resolved', store.onCardResolved);
    socket.on('bonus:pending', store.onBonusPending);
    socket.on('game:over', store.onGameOver);
    socket.on('error', (msg) => store.setError(msg));

    store.setSocket(socket);
    attachSounds(socket);
    socket.on('connect', () => useGameStore.getState().rejoin());
    return () => socket.disconnect();
  }, []);
}