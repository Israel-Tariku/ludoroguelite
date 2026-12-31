import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

const backToMenu = () => {
  sessionStorage.removeItem('ludo-session'); // otherwise a refresh rejoins the room
  window.location.reload();
};

export function LeaveButton() {
  const socket = useGameStore(s => s.socket);
  const roomCode = useGameStore(s => s.roomCode);
  const playerId = useGameStore(s => s.playerId);

  useEffect(() => {
    if (!socket) return;
    const closed = () => { window.alert('The host ended the game.'); backToMenu(); };
    const aborted = () => {
      useGameStore.setState({
        state: null, lastRoll: null, lastMove: null, cardOffer: null, pendingTarget: null,
        rollChoice: null, bonusPending: null, gameOver: null,
      });
      window.alert('Everyone else left. You are back in the waiting room.');
    };
    const kicked = () => { window.alert('አስተናጋጁ ከጨዋታው አስወጥቶሃል።'); backToMenu(); };
    socket.on('room:kicked', kicked);
    socket.on('room:closed', closed);
    socket.on('game:aborted', aborted);
    return () => { socket.off('room:kicked', kicked); socket.off('room:closed', closed); socket.off('game:aborted', aborted); };
  }, [socket]);

  if (!roomCode) return null;

  const leave = () => {
    if (!window.confirm('Leave? If you are the host, the game ends for everyone.')) return;
    socket.emit('room:leave', { code: roomCode, playerId }, backToMenu);
  };

  return (
    <button
      onClick={leave}
      style={{
        position: 'fixed', top: 14, right: 60, zIndex: 1200, padding: '8px 14px', borderRadius: 8,
        border: '1px solid #e57373', background: '#2a2a40', color: '#fff', cursor: 'pointer',
      }}
    >
      ← Leave
    </button>
  );
}
