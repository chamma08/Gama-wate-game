// What stands about in the village: power poles, street lamps, bunting, crates, the fish on the tables, the bus shelter, boats on the sand, sunshades, the clock tower.
// Everything keeps the place and the size the town gave it. What differs beyond that comes from dice of its own.
import * as THREE from 'three';
import { PHONE } from './lod.js';
import { Builder, M, random } from './builder.js';
import { Sheets, roof } from './houses.js';

const { sin, cos, PI, min, max, abs, hypot, floor, round } = Math, P = { m: M.plain }, N = { m: M.plain, shade: 0 }, WD = { m: M.wood }, PT = { m: M.paint }, MT = { m: M.matte }, CR = { m: M.chrome }, CON = { m: M.plaster };
const STEEL = '#8d9498', DARK = '#2b2d2f', CEMENT = '#b3aea2';
const tone = (c, k, to = '#8f8674', q = 0) => `#${new THREE.Color(c).lerp(new THREE.Color(to), q).multiplyScalar(k).getHexString()}`;

// Draws the new shape. Should that ever fail, the plain one from before stands there.
export function made(b, draw, old) { try { const n = new Builder(); n.base.copy(b.base); n.low = true; draw(n); b.join(n); } catch (e) { console.warn('prop', e); old?.(b); } }

// A smooth skin over a grid. at(u, v) → [x, y, z], u and v from 0 to 1. Seen from the side where u runs right and v runs up. both: from behind too.
function skin(b, at, nu, nv, color, m, both) {
  const p = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(...at(i / nu, j / nv)); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, c = a + 1, d = a + nu + 1, e = d + 1; ix.push(a, c, e, a, e, d); }
  const make = l => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(l); g.computeVertexNormals(); return g.toNonIndexed(); }; b.add(make(ix), color, 0, 0, 0, 1, 1, 1, { shade: 0, m }); if (both) b.add(make(ix.slice().reverse()), color, 0, 0, 0, 1, 1, 1, { shade: 0, m });
}
// Round wood with flat sides: the grain is laid along each side, so it needs real ones.
const logs = new Map(), log = (b, a, e, r, c, top = 1, seg = PHONE ? 6 : 9) => { const k = `${top}:${seg}`; let g = logs.get(k); if (!g) { g = new THREE.CylinderGeometry(top, 1, 1, seg).translate(0, .5, 0).toNonIndexed(); g.computeVertexNormals(); logs.set(k, g); } const A = new THREE.Vector3(...a), d = new THREE.Vector3(...e).sub(A), l = d.length(), quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return b.add(g, c, ...a, r, l, r, { shade: 0, m: M.wood, quat }); };
const line = (b, pts, r, c, o = N) => { for (let i = 1; i < pts.length; i++) b.rod(pts[i - 1], pts[i], r, c, o); };

