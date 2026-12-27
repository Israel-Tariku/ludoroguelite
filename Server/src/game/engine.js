// Server/src/game/engine.js — authoritative turn state machine
import { STAR_CELLS } from '../../../shared/constants.js';
import { getLegalMoves, getCapturesAt } from './moves.js';
import { drawThreeCards, applyCardEffect } from './cards.js';

const COLOR_ORDER_2 = ['red', 'yellow'];
const COLOR_ORDER_3 = ['red', 'green', 'blue'];
const COLOR_ORDER_4 = ['red', 'green', 'yellow', 'blue'];

export function createGameState(players) {
  const order =
    players.length === 2 ? COLOR_ORDER_2 :
    players.length === 3 ? COLOR_ORDER_3 :
    COLOR_ORDER_4;

  return {
    phase: 'PLAYING',
    players: players.map((p, i) => ({
      id: p.id,
      name: p.name,
      color: order[i],
      character: p.character,
      tokens: [0, 1, 2, 3].map(t => ({
        id: t,
        pos: { zone: 'base' },
        usedStars: [],
        buffs: [],
      })),
      activeEffects: [],
    })),
    turn: {
      currentPlayerId: players[0].id,
      diceValue: null,
      sixStreak: 0,
      mustMoveTokenId: null,
    },
    cardOffer: null,
    ruleBreaks: [],
    winnerId: null,
  };
}

function moveKey(move) {
  const p = move.to;
  if (p.zone === 'track') return `track:${p.index}`;
  if (p.zone === 'home_column') return `home_col:${p.index}`;
  if (p.zone === 'home') return 'home';
  return JSON.stringify(p);
}

export function rollDice(state, playerId) {
  if (state.winnerId) return { error: 'GAME_OVER' };
  if (state.cardOffer) return { error: 'CARD_OFFER_PENDING' };
  if (state.turn.currentPlayerId !== playerId) return { error: 'NOT_YOUR_TURN' };
  if (state.turn.diceValue !== null) return { error: 'ALREADY_ROLLED' };

  const player = state.players.find(p => p.id === playerId);
  let value = 1 + Math.floor(Math.random() * 6);

  value = applyRollModifiers(state, player, value);

  state.turn.diceValue = value;
  state.turn.mustMoveTokenId = null;

  if (value === 6) {
    state.turn.sixStreak += 1;
  } else {
    state.turn.sixStreak = 0;
  }

  const inverted = state.ruleBreaks.some(rb => rb.type === 'invert_six_forfeit' && rb.expires !== 'used');
  const forfeitAt = inverted ? 2 : 3;

  if (state.turn.sixStreak >= forfeitAt) {
    state.turn.sixStreak = 0;
    state.turn.diceValue = null;
    state.turn.mustMoveTokenId = null;
    return { rolled: value, forfeit: true, ...endTurn(state) };
  }

  const moves = getLegalMoves(state, playerId, value);
  if (moves.length === 0) {
    state.turn.diceValue = null;
    return { rolled: value, noMoves: true, ...endTurn(state) };
  }

  // ALWAYS let the player choose when launching from base (from.zone === 'base')
  const hasBaseLaunch = moves.some(m => m.from.zone === 'base');

  if (!hasBaseLaunch) {
    const distinctDestinations = new Set(moves.map(moveKey));
    if (distinctDestinations.size === 1) {
      const chosen = moves[0];
      state.turn.mustMoveTokenId = chosen.tokenId;
      return { rolled: value, autoMove: chosen };
    }
  }

  return { rolled: value, moves };
}

function applyRollModifiers(state, player, value) {
  let v = value;
  for (const eff of player.activeEffects) {
    if (eff.consumed) continue;
    if (eff.type === 'min_next_roll') {
      v = Math.max(v, eff.value);
      eff.consumed = true;
    } else if (eff.type === 'next_roll_delta') {
      v = Math.max(eff.min || 1, v + eff.value);
      eff.consumed = true;
    }
  }
  return v;
}

