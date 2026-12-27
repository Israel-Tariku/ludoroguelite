// server/src/game/cards.js — draw + apply card effects
import { CARD_POOL } from '../../../shared/cardPool.js';
import { RARITY_WEIGHTS } from '../../../shared/constants.js';

function weightedRarity() {
  const r = Math.random() * 100;
  if (r < RARITY_WEIGHTS.common) return 'common';
  if (r < RARITY_WEIGHTS.common + RARITY_WEIGHTS.rare) return 'rare';
  return 'wild';
}

// Draw 3 distinct cards, weighted by rarity
export function drawThreeCards(state) {
  const drawn = [];
  const used = new Set();

  // Optional: if player has self_extra_card_next_trigger, draw 4 and offer 3? Keep simple: always 3.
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

// Apply a card's effect to game state.
// Keep this as a big switch — explicit is better than clever here.
export function applyCardEffect(state, playerId, tokenId, card) {
  const player = state.players.find(p => p.id === playerId);
  const token = player.tokens.find(t => t.id === tokenId);

  switch (card.id) {
    case 'loaded_roll':
      player.activeEffects.push({ type: 'min_next_roll', value: 3, consumed: false });
      break;
    case 'second_wind':
      player.activeEffects.push({ type: 'roll_twice', consumed: false });
      break;
    case 'heavy_feet':
      // target chosen_opponent — for MVP, apply to next player in turn order
      // (later: prompt chooser to pick an opponent)
      applyToChosenOpponent(state, playerId, { type: 'next_roll_delta', value: -1, min: 1 });
      break;
    case 'six_lock':
      applyToChosenOpponent(state, playerId, { type: 'nullify_next_six' });
      break;
    case 'phantom_step':
      token.buffs.push({ type: 'ignore_capture_once', consumed: false });
      break;
    case 'star_surge':
      for (const p of state.players) {
        p.activeEffects.push({ type: 'next_roll_delta', value: 1, consumed: false });
      }
      break;
    case 'truce':
      // simplified: mark player as truced with next opponent
      player.activeEffects.push({ type: 'truce_next_opponent', consumed: false });
      break;
    case 'shared_fortune':
      applyToChosenOpponent(state, playerId, { type: 'next_roll_delta', value: 1, consumed: false });
      player.activeEffects.push({ type: 'extra_card_next_trigger', consumed: false });
      break;
    case 'mark_target':
      token.buffs.push({ type: 'mark_enemy_token', capture_bonus: 2, consumed: false });
      break;
    case 'safe_haven':
      player.activeEffects.push({ type: 'star_bonus_next_move', value: 1, consumed: false });
      break;
    case 'streak_curse':
      state.ruleBreaks.push({ type: 'invert_six_forfeit', scope: 'opponent_only', target: 'next', expires: 'one_round' });
      break;
    case 'double_or_nothing': {
      // simplified: apply to the token that triggered (tokenId)
      const win = Math.random() < 0.5;
      if (win) {
        token.buffs.push({ type: 'bonus_steps', value: 6, consumed: false });
      } else {
        token.pos = { zone: 'base' };
      }
      break;
    }
    case 'blood_rush':
      player.activeEffects.push({ type: 'permanent_move_delta', value: 2 });
      player.activeEffects.push({ type: 'capture_against_extra_back', value: 4 });
      break;
    case 'gamblers_pact':
      player.activeEffects.push({ type: 'gamblers_pact', rollsLeft: 3 });
      break;
    case 'star_blind':
      applyToChosenOpponent(state, playerId, { type: 'block_star_triggers', expires: 'one_lap' });
      break;
    case 'rule_break_sixes':
      state.ruleBreaks.push({ type: 'invert_six_forfeit', scope: 'global', expires: 'one_round' });
      break;
    case 'shifting_safe':
      state.ruleBreaks.push({ type: 'random_safe_trap', expires: 'one_lap' });
      break;
    case 'cursed_crown':
      player.activeEffects.push({ type: 'permanent_move_delta', value: 2 });
      player.activeEffects.push({ type: 'stealable_by_capture', cardId: 'cursed_crown' });
      break;
    case 'rule_break_capture':
      state.ruleBreaks.push({ type: 'captures_no_base', expires: 'one_round' });
      break;
    case 'fortunes_favor':
      player.activeEffects.push({ type: 'permanent_move_delta', value: 1 });
      player.activeEffects.push({ type: 'all_captures_delta', value: -1 });
      break;
    default:
      console.warn('Unhandled card effect:', card.id);
  }
}

// MVP helper: "chosen opponent" defaults to next player in turn order.
// Later, add a prompt: server sends CARD_TARGET_REQUEST, waits for pick.
function applyToChosenOpponent(state, playerId, effect) {
  const idx = state.players.findIndex(p => p.id === playerId);
  const next = state.players[(idx + 1) % state.players.length];
  next.activeEffects.push({ ...effect, consumed: false });
}