// ---- Poles and lamps ----
// Wires hang from z ± .7 at 6.95; the lamp is at (x, 6.08, z - 1.55).
export function pole(b, x, z, k) {
  const r = random(k * 37 + 5), t = tone(['#7a5c43', '#6f5844', '#83684e'][k % 3], 1), seg = PHONE ? 7 : 11;
  log(b, [x, 0, z], [x, 7.4, z], .155, t, .68, seg).cyl(x, 7.4, z, .112, .05, '#6d7276', { ...P, seg, top: .3 }).cyl(x, -.02, z, .27, .2, CEMENT, { ...CON, seg, top: .8 });
  b.box(x + .11, 6.8, z, .09, .12, 1.7, '#5a4030', WD); for (const s of [-1, 1]) { b.rod([x + .12, 6.36, z + s * .05], [x + .15, 6.82, z + s * .52], .016, '#6d7276', P); b.lathe(x + .11, 6.9, z + s * .7, [[.018, 0], [.05, .012], [.032, .03], [.044, .045], [.026, .066], [.001, .075]], '#8a4a30', PT); b.rod([x + .11, 6.955, z + s * .7], [x, 6.95, z + s * .7], .012, DARK, N); }
  for (const y of [6.34, 6.74, 5.86]) b.cyl(x, y, z, .15, .035, '#6d7276', { ...P, seg }); // iron bands
  // The arm of the lamp, bent upwards, with a tin shade
  line(b, [[x, 5.9, z - .1], [x, 6.12, z - .55], [x, 6.21, z - 1.1], [x, 6.2, z - 1.5]], .022, '#5b6064', P); b.lathe(x, 6.07, z - 1.55, [[.27, 0], [.23, .055], [.1, .1], [.05, .17], [.001, .175]], '#50665c', PT).ball(x, 6.075, z - 1.55, .13, .075, .13, '#ffe2a0', { m: M.lamp });
  line(b, [[x - .13, 2.6, z], [x - .125, 5.9, z]], .012, DARK); b.round(x - .16, 2.2, z, .09, .34, .24, .015, '#6d7276', P); // cable and switch box
  b.box(x, 1.78, z + .147, .13, .17, .012, '#e2b13c', PT).box(x, 1.83, z + .155, .07, .06, .006, '#1c1c1e', N); // number plate
  if (!PHONE) for (let q = 0; q < 7; q++) b.rod([x, 2.9 + q * .42, z], [x + (q % 2 ? .22 : -.22), 2.9 + q * .42, z + .02], .011, '#6d7276', N); // to climb
  if (r() < .55) { const c = ['#e9e2cf', '#d9a422', '#b8d0d8', '#d98a7a'][floor(r() * 4)], a = r() * .5 - .25; for (let q = 0; q < 2; q++) b.at(x, 1.12 + q * .26, z, PI + a + q * .3, () => b.box(0, 0, .143, .19, .24, .006, q ? tone(c, .8) : c, N).box(0, .15, .148, .13, .05, .004, '#8a2f2a', N).box(0, .05, .148, .13, .07, .004, '#6d6a62', N)); } // old notices
  if (k % 7 === 3) { // a transformer on two brackets
    const y = 4.55, X = x + .42; b.box(X - .1, y - .08, z, .7, .06, .07, '#5b6064', P).rod([x + .1, y - .5, z], [X + .15, y - .08, z], .022, '#5b6064', P).cyl(X, y, z, .27, .72, '#8f9a96', { ...PT, seg: seg + 3 }).cyl(X, y + .72, z, .285, .05, '#7d8884', { ...PT, seg: seg + 3 }); for (let q = 0; q < 8; q++) { const a = q / 8 * PI * 2; b.box(X + sin(a) * .3, y + .1, z + cos(a) * .3, .02, .5, .09, '#87918e', { ...P, ry: a }); }
    for (const s of [-1, 1]) { b.lathe(X + .02, y + .77, z + s * .12, [[.03, 0], [.05, .02], [.03, .05], [.045, .08], [.025, .11], [.02, .17]], '#8a4a30', PT); line(b, [[X + .02, y + .94, z + s * .12], [X + .05, y + 1.4, z + s * .4], [x + .11, 6.95, z + s * .7]], .009, DARK); } }
}
// A post of spun concrete with a bent arm. The lamp is at (x + dx, 6.19, z + dz).
export function lamp(b, x, z, dx, dz, k) {
  const seg = PHONE ? 8 : 12, h = hypot(dx, dz), ux = dx / h, uz = dz / h, at = (o, y) => [x + ux * o, y, z + uz * o];
  b.cyl(x, 0, z, .125, 6.1, '#b7b2a6', { ...P, seg, top: .56 }).cyl(x, 0, z, .19, .12, '#9a958a', { ...CON, seg }).cyl(x, .12, z, .165, .5, '#a8a397', { ...P, seg, top: .82 }).cyl(x, 6.02, z, .082, .16, '#7f868a', { ...P, seg });
  b.at(x, 0, z, Math.atan2(-dx, -dz), () => { b.box(0, .74, .1, .1, .3, .04, '#8d9498', P).box(0, .77, .122, .075, .24, .006, '#777e82', N); }); for (const y of [2.6, 2.72]) b.cyl(x, y, z, .108, .02, '#7f868a', { ...N, seg });
  line(b, [at(0, 6.1), at(h * .22, 6.27), at(h * .55, 6.335), at(h - .2, 6.31)], .027, '#8d9498', P);
  const Q = { ...PT, ry: Math.atan2(ux, uz) }; b.ball(...at(h, 6.27), .11, .055, .34, '#a2a9ab', Q).ball(...at(h + .04, 6.222), .085, .03, .22, '#ffe2a0', { ...Q, m: M.lamp }).box(...at(h, 6.215), .2, .035, .56, '#8a9194', { ...Q, m: M.plain });
  if (k % 3 === 1) bin(b, x - ux * .3, .14, z - uz * .3, ['#2e7d5b', '#3f6f9a', '#9a5a2a'][k % 9 / 3 | 0]);
}
// A litter bin of tin with a few things in it.
function bin(b, x, y, z, c) { const seg = PHONE ? 9 : 14; b.cyl(x, y + .1, z, .16, .52, c, { ...PT, seg, top: 1.16 }).cyl(x, y + .6, z, .195, .025, tone(c, .8), { ...PT, seg }).cyl(x, y + .605, z, .172, .022, '#1e1c1a', { ...N, seg }); for (const v of [.2, .42]) b.cyl(x, y + v, z, .183, .016, tone(c, .75), { ...PT, seg }); b.rod([x, y - .1, z], [x, y + .12, z], .03, '#5b6064', P); b.ball(x + .05, y + .61, z - .04, .07, .05, .06, '#d8cba8', N).ball(x - .07, y + .61, z + .05, .05, .04, .07, '#c9d6da', N); }
// Two bamboo poles and the string the flags hang from. The flags themselves are in town.js.
export function festoon(b, x, z) {
  for (const s of [-1, 1]) { const c = '#94835a', seg = PHONE ? 6 : 8, lean = -s * .05; for (let i = 0; i < 9; i++) { const r = .062 - i * .0042; log(b, [x + s * 7 + lean * i / 9, i * .72, z], [x + s * 7 + lean * i / 9, i * .72 + .72, z], r, i % 2 ? c : tone(c, .92), .95, seg).cyl(x + s * 7 + lean * i / 9, i * .72 + .7, z, r * 1.1, .03, tone(c, .7), { ...P, seg }); } b.cyl(x + s * 7, -.02, z, .12, .14, CEMENT, { ...CON, seg }); }
  const n = PHONE ? 9 : 18, at = t => [x - 7 + t * 14, 6.2 - sin(PI * t) * 1.1 + .01, z]; for (let k = 0; k < n; k++) b.rod(at(k / n), at((k + 1) / n), .009, '#d8d2c2', N);
}

