// Coconut palms. Three forms: a tall one that leans out over the beach, the common one, and a young king coconut with orange nuts.
// Far away the leaves are cards with a picture of a leaf on them; close by every leaflet is there. Both grow from the same ribs, and they fade into each other, so nothing jumps when one takes the place of the other.
import * as THREE from 'three';
import { Builder, M, random } from './builder.js';

const { sin, cos, PI, min, max, abs, hypot } = Math, V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), GOLD = 2.39996;
const mix = (a, b, k) => a + (b - a) * k, step = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, noise = (a, b) => { const q = sin(a * 12.9898 + b * 78.233) * 43758.5453; return q - Math.floor(q); };
// h: height of the trunk, lean: how far the top stands from the foot, sway: a bend to the side, r: radius, L: length of a leaf, lift: how steep the youngest and the oldest leaves stand.
export const FORMS = [
  { seed: 5, h: 9.6, lean: 3.3, bow: 1.75, sway: .35, r: .15, n: 23, L: 4.5, lift: [1.38, -.42], dead: 3, nuts: 4, green: ['#94a548', '#a8a34a', '#83994a'] },
  { seed: 3, h: 7.9, lean: 1.15, bow: 1.5, sway: -.45, r: .16, n: 25, L: 4.6, lift: [1.40, -.36], dead: 2, nuts: 5, green: ['#90a244', '#b0a04c', '#7f9844'] },
  { seed: 8, h: 4.7, lean: .45, bow: 1.3, sway: .15, r: .17, n: 21, L: 4.1, lift: [1.44, .02], dead: 1, nuts: 4, green: ['#e39a35', '#eaa93c', '#d98a2e'] },
];
const spine = (f, t) => V(f.lean * t ** f.bow, mix(-.3, f.h, t), f.sway * sin(t * PI) * t), thick = (f, t) => { const y = t * f.h; return f.r * (1 + .95 * Math.exp(-y / .28) + .35 * Math.exp(-y / 1.1) - .30 * step(.1, 1, t)); };

