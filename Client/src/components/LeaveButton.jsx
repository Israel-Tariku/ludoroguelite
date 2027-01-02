import { tr, useT } from '../lang';
import { useEffect } from 'react';
import { useGameStore } from '../store/gameStore';

const backToMenu = () => {
  sessionStorage.removeItem('ludo-session'); // otherwise a refresh rejoins the room
  window.location.reload();
};

export function LeaveButton() {
  const t = useT();
  const socket = useGameStore(s => s.socket);
  const roomCode = useGameStore(s => s.roomCode);
  const seatId = useGameStore(s => s.playerId);
  const local = useGameStore(s => s.local);
  const hostId = useGameStore(s => s.hostId);
  const playerId = local ? hostId : seatId;

  useEffect(() => {
    if (!socket) return;
    const closed = () => { window.alert(tr('The host ended the game.', 'አስተናጋጅ ጨዋታውን ዘግተዋል።')); backToMenu(); };
    const aborted = () => {
      useGameStore.setState({
        state: null, lastRoll: null, lastMove: null, cardOffer: null, pendingTarget: null,
        rollChoice: null, bonusPending: null, gameOver: null,
      });
      window.alert(tr('Everyone else left. You are back in the waiting room.', 'ሌሎቹ ወጥተዋል። ወደ መጠበቂያ ክፍል ተመልሰዋል።'));
    };
    const kicked = () => { window.alert(tr('The host removed you from the game.', 'ከጨዋታው በአስተናጋጅ ወጥተዋል።')); backToMenu(); };
    socket.on('room:kicked', kicked);
    socket.on('room:closed', closed);
    socket.on('game:aborted', aborted);
    return () => { socket.off('room:kicked', kicked); socket.off('room:closed', closed); socket.off('game:aborted', aborted); };
  }, [socket]);

  if (!roomCode) return null;

  const leave = () => {
    if (!window.confirm(local ? tr('End this game?', 'ጨዋታው ይዘጋ?') : tr('Leave? If you are the host, the game ends for everyone.', 'ይውጡ? አስተናጋጅ ከሆኑ ጨዋታው ለሁሉም ይዘጋል።'))) return;
    socket.emit('room:leave', { code: roomCode, playerId }, backToMenu);
  };

  return (
    <button
      onClick={leave}
      style={{
        position: 'fixed', top: 14, right: 60, zIndex: 1200, padding: '8px 14px', borderRadius: 8,
        border: '1px solid #e57373', background: 'var(--panel2)', color: '#fff', cursor: 'pointer',
      }}
    >
      ← {t('Leave', 'ይውጡ')}
    </button>
  );
}