// ---- Loads ----
// A box of boards, open or nailed shut.
function crate(b, x, y, z, w, h, d, c, turn, full) {
  b.at(x, y, z, turn, () => { const n = PHONE ? 3 : 4, t = .022, g = h / n; b.box(0, .02, 0, w - .06, full ? h - .1 : .03, d - .06, '#33291f', N);
    for (let i = 0; i < n; i++) { const q = tone(c, .88 + (i * 7 % 3) * .08); for (const s of [-1, 1]) b.box(0, i * g + .008, s * (d / 2 - t / 2), w, g - .02, t, q, WD).box(s * (w / 2 - t / 2), i * g + .008, 0, t, g - .02, d - t * 2, q, WD); if (!full) b.box(0, h - .025, -d / 2 + d * (i + .5) / n, w - .01, .022, d / n - .018, q, WD); }
    for (const i of [-1, 1]) for (const s of [-1, 1]) b.box(i * (w / 2 - .055), 0, s * (d / 2 + .009), .08, h, .02, tone(c, .8), WD); if (!full && !PHONE) for (const s of [-1, 1]) b.box(0, h / 2 - .035, s * (d / 2 + .009), hypot(w - .16, h) * .97, .07, .018, tone(c, .84), { ...WD, rz: Math.atan2(h * .8, w - .16) * s });
    if (full) for (let i = 0; i < (PHONE ? 9 : 16); i++) { const a = i * 2.4, k = Math.sqrt((i + .5) / 16); b.ball(sin(a) * k * w * .4, h - .06 + (1 - k) * .07, cos(a) * k * d * .4, .075, .075, .075, tone(full, .85 + i % 4 * .07), P); } });
}
// A plastic crate with holes in its sides.
function tray(b, x, y, z, w, h, d, c, turn = 0) { b.at(x, y, z, turn, () => { b.box(0, .01, 0, w - .05, .02, d - .05, tone(c, .55), PT); for (const s of [-1, 1]) for (const [v, t] of [[0, .3], [.62, .38]]) b.box(0, v * h, s * (d / 2 - .012), w, t * h, .024, c, PT).box(s * (w / 2 - .012), v * h, 0, .024, t * h, d - .04, c, PT); const n = PHONE ? 3 : 6; for (let i = 0; i <= n; i++) for (const s of [-1, 1]) b.box(-w / 2 + .03 + (w - .06) * i / n, h * .28, s * (d / 2 - .014), .03, h * .36, .018, c, PT); for (let i = 1; i < n; i++) for (const s of [-1, 1]) b.box(s * (w / 2 - .014), h * .28, -d / 2 + d * i / n, .018, h * .36, .03, c, PT); for (const s of [-1, 1]) b.box(0, h - .03, s * (d / 2 + .004), w + .02, .03, .03, tone(c, .85), PT).box(s * (w / 2 + .004), h - .03, 0, .03, .03, d + .02, tone(c, .85), PT); }); }
const drum = (b, x, y, z, c, rust) => { const seg = PHONE ? 12 : 20, o = rust ? { m: M.rusty } : PT; b.cyl(x, y, z, .285, .86, c, { ...o, seg }); for (const v of [0, .28, .56, .835]) b.cyl(x, y + v, z, .298, .026, tone(c, .85), { ...o, seg }); b.cyl(x, y + .85, z, .26, .006, tone(c, .6), { ...o, seg }).cyl(x + .14, y + .855, z, .035, .02, STEEL, { ...P, seg: 8 }); };
const sack = (b, x, y, z, turn, c, lie) => b.at(x, y, z, turn, () => { if (lie) b.ball(0, .13, 0, .42, .135, .25, c, { m: M.cloth }).ball(.4, .13, 0, .07, .05, .1, tone(c, .85), { m: M.cloth }).box(0, .255, 0, .3, .012, .2, tone(c, .72), N); else b.lathe(0, 0, 0, [[.2, 0], [.25, .06], [.26, .3], [.21, .5], [.09, .58], [.13, .66], [.001, .64]], c, { m: M.cloth, sz: .8 }).ring(0, .575, 0, .095, .014, '#8a6b45', { rz: PI / 2 }); });
const carton = (b, x, y, z, w, h, d, turn, c = '#b08a5a') => b.at(x, y, z, turn, () => b.box(0, 0, 0, w, h, d, c, P).box(0, h, 0, .06, .003, d, '#d8c79a', N).box(0, h * .62, d / 2, .06, h * .38, .003, '#d8c79a', N).box(w * .25, h * .2, d / 2, w * .28, h * .26, .003, tone(c, .62), N));
// What stands in the yards behind the shops: 1 m square, h high.
export function load(b, x, y, z, h, color, k) {
  const r = random(k * 91 + 7), t = r() * .5 - .25, kind = k % 6, hard = color === '#b9854a' ? '#a87848' : color;
  if (kind === 0) { crate(b, x, y, z, .92, h * .8, .82, '#a87848', t); if (h > .75) crate(b, x + .06, y + h * .8, z - .05, .6, .36, .5, '#8f6a42', t + .4, '#5f8f3a'); }
  else if (kind === 1) { const n = h > .8 ? 4 : 3; for (let i = 0; i < n; i++) tray(b, x - .22 + (r() - .5) * .03, y + i * .27, z, .44, .27, .62, i % 2 ? '#c8372b' : color === '#b9854a' ? '#d9a422' : color, t + (r() - .5) * .1); tray(b, x + .33, y, z + .1, .44, .27, .62, '#d9a422', t + .3); }
  else if (kind === 2) { drum(b, x - .27, y, z - .12, color === '#17798a' ? '#2f5f8a' : '#7a4a34', color !== '#17798a'); drum(b, x + .35, y, z + .14, '#3f5a4a'); b.cyl(x + .35, y + .86, z + .14, .3, .02, '#8a6a42', { ...WD, seg: 12 }); }
  else if (kind === 3) { sack(b, x - .1, y, z - .16, t, '#cdbf98', 1); sack(b, x + .02, y, z + .3, t + .2, '#d5c8a4', 1); sack(b, x - .03, y + .22, z + .06, t - .3, '#c4b48a', 1); sack(b, x + .62, y, z - .1, .4, '#d8cba8'); }
  else if (kind === 4) { carton(b, x - .16, y, z, .6, .42, .5, t); carton(b, x - .1, y + .42, z + .02, .52, .34, .42, t + .25, '#a37c4e'); carton(b, x + .42, y, z + .12, .42, .32, .4, -.3, '#ba9464'); if (h > .8) carton(b, x - .1, y + .76, z, .34, .22, .3, .1, '#b5905e'); }
  else { crate(b, x - .1, y, z, .8, .46, .56, tone(hard, .9, '#a87848', .5), t, ['#d9803a', '#c9a13a', '#8aa04a'][k % 3]); b.cyl(x + .5, y, z + .1, .17, .3, '#2f6aa0', { ...PT, top: 1.22, seg: PHONE ? 9 : 14 }).cyl(x + .5, y + .285, z + .1, .195, .006, '#5c6f74', { ...N, seg: 14 }); }
}

