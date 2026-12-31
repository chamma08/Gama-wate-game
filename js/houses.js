// The houses of the village: walls with real openings, roofs laid tile row by tile row, rafters or a ceiling under the eaves, and porches with turned or square columns.
// Every house keeps the place, size, colour and roof that the town gave it. What differs beyond that comes from dice of its own, thrown from where it stands.
import * as THREE from 'three';
import { PHONE } from './lod.js';
import { M, random } from './builder.js';
import { cooler, pipe, meter } from './facade.js';

const { sin, cos, PI, min, max, abs, hypot, floor, ceil, sign } = Math, P = { m: M.plain }, WD = { m: M.wood }, N = { m: M.plain, shade: 0 };
const TRIM = '#e9dfc9', WOODS = ['#6a3a22', '#5a4030', '#3f5a4a', '#3d5670', '#7a4a34'], CURTAIN = ['#c9b48a', '#a85a4a', '#6f8fa8', '#d9cfb8', '#7a9a6a', '#b98aa0'], CLOTHS = ['#e9e4d6', '#b3305a', '#2f6fb3', '#d99a2b', '#4f7a5a', '#7a4a8a', '#c94f38'];
const tone = (c, k, to = '#8f8674', q = 0) => `#${new THREE.Color(c).lerp(new THREE.Color(to), q).multiplyScalar(k).getHexString()}`;

// Flat pieces with free corners, gathered by colour and handed over in one go. pts: the corners, against the clock seen from outside.
export class Sheets {
  constructor(b) { this.b = b; this.m = new Map(); }
  // n: which way it faces, if not the way it lies: the picture on a roof is laid along that
  put(pts, color, m, o = '', n = null) { const k = `${color}|${m}|${o}|${n ? n.toArray() : ''}`; let l = this.m.get(k); if (!l) this.m.set(k, l = []); for (let i = 1; i < pts.length - 1; i++) l.push(...pts[0], ...pts[i], ...pts[i + 1]); return this; }
  // shade: 'low,high' darkens the foot of the piece a little, as the shapes of the builder do
  end() { for (const [k, l] of this.m) { const [color, m, o, n] = k.split('|'), g = new THREE.BufferGeometry(), [low, high] = o ? o.split(',').map(Number) : [0, 1]; g.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); if (n) { const v = n.split(',').map(Number); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from({ length: l.length }, (_, i) => v[i % 3]), 3)); } else g.computeVertexNormals(); this.b.add(g, color, 0, 0, 0, 1, 1, 1, { shade: o ? .16 : 0, low, high, m: +m }); } this.m.clear(); }
}

