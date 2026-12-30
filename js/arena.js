// The screens round a match or a race: the start screen, the buttons with their key hints, the first lesson, the score bar and the result.
import { save, store } from './save.js';
import { ARENA as T } from './text.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id), touch = matchMedia('(pointer: coarse)').matches, SITE = 'https://gama-wate.vercel.app/';
const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null && k !== '' && k !== false)); return e; };
const press = (b, run) => { b.type = 'button'; b.onclick = () => { sfx.tick(); document.activeElement?.blur(); run(); }; return b; };

// Small drawings, 32 by 32.
const DRAW = {
  bat: '<path d="M22 4l6 6-3 3-6-6z" fill="#23262b"/><path d="M19 8l5 5L12 26c-2 2-4 2-6 1s-1-4 1-6z" fill="#e6c98d"/><circle cx="25" cy="25" r="4" fill="#d2382b"/>',
  ball: '<circle cx="16" cy="16" r="10" fill="#d2382b"/><path d="M9 9c5 4 9 9 14 14M12 7c4 4 9 8 13 13" stroke="#f6e6cf" stroke-width="1.6" fill="none"/>',
  garden: '<path d="M4 27h24M7 27V16m6 11V16m6 11V16m6 11V16M4 20h24" stroke="#f3ead6" stroke-width="2" fill="none"/><path d="M16 15V3l9 3.5L16 10" fill="#d2382b" stroke="#d2382b" stroke-width="1.6"/><circle cx="8" cy="12" r="3" fill="#f5b02e"/>',
  bounce: '<path d="M4 7c4 1 7 8 9 18 2-8 5-11 8-11" stroke="#f5b02e" stroke-width="2" stroke-dasharray="3 3" fill="none"/><path d="M3 27h26" stroke="#7fb547" stroke-width="2.4"/><path d="M19 10c0-3 2-3 2 0V6c0-2 2-2 2 0v4-5c0-2 2-2 2 0v5-3c0-2 2-2 2 0v7c0 4-8 5-9 1l-2-4c1-2 2-1 3 0z" fill="#d9a585"/>',
  six: '<path d="M3 27C8 8 20 3 28 13" stroke="#f5b02e" stroke-width="2.2" stroke-dasharray="3.5 3" fill="none"/><circle cx="28" cy="14" r="3" fill="#d2382b"/><path d="M8 28h20" stroke="#fff" stroke-width="2.4"/><path d="M22 27v-9" stroke="#fff" stroke-width="2"/>',
  run: '<circle cx="20" cy="6" r="3.4" fill="#d9a585"/><path d="M18 11l-5 6 6 4-3 8M13 17l-6 3M19 13l5 4 4-2" stroke="#f3ead6" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M2 10h7M1 15h6" stroke="#f5b02e" stroke-width="2"/>',
  pads: '<path d="M8 4h7l1 20 4 3v2H8z" fill="#f3ead6"/><path d="M9 9h6M9 14h6M9 19h7" stroke="#2f6fb3" stroke-width="2"/><circle cx="23" cy="13" r="4" fill="#d2382b"/>',
  wide: '<circle cx="16" cy="7" r="3.6" fill="#d9a585"/><path d="M16 12v11M4 14h24M12 29l4-6 4 6" stroke="#f3ead6" stroke-width="3" stroke-linecap="round" fill="none"/>',
  cup: '<path d="M9 5h14v7c0 5-3 8-7 8s-7-3-7-8z" fill="#f5b02e"/><path d="M9 7H4c0 5 2 7 6 7M23 7h5c0 5-2 7-6 7" stroke="#f5b02e" stroke-width="2" fill="none"/><path d="M14 20h4v4h4v3H10v-3h4z" fill="#d18e1c"/>',
  list: '<path d="M12 28V8h8v20z" fill="#f5b02e"/><path d="M3 28V15h8v13z" fill="#d8d4c8"/><path d="M21 28V19h8v9z" fill="#c9743a"/>',
  day: '<rect x="4" y="6" width="24" height="22" rx="3" fill="#f3ead6"/><path d="M4 9a3 3 0 013-3h18a3 3 0 013 3v4H4z" fill="#c8372b"/><path d="M11 20l4 4 7-8" stroke="#2e7d5b" stroke-width="3" fill="none"/>',
  tick: '<circle cx="16" cy="16" r="12" fill="#4ec470"/><path d="M10 16.500l4.500 4.500 8-9" stroke="#0c1a0e" stroke-width="3.400" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  book: '<path d="M4 6h10c1 0 2 1 2 2v18c0-1-1-2-2-2H4zM28 6H18c-1 0-2 1-2 2v18c0-1 1-2 2-2h10z" fill="#f3ead6"/><path d="M7 11h6M7 15h6M19 11h6M19 15h6" stroke="#7d7a72" stroke-width="1.6"/>',
  volley: '<circle cx="16" cy="16" r="12" fill="#f4ecd6"/><path d="M16 4c-5 6-5 16 2 24M7 9c7 0 15 3 20 11M5 20c6-5 14-6 23-3" stroke="#2f6fb3" stroke-width="2.6" fill="none"/><path d="M21 5c-3 3-4 7-4 11" stroke="#f0b429" stroke-width="2.6" fill="none"/>',
  tip: '<path d="M16 13v17M12 14h8M12 19h8M12 24h8" stroke="#f3ead6" stroke-width="1.7"/><path d="M4 21C7 4 21 2 26 17" stroke="#f5b02e" stroke-width="2.3" stroke-dasharray="3.4 3" fill="none"/><circle cx="27" cy="20" r="4" fill="#f3ead6"/>',
  pass: '<circle cx="16" cy="8" r="5.5" fill="#f3ead6"/><path d="M12 5c3 2 5 5 5 8" stroke="#2f6fb3" stroke-width="1.6" fill="none"/><path d="M4 27l11-8 13 8" stroke="#d9a585" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  spike: '<path d="M16 4v24M16 8h12M16 13h12M16 18h12" stroke="#f3ead6" stroke-width="1.7"/><circle cx="8" cy="7" r="4.6" fill="#f5b02e"/><path d="M11 11l14 14m0-6v6h-6" stroke="#d2382b" stroke-width="2.6" fill="none"/>',
  block: '<path d="M4 16h24M4 21h24M4 26h24" stroke="#f3ead6" stroke-width="1.7"/><path d="M10 17V7m4 10V5m4 12V5m4 12V7" stroke="#d9a585" stroke-width="3.2" stroke-linecap="round"/>',
  tuk: '<path d="M4 22V11c0-3 2-5 5-5h9c5 0 7 5 10 9v7z" fill="#c8372b"/><path d="M8 10h7v6H8zM18 10h3l4 6h-7z" fill="#cfe6ee"/><circle cx="9" cy="24" r="3.6" fill="#17181a" stroke="#d8d4c8" stroke-width="1.6"/><circle cx="24" cy="24" r="3.6" fill="#17181a" stroke="#d8d4c8" stroke-width="1.6"/>',
  flag: '<path d="M7 3v27" stroke="#f3ead6" stroke-width="2.4"/><path d="M8 4h19v13H8z" fill="#f3ead6"/><path d="M8 4h5v4.4H8zm10 0h5v4.4h-5zM13 8.400h5v4.300h-5zm10 0h4v4.300h-4zM8 12.700h5V17H8zm10 0h5V17h-5z" fill="#17181a"/>',
  bolt: '<path d="M18 2L6 18h8l-3 12 14-17h-8z" fill="#f5b02e"/>', share: '<path d="M21 9L10 16l11 7" stroke="currentColor" stroke-width="2.600" fill="none"/><circle cx="23" cy="8" r="4" fill="currentColor"/><circle cx="8" cy="16" r="4" fill="currentColor"/><circle cx="23" cy="24" r="4" fill="currentColor"/>',
  brake: '<circle cx="16" cy="16" r="11.500" fill="none" stroke="#f3ead6" stroke-width="3"/><path d="M16 9v9" stroke="#d2382b" stroke-width="3.600" stroke-linecap="round"/><circle cx="16" cy="23" r="2.200" fill="#d2382b"/>', horn: '<path d="M4 13h6l11-7v20l-11-7H4z" fill="#f5b02e"/><path d="M24 11c3 3 3 7 0 10M27 8c5 5 5 11 0 16" stroke="#f3ead6" stroke-width="2.200" fill="none" stroke-linecap="round"/>',
  cone: '<path d="M13 4h6l6 21H7z" fill="#f0702a"/><path d="M11.500 11h9l1.500 5H10z" fill="#fff"/><path d="M4 25h24v4H4z" fill="#c9541a"/>', clock: '<circle cx="16" cy="17" r="11" fill="#f3ead6"/><path d="M16 10v7l5 3M13 3h6" stroke="#17181a" stroke-width="2.600" fill="none"/>',
};
export const icon = name => { const s = el('span', 'arIcon'); s.innerHTML = `<svg viewBox="0 0 32 32" aria-hidden="true">${DRAW[name] ?? DRAW.ball}</svg>`; return s; };

