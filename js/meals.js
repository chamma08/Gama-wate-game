// Eating and drinking: what a portion gives, how that is written beside every dish, and the bars that fill up.
import { MEAL } from './portions.js';
import { NEEDS, SHOP as S } from './text.js';
import { save, store } from './save.js';

export { MEAL };
const KEYS = ['food', 'health', 'water'], KEPT = { food: 'energy', health: 'health', water: 'water' }, SHOWN = ['food', 'water', 'health'], LAST = 2800, clamp = v => Math.max(0, Math.min(100, v));
const ICON = {
  food: '<path d="M3.5 12.500h17a8.500 8 0 0 1-5.500 7.200h-6a8.500 8 0 0 1-5.500-7.200z"/><path d="M6 11a6 5.500 0 0 1 12 0z" opacity=".75"/>', water: '<path d="M12 2.800c3.600 4.500 6 7.600 6 11a6 6 0 0 1-12 0c0-3.400 2.400-6.500 6-11z"/>',
  health: '<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/>',
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${ICON[k]}</svg>`;
// food, health, water of a dish
export const portion = k => { const [, e = 0, h = 0, w = 0] = MEAL[k] ?? []; return [e, h, w]; };
export const level = k => save[KEPT[k]];
const word = n => n >= 100 ? S.whole : `+${n}%`;

// What the last meal added to each bar, for as long as it is shown beside the bar.
const got = {};
export const gain = k => { const g = got[k]; return g && performance.now() - g.t < LAST ? g.text : ''; };
// Everything that feeds the player comes through here. Gives the text for the message.
export function nourish(food = 0, health = 0, water = 0) {
  const now = performance.now(), told = {}; [food, health, water].forEach((n, i) => { const k = KEYS[i]; if (!n) return; const was = save[KEPT[k]], v = save[KEPT[k]] = clamp(was + n), full = v >= 100; if (n > 0) { const up = Math.round(v - was); got[k] = { t: now, text: full ? S.whole : `+${up}%` }; told[k] = full ? S.filled[k] : S[{ food: 'energy', health: 'health', water: 'water' }[k]](n); } });
  store(); for (const e of document.querySelectorAll('.needs')) e.redraw?.(); return SHOWN.map(k => told[k]).filter(Boolean).map(t => t.replaceAll(' ', '\u00a0')).join(' · ');
}
export const eat = k => nourish(...portion(k));

// The small marks beside a dish: a bowl with +35%, a drop with +20%, or that it fills the bar.
export function marks(k) {
  const p = portion(k), e = document.createElement('span'); e.className = 'fills'; for (const q of SHOWN) { const n = p[KEYS.indexOf(q)]; if (!n) continue; const c = document.createElement('span'), t = word(n); c.className = `fill ${q}${n >= 100 ? ' whole' : ''}`; c.innerHTML = `${icon(q)}<b></b>`; c.lastChild.textContent = t; c.setAttribute('role', 'img'); c.setAttribute('aria-label', `${NEEDS[q]} ${t}`); c.title = `${NEEDS[q]} ${t}`; e.append(c); } return e;
}

// The bars inside a panel. preview(dish) lays what that dish would give over them in a lighter colour.
export function needs(keys = ['food', 'water']) {
  const e = document.createElement('div'); e.className = 'needs'; let dish = '', timer = 0;
  const rows = keys.map(k => { const r = document.createElement('div'); r.className = `need ${k}`; r.innerHTML = `${icon(k)}<span></span><em></em><i role="meter" aria-valuemin="0" aria-valuemax="100"><u></u><b></b></i>`; const [, name, num, m] = r.children; e.append(r); return { k, r, name, num, m, ghost: m.children[0], fill: m.children[1] }; });
  e.redraw = () => {
    const p = portion(dish); clearTimeout(timer); let some = false;
    for (const { k, r, name, num, m, ghost, fill } of rows) { const v = Math.round(level(k)), n = p[KEYS.indexOf(k)], to = Math.round(clamp(v + n)), up = gain(k); some ||= !!up; name.textContent = NEEDS[k]; m.setAttribute('aria-label', NEEDS[k]); m.setAttribute('aria-valuenow', v); fill.style.transform = `scaleX(${v / 100})`; ghost.style.transform = `scaleX(${to / 100})`; r.classList.toggle('low', v < 25); r.classList.toggle('up', !!up); r.classList.toggle('more', !up && to > v); num.textContent = up || (to > v ? to >= 100 ? S.whole : `${v} → ${to}%` : `${v}%`); }
    if (some) timer = setTimeout(e.redraw, 400);
  };
  e.preview = k => { if (k === dish) return e; dish = k; e.redraw(); return e; }; e.redraw(); return e;
}
