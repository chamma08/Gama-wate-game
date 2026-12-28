// The player's own vehicles on both maps: a violet badge with the shape of the vehicle, a row of buttons that set the way to each of them, and a small key.
import { T } from './text.js';
import { V } from './village-text.js';

// Which vehicles are the player's: main.js fills this in. Everything here asks only this one function.
export const garage_ = { list: () => [], alert: () => null }; // alert: somebody to look out for, drawn red
export const VIOLET = '#7c3aed', DEEP = '#4c1d95';
let INK = VIOLET; // the colour behind the shapes
const $ = id => document.getElementById(id), hyp = Math.hypot;

// White shapes seen from the side, 24 wide, the middle at 0, 0.
const wheel = (g, x, r = 2.9) => { g.beginPath(); g.arc(x, 6, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); }, poly = (g, l, c = '#fff') => { g.fillStyle = c; g.beginPath(); l.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); }, pane = (g, ...l) => { g.fillStyle = INK; for (const [x, y, w, h] of l) g.fillRect(x, y, w, h); }, line = (g, w, ...l) => { g.strokeStyle = '#fff'; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; for (const p of l) { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } };
const SHAPE = {
  tuk(g) { poly(g, [[-10, 5], [-10, -5], [-8, -8.5], [4, -8.5], [7.5, -1], [10.5, 1], [10.5, 5]]); pane(g, [-7.4, -5.8, 4.6, 5.4], [-1.2, -5.8, 4.2, 5.4]); wheel(g, -6); wheel(g, 7.4); },
  car(g) { poly(g, [[-11.5, 5], [-11.5, -.5], [-8, -1.5], [-5, -6], [3.5, -6], [7, -1.5], [11.5, -.3], [11.5, 5]]); pane(g, [-4.4, -4.4, 3.6, 3.2], [.6, -4.4, 3.2, 3.2]); wheel(g, -6.6); wheel(g, 6.6); },
  van(g) { poly(g, [[-11, 5], [-11, -7], [6, -7], [10, -1], [11.2, 0], [11.2, 5]]); pane(g, [-8.8, -5, 3.8, 3.8], [-3.6, -5, 3.8, 3.8], [1.8, -5, 3.6, 3.8]); wheel(g, -6.4); wheel(g, 6.6); },
  bus(g) { poly(g, [[-12, 5], [-12, -7.5], [11, -7.5], [12, 0], [12, 5]]); pane(g, ...[-10, -5.4, -.8, 3.8].map(x => [x, -5.4, 3.4, 4]), [8.2, -5.4, 2.4, 6]); wheel(g, -7); wheel(g, 7); },
  lorry(g) { poly(g, [[-12, 4.5], [-12, -7], [2, -7], [2, 4.5]]); poly(g, [[3, 4.5], [3, -4.5], [8, -4.5], [11.5, 0], [11.5, 4.5]]); pane(g, [5, -2.8, 3, 3]); wheel(g, -7); wheel(g, 7.4); },
  tractor(g) { poly(g, [[-9, 2], [-9, -8.5], [0, -8.5], [0, -2], [10, -2], [10, 4], [-4, 4]]); pane(g, [-7, -6.6, 5, 5]); wheel(g, -5.5, 4.6); wheel(g, 8); },
  bike(g) { line(g, 2.3, [[-7.4, 5], [-3, -1.4], [4.4, -1.4], [7.6, 5]], [[-7, -2.6], [-1, -2]], [[4.4, -1.4], [3.2, -6], [6, -6.6]]); poly(g, [[-3.4, -2], [2, -4.6], [4.6, -1.4], [2.6, 4], [-2.4, 4]]); for (const x of [-7.6, 7.6]) wheel(g, x, 3.7); },
  cycle(g) { for (const x of [-6.6, 6.6]) { g.beginPath(); g.arc(x, 4, 4.4, 0, 7); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.stroke(); } line(g, 1.7, [[-6.6, 4], [-2.6, -3.4], [4.2, -3.4], [0, 4], [-6.6, 4]], [[0, 4], [-3.4, -5.6]], [[6.6, 4], [3.6, -6.4], [6.4, -7]], [[-5.4, -5.8], [-1.6, -5.8]]); },
};
export function badge(g, kind, x, y, s, faint, hue = VIOLET, turn = 0) { INK = hue; g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.globalAlpha = faint ? .82 : 1; g.beginPath(); g.roundRect(-s * .8, -s * .62, s * 1.6, s * 1.24, s * .34); g.fillStyle = hue; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = s * .3; g.fill(); g.shadowBlur = 0; g.lineWidth = s * .13; g.strokeStyle = '#fff'; g.stroke(); g.scale(s / 21, s / 21); g.translate(0, .6); (SHAPE[kind] ?? SHAPE.car)(g); g.restore(); }

// Each vehicle with a name and as something one can be led to. The second of a kind gets a number.
const ways = new WeakMap();
export function mine(body) {
  const n = {}; return garage_.list().filter(v => !v.away).map(v => { const k = n[v.kind] = v.dear ? n[v.kind] : (n[v.kind] ?? 0) + 1, name = v.dear || V.my(T.vehicle[v.kind], k); let to = ways.get(v); if (!to) ways.set(v, to = { get x() { return v.x; }, get z() { return v.z; }, v }); to.name = name; return { v, to, name, far: hyp(v.x - body.x, v.z - body.z), in: v === body }; }).sort((a, b) => a.far - b.far);
}

