// What people can look like: the player's own choices, and everybody else who only passes through.
import { save } from './save.js';
import { SEASON } from './calendar.js';
import { HERO } from './models.js';
import { choose } from './faces.js';
import { FACES, BROWS, EYES, PARTS, FORMS, SHAPE, nearest } from './visage.js';

export const SKINS = ['#d9a585', '#c08a62', '#a56e49', '#8b5a3c', '#74492f', '#5b3825'], HAIRS = ['#13100e', '#2e1d14', '#5a3520', '#7a2f1c', '#77736e', '#d9d5cc'];
export const CLOTH = ['#f3f1ea', '#7f9fbd', '#1f4585', '#2f7f86', '#2e7d5b', '#8fae4a', '#e2b13c', '#d9671f', '#b3271f', '#a84a63', '#5b2a68', '#23262b'], LOWER = ['#2f3a4b', '#23262b', '#6f7f93', '#7a5a3a', '#c4b48a', '#6b2a2a', '#4a5a3c', '#35617c', '#5b2a68', '#a84a63', '#d9b13a', '#f3f1ea'];
// Every choice: what it is called, what can be picked, and for whom.
export const STYLES = { m: ['short', 'crop', 'curly', 'long', 'knot', 'bald'], f: ['bun', 'plait', 'loose', 'bob', 'pony', 'curly'] }, BEARDS = ['none', 'stubble', 'moustache', 'goatee', 'full'], SPECS = ['none', 'clear', 'dark'], HATS = ['none', 'cap', 'brim', ...(SEASON ? ['santa'] : [])], CUTS = ['plain', 'stripe'], WEAR = { m: ['trousers', 'sarong'], f: ['trousers', 'skirt', 'saree'] };
export const AGES = ['young', 'middle', 'old'];
export const FIRST = { f: 0, skin: 2, style: 'short', hair: 0, beard: 'none', specs: 'none', hat: 'cap', hatc: 8, top: 1, cut: 'plain', wear: 'trousers', low: 0 };
const one = (v, list, or) => list.includes(v) ? v : or, nth = (v, list, or) => Number.isInteger(v) && v >= 0 && v < list.length ? v : or;
// Whatever was stored, a complete set of choices comes out.
export function choices(s = save.look) {
  const o = { ...FIRST, ...(s && typeof s === 'object' ? s : {}) }, k = o.f ? 'f' : 'm'; o.f = o.f ? 1 : 0;
  const hair = nth(o.hair, HAIRS, 0), d = done(o, k, hair); return { ...d, ...own(o, k, d, !!s) };
}
// The face itself. Whoever has none yet keeps the head they had.
function own(o, k, d, saved) {
  const shape = {}; for (const p of PARTS) { const v = Math.round(Math.max(-1, Math.min(1, Number(o.shape?.[p]) || 0)) * 100) / 100; if (v) shape[p] = v; }
  return { face: FACES[k].includes(o.face) ? o.face : nearest(choose(saved ? bare(d) : { ...HERO }, false, d.age).head, o.f), brow: nth(o.brow, BROWS[k], 0), eye: nth(o.eye, EYES, 0), shape, kit: nth(o.kit, KITS, 0) };
}
const KITS = Array(24).fill(0);
function done(o, k, hair) {
  return { f: o.f, age: one(o.age, AGES, hair > 3 ? 'old' : o.beard === 'moustache' || o.wear === 'saree' ? 'middle' : 'young'), skin: nth(o.skin, SKINS, 2), style: one(o.style, STYLES[k], STYLES[k][0]), hair: nth(o.hair, HAIRS, 0), beard: o.f ? 'none' : one(o.beard, BEARDS, 'none'), specs: one(o.specs, SPECS, 'none'), hat: one(o.hat, HATS, 'none'), lid: o.hat !== 'none' && HATS.includes(o.hat) ? o.hat : one(o.lid, HATS.slice(1), 'cap'), hatc: nth(o.hatc, CLOTH, 8), top: nth(o.top, CLOTH, 1), cut: one(o.cut, CUTS, 'plain'), wear: one(o.wear, WEAR[k], 'trousers'), low: nth(o.low, LOWER, 0) };
}
const bright = c => { const n = parseInt(c.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11; };
export function dressed(c) { const l = bare(c); l.face = c.face; l.brow = c.brow; l.kit = c.kit; if (c.eye) l.eye = EYES[c.eye]; l.shape = c.shape; return l; }
function bare(c) {
  const top = CLOTH[c.top], low = LOWER[c.low], l = { skin: SKINS[c.skin], top, bottom: low, hair: HAIRS[c.hair], style: c.style, age: c.age, fine: true };
  if (c.f) l.female = true; if (c.beard === 'moustache') l.moustache = true; else if (c.beard !== 'none') { l.beard = c.beard; if (c.beard !== 'stubble') l.moustache = true; } if (c.specs !== 'none') l.glasses = c.specs; if (c.hat === 'santa') l.santa = true; if (c.hat === 'cap') l.cap = CLOTH[c.hatc]; if (c.hat === 'brim') l.brim = c.hatc === 8 ? '#d9c48e' : CLOTH[c.hatc]; if (c.cut === 'stripe') l.stripe = bright(top) > 150 ? '#2f4a6f' : '#efe9da'; if (c.wear !== 'trousers') l.skirt = true; if (c.wear === 'saree') l.sash = low; return l;
}
export const heroLook = () => save.look ? dressed(choices()) : { ...HERO };
// Off comes the hat, or the last one worn goes back on.
export function tip() { const c = choices(); save.look = { ...c, hat: c.hat === 'none' ? c.lid : 'none' }; return dressed(save.look); }
export const isWoman = () => !!save.look?.f;
const pick = (l, r) => l[Math.floor(r() * l.length)];
// before: what is worn now, so that the clothes differ from one press to the next. A sarong is one choice in five.
const CHANCE = { m: [['trousers', .8], ['sarong', .2]], f: [['trousers', .45], ['skirt', .3], ['saree', .25]] };
export function surprise(f = Math.random() < .5 ? 1 : 0, r = Math.random, before) { const k = f ? 'f' : 'm', wear = () => { let v = r(); return CHANCE[k].find(([, p]) => (v -= p) < 0)?.[0] ?? 'trousers'; }; const v = r(), age = v < .5 ? 'young' : v < .8 ? 'middle' : 'old'; let on = wear(); if (on !== 'trousers' && on === before) on = 'trousers'; const shape = {}; for (const g in SHAPE) { const m = FORMS[g]; if (m && r() < .6) Object.assign(shape, pick(Object.values(m), r)); } for (const p of PARTS) shape[p] = (shape[p] ?? 0) * .8 + (r() - .5) * .5;
  return choices({ f, age, face: pick(age === 'old' ? FACES[k] : FACES[k].filter(q => q !== 'm-grandpa'), r), brow: r() < .5 ? 0 : Math.floor(r() * 6), eye: r() < .7 ? 0 : Math.floor(r() * 3), shape, kit: Math.floor(r() * 24), skin: Math.floor(r() * 6), style: pick(STYLES[k], r), hair: age === 'old' ? 4 + Math.floor(r() * 2) : r() < .7 ? 0 : Math.floor(r() * 4), beard: pick(BEARDS, r), specs: r() < .65 ? 'none' : pick(SPECS, r), hat: r() < .5 ? 'none' : pick(HATS, r), hatc: Math.floor(r() * 12), top: Math.floor(r() * 12), cut: r() < .7 ? 'plain' : 'stripe', wear: on, low: Math.floor(r() * 12) }); }

// Somebody from the village, or now and then a visitor from far away. No two evenings bring the same people.
const VISITORS = ['#e0b596', '#d9a585', '#e6c0a2'], FAIR = ['#a8643a', '#c9a15c', '#5a3520', '#d9d5cc'];
export function anybody(r = Math.random) {
  const f = r() < .42, away = r() < .16, old = !away && r() < .24, l = { skin: away ? pick(VISITORS, r) : r() < .8 ? pick([0, 1, 2], r) : pick(SKINS, r), hair: away ? pick(FAIR, r) : old ? pick(['#77736e', '#a9a49a', '#d9d5cc'], r) : pick(['#13100e', '#151210', '#1d1512', '#2e1d14'], r), style: pick(STYLES[f ? 'f' : 'm'], r), top: pick(CLOTH, r), bottom: pick(LOWER, r) };
  if (l.style === 'bald' && !old && r() < .6) l.style = 'crop'; if (f) { l.female = true; if (!away && r() < .55) { l.skirt = true; if (r() < .6 || old) l.sash = l.bottom; } } else { const b = r(); if (b < .3) l.moustache = true; else if (b < .55) { l.beard = pick(['stubble', 'goatee', 'full'], r); if (l.beard !== 'stubble') l.moustache = true; } if (!away && r() < (old ? .7 : .3)) l.skirt = true; }
  if (SEASON && r() < .22) l.santa = true; if (!l.sash && r() < .25) l.stripe = bright(l.top) > 150 ? pick(['#2f4a6f', '#a3241c', '#2e6b4f'], r) : '#efe9da'; const h = r(); if (l.santa); else if (!l.sash && h < .14) l.cap = pick(CLOTH, r); else if (h < (away ? .5 : .18) && !l.sash) l.brim = '#d9c48e'; if (r() < (old ? .45 : .16)) l.glasses = away && r() < .6 ? 'dark' : 'clear'; return l;
}