// ---- The fish market ----
const FISH = { tuna: [.66, .095, .065, '#2f5a85', '#dfe6ea'], seer: [.82, .07, .046, '#5f8aa5', '#e6ecee'], snapper: [.46, .095, .044, '#dd5a3c', '#f2ab90'], trevally: [.52, .11, .042, '#9fb3a8', '#eceee2'], small: [.2, .027, .02, '#5d7f8d', '#d0d6d6'] };
// One fish on its side: half as thick as it is broad, darker along the back, with a forked tail. Its back looks towards -z.
function fish(b, S, x, y, z, a, name, seed) {
  const [l, wide, thick, back, belly] = FISH[name], n = PHONE || name === 'small' ? 5 : 8, h = l / 2, c = cos(a), s = sin(a), put = (u, v, w) => [x + u * c + w * s, y + v, z - u * s + w * c], w = t => wide * Math.pow(sin(PI * min(1, t * .93 + .055)), .8) * (1 - .3 * t);
  const side = (from, to, col) => skin(b, (u, v) => { const t = v * .86, q = from + (to - from) * u, r = w(t) + .004, e = PI * q; return put(h - t * l, sin(e) * thick * (r / wide) + thick * .1, cos(e) * r); }, name === 'small' ? 2 : 3, n, col, M.paint);
  side(0, .52, belly); side(.52, 1, back);
  const tail = (k, col) => { const A = put(-h + l * .15, thick * .35, 0), B = put(-h - l * .02, thick * .2, k * wide * 1.05), C = put(-h + l * .06, thick * .3, k * wide * .1), q = k > 0 ? [A, C, B] : [A, B, C]; S.put(q, col, M.paint).put(q.slice().reverse(), col, M.paint); }; tail(1, tone(back, .9)); tail(-1, tone(back, .9));
  if (name === 'small') return; const f = put(h - l * .3, thick * .98, wide * .12), g = put(h - l * .47, thick * .8, wide * .3), k = put(h - l * .33, thick * .85, wide * .42); S.put([f, g, k], tone(back, .8), M.paint).put([k, g, f], tone(back, .8), M.paint);
  const D = put(h - l * .3, thick * .3, -w(.3) * .92), E = put(h - l * .48, thick * .2, -w(.3) - wide * .45), F = put(h - l * .55, thick * .3, -w(.55) * .9); S.put([D, E, F], tone(back, .75), M.paint).put([F, E, D], tone(back, .75), M.paint);
  const e = put(h - l * .085, thick * .72, -wide * .12); b.ball(...e, .011, .007, .011, '#d9d3b0', PT).ball(e[0], e[1] + .004, e[2], .006, .005, .006, '#101010', PT);
}
// A table 5.4 × 1.8 m, 1 m high: tiles below, a steel tray with ice on top. colors: nine of the old colours, which decide what lies there.
export function stall(b, x, z, k) {
  const r = random(k * 53 + 11), S = new Sheets(b), T = 1.16, tile = '#dfe3df', any = l => l[floor(r() * l.length)];
  b.box(x, .16, z, 5.2, .92, 1.6, tile, CON).box(x, .16, z, 5.26, .12, 1.66, '#5f6e72', CON).box(x, .78, z, 5.215, .12, 1.615, '#2f6f95', PT);
  if (!PHONE) { for (const s of [-1, 1]) { for (let i = 1; i < 26; i++) b.box(x - 2.6 + i * .2, .28, z + s * .802, .008, .8, .004, '#a9b0ac', N); for (const y of [.44, .61]) b.box(x, y, z + s * .802, 5.2, .008, .004, '#a9b0ac', N); } }
  b.box(x, 1.06, z, 5.4, .08, 1.8, '#c3cacb', PT); for (const s of [-1, 1]) b.box(x, 1.13, z + s * .885, 5.4, .06, .03, '#d2d8d9', PT).box(x + s * 2.685, 1.13, z, .03, .06, 1.8, '#d2d8d9', PT);
  // Ice, in three beds with boards between
  const beds = [-1.75, 0, 1.75]; beds.forEach((o, q) => {
    if ((k + q) % 4 === 3) { // the place where the fish is cut
      b.box(x + o, T - .02, z, .9, .07, .62, '#a98a5e', WD); for (let i = 0; i < 4; i++) b.at(x + o - .28 + i * .16, T + .05, z - .08, .2 * i, () => b.cyl(0, 0, 0, .078, .032, '#8f2f2f', { ...PT, seg: 12 }).cyl(0, .001, 0, .085, .028, '#6f8792', { ...PT, seg: 12 }).cyl(0, .033, 0, .02, .003, '#e2d2c4', { ...N, seg: 7 }));
      b.box(x + o + .16, T + .052, z + .2, .3, .008, .055, '#c9cfd2', CR).box(x + o + .37, T + .05, z + .2, .13, .024, .034, '#3a2a20', WD); fish(b, S, x + o, T + .05, z - .5, .1, 'tuna', k);
      b.box(x + o + .02, T - .01, z + .6, .42, .1, .3, '#c8372b', PT).cyl(x + o + .02, T + .09, z + .6, .17, .012, '#c9cfd2', { ...CR, seg: 14 }).box(x + o + .02, T + .01, z + .752, .24, .06, .006, '#e8efe6', N); return; } // the scales
    skin(b, (u, v) => [x + o - .8 + u * 1.6, T - .02 + (sin(u * PI) * sin(v * PI)) ** .4 * .05 + sin(u * 31 + v * 17 + k) * sin(v * 23 - u * 11) * .008, z + .78 - v * 1.56], PHONE ? 6 : 12, PHONE ? 6 : 12, '#f1f8fa', M.plain);
    const what = any(['tuna', 'seer', 'snapper', 'trevally', 'mix', 'small']), rows = [-.5, -.14, .2, .54];
    if (what === 'small') { for (let i = 0; i < (PHONE ? 16 : 34); i++) fish(b, S, x + o - .6 + r() * 1.2, T + .03 + r() * .035, z - .55 + r() * 1.1, r() * .9 - .45, 'small'); }
    else rows.forEach((dz, i) => { const n = what === 'seer' || what === 'tuna' ? 2 : 3; for (let j = 0; j < n; j++) fish(b, S, x + o + (j - (n - 1) / 2) * (1.5 / n) + r() * .05, T + .03, z + dz * .98, .16 * (r() - .5) + (i % 2 ? PI : 0), what === 'mix' ? any(['snapper', 'trevally', 'seer']) : what); });
    b.box(x + o + .62, T + .06, z + .74, .16, .12, .01, '#f3efe4', { ...P, rx: -.3 }).box(x + o + .62, T + .1, z + .742, .1, .03, .006, '#8a2f2a', { ...N, rx: -.3 }); // price
  }); S.end();
}
// Boxes for ice and fish behind the market.
export function chest(b, x, y, z, c, k) {
  const r = random(k * 29 + 3), t = r() * .5 - .25; if (k % 3 === 1) { for (let i = 0; i < 3; i++) tray(b, x - .26, y + i * .26, z + (r() - .5) * .03, .48, .26, .7, i % 2 ? '#e2b13c' : c === '#ffc31f' ? '#2b6cb0' : c, t); tray(b, x + .3, y, z + .06, .48, .26, .7, c, t - .2); return; }
  b.at(x, y, z, t, () => { b.box(-.4, 0, 0, .12, .07, .66, '#5a4a3a', WD).box(.4, 0, 0, .12, .07, .66, '#5a4a3a', WD).round(0, .06, 0, 1.04, .58, .74, .045, c, PT).round(0, .645, 0, 1.08, .12, .78, .04, '#e9ebe6', PT).box(0, .63, 0, 1.0, .02, .7, DARK, N); for (const s of [-1, 1]) { b.rod([s * .54, .42, -.13], [s * .54, .42, .13], .014, '#e9ebe6', N).box(s * .528, .4, 0, .012, .1, .34, tone(c, .7), N); b.box(s * .3, .56, .378, .06, .13, .02, STEEL, P); } b.box(0, .24, .372, .5, .15, .004, '#f1efe6', N).box(0, .29, .375, .38, .05, .003, tone(c, .6), N); });
  if (k % 3 === 2) { b.at(x + .1, y + .765, z, .5, () => { b.lathe(0, 0, 0, [[.16, 0], [.24, .14], [.25, .16], [.225, .15], [.15, .02], [.001, .015]], '#b08a4e', { m: M.thatch }); }); }
}