// The trunk: a swollen foot, rings where leaves have been, a sheath of fibre under the crown, and the nuts. fine: for close by.
function trunk(f, fine) {
  const b = new Builder(M.palm); b.low = true; const r = random(f.seed + 40), around = fine ? 12 : 7, rows = [], c = new THREE.Color(), grey = new THREE.Color('#9a9082'), brown = new THREE.Color('#7d6b57'), grain = M.palm + 128;
  if (fine) { let y = 0; while (y < f.h) { const gap = mix(.17, .075, y / f.h) * (.85 + r() * .3); rows.push([y / f.h, -.006], [min(1, (y + gap * .8) / f.h), .007]); y += gap; } rows.push([1, 0]); } else for (const y of [0, .12, .35, .9, 1.9, 3.2, 4.6, 6, 7.4, 8.6]) if (y < f.h - .4) rows.push([y / f.h, 0]); if (!fine) rows.push([1, 0]);
  const at = (k, i) => { const [t, out] = rows[k], q = i % around / around * 2 * PI, p = spine(f, t), d = spine(f, min(1, t + .02)).sub(spine(f, max(0, t - .02))).normalize(), z = V(0, 0, 1).cross(d).normalize(), w = d.clone().cross(z), y = t * f.h, R = (thick(f, t) + out) * (1 + (noise(i % around, k) - .5) * (fine ? .025 : 0) + .16 * Math.exp(-y / .16) * sin(q * 5 + f.seed)), n = z.multiplyScalar(cos(q)).addScaledVector(w, sin(q)); return [p.addScaledVector(n, R), n, y, q]; };
  const tint = (y, q, k) => { const l = noise(Math.floor(q * 2), Math.floor(y * 1.3)); c.copy(brown).lerp(grey, .35 + .65 * l).multiplyScalar(.82 + .3 * noise(k, 3) - .3 * Math.exp(-y / .22)); return c; };
  const corner = ([p, n], col) => { b.p.push(p.x, p.y, p.z); b.n.push(n.x, n.y, n.z); b.c.push(col.r, col.g, col.b); b.k.push(grain); };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < around; i++) { const A = at(k, i), B = at(k, i + 1), C = at(k + 1, i + 1), D = at(k + 1, i), lo = tint(A[2], A[3], k).clone(), hi = tint(D[2], D[3], k + 1).clone(); if (fine && k % 2) { lo.multiplyScalar(.6); hi.multiplyScalar(.75); } for (const [v, l] of [[A, lo], [C, hi], [B, lo], [A, lo], [D, hi], [C, hi]]) corner(v, l); }
  const top = spine(f, 1), X = top.x, Y = top.y, Z = top.z;
  // Sheaths of old leaves and their brown fibre
  b.cyl(X, Y - .32, Z, f.r * .78, .55, '#6e5a40', { top: 1.35, seg: fine ? 12 : 7, m: M.thatch, shade: .4 }); const boots = fine ? 11 : 5; for (let i = 0; i < boots; i++) { const a = i * GOLD, h = Y - .34 + i * .045, e = .26 + i * .006; b.rod([X + cos(a) * .13, h, Z + sin(a) * .13], [X + cos(a) * e, h + .3, Z + sin(a) * e], fine ? .042 : .05, i % 3 ? '#8a7848' : '#6b5a3a', { m: M.plain, seg: fine ? 6 : 4 }); }
  for (let k = 0; k < f.nuts; k++) {
    const a = k * 2 * PI / f.nuts + r() * .7, S = V(X + cos(a) * .18, Y + .06, Z + sin(a) * .18), E = V(X + cos(a) * (.52 + r() * .1), Y - .2 - r() * .18, Z + sin(a) * (.52 + r() * .1)); b.rod(S.toArray(), E.toArray(), .02, '#8f8a48', { m: M.plain, seg: fine ? 6 : 3 }); const n = fine ? 6 + (r() * 3 | 0) : 4;
    for (let i = 0; i < n; i++) { const q = i * GOLD + k, e = .11 + .07 * (i % 3) / 2, h = E.y - .1 - i / n * .42, x = E.x + cos(q) * e - cos(a) * .05, z = E.z + sin(q) * e - sin(a) * .05, s = .105 + r() * .025; b[fine ? 'ball' : 'blob'](x, h, z, s, s * 1.22, s, f.green[i % 3], { m: M.plain, detail: -1, shade: .22, rx: (r() - .5) * .7, rz: (r() - .5) * .7 }); if (fine) b.rod([E.x, E.y + .02, E.z], [x, h + s * 1.1, z], .007, '#8f8a48', { m: M.plain, seg: 3 }); }
  }
  return b.geometry();
}

// The ribs of all leaves of a form. Each: points, their tilt, their way round, and how old the leaf is (0 young, 1 old, 2 dead).
function ribs(f, S) {
  const r = random(f.seed), top = spine(f, 1), out = [], make = (a, lift, L, age) => {
    const P = [], curl = (r() - .5) * .5, soft = age > 1 ? .62 : .82 + age * .45, sub = 5; let x = .06, y = .1, w = 0, t = lift; const J = 1 / (S * sub);
    for (let q = 0; q <= S * sub; q++) { const j = q * J, A = a + curl * j * j; if (q % sub === 0) P.push({ p: V(top.x + cos(a) * x - sin(a) * w, top.y + y, top.z + sin(a) * x + cos(a) * w), t, a: A, j }); x += cos(t) * L * J; y += sin(t) * L * J; w += sin(curl * j * j) * cos(t) * L * J; t -= (.55 + 2.9 * j) * soft * J * (t < -1.3 ? .15 : 1); }
    out.push({ P, L, age, id: out.length });
  };
  for (let i = 0; i < f.n; i++) { const k = i / (f.n - 1); make(i * GOLD, mix(f.lift[0], f.lift[1], k ** .85) + (r() - .5) * .18, f.L * (.86 + .2 * sin(min(1, k * 1.4) * PI * .5) + (r() - .5) * .1) * (i ? 1 : .7), k); }
  for (let i = 0; i < f.dead; i++) make(i * 2.3 + .8 + f.seed, -.72 - r() * .4, f.L * (.72 + r() * .12), 2); return out;
}
const dress = (age, j, c) => age > 1 ? c.setRGB(.86, .74, .56) : c.setRGB(mix(.84, 1, step(.55, 1, age)), mix(.98, .9, step(.6, 1, age)), mix(.74, .62, age)).multiplyScalar(mix(.92, .86, age) + .08 * j);
const frame = o => { const out = V(cos(o.a), 0, sin(o.a)), side = V(-sin(o.a), 0, cos(o.a)), along = out.clone().multiplyScalar(cos(o.t)).addScaledVector(UP, sin(o.t)), over = out.clone().multiplyScalar(-sin(o.t)).addScaledVector(UP, cos(o.t)); return { side, along, over }; };
const build = () => ({ p: [], n: [], u: [], o: [], c: [], i: [], put(P, N, uv, inner, c) { this.p.push(P.x, P.y, P.z); this.n.push(N.x, N.y, N.z); this.u.push(...uv); this.o.push(inner); this.c.push(c.r, c.g, c.b); return this.o.length - 1; },
  geometry(mapped) { const g = new THREE.BufferGeometry(), n = this.o.length; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 0 : this.n[(i >> 2) * 3 + i % 4] * 127), 4, true)); if (mapped) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('inner', new THREE.BufferAttribute(Uint8Array.from(this.o, v => v * 255), 1, true)); g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from({ length: n * 4 }, (_, i) => i % 4 === 3 ? 255 : min(1, this.c[(i >> 2) * 3 + i % 4]) * 255), 4, true)); g.setIndex(this.i); return g; } });
