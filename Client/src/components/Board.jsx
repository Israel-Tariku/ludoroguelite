import { useT } from '../lang';
import { useLayoutEffect, useState, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { STAR_CELLS, START_CELL } from '@shared/constants';
import { sfx } from '../sound';
import { THEMES, useTheme } from '../theme';
import { Dice } from './Dice';
import { HOP_MS } from '../timing';

const CELL = 40;
const BOARD = CELL * 15;

const TRACK_PATH = [
  [1,6],[2,6],[3,6],[4,6],[5,6],
  [6,5],[6,4],[6,3],[6,2],[6,1],[6,0],
  [7,0],
  [8,0],[8,1],[8,2],[8,3],[8,4],[8,5],
  [9,6],[10,6],[11,6],[12,6],[13,6],[14,6],
  [14,7],
  [14,8],[13,8],[12,8],[11,8],[10,8],[9,8],
  [8,9],[8,10],[8,11],[8,12],[8,13],[8,14],
  [7,14],
  [6,14],[6,13],[6,12],[6,11],[6,10],[6,9],
  [5,8],[4,8],[3,8],[2,8],[1,8],[0,8],
  [0,7],
  [0,6],
];

const HOME_COLUMNS = {
  red:    [[1,7],[2,7],[3,7],[4,7],[5,7]],
  green:  [[7,1],[7,2],[7,3],[7,4],[7,5]],
  yellow: [[13,7],[12,7],[11,7],[10,7],[9,7]],
  blue:   [[7,13],[7,12],[7,11],[7,10],[7,9]],
};

// the chosen look; set each time the board renders (themes only change in the lobby)
let P = THEMES.classic;
let YARDS = P.yards;

const cellCenter = ([x, y]) => ({ cx: x * CELL + CELL / 2, cy: y * CELL + CELL / 2 });

function baseSlotPos(color, tokenIndex) {
  const y = YARDS[color];
  if (!y) return { cx: 7.5 * CELL, cy: 7.5 * CELL };
  return {
    cx: y.x * CELL + 1.5 * CELL + (tokenIndex % 2) * 3 * CELL,
    cy: y.y * CELL + 1.5 * CELL + Math.floor(tokenIndex / 2) * 3 * CELL,
  };
}

function homeSlotPos(color, tokenIndex) {
  const center = 7.5 * CELL;
  if (color === 'red')    return { cx: center - 18 + tokenIndex * 5, cy: center - 6 + (tokenIndex % 2) * 8 };
  if (color === 'green')  return { cx: center - 6 + (tokenIndex % 2) * 8, cy: center - 18 + tokenIndex * 5 };
  if (color === 'yellow') return { cx: center + 18 - tokenIndex * 5, cy: center + 6 - (tokenIndex % 2) * 8 };
  if (color === 'blue')   return { cx: center + 6 - (tokenIndex % 2) * 8, cy: center + 18 - tokenIndex * 5 };
  return { cx: center, cy: center };
}

function posToPoint(pos, color, tokenIndex) {
  if (!pos) return { cx: 7.5 * CELL, cy: 7.5 * CELL };
  if (pos.zone === 'base') return baseSlotPos(color, tokenIndex);
  if (pos.zone === 'track') return cellCenter(TRACK_PATH[pos.index] || [7, 7]);
  if (pos.zone === 'home_column') {
    const col = HOME_COLUMNS[color] || [];
    return cellCenter(col[pos.index] || [7, 7]);
  }
  if (pos.zone === 'home') return homeSlotPos(color, tokenIndex);
  return { cx: 7.5 * CELL, cy: 7.5 * CELL };
}

function buildPath(from, to, color, tokenIndex) {
  const points = [];
  if (!from || !to) return [posToPoint(from, color, tokenIndex), posToPoint(to, color, tokenIndex)];

  if (from.zone === 'base') {
    points.push(baseSlotPos(color, tokenIndex));
    points.push(cellCenter(TRACK_PATH[START_CELL[color]]));
    return points;
  }

  if (from.zone === 'track') {
    let idx = from.index;
    let guard = 0;
    while (guard++ < 60) {
      points.push(cellCenter(TRACK_PATH[idx]));
      if (to.zone === 'track' && idx === to.index) break;
      const distFromStart = (idx - START_CELL[color] + 52) % 52;
      if (to.zone !== 'track' && distFromStart === 50) break;
      idx = (idx + 1) % 52;
      if (distFromStart > 51) break;
    }
  }

  if (to.zone === 'home_column') {
    const col = HOME_COLUMNS[color] || [];
    const startIdx = from.zone === 'home_column' ? from.index + 1 : 0;
    for (let i = startIdx; i <= to.index; i++) {
      points.push(cellCenter(col[i] || [7, 7]));
    }
  } else if (to.zone === 'home') {
    const col = HOME_COLUMNS[color] || [];
    if (from.zone === 'home_column') points.push(cellCenter(col[from.index]));
    for (let i = from.zone === 'home_column' ? from.index + 1 : 0; i < col.length; i++) points.push(cellCenter(col[i]));
    points.push(homeSlotPos(color, tokenIndex));
  }

  const deduped = [];
  for (const p of points) {
    const last = deduped[deduped.length - 1];
    if (!last || Math.hypot(last.cx - p.cx, last.cy - p.cy) > 1) deduped.push(p);
  }
  if (deduped.length === 0) deduped.push(posToPoint(to, color, tokenIndex));
  return deduped;
}

function sharedOffset(index, total) {
  if (total <= 1) return { dx: 0, dy: 0, r: 15 };
  const angle = (index / total) * Math.PI * 2;
  const dist = total === 2 ? 8 : 9.5;
  return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, r: total === 2 ? 12 : 10.5 };
}

