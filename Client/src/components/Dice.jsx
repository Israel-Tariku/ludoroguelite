import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/gameStore';

const PIPS = {
  1: [[50, 50]],
  2: [[27, 27], [73, 73]],
  3: [[27, 27], [50, 50], [73, 73]],
  4: [[27, 27], [73, 27], [27, 73], [73, 73]],
  5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]],
  6: [[27, 25], [73, 25], [27, 50], [73, 50], [27, 75], [73, 75]],
};
const SPIN_MS = 320;

export function Dice({ value, rollId, onRoll, disabled }) {
  const [face, setFace] = useState(value || 1);
  const [rolling, setRolling] = useState(false);
  const setDiceSettled = useGameStore(s => s.setDiceSettled);
  const ref = useRef(null);

  useEffect(() => {
    if (!value) {
      setRolling(false);
      setDiceSettled(true);
      return;
    }
    setRolling(true);
    // the tumble is a transform animation, so it stays smooth even while the page is busy
    ref.current?.animate?.(
      [
        { transform: 'rotate(0deg) scale(1)' },
        { transform: 'rotate(200deg) scale(1.22)', offset: 0.55 },
        { transform: 'rotate(360deg) scale(1)' },
      ],
      { duration: SPIN_MS, easing: 'cubic-bezier(.3,.7,.4,1)' },
    );
    const flick = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), SPIN_MS / 4);
    const done = setTimeout(() => {
      clearInterval(flick);
      setFace(value);
      setRolling(false);
      setDiceSettled(true);
    }, SPIN_MS);
    return () => { clearInterval(flick); clearTimeout(done); };
    // re-spin on every new roll, even if the number repeats
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rollId, setDiceSettled]);

  const active = !disabled && !rolling;
  return (
    <button
      ref={ref}
      onClick={() => active && onRoll()}
      tabIndex={active ? 0 : -1}
      aria-label="Roll the dice"
      className={active ? 'die die-ready' : 'die'}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%">
        {PIPS[face]
          ? PIPS[face].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={10} fill="var(--ink)" />)
          : <text x={50} y={68} textAnchor="middle" fontSize={54} fontWeight="bold" fill="var(--ink)">{face}</text>}
      </svg>
    </button>
  );
}
