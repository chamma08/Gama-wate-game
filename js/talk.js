// The panel where the player picks what to say to a person, or what to do with an animal.
import { shown } from './lang.js';
import { marks, needs } from './meals.js';
const $ = id => document.getElementById(id);
let choose = null, bars = null;
addEventListener('keydown', e => { if (document.body.dataset.screen !== 'talk' || !choose || e.repeat || !(e.key >= '1' && e.key <= '9')) return; const b = $('answers').children[e.key - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); } });
// name: who. options: [id, text, disabled, dish]. With a dish, what it gives stands beside it and the bars are shown. pick(id) is called with what was chosen.
export function ask(name, options, pick) {
  const dishes = [...new Set(options.map(o => o[3]).filter(Boolean))], only = dishes.length === 1 && options.length < 6 ? dishes[0] : ''; bars ??= needs(); if (bars.parentNode !== $('answers').parentNode) $('answers').before(bars); bars.hidden = !dishes.length; bars.preview(only); bars.redraw();
  choose = pick; $('askName').textContent = shown(name); $('answers').replaceChildren(...options.map(([id, text, off, dish], i) => { const b = document.createElement('button'); b.className = 'plain'; b.dataset.id = id; b.disabled = !!off; b.innerHTML = '<kbd></kbd><span></span>'; b.firstChild.textContent = i + 1; b.lastChild.textContent = text; if (dish) { b.lastChild.append(marks(dish)); b.onpointerenter = b.onfocus = () => bars.preview(dish); b.onpointerleave = b.onblur = () => bars.preview(only); } b.onclick = () => choose?.(id); return b; }));
  if (!matchMedia('(pointer: coarse)').matches) $('answers').querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
}
// What they say or do. A line that starts with the name shown beside it does not repeat it.
export function tell(raw) { const text = shown(raw), p = $('askSay'), name = $('askName').textContent + ' '; p.textContent = text.startsWith(name) ? text.slice(name.length) : text; p.classList.remove('fresh'); void p.offsetWidth; p.classList.add('fresh'); }
export function hushed() { choose = null; }