// squares travelled by all four balls, as a share of the whole race
function progressOf(player) {
  const steps = player.tokens.reduce((sum, { pos }) => {
    if (pos.zone === 'track') return sum + ((pos.index - START_CELL[player.color] + 52) % 52) + 1;
    if (pos.zone === 'home_column') return sum + 52 + pos.index;
    return sum + (pos.zone === 'home' ? 57 : 0);
  }, 0);
  return Math.round((100 * steps) / (4 * 57));
}

// The moving ball is its own element: the phone's graphics chip slides it, not our code
function HopLayer({ onHopping }) {
  const lastMove = useGameStore(s => s.lastMove);
  const moverRef = useRef(null);
  const ballRef = useRef(null);
  const lastUid = useRef(lastMove?._uid);

  useLayoutEffect(() => {
    if (!lastMove?._uid || lastUid.current === lastMove._uid) return;
    lastUid.current = lastMove._uid;
    const player = useGameStore.getState().state?.players.find(p => p.id === lastMove.playerId);
    if (!player) return;
    const points = buildPath(lastMove.from, lastMove.to, player.color, lastMove.tokenId);
    const mover = moverRef.current;
    const ball = ballRef.current;
    if (points.length < 2 || !mover.animate) return;

    onHopping({ playerId: player.id, tokenId: lastMove.tokenId });
    const yard = YARDS[player.color];
    ball.style.background = P.flat ? yard.c2 : `radial-gradient(circle at 35% 30%, #fff, ${yard.c1} 35%, ${yard.c2})`;
    mover.style.display = 'block';
    const px = mover.parentElement.clientWidth / BOARD;
    const half = mover.offsetWidth / 2;
    const steps = points.length - 1;
    const slide = mover.animate(
      points.map(p => ({ transform: `translate3d(${p.cx * px - half}px, ${p.cy * px - half}px, 0)` })),
      { duration: steps * HOP_MS, easing: 'linear', fill: 'forwards' },
    );
    const bounce = ball.animate(
      [
        { transform: 'translateY(0) scale(1)', easing: 'ease-out' },
        { transform: 'translateY(-65%) scale(1.12)', easing: 'ease-in' },
        { transform: 'translateY(0) scale(1)' },
      ],
      { duration: HOP_MS, iterations: steps },
    );
    const clicks = Array.from({ length: steps }, (_, i) => setTimeout(sfx.hop, (i + 1) * HOP_MS));
    const finish = () => {
      mover.style.display = 'none';
      onHopping(null);
    };
    slide.onfinish = finish;
    return () => {
      clicks.forEach(clearTimeout);
      slide.onfinish = null;
      slide.cancel();
      bounce.cancel();
      finish();
    };
  }, [lastMove]);

  return (
    <div ref={moverRef} className="hopper">
      <div ref={ballRef} />
    </div>
  );
}