const shadeOf = (j, age) => min(1, (.32 + j * 1.35) * (age > 1 ? .8 : 1));

// Leaves as cards, bent along the rib and hanging down on both sides of it. The picture has a green leaf on its left half and a dead one on its right.
function cards(f, lite) {
  const S = lite ? 4 : 7, parts = lite ? [0, 1] : [0, .5, 1], k = build(), c = new THREE.Color(), N = V();
  for (const { P, age, id } of ribs(f, S)) { if (lite && id % 5 === 4) continue; const W = age > 1 ? .5 : .8;
    for (const e of [-1, 1]) { const rows = P.map(o => { const { side, over } = frame(o); dress(age, o.j, c); return parts.map(i => { const w = W * (1 - .12 * i), droop = i <= .5 ? .14 * i : .07 - (i - .5) * (.9 + .5 * o.j); N.copy(over).multiplyScalar(.95).addScaledVector(side, e * i * .7).add(V(cos(o.a) * .25, .25, sin(o.a) * .25)).normalize(); return k.put(o.p.clone().addScaledVector(side, e * i * w).addScaledVector(over, droop * W).addScaledVector(UP, -max(0, i - .5) * W * .35), N, [(age > 1 ? .5 : 0) + .25 + e * i * .235, .015 + o.j * .97], shadeOf(o.j, age), c); }); });
      for (let q = 0; q < rows.length - 1; q++) for (let i = 0; i < parts.length - 1; i++) { const A = rows[q][i], B = rows[q + 1][i], C = rows[q + 1][i + 1], D = rows[q][i + 1]; k.i.push(A, B, C, A, C, D); } }
  } return k.geometry(true);
}