// ---- Roofs ----
// The picture of the roof has six rows and eleven tiles in 2.6 m. The rows laid here fall on the rows of the picture: how far up, as a part of the picture.
const PIC = 2.6, ROWS = [462, 372, 285, 195, 115, 31].map(e => 1 - e / 520), COL = PIC / 11, SEAM = 32 / 520 * PIC;
const wave = u => { const q = u / COL - floor(u / COL); return q < .82 ? .5 - .5 * cos(q / .82 * PI) : .5 + .5 * cos((q - .82) / .18 * PI); }; // one tile across: slowly up to its rim, quickly down to the next
const half = (() => { let g; return () => g ??= new THREE.CylinderGeometry(.92, 1.08, 1, PHONE ? 6 : 9, 1, true, -PI / 2, PI).toNonIndexed(); })();
// One slope. a, b: the ends of the eave from left to right for someone who looks at it from outside; up: along the slope; L, R: how much the sides come in for each metre up; S: how far up it goes.
function slope(B, S_, a, right, up, W, L, R, S, color) {
  const n = new THREE.Vector3().crossVectors(right, up), org = new THREE.Vector3().setFromMatrixPosition(B.base), turn = v => v.clone().transformDirection(B.base), at = (x, s, h) => [a.x + right.x * x + up.x * s + n.x * h, a.y + right.y * x + up.y * s + n.y * h, a.z + right.z * x + up.z * s + n.z * h];
  const wr = turn(right), wu = turn(up), v0 = org.dot(wu) + a.dot(up), u0 = org.dot(wr) + a.dot(right), rows = [0];
  for (let k = floor(v0 / PIC) - 1; k * PIC < v0 + S; k++) for (const r of ROWS) { const s = (k + r) * PIC - v0; if (s > .14 && s < S - .05) rows.push(s); } rows.push(S);
  const T = .042, l = s => L * s, r = s => W - R * s, M3 = M.tile;
  for (let i = 0; i < rows.length - 1; i++) {
    const s = rows[i], t = rows[i + 1]; S_.put([at(l(s), s, T), at(r(s), s, T), at(r(t), t, .006), at(l(t), t, .006)], color, M3, '', n);
    if (i) S_.put([at(l(s), s, -.005), at(r(s), s, -.005), at(r(s), s, T), at(l(s), s, T)], tone(color, .5), M.plain);
  }
  // The ends of the lowest tiles, one arch beside the other
  const u = u0 - SEAM, step = COL / (PHONE ? 3 : 6), n0 = ceil((W) / step); let last = null; for (let k = 0; k <= n0; k++) { const x = min(W, k * step), h = .034 * wave(u + x), c = [at(x, -.03, h + T * .4), at(x, -.03, h + T * .4 - .02), at(x, .16, h * .4 + T)]; if (last) { S_.put([last[1], c[1], c[0], last[0]], tone(color, .8), M.plain).put([last[0], c[0], c[2], last[2]], color, M3, '', n).put([last[1], last[2], c[2], c[1]], tone(color, .35), M.plain); } last = c; }
}
// Round tiles over a ridge, bedded in mortar.
function ridge(b, p, q, color) {
  const A = new THREE.Vector3(...p), d = new THREE.Vector3(...q).sub(A), len = d.length(), n = max(1, Math.round(len / .4)); d.normalize(); const side = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(side, d), quat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, d, up));
  const bed = A.clone().addScaledVector(d, len / 2).addScaledVector(up, .012); b.add(BOX(), '#9c9080', bed.x, bed.y, bed.z, .26, len, .05, { shade: 0, m: M.plain, quat });
  for (let k = 0; k < n; k++) { const c = A.clone().addScaledVector(d, len * (k + .5) / n).addScaledVector(up, .01); b.add(half(), tone(color, k % 3 ? .62 : .52, '#8a6a52', .35), c.x, c.y, c.z, .115, len / n * 1.08, .1, { shade: 0, m: M.plain, quat }); }
}
let box_; const BOX = () => box_ ??= new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
// o: { x0, x1, z0, z1, y } the eaves, rise, hip (or a gable whose ridge runs along x), color, under: 'sheet' a flat pale ceiling, 'rafters' open wood, paint: the boards along the eaves,
// walls: { x, z0, z1 } where the gables stand. Gives back height(x, z) of the tiles.
export function roof(b, { x0, x1, z0, z1, y, rise, hip, color, under = 'sheet', paint = '#e4dac4', wall, walls }) {
  const S = new Sheets(b), W = x1 - x0, D = z1 - z0, zm = (z0 + z1) / 2, xm = (x0 + x1) / 2, V = (...a) => new THREE.Vector3(...a), hd = D / 2, top = y + rise, cs = hypot(hd, rise);
  const tan = rise / hd, long = max(.5, W - D), hw = (W - long) / 2, tx = rise / hw, cx = hypot(hw, rise);
  const height = (x, z) => y + min((hd - abs(z - zm)) * tan, hip ? (W / 2 - abs(x - xm)) * tx : 99);
  const k = hip ? hw / cs : 0;
  slope(b, S, V(x0, y, z1), V(1, 0, 0), V(0, rise / cs, -hd / cs), W, k, k, cs, color); slope(b, S, V(x1, y, z0), V(-1, 0, 0), V(0, rise / cs, hd / cs), W, k, k, cs, color);
  if (hip) { const q = hd / cx; slope(b, S, V(x1, y, z1), V(0, 0, -1), V(-hw / cx, rise / cx, 0), D, q, q, cx, color); slope(b, S, V(x0, y, z0), V(0, 0, 1), V(hw / cx, rise / cx, 0), D, q, q, cx, color); }
  const e = .035; ridge(b, [hip ? xm - long / 2 : x0 - .02, top + e, zm], [hip ? xm + long / 2 : x1 + .02, top + e, zm], color);
  if (hip) for (const s of [-1, 1]) for (const [ze, q] of [[z1, 1], [z0, -1]]) ridge(b, [s < 0 ? x0 : x1, y + e, ze], [xm + s * long / 2, top + e, zm], color);
  // Boards along the eaves
  const f = .15; for (const z of [z0 + .05, z1 - .05]) b.box(xm, y - f, z, W - .06, f, .03, paint, N); if (hip) for (const x of [x0 + .05, x1 - .05]) b.box(x, y - f, zm, .03, f, D - .08, paint, N);
  if (under === 'sheet') { // flat sheets with thin battens over the joints
    const c = '#d9d2c0'; S.put([[x0 + .06, y - .1, z0 + .06], [x1 - .06, y - .1, z0 + .06], [x1 - .06, y - .1, z1 - .06], [x0 + .06, y - .1, z1 - .06]], c, M.plain); const deep = min(2.3, D / 3);
    for (let x = x0 + .7; x < x1 - .3; x += 1.05) b.box(x, y - .115, z1 - deep / 2 - .06, .035, .016, deep, tone(paint, .82), N); for (let z = z1 - .75; z > z1 - deep; z -= .8) b.box(xm, y - .118, z, W - .14, .016, .035, tone(paint, .82), N);
  } else {
    const dark = '#5d3426', wood = '#5a4030', n = PHONE ? 1.1 : .62, dn = .07;
    for (const s of [-1, 1]) { const ze = s > 0 ? z1 : z0, q = [[x0 + .02, y - dn, ze], [x1 - .02, y - dn, ze], [x1 - .02, top - dn, zm], [x0 + .02, top - dn, zm]]; S.put(s > 0 ? [q[3], q[2], q[1], q[0]] : q, dark, M.plain); const reach = min(hd, 2.5), a = Math.atan2(rise, hd); for (let x = x0 + .12; x < x1; x += n) { const L = reach / cos(a); b.box(x, y - dn - .05 + reach * tan / 2 - .05, ze - s * reach / 2, .055, .1, L, wood, { ...WD, shade: 0, rx: s * a }); } if (!PHONE) for (let d = .3; d < reach; d += .36) b.box(xm, y + d * tan - dn - .035, ze - s * d, W - .06, .025, .05, tone(wood, .85), { ...WD, shade: 0, rx: s * a }); }
    if (!hip) for (const s of [-1, 1]) { // boards down the gable ends, and purlins that reach out to carry them
      const x = s > 0 ? x1 - .02 : x0 + .02, a = Math.atan2(rise, hd); for (const q of [-1, 1]) b.box(x, y + rise / 2 - .13, zm + q * hd / 2, .035, .19, cs + .1, paint, { ...N, rx: q * a }); for (const d of [0, .5, .96]) for (const q of d ? [-1, 1] : [1]) b.box(xm + s * (W / 2 - .45), top - d * rise - .22 + (d === .96 ? .03 : 0), zm + q * d * hd, .9, .1, .08, wood, { ...WD, shade: 0 });
    }
  }
  if (!hip && walls) for (const s of [-1, 1]) { // the wall goes on up to the tiles, with a row of small holes for the air
    const x = xm + s * walls.x, q = [[x, walls.y, walls.z1], [x, walls.y, walls.z0], [x, height(x, walls.z0) - .06, walls.z0], [x, top - .06, zm], [x, height(x, walls.z1) - .06, walls.z1]]; S.put(s > 0 ? q : q.reverse(), wall, M.plaster);
    b.box(x, top - .95, zm, .05, .36, .72, TRIM, P); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) b.box(x + s * .012, top - .91 + j * .16, zm - .22 + i * .22, .04, .12, .15, '#2b2622', N);
  }
  S.end(); return height;
}

