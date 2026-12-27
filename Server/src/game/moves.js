// Server/src/game/moves.js — legal move calculation
import { advanceToken, isInBase, isHome, isSafeCell, stepsTraveled } from './board.js';
import { START_CELL } from '../../../shared/constants.js';

export function getLegalMoves(state, playerId, diceValue) {
  const player = state.players.find(p => p.id === playerId);
  if (!player) return [];

  const moves = [];

  for (const token of player.tokens) {
    if (isHome(token)) continue;

    if (isInBase(token)) {
      if (diceValue === 6) {
        moves.push({
          tokenId: token.id,
          from: { ...token.pos },
          to: { zone: 'track', index: START_CELL[player.color] },
          finished: false,
        });
      }
      continue;
    }

    const current = stepsTraveled(token, player.color);
    if (current + diceValue > 57) continue;

    const result = advanceToken(token, player.color, diceValue);
    if (!result) continue;

    moves.push({
      tokenId: token.id,
      from: { ...token.pos },
      to: result.pos,
      finished: result.finished,
    });
  }

  return moves;
}

export function getCapturesAt(state, playerId, toPos) {
  if (toPos.zone !== 'track') return [];
  if (isSafeCell(toPos.index)) return [];

  const captures = [];
  for (const other of state.players) {
    if (other.id === playerId) continue;
    for (const token of other.tokens) {
      if (token.pos.zone === 'track' && token.pos.index === toPos.index) {
        captures.push({ playerId: other.id, tokenId: token.id });
      }
    }
  }
  return captures;
}