// The streets made ready for a three-wheeler race: the routes, the arch and the line, barriers and arrows at the corners, cones, people and the organiser's tent.
import * as THREE from 'three';
import { Builder, M, gloss, paintTwoSided, bake } from './builder.js';
import { statue, tuk, flattened } from './models.js';
import { anybody } from './looks.js';
import { LINES, hasEdge } from './town.js';
import { Athlete } from './sport.js';
import { along } from './runner.js';
import { LOOKS } from './story.js';

const PI = Math.PI, small = matchMedia('(pointer: coarse)').matches, CLOTH = ['#d8281c', '#ffc31f', '#fff6e0', '#17798a', '#2f7d55'], turned = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// Every route starts and ends under the arch on the beach road, and goes west with the sea on the left.
export const START = { x: 46, z: 110 };
export const ROUTES = {
  beach: [[-66, 110], [-66, 66], [66, 66], [66, 110]],
  market: [[-66, 110], [-66, 22], [-22, 22], [-22, 66], [22, 66], [22, 22], [66, 22], [66, 110]],
  long: [[-66, 110], [-66, 22], [-110, 22], [-110, -66], [-22, -66], [-22, -22], [66, -22], [66, -66], [110, -66], [110, 66], [66, 66], [66, 110]],
};
export const PAINTS = [{ id: 'red', cost: 0, c: '#c4201a', t: '#f2b61b' }, { id: 'sea', cost: 600, c: '#0f7c82', t: '#ffe7ac' }, { id: 'bee', cost: 1500, c: '#eaa81c', t: '#17181a' }, { id: 'night', cost: 3000, c: '#20286a', t: '#e7b64a' }];

// Where the route goes, its corners, and the arms of each crossing it does not use.
const made = {};
export function route(id) {
  if (made[id]) return made[id]; const c = ROUTES[id], at = [START.x, START.z], pts = [at, ...c, at], path = along(pts, { off: 0, round: 12.5, loop: true }), turns = [];
  c.forEach((p, i) => { const a = pts[i], b = pts[i + 2], h0 = Math.atan2(p[0] - a[0], p[1] - a[1]), h1 = Math.atan2(b[0] - p[0], b[1] - p[1]), d = turned(h0, h1); let s = 0, n = 1e9; for (let q = 0; q < path.length; q += 1) { const o = path.at(q), k = Math.hypot(o.x - p[0], o.z - p[1]); if (k < n) { n = k; s = q; } } turns.push({ x: p[0], z: p[1], s, left: d > 0, h: h0 }); });
  // The crossings in the order they are passed.
  const seq = []; for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], n = Math.round(Math.hypot(x1 - x0, z1 - z0)); for (let k = 0; k <= n; k++) { const x = Math.round(x0 + (x1 - x0) * k / n), z = Math.round(z0 + (z1 - z0) * k / n), a = LINES.indexOf(x), b = LINES.indexOf(z); if (a >= 0 && b >= 0 && `${seq.at(-1)}` !== `${[a, b]}`) seq.push([a, b]); } }
  const used = new Set(), key = (p, q) => [`${p}`, `${q}`].sort().join('/'), shut = []; seq.forEach((p, i) => used.add(key(p, seq[(i + 1) % seq.length])));
  const seen = new Set(); for (const [a, b] of seq) { if (seen.has(`${a},${b}`)) continue; seen.add(`${a},${b}`); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const out = a + i < 0 || a + i > 5; if (used.has(key([a, b], [a + i, b + j])) || !out && !hasEdge(a, b, a + i, b + j)) continue; const x = LINES[a], z = LINES[b], h = Math.atan2(i, j), t = turns.find(t => t.x === x && t.z === z && Math.abs(turned(t.h, h)) < .1); if (out && !(b === 5 || a === 5 && b === 2 || a === 0 && (b === 3 || b === 1))) { if (!t) continue; } shut.push({ x: x + i * 8.4, z: z + j * 8.4, h, left: t ? t.left : null }); } }
  return made[id] = { id, path, turns, shut, length: path.length };
}

