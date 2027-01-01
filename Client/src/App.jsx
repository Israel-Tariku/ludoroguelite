import { useEffect, useState, useRef } from 'react';
import { useT } from './lang';
import { isMuted, toggleMuted } from './sound';
import { useSocket } from './hooks/useSocket';
import { useGameStore } from './store/gameStore';
import { Lobby } from './components/Lobby';
import { Board } from './components/Board';
import { CardOffer } from './components/CardOffer';

const PIPS = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]],
};

function DiceFace({ value }) {
  return (
    <div style={{
      width: 56, height: 56, borderRadius: 12,
      background: 'linear-gradient(145deg, #ffffff, #d8d8e8)',
      boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
      padding: 6,
    }}>
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        {(PIPS[value] || PIPS[1]).map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={9} fill="#1a1a2e" />
        ))}
      </svg>
    </div>
  );
}

export default function App() {
  useSocket();
  const t = useT();
  const socket = useGameStore(s => s.socket);
  const state = useGameStore(s => s.state);
  const playerId = useGameStore(s => s.playerId);
  const lastRoll = useGameStore(s => s.lastRoll);
  const roll = useGameStore(s => s.roll);
  const rollChoice = useGameStore(s => s.rollChoice);
  const chooseRoll = useGameStore(s => s.chooseRoll);
  const gameOver = useGameStore(s => s.gameOver);
  const cardOffer = useGameStore(s => s.cardOffer);
  const pendingTarget = useGameStore(s => s.pendingTarget);
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(isMuted);
  const diceSettled = useGameStore(s => s.diceSettled);
  const move = useGameStore(s => s.move);
  const takeBonusStep = useGameStore(s => s.takeBonusStep);
  const bonusPending = useGameStore(s => s.bonusPending);
  const autoMoved = useRef(0);

  // auto-move: act for the player when there is no real choice to make
  useEffect(() => {
    if (!diceSettled || lastRoll?.playerId !== playerId || autoMoved.current === lastRoll.id) return;
    if (state?.turn.currentPlayerId !== playerId || state.turn.diceValue === null) return;
    const moves = lastRoll.legalMoves || [];
    // e.g. several tokens in base on a 6 are all the same move
    const distinct = new Set(moves.map(m => JSON.stringify([m.from, m.to])));
    if (distinct.size !== 1) return;
    const t = setTimeout(() => {
      autoMoved.current = lastRoll.id;
      move(moves[0].tokenId);
    }, 150);
    return () => clearTimeout(t);
  }, [diceSettled, lastRoll, state, playerId, move]);

  useEffect(() => {
    if (bonusPending?.playerId !== playerId || bonusPending.options.length !== 1) return;
    const t = setTimeout(() => takeBonusStep(bonusPending.options[0].tokenId), 300);
    return () => clearTimeout(t);
  }, [bonusPending, playerId, takeBonusStep]);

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
        <p style={{ opacity: 0.7 }}>{t('Server', 'ሰርቨር')}: {connected ? t('🟢 connected', '🟢 ተገናኝቷል') : t('🔴 disconnected', '🔴 ተቋርጧል')}</p>
        <Lobby />
      </div>
    );
  }

  const myTurn = state.turn.currentPlayerId === playerId;
  const canRoll = myTurn && !state.turn.diceValue && !cardOffer && !pendingTarget && !rollChoice && !gameOver;
  const winner = gameOver ? state.players.find(p => p.id === gameOver.winnerId) : null;

  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h1 style={{ marginTop: 0 }}>ሉዶ Roguelite</h1>
      <p>
        {t('Turn', 'ተራ')}: <b>{state.players.find(p => p.id === state.turn.currentPlayerId)?.name}</b>
        {myTurn && !useGameStore.getState().local ? t(' (your turn)', ' (የእርስዎ ተራ)') : ''}
      </p>

      <button
        onClick={() => setMuted(toggleMuted())}
        aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
        style={{ position: 'absolute', top: 16, right: 16, fontSize: 22, background: 'none', border: 'none', cursor: 'pointer' }}
      >
        {muted ? '🔇' : '🔊'}
      </button>
      <Board onRoll={roll} canRoll={canRoll} />
      <CardOffer />

      {/* Double-roll choice modal */}
      {rollChoice && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)',
          display: 'grid', placeItems: 'center', zIndex: 1050, padding: 16,
        }}>
          <div style={{
            background: '#1e1e2f', padding: 24, borderRadius: 12,
            maxWidth: 420, width: '100%', color: '#fff', textAlign: 'center',
          }}>
            {rollChoice.playerId === playerId ? (
              <>
                <h2>{t('Pick your roll', 'ዳይስ ይምረጡ')}</h2>
                <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 16 }}>
                  {['a', 'b'].map(which => {
                    const val = which === 'a' ? rollChoice.diceA : rollChoice.diceB;
                    return (
                      <button
                        key={which}
                        onClick={() => chooseRoll(which)}
                        style={{
                          padding: 12, borderRadius: 10, background: '#2a2a40',
                          border: '2px solid #ffd700', cursor: 'pointer',
                          color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                        }}
                      >
                        <DiceFace value={val} />
                        <span>{t('Pick', 'ይምረጡ')} {val}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <h2>{t('Waiting for opponent to pick their roll…', 'ዳይስ እየተመረጠ ነው…')}</h2>
            )}
          </div>
        </div>
      )}

      {/* Winner modal */}
      {gameOver && winner && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.8)',
          display: 'grid', placeItems: 'center', zIndex: 2000, padding: 16,
        }}>
          <div style={{
            background: '#1e1e2f', padding: 32, borderRadius: 16,
            maxWidth: 460, width: '100%', color: '#fff', textAlign: 'center',
            border: '3px solid #ffd700',
            boxShadow: '0 0 40px rgba(255,215,0,0.5)',
          }}>
            <h1 style={{ margin: 0, fontSize: 36 }}>🏆 {t('Winner!', 'አሸናፊ!')}</h1>
            <h2 style={{ marginTop: 12 }}>
              <span style={{ color: winner.color }}>{winner.name}</span> {t('wins!', 'አሸንፈዋል!')}
            </h2>
            <p style={{ opacity: 0.8, marginTop: 8 }}>
              {t('All 4 balls made it home.', '4ቱም ኳሶች ገብተዋል።')}
            </p>

            <button
              onClick={() => {
                // forget the finished room, or the reload would rejoin it
                sessionStorage.removeItem('ludo-session');
                window.location.reload();
              }}
              style={{
                marginTop: 20,
                padding: '12px 24px',
                fontSize: 16,
                fontWeight: 'bold',
                borderRadius: 10,
                border: 'none',
                background: 'linear-gradient(135deg, #ffd700, #ff8c00)',
                color: '#1a1a1a',
                cursor: 'pointer',
              }}
            >
              {t('Back to Lobby', 'ወደ ሎቢ ይመለሱ')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
