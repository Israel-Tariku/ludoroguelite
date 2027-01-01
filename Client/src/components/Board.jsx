import { useT } from '../lang';
import { useLayoutEffect, useState, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { STAR_CELLS, START_CELL } from '@shared/constants';
import { sfx } from '../sound';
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
  if (total <= 1) return { dx: 0, dy: 0, r: 10 };
  const angle = (index / total) * Math.PI * 2;
  const dist = total === 2 ? 5.5 : 6.5;
  return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist, r: total === 2 ? 8.5 : 7.5 };
}

// Draws the moving token by editing the SVG directly, without React re-renders
function HopLayer({ onHopping }) {
  const lastMove = useGameStore(s => s.lastMove);
  const hopRef = useRef(null);
  const shadowRef = useRef(null);
  const dotRef = useRef(null);
  const lastUid = useRef(lastMove?._uid);

  useLayoutEffect(() => {
    if (!lastMove?._uid || lastUid.current === lastMove._uid) return;
    lastUid.current = lastMove._uid;
    const player = useGameStore.getState().state?.players.find(p => p.id === lastMove.playerId);
    if (!player) return;
    const points = buildPath(lastMove.from, lastMove.to, player.color, lastMove.tokenId);
    if (points.length < 2) return;

    onHopping({ playerId: player.id, tokenId: lastMove.tokenId });
    const layer = hopRef.current;
    layer.style.display = '';
    dotRef.current.setAttribute('fill', `url(#token-${player.color})`);
    const start = performance.now();
    let step = 0;
    let raf = 0;
    const finish = () => {
      layer.style.display = 'none';
      onHopping(null);
    };
    const frame = (now) => {
      const t = Math.max(0, now - start) / HOP_MS;
      const i = Math.floor(t);
      while (step < Math.min(i, points.length - 1)) { step++; sfx.hop(); }
      if (i >= points.length - 1) return finish();
      const f = t - i;
      const a = points[i];
      const b = points[i + 1];
      const lift = Math.sin(Math.PI * f) * 16;
      layer.setAttribute('transform', `translate(${a.cx + (b.cx - a.cx) * f} ${a.cy + (b.cy - a.cy) * f})`);
      dotRef.current.setAttribute('cy', -lift);
      shadowRef.current.setAttribute('rx', 10 - lift / 4);
      raf = requestAnimationFrame(frame);
    };
    frame(start);
    return () => { cancelAnimationFrame(raf); finish(); };
  }, [lastMove]);

  return (
    <g ref={hopRef} style={{ display: 'none', pointerEvents: 'none' }}>
      <ellipse ref={shadowRef} cy={9} rx={10} ry={4} fill="#000" opacity={0.35} />
      <circle ref={dotRef} r={11.5} stroke="#fff" strokeWidth={2} />
    </g>
  );
}

function PlayerSpot({ player, isTurn, isMe }) {
  const t = useT();
  const slots = [0, 1, 2, 3].map(i => baseSlotPos(player.color, i));
  const cx = slots.reduce((sum, p) => sum + p.cx, 0) / 4;
  const cy = slots.reduce((sum, p) => sum + p.cy, 0) / 4;
  const iconX = isTurn ? cx - 30 : cx;
  return (
    <g>
      <circle cx={iconX} cy={cy} r={24} fill="#fff" stroke={isTurn ? '#ffd700' : '#999'} strokeWidth={3} />
      <text x={iconX} y={cy + 10} textAnchor="middle" fontSize={28}>{player.icon}</text>
      <text x={cx} y={cy + 46} textAnchor="middle" fontSize={13} fontWeight="bold" fill="#fff">
        {player.name.slice(0, 12)}{isMe ? t(' (you)', ' (እርስዎ)') : ''}
      </text>
    </g>
  );
}

export function Board({ onRoll, canRoll }) {
  const tl = useT();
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
          cx={cx} cy={cy} r={r + 4.5}
          fill="none" stroke="#ffd700" strokeWidth={2.2} opacity={0.95}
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
      <circle
        cx={cx} cy={cy} r={r}
        fill={`url(#token-${p.color})`}
        stroke={canBonus ? '#00e5ff' : canMove ? '#ffd700' : 'rgba(0,0,0,0.65)'}
        strokeWidth={canBonus ? 3 : canMove ? 2.5 : 1.3}
        style={{ cursor: canMove || canBonus ? 'pointer' : 'default' }}
        onClick={() => {
          if (canBonus) return takeBonusStep(t.id);
          if (canMove) return move(t.id);
        }}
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
          const isTrap = state.ruleBreaks.some(rb => rb.type === 'random_safe_trap' && rb.cell === i);
          const fill = isTrap ? '#7b1fa2' : isStar ? '#ffd700' : isStart ? START_COLOR[i] : '#eaeaf5';
          return (
            <rect
              key={i}
              x={cx - CELL / 2 + 2.5} y={cy - CELL / 2 + 2.5}
              width={CELL - 5} height={CELL - 5} rx={6}
              fill={fill}
              stroke={isStar ? '#b8860b' : 'rgba(0,0,0,0.25)'}
              strokeWidth={isStar ? 2.2 : 1.2}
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

        {/* Center triangles matching home columns: Left Red, Top Green, Right Yellow, Bottom Blue */}
        <polygon points={`${6*CELL},${6*CELL} ${6*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-red)`} />
        <polygon points={`${6*CELL},${6*CELL} ${9*CELL},${6*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-green)`} />
        <polygon points={`${9*CELL},${6*CELL} ${9*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-yellow)`} />
        <polygon points={`${6*CELL},${9*CELL} ${9*CELL},${9*CELL} ${7.5*CELL},${7.5*CELL}`} fill={`url(#yard-blue)`} />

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
                return renderToken(p, t, pos.cx, pos.cy, canMove || canBonus ? 11.5 : 10, canMove, canBonus, `${p.id}-base-${t.id}`, true);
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
                return renderToken(p, t, pos.cx, pos.cy, 7.5, false, false, `${p.id}-home-${t.id}`, false);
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
            return renderToken(p, t, center.cx, center.cy, canMove || canBonus ? 11.5 : 10, canMove, canBonus, `${p.id}-${t.id}`, true);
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
                <circle r={7} fill="#1a1a2e" stroke="#ffd700" strokeWidth={1.5} />
                <text textAnchor="middle" dy="3" fontSize="9" fontWeight="bold" fill="#ffd700">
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
        {/* one die that moves with the turn, so its animation state is never lost */}
        {(() => {
          const current = state.players.find(p => p.id === state.turn.currentPlayerId);
          if (!current) return null;
          const slots = [0, 1, 2, 3].map(i => baseSlotPos(current.color, i));
          const cx = slots.reduce((sum, p) => sum + p.cx, 0) / 4;
          const cy = slots.reduce((sum, p) => sum + p.cy, 0) / 4;
          const chance = Math.round(100 * Math.min(1, 1 / 6 + 0.1 * Math.floor((current.dryRolls || 0) / 3)));
          return (
            <>
              <Dice
                x={cx + 30} y={cy} onRoll={onRoll} disabled={!canRoll}
                value={lastRoll?.rolled ?? state.turn.diceValue} rollId={lastRoll?.id}
              />
              <text x={cx} y={cy - 36} textAnchor="middle" fontSize={12} fill="#ffd700">{tl('6 chance', 'የ6 ዕድል')}: {chance}%</text>
            </>
          );
        })()}
        <style>{'@keyframes diepulse { 50% { stroke-opacity: .25; } } .die-ready { animation: diepulse .9s infinite; }'}</style>
        <HopLayer onHopping={setHopping} />
      </svg>
    </div>
  );
}