function PlayerSpot({ player, isTurn, isMe }) {
  const t = useT();
  const yard = YARDS[player.color];
  const cx = (yard.x + 3) * CELL;
  const cy = (yard.y + 3) * CELL;
  const progress = progressOf(player);
  const home = player.tokens.filter(x => x.pos.zone === 'home').length;
  return (
    <g style={{ pointerEvents: 'none' }}>
      <text x={cx} y={cy - 30} textAnchor="middle" fontSize={30}>{player.icon}</text>
      <text x={cx} y={cy + 6} textAnchor="middle" fontSize={30} fontWeight="bold" fill={isTurn ? P.turn : P.text}>{progress}%</text>
      <rect x={cx - 40} y={cy + 14} width={80} height={9} rx={4.5} fill={P.bar} />
      <rect x={cx - 40} y={cy + 14} width={(80 * progress) / 100} height={9} rx={4.5} fill={yard.c2} />
      <text x={cx} y={cy + 42} textAnchor="middle" fontSize={15} fontWeight="bold" fill={P.text}>
        {player.name.slice(0, 11)}{isMe ? ' ★' : ''}
      </text>
      <text x={cx} y={cy + 60} textAnchor="middle" fontSize={14} fill={P.sub}>{t('Home', 'ገብተዋል')} {home}/4</text>
    </g>
  );
}

