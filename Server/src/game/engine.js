// Server/src/game/engine.js — bonus roll on capture + strict home entry
import { STAR_CELLS, START_CELL, TRACK_LENGTH } from '../../../shared/constants.js';
import { getLegalMoves, getBonusMoves, getCapturesAt } from './moves.js';
import { drawThreeCards, applyCardEffect } from './cards.js';
import { isHome, stepsTraveled } from './board.js';

// join order: the host is blue, then red, green, yellow
const COLOR_ORDER = ['blue', 'red', 'green', 'yellow'];

export function createGameState(players) {
  return {
    phase: 'PLAYING',
    players: players.map((p, i) => ({
      id: p.id,
      name: p.name,
      // two players sit opposite each other
      color: (players.length === 2 ? ['blue', 'green'] : COLOR_ORDER)[i],
      icon: p.icon,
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
    },
    cardOffer: null,
    pendingTarget: null,
    pendingRollChoice: null,
    pendingBonusStep: null,
    ruleBreaks: [],
    winnerId: null,
  };
}

export function rollDice(state, playerId) {
  if (state.winnerId) return { error: 'GAME_OVER' };
  if (state.cardOffer) return { error: 'CARD_OFFER_PENDING' };
  if (state.pendingTarget) return { error: 'TARGET_PENDING' };
  if (state.pendingRollChoice) return { error: 'ROLL_CHOICE_PENDING' };
  if (state.pendingBonusStep) return { error: 'BONUS_STEP_PENDING' };
  if (state.turn.currentPlayerId !== playerId) return { error: 'NOT_YOUR_TURN' };
  if (state.turn.diceValue !== null) return { error: 'ALREADY_ROLLED' };

  const player = state.players.find(p => p.id === playerId);

  for (const t of player.tokens) {
    t.buffs = t.buffs.filter(b => b.type !== 'bonus_steps' || b.consumed);
  }

  let value = rollDie(player);

  const skipEff = player.activeEffects.find(e => e.type === 'skip_next_roll_unless_six' && !e.consumed);
  if (skipEff) {
    skipEff.consumed = true;
    if (value !== 6) {
      state.turn.diceValue = null;
      return { rolled: value, noMoves: true, skipped: true, ...endTurn(state) };
    }
  }

  const forceSix = player.activeEffects.find(e => e.type === 'force_next_roll' && !e.consumed);
  if (forceSix) {
    value = forceSix.value;
    forceSix.consumed = true;
  }

  value = applyRollModifiers(state, player, value);

  const rollTwiceEffect = player.activeEffects.find(e => e.type === 'roll_twice' && !e.consumed);
  if (rollTwiceEffect) {
    rollTwiceEffect.consumed = true;
    const diceA = value;
    const diceB = rollDie(player);
    state.pendingRollChoice = { playerId, diceA, diceB };
    return { rolled: diceA, rollChoice: { diceA, diceB } };
  }

  return finalizeRoll(state, playerId, value);
}

export function chooseRoll(state, playerId, chosen) {
  if (!state.pendingRollChoice || state.pendingRollChoice.playerId !== playerId) {
    return { error: 'NO_ROLL_CHOICE' };
  }
  const { diceA, diceB } = state.pendingRollChoice;
  if (chosen !== 'a' && chosen !== 'b') return { error: 'INVALID_CHOICE' };
  const value = chosen === 'a' ? diceA : diceB;
  state.pendingRollChoice = null;
  return finalizeRoll(state, playerId, value);
}

function finalizeRoll(state, playerId, value) {
  state.turn.diceValue = value;
  // bad-luck streak per player: any six resets it
  const roller = state.players.find(p => p.id === playerId);
  roller.dryRolls = value === 6 ? 0 : (roller.dryRolls || 0) + 1;
  state.turn.sixStreak = value === 6 ? state.turn.sixStreak + 1 : 0;

  const invertedGlobal = state.ruleBreaks.some(rb => rb.type === 'invert_six_forfeit' && rb.global);
  const invertedTarget = state.ruleBreaks.some(
    rb => rb.type === 'invert_six_forfeit' && rb.targetPlayerId === playerId
  );
  const forfeitAt = invertedGlobal || invertedTarget ? 2 : 3;

  if (state.turn.sixStreak >= forfeitAt) {
    state.turn.sixStreak = 0;
    state.turn.diceValue = null;
    return { rolled: value, forfeit: true, ...endTurn(state) };
  }

  const moves = getLegalMoves(state, playerId, value);
  if (moves.length === 0) {
    state.turn.diceValue = null;
    return { rolled: value, noMoves: true, ...endTurn(state) };
  }

  return { rolled: value, moves };
}

// every 3 rolls in a row without a six adds 10 points to the chance of a six
export function sixChance(dryRolls = 0) {
  return Math.min(1, 1 / 6 + 0.1 * Math.floor(dryRolls / 3));
}

function rollDie(player) {
  if (Math.random() < sixChance(player.dryRolls)) return 6;
  return 1 + Math.floor(Math.random() * 5);
}

function applyRollModifiers(state, player, value) {
  let v = value;

  for (const eff of player.activeEffects) {
    if (eff.type === 'permanent_move_delta' && !eff.consumed) {
      eff.consumed = true;
    }
  }

  for (const eff of player.activeEffects) {
    if (eff.consumed) continue;
    if (eff.type === 'min_next_roll') {
      v = Math.max(v, eff.value);
      eff.consumed = true;
    } else if (eff.type === 'next_roll_delta') {
      v = Math.max(eff.min || 1, v + eff.value);
      eff.consumed = true;
    } else if (eff.type === 'nullify_next_six' && value === 6) {
      v = 1 + Math.floor(Math.random() * 6);
      eff.consumed = true;
    } else if (eff.type === 'gamblers_pact' && eff.rollsLeft > 0) {
      v = Math.random() < 0.5 ? v * 2 : 0;
      eff.rollsLeft -= 1;
    }
  }
  return Math.max(0, Math.min(8, v));
}

// whoever arrives on a square knocks the other players' balls off it
function applyCaptures(state, player, token) {
  const captures = getCapturesAt(state, player.id, token.pos);
  const capturesNoBase = state.ruleBreaks.some(rb => rb.type === 'captures_no_base');
  let actualKnockouts = 0;

  for (const cap of captures) {
    const victim = state.players.find(p => p.id === cap.playerId);
    if (!victim) continue;
    if (hasTruceBetween(player, victim)) {
      consumeTruceBetween(player, victim);
      continue;
    }
    if (consumeIgnoreCapture(victim)) continue;

    const vToken = victim.tokens.find(t => t.id === cap.tokenId);
    if (!vToken) continue;
    if (capturesNoBase) continue;

    const escapeBuff = vToken.buffs.find(b => b.type === 'escape_capture_steps' && !b.consumed);
    if (escapeBuff) {
      escapeBuff.consumed = true;
      const cur = stepsTraveled(vToken, victim.color);
      const target = Math.min(56, cur + escapeBuff.value);
      if (target >= 56) {
        vToken.pos = { zone: 'home' };
      } else if (target >= 51) {
        vToken.pos = { zone: 'home_column', index: target - 51 };
      } else {
        vToken.pos = { zone: 'track', index: (START_CELL[victim.color] + target) % TRACK_LENGTH };
      }
      continue;
    }

    const crownEff = victim.activeEffects.find(e => e.type === 'stealable_by_capture');
    if (crownEff) {
      victim.activeEffects = victim.activeEffects.filter(
        e => e !== crownEff && !(e.type === 'permanent_move_delta' && e.value === 2)
      );
      player.activeEffects.push({ type: 'stealable_by_capture', cardId: 'cursed_crown' });
      player.activeEffects.push({ type: 'next_roll_delta', value: 1, min: 1, consumed: false });
    }

    vToken.pos = { zone: 'base' };
    actualKnockouts += 1;
  }

  if (actualKnockouts > 0) {
    const markBuff = token.buffs.find(b => b.type === 'mark_enemy_token' && !b.consumed);
    if (markBuff) {
      markBuff.consumed = true;
      player.activeEffects.push({ type: 'next_roll_delta', value: markBuff.capture_bonus || 2, min: 1, consumed: false });
    }
  }
  captures.knockouts = actualKnockouts;
  return captures;
}

// cards move balls too (forwards or back), so check every ball that changed square
function playCard(state, playerId, tokenId, card, targetOpt) {
  const all = state.players.flatMap(p => p.tokens.map(t => ({ p, t, before: JSON.stringify(t.pos) })));
  applyCardEffect(state, playerId, tokenId, card, targetOpt);
  const moved = all.filter(x => JSON.stringify(x.t.pos) !== x.before)
    .sort((a, b) => (b.p.id === playerId) - (a.p.id === playerId));
  for (const { p, t } of moved) if (t.pos.zone === 'track') applyCaptures(state, p, t);
}

export function moveToken(state, playerId, tokenId) {
  if (state.winnerId) return { error: 'GAME_OVER' };
  if (state.cardOffer) return { error: 'CARD_OFFER_PENDING' };
  if (state.pendingTarget) return { error: 'TARGET_PENDING' };
  if (state.pendingRollChoice) return { error: 'ROLL_CHOICE_PENDING' };
  if (state.pendingBonusStep) return { error: 'BONUS_STEP_PENDING' };
  if (state.turn.currentPlayerId !== playerId) return { error: 'NOT_YOUR_TURN' };
  if (state.turn.diceValue === null) return { error: 'NO_ROLL' };

  const player = state.players.find(p => p.id === playerId);
  const token = player.tokens.find(t => t.id === tokenId);
  const moves = getLegalMoves(state, playerId, state.turn.diceValue);
  const legal = moves.find(m => m.tokenId === tokenId);
  if (!legal) return { error: 'ILLEGAL_MOVE' };

  const fromPos = { ...token.pos };
  const rolledValue = state.turn.diceValue;

  let finalPos = { ...legal.to };

  const magnet = player.activeEffects.find(e => e.type === 'snap_to_star_within' && !e.consumed);
  if (magnet && finalPos.zone === 'track') {
    let bestStar = null;
    let bestDist = 999;
    for (const sIdx of STAR_CELLS) {
      if (token.usedStars.includes(sIdx)) continue;
      const dist = (sIdx - finalPos.index + TRACK_LENGTH) % TRACK_LENGTH;
      if (dist <= magnet.value && dist > 0 && dist < bestDist) {
        bestDist = dist;
        bestStar = sIdx;
      }
    }
    if (bestStar !== null) {
      finalPos = { zone: 'track', index: bestStar };
      magnet.consumed = true;
    }
  }

  token.pos = finalPos;
  for (const b of token.buffs) if (b.type === 'star_haven') b.consumed = true;
  const reachedHome = finalPos.zone === 'home';

  const captures = applyCaptures(state, player, token);
  const actualKnockouts = captures.knockouts;

  const movedPayload = {
    playerId,
    tokenId,
    from: fromPos,
    to: token.pos,
    rolled: rolledValue,
    captures,
  };

  const trapped = token.pos.zone === 'track' &&
    state.ruleBreaks.some(rb => rb.type === 'random_safe_trap' && rb.cell === token.pos.index);
  if (trapped) {
    token.pos = { zone: 'base' };
    movedPayload.trapped = true;
  }

  const starIndex = STAR_CELLS.indexOf(token.pos.index);
  const canTrigger =
    token.pos.zone === 'track' &&
    starIndex !== -1 &&
    !token.usedStars.includes(starIndex) &&
    !isStarBlocked(player);

  if (canTrigger) {
    state.cardOffer = {
      playerId,
      tokenId,
      starIndex,
      cards: drawThreeCards(state, player),
    };
    return { moved: movedPayload, cardOffer: state.cardOffer };
  }

  const bonusMoves = getBonusMoves(state, playerId);
  if (bonusMoves.length > 0) {
    state.pendingBonusStep = { playerId, options: bonusMoves };
    return {
      moved: movedPayload,
      bonusPending: { playerId, options: bonusMoves },
    };
  }

  return {
    moved: movedPayload,
    ...checkHomeAndEndTurn(state, playerId, rolledValue, reachedHome, actualKnockouts > 0),
  };
}

export function applyBonusStep(state, playerId, tokenId) {
  if (!state.pendingBonusStep || state.pendingBonusStep.playerId !== playerId) {
    return { error: 'NO_BONUS_PENDING' };
  }
  const options = state.pendingBonusStep.options || [];
  const legal = options.find(m => m.tokenId === tokenId);
  if (!legal) return { error: 'ILLEGAL_BONUS_MOVE' };

  const player = state.players.find(p => p.id === playerId);
  const token = player.tokens.find(t => t.id === tokenId);
  if (!token) return { error: 'NO_TOKEN' };

  const fromPos = { ...token.pos };
  const bonusBuff = token.buffs.find(b => b.type === 'bonus_steps' && !b.consumed);
  if (bonusBuff) bonusBuff.consumed = true;

  token.pos = { ...legal.to };
  state.pendingBonusStep = null;

  const captures = getCapturesAt(state, playerId, token.pos);
  for (const cap of captures) {
    const victim = state.players.find(p => p.id === cap.playerId);
    const vToken = victim?.tokens.find(t => t.id === cap.tokenId);
    if (vToken) vToken.pos = { zone: 'base' };
  }

  const movedPayload = {
    playerId,
    tokenId,
    from: fromPos,
    to: token.pos,
    rolled: bonusBuff?.value || 0,
    captures,
    isBonus: true,
  };

  const reachedHome = token.pos.zone === 'home';
  return { moved: movedPayload, ...checkHomeAndEndTurn(state, playerId, 0, reachedHome, captures.length > 0) };
}

export function resolveCardOffer(state, playerId, cardId) {
  const offer = state.cardOffer;
  if (!offer || offer.playerId !== playerId) return { error: 'NO_OFFER' };
  if (cardId !== null && !offer.cards.some(c => c.id === cardId)) {
    return { error: 'INVALID_CARD' };
  }

  const player = state.players.find(p => p.id === playerId);
  const token = player.tokens.find(t => t.id === offer.tokenId);
  if (token && !token.usedStars.includes(offer.starIndex)) {
    token.usedStars.push(offer.starIndex);
  }

  if (cardId === null) {
    state.cardOffer = null;
    return {
      resolved: { playerId, cardId: null, card: null },
      ...checkHomeAndEndTurn(state, playerId, state.turn.diceValue),
    };
  }

  const card = offer.cards.find(c => c.id === cardId);
  const targetReq = cardTargetRequirement(card);
  state.cardOffer = null;

  if (targetReq) {
    const options =
      targetReq === 'opponent'
        ? state.players
            .filter(p => p.id !== playerId)
            .filter(p => !(card.id === 'swap_closest' || card.fx?.some(f => f.op === 'foeAll')) ||
              p.tokens.some(t => t.pos.zone === 'track' || t.pos.zone === 'home_column'))
            .map(p => ({ id: p.id, name: p.name, color: p.color }))
        : getOpponentTokenOptions(state, playerId);
    // no valid target: the card fizzles instead of freezing the match
    if (options.length === 0) {
      return {
        resolved: { playerId, cardId, card },
        ...checkHomeAndEndTurn(state, playerId, state.turn.diceValue),
      };
    }
    state.pendingTarget = {
      playerId,
      tokenId: offer.tokenId,
      cardId: card.id,
      card,
      targetType: targetReq,
      options,
    };
    return {
      resolved: { playerId, cardId: card, needsTarget: targetReq },
      pendingTarget: state.pendingTarget,
    };
  }

  playCard(state, playerId, offer.tokenId, card);
  return {
    resolved: { playerId, cardId, card },
    ...checkHomeAndEndTurn(state, playerId, state.turn.diceValue),
  };
}

export function resolveCardTarget(state, playerId, targetId) {
  if (!state.pendingTarget || state.pendingTarget.playerId !== playerId) {
    return { error: 'NO_TARGET_PENDING' };
  }
  const pt = state.pendingTarget;
  const valid = pt.options.some(o => o.id === targetId);
  if (!valid) return { error: 'INVALID_TARGET' };

  state.pendingTarget = null;
  playCard(state, playerId, pt.tokenId, pt.card, { targetId });
  return {
    resolved: { playerId, cardId: pt.cardId, card: pt.card, targetId },
    ...checkHomeAndEndTurn(state, playerId, state.turn.diceValue),
  };
}

function cardTargetRequirement(card) {
  if (card.fx) return card.pick;
  if (card.id === 'bounce_back') return 'opponent_token';
  if (card.target === 'chosen_opponent') return 'opponent';
  if (['heavy_feet', 'six_lock', 'truce', 'shared_fortune', 'streak_curse', 'star_blind', 'bounce_back', 'swap_closest', 'tax_collector'].includes(card.id)) {
    return 'opponent';
  }
  if (card.id === 'double_or_nothing') return 'opponent_token';
  return null;
}

function getOpponentTokenOptions(state, playerId) {
  const opts = [];
  for (const p of state.players) {
    if (p.id === playerId) continue;
    for (const t of p.tokens) {
      if (t.pos.zone === 'home' || t.pos.zone === 'base') continue;
      opts.push({
        id: `${p.id}:${t.id}`,
        playerId: p.id,
        playerName: p.name,
        tokenId: t.id,
        labelEn: `${p.icon || ''} ${p.name}: ball (${stepsTraveled(t, p.color)} squares along)`,
        label: `${p.icon || ''} ${p.name}፦ ኳስ (${stepsTraveled(t, p.color)} እርምጃ የሄደ)`,
      });
    }
  }
  return opts;
}

function consumeIgnoreCapture(player) {
  for (const t of player.tokens) {
    const b = t.buffs.find(b => b.type === 'ignore_capture_once' && !b.consumed);
    if (b) {
      b.consumed = true;
      return true;
    }
  }
  return false;
}

function hasTruceBetween(a, b) {
  const ea = a.activeEffects.find(e => e.type === 'truce_with' && e.targetId === b.id && !e.consumed);
  const eb = b.activeEffects.find(e => e.type === 'truce_with' && e.targetId === a.id && !e.consumed);
  return !!(ea && eb);
}

function consumeTruceBetween(a, b) {
  const ea = a.activeEffects.find(e => e.type === 'truce_with' && e.targetId === b.id && !e.consumed);
  const eb = b.activeEffects.find(e => e.type === 'truce_with' && e.targetId === a.id && !e.consumed);
  if (ea) ea.consumed = true;
  if (eb) eb.consumed = true;
}

function isStarBlocked(player) {
  return player.activeEffects.some(e => e.type === 'block_star_triggers' && (e.lapsLeft ?? 1) > 0);
}

function checkHomeAndEndTurn(state, playerId, rolledValue, reachedHome = false, capturedEnemy = false) {
  const player = state.players.find(p => p.id === playerId);
  if (player.tokens.every(t => t.pos.zone === 'home')) {
    state.winnerId = playerId;
    state.phase = 'GAME_OVER';
    return { gameOver: { winnerId: playerId, winnerName: player.name } };
  }

  // Bonus roll on 6, entering home, or knocking out an opponent's token
  if (rolledValue === 6 || reachedHome || capturedEnemy) {
    state.turn.diceValue = null;
    return { nextPlayerId: playerId, bonusRoll: true };
  }

  return endTurn(state);
}

// a player quit mid-game: take their tokens off and keep the turn order moving
export function removePlayer(state, playerId) {
  if (!state.players.some(p => p.id === playerId)) return;
  if (state.turn.currentPlayerId === playerId) {
    state.cardOffer = null;
    state.pendingTarget = null;
    state.pendingRollChoice = null;
    state.pendingBonusStep = null;
    endTurn(state);
  }
  state.players = state.players.filter(p => p.id !== playerId);
  const pt = state.pendingTarget;
  if (pt) {
    pt.options = pt.options.filter(o => (o.playerId || o.id) !== playerId);
    if (pt.options.length === 0) {
      state.pendingTarget = null;
      checkHomeAndEndTurn(state, pt.playerId, state.turn.diceValue);
    }
  }
}

function endTurn(state) {
  state.turn.diceValue = null;
  state.turn.sixStreak = 0;
  // count down timed effects once per finished turn
  for (const rb of state.ruleBreaks) rb.turnsLeft -= 1;
  state.ruleBreaks = state.ruleBreaks.filter(rb => rb.turnsLeft > 0);
  const ending = state.players.find(p => p.id === state.turn.currentPlayerId);
  for (const e of ending.activeEffects) if (e.type === 'block_star_triggers') e.lapsLeft -= 1 / 8;
  const idx = state.players.findIndex(p => p.id === state.turn.currentPlayerId);
  state.turn.currentPlayerId = state.players[(idx + 1) % state.players.length].id;
  return { nextPlayerId: state.turn.currentPlayerId };
}

export { getLegalMoves };