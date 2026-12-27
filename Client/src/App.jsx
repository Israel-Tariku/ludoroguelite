import { useEffect, useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { useGameStore } from './store/gameStore';
import { Lobby } from './components/Lobby';
import { Board } from './components/Board';
import { Dice } from './components/Dice';
import { CardOffer } from './components/CardOffer';

export default function App() {
  useSocket();
  const socket = useGameStore(s => s.socket);
  const state = useGameStore(s => s.state);
  const playerId = useGameStore(s => s.playerId);
  const lastRoll = useGameStore(s => s.lastRoll);
  const roll = useGameStore(s => s.roll);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!socket) return;
    setConnected(socket.connected);
    const onC = () => setConnected(true);
    const onD = () => setConnected(false);
    socket.on('connect', onC);
    socket.on('disconnect', onD);
    return () => { socket.off('connect', onC); socket.off('disconnect', onD); };
  }, [socket]);

  if (!state) {
    return (
      <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
        <h1 style={{ marginTop: 0 }}>ሉዶ Roguelite</h1>
        <p style={{ opacity: 0.7 }}>Server: {connected ? '🟢 connected' : '🔴 disconnected'}</p>
        <Lobby />
      </div>
    );
  }

  const myTurn = state.turn.currentPlayerId === playerId;
  const canRoll = myTurn && !state.turn.diceValue && !state.cardOffer;

  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1 style={{ marginTop: 0 }}>ሉዶ Roguelite</h1>
      <p>
        Turn: <b>{state.players.find(p => p.id === state.turn.currentPlayerId)?.name}</b>
        {myTurn ? ' (your turn)' : ''}
      </p>

      <Dice value={state.turn.diceValue || lastRoll?.rolled} onRoll={roll} disabled={!canRoll} />
      <Board />
      <CardOffer />
    </div>
  );
}