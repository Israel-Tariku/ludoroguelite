// Short Amharic card text. "ኳስ" = token, "ቤት" = base.
export const NAMES_AM = {
  quick_step: 'ፈጣን እርምጃ', nudge: 'ገፋ', tailwind: 'የጀርባ ንፋስ', mud_trap: 'ጭቃ', warm_up: 'ማሟሟቂያ',
  pocket_shield: 'ትንሽ ጋሻ', march: 'ትንሽ ሰልፍ', momentum: 'ግፊት', pickpocket: 'ኪስ አውላቂ', scout: 'ሰላይ',
  coffee: 'ቡና እረፍት', pebble: 'ጠጠር', underdog_hop: 'የኋለኛ ዝላይ', open_gate: 'ክፍት በር', coin_toss: 'ሳንቲም',
  front_runner: 'ትህትና', dig_in: 'ምሽግ', stretch: 'ረጅም እርምጃ', lag_pull: 'እርዳታ', jitters: 'ድንጋጤ',
  side_step: 'ዞር ማለት', trip_wire: 'ገመድ', pep_talk: 'ማበረታቻ', sprint: 'ሩጫ', shove: 'ትልቅ ግፊት',
  gale: 'አውሎ ንፋስ', quicksand: 'ማጥ', bodyguard: 'ጠባቂ', caravan: 'ቅፍለት', tremor: 'መንቀጥቀጥ',
  lucky_six: 'ዕድለኛ ስድስት', double_take: 'ድጋሚ', robin_hood: 'ጀግና ሽፍታ', comeback: 'ተመላሽ', breakout: 'ማምለጥ',
  high_roller: 'ደፋር', ambush: 'ደፈጣ', second_chance: 'ሁለተኛ ዕድል', relay: 'ቅብብል', toll: 'ኬላ',
  fortress: 'ምሽግ ቤት', gamble_march: 'አደገኛ ሰልፍ', hex: 'ድግምት', trade_off: 'ልውውጥ', sniper: 'አልሞ ተኳሽ',
  guardian: 'ጠባቂ መልአክ', ripple: 'ሞገድ', meteor: 'ተወርዋሪ ኮከብ', earthquake: 'የመሬት መንቀጥቀጥ', stampede: 'ግርግር',
  banish: 'ስደት', jackpot: 'ሎተሪ', phoenix: 'ትንሣኤ', revolution: 'አብዮት', miracle: 'ተአምር',
  overdrive: 'ከፍተኛ ፍጥነት', aegis: 'የብረት ጋሻ', warlord: 'የጦር አለቃ', golden_path: 'ወርቃማ መንገድ',
};

export const FX_AM = {
  jump: n => `ኳስህ +${n}`, back: n => `ኳስህ -${n}`, tax_jump: n => `ኳስህ -${n}`,
  roll: n => `ዳይስህ +${n}`, tax: n => `ዳይስህ -${n}`, min: n => `ዳይስህ ቢያንስ ${n}`,
  foeRoll: n => `የጠላት ዳይስ -${n}`, foeBack: n => `የጠላት ኳስ -${n}`, foeAll: n => `የጠላት ኳሶች -${n}`,
  nosix: () => 'የጠላት 6 ይሰረዛል', lag: n => `የኋላ ኳስህ +${n}`, back_rear: n => `የኋላ ኳስህ -${n}`,
  rally: n => `ኳሶችህ ሁሉ +${n}`, shield: () => 'ኳስህ አንዴ አይበላም', haven: n => `የኳስህ ቀጣይ ጉዞ +${n}`,
  twice: () => 'ሁለቴ ጥለህ ምረጥ', launch: () => 'አንድ ኳስ አውጣ',
};

export const IF_AM = { last: 'መጨረሻ ከሆንክ', base: 'ቤት ኳስ ካለህ', luck: '50% ዕድል' };

export const OLD_CARDS_AM = {
  loaded_roll: 'ዳይስህ ቢያንስ 3', second_wind: 'ሁለቴ ጥለህ ምረጥ', heavy_feet: 'የጠላት ዳይስ -1',
  six_lock: 'የጠላት 6 ይሰረዛል', phantom_step: 'ኳስህ አንዴ አይበላም', star_surge: 'የሁሉም ዳይስ +1',
  truce: 'ከአንድ ጠላት ጋር አንዴ አትበላሉም', shared_fortune: 'ጠላት +1፣ አንተ ቀጣይ 4 ካርድ',
  mark_target: 'ኳስህ ጠላት ከበላ ዳይስህ +2', safe_haven: 'የኳስህ ቀጣይ ጉዞ +1', bounce_back: 'የጠላት ኳስ -3',
  star_magnet: 'ኮከብ አጠገብ ከደረስክ ይስብሃል', lucky_escape: 'ሊበሉት ሲሉ ኳስህ +2 ይሸሻል',
  streak_curse: 'ጠላት ሁለት 6 ከጣለ ተራው ይቃጠላል', double_or_nothing: 'የጠላት ኳስ +4 ወይም ወደ ቤት',
  blood_rush: 'ዳይስህ +2', gamblers_pact: '3 ተራ፦ ዳይስ እጥፍ ወይም 0', star_blind: 'ጠላት ለጊዜው ካርድ አያገኝም',
  rule_break_sixes: 'ሁለት 6 ተራ ያቃጥላል', shifting_safe: 'አንድ መጠለያ ወጥመድ ይሆናል',
  swap_closest: 'ቀዳሚ ኳስህን ከጠላት ጋር ቀይር', twin_six: 'ዳይስህ 6፣ ኳስህ -3', tax_collector: 'ጠላት 6 ካልጣለ ተራው ያልፋል',
  cursed_crown: 'ዳይስህ +1፤ የሚበላህ ዘውዱን ይወስዳል', rule_break_capture: 'ለአንድ ዙር ኳስ አይበላም',
  fortunes_favor: 'ዳይስህ +1',
};
