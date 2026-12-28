import { useEffect, useState } from 'react';
import { useGameStore } from '../store/gameStore';

const PIPS = {
  1: [[50, 50]],
  2: [[25, 25], [75, 75]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[25, 25], [75, 25], [25, 75], [75, 75]],
  5: [[25, 25], [75, 25], [50, 50], [25, 75], [75, 75]],
  6: [[25, 25], [75, 25], [25, 50], [75, 50], [25, 75], [75, 75]],
};

export function Dice({ value, rollId, onRoll, disabled }) {
  const [face, setFace] = useState(value || 1);
  const [rolling, setRolling] = useState(false);
  const setDiceSettled = useGameStore(s => s.setDiceSettled);

  useEffect(() => {
    if (!value) {
      // value can be cleared mid-spin (fast token tap): never stay "Rolling"
      setRolling(false);
      setDiceSettled(true);
      return;
    }
    setRolling(true);
    let ticks = 0;
    const maxTicks = 4; // 4 * 45ms = 180ms spin

    const interval = setInterval(() => {
      ticks++;
      if (ticks >= maxTicks) {
        clearInterval(interval);
        setFace(value);
        setRolling(false);
        setDiceSettled(true); // unlock token glow + auto-move
      } else {
        setFace(1 + Math.floor(Math.random() * 6));
      }
    }, 45);

    return () => clearInterval(interval);
    // re-spin on every new roll, even if the number repeats
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollId, setDiceSettled]);

  const handleClick = () => {
    if (disabled || rolling) return;
    onRoll();
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 12,
          background: 'linear-gradient(145deg, #ffffff, #d8d8e8)',
          boxShadow: rolling
            ? '0 0 18px rgba(255, 215, 0, 0.7), inset 0 2px 4px rgba(255,255,255,0.8)'
            : '0 4px 12px rgba(0,0,0,0.45), inset 0 2px 4px rgba(255,255,255,0.8)',
          transform: rolling ? 'rotate(12deg) scale(1.06)' : 'rotate(0deg) scale(1)',
          transition: 'transform 0.12s ease, box-shadow 0.2s ease',
          position: 'relative',
          userSelect: 'none',
        }}
      >
        <svg viewBox="0 0 100 100" width="100%" height="100%">
          {face !== 1 && !PIPS[face] && (
            <text x="50" y="68" textAnchor="middle" fontSize="52" fontWeight="bold" fill="#1a1a2e">{face}</text>
          )}
          {(PIPS[face] || []).map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={9} fill="#1a1a2e" />
          ))}
        </svg>
      </div>

      <button
        onClick={handleClick}
        disabled={disabled || rolling}
        style={{
          padding: '10px 20px',
          fontSize: 16,
          fontWeight: 'bold',
          borderRadius: 10,
          border: 'none',
          cursor: disabled || rolling ? 'not-allowed' : 'pointer',
          background: disabled || rolling
            ? '#3a3a4a'
            : 'linear-gradient(135deg, #ffd700, #ff8c00)',
          color: disabled || rolling ? '#888' : '#1a1a1a',
          boxShadow: disabled || rolling ? 'none' : '0 4px 14px rgba(255,165,0,0.4)',
          transition: 'all 0.15s ease',
        }}
      >
        {rolling ? 'Rolling…' : 'Roll (ጣል)'}
      </button>
    </div>
  );
}