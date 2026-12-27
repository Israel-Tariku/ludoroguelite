// server/src/game/characters.js — 6 starter characters
// Passives are checked in engine.js at specific points.
// Signatures are once-per-board (or once-per-lap) abilities.

export const CHARACTERS = [
  {
    id: 'vanguard', name_en: 'Vanguard', name_am: 'ጦረኛ',
    passive: { on_capture_next_roll_delta: 1 },
    signature: { id: 'war_cry', usesPerBoard: 1, effect: { all_tokens_move_delta: 1, duration: 'this_turn' } },
    tokenQuirk: { tokenIndex: 0, effect: { first_roll_bonus: 1 } },
  },
  {
    id: 'scout', name_en: 'Scout', name_am: 'አሳሽ',
    passive: { roll_twice_once_per_lap: true },
    signature: { id: 'pathfinder', usesPerBoard: 1, effect: { ignore_hazard_once: true } },
    tokenQuirk: { tokenIndexes: [0, 1], effect: { first_turn_roll_twice: true } },
  },
  {
    id: 'mystic', name_en: 'Mystic', name_am: 'ጠንቋይ',
    passive: { blink_once_per_lap: true },
    signature: { id: 'veil', usesPerBoard: 1, effect: { uncapturable_one_turn: true } },
    tokenQuirk: { tokenIndex: 3, effect: { anchor: true } },
  },
  {
    id: 'guardian', name_en: 'Guardian', name_am: 'ጠባቂ',
    passive: { safe_cells_protect_adjacent: true },
    signature: { id: 'aegis', usesPerBoard: 1, effect: { protect_token_two_turns: true } },
    tokenQuirk: { tokenIndexes: [0, 1], effect: { start_adjacent_safe: true } },
  },
  {
    id: 'merchant', name_en: 'Merchant', name_am: 'ነጋዴ',
    passive: { star_coin: true, coins_for_reroll: 3 },
    signature: { id: 'bargain', usesPerBoard: 1, effect: { swap_roll_with_opponent: true } },
    tokenQuirk: { tokenIndex: 2, effect: { double_coins: true } },
  },
  {
    id: 'hunter', name_en: 'Hunter', name_am: 'አዳኝ',
    passive: { chase_bonus: 1 },
    signature: { id: 'mark', usesPerBoard: 1, effect: { mark_enemy_capture_bonus: 2 } },
    tokenQuirk: { tokenIndex: 0, effect: { nemesis_bonus: 1 } },
  },
];

export function getCharacter(id) {
  return CHARACTERS.find(c => c.id === id);
}