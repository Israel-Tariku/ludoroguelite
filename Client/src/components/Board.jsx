import { useEffect, useState, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { STAR_CELLS, START_CELL } from '@shared/constants';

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

const YARDS = {
  red:    { x: 0, y: 0, color: '#e53935', c1: '#ff7b7b', c2: '#b71c1c' },
  green:  { x: 9, y: 0, color: '#43a047', c1: '#81c784', c2: '#1b5e20' },
  yellow: { x: 9, y: 9, color: '#fdd835', c1: '#fff176', c2: '#f57f17' },
  blue:   { x: 0, y: 9, color: '#1e88e5', c1: '#64b5f6', c2: '#0d47a1' },
};

const START_COLOR = {
  [START_CELL.red]:    YARDS.red.color,
  [START_CELL.green]:  YARDS.green.color,
  [START_CELL.yellow]: YARDS.yellow.color,
  [START_CELL.blue]:   YARDS.blue.color,
};

const cellCenter = ([x, y]) => ({ cx: x * CELL + CELL / 2, cy: y * CELL + CELL / 2 });

function baseSlotPos(player, tokenIndex) {
  const y = YARDS[player.color];
  if (!y) return { cx: 7.5 * CELL, cy: 7.5 * CELL };
  return {
    cx: y.x * CELL + 1.5 * CELL + (tokenIndex % 2) * 3 * CELL,
    cy: y.y * CELL + 1.5 * CELL + Math.floor(tokenIndex / 2) * 3 * CELL,
  };
}

function posToPoint(pos, color, tokenIndex) {
  if (!pos) return { cx: 7.5 * CELL, cy: 7.5 * CELL };
  if (pos.zone === 'base') {
    return baseSlotPos({ color }, tokenIndex);
  }
  if (pos.zone === 'track') return cellCenter(TRACK_PATH[pos.index] || [7, 7]);
  if (pos.zone === 'home_column') {
    const col = HOME_COLUMNS[color] || [];
    return cellCenter(col[pos.index] || [7, 7]);
  }
  return { cx: 7.5 * CELL, cy: 7.5 * CELL };
}

function buildPath(from, to, color, tokenIndex) {
  const points = [];
  if (!from || !to) return [posToPoint(from, color, tokenIndex), posToPoint(to, color, tokenIndex)];

  if (from.zone === 'base') {
    points.push(baseSlotPos({ color }, tokenIndex));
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
    const startIdx = from.zone === 'home_column' ? from.index : 0;
    for (let i = startIdx; i <= to.index; i++) {
      points.push(cellCenter(col[i] || [7, 7]));
    }
  } else if (to.zone === 'home') {
    const col = HOME_COLUMNS[color] || [];
    for (let i = 0; i < col.length; i++) points.push(cellCenter(col[i]));
    points.push({ cx: 7.5 * CELL, cy: 7.5 * CELL });
  }

  const deduped = [];
  for (const p of points) {
    const last = deduped[deduped.length - 1];
    if (!last || Math.hypot(last.cx - p.cx, last.cy - p.cy) > 1) deduped.push(p);
  }
  if (deduped.length === 0) deduped.push(posToPoint(to, color, tokenIndex));
  return deduped;
}

function stackOffset(i, total) {
  if (total <= 1) return { dx: 0, dy: 0, r: 13 };
  if (total === 2) return i === 0 ? { dx: -6, dy: -5, r: 10 } : { dx: 6, dy: 5, r: 10 };
  if (total === 3) {
    const offs = [
      { dx: -7, dy: -5, r: 9.5 },
      { dx: 7, dy: -5, r: 9.5 },
      { dx: 0, dy: 7, r: 9.5 },
    ];
    return offs[i] || offs[0];
  }
  const offs = [
    { dx: -7, dy: -7, r: 9 },
    { dx: 7, dy: -7, r: 9 },
    { dx: -7, dy: 7, r: 9 },
    { dx: 7, dy: 7, r: 9 },
  ];
  return offs[i] || offs[0];
}

export function Board() {
  const state = useGameStore(s => s.state);
  const playerId = useGameStore(s => s.playerId);
  const move = useGameStore(s => s.move);
  const lastRoll = useGameStore(s => s.lastRoll);
  const lastMove = useGameStore(s => s.lastMove);
  const diceSettled = useGameStore(s => s.diceSettled);

  const [ghost, setGhost] = useState(null);
  const autoMoveFiredRef = useRef(false);

  useEffect(() => {
    autoMoveFiredRef.current = false;
  }, [lastRoll]);

  useEffect(() => {
    if (!diceSettled) return;
    if (!lastRoll?.autoMoveTokenId) return;
    if (!state || state.turn.currentPlayerId !== playerId) return;
    if (autoMoveFiredRef.current) return;

    autoMoveFiredRef.current = true;
    const timer = setTimeout(() => move(lastRoll.autoMoveTokenId), 70);
    return () => clearTimeout(timer);
  }, [diceSettled, lastRoll, state, playerId, move]);

  useEffect(() => {
    if (!lastMove || !state) return;
    const player = state.players.find(p => p.id === lastMove.playerId);
    if (!player) return;

    const path = buildPath(lastMove.from, lastMove.to, player.color, lastMove.tokenId);
    if (path.length <= 1) return;

    const first = path[0];
    const durationPerTile = 100;
    const startTime = performance.now();

    setGhost({
      path,
      color: player.color,
      cx: first.cx,
      cy: first.cy,
      bounce: 0,
    });

    let rafId;
    const tick = (now) => {
      const elapsed = now - startTime;
      const totalSteps = path.length - 1;
      const totalDuration = totalSteps * durationPerTile;

      if (elapsed >= totalDuration) {
        setGhost(null);
        return;
      }

      const rawStep = elapsed / durationPerTile;
      const stepIdx = Math.min(Math.floor(rawStep), path.length - 2);
      const segT = rawStep - stepIdx;
      const p0 = path[stepIdx];
      const p1 = path[stepIdx + 1];

      const cx = p0.cx + (p1.cx - p0.cx) * segT;
      const arcHeight = 10;
      const hopOffset = -Math.sin(segT * Math.PI) * arcHeight;
      const cy = p0.cy + (p1.cy - p0.cy) * segT + hopOffset;

      setGhost(prev => (prev ? { ...prev, cx, cy, bounce: Math.sin(segT * Math.PI) } : null));
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      setGhost(null);
    };
  }, [lastMove, state]);

  if (!state) return null;

  const legalMoves = diceSettled ? (lastRoll?.legalMoves || []) : [];
  const myTurn = state.turn.currentPlayerId === playerId;

  // Group non-base tokens by cell for stacking
  const cellGroups = {};
  for (const p of state.players) {
    for (const t of p.tokens) {
      if (t.pos.zone === 'base') continue;
      const key =
        t.pos.zone === 'track'
          ? `track:${t.pos.index}`
          : t.pos.zone === 'home_column'
          ? `hcol:${p.color}:${t.pos.index}`
          : 'home';
      if (!cellGroups[key]) cellGroups[key] = [];
      cellGroups[key].push({ player: p, token: t });
    }
  }

  const handleTokenClick = (e, tokenId, canMove) => {
    if (!canMove) return;
    e.stopPropagation();
    move(tokenId);
  };

  const renderSingleToken = (p, t, cx, cy, r, canMove, idxKey, showGlow = true) => (
    <g key={idxKey}>
      {canMove && showGlow && (
        <circle cx={cx} cy={cy} r={r + 7} fill="none" stroke="#ffd700" strokeWidth={2.5} opacity={0.85}>
          <animate attributeName="r" values={`${r + 4};${r + 9};${r + 4}`} dur="1.1s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.9;0.25;0.9" dur="1.1s" repeatCount="indefinite" />
        </circle>
      )}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={`url(#token-${p.color})`}
        stroke={canMove ? '#ffd700' : 'rgba(0,0,0,0.65)'}
        strokeWidth={canMove ? 3 : 1.5}
        filter="url(#tokenShadow)"
        style={{ cursor: canMove ? 'pointer' : 'default', transition: 'r 0.15s ease' }}
        onClick={(e) => handleTokenClick(e, t.id, canMove)}
      />
    </g>
  );

  return (
    <div style={{ marginTop: 16, display: 'flex', justifyContent: 'center' }}>
      <svg
        viewBox={`0 0 ${BOARD} ${BOARD}`}
        style={{
          width: '100%',
          maxWidth: 600,
          borderRadius: 16,
          boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
          background: '#141425',
        }}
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
          <filter id="goldGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="tokenShadow" x="-40%" y="-40%" width="180%" height="180%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="2.5" floodColor="#000" floodOpacity="0.55" />
          </filter>
        </defs>

        <rect x={0} y={0} width={BOARD} height={BOARD} fill="#1c1c30" rx={16} />

        {Object.entries(YARDS).map(([color, y]) => (
          <g key={color}>
            <rect x={y.x * CELL} y={y.y * CELL} width={6 * CELL} height={6 * CELL} fill={`url(#yard-${color})`} rx={8} />
            <rect
              x={y.x * CELL + 0.75 * CELL} y={y.y * CELL + 0.75 * CELL}
              width={4.5 * CELL} height={4.5 * CELL}
              fill="#121220" opacity={0.88} rx={14}
              stroke="rgba(255,255,255,0.15)" strokeWidth={2}
            />
          </g>
        ))}

        {TRACK_PATH.map((coord, i) => {
          const { cx, cy } = cellCenter(coord);
          const isStar = STAR_CELLS.includes(i);
          const isStart = START_COLOR[i] !== undefined;
          const fill = isStar ? '#ffd700' : isStart ? START_COLOR[i] : '#eaeaf5';
          return (
            <rect
              key={i}
              x={cx - CELL / 2 + 2.5} y={cy - CELL / 2 + 2.5}
              width={CELL - 5} height={CELL - 5} rx={6}
              fill={fill}
              stroke={isStar ? '#b8860b' : 'rgba(0,0,0,0.25)'}
              strokeWidth={isStar ? 2.2 : 1.2}
              filter={isStar ? 'url(#goldGlow)' : undefined}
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
                  width={CELL - 5} height={CELL - 5} rx={6}
                  fill={`url(#yard-${color})`}
                  stroke="rgba(255,255,255,0.2)" strokeWidth={1.2}
                />
              );
            })}
          </g>
        ))}

        <polygon points={`${6*CELL},${6*CELL} ${9*CELL},${6*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-red)`} />
        <polygon points={`${9*CELL},${6*CELL} ${9*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-green)`} />
        <polygon points={`${9*CELL},${9*CELL} ${6*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-yellow)`} />
        <polygon points={`${6*CELL},${9*CELL} ${6*CELL},${6*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-blue)`} />

        {/* Base Tokens — click sends exact t.id */}
        {state.players.map(p => {
          const y = YARDS[p.color];
          if (!y) return null;
          const baseTokens = p.tokens.filter(t => t.pos.zone === 'base');
          return (
            <g key={`base-${p.id}`}>
              {baseTokens.map((t) => {
                const pos = baseSlotPos(p, t.id);
                const canMove = myTurn && p.id === playerId && legalMoves.some(m => m.tokenId === t.id);
                return renderSingleToken(p, t, pos.cx, pos.cy, canMove ? 15 : 13, canMove, `${p.id}-base-${t.id}`);
              })}
            </g>
          );
        })}

        {/* Track & Home tokens grouped for stacking */}
        {Object.entries(cellGroups).map(([key, group]) => {
          const first = group[0];
          const center = posToPoint(first.token.pos, first.player.color, first.token.id);
          const total = group.length;

          if (total === 1) {
            const { player: p, token: t } = first;
            const canMove = myTurn && p.id === playerId && legalMoves.some(m => m.tokenId === t.id);
            return renderSingleToken(p, t, center.cx, center.cy, canMove ? 15 : 13, canMove, `${p.id}-${t.id}`);
          }

          return (
            <g key={`stack-${key}`}>
              {group.map(({ player: p, token: t }, i) => {
                const { dx, dy, r } = stackOffset(i, total);
                const canMove = myTurn && p.id === playerId && legalMoves.some(m => m.tokenId === t.id);
                return renderSingleToken(
                  p,
                  t,
                  center.cx + dx,
                  center.cy + dy,
                  canMove ? r + 1.5 : r,
                  canMove,
                  `${p.id}-${t.id}`,
                  false
                );
              })}
              <g transform={`translate(${center.cx + 13}, ${center.cy - 12})`}>
                <circle r={8} fill="#1a1a2e" stroke="#ffd700" strokeWidth={1.6} />
                <text textAnchor="middle" dy="3.5" fontSize="10" fontWeight="bold" fill="#ffd700">
                  {total}
                </text>
              </g>
            </g>
          );
        })}

        {ghost && ghost.cx !== undefined && (
          <g style={{ pointerEvents: 'none' }}>
            <circle cx={ghost.cx} cy={ghost.cy + 5} r={13 - (ghost.bounce || 0) * 3} fill="rgba(0,0,0,0.35)" />
            <circle
              cx={ghost.cx}
              cy={ghost.cy}
              r={13 + (ghost.bounce || 0) * 1.8}
              fill={`url(#token-${ghost.color})`}
              stroke="#fff"
              strokeWidth={2.4}
              filter="url(#tokenShadow)"
            />
          </g>
        )}
      </svg>
    </div>
  );
}

// test