// ---- The bus stand ----
// A roof of iron sheets on concrete posts, 26 m long, 4.4 m deep. It keeps its height, and the red and yellow.
export function shelter(b, x, z) {
  const S = new Sheets(b), W = 26.4, D = 4.8, y = 3.42, up = .34, seg = PHONE ? 8 : 12;
  for (let p = -12; p <= 12; p += 6) { b.cyl(x + p, .16, z, .135, 3.1, '#efe7d6', { ...CON, seg }).cyl(x + p, .16, z, .143, .85, '#a8281c', { ...PT, seg }).cyl(x + p, 1.01, z, .144, .06, '#e2b13c', { ...PT, seg }).cyl(x + p, .15, z, .22, .1, CEMENT, { ...CON, seg }); b.box(x + p, 3.2, z, .34, .06, .34, CEMENT, P).box(x + p, 3.26, z, .1, .16, D - .3, '#7b2a22', PT); for (const s of [-1, 1]) b.rod([x + p, 2.75, z + s * .1], [x + p, 3.26, z + s * .95], .026, '#7b2a22', P); }
  for (const o of [-2.1, -1.1, 0, 1.1, 2.1]) b.box(x, y + (1 - abs(o) / 2.4) * up - .07, z + o, W - .3, .07, .05, '#7b2a22', P); if (!PHONE) for (let p = -9; p <= 12; p += 6) for (const s of [-1, 1]) b.rod([x + p, y - .04, z + s * 2.3], [x + p, y + up - .05, z], .022, '#7b2a22', P);
  // Sheets: waves run down the slope, one sheet over the next
  const n = PHONE ? 66 : 176; for (const s of [-1, 1]) { const at = (u, v) => [x + s * (u - .5) * W, y + v * up + sin(u * n * PI) ** 2 * .022 + .015, z + s * (1 - v) * D / 2]; const g = (lo, c, h) => skin(b, (u, v) => { const q = at(lo ? 1 - u : u, v); q[1] -= h; return q; }, n * 2, 1, c, M.tin); if (PHONE) { S.put([at(0, 0), at(1, 0), at(1, 1), at(0, 1)], '#b8281c', M.tin); S.put([at(1, 0), at(0, 0), at(0, 1), at(1, 1)], '#8f5a50', M.tin); } else { g(false, '#b8281c', 0); g(true, '#93695c', .006); } }
  b.box(x, y + up + .02, z, W, .035, .34, '#a3241c', { m: M.tin });
  for (const s of [-1, 1]) { b.box(x, y - .1, z + s * D / 2, W + .04, .2, .035, '#e2b13c', PT).box(x, y - .12, z + s * (D / 2 + .004), W + .06, .035, .04, '#a8281c', PT); S.put(s > 0 ? [[x + W / 2, y - .1, z + D / 2], [x + W / 2, y - .1, z - D / 2], [x + W / 2, y + .1, z - D / 2], [x + W / 2, y + up + .03, z], [x + W / 2, y + .1, z + D / 2]] : [[x - W / 2, y - .1, z - D / 2], [x - W / 2, y - .1, z + D / 2], [x - W / 2, y + .1, z + D / 2], [x - W / 2, y + up + .03, z], [x - W / 2, y + .1, z - D / 2]], '#e2b13c', M.paint); }
  for (const p of [-9, -3, 3, 9]) b.box(x + p, 3.29, z, 1.25, .05, .09, '#d8dcd8', P).box(x + p, 3.26, z, 1.2, .03, .035, '#fff0c8', { m: M.lamp });
  for (let p = -12; p <= 12; p += 6) seat(b, x + p + 3, .16, z); S.end();
}
// A bench 3 m long and half a metre high: concrete feet and three boards.
function seat(b, x, y, z) { for (const s of [-1.15, 1.15]) b.box(x + s, y, z, .12, .4, .5, CEMENT, CON).box(x + s, y, z, .16, .06, .58, '#9a958a', CON); for (const o of [-.2, 0, .2]) b.round(x, y + .41, z + o, 3, .055, .17, .012, o ? '#8a5c34' : '#7d5230', WD); for (const s of [-1.15, 1.15]) for (const o of [-.2, 0, .2]) b.cyl(x + s, y + .464, z + o, .013, .006, STEEL, { ...N, seg: 6 }); }

