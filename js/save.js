// Best score, money, home, vehicles and everything else that belongs to the player, kept in this browser.
const KEY = 'tuk-tuk-hustle-v1';
export const save = { best: 0, bank: 500, shifts: 0, energy: 80, carrom: 0, omi: 0, cricket: 0, volley: 0, story: 0, muted: false, music: true, name: '', lang: 'si', health: 100, day: 1, hour: 7.5, seen: false, intro: false, at: null, house: 0, extra: [], own: [], rent: [], works: {}, jobs: [], runs: 0, respect: 0, track: '', goals: null, cars: {}, up: { engine: 0, tyres: 0, seats: 0, horn: 0 } };
try {
  const s = JSON.parse(localStorage.getItem(KEY) || '{}'), num = (v, max = 1e9) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
  save.best = num(s.best); if ('bank' in s) save.bank = num(s.bank); if ('energy' in s) save.energy = num(s.energy, 100); save.carrom = num(s.carrom); save.omi = num(s.omi); save.cricket = num(s.cricket); save.volley = num(s.volley); save.story = num(s.story, 99); save.shifts = num(s.shifts); save.muted = !!s.muted; save.music = s.music !== false;
  save.name = typeof s.name === 'string' ? s.name.slice(0, 16) : ''; if (s.lang === 'en') save.lang = 'en'; if ('health' in s) save.health = Math.max(5, num(s.health, 100)); save.day = Math.max(1, num(s.day)); if (Number.isFinite(s.hour)) save.hour = Math.max(0, Math.min(23.99, s.hour)); save.intro = !!s.intro; save.seen = !!s.seen || save.story > 0; if (Array.isArray(s.at) && s.at.length === 3 && s.at.every(Number.isFinite)) save.at = s.at;
  save.house = num(s.house, 5); const words = v => Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 60) : [], counts = v => Array.isArray(v) ? v.filter(Number.isInteger).slice(0, 40) : []; save.extra = words(s.extra); save.jobs = words(s.jobs); save.own = counts(s.own); save.rent = counts(s.rent); if (s.works && typeof s.works === 'object') for (const k in s.works) save.works[k] = num(s.works[k], 3); save.runs = num(s.runs); save.respect = num(s.respect); save.track = typeof s.track === 'string' ? s.track : ''; if (typeof s.goals === 'boolean') save.goals = s.goals;
  if (s.cars && typeof s.cars === 'object') for (const k in s.cars) { const p = s.cars[k]; if (/^\d{1,2}$/.test(k) && Array.isArray(p) && p.length === 3 && p.every(n => Number.isFinite(n) && Math.abs(n) < 400)) save.cars[k] = p; }
  for (const k in save.up) save.up[k] = num(s.up?.[k], 3);
} catch { /* storage unavailable: play without saving */ }
export function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* same */ } }

export const COSTS = [1500, 3500, 7000];
