// Server/src/game/cards.js — draw + apply all 26 card effects (nerfed stacking)
import { CARD_POOL } from '../../../shared/cardPool.js';
import { RARITY_WEIGHTS, START_CELL, TRACK_LENGTH } from '../../../shared/constants.js';
import { isInBase, isHome, stepsTraveled } from './board.js';

function weightedRarity() {
  const r = Math.random() * 100;
  if (r < RARITY_WEIGHTS.common) return 'common';
  if (r < RARITY_WEIGHTS.common + RARITY_WEIGHTS.rare) return 'rare';
  return 'wild';
}

export function drawThreeCards(state) {
  const drawn = [];
  const used = new Set();
  let guard = 0;
  while (drawn.length < 3 && guard++ < 100) {
    const rarity = weightedRarity();
    const pool = CARD_POOL.filter(c => c.rarity === rarity && !used.has(c.id));
    if (pool.length === 0) continue;
    const card = pool[Math.floor(Math.random() * pool.length)];
    used.add(card.id);
    drawn.push(card);
  }
  return drawn;
}

function fallbackOpponent(state, playerId) {
  const idx = state.players.findIndex(p => p.id === playerId);
  if (idx === -1) return null;
  return state.players[(idx + 1) % state.players.length];
}

function clearRollDebuffs(player) {
  player.activeEffects = player.activeEffects.filter(
    e => !['next_roll_delta', 'nullify_next_six', 'skip_next_roll_unless_six'].includes(e.type)
  );
}

function findClosestToHomeToken(player) {
  let best = null;
  let bestDist = -1;
  for (const t of player.tokens) {
    if (isHome(t) || isInBase(t)) continue;
    const d = stepsTraveled(t, player.color);
    if (d > bestDist) {
      bestDist = d;
      best = t;
    }
  }
  return best;
}

function walkTokenBack(player, token, steps) {
  if (isHome(token) || isInBase(token)) return;
  const current = stepsTraveled(token, player.color);
  const target = Math.max(0, current - steps);
  if (target === 0) {
    token.pos = { zone: 'track', index: START_CELL[player.color] };
    return;
  }
  if (target >= 51) {
    token.pos = { zone: 'home_column', index: target - 51 };
  } else {
    token.pos = { zone: 'track', index: (START_CELL[player.color] + target) % TRACK_LENGTH };
  }
}