// ---- pictures on cloth and board
const picture = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .8, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .32 }); };
const squares = (g, x, y, w, h, n) => { const m = Math.round(w / (h / n)); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? '#17181a' : '#f6f1e2'; g.fillRect(x + i * w / m, y + j * h / n, w / m + .5, h / n + .5); } };
const arrows = picture(512, 96, (g, w, h) => { g.fillStyle = '#c8281e'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf6ea'; for (let i = 0; i < 6; i++) { const x = 22 + i * 82; g.beginPath(); g.moveTo(x, 8); g.lineTo(x + 26, 8); g.lineTo(x + 62, h / 2); g.lineTo(x + 26, h - 8); g.lineTo(x, h - 8); g.lineTo(x + 36, h / 2); g.fill(); } });
const arch = picture(2048, 224, (g, w, h) => { g.fillStyle = '#14233a'; g.fillRect(0, 0, w, h); squares(g, 0, 0, w, 34, 2); squares(g, 0, h - 34, w, 34, 2); g.fillStyle = '#ffc531'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 128px "Gemunu Libre", "Noto Sans Sinhala", sans-serif'; g.fillText('රන්වැල්ල ත්‍රීවීල් රේස්', w / 2, h / 2 + 4); });
const chequer = picture(128, 128, (g, w, h) => squares(g, 0, 0, w, h, 4));

// ---- What always stands at the start, and what is put up for a race
export class Track {
  constructor(scene, ground, solid = () => {}) {
    this.scene = scene; this.ground = ground; this.built = {}; this.cars = {}; const b = new Builder(M.plain), flags = new Builder(M.cloth), { x, z } = START, put = m => { m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m; };
    // The arch over the road, high enough for a bus
    for (const s of [-1, 1]) { const q = z + s * 6.9, y = ground(x, q) - .05; for (const [i, j] of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) b.cyl(x + i, y, q + j, .045, 6.6, '#d9d4c6', { seg: 8 }); for (let k = 0; k < 8; k++) { const h = y + .3 + k * .8, f = k % 2 ? 1 : -1; for (const i of [-.3, .3]) b.rod([x + i, h, q - .3 * f], [x + i, h + .8, q + .3 * f], .02, '#b9b4a6').rod([x - .3 * f, h, q + i], [x + .3 * f, h + .8, q + i], .02, '#b9b4a6'); } b.round(x, y, q, 1.1, .32, 1.1, .05, '#8b8780'); solid(x, q, .55); for (let k = 0; k < 3; k++) for (const [i, j] of [[-1.15, 0], [1.15, 0]]) b.lathe(x + i, y + .02 + k * .21, q + j, [[.2, 0], [.33, .02], [.36, .1], [.33, .19], [.2, .2]], k === 1 ? '#f1eee4' : '#1c1d1f'); for (const i of [-1.15, 1.15]) solid(x + i, q, .34); }
    for (const h of [5.05, 6.5]) for (const i of [-.3, .3]) b.rod([x + i, h, z - 6.9], [x + i, h, z + 6.9], .04, '#d9d4c6');
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(12.9, 1.41), arch); m.position.set(x + s * .36, 5.78, z); m.rotation.y = s * PI / 2; m.castShadow = s > 0; put(m); }
    // The line, and four places behind it
    for (let i = 0; i < 20; i++) for (let k = 0; k < 3; k++) b.box(x + (k - 1) * .5, .004, z - 4.75 + i * .5, .5, .012, .5, (i + k) % 2 ? '#1b1c1e' : '#f4efe0', { shade: 0 });
    for (const p of GRID) { const X = START.x - p.s; for (const [dx, dz, w, d] of [[-1.75, 0, .12, 2.2], [-1.2, -1.05, 1.1, .1], [-1.2, 1.05, 1.1, .1]]) b.box(X + dx, .006, z + p.side + dz, w, .01, d, '#efeade', { shade: 0 }); }
    // Flags from the arch to both sides
    for (const s of [-1, 1]) for (const f of [-1, 1]) { const x1 = x + f * 13, q = z + s * 6.9, y = ground(x1, q); b.cyl(x1, y - .05, q, .05, 3.7, '#8a6a48', { seg: 8 }).ball(x1, y + 3.7, q, .07, .07, .07, '#ffc31f'); solid(x1, q, .12); let p = null; for (let k = 0; k <= 22; k++) { const t = k / 22, X = x + f * (.3 + 12.7 * t), h = 6.4 - 2.75 * t - Math.sin(PI * t) * .55; if (p) b.rod(p, [X, h, q], .007, '#3a3c3f'); p = [X, h, q]; if (k % 2) flags.tri([X - .22, h, q], [X + .22, h, q], [X, h - .5, q], CLOTH[(k >> 1) % 5]); } }
    // The organiser's tent, with the cup on the table
    { const X = TENT.x, Z = TENT.z, y = ground(X, Z); for (const i of [-1.6, 1.6]) for (const j of [-1.2, 1.2]) { b.cyl(X + i, y, Z + j, .035, 2.25, '#e9e2cf', { seg: 8 }); solid(X + i, Z + j, .1); } const top = [X, y + 3.05, Z], c = [[-1.8, -1.4], [1.8, -1.4], [1.8, 1.4], [-1.8, 1.4]]; c.forEach(([i, j], n) => { const [p, q] = c[(n + 1) % 4], k = n % 2 ? '#fff6e0' : '#c8281e', A = [X + i, y + 2.25, Z + j], B = [X + p, y + 2.25, Z + q]; flags.tri(top, A, B, k).tri(A, [A[0], y + 1.95, A[2]], B, k).tri(B, [A[0], y + 1.95, A[2]], [B[0], y + 1.95, B[2]], k); });
      b.box(X, y + .74, Z + .2, 2.2, .05, .75, '#a9783f'); for (const i of [-1, 1]) for (const j of [-.3, .3]) b.box(X + i, y, Z + .2 + j, .06, .74, .06, '#7a5638'); solid(X - .7, Z + .2, .45); solid(X, Z + .2, .45); solid(X + .7, Z + .2, .45);
      b.lathe(X - .5, y + .79, Z + .2, [[.13, 0], [.13, .06], [.04, .1], [.03, .2], [.12, .27], [.17, .42], [.18, .5]], '#f0b429', { m: M.chrome }); for (const s of [-1, 1]) b.ring(X - .5 + s * .2, y + 1.17, Z + .2, .07, .014, '#f0b429', { ry: PI / 2, m: M.chrome }); for (let i = 0; i < 4; i++) b.cyl(X + .25 + i * .15, y + .79, Z + .1, .04, .2, i % 2 ? '#e8862a' : '#f3ead6', { seg: 9 }); b.round(X + .3, y + .79, Z + .38, .5, .012, .3, .004, '#f6f1e2');
      for (const [i, n] of [[2.5, 3], [3.15, 2]]) { for (let k = 0; k < n; k++) b.lathe(X + i, y + k * .21, Z + .4, [[.2, 0], [.33, .02], [.36, .1], [.33, .19], [.2, .2]], k % 2 ? '#c8281e' : '#1c1d1f'); solid(X + i, Z + .4, .36); } }
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .75, 1, 1), chequer), pole = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 1.25, 6), new THREE.MeshStandardMaterial({ color: '#d9d4c6' })); flag.material.side = THREE.DoubleSide; flag.position.set(.59, .22, 0); pole.add(flag); pole.position.set(0, -.36, .05); pole.rotation.x = PI / 2 - .25; pole.castShadow = flag.castShadow = true; this.flag = pole;
    put(b.mesh({ material: gloss })); put(flags.mesh({ material: paintTwoSided }));
    // Two of those who race wait beside the road
    this.idle_ = RIVALS.slice(0, 2).map((r, i) => { const v = tuk(r.c, r.t), m = flattened(v), q = START.x + 15 + i * 3.6; m.position.set(q, ground(q, 118.6), 118.6); m.rotation.y = PI - .12; put(m); for (const k of [-.7, .5]) solid(q, 118.6 + k, .7); return m; });
    this.boss = new Athlete({ ...LOOKS.kasun }, scene); this.boss.floor = ground(TENT.x - 1, TENT.z - 2.1); this.home();
    // Cones that fly when they are hit
    { const c = new Builder(M.plain); c.round(0, 0, 0, .42, .04, .42, .01, '#1c1d1f').cyl(0, .04, 0, .15, .56, '#f0602a', { top: .22, seg: 14 }).cyl(0, .22, 0, .117, .13, '#fbf6ea', { top: .8, seg: 14 }); this.cones = new THREE.InstancedMesh(c.geometry(), gloss, 90); this.cones.castShadow = true; this.cones.frustumCulled = false; this.cones.visible = false; scene.add(this.cones); this.list = []; }
  }
  home() { const a = this.boss; a.put(TENT.x - 1, TENT.z - 2.1, PI); a.face = PI; a.rest = 'fold'; a.act = null; this.flag.removeFromParent(); }
  // Before and after a race he stands by his tent and looks at whoever comes.
  idle(dt, who) { const a = this.boss, d = Math.hypot(who.x - a.x, who.z - a.z); a.shown = d < 90; if (d > 45) return; a.face = d < 9 ? Math.atan2(who.x - a.x, who.z - a.z) : PI; a.update(dt); }
  // He starts the race from the side of the road.
  starter() { const a = this.boss; a.shown = true; a.floor = this.ground(START.x - 2.2, START.z - 5.9); a.put(START.x - 2.2, START.z - 5.9, .9); a.face = 1.1; a.rest = 'out'; a.p.userData.arms[0].k.add(this.flag); }
  // The barriers, arrows and people of one route. Made once, then kept.
  put(id) {
    this.clear(); const R = route(id), scene = this.scene, g = this.ground; this.at = this.built[id] ??= (() => {
      const all = [], posts = [], cones = [], boards = {}; const near = (m, x, z) => { m.matrixAutoUpdate = false; m.updateMatrix(); m.at = { x, z }; all.push(m); };
      for (const s of R.shut) { const b = new Builder(M.plain), c = Math.cos(s.h), n = Math.sin(s.h), P = (l, f = 0) => [s.x + c * l + n * f, s.z - n * l + c * f]; // across the road, and along it
        for (const l of [-4.4, -1.5, 1.5, 4.4]) { const [x, z] = P(l); b.box(x, 0, z, .1, s.left == null ? 1.0 : 1.45, .1, '#5a4030').box(x, 0, z, .5, .07, .5, '#8b8780'); } for (let l = -4.6; l <= 4.6; l += .92) posts.push([...P(l), .5]);
        if (s.left == null) for (const y of [.42, .8]) for (let i = 0; i < 12; i++) { const [x, z] = P(-4.4 + i * .8); b.at(x, y, z, s.h, q => q.box(0, 0, 0, .8, .22, .05, i % 2 ? '#c8281e' : '#fbf6ea', { shade: 0 })); }
        else { const m = new THREE.Mesh(new THREE.PlaneGeometry(9.4, 1.0), arrows), [x, z] = P(0, -.07); m.position.set(x, .98, z); m.rotation.y = s.h + PI; if (s.left) m.rotation.z = PI; m.castShadow = true; near(m, x, z); b.at(s.x, .46, s.z, s.h, q => q.box(0, 0, 0, 9.5, 1.04, .05, '#8b2a20')); }
        near(b.mesh({ material: gloss }), s.x, s.z); for (const l of s.left == null ? [-3, 0, 3] : [-3.6, -1.2, 1.2, 3.6]) cones.push(P(l, -1.5)); }
      // Cones on the inside of every corner, and people behind them
      R.turns.forEach((t, i) => { const a = t.h + (t.left ? 1 : -1) * PI * .75, x = t.x + Math.sin(a) * 6.5, z = t.z + Math.cos(a) * 6.5; for (const k of [-.55, 0, .55]) cones.push([x + Math.cos(a) * k * 1.9 + Math.sin(a) * Math.abs(k) * .5, z - Math.sin(a) * k * 1.9 + Math.cos(a) * Math.abs(k) * .5]);
        const o = t.h - (t.left ? 1 : -1) * PI / 4, G = new THREE.Group(), n = small ? 2 : 4; for (let k = 0; k < n; k++) { const f = 9.9 + (k % 2) * .9, w = (k - (n - 1) / 2) * 1.05, X = t.x + Math.sin(o) * f + Math.cos(o) * w, Z = t.z + Math.cos(o) * f - Math.sin(o) * w, p = statue(anybody(), k % 3 === 1 ? 'wave' : 'idle', i * 2 + k); p.position.set(X, g(X, Z), Z); p.rotation.y = o + PI + (Math.random() - .5) * .6; G.add(p); } near(bake(G), t.x, t.z); });
      for (const s of [-1, 1]) { const G = new THREE.Group(), n = small ? 5 : 9; for (let k = 0; k < n; k++) { const X = START.x - 5 - k * 1.25 - Math.random() * .4, Z = START.z + s * (6.25 + (k % 2) * .8), p = statue(anybody(), k % 3 === 0 ? 'wave' : 'idle', k * 1.7 + s); p.position.set(X, g(X, Z), Z); p.rotation.y = (s > 0 ? PI : 0) + (Math.random() - .3) * .8; G.add(p); } near(bake(G), START.x - 10, START.z); }
      return { all, posts, cones, boards };
    })();
    for (const m of this.at.all) scene.add(m); this.list = this.at.cones.map(([x, z]) => ({ x, z, y: g(x, z), vx: 0, vy: 0, vz: 0, rx: 0, rz: 0, wx: 0, wz: 0, flat: g(x, z), hit: false })); this.cones.count = this.list.length; this.cones.visible = true; this.draw_(); for (const m of this.idle_) m.visible = false; return R;
  }
  clear() { if (!this.at) return; for (const m of this.at.all) m.removeFromParent(); this.at = null; this.list = []; this.cones.visible = false; for (const m of this.idle_) m.visible = true; }
  hulls(x, z, out) { for (const [a, b, r] of this.at?.posts ?? []) if (Math.abs(a - x) < 4 && Math.abs(b - z) < 4) out.push({ x: a, z: b, r, vx: 0, vz: 0, owner: 'parked' }); }
  see(p) { for (const m of this.at?.all ?? []) m.visible = Math.hypot(m.at.x - p.x, m.at.z - p.z) < 170; }
  // The cones: standing until somebody drives into one.
  roll(dt, cars, thud) {
    let any = false; for (const c of this.list) { if (!c.gone) for (const v of cars) { const dx = c.x - v.x, dz = c.z - v.z; if (dx * dx + dz * dz > 4.4) continue; const s = Math.sin(v.h), k = Math.cos(v.h), f = dx * s + dz * k, l = dx * k - dz * s, q = Math.hypot(v.vx, v.vz); if (Math.abs(f) < 1.55 && Math.abs(l) < .85 && q > 1.2) { c.hit = true; c.gone = true; c.vx = v.vx * 1.15 + k * l * 4; c.vz = v.vz * 1.15 - s * l * 4; c.vy = 1.6 + q * .16; c.wx = (Math.random() - .5) * 16; c.wz = (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 8); thud(c, v); break; } }
      if (!c.hit) continue; any = true; c.vy -= 11 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.rx += c.wx * dt; c.rz += c.wz * dt; if (c.y < c.flat + .12) { c.y = c.flat + .12; if (c.vy < -1.2) { c.vy *= -.35; c.vx *= .6; c.vz *= .6; c.wx *= .5; c.wz *= .5; } else { c.vy = 0; c.hit = false; c.rz = PI / 2 * Math.sign(c.rz || 1) * 1.08; c.rx = 0; } } }
    if (any) this.draw_();
  }
  draw_() { const o = box; this.list.forEach((c, i) => { o.position.set(c.x, c.y, c.z); o.rotation.set(c.rx, i, c.rz); o.updateMatrix(); this.cones.setMatrixAt(i, o.matrix); }); this.cones.instanceMatrix.needsUpdate = true; }
}
const box = new THREE.Object3D();
export const TENT = { x: 50.5, z: 119.9 }, GRID = [{ s: -4.2, side: 2.2 }, { s: -5.6, side: -2.2 }, { s: -9.6, side: 2.2 }, { s: -11, side: -2.2 }];
export const RIVALS = [{ key: 'bandu', voice: 'bandu', c: '#2f7d55', t: '#f4ecd6' }, { key: 'chaminda', voice: 'chaminda', c: '#2563b0', t: '#f0b429' }, { key: 'ruwan', voice: 'street1', c: '#7a2f86', t: '#ffe08a' }];