export function moveToken(state, playerId, tokenId) {
  if (state.winnerId) return { error: 'GAME_OVER' };
  if (state.cardOffer) return { error: 'CARD_OFFER_PENDING' };
  if (state.turn.currentPlayerId !== playerId) return { error: 'NOT_YOUR_TURN' };
  if (state.turn.diceValue === null) return { error: 'NO_ROLL' };

  const player = state.players.find(p => p.id === playerId);
  const token = player.tokens.find(t => t.id === tokenId);
  const moves = getLegalMoves(state, playerId, state.turn.diceValue);
  const legal = moves.find(m => m.tokenId === tokenId);
  if (!legal) return { error: 'ILLEGAL_MOVE' };

  const fromPos = { ...token.pos };
  const rolledValue = state.turn.diceValue;

  state.turn.mustMoveTokenId = null;
  token.pos = legal.to;

  const captures = getCapturesAt(state, playerId, token.pos);
  for (const cap of captures) {
    const victim = state.players.find(p => p.id === cap.playerId);
    const vToken = victim.tokens.find(t => t.id === cap.tokenId);
    vToken.pos = { zone: 'base' };
  }

  const starIndex = STAR_CELLS.indexOf(token.pos.index);
  const canTrigger =
    token.pos.zone === 'track' &&
    starIndex !== -1 &&
    !token.usedStars.includes(starIndex);

  const movedPayload = {
    playerId,
    tokenId,
    from: fromPos,
    to: token.pos,
    rolled: rolledValue,
    captures,
  };

  if (canTrigger) {
    state.cardOffer = {
      playerId,
      tokenId,
      starIndex,
      cards: drawThreeCards(state),
    };
    return { moved: movedPayload, cardOffer: state.cardOffer };
  }

  return {
    moved: movedPayload,
    ...checkHomeAndEndTurn(state, playerId, rolledValue),
  };
}

export function resolveCardOffer(state, playerId, cardId) {
  const offer = state.cardOffer;
  if (!offer || offer.playerId !== playerId) return { error: 'NO_OFFER' };
  if (cardId !== null && !offer.cards.some(c => c.id === cardId)) {
    return { error: 'INVALID_CARD' };
  }

  const player = state.players.find(p => p.id === playerId);
  const token = player.tokens.find(t => t.id === offer.tokenId);

  if (!token.usedStars.includes(offer.starIndex)) {
    token.usedStars.push(offer.starIndex);
  }

  let applied = null;
  if (cardId !== null) {
    const card = offer.cards.find(c => c.id === cardId);
    applyCardEffect(state, playerId, offer.tokenId, card);
    applied = card;
  }

  state.cardOffer = null;
  const rolledValue = state.turn.diceValue;
  return {
    resolved: { playerId, cardId, card: applied },
    ...checkHomeAndEndTurn(state, playerId, rolledValue),
  };
}

function checkHomeAndEndTurn(state, playerId, rolledValue) {
  const player = state.players.find(p => p.id === playerId);
  if (player.tokens.every(t => t.pos.zone === 'home')) {
    state.winnerId = playerId;
    state.phase = 'GAME_OVER';
    return { gameOver: { winnerId: playerId } };
  }

  if (rolledValue === 6) {
    state.turn.diceValue = null;
    state.turn.mustMoveTokenId = null;
    return { nextPlayerId: playerId, bonusRoll: true };
  }

  return endTurn(state);
}

function endTurn(state) {
  state.turn.diceValue = null;
  state.turn.mustMoveTokenId = null;
  state.turn.sixStreak = 0;
  const idx = state.players.findIndex(p => p.id === state.turn.currentPlayerId);
  state.turn.currentPlayerId = state.players[(idx + 1) % state.players.length].id;
  return { nextPlayerId: state.turn.currentPlayerId };
}

export { getLegalMoves };