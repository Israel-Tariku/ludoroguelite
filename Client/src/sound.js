// All sounds are synthesized with Web Audio, so there are no files to download.
let ctx = null;
let muted = false;
try { muted = localStorage.getItem('ludo-muted') === '1'; } catch { /* storage blocked */ }

// browsers only allow audio after the player has tapped or pressed something
const unlock = () => {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume();
};
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', unlock);

export const isMuted = () => muted;
export const toggleMuted = () => {
  muted = !muted;
  try { localStorage.setItem('ludo-muted', muted ? '1' : '0'); } catch { /* ignore */ }
  return muted;
};

// notes: [frequency, startSeconds, durationSeconds, endFrequency?]
function play(notes, type = 'sine', volume = 0.15, delay = 0) {
  if (muted || !ctx || ctx.state !== 'running') return;
  for (const [freq, at, dur, to] of notes) {
    const t = ctx.currentTime + delay + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  }
}

export const sfx = {
  roll: () => play([0, 1, 2, 3, 4].map(i => [180 + Math.random() * 220, i * 0.045, 0.035]), 'square', 0.07),
  hop: () => play([[420, 0, 0.06, 640]], 'triangle', 0.12),
  capture: (d) => play([[520, 0, 0.3, 80]], 'sawtooth', 0.14, d),
  home: (d) => play([[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.25]], 'triangle', 0.18, d),
  cardOffer: (d) => play([[660, 0, 0.15], [880, 0.08, 0.15], [1320, 0.16, 0.3]], 'sine', 0.14, d),
  cardPick: () => play([[440, 0, 0.1], [880, 0.07, 0.2]], 'triangle', 0.15),
  yourTurn: (d) => play([[740, 0, 0.1], [988, 0.12, 0.18]], 'sine', 0.12, d),
  noMove: () => play([[220, 0, 0.25, 140]], 'square', 0.07, 0.25),
  win: () => play([523, 659, 784, 1047, 784, 1047].map((f, i) => [f, i * 0.14, 0.25]), 'triangle', 0.2),
};
