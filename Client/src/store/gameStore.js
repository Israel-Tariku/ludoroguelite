// Client/src/store/gameStore.js — Zustand store
import { create } from 'zustand';

export const useGameStore = create((set, get) => ({
  socket: null,
  roomCode: null,
  playerId: null,
  players: [],
  state: null,
  lastRoll: null,
  lastMove: null,
  cardOffer: null,
  lastCardResolved: null,
  gameOver: null,
  error: null,
  diceSettled: true,

  setSocket: (socket) => set({ socket }),
  setError: (error) => set({ error }),

  setState: (state) => set({ state }),
  setPlayers: (players) => set({ players }),

  onRolled: (payload) => set({ lastRoll: payload, diceSettled: false }),
  setDiceSettled: (v) => set({ diceSettled: v }),
  onMoved: (payload) => set({ lastMove: payload, diceSettled: true }),
  onCardOffer: (offer) => set({ cardOffer: offer, diceSettled: true }),
  onCardResolved: (resolved) => set({ cardOffer: null, lastCardResolved: resolved }),
  onGameOver: (payload) => set({ gameOver: payload }),

  createRoom: (name, character) => {
    get().socket.emit('room:create', { name, character }, (res) => {
      set({ roomCode: res.code, playerId: res.playerId, players: res.players });
    });
  },
  joinRoom: (code, name, character) => {
    get().socket.emit('room:join', { code, name, character }, (res) => {
      if (res.error) return set({ error: res.error });
      set({ roomCode: res.code, playerId: res.playerId, players: res.players });
    });
  },
  startGame: () => {
    get().socket.emit('game:start', { code: get().roomCode }, () => {});
  },
  roll: () => {
    get().socket.emit('turn:roll', { code: get().roomCode, playerId: get().playerId });
  },
  move: (tokenId) => {
    get().socket.emit('turn:move', { code: get().roomCode, playerId: get().playerId, tokenId });
  },
  pickCard: (cardId) => {
    get().socket.emit('card:pick', { code: get().roomCode, playerId: get().playerId, cardId });
  },
}));