export function clock(b, x, z) {
  const S = new Sheets(b), white = '#efe6d2', warm = '#e2d3b4', red = '#a65a3c', C = (y, w, h, c = white) => b.box(x, y, z, w, h, w, c, CON);
  C(.16, 4.4, .3, '#bfb29a'); C(.46, 3.9, .28, '#cbbfa6'); C(.74, 3.5, .12, '#d9c7a0'); C(.86, 2.64, 8.4); C(.86, 3.0, .7, '#c8a98a'); C(1.56, 3.06, .09, warm);
  for (const i of [-1, 1]) for (const j of [-1, 1]) { b.box(x + i * 1.2, 1.65, z + j * 1.2, .42, 7.1, .42, warm, CON); for (const y of [3.0, 6.0]) b.box(x + i * 1.2, y, z + j * 1.2, .48, .1, .48, white, CON); }
  for (const [y, w, h, c] of [[8.72, 2.96, .12, white], [8.84, 3.12, .14, warm], [8.98, 3.34, .12, white], [9.1, 3.6, .16, red], [9.26, 3.3, .24, white], [12.06, 3.1, .12, warm], [12.18, 3.36, .12, white], [12.3, 3.7, .16, red]]) C(y, w, h, c); C(9.5, 2.86, 2.6);
  for (let q = 0; q < 4; q++) b.at(x, 0, z, q * PI / 2, () => {
    // Clock: a rim, twelve marks, ten past ten
    const y = 10.8, f = 1.44, o = { ...PT, rx: PI / 2, seg: PHONE ? 20 : 36 }; b.cyl(0, y, f, 1.03, .07, '#3a2c22', o).cyl(0, y, f + .03, .95, .06, '#f6efdc', { ...o, m: M.plain, shade: 0 }); for (let k = 0; k < 12; k++) { const a = k * PI / 6, l = k % 3 ? .1 : .18, m = .86 - l / 2; b.box(sin(a) * m, y + cos(a) * m - l / 2 * 1, f + .092, k % 3 ? .03 : .055, l, .008, '#1c1512', { ...N, rz: 0, quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -a) }); }
    const hand = (a, l, w) => b.box(sin(a) * -.12, y - cos(a) * .12, f + .1, w, l + .12, .012, '#1c1512', { ...N, quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -a) }); hand(-1.0, .5, .075); hand(1.05, .74, .05); b.cyl(0, y, f + .1, .055, .02, '#a88a4a', { ...o, seg: 10 });
    for (const s of [-1, 1]) b.box(s * 1.26, 9.5, 1.4, .3, 2.56, .14, warm, CON);
    // Slits for light up the shaft, louvres below the clock, a door on the south side
    for (const v of [3.4, 5.1, 6.8]) { b.box(0, v, 1.33, .56, 1.12, .06, warm, CON).box(0, v + .1, 1.345, .34, .92, .05, '#2b2622', N); for (let k = 0; k < 5; k++) b.box(0, v + .16 + k * .17, 1.372, .34, .02, .07, '#7f7566', { ...N, rx: .5 }); b.box(0, v - .06, 1.37, .7, .07, .16, white, CON); }
    if (!q) { b.box(0, .86, 1.5, 1.12, 2.16, .06, warm, CON).box(0, .86, 1.52, .86, 1.98, .05, '#4a3a2c', WD); for (const s of [-1, 1]) for (const [v, h] of [[1.0, .7], [1.84, .82]]) b.box(s * .21, v, 1.545, .33, h, .02, '#5d4835', WD); b.ball(.1, 1.86, 1.58, .03, .03, .03, '#a88a4a', PT).box(0, 3.06, 1.36, 1.0, .06, .1, white, CON); }
  });
  b.box(x + .0, .3, z + 2.2, 1.5, .16, .5, '#cbbfa6', CON); roof(b, { x0: x - 2.1, x1: x + 2.1, z0: z - 2.1, z1: z + 2.1, y: 12.5, rise: 2.3, hip: true, color: '#b4502f' }); b.lathe(x, 14.75, z, [[.12, 0], [.16, .08], [.07, .16], [.11, .26], [.05, .36], [.02, .62], [.001, .8]], '#c9a24a', PT); S.end();
}

// ---- Walls, flags, fences ----
// The white wall round the temple. In its sides are small niches where oil lamps stand.
export function shrineWall(b, x, z, w, d) {
  const S = new Sheets(b), along = w > d, L = max(w, d), T = min(w, d), n = round(L / 2.6); b.at(x, 0, z, along ? 0 : PI / 2, () => {
    b.box(0, .16, 0, L, 1.06, T * .8, '#f1ebdc', CON).box(0, .16, 0, L, .22, T, '#cbbda0', CON).box(0, 1.2, 0, L + .04, .06, T + .08, '#e2cf9a', CON).box(0, 1.26, 0, L + .1, .07, T + .2, '#f1ebdc', CON).box(0, 1.33, 0, L + .02, .07, T * .7, '#e2cf9a', CON);
    for (let i = 0; i <= n; i++) { const p = -L / 2 + L * i / n; b.box(p, .16, 0, .42, 1.2, T + .1, '#f1ebdc', CON).box(p, 1.36, 0, .52, .08, T + .2, '#e2cf9a', CON); if (i < n) for (const s of [-1, 1]) for (let q = 0; q < 4; q++) { const c = p + L / n * (q + 1) / 5, f = s * (T * .4 + .006); const t = [[c - s * .1, .62, f], [c + s * .1, .62, f], [c, .86, f]]; S.put(t, '#5d5344', M.plain); b.box(c, .585, f, .24, .03, .06, '#e2cf9a', CON); } if (i % 2 === 0) b.lathe(p, 1.44, 0, [[.13, 0], [.17, .05], [.12, .1], [.17, .2], [.13, .32], [.04, .42], [.001, .47]], '#f1ebdc', CON); }
    S.end(); });
}
// The pole in the school yard with a flag that hangs in the wind.
export function flag(b, x, z) {
  const seg = PHONE ? 7 : 10; b.box(x, .16, z, 1.1, .16, 1.1, '#cbbfa6', CON).box(x, .32, z, .76, .16, .76, '#efe7d6', CON).cyl(x, .48, z, .065, 7.6, '#e2dfd4', { ...PT, seg, top: .6 }).ball(x, 8.13, z, .07, .07, .07, '#c9a24a', PT).rod([x + .07, 1.3, z], [x + .05, 7.95, z], .006, '#d8d2c2', N).box(x + .06, 1.25, z, .05, .16, .03, STEEL, P);
  const y0 = 7.0; for (const [v0, v1, c] of [[0, .5, '#c99a2a'], [.5, 1, '#8f2f35']]) skin(b, (u, v) => { const t = v0 + (v1 - v0) * v; return [x + .06 + u * 1.62, y0 + t * .94 - u * u * .16, z + sin(u * 7 - t * 1.2) * .11 * u]; }, PHONE ? 6 : 14, 2, c, M.cloth, true);
}
// One field of the low fence along the railway: a post with a pointed top. The rails are in town.js.
export function picket(b, x, z) { b.box(x, 0, z, .13, 1.02, .13, '#ece5d2', WD).hip(x, 1.02, z, .15, .09, .15, '#ece5d2', WD); }

