// Sinhala or English. The voices always speak Sinhala, so a spoken line keeps its Sinhala text and shown() gives what to write on the screen.
import { UI, TALK, PAGE } from './english.js';
import { save, store } from './save.js';
import * as text from './text.js';
import * as script from './script.js';
import { PASSENGERS } from './passengers.js';
import { PLACES } from './town.js';

const LIVE = { PASSENGERS, PLACES }, en = new Map(); for (const k in UI) LIVE[k] ??= text[k] ?? script[k];
const isTree = v => v && typeof v === 'object', copy = v => !isTree(v) ? v : Array.isArray(v) ? v.map(copy) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, copy(x)]));
// Keep only the parts that English replaces, so changing back restores exactly those.
const part = (from, like) => Array.isArray(like) ? like.map((x, i) => isTree(x) ? part(from[i], x) : from[i]) : Object.fromEntries(Object.keys(like).map(k => [k, isTree(like[k]) ? part(from[k], like[k]) : from[k]])), SI = Object.fromEntries(Object.keys(UI).map(k => [k, part(LIVE[k], UI[k])]));
const put = (to, from) => { for (const k in from) if (isTree(from[k])) put(to[k], from[k]); else to[k] = from[k]; };
const pair = (a, b) => { if (typeof a === 'string') { if (typeof b === 'string') en.set(a, b); } else if (isTree(a) && isTree(b)) for (const k in b) if (k in a) pair(a[k], b[k]); };
for (const k in TALK) pair(k === 'PASSENGERS' ? PASSENGERS : text[k], TALK[k]); for (const k of ['NAMES', 'PETS', 'PASSENGERS', 'PLACES']) pair(SI[k], UI[k]); for (const l of Object.values(script.LINES)) for (const [, si, e] of l) en.set(si, e); for (const o of Object.values(script.BONDS)) for (const [si, e] of Object.values(o)) en.set(si, e);

// People say "son" or "brother" to somebody they do not know. Here everybody knows the player.
const CALL = /(?:පුතේ|මල්ලි|අයියේ|අයියා(?= තමයි))(?![\u0D80-\u0DFF\u200d])/g;
export const hero = () => save.name || (save.lang === 'en' ? 'friend' : 'මල්ලි');
export function shown(t) { if (save.lang === 'en') return (en.get(t) ?? t).replaceAll('{n}', hero()); return save.name ? t.replace(CALL, save.name) : t; }

const spots = []; // every piece of Sinhala written in the page, and where it stands
export function readPage() { const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (walk.nextNode()) { const n = walk.currentNode, t = n.data.trim(); if (t in PAGE) spots.push([n, null, n.data, n.data.replace(t, PAGE[t])]); } for (const e of document.querySelectorAll('[aria-label]')) { const t = e.getAttribute('aria-label'); if (t in PAGE) spots.push([e, 'aria-label', t, PAGE[t]]); } }
const after = []; export const onLang = f => { after.push(f); f(); };
export function setLang(l = save.lang) {
  put(LIVE, l === 'en' ? UI : SI); document.documentElement.lang = l; for (const [n, at, si, e] of spots) { const t = l === 'en' ? e : si; at ? n.setAttribute(at, t) : n.data = t; }
  if (save.name) { text.OMI.names[0] = text.CARROM.you = text.T.me = script.NAMES.hero = save.name; const y = document.querySelector('#youRow b'); if (y) y.textContent = save.name; } else { script.NAMES.hero = text.T.me = l === 'en' ? 'You' : 'ඔයා'; text.OMI.names[0] = text.CARROM.you = text.T.me; }
}
// Change it while playing: everything that was written once is written again.
export function changeLang(l) { save.lang = l; store(); setLang(); for (const f of after) f(); }
export const renamed = () => { setLang(); for (const f of after) f(); };