// ---- Walls ----
// A wall that faces +z at depth z, from y0 to y1, w wide, with openings [x, y, w, h]. Openings are T deep. dado: height of the darker paint at the foot.
export function front(S, z, w, y0, y1, holes, color, { T = .13, dado = 0, foot = tone(color, .62), jamb = tone(color, .8) } = {}) {
  const X = [-w / 2, w / 2], Y = [y0, y1]; if (dado) Y.push(y0 + dado); for (const [x, y, a, h] of holes) { X.push(x - a / 2, x + a / 2); Y.push(y, y + h); } const uniq = l => [...new Set(l.map(v => +v.toFixed(4)))].sort((a, b) => a - b), xs = uniq(X), ys = uniq(Y).filter(v => v >= y0 - 1e-4 && v <= y1 + 1e-4), sh = `${y0},${y1}`;
  for (let i = 0; i < xs.length - 1; i++) { let from = null, col = null; const mx = (xs[i] + xs[i + 1]) / 2, done = to => { if (from != null) S.put([[xs[i], from, z], [xs[i + 1], from, z], [xs[i + 1], to, z], [xs[i], to, z]], col, M.plaster, sh); from = null; }; for (let j = 0; j < ys.length - 1; j++) { const my = (ys[j] + ys[j + 1]) / 2, c = my < y0 + dado ? foot : color; if (holes.some(([x, y, a, h]) => abs(mx - x) < a / 2 && my > y && my < y + h)) { done(ys[j]); continue; } if (c !== col) done(ys[j]); if (from == null) { from = ys[j]; col = c; } } done(y1); }
  for (const [x, y, a, h] of holes) { const l = x - a / 2, r = x + a / 2, t = y + h, k = z - T; S.put([[l, y, z], [l, y, k], [l, t, k], [l, t, z]], jamb, M.plain).put([[r, y, k], [r, y, z], [r, t, z], [r, t, k]], jamb, M.plain).put([[l, t, k], [r, t, k], [r, t, z], [l, t, z]], tone(color, .5), M.plain).put([[l, y, z], [r, y, z], [r, y, k], [l, y, k]], TRIM, M.plain); }
}
// A window in such an opening. look: { kind: 'shutter' | 'bars' | 'louvre', wood, bars, curtain, hood }
export function windowIn(b, x, y, z, w, h, { kind, wood, bars, curtain, hood, pull = .24 }) {
  const k = z - .1, F = .055; b.box(x, y, k - .03, w, h, .02, '#2d4a55', { m: M.window }); // glass, or the dark room behind it
  for (const s of [-1, 1]) b.box(x + s * (w / 2 - F / 2), y, k + .02, F, h, .07, wood, WD); for (const v of [0, h - F]) b.box(x, y + v, k + .02, w - F * 2, F, .07, wood, WD); b.box(x, y + F, k + .02, .06, h - F * 2, .06, wood, WD);
  if (kind === 'louvre') { for (let v = F + .05; v < h - F - .03; v += PHONE ? .17 : .105) for (const s of [-1, 1]) b.box(x + s * (w / 4 - .005), y + v, k + .02, w / 2 - F - .04, .012, .1, '#a9bcbb', { ...N, rx: .7 }); }
  else { const q = y + h * .7; b.box(x, q, k + .018, w - F * 2, .04, .05, wood, WD); for (const s of [-1, 1]) b.box(x + s * (w / 2 - F - w * pull / 2), y + F, k - .012, w * pull, h - F * 2, .012, curtain, P); if (!PHONE) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.box(x + s * (w / 2 - F - w * pull * (i + .5) / 4), y + F, k - .004, .012, h - F * 2, .012, tone(curtain, .78), N); }
  if (kind !== 'shutter' && bars) { const n = Math.round(w / (PHONE ? .22 : .15)); for (let i = 1; i < n; i++) b.box(x - w / 2 + w * i / n, y, z - .025, .013, h, .013, bars, N); for (const t of [.3, .72]) b.box(x, y + h * t, z - .02, w, .016, .013, bars, N); if (!PHONE) for (const s of [-1, 1]) for (const t of [.44, .58]) b.box(x + s * w * .25, y + h * t - .06, z - .02, .012, .17, .013, bars, { ...N, rz: .79 }); }
  b.box(x, y - .07, z + .05, w + .26, .07, .22, TRIM, P); // sill
  if (kind === 'shutter') for (const s of [-1, 1]) { const m = x + s * (w * .75 + .03), lw = w / 2 - .01, c = wood; for (const q of [-1, 1]) b.box(m + q * (lw / 2 - .035), y, z + .035, .07, h, .035, c, WD); for (const v of [0, h * .48, h - .08]) b.box(m, y + v, z + .035, lw - .1, .08, .033, c, WD); if (PHONE) b.box(m, y + .05, z + .025, lw - .1, h - .1, .015, tone(c, .7), WD); else { b.box(m, y + .05, z + .016, lw - .12, h - .1, .008, tone(c, .4), N); for (let v = .11; v < h - .1; v += .062) if (abs(v - h * .48 - .03) > .05) b.box(m, y + v, z + .032, lw - .13, .046, .01, tone(c, .92), { ...WD, rx: -.62 }); } for (const v of [.18, h - .22]) b.box(x + s * (w / 2 + .02), y + v, z + .045, .06, .07, .02, '#3a3c3f', N); }
  if (hood === 'slab') b.box(x, y + h + .16, z + .24, w + .5, .07, .5, TRIM, { ...P, rx: .05 }).box(x, y + h + .1, z + .47, w + .5, .13, .035, TRIM, P); else if (hood === 'tin') { b.box(x, y + h + .22, z + .27, w + .46, .02, .6, '#8a8f92', { m: M.tin, rx: .34 }); for (const s of [-1, 1]) b.rod([x + s * w * .5, y + h - .02, z + .02], [x + s * w * .5, y + h + .16, z + .46], .013, '#8d9498', P); }
}
// A door in its opening. top: a light over it.
export function doorIn(b, x, y, z, w, h, c, two, top) {
  const k = z - .09, F = .07, H = top ? h - .42 : h, leaf = (m, lw) => { b.box(m, y + .01, k, lw, H - .01, .045, c, WD); for (const [v, t] of [[.16, .62], [.92, H - 1.16]]) { b.box(m, y + v, k + .026, lw - .2, t, .008, tone(c, .5), N); b.box(m, y + v + .035, k + .032, lw - .29, t - .07, .014, tone(c, .9), WD); } };
  for (const s of [-1, 1]) b.box(x + s * (w / 2 - F / 2), y, z - .06, F, h, .12, tone(c, .85), WD); b.box(x, y + h - F, z - .06, w - F * 2, F, .12, tone(c, .85), WD); const iw = w - F * 2; if (two) { for (const s of [-1, 1]) leaf(x + s * iw / 4, iw / 2 - .008); b.box(x, y + .01, k + .03, .035, H - F, .02, tone(c, .8), WD); } else leaf(x, iw - .01);
  if (top) { b.box(x, y + H, z - .06, iw, F, .11, tone(c, .85), WD).box(x, y + H + F, k - .02, iw, .42 - F * 2, .02, '#2d4a55', { m: M.window }); for (let i = 1; i < 6; i++) b.box(x - iw / 2 + iw * i / 6, y + H + F, k + .02, .02, .42 - F * 2, .02, tone(c, .85), WD); }
  const hx = x + (two ? .05 : iw / 2 - .09); b.box(hx, y + .98, k + .03, .03, .16, .012, '#a88a4a', { m: M.plain, shade: 0 }).ball(hx, y + 1.06, k + .055, .024, .024, .024, '#c9a24a', P); b.box(x, y - .02, z - .02, w + .1, .05, .2, '#8f8674', P);
}
// Columns of a porch. kind: 'turned' | 'square'. On a low wall they start higher.
export function column(b, x, y, z, y1, kind, c = '#efe7d6') {
  const h = y1 - y; if (kind === 'turned') { b.box(x, y, z, .3, .16, .3, c, P).lathe(x, y + .16, z, [[.135, 0], [.145, .04], [.12, .08], [.115, .1], [.122, h * .35], [.1, h - .42], [.125, h - .4], [.125, h - .37], [.1, h - .35], [.11, h - .24], [.15, h - .2], [.15, h - .16]], c, P); b.box(x, y1 - .1, z, .32, .1, .32, c, P); }
  else { b.box(x, y, z, .3, .3, .3, tone(c, .9), P).box(x, y + .3, z, .27, .035, .27, c, P).box(x, y + .3, z, .2, h - .5, .2, c, P).box(x, y1 - .22, z, .24, .05, .24, c, P).box(x, y1 - .14, z, .3, .14, .3, c, P); }
}

