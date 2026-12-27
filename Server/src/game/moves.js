// Server/src/game/moves.js — strict exact-roll finish line + base launch
import { advanceToken, isInBase, isHome, isSafeCell, stepsTraveled } from './board.js';
import { START_CELL } from '../../../shared/constants.js';

// 51 track steps + 5 visible home-column steps + 1 hidden final home tile = 57
const STEPS_TO_FINISH = 57;

export function getLegalMoves(state, playerId, diceValue) {
  const player = state.players.find(p => p.id === playerId);
  if (!player) return [];
  if (diceValue <= 0) return [];

  const moves = [];

  for (const token of player.tokens) {
    if (isHome(token)) continue;

    // Leaving base requires an exact 6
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
    const haven = token.buffs.find(b => b.type === 'star_haven' && !b.consumed);
    const steps = diceValue + (haven ? haven.value : 0);

    // STRICT exact-roll to enter home:
    // From step 56, only a 1 can enter 57. Any overshoot (> 57) is illegal.
    if (current + steps > STEPS_TO_FINISH) continue;

    const result = advanceToken(token, player.color, steps);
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

// Separate helper: legal bonus-step follow-up moves for a token after its base move
export function getBonusMoves(state, playerId) {
  const player = state.players.find(p => p.id === playerId);
  if (!player) return [];

  const moves = [];
  for (const token of player.tokens) {
    if (isHome(token) || isInBase(token)) continue;

    const bonusBuff = token.buffs.find(b => b.type === 'bonus_steps' && !b.consumed);
    if (!bonusBuff) continue;

    const current = stepsTraveled(token, player.color);
    const steps = bonusBuff.value;

    // Bonus step also cannot overshoot 57
    if (current + steps > STEPS_TO_FINISH) continue;

    const result = advanceToken(token, player.color, steps);
    if (!result) continue;

    moves.push({
      tokenId: token.id,
      from: { ...token.pos },
      to: result.pos,
      finished: result.finished,
      isBonus: true,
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