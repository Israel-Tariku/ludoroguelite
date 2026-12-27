import { START_CELL, TRACK_LENGTH, STAR_CELLS, SAFE_CELLS } from '../../../shared/constants.js';

export function isInBase(token) { return token.pos.zone === 'base'; }
export function isHome(token) { return token.pos.zone === 'home'; }
export function isInHomeColumn(token) { return token.pos.zone === 'home_column'; }

export function stepsTraveled(token, color) {
  if (isInBase(token)) return -1;
  if (isHome(token)) return 57;
  if (isInHomeColumn(token)) return 51 + token.pos.index;
  return (token.pos.index - START_CELL[color] + TRACK_LENGTH) % TRACK_LENGTH;
}

export function advanceToken(token, color, steps) {
  const current = stepsTraveled(token, color);
  if (current < 0) return { pos: { zone: 'track', index: START_CELL[color] }, landedExact: false, finished: false };
  const next = current + steps;
  if (next > 57) return null;
  if (next === 57) return { pos: { zone: 'home' }, landedExact: true, finished: true };
  if (next >= 51) return { pos: { zone: 'home_column', index: next - 51 }, landedExact: true, finished: false };
  return { pos: { zone: 'track', index: (START_CELL[color] + next) % TRACK_LENGTH }, landedExact: true, finished: false };
}

export function isStarCell(index) { return STAR_CELLS.includes(index); }
export function isSafeCell(index) { return SAFE_CELLS.includes(index); }