// Leaves with every leaflet: they stand off the rib, bend over and hang, shorter towards both ends; some are missing or broken. A second, short list of triangles makes the shadow.
function leaflets(f) {
  const S = 12, k = build(), r = random(f.seed + 90), c = new THREE.Color(), d = new THREE.Color(), rib = new THREE.Color(), dark = [];
  for (const { P, L, age } of ribs(f, S)) {
    const dead = age > 1, at = j => { const q = min(S - 1e-4, j * S), i = Math.floor(q), u = q - i, a = P[i], b = P[i + 1]; return { p: a.p.clone().lerp(b.p, u), t: mix(a.t, b.t, u), a: mix(a.a, b.a, u), j }; };
    rib.set(dead ? '#6f5a3c' : age > .7 ? '#8f873c' : '#7d8a38'); let ring = null; for (let q = 0; q <= S; q++) { const o = P[q], { side, over } = frame(o), w = mix(.05, .006, step(0, 1, o.j) ** .7), h = w * .6, now = [[-1, .2], [0, 1], [1, .2], [0, -1]].map(([x, y]) => k.put(o.p.clone().addScaledVector(side, x * w).addScaledVector(over, y * h), side.clone().multiplyScalar(x).addScaledVector(over, y).normalize(), [0, 0], min(1, .5 + o.j), rib)); if (ring) for (let i = 0; i < 4; i++) { const A = ring[i], B = ring[(i + 1) % 4], C = now[(i + 1) % 4], D = now[i]; k.i.push(A, B, C, A, C, D); if (q < 7) dark.push(A, B, C); } ring = now; }
    const n = Math.round(L * (dead ? 6.5 : 11)); for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      const j = .17 + .83 * (i + r() * .6) / n, miss = r(); if (miss < (dead ? .28 : .03 + age * .05)) continue; const o = at(min(1, j)), { side, along, over } = frame(o), len = (.42 + .62 * sin(min(1, max(0, (j - .1) / .9)) ** .72 * PI) ** .8) * (dead ? .62 : 1) * (.88 + r() * .22) * (miss < .1 ? .55 : 1), open = mix(1.25, .5, j) + (r() - .5) * .16;
      const way = side.clone().multiplyScalar(e * sin(open)).addScaledVector(along, cos(open)).addScaledVector(over, dead ? -.2 : .3 - .1 * j).normalize(), flat = way.clone().cross(over).normalize(), wide = .031 + .008 * r(), hang = (dead ? 1.25 : .55 + .55 * age + .25 * j) * (.8 + r() * .4), pts = [0, .42, 1].map(q => o.p.clone().addScaledVector(way, len * q * (1 - .18 * q * hang)).addScaledVector(UP, -len * hang * q * q * .62));
      dress(age, j, c); const v = 1 + r() * .34; c.r *= v * mix(.075, .132, age ** 2); c.g *= v * mix(.145, .15, age); c.b *= v * .042; if (dead) c.setRGB(.24 * v, .155 * v, .075 * v); d.copy(c); if (r() < .12 + age * .4 && !dead) d.lerp(new THREE.Color(.25, .165, .06), .6); else d.multiplyScalar(1.08);
      const nn = way.clone().cross(flat).multiplyScalar(-1); if (nn.y < 0) nn.multiplyScalar(-1); const N0 = nn.clone().addScaledVector(side, e * .25).normalize(), N1 = nn.clone().addScaledVector(side, e * .75).normalize(), s0 = shadeOf(j, age) * .75, s1 = shadeOf(j, age), A = k.put(pts[0].clone().addScaledVector(flat, -wide * .55), N0, [0, 0], s0, c), B = k.put(pts[0].clone().addScaledVector(flat, wide * .55), N0, [0, 0], s0, c), C = k.put(pts[1].clone().addScaledVector(flat, -wide), N0, [0, 0], s1, c), D = k.put(pts[1].clone().addScaledVector(flat, wide), N0, [0, 0], s1, c), T = k.put(pts[2], N1, [0, 0], s1, d);
      k.i.push(A, B, D, A, D, C, C, D, T); dark.push(A, B, T, C, D, T);
    }
  }
  const n = k.i.length; k.i = k.i.concat(dark); const g = k.geometry(false); g.userData.near = [n, dark.length]; g.setDrawRange(0, n); return g;
}

