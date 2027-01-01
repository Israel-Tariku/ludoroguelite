// Client/src/store/gameStore.js — Zustand store
import { create } from 'zustand';

let rollCount = 0;

// per-tab, so a refresh keeps your seat
const saveSession = ({ code, playerId }, local = false) =>
  sessionStorage.setItem('ludo-session', JSON.stringify({ code, playerId, local }));

export const useGameStore = create((set, get) => ({
  socket: null,
  roomCode: null,
  playerId: null,
  players: [],
  state: null,
  lastRoll: null,
  lastMove: null,
  cardOffer: null,
  pendingTarget: null,
  rollChoice: null,
  bonusPending: null,
  lastCardResolved: null,
  gameOver: null,
  error: null,
  diceSettled: true,
  local: false, // several players sharing this device
  hostId: null,

  setSocket: (socket) => set({ socket }),
  setError: (error) => set({ error }),

  // the server state is the source of truth for popups, so a missed event can't strand them
  setState: (state) =>
    set({
      state,
      // on a shared device, whoever's turn it is controls the screen
      ...(get().local ? { playerId: state.turn.currentPlayerId } : {}),
      cardOffer: state.cardOffer,
      pendingTarget: state.pendingTarget,
      rollChoice: state.pendingRollChoice,
      bonusPending: state.pendingBonusStep,
    }),
  rejoin: () => {
    let saved = null;
    try { saved = JSON.parse(sessionStorage.getItem('ludo-session')); } catch { /* ignore */ }
    const code = get().roomCode || saved?.code;
    const local = get().local || !!saved?.local;
    const playerId = (local ? get().hostId : get().playerId) || saved?.playerId;
    if (!code || !playerId) return;
    get().socket.emit('room:rejoin', { code, playerId }, (res) => {
      if (res.error) {
        sessionStorage.removeItem('ludo-session');
        set({ roomCode: null, playerId: null, players: [], state: null, error: res.error });
        return;
      }
      set({ roomCode: res.code, playerId: res.playerId, players: res.players, local, hostId: local ? res.playerId : null });
    });
  },
  setPlayers: (players) => set({ players }),

  onRolled: (payload) =>
    set({
      lastRoll: { ...payload, id: ++rollCount },
      diceSettled: false,
      rollChoice: null,
      lastCardResolved: null,
    }),
  onRollChoice: (payload) => set({ rollChoice: payload }),
  setDiceSettled: (v) => set({ diceSettled: v }),
  onMoved: (payload) =>
    set((prev) => ({
      lastMove: { ...payload, _uid: (prev.lastMove?._uid || 0) + 1 },
      lastRoll: null,
      diceSettled: true,
    })),
  onCardOffer: (offer) => set({ cardOffer: offer, diceSettled: true }),
  onCardTargetRequest: (req) => set({ pendingTarget: req, cardOffer: null }),
  onBonusPending: (bp) => set({ bonusPending: bp }),
  onCardResolved: (resolved) =>
    set({
      cardOffer: null,
      pendingTarget: null,
      lastCardResolved: { ...resolved, at: Date.now() },
    }),
  onGameOver: (payload) => set({ gameOver: payload }),

  createRoom: (name, character) => {
    get().socket.emit('room:create', { name, character }, (res) => {
      saveSession(res);
      set({ roomCode: res.code, playerId: res.playerId, players: res.players });
    });
  },
  joinRoom: (code, name, character) => {
    get().socket.emit('room:join', { code, name, character }, (res) => {
      if (res.error) return set({ error: res.error });
      saveSession(res);
      set({ roomCode: res.code, playerId: res.playerId, players: res.players });
    });
  },
  createLocal: (names) => {
    get().socket.emit('room:createLocal', { names }, (res) => {
      saveSession(res, true);
      set({ roomCode: res.code, playerId: res.playerId, hostId: res.playerId, local: true, players: res.players });
      get().startGame();
    });
  },
  startGame: () => {
    get().socket.emit('game:start', { code: get().roomCode }, () => {});
  },
  roll: () => {
    get().socket.emit('turn:roll', { code: get().roomCode, playerId: get().playerId });
  },
  chooseRoll: (chosen) => {
    set({ rollChoice: null, lastRoll: null });
    get().socket.emit('roll:choose', {
      code: get().roomCode,
      playerId: get().playerId,
      chosen,
    });
  },
  move: (tokenId) => {
    get().socket.emit('turn:move', {
      code: get().roomCode,
      playerId: get().playerId,
      tokenId,
    });
  },
  takeBonusStep: (tokenId) => {
    set({ bonusPending: null });
    get().socket.emit('bonus:step', {
      code: get().roomCode,
      playerId: get().playerId,
      tokenId,
    });
  },
  pickCard: (cardId) => {
    get().socket.emit('card:pick', {
      code: get().roomCode,
      playerId: get().playerId,
      cardId,
    });
  },
  pickTarget: (targetId) => {
    get().socket.emit('card:target', {
      code: get().roomCode,
      playerId: get().playerId,
      targetId,
    });
  },
}));