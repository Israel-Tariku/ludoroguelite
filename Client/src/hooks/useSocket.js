import { io } from 'socket.io-client';
import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

export function useSocket() {
  useEffect(() => {
    const socket = io('http://localhost:4000');
    const store = useGameStore.getState();

    socket.on('game:state', store.setState);
    socket.on('room:players', store.setPlayers);
    socket.on('turn:rolled', store.onRolled);
    socket.on('turn:moved', store.onMoved);
    socket.on('card:offer', store.onCardOffer);
    socket.on('card:resolved', store.onCardResolved);
    socket.on('game:over', store.onGameOver);
    socket.on('error', (msg) => store.setError(msg));

    store.setSocket(socket);
    return () => socket.disconnect();
  }, []);
}