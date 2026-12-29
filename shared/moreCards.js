// Data-driven cards: [id, name, effects, condition?, otherwise?]
// Balance budget (roughly "squares of value"): common 2-4, rare 5-7, wild 8-12.
const common = [
  ['quick_step','Quick Step','jump:3'], ['nudge','Nudge','foeBack:3'], ['tailwind','Tailwind','roll:2'],
  ['mud_trap','Mud Trap','foeRoll:2'], ['warm_up','Warm Up','min:4'], ['pocket_shield','Pocket Shield','shield'],
  ['march','Little March','rally:2'], ['momentum','Momentum','jump:2 roll:1'], ['pickpocket','Pickpocket','roll:1 foeRoll:1'],
  ['scout','Scout','haven:3'], ['coffee','Buna Break','roll:1 jump:2'], ['pebble','Pebble in Shoe','foeRoll:1 jump:2'],
  ['underdog_hop','Underdog Hop','jump:5','last','jump:2'], ['open_gate','Open Gate','launch','base','jump:2'],
  ['coin_toss','Coin Toss','jump:7','luck','back:2'], ['front_runner','Humble Pie','lead:3'],
  ['dig_in','Dig In','shield back:1'], ['stretch','Long Stretch','jump:6 foeless'], ['lag_pull','Lend a Hand','lag:5'],
  ['jitters','Jitters','nosix'],
];
const rare = [
  ['sprint','Sprint','jump:6'], ['shove','Big Shove','foeBack:7'], ['gale','Gale Force','roll:3 jump:2'],
  ['quicksand','Quicksand','foeRoll:3 nosix'], ['bodyguard','Bodyguard','shield jump:3'], ['caravan','Caravan','rally:3'],
  ['tremor','Tremor','foeAll:3'], ['lucky_six','Lucky Six','min:6'], ['double_take','Double Take','twice jump:3'],
  ['robin_hood','Robin Hood','lead:4 jump:3'], ['comeback','Comeback Kid','jump:10','last','jump:4'],
  ['breakout','Breakout','launch jump:3','base','jump:5'], ['high_roller','High Roller','jump:12','luck','back:4'],
  ['ambush','Ambush','foeBack:5 nothing'], ['second_chance','Second Chance','twice shield'],
  ['relay','Relay','lag:8 roll:1'], ['toll','Toll Road','lead:5 roll:1'], ['fortress','Fortress','shield haven:2'],
  ['gamble_march','Risky March','rally:5','luck','rally:-2'], ['hex','Hex','foeRoll:2 nosix'],
];
const wild = [
  ['meteor','Meteor','jump:10'], ['earthquake','Earthquake','foeAll:5'], ['stampede','Stampede','rally:5'],
  ['banish','Banishment','foeBack:14'], ['jackpot','Jackpot','jump:18','luck','back:6'],
  ['phoenix','Phoenix','launch jump:8','base','jump:8'], ['revolution','Revolution','lead:8 jump:4'],
  ['miracle','Miracle','rally:7','last','rally:3'], ['overdrive','Overdrive','min:6 jump:5'],
  ['aegis','Aegis','shield jump:6'],
];

const TEXT = {
  jump: n => `this token jumps ${n}`, back: n => `this token slides back ${n}`,
  roll: n => `+${n} on your next roll`, min: n => (n === 6 ? 'your next roll is at least 6' : `your next roll is at least ${n}`),
  foeRoll: n => `chosen opponent gets -${n} on their next roll`, foeBack: n => `send a chosen opponent token back ${n}`,
  foeAll: n => `all of a chosen opponent's tokens slide back ${n}`, nosix: () => "chosen opponent's next 6 is rerolled",
  lead: n => `the opponents' front token slides back ${n}`, rally: n => (n < 0 ? `all your tokens slide back ${-n}` : `all your tokens on the board move ${n}`),
  lag: n => `your rearmost token moves ${n}`, shield: () => 'this token ignores the next capture',
  haven: n => `this token gets +${n} on its next move`, twice: () => 'roll twice next turn and keep one',
  launch: () => 'bring a token out of base',
};
const IF = { last: 'If you are in last place', base: 'If you have a token in base', luck: '50% chance' };

const parse = s => s.split(' ').filter(w => !['foeless', 'nothing'].includes(w))
  .map(w => { const [op, n] = w.split(':'); return { op, n: Number(n || 0) }; });
const say = fx => fx.map(f => TEXT[f.op](f.n)).join(', and ');
const cap = s => s[0].toUpperCase() + s.slice(1);

const build = rarity => ([id, name_en, a, cond, b]) => {
  const fx = parse(a);
  const alt = b ? parse(b) : null;
  const all = [...fx, ...(alt || [])];
  return {
    id, name_en, name_am: '', rarity, fx, alt, cond: cond || null, effect_type: 'fx',
    pick: all.some(f => f.op === 'foeBack') ? 'opponent_token'
      : all.some(f => ['foeRoll', 'foeAll', 'nosix'].includes(f.op)) ? 'opponent' : null,
    description_en: cond ? `${IF[cond]}: ${say(fx)}. Otherwise ${say(alt)}.` : `${cap(say(fx))}.`,
    description_am: '',
  };
};

export const MORE_CARDS = [
  ...common.map(build('common')), ...rare.map(build('rare')), ...wild.map(build('wild')),
];
