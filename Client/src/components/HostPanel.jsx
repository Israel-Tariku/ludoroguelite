import { useT } from '../lang';
import { useState } from 'react';
import { useGameStore } from '../store/gameStore';

// host only: the room code stays visible and players can be removed at any time
export function HostPanel() {
  const t = useT();
  const socket = useGameStore(s => s.socket);
  const code = useGameStore(s => s.roomCode);
  const playerId = useGameStore(s => s.playerId);
  const players = useGameStore(s => s.players);
  const state = useGameStore(s => s.state);
  const [open, setOpen] = useState(false);

  const list = state?.players || players;
  const local = useGameStore.getState().local;
  if (local || !code || list[0]?.id !== playerId) return null;

  const kick = (p) => {
    if (window.confirm(t(`Remove ${p.name}?`, `${p.name} ይውጡ?`))) socket.emit('room:kick', { code, playerId, targetId: p.id });
  };
  const button = { borderRadius: 8, border: '1px solid var(--gold)', background: 'var(--panel2)', color: '#fff', cursor: 'pointer' };

  return (
    <div style={{ position: 'fixed', top: 60, right: 14, zIndex: 1200, textAlign: 'right' }}>
      <button onClick={() => setOpen(!open)} style={{ ...button, padding: '8px 12px' }}>
        {t('Code', 'ኮድ')}: <b style={{ color: 'var(--gold)' }}>{code}</b> {open ? '▴' : '▾'}
      </button>
      {open && (
        <div style={{ marginTop: 6, padding: 10, borderRadius: 10, background: 'var(--panel)', border: '1px solid #444', color: '#fff', minWidth: 190 }}>
          {list.slice(1).map(p => (
            <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, margin: '6px 0' }}>
              <span>{p.icon} {p.name}</span>
              <button onClick={() => kick(p)} style={{ ...button, borderColor: '#e57373' }}>{t('Kick', 'አስወጡ')}</button>
            </div>
          ))}
          {list.length < 2 && <span>{t('No other players', 'ሌላ ተጫዋች የለም')}</span>}
        </div>
      )}
    </div>
  );
}
