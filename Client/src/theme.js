import { create } from 'zustand';

const yards = (r, g, y, b) => Object.fromEntries(
  Object.entries({ red: [0, 0, r], green: [9, 0, g], yellow: [9, 9, y], blue: [0, 9, b] })
    .map(([name, [x, yy, [color, c1, c2]]]) => [name, { x, y: yy, color, c1, c2 }]),
);

export const THEMES = {
  classic: {
    flat: false,
    yards: yards(['#e53935', '#ff7b7b', '#b71c1c'], ['#43a047', '#81c784', '#1b5e20'], ['#fdd835', '#fff176', '#f57f17'], ['#1e88e5', '#64b5f6', '#0d47a1']),
    frame: '#1c1c30', frameRx: 16, inner: '#121220', innerStroke: 'rgba(255,255,255,0.15)', innerStrokeW: 2,
    cell: '#eaeaf5', cellStroke: 'rgba(0,0,0,0.25)', cellRx: 6, star: '#ffd700', starStroke: '#b8860b', trap: '#7b1fa2',
    text: '#ffffff', sub: '#b8b8cc', bar: '#33334d', turn: '#ffd700', ring: '#ffd700',
  },
  candy: {
    flat: true,
    yards: yards(['#ff6f91', '#ff8fab', '#f2517a'], ['#4ecf8a', '#72e0a4', '#2fb872'], ['#ffc93c', '#ffda6a', '#f5ad1f'], ['#4db5ff', '#7acbff', '#2c97ee']),
    frame: '#43355c', frameRx: 10, inner: '#fff6e9', innerStroke: '#43355c', innerStrokeW: 5,
    cell: '#fff6e9', cellStroke: '#43355c', cellRx: 3, star: '#ffe45e', starStroke: '#43355c', trap: '#b983ff',
    text: '#43355c', sub: '#7b6d93', bar: '#e9dccb', turn: '#e8590c', ring: '#ff9f1c',
  },
};

let saved = null;
try { saved = localStorage.getItem('ludo-theme'); } catch { /* storage blocked */ }
const first = saved === 'candy' ? 'candy' : 'classic';
document.documentElement.dataset.theme = first;

export const useTheme = create(set => ({
  name: first,
  setTheme: (name) => {
    try { localStorage.setItem('ludo-theme', name); } catch { /* ignore */ }
    document.documentElement.dataset.theme = name;
    set({ name });
  },
}));
