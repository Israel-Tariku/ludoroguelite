// Client/src/hooks/useSocket.js
import { io } from 'socket.io-client';
import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export function useSocket() {
  useEffect(() => {
    const socket = io(import.meta.env.VITE_SERVER_URL || 'http://localhost:4000', {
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
    socket.on('connect', () => useGameStore.getState().rejoin());
    return () => socket.disconnect();
  }, []);
}