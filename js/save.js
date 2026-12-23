// Best score, bank balance and upgrades, kept in this browser.
const KEY = 'tuk-tuk-hustle-v1';
export const save = { best: 0, bank: 500, shifts: 0, energy: 80, carrom: 0, omi: 0, cricket: 0, volley: 0, story: 0, muted: false, music: true, up: { engine: 0, tyres: 0, seats: 0, horn: 0 } };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || '{}'), num = (v, max = 1e9) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  save.best = num(s.best); if ('bank' in s) save.bank = num(s.bank); if ('energy' in s) save.energy = num(s.energy, 100); save.carrom = num(s.carrom); save.omi = num(s.omi); save.cricket = num(s.cricket); save.volley = num(s.volley); save.story = num(s.story, 99); save.shifts = num(s.shifts); save.muted = !!s.muted; save.music = s.music !== false;
  for (const k in save.up) save.up[k] = num(s.up?.[k], 3);
} catch { /* storage unavailable: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* same */ } }

export const COSTS = [1500, 3500, 7000];