// ---- By the sea ----
// A sunshade: cloth in eight panels that sag between the ribs. y: the edge, rise: how much higher the middle is.
export function shade(b, x, y0, z, { r, y, rise, c, pale = '#efe6d0', n = 8, k = 0 }) {
  const seg = PHONE ? 7 : 10, S = new Sheets(b), fine = PHONE ? 2 : 4; log(b, [x, y0, z], [x, y + rise + .06, z], .028, '#9a7248', 1, seg).cyl(x, y0 - .02, z, .3, .09, CEMENT, { ...CON, seg: seg + 6 }).cyl(x, y0 + .05, z, .06, .3, STEEL, { ...P, seg }).ball(x, y + rise + .08, z, .04, .055, .04, '#9a7248', WD); const hub = y + rise * .42; b.cyl(x, hub - .04, z, .05, .09, DARK, { ...P, seg });
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + k, e = (i + 1) / n * PI * 2 + k, col = i % 2 ? pale : c, edge = (u, v) => { const q = a + (e - a) * u, m = sin(PI * u), f = 1 - v, R = r * f * (1 - .075 * m * f) ; return [x + sin(q) * R, y + rise * (1 - f ** 1.35) - .07 * m * f * f, z + cos(q) * R]; }; skin(b, edge, fine, PHONE ? 2 : 4, col, M.cloth, true);
    skin(b, (u, v) => { const p = edge(u, 0), g = .13 + .045 * abs(sin(PI * u * 3)); return [p[0], p[1] - (1 - v) * g + .004, p[2]]; }, fine * 2, 1, i % 2 ? c : pale, M.cloth, true);
    b.rod([x, hub, z], [x + sin(a) * r * .52, y + rise * .4 + .01, z + cos(a) * r * .52], .009, '#7a5a3a', N).rod([x, y + rise - .03, z], [x + sin(a) * (r - .02), y - .01, z + cos(a) * (r - .02)], .009, '#7a5a3a', N); }
}
// A sunbed, 1.9 m long, its head at -z.
export function lounger(b, x, y, z, c) {
  const w = '#8f6a42', o = WD; for (const s of [-1, 1]) { b.box(x + s * .33, y + .24, z, .05, .07, 1.9, w, o); for (const q of [-.8, .8]) b.box(x + s * .33, y, z + q, .06, .26, .06, w, o); } for (let i = 0; i < 9; i++) b.box(x, y + .29, z - .1 + i * .125, .66, .02, .09, tone(w, i % 2 ? 1 : 1.08), o);
  b.round(x, y + .305, z + .36, .62, .07, 1.16, .03, c, { m: M.cloth }).round(x, y + .5, z - .5, .62, .07, .8, .03, c, { m: M.cloth, rx: .62 }).box(x, y + .46, z - .5, .66, .03, .82, tone(w, .9), { ...o, rx: .62 }).round(x, y + .68, z - .62, .46, .1, .24, .04, '#efe6d0', { m: M.cloth, rx: .62 }); for (const s of [-1, 1]) b.rod([x + s * .28, y + .28, z - .82], [x + s * .28, y + .66, z - .76], .016, w, N);
  b.box(x + .16, y + .378, z + .5, .3, .02, .62, '#c94f38', { m: M.cloth }).box(x + .16, y + .382, z + .5, .3, .018, .1, '#efe6d0', { m: M.cloth });
}
// An outrigger canoe in its own space: bow to +z, the float at x = 2.6.
export function oruwa(b, c, k) {
  const r = random(k * 71 + 13), H = 4.15, nz = PHONE ? 10 : 22, S = new Sheets(b), low = ['#5a2a22', '#22333a', '#3a2a22'][k % 3], band = ['#efe6d0', '#e2b13c', '#efe6d0'][k % 3], inn = '#8d7350';
  const wide = t => .45 * (1 - abs(t) ** 3.2) + .015, keel = t => .1 + .62 * abs(t) ** 3.4, top = t => .8 + .62 * abs(t) ** 3, at = (t, q, s, d = 0) => { const y0 = keel(t), y1 = top(t), w = max(.004, wide(t) - d), f = q < .42 ? sin(q / .42 * PI / 2) : 1 - (q - .42) * .22; return [s * w * f, y0 + (y1 - y0) * (q < .42 ? .55 * (1 - cos(q / .42 * PI / 2)) : .55 + (q - .42) / .58 * .45) + d * .5, t * H]; };
  for (const s of [-1, 1]) { for (const [a, e, m, col] of [[0, .36, 3, low], [.36, .8, 2, c], [.8, 1, 1, band]]) skin(b, (u, v) => at(s * (1 - 2 * u), a + (e - a) * v, s), nz, m, col, M.paint); skin(b, (u, v) => at(s * (2 * u - 1), v, s, .035), nz, 4, inn, M.wood);
    let l = null; for (let i = 0; i <= nz; i++) { const t = -1 + 2 * i / nz, p = at(t, 1, s, .012); if (l) b.rod(l, p, .03, tone(c, .62), PT); l = p; } }
  for (const t of [-.62, -.3, .02, .34, .64]) b.box(0, top(t) - .16, t * H, wide(t) * 1.7, .035, .2, '#9a7248', WD); for (const s of [-1, 1]) b.round(0, top(1) - .16, s * (H - .1), .1, .34, .2, .03, band, PT);
  // The float, and two bent beams tied to it with rope
  const F = PHONE ? 7 : 12; let l = null; for (let i = 0; i <= F; i++) { const t = -1 + 2 * i / F, p = [2.6, .22 + .28 * abs(t) ** 3, t * 2.4]; if (l) log(b, l, p, .13 * (1 - abs((t + (t - 2 / F)) / 2) ** 4 * .6), '#8a7352'); l = p; }
  for (const q of [-1.25, 1.25]) { const A = [-.55, top(0) + .03, q], pts = [0, .2, .4, .6, .8, 1].map(t => [A[0] + 3.15 * t, A[1] + sin(t * PI * .8) * .3 - t * t * .55, q]); for (let i = 1; i < pts.length; i++) log(b, pts[i - 1], pts[i], .05, '#7a5c43'); for (const X of [-.4, .4]) for (const o of [-.03, .03]) b.ring(X, top(0) + .06, q + o, .075, .014, '#cbb98c'); for (const o of [-.04, .04]) b.ring(2.58, .3, q + o, .16, .015, '#cbb98c', { ry: PI / 2 }); }
  // Mast, the sail rolled round its spar, stays
  const mz = .5; log(b, [0, .5, mz], [0, 4.9, mz], .06, '#8a6238', .62); const a = [.02, 1.35, mz - 2.5], e = [.02, 4.3, mz + 1.0]; log(b, a, e, .035, '#9a7a4a', .7); const roll = i => { const t = i / 9; return [a[0] + .06, a[1] + (e[1] - a[1]) * t - .1, a[2] + (e[2] - a[2]) * t]; }; for (let i = 0; i < 9; i++) { b.rod(roll(i), roll(i + 1), .085 + sin(i * 2.3) * .018, i % 3 === 1 ? '#a5543c' : '#b9654a', { m: M.cloth }); if (i % 2) b.rod([roll(i)[0] - .11, roll(i)[1], roll(i)[2]], [roll(i)[0] + .1, roll(i)[1] - .02, roll(i)[2] + .02], .012, '#cbb98c', N); }
  for (const p of [[2.6, .4, 1.25], [0, top(.9), H * .9], [0, top(.9), -H * .9]]) b.rod([0, 4.75, mz], p, .008, '#b9a878', N);
  // Net with floats, two oars, a pot to bail with, logs under the hull
  for (let i = 0; i < (PHONE ? 5 : 9); i++) b.ball((r() - .5) * .3, .74 + r() * .12, -1.9 + (r() - .5) * .7, .2, .1, .24, ['#3f6f6a', '#4a7f78', '#37605c'][i % 3], { m: M.cloth, ry: r() * 3 }); for (let i = 0; i < 6; i++) b.ball((r() - .5) * .5, .88 + r() * .05, -1.9 + (r() - .5) * .8, .045, .045, .06, i % 2 ? '#e2702a' : '#efe6d0', PT);
  for (const s of [-1, 1]) log(b, [s * .14, .78, -.3], [s * .2, .92, 2.5], .02, '#a57d52').ball(s * .205, .94, 2.72, .09, .015, .3, '#a57d52', { ...WD, rx: -.05 }); for (const q of [-1.7, 1.5]) log(b, [-.8, .06, q], [.8, .06, q + .1], .085, '#7a6248'); S.end();
}

