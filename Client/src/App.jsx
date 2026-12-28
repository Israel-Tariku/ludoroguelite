import { useEffect, useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { useGameStore } from './store/gameStore';
import { Lobby } from './components/Lobby';
import { Board } from './components/Board';
import { Dice } from './components/Dice';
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
  const canRoll = myTurn && !state.turn.diceValue && !cardOffer && !pendingTarget && !rollChoice && !gameOver;
  const winner = gameOver ? state.players.find(p => p.id === gameOver.winnerId) : null;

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
                <h2>Pick your roll (ሁለተኛ እስንፋስ)</h2>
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
                        <span>Pick {val}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <h2>Waiting for opponent to pick their roll…</h2>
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
            <h1 style={{ margin: 0, fontSize: 36 }}>🏆 አሸናፊ!</h1>
            <h2 style={{ marginTop: 12 }}>
              <span style={{ color: winner.color }}>{winner.name}</span> wins!
            </h2>
            <p style={{ opacity: 0.8, marginTop: 8 }}>
              All 4 tokens made it home.
            </p>

            <button
              onClick={() => window.location.reload()}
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
              Back to Lobby (ወደ ሎቢ ተመለስ)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