// On the round map: where they stand, and the nearest three at the rim when they are farther away. S: size, at: scale, turn: how the map is turned.
export function onMini(g, body, S, z, turn, K) {
  const bad = garage_.alert(); if (bad) { const dx = (bad.x - body.x) * K * z, dz = (bad.z - body.z) * K * z, s = Math.sin(turn), c = Math.cos(turn), X = dx * c - dz * s, Y = dx * s + dz * c + S * .1, k = Math.min(1, (S / 2 - 22) / (hyp(X, Y) || 1)); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.arc(S / 2 + X * k, S / 2 + Y * k, 13 + Math.sin(performance.now() / 160) * 2.5, 0, 7); g.fillStyle = '#ff2f2f'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '800 19px sans-serif'; g.textAlign = 'center'; g.fillText('!', S / 2 + X * k, S / 2 + Y * k + 7); g.restore(); }
  const cx = S / 2, cy = S * .6, R = S / 2 - 25; let rim = 0; for (const { v, in: inside } of mine(body).slice(0, 8)) {
    if (inside) continue; const dx = (v.x - body.x) * K * z, dz = (v.z - body.z) * K * z, s = Math.sin(turn), c = Math.cos(turn); let x = cx + dx * c - dz * s, y = cy + dx * s + dz * c; const ox = x - cx, oy = y - cx, d = hyp(ox, oy), out = d > R; if (out) { if (rim++ > 2) continue; x = cx + ox / d * R; y = cx + oy / d * R; }
    g.setTransform(1, 0, 0, 1, 0, 0); badge(g, v.kind, x, y, out ? 15 : 20, out);
  }
}
// On the big map, with names where there is room. Returns the places, so a click can find them.
let drawn = [];
export function onBig(g, body, mx, mz, small, chosen, W, H, labels) {
  drawn = []; const words = [], s = small ? 42 : 25; for (const m of mine(body)) {
    if (m.in) continue; let x = mx(m.v.x), y = mz(m.v.z); for (let i = 0; i < 6 && drawn.some(d => hyp(d.x - x, d.y - y) < s * 1.7); i++) x += s * 1.75; drawn.push({ x, y, to: m.to, r: s * 1.15 }); if (chosen === m.to) { g.beginPath(); g.arc(x, y, s * 1.25, 0, 7); g.strokeStyle = '#ff4d7a'; g.lineWidth = s * .2; g.stroke(); } badge(g, m.v.kind, x, y, s); if (!small) words.push([m.name, x, y]);
  }
  // A name goes below, above or beside its badge, wherever nothing else is; when all four are taken the list below still has it.
  g.save(); g.font = '700 27px "Noto Sans Sinhala", "Nirmala UI", sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; const full = drawn.map(d => [d.x - s, d.y - s * .8, d.x + s, d.y + s * .8]); full.push([mx(body.x) - 20, mz(body.z) - 20, mx(body.x) + 20, mz(body.z) + 20]); if (!small) for (const l of labels) { const w = g.measureText(l.t).width / 2; full.push([l.x - w, l.y - 22, l.x + w, l.y + 34]); }
  g.font = '700 23px "Noto Sans Sinhala", "Nirmala UI", sans-serif'; for (const [t, x0, y0] of words) { const w = g.measureText(t).width / 2 + 4; for (const [x, y] of [[x0, y0 + s + 17], [x0, y0 - s - 2], [x0 + s + w + 4, y0 + 8], [x0 - s - w - 4, y0 + 8]]) { const r = [x - w, y - 20, x + w, y + 7]; if (r[0] < 4 || r[2] > W - 4 || r[1] < 4 || r[3] > H - 4 || full.some(f => f[0] < r[2] && f[2] > r[0] && f[1] < r[3] && f[3] > r[1])) continue; full.push(r); g.lineWidth = 6; g.strokeStyle = 'rgba(28,10,58,.92)'; g.strokeText(t, x, y); g.fillStyle = '#dccbff'; g.fillText(t, x, y); break; } } g.restore();
}
export const hitBig = (x, y) => drawn.map(d => [hyp(d.x - x, d.y - y), d]).filter(([k, d]) => k < d.r).sort((a, b) => a[0] - b[0])[0]?.[1].to ?? null;

// Buttons above the list of places, and what the marks mean.
const pictures = {}, picture = kind => pictures[kind] ??= (() => { const c = document.createElement('canvas'); c.width = 80; c.height = 64; badge(c.getContext('2d'), kind, 40, 32, 42); return c.toDataURL(); })();
export function list(body, chosen, choose) {
  let e = $('myCars'); if (!e) { e = document.createElement('div'); e.id = 'myCars'; $('places').before(e); } const L = mine(body), row = document.createElement('div'), key = document.createElement('p'), span = (cls, t) => { const s = document.createElement('span'), i = document.createElement('i'); i.className = cls; s.append(i, t); return s; };
  key.className = 'mapKey'; key.append(span('own', V.keyMine), span('place', V.keyPlace), span('ask', V.keyAsk), span('me', V.keyMe));
  row.className = 'cars'; row.append(...L.map(m => { const b = document.createElement('button'), i = document.createElement('img'), t = document.createElement('b'), d = document.createElement('span'); b.type = 'button'; b.className = chosen === m.to ? 'on' : ''; b.disabled = m.in; i.src = picture(m.v.kind); i.alt = ''; t.textContent = m.name; d.textContent = m.in ? V.inIt : `${Math.round(m.far)} m`; b.append(i, t, d); b.setAttribute('aria-pressed', chosen === m.to); b.onclick = () => choose(m.to); return b; })); e.replaceChildren(key, row);
}