// ---- In the fields ----
// Straw arms, an old shirt and a hat. y: the ground, h: how high the shoulders are.
export function scarecrow(b, x, y, z, h, c = '#8f4a3c') {
  const straw = '#c9a55c', ck = { m: M.cloth }; log(b, [x, y, z], [x, y + h + .5, z], .035, '#7a5a3a'); log(b, [x - .78, y + h - .02, z], [x + .78, y + h + .03, z], .028, '#7a5a3a');
  b.lathe(x, y + h - .72, z, [[.24, 0], [.2, .3], [.22, .6], [.16, .72], [.06, .78]], c, { ...ck, sz: .55 }); for (const s of [-1, 1]) { b.rod([x + s * .16, y + h - .02, z], [x + s * .56, y + h - .03, z], .085, c, ck); for (let i = 0; i < 7; i++) b.rod([x + s * .58, y + h, z], [x + s * .8, y + h + (i - 3) * .028, z + sin(i * 2) * .07], .007, straw, N); } for (let i = 0; i < 10; i++) b.rod([x + cos(i * .63) * .15, y + h - .68, z + sin(i * .63) * .09], [x + cos(i * .63) * .21, y + h - .92, z + sin(i * .63) * .13], .008, straw, N);
  for (const [dx, dy, w, q, k] of [[-.09, -.42, .13, .15, '#c9b48a'], [.1, -.22, .1, .11, '#5f7a8a'], [.05, -.6, .12, .1, '#7a5a3a']]) b.box(x + dx, y + h + dy - .06, z + .118 - abs(dx) * .12, w, q, .012, k, { ...ck, rz: dx }); for (let i = 0; i < 4; i++) b.ball(x, y + h - .12 - i * .15, z + .112 + i * .005, .011, .011, .006, '#e9e2cf', N);
  b.ball(x, y + h + .27, z, .145, .17, .145, '#d3b98a', ck).cyl(x, y + h + .09, z, .06, .05, '#8a6b45', { ...P, seg: 8 }); for (const s of [-1, 1]) b.ball(x + s * .05, y + h + .3, z + .132, .018, .018, .008, '#2b2622', N); b.box(x, y + h + .2, z + .135, .09, .012, .008, '#2b2622', N);
  b.lathe(x, y + h + .36, z, [[.31, 0], [.3, .012], [.15, .035], [.14, .14], [.1, .17], [.001, .175]], straw, { m: M.thatch }).ring(x, y + h + .41, z, .148, .014, '#8a2f2a', { rz: PI / 2 });
}
// The blue tank for water, with ribs, a lid and a tap.
export function tank(b, x, y, z) { const c = '#2f6aa0', seg = PHONE ? 14 : 24; b.box(x, y, z, 1.3, .1, 1.3, CEMENT, CON).cyl(x, y + .1, z, .6, 1.12, c, { ...PT, seg }).cyl(x, y + 1.22, z, .6, .2, c, { ...PT, seg, top: .45 }).cyl(x, y + 1.42, z, .24, .06, tone(c, .75), { ...PT, seg: 14 }); for (let i = 0; i < 5; i++) b.cyl(x, y + .2 + i * .22, z, .618, .045, tone(c, 1.06), { ...PT, seg }); b.rod([x, y + .2, z + .58], [x, y + .2, z + .74], .02, STEEL, P).rod([x, y + .2, z + .74], [x, y + .13, z + .75], .018, STEEL, P).ball(x, y + .24, z + .7, .035, .015, .035, '#c8372b', PT); }