// What is kept about each game: best results, the cup, today's challenge, what was bought, and whether the lesson was done.
export const kept = kind => save.play[kind] ??= {};
export const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); };
export const best = (kind, key, v, low = false) => { const K = kept(kind), old = K[key], fresh = old == null || (low ? v < old : v > old); if (fresh) { K[key] = v; store(); } return { value: K[key], fresh: fresh && old != null, first: old == null }; };

let root = null, bar = {}, sig = '', onPress = () => {}, toastOff = 0, splashOff = 0;
export const arena = {
  touch,
  open(press) { this.close(); onPress = press; root = $('arena'); root.hidden = false; document.body.classList.add('arena'); sig = ''; },
  close() { clearTimeout(toastOff); clearTimeout(splashOff); this.sheet = ''; document.body.classList.remove('arena'); $('arena').replaceChildren(); $('arena').hidden = true; root = null; bar = {}; sig = ''; },
  part(name) { return root?.querySelector(`.${name}`); },
  swap(name, node) { const old = this.part(name); if (old) node ? old.replaceWith(node) : old.remove(); else if (node) root?.append(node); return node; },
  play() { this.sheet = ''; for (const k of ['arLobby', 'arFinal', 'arBlur']) this.swap(k, null); root.dataset.at = 'play'; },

  // ---- before the match
  // o: title, lead, switches: [{ key, label, value, items: [[value, text]] }], step: { label, value, min, max, by, text }, cards: [[icon, title, more]], keys, go: [[big, small, run, icon]], tiles: [[icon, title, more, run, done, [won, of]]], ranks: { title, rows: [[name, value, me]] }, goods: { icon, title, rows: [{ name, note, color, on, run }] }, leave: [text, run], pick(key, value)
  // The name of the game on the left, everything to choose on the right: the big buttons, four pages (match, rules, equipment, best scores), and the other ways to play.
  lobby(o) {
    const keep = this.part('arBody')?.scrollTop ?? 0, had = !!this.part('arLobby'), at = document.activeElement?.closest?.('.arLobby') && document.activeElement.dataset.k; for (const k of ['arFinal', 'arBlur', 'arBar', 'arShots', 'arCoach', 'arToast', 'arSplit', 'arSplash', 'arKeys', 'arExit', 'arCard', 'arTag', 'arMap', 'arGauge', 'arTurn', 'arFast']) this.swap(k, null); bar = {}; sig = ''; root.dataset.at = 'lobby';
    const name = (b, k) => { b.dataset.k = k; return b; }, row = (label, box) => el('div', 'arSeg', el('b', '', label), box);
    const seg = s => row(s.label, (() => { const r = el('div', 'arChoices'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', s.label); for (const [v, t] of s.items) { const b = name(press(el('button', v === s.value ? 'on' : '', t), () => o.pick(s.key, v)), `${s.key}${v}`); b.setAttribute('aria-pressed', v === s.value); r.append(b); } return r; })());
    const step = o.step && row(o.step.label, (() => { const s = o.step, less = name(press(el('button', '', '−'), () => o.pick(s.key, Math.max(s.min, s.value - s.by))), 'less'), more = name(press(el('button', '', '+'), () => o.pick(s.key, Math.min(s.max, s.value + s.by))), 'more'); less.disabled = s.value <= s.min; more.disabled = s.value >= s.max; less.setAttribute('aria-label', T.less); more.setAttribute('aria-label', T.more); return el('div', 'arStep', less, el('output', '', s.text), more); })());
    const page = {
      set: () => el('div', 'arSet', ...o.switches.map(seg), step),
      rules: () => el('ul', 'arCards', ...o.cards.map(([i, t, more]) => el('li', '', icon(i), el('p', '', el('b', '', t), more && el('span', '', more))))),
      goods: () => el('div', 'arGoods', ...o.goods.rows.map((g, n) => { const b = name(press(el('button', g.on ? 'on' : '', g.icon ? icon(g.icon) : g.ball ? Object.assign(el('i', 'round'), { style: `--a:${g.ball[0]};--c:${g.ball[1]};--d:${g.ball[2]}` }) : Object.assign(el('i'), { style: `--c:${g.color};--d:${g.grip ?? '#23262b'}` }), el('b', '', g.name), el('small', '', g.note)), g.run), `goods${n}`); b.setAttribute('aria-pressed', !!g.on); return b; })),
      ranks: () => el('ol', 'arRanks', ...o.ranks.rows.map(([n, v, me], i) => el('li', me ? 'me' : '', el('i', '', i + 1), el('b', '', n), el('span', '', v)))),
    }; if (!page[this.sheet] || this.sheet === 'goods' && !o.goods) this.sheet = 'set';
    const tabs = el('div', 'arTabs', ...[['set', T.tabSet], ['rules', T.tabRules], o.goods && ['goods', o.goods.title], ['ranks', o.ranks.title]].filter(Boolean).map(([k, t]) => { const b = name(press(el('button', this.sheet === k ? 'on' : '', t), () => { this.sheet = k; const B = this.part('arBody'); if (B) B.scrollTop = 0; this.lobby(o); }), `tab${k}`); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', this.sheet === k); return b; })); tabs.setAttribute('role', 'tablist');
    const go = el('div', `arGo n${o.go.length}`, ...o.go.map(([big, small, run, ic], i) => name(press(el('button', i ? 'two' : 'one', ic && icon(ic), el('b', '', big), small && el('small', '', small)), run), `go${i}`)));
    const modes = el('div', 'arModes', ...o.tiles.map(([i, t, more, run, done, won], n) => name(press(el('button', done ? 'done' : '', icon(done ? 'tick' : i), el('b', '', t), more && el('small', '', more), won && el('i', 'arPips', ...Array.from({ length: won[1] }, (_, k) => el('u', k < won[0] ? 'won' : k === won[0] ? 'now' : '')))), run), `mode${n}`)));
    const keys = el('ul', 'arKeys', ...o.keys.map(([k, t]) => el('li', '', ...(Array.isArray(k) ? k : [k]).map(x => el('kbd', '', x)), el('span', '', t)))), leave = name(press(el('button', 'arLeave plain', o.leave[0]), o.leave[1]), 'leave');
    const cut = o.title.lastIndexOf(' '), head = el('header', 'arHead', el('h2', '', cut > 0 ? el('span', '', o.title.slice(0, cut)) : null, cut > 0 ? ' ' : null, el('em', '', o.title.slice(cut + 1))), el('p', '', o.lead)), pane = el('div', 'arPane', page[this.sheet]()); pane.setAttribute('role', 'tabpanel');
    this.swap('arLobby', el('div', `arLobby${had ? '' : ' fresh'}`, head, el('div', 'arPanel', go, tabs, el('div', 'arBody', pane, modes)), keys, leave)); this.part('arBody').scrollTop = keep;
    if (!touch) (at ? root.querySelector(`[data-k="${at}"]:not(:disabled)`) ?? this.part('one') : this.part('one'))?.focus({ preventScroll: true });
  },

  // ---- during the match
  // left, right: [name, score, small]. note: words under it. chips: [text, kind].
  bar({ left, right, on = -1, note = '', chips = [], mid = '' }) {
    if (!root) return; if (!bar.e) { const side = () => { const b = el('b'), s = el('strong'), i = el('small'); return { b, s, i, e: el('p', '', b, s, i) }; }; bar.l = side(); bar.r = side(); bar.m = el('span', 'arMid'); bar.n = el('p', 'arNote'); bar.c = el('ol', 'arChips'); bar.e = el('div', 'arBar', el('div', 'arTally', bar.l.e, bar.m, bar.r.e), el('div', 'arUnder', bar.n, bar.c)); root.append(bar.e); if (touch && window.ResizeObserver) { const e = bar.e, at = root; new ResizeObserver(() => { if (e.isConnected) at.style.setProperty('--bar', `${e.offsetTop + e.offsetHeight}px`); }).observe(e); } }
    const put = (e, t) => { t = String(t ?? ''); if (e.textContent !== t) e.textContent = t; }; [[bar.l, left, 0], [bar.r, right, 1]].forEach(([p, v, i]) => { p.e.hidden = !v; if (!v) return; put(p.b, v[0]); const was = p.s.textContent; put(p.s, v[1]); if (was && was !== p.s.textContent) { p.s.classList.remove('pop'); void p.s.offsetWidth; p.s.classList.add('pop'); } put(p.i, v[2]); p.e.classList.toggle('on', on === i); }); put(bar.m, mid); bar.m.hidden = !mid; put(bar.n, note); bar.n.hidden = !note;
    const k = chips.join(); if (bar.k !== k) { bar.k = k; bar.c.replaceChildren(...chips.map(([t, kind]) => el('li', kind, t))); }
  },
  // The buttons. list: [{ id, text, key, icon, hot, wide }]
  shots(list) {
    if (!root) return; const s = list.map(b => `${b.id}${b.text}${b.wide ?? ''}`).join('|'); if (s !== sig) { sig = s; this.swap('arShots', list.length ? el('div', `arShots n${list.length}`, ...list.map(b => { const e = el('button', b.wide ? 'wide' : '', b.icon && icon(b.icon), el('b', '', b.text), b.key && !touch && el('kbd', '', b.key)); e.type = 'button'; e.dataset.id = b.id; e.addEventListener('pointerdown', v => { v.preventDefault(); e.classList.add('down'); onPress(b.id); }); for (const k of ['pointerup', 'pointerleave', 'pointercancel']) e.addEventListener(k, () => e.classList.remove('down')); e.addEventListener('contextmenu', v => v.preventDefault()); return e; })) : null); }
    const box = this.part('arShots'); if (box) list.forEach((b, i) => box.children[i]?.classList.toggle('hot', !!b.hot));
  },
  flash(id) { const b = this.part('arShots')?.querySelector(`[data-id="${id}"]`); if (b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); } },
  // One step of the lesson, next to what it is about. at: pad, shots or top.
  coach(at, text, n = 0, of = 0) { if (!root) return; const k = at ? at + text : ''; if (this.taught === k && (this.part('arCoach') || !k)) return; this.taught = k; this.swap('arCoach', at ? el('div', `arCoach ${at}`, of ? el('i', '', `${n}/${of}`) : null, el('p', '', text), at === 'pad' && !touch ? el('span', 'arPadKeys', el('kbd', '', 'W'), el('kbd', '', 'A'), el('kbd', '', 'S'), el('kbd', '', 'D')) : null) : null); },
  toast(t, ms = 2400) { if (!root) return; this.swap('arToast', el('p', 'arToast', t)); clearTimeout(toastOff); toastOff = setTimeout(() => this.swap('arToast', null), ms); },
  // A small sign in the corner, such as the one for a replay.
  tag(t) { if (!root || (this.part('arTag')?.textContent ?? '') === t) return; this.swap('arTag', t ? el('p', 'arTag', t) : null); },
  // Who somebody is. o: { tag, name, role, line }, or { title, sub } for both teams. null takes it away.
  card(o) { if (!root) return; this.swap('arCard', o ? el('div', `arCard${o.title ? ' wide' : ''}`, o.tag && el('i', '', o.tag), el('b', '', o.title ?? o.name), el('span', '', o.sub ?? o.role), o.line && el('p', '', o.line)) : null); },
  // A big word over the whole picture. kind: bad or good.
  splash(title, sub = '', kind = 'bad', ms = 1250) { if (!root) return; const rays = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283 + (i % 3) * .07, r = 34 + i * 7 % 13, w = .5 + i % 4 * .32, c = Math.cos(a), s = Math.sin(a), p = (d, o) => `${50 + c * d - s * o},${50 + s * d + c * o}`; return `<path class="${i % 3 ? '' : 'c'}" d="M${p(r, 0)}L${p(92, w)}L${p(92, -w)}Z"/>`; }).join(''), e = el('div', `arSplash ${kind}`), l = el('div', 'arLines'); l.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rays}</svg>`; e.append(l, el('div', 'arBand', el('b', '', title)), sub ? el('p', '', sub) : ''); e.setAttribute('role', 'status'); this.swap('arSplash', e); clearTimeout(splashOff); splashOff = setTimeout(() => this.swap('arSplash', null), ms); },
  // A panel sweeps across while the picture changes behind it.
  wipe() { if (!root) return; const e = el('div', 'arWipe', el('i')); this.swap('arWipe', e); setTimeout(() => e.remove(), 700); },
  // Two pictures side by side, with who is ahead. bars: [[name, 0 to 1, hot]], or null.
  split(bars, word = '') { if (!root) return; let e = this.part('arSplit'); if (!bars) { e?.remove(); return; } if (!e) { e = el('div', 'arSplit', el('i', 'cut'), el('div', 'arRace', el('b'), ...bars.map(([n]) => el('p', '', el('span', '', n), el('i', '', el('u')))))); root.append(e); } const r = e.querySelector('.arRace'); if (r.firstChild.textContent !== word) r.firstChild.textContent = word; bars.forEach(([, k, hot], i) => { const u = r.children[i + 1].querySelector('u'); u.style.width = `${Math.round(Math.min(1, k) * 100)}%`; u.className = hot ? 'hot' : ''; }); },
  exit(text, run) { const b = press(el('button', 'arExit plain', el('span', '', text)), run); b.setAttribute('aria-label', text); this.swap('arExit', b); },

  // ---- afterwards
  // o: title, kind: good or bad, line, best: [label, value, fresh], stats: [[label, value]], prize, again: [text, run], share: text, menu: [text, run], leave: [text, run]
  final(o) {
    for (const k of ['arLobby', 'arBar', 'arShots', 'arCoach', 'arToast', 'arExit', 'arSplit', 'arSplash', 'arCard', 'arTag', 'arMap', 'arGauge', 'arTurn', 'arFast']) this.swap(k, null); bar = {}; sig = ''; root.dataset.at = 'final'; this.swap('arBlur', el('div', 'arBlur'));
    const again = press(el('button', 'arAgain', o.again[0]), o.again[1]), share = press(el('button', 'arShare plain', icon('share'), T.share), () => this.share(o.share)), row = el('div', 'arRow', share, press(el('button', 'plain', o.menu[0]), o.menu[1]), press(el('button', 'plain', o.leave[0]), o.leave[1]));
    this.swap('arFinal', el('div', `arFinal ${o.kind}`, el('h2', '', o.title), el('p', 'arLine', o.line), o.stats?.length ? el('dl', '', ...o.stats.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v)))) : null, o.prize && el('p', 'arPrize', o.prize), el('p', `arBest${o.best[2] ? ' fresh' : ''}`, el('span', '', o.best[2] ? T.newBest : o.best[0]), el('b', '', o.best[1])), again, row)); if (!touch) again.focus({ preventScroll: true });
  },
  async share(text) { try { if (navigator.share && touch) return void await navigator.share({ title: T.game, text, url: SITE }); await navigator.clipboard.writeText(`${text} ${SITE}`); this.toast(T.copied); } catch (e) { if (e?.name !== 'AbortError') this.toast(`${text} ${SITE}`, 7000); } },
};