// The shadow of a trunk close by comes from a slightly thinner one, or its rings would throw specks of shadow on each other.
const slim = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); slim.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed-=normal*.045;'); };
const REACH = 27, MANY = 10, SLOTS = 16, tone = new THREE.Color(), O = new THREE.Object3D(), none = new THREE.Matrix4().makeScale(0, 0, 0);
export class Palms {
  // list: { x, z, s, r } as the town has set them; places and thickness of the foot stay. bark: the material of trunks, leaf: that of the cards. near: the material of leaflets, or null where only cards are drawn. wild: out in the open; tight: something stands close by, so nothing may lean over it.
  constructor(scene, list, { bark, leaf, near, lite, wild, tight }) {
    this.fine = true; this.t = 0; this.busy = new Set(); this.far = []; this.trees = list.map(p => { const h = noise(p.x, p.z), beach = p.z > 115 && p.z < 121, grove = p.x < -120 && p.z > 30, cell = noise(Math.floor(p.x / 100), Math.floor(p.z / 100)), k = lite ? cell : h, form = tight(p) ? 1 : beach ? (k < .55 ? 0 : k < .85 ? 1 : 2) : grove || wild(p) ? (k < .3 ? 0 : k < .85 ? 1 : 2) : k < .62 ? 1 : 2;
      O.position.set(p.x, 0, p.z); O.rotation.set(0, beach ? -PI / 2 + (h * 7 % 1 - .5) * 1.7 : p.r, 0); O.scale.set(p.s, p.s * (.92 + (h * 13 % 1) * .2), p.s); O.updateMatrix(); return { x: p.x, z: p.z, form, m: O.matrix.clone(), tone: new THREE.Color().setHSL(.2 + sin(p.x * 7.3 + p.z) * .05, .22, .86 + sin(p.x * 3.1 + p.z * 5.7) * .1), near: false, k: 0 }; });
    const wood = FORMS.map(f => trunk(f, false)); this.cards = FORMS.map(f => cards(f, lite)); const groups = new Map(); for (const t of this.trees) { const k = `${t.form},${Math.floor(t.x / 100)},${Math.floor(t.z / 100)}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(t); }
    const make = (g, m, l, tinted) => { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((t, i) => { o.setMatrixAt(i, t.m); if (tinted) o.setColorAt(i, t.tone); }); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); o.updateMatrix(); o.matrixAutoUpdate = false; o.onBeforeRender = () => {}; scene.add(o); return o; }; // already as light as it should be: lod.js leaves it alone
    for (const l of groups.values()) { const w = make(wood[l[0].form], bark, l, false), c = make(this.cards[l[0].form], leaf, l, true); this.far.push(c); l.forEach((t, i) => { t.i = i; t.parts = [w, c]; }); }
    if (near) this.close = FORMS.map(f => [[trunk(f, true), bark, false], [leaflets(f), near, true]].map(([g, m, tinted]) => { const o = make(g, m, Array(SLOTS).fill(this.trees[0]), tinted); o.count = 0; o.frustumCulled = false; if (!tinted) o.customDepthMaterial = slim; const q = g.userData.near; if (q) { o.onBeforeShadow = () => g.setDrawRange(...q); o.onAfterShadow = () => g.setDrawRange(0, q[0]); } return o; }));
  }
  // Other leaves on the cards, when their picture has come.
  leaf(material) { for (const o of this.far) o.material = material; }
  // Which palms are close enough for leaflets: looked at now and then. The two kinds of leaves then fade into each other (t.k: 0 cards, 1 leaflets); only what changes is written.
  tick(dt, eye) {
    if (!this.close) return; if ((this.t -= dt) <= 0) {
      this.t = .2; const l = []; for (const t of this.trees) { t.d = hypot(t.x - eye.x, t.z - eye.z) + max(0, eye.y - 14); if (this.fine && t.d < REACH + (t.near ? 4 : 0)) l.push(t); } l.sort((a, b) => a.d - b.d); if (l.length > MANY) l.length = MANY; const now = new Set(l);
      for (const t of this.trees) { const n = now.has(t); if (n !== t.near) { t.near = n; this.busy.add(t); } }
    }
    if (!this.busy.size) return; const soft = this.far[0].material.userData.fade, put = (o, i, m) => { o.setMatrixAt(i, m); o.instanceMatrix.needsUpdate = true; }, dye = (o, i, t) => { tone.copy(t.tone); tone.r += 4 * Math.round(t.k * 16); o.setColorAt(i, tone); o.instanceColor.needsUpdate = true; };
    for (const t of this.busy) { t.k = soft && t.d < REACH + 15 ? max(0, min(1, t.k + (t.near ? dt : -dt) / .6)) : +t.near; const [w, c] = t.parts; put(w, t.i, t.k > .5 ? none : t.m); put(c, t.i, t.k === 1 ? none : t.m); if (soft) dye(c, t.i, t); if (t.k === +t.near) this.busy.delete(t); }
    this.close.forEach(([w, c], f) => { const own = this.trees.filter(t => t.form === f && t.k > 0).sort((a, b) => b.near - a.near).slice(0, SLOTS); own.forEach((t, i) => { put(w, i, t.k > .5 ? t.m : none); put(c, i, t.m); dye(c, i, t); }); w.count = c.count = own.length; });
  }
}
