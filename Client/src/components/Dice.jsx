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

export function Dice({ value, rollId, onRoll, disabled, x, y }) {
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

  const active = !disabled && !rolling;
  return (
    <g
      transform={`translate(${x - 26} ${y - 26})`}
      onClick={() => active && onRoll()}
      onKeyDown={e => active && (e.key === 'Enter' || e.key === ' ') && onRoll()}
      role="button"
      tabIndex={active ? 0 : -1}
      aria-label="Roll the dice"
      style={{ cursor: active ? 'pointer' : 'default' }}
    >
      <rect
        width={52} height={52} rx={11} fill="#fff"
        stroke={active ? '#ffd700' : '#888'} strokeWidth={active ? 4 : 2}
        className={active ? 'die-ready' : undefined}
      />
      {!PIPS[face] && (
        <text x={26} y={36} textAnchor="middle" fontSize={28} fontWeight="bold" fill="#1a1a2e">{face}</text>
      )}
      {(PIPS[face] || []).map(([cx, cy], i) => (
        <circle key={i} cx={cx * 0.52} cy={cy * 0.52} r={4.6} fill="#1a1a2e" />
      ))}
    </g>
  );
}