export function applyCardEffect(state, playerId, tokenId, card, targetOpt = {}) {
  const player = state.players.find(p => p.id === playerId);
  const token = player?.tokens.find(t => t.id === tokenId);
  if (!player || !token) return;

  let targetPlayerId = targetOpt.targetId;
  let targetTokenId = null;
  if (targetPlayerId && String(targetPlayerId).includes(':')) {
    const [pid, tid] = String(targetPlayerId).split(':');
    targetPlayerId = pid;
    targetTokenId = Number(tid);
  }

  const opponent = targetPlayerId
    ? state.players.find(p => p.id === targetPlayerId)
    : fallbackOpponent(state, playerId);

  switch (card.id) {
    // ---------- COMMON ----------
    case 'loaded_roll':
      player.activeEffects.push({ type: 'min_next_roll', value: 3, consumed: false });
      break;

    case 'second_wind':
      player.activeEffects.push({ type: 'roll_twice', consumed: false });
      break;

    case 'heavy_feet':
      if (opponent) {
        clearRollDebuffs(opponent);
        opponent.activeEffects.push({ type: 'next_roll_delta', value: -1, min: 1, consumed: false });
      }
      break;

    case 'six_lock':
      if (opponent) {
        clearRollDebuffs(opponent);
        opponent.activeEffects.push({ type: 'nullify_next_six', consumed: false });
      }
      break;

    case 'phantom_step':
      token.buffs.push({ type: 'ignore_capture_once', consumed: false });
      break;

    case 'star_surge':
      for (const p of state.players) {
        p.activeEffects.push({ type: 'next_roll_delta', value: 1, min: 1, consumed: false });
      }
      break;

    case 'truce':
      if (opponent) {
        player.activeEffects.push({ type: 'truce_with', targetId: opponent.id, consumed: false });
        opponent.activeEffects.push({ type: 'truce_with', targetId: player.id, consumed: false });
      }
      break;

    case 'shared_fortune':
      if (opponent) {
        opponent.activeEffects.push({ type: 'next_roll_delta', value: 1, min: 1, consumed: false });
      }
      player.activeEffects.push({ type: 'extra_card_next_trigger', consumed: false });
      break;

    case 'mark_target':
      token.buffs.push({ type: 'mark_enemy_token', capture_bonus: 2, consumed: false });
      break;

    case 'safe_haven':
      player.activeEffects.push({ type: 'star_bonus_next_move', value: 1, consumed: false });
      break;

    case 'bounce_back': {
      if (!opponent) break;
      let targetToken = targetTokenId != null
        ? opponent.tokens.find(t => t.id === targetTokenId)
        : null;
      if (!targetToken) {
        targetToken = opponent.tokens.find(t => t.pos.zone === 'track');
      }
      if (targetToken) walkTokenBack(opponent, targetToken, 3);
      break;
    }

    case 'star_magnet':
      player.activeEffects.push({ type: 'snap_to_star_within', value: 2, consumed: false });
      break;

    case 'lucky_escape':
      token.buffs.push({ type: 'escape_capture_steps', value: 2, consumed: false });
      break;

    // ---------- RARE ----------
    case 'streak_curse':
      if (opponent) {
        state.ruleBreaks.push({
          type: 'invert_six_forfeit',
          targetPlayerId: opponent.id,
          expires: 'one_round',
        });
      }
      break;

    case 'double_or_nothing': {
      if (!opponent) break;
      let targetToken = targetTokenId != null
        ? opponent.tokens.find(t => t.id === targetTokenId)
        : null;
      if (!targetToken || targetToken.pos.zone === 'home') {
        const pool = opponent.tokens.filter(t => t.pos.zone === 'track');
        targetToken = pool[Math.floor(Math.random() * pool.length)] || null;
      }
      if (targetToken) {
        const win = Math.random() < 0.5;
        if (win) {
          if (targetToken.pos.zone === 'track' || targetToken.pos.zone === 'home_column') {
            // NERF: +4 instead of +6, and only one bonus_steps buff allowed at a time
            targetToken.buffs = targetToken.buffs.filter(b => b.type !== 'bonus_steps' || b.consumed);
            targetToken.buffs.push({ type: 'bonus_steps', value: 4, consumed: false });
          }
        } else {
          targetToken.pos = { zone: 'base' };
        }
      }
      break;
    }

    case 'blood_rush':
      // NERF: +2 is one-shot on the next roll, not every roll forever
      player.activeEffects.push({ type: 'next_roll_delta', value: 2, min: 1, consumed: false });
      player.activeEffects.push({ type: 'capture_against_extra_back', value: 4 });
      break;

    case 'gamblers_pact':
      player.activeEffects.push({ type: 'gamblers_pact', rollsLeft: 3 });
      break;

    case 'star_blind':
      if (opponent) {
        opponent.activeEffects.push({ type: 'block_star_triggers', lapsLeft: 1 });
      }
      break;

    case 'rule_break_sixes':
      state.ruleBreaks.push({ type: 'invert_six_forfeit', expires: 'one_round', global: true });
      break;

    case 'shifting_safe':
      state.ruleBreaks.push({ type: 'random_safe_trap', expires: 'one_lap' });
      break;

    case 'swap_closest': {
      if (!opponent) break;
      const myBest = findClosestToHomeToken(player);
      const oppBest = findClosestToHomeToken(opponent);
      if (myBest && oppBest) {
        const myPos = { ...myBest.pos };
        myBest.pos = { ...oppBest.pos };
        oppBest.pos = myPos;
      }
      break;
    }

    case 'twin_six':
      player.activeEffects.push({ type: 'force_next_roll', value: 6, consumed: false });
      break;

    case 'tax_collector':
      if (opponent) {
        clearRollDebuffs(opponent);
        opponent.activeEffects.push({ type: 'skip_next_roll_unless_six', consumed: false });
      }
      break;

    // ---------- WILD ----------
    case 'cursed_crown':
      // NERF: +1 one-shot instead of permanent +2 every roll
      player.activeEffects.push({ type: 'next_roll_delta', value: 1, min: 1, consumed: false });
      player.activeEffects.push({ type: 'stealable_by_capture', cardId: 'cursed_crown' });
      break;

    case 'rule_break_capture':
      state.ruleBreaks.push({ type: 'captures_no_base', expires: 'one_round' });
      break;

    case 'fortunes_favor':
      // NERF: +1 one-shot instead of permanent
      player.activeEffects.push({ type: 'next_roll_delta', value: 1, min: 1, consumed: false });
      player.activeEffects.push({ type: 'all_captures_delta', value: -1 });
      break;

    default:
      console.warn('Unhandled card effect:', card.id);
  }
}