// A whole house in its own space: porch to +z. w, d: as laid out, h: height of the walls, rise: height of the roof.
export function house(b, { x, z, w, d, h, rise, hip, wall, color, tower, line }) {
  const r = random((x * 73 + z * 179 | 0) + 911), R = (a, c) => a + r() * (c - a), any = l => l[floor(r() * l.length)], keep = b.low; b.low = true;
  const style = floor(r() * 3), W = tone(wall, .96, '#a89c86', .16), y = .3, f = d / 2 - .8, back = -d / 2, zp = d / 2 + .8, wood = any(WOODS), trim = '#efe7d6', bars = any(['#3a3c3f', '#e2dcce', '#5b4a3c', '#2f5a52']), S = new Sheets(b), dado = any([0, .72, .85]), foot = tone(any([wall, wall, '#9a6a54', '#8f8a7c']), .74, '#8f8674', .2), red = any(['#7d5145', '#855a4a', '#8f8674', '#74493f']);
  const look = o => ({ kind: ['shutter', 'bars', 'louvre'][style], wood, bars, curtain: any(CURTAIN), pull: R(.16, .4), ...o }), hoods = [null, 'slab', 'tin'][style];
  // The floor: a plinth with a worn edge, red cement on the porch, one step up to it
  b.box(0, 0, 0, w + .5, .24, d + 2.6, '#a89c88', { m: M.plaster }).box(0, .24, 0, w + .58, .06, d + 2.68, tone(red, 1), { m: M.plain, shade: 0 }); b.round(0, -.02, d / 2 + 1.42, 1.9, .17, .5, .02, red, P);
  // Walls. The front goes on up to the ceiling or the tiles.
  const wy = 1.25, ww = 1.15, wh = 1.25, dw = style ? 1.02 : 1.24, dh = style === 1 ? 2.2 : 2.56, wx = w * .3, top = y + h, tan = rise / ((d + 2.4) / 2), up = hip ? top : .2 + h + 2.2 * tan - .06, upB = hip ? top : .2 + h + 1.0 * tan - .06;
  const fh = [[0, y, dw, dh], [-wx, wy, ww, wh], [wx, wy, ww, wh]]; front(S, f, w, y, up, fh, W, { dado, foot });
  doorIn(b, 0, y, f, dw, dh, any(WOODS), !style, style !== 1); for (const s of [-1, 1]) windowIn(b, s * wx, wy, f, ww, wh, look({ hood: null }));
  b.box(0, y + dh + .04, f + .02, dw + .3, .07, .07, TRIM, P);
  const side = d - .8; for (const s of [-1, 1]) b.at(s * w / 2, 0, -.4, s * PI / 2, () => { const q = new Sheets(b), two = r() < .75, l = [[-side * .25, wy, 1.0, 1.15]]; if (two) l.push([side * .25, wy, 1.0, 1.15]); front(q, 0, side, y, top, l, W, { dado, foot }); q.end(); for (const o of l) windowIn(b, o[0], o[1], 0, o[2], o[3], look({ hood: hoods })); if (s > 0) { meter(b, side / 2 - .45, 1.55, 0); if (r() < .35) cooler(b, 0, 2.3, 0); } pipe(b, -side / 2 + .1, 0, h + .1, 0, '#9aa0a2'); });
  b.at(0, 0, back, PI, () => { const q = new Sheets(b), l = [[-w * .28, y, 1.0, 2.1], [w * .05, 1.45, .8, .85], [w * .33, wy, 1.0, 1.15]]; front(q, 0, w, y, upB, l, W, { dado, foot }); q.end(); doorIn(b, l[0][0], y, 0, 1.0, 2.1, any(WOODS), false, false); windowIn(b, w * .05, 1.45, 0, .8, .85, look({ kind: 'louvre', hood: hoods })); windowIn(b, w * .33, wy, 0, 1.0, 1.15, look({ hood: hoods }));
    b.box(-w * .28, 2.56, .5, 1.9, .03, 1.1, '#8a8f92', { m: M.tin, rx: .16 }); for (const s of [-1, 1]) b.rod([-w * .28 + s * .8, 2.42, .92], [-w * .28 + s * .8, 0, .92], .03, '#8d9498', P); b.lathe(-w * .28 + 1.25, 0, .55, [[.12, 0], [.22, .12], [.24, .3], [.16, .45], [.13, .5], [.16, .54], [.001, .5]], '#96502f', { m: M.matte }); });
  // Roof
  const height = roof(b, { x0: -w / 2 - (hip ? .8 : .7), x1: w / 2 + (hip ? .8 : .7), z0: .2 - (d + 2.4) / 2, z1: .2 + (d + 2.4) / 2, y: .2 + h, rise, hip, color, under: hip ? 'sheet' : 'rafters', paint: any(['#e4dac4', '#5b4a3c', '#7c8f86', '#e4dac4']), wall: W, walls: { x: w / 2, y: top, z0: back, z1: f } });
  // Porch: a beam on columns, a low wall or turned rails between the outer ones
  const xs = [-1, -.36, .36, 1].map(s => s * (w / 2 - .1)), beam = h + .02, low = style === 0 ? .56 : 0; b.box(0, beam, zp, w - .02, .16, .15, hip ? TRIM : '#5a4030', hip ? P : WD); if (!hip) for (const s of [-1, 1]) b.box(s * (w / 2 - .1), beam, (f + zp) / 2, .12, .14, zp - f, '#5a4030', WD);
  for (const q of xs) column(b, q, y + low, zp, beam, style === 0 ? 'turned' : 'square', trim);
  for (const s of [-1, 1]) { const a = xs[s < 0 ? 0 : 2], c = xs[s < 0 ? 1 : 3], m = (a + c) / 2, l = c - a;
    if (style === 0) b.box(m, y, zp, l + .26, low - .06, .2, W, { m: M.plaster }).box(m, y + low - .06, zp, l + .36, .06, .3, red, P); // to sit on
    else if (style === 1) { b.box(m, y + .72, zp, l - .16, .09, .17, trim, P).box(m, y + .02, zp, l - .16, .07, .15, trim, P); const n = Math.round((l - .3) / (PHONE ? .3 : .2)); for (let i = 0; i <= n; i++) { const q = a + .17 + (l - .34) * i / n; PHONE ? b.cyl(q, y + .09, zp, .045, .63, trim, { ...P, seg: 5 }) : b.lathe(q, y + .09, zp, [[.05, 0], [.05, .05], [.03, .09], [.06, .2], [.055, .27], [.028, .4], [.026, .5], [.05, .56], [.05, .63]], trim, P); } } }
  // What stands on the porch
  b.ball(0, y + dh + .3, f + .1, .08, .1, .08, '#ffe2a0', { m: M.lamp }); b.box(0, y + dh + .36, f + .05, .07, .09, .1, '#3a3c3f', P); b.box(0, y, f + .42, .95, .022, .5, any(['#7a4a2a', '#5a6a4a', '#8a3a30']), P);
  for (const s of [-1, 1]) { const px = s * (w / 2 - .62), pz = low ? zp - .45 : zp - .38, pot = any(['#a4552f', '#cfc8b8', '#8a4a30', '#4f6f7a']); b.lathe(px, y, pz, [[.12, 0], [.17, .03], [.2, .24], [.23, .25], [.23, .3], [.19, .3], [.001, .27]], pot, { m: M.matte }); const n = PHONE ? 9 : 16, green = any(['#4f7a35', '#5d8a3f', '#44692e']), L = R(.34, .55); for (let i = 0; i < n; i++) blade(S, px, y + .27, pz, i * 2.4, L * (.6 + .4 * r()), .35 + .9 * i / n, i % 4 ? green : tone(green, 1.25)); if (r() < .5) for (let i = 0; i < 5; i++) b.ball(px + sin(i * 1.9) * .13, y + .62 + (i % 3) * .07, pz + cos(i * 1.9) * .13, .045, .04, .045, any(['#c2385a', '#e2a52c', '#e9e4d6']), P); }
  if (r() < .8) { const s = any([-1, 1]), n = r() < .5 ? 2 : 1, c = any(['#8a5a34', '#6a4327']); for (let i = 0; i < n; i++) b.at(s * (wx - .1 + i * .78 - (n - 1) * .39), y, f + .48, R(-.18, .18), () => chair(b, c)); }
  for (const s of [-.08, .08]) b.box(dw / 2 + .2 + s, y, f + .4, .085, .018, .24, any(['#2b4c73', '#8a2f2a', '#3a3c3f']), P);
  // Gutter along the front, with its pipe down a corner
  { const gz = d / 2 + 1.44, gy = .2 + h - .1, g = '#a9a79b'; b.add(gutter(), g, 0, gy, gz, w + 1.5, .07, .07, { shade: 0, m: M.plain }); for (let q = -w / 2 - .4; q <= w / 2 + .5; q += 1.3) b.box(q, gy - .02, gz - .04, .02, .1, .1, '#7f827e', N); const s = any([-1, 1]), px = s * (w / 2 + .2); b.rod([px, gy - .04, gz], [px, gy - .42, zp + .16], .035, g, P).rod([px, gy - .42, zp + .16], [px, .16, zp + .16], .035, g, P); }
  // A tank on its own small tower through the roof, a dish, an aerial
  if (tower) { const tx = w * .3, tz = -d * .3, ty = height(tx, tz) + .75; b.box(tx, h, tz, 1.15, ty - h, 1.15, W, { m: M.plaster }).box(tx, ty, tz, 1.4, .1, 1.4, '#a39c8e', { m: M.plain }).cyl(tx, ty + .1, tz, .56, 1.02, '#23262a', { ...P, seg: PHONE ? 12 : 20 }).cyl(tx, ty + 1.12, tz, .56, .16, '#23262a', { ...P, top: .42, seg: PHONE ? 12 : 20 }).cyl(tx, ty + 1.28, tz, .2, .06, '#1b1d20', { ...P, seg: 10 }); for (let i = 1; i < 4; i++) b.cyl(tx, ty + .1 + i * .25, tz, .575, .035, '#2f3338', { ...P, seg: PHONE ? 12 : 20 }); b.rod([tx + .62, ty + .3, tz], [tx + .62, h + .2, tz], .022, '#c9c4b4', P); }
  if (r() < .45) { const ax = -w * .22, az = .2 - R(.6, 1.4), ay = height(ax, az); b.rod([ax, ay - .1, az], [ax, ay + 1.9, az], .02, '#8d9498', P); if (r() < .5) { b.rod([ax - .5, ay + 1.75, az], [ax + .5, ay + 1.75, az], .012, '#8d9498', P); for (let i = 0; i < 6; i++) b.rod([ax - .45 + i * .18, ay + 1.75, az - .3 + i * .02], [ax - .45 + i * .18, ay + 1.75, az + .3 - i * .02], .008, '#8d9498', P); } else b.lathe(ax, ay + 1.0, az + .1, [[.02, 0], [.22, .05], [.36, .16], [.37, .17], [.22, .07], [.001, .02]], '#c9c9c2', { ...P, rx: 1, ry: .4 }).rod([ax, ay + 1.05, az + .1], [ax + .13, ay + 1.3, az + .46], .01, '#8d9498', P); }
  // The washing, from two poles beside the house
  if (line) { const lx = -w / 2 - 2; for (const s of [0, -4]) b.cyl(lx, 0, s, .045, 2.05, '#6a4a32', { ...WD, seg: 7 }).rod([lx - .3, 1.95, s], [lx + .3, 1.95, s], .025, '#6a4a32', WD); for (const o of [-.22, .22]) b.rod([lx + o, 1.96, 0], [lx + o, 1.96, -4], .006, '#d8d2c2', N); let q = -.35; for (let i = 0; i < 8 && q > -3.6; i++) { const l = R(.36, .75), t = R(.45, .95), o = i % 2 ? .22 : -.22; cloth(S, lx + o, 1.96, q, l, t, any(CLOTHS), r() * 6); q -= l + R(.05, .2); } }
  S.end(); b.low = keep;
}
let gut_; const gutter = () => gut_ ??= (() => { const g = new THREE.CylinderGeometry(1, 1, 1, PHONE ? 5 : 8, 1, true, PI / 2, PI).rotateZ(PI / 2), i = new THREE.CylinderGeometry(.9, .9, 1, PHONE ? 5 : 8, 1, true, PI / 2, PI).rotateZ(PI / 2); const flip = i.toNonIndexed(), p = flip.attributes.position, n = flip.attributes.normal; for (let k = 0; k < p.count; k += 3) for (const a of [p, n]) { const v = [a.getX(k), a.getY(k), a.getZ(k)]; a.setXYZ(k, a.getX(k + 1), a.getY(k + 1), a.getZ(k + 1)); a.setXYZ(k + 1, ...v); } for (let k = 0; k < n.count; k++) n.setXYZ(k, -n.getX(k), -n.getY(k), -n.getZ(k)); const a = g.toNonIndexed(), o = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const l = new Float32Array(a.attributes[k].array.length + flip.attributes[k].array.length); l.set(a.attributes[k].array); l.set(flip.attributes[k].array, a.attributes[k].array.length); o.setAttribute(k, new THREE.BufferAttribute(l, 3)); } return o; })();
// A long leaf that bends over: seen from both sides.
function blade(S, x, y, z, a, l, bend, c) { const s = sin(a), q = cos(a), w = l * .075, at = (t, k) => { const o = l * (t * sin(bend * t * 1.2)), u = l * t * cos(bend * t * .9); return [x + s * o + q * k * w, y + u, z + q * o - s * k * w]; }, p = [[0, .5], [.5, 1.1], [1, .06]]; for (let i = 0; i < 2; i++) { const [t, k] = p[i], [t2, k2] = p[i + 1], f = [at(t, -k), at(t, k), at(t2, k2), at(t2, -k2)]; S.put(f, c, M.plain).put(f.slice().reverse(), c, M.plain); } }
// Washing: hangs from the line, wider folds below.
function cloth(S, x, y, z, l, h, c, k) { const n = PHONE ? 3 : 7, at = (i, v) => [x + sin(i * 1.7 + k) * .035 * v, y - v * h, z - l * i / n]; for (let i = 0; i < n; i++) { const q = [at(i, 0), at(i, 1), at(i + 1, 1), at(i + 1, 0)]; S.put(q, c, M.cloth).put(q.slice().reverse(), c, M.cloth); } }
// An armchair of wood and cane that faces +z.
function chair(b, c) { const o = { ...WD, shade: 0 }; for (const s of [-1, 1]) { b.box(s * .25, 0, .24, .045, .6, .045, c, o).box(s * .25, 0, -.22, .045, .44, .045, c, o).box(s * .25, .4, -.27, .045, .56, .04, c, { ...o, rx: -.22 }).box(s * .25, .58, .02, .07, .03, .56, c, o); } b.box(0, .36, .01, .5, .05, .48, c, o).box(0, .405, .01, .44, .014, .42, '#c2a468', { m: M.thatch, shade: 0 }).box(0, .5, -.3, .46, .4, .016, '#c2a468', { m: M.thatch, shade: 0, rx: -.22 }).box(0, .9, -.385, .5, .06, .04, c, { ...o, rx: -.22 }); }
