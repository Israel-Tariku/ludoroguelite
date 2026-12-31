// server/src/rooms.js — room lifecycle
import { createGameState } from './game/engine.js';

const rooms = new Map();

const ICONS = ['🦁', '🐯', '🦊', '🐼', '🐸', '🐵', '🦅', '🐺', '🐙', '🦄', '🐲', '🦉'];
function freeIcon(players) {
  const free = ICONS.filter(i => !players.some(p => p.icon === i));
  return free[Math.floor(Math.random() * free.length)];
}

export function createRoom(playerName, character) {
  const code = Math.random().toString(36).slice(2, 6).toUpperCase();
  const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
  rooms.set(code, {
    code,
    players: [{ id: playerId, name: playerName, character, icon: freeIcon([]) }],
    state: null,
    hostId: playerId,
    createdAt: Date.now(),
  });
  return { code, playerId };
}

export function joinRoom(code, playerName, character) {
  const room = rooms.get(code);
  if (!room) return { error: 'ROOM_NOT_FOUND' };
  if (room.state) return { error: 'GAME_STARTED' };
  if (room.players.length >= 4) return { error: 'ROOM_FULL' };
  const playerId = `p_${Math.random().toString(36).slice(2, 9)}`;
  room.players.push({ id: playerId, name: playerName, character, icon: freeIcon(room.players) });
  return { code, playerId, players: room.players };
}

export function startGame(code) {
  const room = rooms.get(code);
  if (!room) return { error: 'ROOM_NOT_FOUND' };
  if (room.players.length < 2) return { error: 'NEED_AT_LEAST_2' };
  room.state = createGameState(room.players);
  return { state: room.state };
}

export function getRoom(code) { return rooms.get(code); }
export function deleteRoom(code) { rooms.delete(code); }
export function getPlayerBySocket(socketId, roomsMap) {
  for (const room of roomsMap.values()) {
    const p = room.players.find(pl => pl.socketId === socketId);
    if (p) return { room, player: p };
  }
  return null;
}