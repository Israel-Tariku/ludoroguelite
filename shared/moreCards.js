// Data-driven cards: [id, name, effects, condition?, otherwise?]
// Balance budget (roughly "squares of value"): common 2-4, rare 5-7, wild 8-12.
const common = [
  ['quick_step','Quick Step','jump:3'], ['nudge','Nudge','foeBack:3'], ['tailwind','Tailwind','roll:2'],
  ['mud_trap','Mud Trap','foeRoll:2'], ['warm_up','Warm Up','min:3'], ['pocket_shield','Pocket Shield','shield'],
  ['march','Little March','rally:1'], ['momentum','Momentum','jump:2 roll:1'], ['pickpocket','Pickpocket','roll:1 foeRoll:1'],
  ['scout','Scout','haven:3'], ['coffee','Buna Break','roll:1 jump:2'], ['pebble','Pebble in Shoe','foeRoll:1 jump:2'],
  ['underdog_hop','Underdog Hop','jump:5','last','jump:2'], ['open_gate','Open Gate','launch','base','jump:2'],
  ['coin_toss','Coin Toss','jump:5','luck','jump:1'], ['front_runner','Humble Pie','foeBack:2 jump:1'],
  ['dig_in','Dig In','shield back:1'], ['stretch','Long Stretch','jump:4'], ['lag_pull','Lend a Hand','lag:4'],
  ['jitters','Jitters','nosix jump:1'], ['side_step','Side Step','jump:1 shield tax:1'],
  ['trip_wire','Trip Wire','foeBack:2 foeRoll:1'], ['pep_talk','Pep Talk','lag:2 roll:1'],
];
const rare = [
  ['sprint','Sprint','jump:6'], ['shove','Big Shove','foeBack:6'], ['gale','Gale Force','roll:2 jump:3'],
  ['quicksand','Quicksand','foeRoll:3 nosix'], ['bodyguard','Bodyguard','shield jump:3'], ['caravan','Caravan','rally:2'],
  ['tremor','Tremor','foeAll:2'], ['lucky_six','Lucky Six','min:6 tax_jump:2'], ['double_take','Double Take','twice jump:2'],
  ['robin_hood','Robin Hood','foeBack:4 jump:2'], ['comeback','Comeback Kid','jump:9','last','jump:3'],
  ['breakout','Breakout','launch jump:3','base','jump:5'], ['high_roller','High Roller','jump:9','luck','jump:2'],
  ['ambush','Ambush','foeBack:5 shield'], ['second_chance','Second Chance','twice shield'],
  ['relay','Relay','lag:6 roll:1'], ['toll','Toll Road','foeBack:4 roll:1'], ['fortress','Fortress','shield haven:2'],
  ['gamble_march','Risky March','rally:3','luck','rally:1'], ['hex','Hex','foeRoll:2 nosix jump:1'],
  ['trade_off','Trade Off','jump:8 tax:2'], ['sniper','Sniper','foeBack:8 tax:1'],
  ['guardian','Guardian','shield lag:3'], ['ripple','Ripple','foeAll:1 rally:1'],
];
// wild cards are strong, so most carry a price
const wild = [
  ['meteor','Meteor','jump:10 tax:2'], ['earthquake','Earthquake','foeAll:4 tax:2'], ['stampede','Stampede','rally:3 tax:2'],
  ['banish','Banishment','foeBack:10 back:3'], ['jackpot','Jackpot','jump:10','luck','jump:3'],
  ['phoenix','Phoenix','launch jump:6 tax:1','base','jump:7'], ['revolution','Revolution','foeBack:6 jump:3 tax:1'],
  ['miracle','Miracle','rally:3','last','rally:2'], ['overdrive','Overdrive','min:6 jump:3 back_rear:3'],
  ['aegis','Aegis','shield jump:6'], ['warlord','Warlord','foeAll:3 foeRoll:2 back:4'],
  ['golden_path','Golden Path','haven:4 shield roll:1'],
];

import { NAMES_AM, FX_AM, IF_AM } from './amharic.js';

const sayAm = fx => fx.map(f => FX_AM[f.op](f.n)).join('፣ ');

const TEXT = {
  jump: n => `this token jumps ${n}`, back: n => `the price: this token slides back ${n}`,
  roll: n => `+${n} on your next roll`, min: n => (n === 6 ? 'your next roll is at least 6' : `your next roll is at least ${n}`),
  foeRoll: n => `chosen opponent gets -${n} on their next roll`, foeBack: n => `send a chosen opponent token back ${n}`,
  foeAll: n => `all of a chosen opponent's tokens slide back ${n}`, nosix: () => "chosen opponent's next 6 is rerolled",
  rally: n => `all your tokens on the board move ${n}`,
  lag: n => `your rearmost token moves ${n}`, shield: () => 'this token ignores the next capture',
  haven: n => `this token gets +${n} on its next move`,
  tax: n => `the price: -${n} on your next roll`, tax_jump: n => `the price: this token slides back ${n}`,
  back_rear: n => `the price: your rearmost token slides back ${n}`, twice: () => 'roll twice next turn and keep one',
  launch: () => 'bring a token out of base',
};
const IF = { last: 'If you are in last place', base: 'If you have a token in base', luck: '50% chance' };

const parse = s => s.split(' ').filter(w => !['foeless', 'nothing'].includes(w))
  .map(w => { const [op, n] = w.split(':'); return { op, n: Number(n || 0) }; });
const say = fx => fx.map(f => TEXT[f.op](f.n)).join(', ');
const cap = s => s[0].toUpperCase() + s.slice(1);

const build = rarity => ([id, name_en, a, cond, b]) => {
  const fx = parse(a);
  const alt = b ? parse(b) : null;
  const all = [...fx, ...(alt || [])];
  return {
    id, name_en, name_am: NAMES_AM[id], rarity, fx, alt, cond: cond || null, effect_type: 'fx',
    pick: all.some(f => f.op === 'foeBack') ? 'opponent_token'
      : all.some(f => ['foeRoll', 'foeAll', 'nosix'].includes(f.op)) ? 'opponent' : null,
    description_en: cond ? `${IF[cond]}: ${say(fx)}. Otherwise ${say(alt)}.` : `${cap(say(fx))}.`,
    description_am: cond ? `${IF_AM[cond]}፦ ${sayAm(fx)}። ካልሆነ፦ ${sayAm(alt)}` : sayAm(fx),
  };
};

export const MORE_CARDS = [
  ...common.map(build('common')), ...rare.map(build('rare')), ...wild.map(build('wild')),
];
