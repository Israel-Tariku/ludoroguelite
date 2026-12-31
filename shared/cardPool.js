// shared/cardPool.js — 26 cards (20 original + 6 new), expand after playtesting

import { MORE_CARDS } from './moreCards.js';
import { OLD_CARDS_AM } from './amharic.js';

export const CARD_POOL = [
  // ---------- COMMON (60%) ----------
  {
    id: 'loaded_roll', name_en: 'Loaded Roll', name_am: 'የተጫነ ዳይስ',
    rarity: 'common', target: 'self', effect_type: 'next_event',
    effect: { min_next_roll: 3 },
    description_en: 'Your next roll cannot be lower than 3.',
    description_am: 'የሚቀጥለው እንቁላል ከ3 ማነስ አይችልም።',
  },
  {
    id: 'second_wind', name_en: 'Second Wind', name_am: 'ሁለተኛ እስትንፋስ',
    rarity: 'common', target: 'self', effect_type: 'next_event',
    effect: { roll_twice: true },
    description_en: 'Roll twice next turn and pick the better result.',
    description_am: 'በሚቀጥለው ተራ ሁለት ጊዜ ጣል፣ የተሻለውን ምረጥ።',
  },
  {
    id: 'heavy_feet', name_en: 'Heavy Feet', name_am: 'ከባድ እግር',
    rarity: 'common', target: 'chosen_opponent', effect_type: 'next_event',
    effect: { next_roll_delta: -1, min: 1 },
    description_en: 'Chosen opponent moves -1 on their next roll (min 1).',
    description_am: 'የተመረጠው ተጫዋች በሚቀጥለው ጣል -1 ይንቀሳቀሳል (ቢያንስ 1)።',
  },
  {
    id: 'six_lock', name_en: 'Six Lock', name_am: 'የስድስት መቆለፊያ',
    rarity: 'common', target: 'chosen_opponent', effect_type: 'next_event',
    effect: { nullify_next_six: true },
    description_en: "Chosen opponent's next 6 is nullified (they reroll, must accept).",
    description_am: 'የተመረጠው ተጫዋች ቀጣይ 6 ዋጋ የለውም (እንደገና ይጣላል፣ የሚመጣውን ይቀበላል)።',
  },
  {
    id: 'phantom_step', name_en: 'Phantom Step', name_am: 'የጥላ እርምጃ',
    rarity: 'common', target: 'self', effect_type: 'until_consumed',
    effect: { ignore_capture_once: true },
    description_en: 'One of your tokens ignores the next capture attempt.',
    description_am: 'ከአንድ ተከታይ የመያዝ ሙከራ አንድ ቃናህ ይጠበቃል።',
  },
  {
    id: 'star_surge', name_en: 'Star Surge', name_am: 'የኮከብ ማዕበል',
    rarity: 'common', target: 'global', effect_type: 'next_event',
    effect: { all_players_next_roll_delta: 1 },
    description_en: 'All players get +1 move on their next roll.',
    description_am: 'ሁሉም ተጫዋቾች በሚቀጥለው ጣል +1 ያገኛሉ።',
  },
  {
    id: 'truce', name_en: 'Truce', name_am: 'የሰላም ስምምነት',
    rarity: 'common', target: 'chosen_opponent', effect_type: 'until_consumed',
    effect: { no_capture_between: true },
    description_en: 'You and chosen opponent cannot capture each other until one attempts it.',
    description_am: 'አንተና የተመረጠው ተጫዋች አንዱ እስኪሞክር ድረስ ሊይዙ አይችሉም።',
  },
  {
    id: 'shared_fortune', name_en: 'Shared Fortune', name_am: 'የተጋራ ዕድል',
    rarity: 'common', target: 'chosen_opponent', effect_type: 'instant',
    effect: { opponent_next_roll_delta: 1, self_extra_card_next_trigger: true },
    description_en: 'Chosen opponent gets +1 next roll; you draw +1 card next trigger.',
    description_am: 'የተመረጠው ተጫዋች +1 ያገኛል፤ አንተ በሚቀጥለው ኮከብ +1 ካርድ ትስባለህ።',
  },
  {
    id: 'mark_target', name_en: 'Mark Target', name_am: 'ዒላማ ምልክት',
    rarity: 'common', target: 'self', effect_type: 'until_consumed',
    effect: { mark_enemy_token: true, capture_bonus: 2 },
    description_en: 'Designate an enemy token; capturing it grants +2 moves.',
    description_am: 'የጠላትን ቃና ምረጥ፤ ስትይዘው +2 እርምጃ ታገኛለህ።',
  },
  {
    id: 'safe_haven', name_en: 'Safe Haven', name_am: 'ደህንነቱ የተጠበቀ',
    rarity: 'common', target: 'self', effect_type: 'next_event',
    effect: { star_bonus_next_move: 1 },
    description_en: 'Your token on a star gains +1 move next turn.',
    description_am: 'በኮከብ ላይ ያለህ ቃና በሚቀጥለው ተራ +1 ይንቀሳቀሳል።',
  },
  {
    id: 'bounce_back', name_en: 'Bounce Back', name_am: 'ወደኋላ መንገሳት',
    rarity: 'common', target: 'chosen_opponent', effect_type: 'instant',
    effect: { bounce_back_steps: 3 },
    description_en: 'Pick an opponent token on the track; send it back 3 steps (min 1).',
    description_am: 'በመንገድ ላይ ያለን የጠላት ቃና ምረጥ፤ 3 እርምጃ ወደኋላ መልሰው።',
  },
  {
    id: 'star_magnet', name_en: 'Star Magnet', name_am: 'የኮከብ ማግኔት',
    rarity: 'common', target: 'self', effect_type: 'until_consumed',
    effect: { snap_to_star_within: 2 },
    description_en: 'Next roll landing within 2 steps of a gold star snaps to it.',
    description_am: 'በሚቀጥለው ጣል ከኮከብ 2 እርምጃ ውስጥ ከሆነ ወደ ኮከቡ ይሳባል።',
  },
  {
    id: 'lucky_escape', name_en: 'Lucky Escape', name_am: 'ዕድለኛ ማምለጫ',
    rarity: 'common', target: 'self', effect_type: 'until_consumed',
    effect: { escape_capture_steps: 2 },
    description_en: 'Next capture against you: token escapes 2 steps forward instead.',
    description_am: 'በሚቀጥለው መያዝ ላይ ቃናህ ከመወገድ ይልቅ 2 እርምጃ ወደፊት ይራመዳል።',
  },

  // ---------- RARE (30%) ----------
  {
    id: 'streak_curse', name_en: 'Streak Curse', name_am: 'የተከታታይ እርግማን',
    rarity: 'rare', target: 'chosen_opponent', effect_type: 'next_event',
    effect: { invert_six_forfeit_for: 'one_round', opponent_only: true },
    description_en: "Chosen opponent's 2nd six forfeits the turn (instead of 3rd) for one round.",
    description_am: 'የተመረጠው ተጫዋች 2ኛ 6 ተራውን ያጣል (ከ3ኛ ይልቅ) ለአንድ ዙር።',
  },
  {
    id: 'double_or_nothing', name_en: 'Double or Nothing', name_am: 'ሁለት ወይም ምንም',
    rarity: 'rare', target: 'chosen_token', effect_type: 'instant',
    effect: { gamble: { win_steps: 6, lose: 'to_base' } },
    description_en: "Chosen opponent token jumps +4 or returns to base (50/50).",
    description_am: 'የተመረጠ የጠላት ቃና +4 ይዘላል ወይም ወደ መነሻ ይመለሳል (50/50)።',
  },
  {
    id: 'blood_rush', name_en: 'Blood Rush', name_am: 'የደም ፍጥነት',
    rarity: 'rare', target: 'self', effect_type: 'permanent',
    effect: { all_tokens_move_delta: 2, capture_against_extra_back: 4 },
    description_en: "+2 on your next roll.",
    description_am: 'በሚቀጥለው ጣል +2 ታገኛለህ።',
  },
  {
    id: 'gamblers_pact', name_en: "Gambler's Pact", name_am: 'የቁማር ስምምነት',
    rarity: 'rare', target: 'self', effect_type: 'next_event',
    effect: { next_three_rolls: 'double_or_zero' },
    description_en: 'Next 3 rolls are doubled or zeroed (coin flip each).',
    description_am: 'ቀጣይ 3 ጣሎች ይጎበኛሉ ወይም ዜሮ ይሆናሉ (ለየለይ ሳንቲም)።',
  },
  {
    id: 'star_blind', name_en: 'Star Blind', name_am: 'የኮከብ ዓይነ ስውር',
    rarity: 'rare', target: 'chosen_opponent', effect_type: 'next_event',
    effect: { block_star_triggers_for_lap: true },
    description_en: "Chosen opponent's tokens cannot trigger star cards for one lap.",
    description_am: 'የተመረጠው ተጫዋች ቃናዎች ለአንድ ዙር የኮከብ ካርድ አይቀሰቅሱም።',
  },
  {
    id: 'rule_break_sixes', name_en: 'Rule Break: Sixes', name_am: 'ደንብ ስበር፡ ስድስቶች',
    rarity: 'rare', target: 'global', effect_type: 'next_event',
    effect: { invert_six_forfeit_for: 'one_round' },
    description_en: 'The 3-six forfeit rule is inverted for one round (2nd six forfeits).',
    description_am: 'የ3-ስድስት ማጣት ደንብ ለአንድ ዙር ይገለበጣል (2ኛ ስድስት ያጣል)።',
  },
  {
    id: 'shifting_safe', name_en: 'Shifting Safe', name_am: 'የሚንቀሳቀስ ደህንነት',
    rarity: 'rare', target: 'global', effect_type: 'next_event',
    effect: { random_safe_becomes_trap_for_lap: true },
    description_en: 'One random safe cell becomes a trap for one lap.',
    description_am: 'አንድ የዘፈቀደ ደህንነቱ የተጠበቀ ሴል ለአንድ ዙር ወጥመድ ይሆናል።',
  },
  {
    id: 'swap_closest', name_en: 'Swap Closest', name_am: 'የቅርብን መቀያየር',
    rarity: 'rare', target: 'chosen_opponent', effect_type: 'instant',
    effect: { swap_closest_tokens: true },
    description_en: 'Pick an opponent: swap your closest-to-home token with their closest-to-home token.',
    description_am: 'ጠላት ምረጥ፤ ወደ ቤት ቅርብ የሆነውን ቃናህን ከእሱ ቅርብ ቃና ጋር ቀያይር።',
  },
  {
    id: 'twin_six', name_en: 'Twin Six', name_am: 'መንትያ ስድስት',
    rarity: 'rare', target: 'self', effect_type: 'next_event',
    effect: { force_next_roll: 6 },
    description_en: "Your next roll is a 6. The price: this token slides back 3.",
    description_am: '',
  },
  {
    id: 'tax_collector', name_en: 'Tax Collector', name_am: 'የግብር ሰብሳቢ',
    rarity: 'rare', target: 'chosen_opponent', effect_type: 'next_event',
    effect: { skip_next_roll_unless_six: true },
    description_en: 'Chosen opponent skips their next turn unless they roll a 6.',
    description_am: 'የተመረጠው ተጫዋች 6 ካልጣለ ቀጣይ ተራውን ያለፋል።',
  },

  // ---------- WILD (10%) ----------
  {
    id: 'cursed_crown', name_en: 'Cursed Crown', name_am: 'የተረገመ ዘውድ',
    rarity: 'wild', target: 'self', effect_type: 'permanent',
    effect: { all_tokens_move_delta: 2, stealable_by_capture: true },
    description_en: "+1 on your next roll. The first opponent to capture you steals the crown and its +1.",
    description_am: 'በሚቀጥለው ጣል +1፤ ቃናህን የያዘ የመጀመሪያ ተጫዋች ዘውዱን ይወስዳል።',
  },
  {
    id: 'rule_break_capture', name_en: 'Rule Break: Capture', name_am: 'ደንብ ስበር፡ መያዝ',
    rarity: 'wild', target: 'global', effect_type: 'next_event',
    effect: { captures_do_not_send_to_base_for: 'one_round' },
    description_en: 'Captures no longer send tokens to base for one round.',
    description_am: 'ለአንድ ዙር መያዝ ቃናዎችን ወደ መነሻ አይመልስም።',
  },
  {
    id: 'fortunes_favor', name_en: "Fortune's Favor", name_am: 'የዕድል ሞገስ',
    rarity: 'wild', target: 'self', effect_type: 'permanent',
    effect: { all_tokens_move_delta: 1, all_captures_delta: -1 },
    description_en: "+1 on your next roll.",
    description_am: 'በሚቀጥለው ጣል +1 ታገኛለህ።',
  },
  ...MORE_CARDS,
];

for (const c of CARD_POOL) if (OLD_CARDS_AM[c.id]) c.description_am = OLD_CARDS_AM[c.id];

export function getCardById(id) {
  return CARD_POOL.find(c => c.id === id);
}