export function Board({ onRoll, canRoll }) {
  const themeName = useTheme(s => s.name);
  P = THEMES[themeName];
  YARDS = P.yards;
  const startColor = Object.fromEntries(Object.keys(YARDS).map(c => [START_CELL[c], YARDS[c].color]));
  const yardFill = c => (P.flat ? YARDS[c].color : `url(#yard-${c})`);
  const state = useGameStore(s => s.state);
  const playerId = useGameStore(s => s.playerId);
  const move = useGameStore(s => s.move);
  const takeBonusStep = useGameStore(s => s.takeBonusStep);
  const lastRoll = useGameStore(s => s.lastRoll);
  const bonusPending = useGameStore(s => s.bonusPending);

  const diceSettled = useGameStore(s => s.diceSettled);
  // which token is mid-hop (changes only at the start and end of a move)
  const [hopping, setHopping] = useState(null);

  if (!state) return null;

  const legalMoves = (diceSettled && lastRoll?.legalMoves) || [];
  const bonusOptions = bonusPending?.options || [];
  const myBonusPending = bonusPending?.playerId === playerId;
  const myTurn = state.turn.currentPlayerId === playerId;

  const cellGroups = {};
  for (const p of state.players) {
    for (const t of p.tokens) {
      if (t.pos.zone === 'base' || t.pos.zone === 'home') continue;
      const key =
        t.pos.zone === 'track'
          ? `track:${t.pos.index}`
          : `hcol:${p.color}:${t.pos.index}`;
      if (!cellGroups[key]) cellGroups[key] = [];
      cellGroups[key].push({ player: p, token: t });
    }
  }

  const renderToken = (p, t, cx, cy, r, canMove, canBonus, idxKey, showGlow) => (
    <g key={idxKey} visibility={hopping?.playerId === p.id && hopping?.tokenId === t.id ? 'hidden' : undefined}>
      {canMove && showGlow && (
        <circle
          cx={cx} cy={cy} r={r + 5}
          fill="none" stroke={P.ring} strokeWidth={4}
        />
      )}
      {canBonus && (
        <circle
          cx={cx} cy={cy} r={r + 5.5}
          fill="none" stroke="#00e5ff" strokeWidth={2.8} opacity={0.95}
        >
          <animate attributeName="r" values={`${r + 3};${r + 8};${r + 3}`} dur="0.9s" repeatCount="indefinite" />
        </circle>
      )}
      <circle cx={cx} cy={cy} r={r + 1.5} fill="#fff" stroke={P.flat ? P.cellStroke : 'rgba(0,0,0,0.65)'} strokeWidth={P.flat ? 2.5 : 1.3} />
      <circle
        cx={cx} cy={cy} r={canMove || canBonus ? 23 : r}
        fill="transparent"
        style={{ cursor: canMove || canBonus ? 'pointer' : 'default' }}
        onClick={() => {
          if (canBonus) return takeBonusStep(t.id);
          if (canMove) return move(t.id);
        }}
      />
      <g style={{ pointerEvents: 'none' }}>
        <circle cx={cx} cy={cy} r={r - (P.flat ? 2.5 : 0.5)} fill={P.flat ? YARDS[p.color].c2 : `url(#token-${p.color})`} />
        {P.flat && <rect x={cx - r * 0.45} y={cy - r * 0.45} width={r * 0.35} height={r * 0.35} fill="#fff" />}
      </g>
    </g>
  );

  const current = state.players.find(p => p.id === state.turn.currentPlayerId);
  const corner = current ? YARDS[current.color] : YARDS.blue;

  return (
    <div className="table">
      {/* the die sits just outside the box of whoever's turn it is */}
      <div className={`turn-bar ${corner.y ? 'bottom' : 'top'} ${corner.x ? 'right' : 'left'}`}>
        <Dice onRoll={onRoll} disabled={!canRoll} value={lastRoll?.rolled ?? state.turn.diceValue} rollId={lastRoll?.id} />
        <span className="turn-name" style={{ color: corner.c1 }}>{current?.icon} {current?.name}</span>
      </div>
      <div className="board-wrap">
      <svg
        viewBox={`0 0 ${BOARD} ${BOARD}`}
      >
        <defs>
          {Object.entries(YARDS).map(([color, y]) => (
            <radialGradient key={color} id={`yard-${color}`} cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor={y.c1} />
              <stop offset="100%" stopColor={y.c2} />
            </radialGradient>
          ))}
          {Object.entries(YARDS).map(([color, y]) => (
            <radialGradient key={`tok-${color}`} id={`token-${color}`} cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="35%" stopColor={y.c1} />
              <stop offset="100%" stopColor={y.c2} />
            </radialGradient>
          ))}
        </defs>

        <rect x={0} y={0} width={BOARD} height={BOARD} fill={P.frame} rx={P.frameRx} />

        {Object.entries(YARDS).map(([color, y]) => (
          <g key={color}>
            <rect x={y.x * CELL} y={y.y * CELL} width={6 * CELL} height={6 * CELL} fill={yardFill(color)} rx={P.flat ? 6 : 8} />
            <rect
              x={y.x * CELL + 0.75 * CELL} y={y.y * CELL + 0.75 * CELL}
              width={4.5 * CELL} height={4.5 * CELL}
              fill={P.inner} rx={P.flat ? 10 : 14} stroke={P.innerStroke} strokeWidth={P.innerStrokeW}
            />
          </g>
        ))}

        {TRACK_PATH.map((coord, i) => {
          const { cx, cy } = cellCenter(coord);
          const isStar = STAR_CELLS.includes(i);
          const isStart = startColor[i] !== undefined;
          const isTrap = state.ruleBreaks.some(rb => rb.type === 'random_safe_trap' && rb.cell === i);
          const fill = isTrap ? P.trap : isStar ? P.star : isStart ? startColor[i] : P.cell;
          return (
            <rect
              key={i}
              x={cx - CELL / 2 + 2.5} y={cy - CELL / 2 + 2.5}
              width={CELL - 5} height={CELL - 5} rx={P.cellRx}
              fill={fill}
              stroke={isStar ? P.starStroke : P.cellStroke}
              strokeWidth={P.flat ? 1.5 : isStar ? 2.2 : 1.2}
            />
          );
        })}

        {P.flat && STAR_CELLS.map(i => {
          const { cx, cy } = cellCenter(TRACK_PATH[i]);
          return (
            <path
              key={`star-${i}`}
              d={`M${cx + 0} ${cy + -13} L${cx + 4} ${cy + -4} L${cx + 13} ${cy + -3} L${cx + 6} ${cy + 3} L${cx + 8} ${cy + 12} L${cx + 0} ${cy + 7} L${cx + -8} ${cy + 12} L${cx + -6} ${cy + 3} L${cx + -13} ${cy + -3} L${cx + -4} ${cy + -4}z`}
              fill="#ff9f1c" stroke={P.cellStroke} strokeWidth={2} strokeLinejoin="round"
            />
          );
        })}

        {Object.entries(HOME_COLUMNS).map(([color, cells]) => (
          <g key={color}>
            {cells.map((coord, i) => {
              const { cx, cy } = cellCenter(coord);
              return (
                <rect
                  key={i}
                  x={cx - CELL / 2 + 2.5} y={cy - CELL / 2 + 2.5}
                  width={CELL - 5} height={CELL - 5} rx={P.cellRx}
                  fill={yardFill(color)}
                  stroke={P.flat ? P.cellStroke : 'rgba(255,255,255,0.2)'} strokeWidth={1.3}
                />
              );
            })}
          </g>
        ))}

        {/* Center triangles matching home columns: Left Red, Top Green, Right Yellow, Bottom Blue */}
        <polygon points={`${6*CELL},${6*CELL} ${6*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={yardFill('red')} stroke={P.flat ? P.cellStroke : 'none'} strokeWidth={2} />
        <polygon points={`${6*CELL},${6*CELL} ${9*CELL},${6*CELL} ${7.5*CELL},${7.5*CELL}`} fill={yardFill('green')} stroke={P.flat ? P.cellStroke : 'none'} strokeWidth={2} />
        <polygon points={`${9*CELL},${6*CELL} ${9*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={yardFill('yellow')} stroke={P.flat ? P.cellStroke : 'none'} strokeWidth={2} />
        <polygon points={`${6*CELL},${9*CELL} ${9*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={yardFill('blue')} stroke={P.flat ? P.cellStroke : 'none'} strokeWidth={2} />

        {/* Base Tokens — miniaturized */}
        {state.players.map(p => {
          if (!YARDS[p.color]) return null;
          const baseTokens = p.tokens.filter(t => t.pos.zone === 'base');
          return (
            <g key={`base-${p.id}`}>
              {baseTokens.map(t => {
                const pos = baseSlotPos(p.color, t.id);
                const canMove = myTurn && p.id === playerId && legalMoves.some(m => m.tokenId === t.id);
                const canBonus = myBonusPending && bonusOptions.some(m => m.tokenId === t.id);
                return renderToken(p, t, pos.cx, pos.cy, canMove || canBonus ? 19 : 17, canMove, canBonus, `${p.id}-base-${t.id}`, true);
              })}
            </g>
          );
        })}

        {/* Home tokens */}
        {state.players.map(p => {
          const homeTokens = p.tokens.filter(t => t.pos.zone === 'home');
          return (
            <g key={`home-${p.id}`}>
              {homeTokens.map(t => {
                const pos = homeSlotPos(p.color, t.id);
                return renderToken(p, t, pos.cx, pos.cy, 10, false, false, `${p.id}-home-${t.id}`, false);
              })}
            </g>
          );
        })}

        {/* Track & Home column tokens grouped */}
        {Object.entries(cellGroups).map(([key, group]) => {
          const first = group[0];
          const center = posToPoint(first.token.pos, first.player.color, first.token.id);
          const total = group.length;

          if (total === 1) {
            const { player: p, token: t } = first;
            const canMove = myTurn && p.id === playerId && legalMoves.some(m => m.tokenId === t.id);
            const canBonus = myBonusPending && bonusOptions.some(m => m.tokenId === t.id);
            return renderToken(p, t, center.cx, center.cy, canMove || canBonus ? 16.5 : 15, canMove, canBonus, `${p.id}-${t.id}`, true);
          }

          return (
            <g key={`stack-${key}`}>
              {group.map(({ player: p, token: t }, i) => {
                const { dx, dy, r } = sharedOffset(i, total);
                const canMove = myTurn && p.id === playerId && legalMoves.some(m => m.tokenId === t.id);
                const canBonus = myBonusPending && bonusOptions.some(m => m.tokenId === t.id);
                return renderToken(p, t, center.cx + dx, center.cy + dy, canBonus ? r + 1.5 : r, canMove, canBonus, `${p.id}-${t.id}`, false);
              })}
              <g transform={`translate(${center.cx + 11}, ${center.cy - 10})`}>
                <circle r={7} fill="#1a1a2e" stroke="var(--gold)" strokeWidth={1.5} />
                <text textAnchor="middle" dy="3" fontSize="9" fontWeight="bold" fill="var(--gold)">
                  {total}
                </text>
              </g>
            </g>
          );
        })}

        {state.players.map(p => (
          <PlayerSpot
            key={p.id}
            player={p}
            isMe={!useGameStore.getState().local && p.id === playerId}
            isTurn={p.id === state.turn.currentPlayerId}
          />
        ))}
      </svg>
      <HopLayer onHopping={setHopping} />
      </div>
    </div>
  );
}