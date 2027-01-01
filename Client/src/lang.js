import { create } from 'zustand';

let saved = null;
try { saved = localStorage.getItem('ludo-lang'); } catch { /* storage blocked */ }

export const useLang = create((set, get) => ({
  lang: saved === 'en' ? 'en' : 'am',
  toggle: () => {
    const lang = get().lang === 'am' ? 'en' : 'am';
    try { localStorage.setItem('ludo-lang', lang); } catch { /* ignore */ }
    set({ lang });
  },
}));

const choose = lang => (en, am) => (lang === 'am' ? am : en);
// in components: const t = useT();  (re-renders when the language changes)
export const useT = () => choose(useLang(s => s.lang));
// outside React, e.g. alerts
export const tr = (en, am) => choose(useLang.getState().lang)(en, am);
