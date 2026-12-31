// Christmas and New Year in the village. Christmas: the tree on the beach, Santa and his three-wheeler. New Year: the number of the year in lights, balloons and
// the uncle with the fireworks. Both: lost presents, something sweet, crackers and the big fireworks.
import * as THREE from 'three';
import { sweep } from './wild.js';
import { Builder, M, gloss, shared, random } from './builder.js';
import { Athlete } from './sport.js';
import { Sparks } from './story.js';
import { liveFace } from './people.js';
import { shelter } from './sky.js';
import { tuk } from './machines.js';
import { tell, hushed } from './talk.js';
import { say, lasts, ready } from './voice.js';
import { BONDS, NAMES, voiceOf } from './script.js';
import { XMAS as X, rupees } from './text.js';
import { save, store } from './save.js';
import { choices, dressed } from './looks.js';
import { WADIYA } from './town.js';
import { SEASON, YEAR, NY } from './calendar.js';
import { onLang } from './lang.js';
import { eat } from './meals.js';
import { sfx } from './audio.js';

export const TREE = { x: -16, z: 127 }, SANTA = { x: -13.3, z: 124.7 };
const CAKE = { x: -20.1, z: 124.8 }, FIRE = { x: -14, z: 131.6 }, SLED = { x: -9.9, z: 126.6 }, $ = id => document.getElementById(id), PI = Math.PI, COLS = NY ? ['#ffc94a', '#fff3d2', '#58b4ff', '#ffc94a', '#fff3d2', '#ff7ec4'] : ['#ff3b2f', '#ffc31f', '#35d06a', '#3fa2ff', '#ff6fb5', '#fff0c4'], TOP = NY ? 4.5 : 3.5, MAIN = NY ? '#1f3f8f' : '#c8231c', CLOTH = NY ? '#1f3f8f' : '#b3201a', GIFTS = NY ? ['#1f4fae', '#e2b13c', '#c23a7a', '#dfe4ea'] : ['#c8231c', '#1f6b45', '#24508f', '#7a2f7c'];
const LOST = [[34, 144], [170.5, 3.5], [-16, -104], [72, 104], [-104, 60], [-28, 16], [60, -28], [28, -72], [-72, -60], [104, 16], [-139, 28], [-93, 124]]; // where the presents fell off
const PRIZE = 3000, FOUND = 100, DAILY = 250, FIREWORK = { string: 50, fountain: 80, rocket: 100 };
const COAT = NY ? { skin: '#8a5a3a', top: '#f3efe6', bottom: '#1f3f8f', hair: '#d9d6cf', style: 'short', moustache: true, glasses: 'clear', santa: true, skirt: true, fine: true, age: 'old' } : { skin: '#c08a62', top: '#b3201a', bottom: '#b3201a', hair: '#f1efe8', style: 'long', beard: 'full', moustache: true, glasses: 'clear', santa: true, sleeves: true, shoes: '#17171a', prop: 'santa', fine: true };

// Little lights that twinkle, all in one draw.
class Bulbs {
  constructor() { this.p = []; this.c = []; this.o = []; }
  add(x, y, z, color, size = .3) { const c = new THREE.Color(color); this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.o.push(Math.random() * 6.283, size); return this; }
  wire(a, b, sag, step = .5, size = .24, i = 0) { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step)); for (let k = 0; k <= n; k++) { const t = k / n; this.add(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(PI * t) * sag, a[2] + (b[2] - a[2]) * t, COLS[(k + i) % COLS.length], size); } return this; }
  points() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('o', new THREE.Float32BufferAttribute(this.o, 2));
    this.high = { value: 700 }; const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: shared.time, night: shared.night, high: this.high },
      vertexShader: 'attribute vec3 color; attribute vec2 o; uniform float t, night, high; varying vec3 k; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); float w=.62+.38*sin(t*(1.6+fract(o.x*7.)*1.8)+o.x*3.); k=color*w*mix(.75,1.5,night)*(1.-smoothstep(90.,170.,-v.z)); gl_PointSize=clamp(o.y*mix(.8,1.35,night)*high*projectionMatrix[1][1]/max(.1,-v.z),1.5,90.); gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying vec3 k; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); gl_FragColor=vec4(k*(a*a*.75+smoothstep(.34,.2,d)*1.2),1.); }' })); m.frustumCulled = false; m.renderOrder = 3; return m;
  }
}
// A five-pointed star with a raised middle, front and back.
function star(b, x, y, z, r, color, turn = 0, kind = M.light) {
  const c = Math.cos(turn), s = Math.sin(turn), at = (a, q, d) => [x + Math.sin(a) * q * c + d * s, y + Math.cos(a) * q, z - Math.sin(a) * q * s + d * c], keep = b.kind; b.kind = kind;
  for (let k = 0; k < 10; k++) { const a = k * PI / 5, n = a + PI / 5, p = at(a, k % 2 ? r * .42 : r, 0), q = at(n, k % 2 ? r : r * .42, 0), shade = '#' + new THREE.Color(color).multiplyScalar(k % 2 ? .82 : 1).getHexString(); b.tri(at(0, 0, r * .3), q, p, shade).tri(at(0, 0, -r * .3), p, q, shade); } b.kind = keep; return b;
}
function present(b, x, y, z, w, h, d, c, r, turn = 0) { return b.at(x, y, z, turn, () => { b.round(0, 0, 0, w, h, d, .02, c, { m: M.matte }).box(0, -.004, 0, w * .16, h + .012, d + .012, r, { m: M.matte }).box(0, -.004, 0, w + .012, h + .012, d * .16, r, { m: M.matte }); for (const s of [-1, 1]) b.ball(s * w * .15, h + .035, 0, w * .15, .035, w * .07, r, { rz: s * .5, m: M.matte }); b.ball(0, h + .025, 0, w * .055, .028, w * .055, r, { m: M.matte }); }); }

function tree(bulbs) {
  const b = new Builder(M.plain), r = random(12), { x, z } = TREE, up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), quat = new THREE.Quaternion(), spin = new THREE.Quaternion(), cone = new THREE.ConeGeometry(1, 1, 5, 1).toNonIndexed().translate(0, .5, 0), H = 6.6, greens = ['#1f5a33', '#256b3b', '#1b4f2d', '#2f7a45'];
  b.cyl(x, 0, z, .15, H - .5, '#5a3a24', { top: .3, seg: 8 }).cyl(x, -.05, z, .62, .55, '#a3241c', { top: 1.14, m: M.paint }).ring(x, .48, z, .7, .04, '#e2b13c', { rx: PI / 2, m: M.paint });
  // Boughs in rings, each with side shoots, longest at the foot.
  const wide = k => 2.15 * (1 - k) ** .92 + .1; for (let i = 0; i < 19; i++) { const k = i / 18, y = .95 + k * (H - 1.5), R = wide(k), n = Math.round(17 - k * 10); for (let j = 0; j < n; j++) { const a = (j + (i % 2) * .5) / n * 6.283 + r() * .2, drop = -.3 - (1 - k) * .1 + r() * .12, L = R * (.9 + r() * .2), limb = (oy, da, len, start) => { dir.set(Math.sin(a + da), drop + (oy ? .12 : 0), Math.cos(a + da)).normalize(); quat.setFromUnitVectors(up, dir); b.add(cone, greens[Math.floor(r() * 4)], x + Math.sin(a) * start, y + start * drop + oy, z + Math.cos(a) * start, .19 + R * .055, len, .085 + R * .02, { quat: quat.multiply(spin.setFromAxisAngle(up, 0)), shade: .45, low: 1, high: 0 }); }; limb(0, 0, L, 0); limb(.02, .5, L * .5, L * .38); limb(.02, -.5, L * .5, L * .38); } }
  b.add(cone, greens[1], x, H - .7, z, .2, .9, .2);
  // Baubles, a gold ribbon that winds down, bulbs and the star.
  const on = (k, a, out = 1) => { const R = wide(k) * .9 * out; return [x + Math.sin(a) * R, .95 + k * (H - 1.5) - R * .3, z + Math.cos(a) * R]; }; for (let i = 0; i < 62; i++) { const k = (i / 62) ** 1.15 * .95, [px, py, pz] = on(k, i * 2.4, 1.02), s = .105 - k * .035; b.ball(px, py - .08, pz, s, s, s, ['#c8231c', '#e2b13c', '#1f4585', '#d8dde2', '#a8327a'][i % 5], { m: M.paint, shade: 0 }); }
  let was = null; for (let i = 0; i <= 170; i++) { const k = i / 170, p = on(k * .94, k * 37, 1.04); if (was) b.rod(was, p, .016, '#e8bd4a', { m: M.paint }); was = p; } for (let i = 0; i < 230; i++) { const k = (i / 230) ** 1.2 * .97; bulbs.add(...on(k, i * 2.399 + .7, 1.07), COLS[i % 6], .17); }
  star(b, x, H + .42, z, .42, '#ffcf3a', PI); bulbs.add(x, H + .42, z, '#ffd873', 1.7);
  // Presents round the foot.
  [[-1.5, -.9, .5, .4, .5, '#c8231c', '#f3e3b0'], [-.85, -1.45, .4, .55, .4, '#1f6b45', '#e2b13c'], [.2, -1.6, .62, .3, .46, '#24508f', '#f3f1ea'], [1.05, -1.25, .38, .38, .38, '#e2b13c', '#b3201a'], [1.6, -.55, .5, .62, .42, '#7a2f7c', '#f3e3b0'], [-1.75, .1, .4, .3, .55, '#e9e4d6', '#b3201a'], [-.3, -1.95, .3, .22, .3, '#b3201a', '#f3f1ea'], [1.7, .5, .44, .34, .44, '#2a8f86', '#f3e3b0']].forEach(([dx, dz, w, h, d, c, q], i) => present(b, x + dx, 0, z + dz, w, h, d, c, q, i * .7)); return b.mesh({ material: gloss });
}
// The year in lights on a low stage, with a mast and a star behind it, balloons at both ends and a few presents in front.
function number(bulbs) {
  const b = new Builder(M.plain), { x, z } = TREE, gold = '#e8b53a', turn = (lx, y, lz) => [x - lx, y, z - lz], bow = (cx, cy, rx, ry, a, e, n) => Array.from({ length: n + 1 }, (_, i) => { const q = a + (e - a) * i / n; return [cx + Math.cos(q) * rx, cy + Math.sin(q) * ry]; });
  const LINES = { 0: [bow(0, 1.2, .5, 1.05, 0, PI * 2, 22)], 1: [[[-.3, 1.85], [.05, 2.25], [.05, .15]]], 2: [[...bow(0, 1.72, .5, .53, PI * .95, -PI * .22, 12), [-.5, .15], [.52, .15]]], 3: [[...bow(-.02, 1.72, .46, .53, PI * .9, -PI * .5, 10), ...bow(-.02, .7, .5, .55, PI * .5, -PI * .9, 12)]], 4: [[[.2, .15], [.2, 2.25], [-.5, .8], [.5, .8]]], 5: [[[.45, 2.25], [-.38, 2.25], [-.42, 1.3], ...bow(-.02, .82, .52, .67, PI * .62, -PI * .85, 13)]], 6: [[[.3, 2.25], ...bow(0, .75, .5, .62, PI * .8, PI * 2.8, 20)]], 7: [[[-.5, 2.25], [.5, 2.25], [-.12, .15]]], 8: [bow(0, 1.74, .42, .5, 0, PI * 2, 18), bow(0, .7, .5, .56, 0, PI * 2, 18)], 9: [[...bow(0, 1.65, .5, .6, 0, PI * 2, 20), [.45, 1.2], [.2, .15]]] };
  b.round(x, 0, z, 7.3, .34, 1.7, .05, '#16245c', { m: M.matte }).box(x, .3, z - .86, 7.3, .05, .03, gold, { m: M.paint }).box(x, .04, z - .86, 7.3, .05, .03, gold, { m: M.paint });
  [...String(YEAR + 1)].forEach((d, k) => { const cx = (k - 1.5) * 1.62; for (const l of LINES[d]) for (let i = 0; i < l.length; i++) { const P = turn(cx + l[i][0], .5 + l[i][1], 0); if (!i) continue; const Q = turn(cx + l[i - 1][0], .5 + l[i - 1][1], 0); const n = Math.max(1, Math.round(Math.hypot(P[0] - Q[0], P[1] - Q[1]) / .17)); for (let t = 0; t < n; t++) bulbs.add(P[0] + (Q[0] - P[0]) * t / n, P[1] + (Q[1] - P[1]) * t / n, z - .19, '#ffe2a0', .24); }
    for (const l of LINES[d]) { // one smooth tube, with a round joint only where the line turns sharply and at its ends
      let run = []; const to = () => { if (run.length > 1) sweep(b, run, () => .165, () => gold, M.paint, { sides: 16, steps: run.length > 2 ? 2 : 1, side: [0, 0, 1] }); }; l.forEach((q, i) => { const P = turn(cx + q[0], .5 + q[1], 0), o = l[i - 1], n = l[i + 1], bend = o && n ? Math.abs(Math.atan2((q[0] - o[0]) * (n[1] - q[1]) - (q[1] - o[1]) * (n[0] - q[0]), (q[0] - o[0]) * (n[0] - q[0]) + (q[1] - o[1]) * (n[1] - q[1]))) : 9; run.push(P); if (bend > .6) { b.ball(...P, .1645, .1645, .1645, gold, { m: M.paint, shade: 0 }); to(); run = [P]; } }); }
    b.box(...turn(cx, .3, 0), .16, .4, .16, '#2a2a2c'); });
  b.cyl(x, 0, z + .6, .06, 6.5, '#e6e8ea', { seg: 8, m: M.chrome }); star(b, x, 6.7, z + .6, .55, '#ffcf3a', PI); bulbs.add(x, 6.7, z + .55, '#ffd873', 2.1); for (const s of [-1, 1]) { bulbs.wire([x, 6.3, z + .6], [x + s * 3.5, .5, z + .75], .25, .22, .19); bulbs.wire([x, 6.3, z + .6], [x + s * 1.9, .5, z + .75], .12, .24, .17, 2); }
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = i * 2.4, q = i ? .3 : 0, X_ = x + s * 3.75 + Math.sin(a) * q, Z_ = z + .1 + Math.cos(a) * q, y = 2.15 + (i * 37 % 10) * .085; b.ball(X_, y, Z_, .19, .235, .19, ['#e8b53a', '#1f4fae', '#dfe4ea', '#c23a7a'][i % 4], { m: M.paint, shade: .1 }).rod([X_, y - .23, Z_], [x + s * 3.75, .34, z + .1], .004, '#e6e2d6'); }
  [[-2.9, -1.35, .5, .4, .5], [-2.2, -1.5, .36, .5, .36], [2.3, -1.45, .6, .3, .46], [3, -1.3, .38, .42, .38]].forEach(([dx, dz, w, h, d], i) => present(b, x + dx, 0, z + dz, w, h, d, GIFTS[i], i === 1 ? '#1f3f8f' : '#f3e3b0', i * .6)); return b.mesh({ material: gloss });
}
// Lights and stars all over the village, on the lamp posts and on the hut.
function streets(bulbs) {
  const b = new Builder(M.plain); let i = 0; for (const lz of [-66, -22, 22, 66]) for (let k = 0; k < 10; k++) { const px = -99 + k * 22, pz = lz + 4.55, c = COLS[i++ % 6]; b.rod([px, 6.1, pz], [px, 5.62, pz], .008, '#2a2a2c'); star(b, px, 5.15, pz, .5, c, PI / 2 + (i % 2 ? .4 : -.4)); for (const s of [-.12, .12]) b.tri([px + s - .05, 4.86, pz], [px + s + .05, 4.86, pz], [px + s * 1.7, 4.2, pz], c).tri([px + s + .05, 4.86, pz], [px + s - .05, 4.86, pz], [px + s * 1.7, 4.2, pz], c); bulbs.add(px, 5.15, pz, c, 1.1); }
  for (const px of [-22, 22]) for (const pz of [-54, -34, -8, 8, 34, 46, 58, 82]) bulbs.wire([px - 7, 6.26, pz], [px + 7, 6.26, pz], 1.1, .62, .26);
  const { x, z } = WADIYA; for (const [p, q] of [[[-6.6, -5.15], [6.6, -5.15]], [[-6.6, 5.15], [6.6, 5.15]], [[-6.6, -5.15], [-6.6, 5.15]], [[6.6, -5.15], [6.6, 5.15]]]) { const n = Math.abs(p[0] - q[0]) > 1 ? 4 : 3; for (let k = 0; k < n; k++) { const at = t => [x + p[0] + (q[0] - p[0]) * t, 2.74, z + p[1] + (q[1] - p[1]) * t]; bulbs.wire(at(k / n), at((k + 1) / n), .18, .3, .17, k); } }
  for (const [dx, c] of [[-4.6, '#ff3b2f'], [0, '#ffc31f'], [4.6, '#35d06a']]) { b.rod([x + dx, 3, z - 4.95], [x + dx, 2.62, z - 4.95], .006, '#2a2a2c'); star(b, x + dx, 2.36, z - 4.95, .29, c, PI); bulbs.add(x + dx, 2.36, z - 4.95, c, .7); } return b.mesh({ material: gloss, cast: false });
}
// The arch with the greeting, the table with the cake, and the corner for the crackers.
function square(bulbs) {
  const b = new Builder(M.plain), { x, z } = TREE; for (const s of [-1, 1]) { b.cyl(x + s * 3.3, 0, z - 5.6, .05, TOP, '#f3efe6', { seg: 8 }); for (let k = 0; k < (NY ? 14 : 11); k++) b.cyl(x + s * 3.3, .1 + k * .31, z - 5.6, .053, .15, MAIN, { seg: 8 }); star(b, x + s * 3.3, TOP + .22, z - 5.6, .24, '#ffcf3a', PI); bulbs.add(x + s * 3.3, TOP + .22, z - 5.6, '#ffd873', .7); }
  for (const s of [-1, 1]) bulbs.wire([x + s * 3.3, TOP, z - 5.6], [x, 6.6, z], .5, .34, .2); bulbs.wire([x - 3.3, TOP, z - 5.6], [x + 3.3, TOP, z - 5.6], .12, .3, .19); bulbs.wire([x - 3.3, TOP, z - 5.6], [CAKE.x - 1.6, 2.2, CAKE.z + 1.4], .2, .34, .18).wire([x + 3.3, TOP, z - 5.6], [SLED.x + 1.7, 2.4, SLED.z - 1.8], .3, .34, .18); b.cyl(CAKE.x - 1.6, 0, CAKE.z + 1.4, .03, 2.2, '#5a3a24', { seg: 6 }).cyl(SLED.x + 1.7, 0, SLED.z - 1.8, .03, 2.4, '#5a3a24', { seg: 6 });
  b.at(CAKE.x, 0, CAKE.z, 0, () => {
    b.round(0, .74, 0, 1.7, .04, .8, .01, '#7a4a28', { m: M.wood }); for (const [dx, dz] of [[-.75, -.32], [.75, -.32], [-.75, .32], [.75, .32]]) b.box(dx, 0, dz, .05, .74, .05, '#7a4a28', { m: M.wood }); b.box(0, .775, 0, 1.74, .012, .84, '#f7f3ea', { m: M.cloth }); for (const s of [-1, 1]) b.box(0, .56, s * .425, 1.74, .22, .008, CLOTH, { m: M.cloth }).box(0, .55, s * .43, 1.74, .03, .008, '#e2b13c', { m: M.cloth });
    b.cyl(0, .787, 0, .27, .02, '#e2b13c', { m: M.paint }).cyl(0, .805, 0, .22, .13, '#6a3a1e').cyl(0, .925, 0, .225, .035, '#fbf7ee').cyl(0, .96, 0, .14, .1, '#6a3a1e').cyl(0, 1.05, 0, .145, .03, '#fbf7ee'); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; b.ball(Math.sin(a) * .19, .965, Math.cos(a) * .19, .018, .018, .018, NY ? '#e2b13c' : '#c8231c', { m: M.paint }).ball(Math.sin(a) * .222, .915, Math.cos(a) * .222, .02, .03 + (k % 3) * .012, .012, '#fbf7ee'); } b.rod([0, 1.07, 0], [0, 1.17, 0], .008, '#f3f1ea').ball(0, 1.185, 0, .009, .018, .009, '#ffcf6a', { m: M.light }); bulbs.add(CAKE.x, 1.19, CAKE.z, '#ffb347', .2);
    b.cyl(-.55, .787, .05, .2, .015, '#e9ece6', { m: M.paint }); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) b.box(-.55 + (i + j) * .058, .8, .05 + (i - j) * .058, .076, .045, .076, '#fbf6e6', { ry: PI / 4 }); b.cyl(.55, .787, .02, .2, .015, '#e9ece6', { m: M.paint }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .035 + i * .013; b.ring(.55 + Math.sin(a) * q, .81 + (i % 3) * .018, .02 + Math.cos(a) * q, .042, .012, '#c98a2c', { rx: 1.2 + i * .3, ry: a }); } for (const [dx, c] of [[-.28, MAIN], [.3, '#d9671f'], [.8, MAIN]]) b.cyl(dx, .787, -.26, .032, .1, c, { top: 1.12, m: M.paint });
  });
  b.at(FIRE.x, 0, FIRE.z, 0, () => { b.round(0, -.03, 0, 1.5, .1, .7, .03, '#8a5a34', { m: M.wood }).round(-1.25, 0, .1, .55, .42, .4, .02, '#a87848', { m: M.wood }); for (let i = 0; i < 4; i++) b.cyl(-1.42 + i * .11, .3, .1, .028, .32, ['#c8231c', '#1f4585', '#e2b13c', '#2e7d5b'][i], { m: M.paint }).cyl(-1.42 + i * .11, .62, .1, .034, .08, '#f3efe6', { top: .02 }); }); return b.mesh({ material: gloss });
}
const ribbon = () => { // the greeting on cloth, written anew when the language changes
  const c = document.createElement('canvas'); c.width = 1024; c.height = 176; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 1.01, 24, 1), new THREE.MeshLambertMaterial({ map, side: THREE.DoubleSide, emissive: '#fff', emissiveMap: map, emissiveIntensity: .1 })), P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) - Math.cos(P.getX(i) / 5.9 * PI) * .14); m.geometry.computeVertexNormals(); m.rotation.y = PI; m.position.set(TREE.x, TOP - .55, TREE.z - 5.64); m.castShadow = true;
  onLang(() => { const g = c.getContext('2d'); g.fillStyle = NY ? '#16245c' : '#a81c17'; g.fillRect(0, 0, 1024, 176); g.strokeStyle = '#f0c352'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 156); g.fillStyle = '#ffe3a1'; g.textAlign = 'center'; g.textBaseline = 'middle'; const t = X.wish[SEASON]; let s = 112; do g.font = `800 ${s}px "Gemunu Libre", "Noto Sans Sinhala", sans-serif`; while (g.measureText(t).width > 860 && (s -= 4) > 40); g.fillText(t, 512, 96); g.fillStyle = '#f0c352'; for (const k of [52, 972]) { g.beginPath(); for (let i = 0; i < 10; i++) g.lineTo(k + Math.sin(i * PI / 5) * (i % 2 ? 11 : 27), 88 - Math.cos(i * PI / 5) * (i % 2 ? 11 : 27)); g.fill(); } map.needsUpdate = true; }); return m;
};
// Santa came by three-wheeler: antlers, a red nose, a sack of presents and lights along the hood.
function sled(bulbs) {
  const v = tuk(CLOTH, NY ? '#e8b53a' : '#f3efe6'), g = v.group, b = new Builder(M.plain), h = -2.5, sn = Math.sin(h), cs = Math.cos(h), at = (x, y, z) => [SLED.x + x * cs + z * sn, y, SLED.z - x * sn + z * cs]; g.position.set(SLED.x, 0, SLED.z); g.rotation.y = h;
  if (NY) { // a box of rockets and two of crackers on the roof, balloons at the back
    b.round(0, 1.66, -.5, .7, .24, .5, .02, '#a87848', { m: M.wood }); for (let i = 0; i < 8; i++) { const px = -.24 + (i % 4) * .16, pz = -.6 + (i >> 2) * .2, c = ['#c8231c', '#1f4585', '#e2b13c', '#2e7d5b'][(i * 3) % 4]; b.cyl(px, 1.84, pz, .03, .34, c, { m: M.paint, seg: 8 }).cyl(px, 2.18, pz, .037, .09, '#f3efe6', { top: .02, seg: 8 }); }
    for (let i = 0; i < 5; i++) { const px = -.3 + i * .15, y = 2.15 + (i * 7 % 5) * .1; b.ball(px, y, -1.12, .15, .19, .15, GIFTS[i % 4], { m: M.paint, shade: .1 }).rod([px, y - .19, -1.12], [0, 1.6, -1.1], .003, '#e6e2d6'); } g.add(b.mesh({ material: gloss }));
    for (const s of [-1, 1]) bulbs.wire(at(s * .62, 1.6, -1.3), at(s * .56, 1.62, .4), .05, .17, .15, s + 1); bulbs.wire(at(-.56, 1.62, .42), at(.56, 1.62, .42), .04, .17, .15); return g;
  }
  for (const s of [-1, 1]) { b.rod([s * .26, 1.66, .36], [s * .42, 2.12, .3], .022, '#6a4324', { m: M.wood }).rod([s * .33, 1.86, .33], [s * .56, 1.98, .36], .017, '#6a4324', { m: M.wood }).rod([s * .39, 2.02, .31], [s * .3, 2.22, .34], .015, '#6a4324', { m: M.wood }).rod([s * .42, 2.12, .3], [s * .55, 2.3, .28], .015, '#6a4324', { m: M.wood }); }
  b.ball(0, .86, 1.24, .1, .1, .1, '#e0261c', { m: M.paint }).ball(0, 1.72, -.85, .44, .3, .36, '#7a4a28', { m: M.cloth }).ball(0, 2.02, -.85, .16, .1, .15, '#7a4a28', { m: M.cloth }).ring(0, 1.95, -.85, .13, .02, '#e2b13c', { rx: PI / 2 }); present(b, .36, 1.66, -.5, .24, .2, .24, '#1f6b45', '#e2b13c', .3); present(b, -.34, 1.66, -.52, .28, .16, .2, '#e2b13c', '#b3201a', -.4); const m = b.mesh({ material: gloss }); g.add(m);
  for (const s of [-1, 1]) bulbs.wire(at(s * .62, 1.6, -1.3), at(s * .56, 1.62, .4), .05, .17, .15, s + 1); bulbs.wire(at(-.56, 1.62, .42), at(.56, 1.62, .42), .04, .17, .15).add(...at(0, .86, 1.3), '#ff4a36', .5); return g;
}

export class Season {
  // o: scene, town, me, walker, story, popup, deal, hour, open (free in the village), playing, goTo, wear (put on a look), puffs, bubble
  constructor(o) {
    Object.assign(this, o); this.on = !!SEASON; this.t = 0; this.talking = null; this.queue = []; this.shows = 0; this.near = 99; if (!this.on) return; const s = save.season; if (s?.y !== YEAR) save.season = { y: YEAR, found: [], day: 0, cake: 0, prize: false };
    this.bulbs = new Bulbs(); this.g = new THREE.Group(); this.g.add((NY ? number : tree)(this.bulbs), streets(this.bulbs), square(this.bulbs), ribbon(), sled(this.bulbs)); this.g.add(this.bulbs.points()); o.scene.add(this.g);
    this.glow = new THREE.PointLight('#ffb35c', 0, 15, 1.5); this.glow.position.set(TREE.x, 2.6, TREE.z - 2.9); o.scene.add(this.glow);
    const a = this.santa = new Athlete(COAT, o.scene); a.key = 'santa'; a.host = this; a.put(SANTA.x, SANTA.z, PI); if (!NY) a.p.scale.set(1.14, 1.03, 1.12); this.turn = new Date().getFullYear(); a.face_ = liveFace(a.p, gloss); a.p.visible = false; a.floor = 0;
    this.boxes = LOST.map(([x, z], i) => { const b = new Builder(M.plain); present(b, 0, 0, 0, .52, .42, .52, GIFTS[i % 4], NY && i % 4 === 1 ? '#1f3f8f' : '#f0c352'); const m = b.mesh({ material: gloss }); m.position.set(x, 0, z); m.visible = false; o.scene.add(m); const halo = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 5, 16, 1, true), Season.beam ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; void main(){ gl_FragColor=vec4(vec3(1.,.76,.32)*pow(1.-h,2.2)*.42,1.); }' })); halo.position.y = 2.5; m.add(halo); return { x, z, i, m, y: null }; });
    this.sky = new Sparks(o.scene); this.sky.size = 1.15; this.low = new Sparks(o.scene); this.low.size = .2; if (NY) for (const k of [-3.2, -1.6, 0, 1.6, 3.2]) this.solid(TREE.x + k, TREE.z, .85); else this.solid(TREE.x, TREE.z, 1.5); this.solid(CAKE.x - .5, CAKE.z, .42); this.solid(CAKE.x + .5, CAKE.z, .42); this.solid(SANTA.x, SANTA.z, .3); for (const k of [-.7, .45]) this.solid(SLED.x + Math.sin(-2.5) * k, SLED.z + Math.cos(-2.5) * k, .72); for (const s of [-1, 1]) this.solid(TREE.x + s * 3.3, TREE.z - 5.6, .1); this.solid(FIRE.x, FIRE.z, .5);
    o.town.spots.push({ kind: 'santa', x: SANTA.x, z: SANTA.z - .2, r: 2, label: () => X.talk, use: () => this.meet(a) }, { kind: 'cake', x: CAKE.x, z: CAKE.z - .5, r: 1.6, label: () => save.season.cake === save.day ? X.cakeDone : X.cake, use: () => this.eat() }, { kind: 'cracker', x: FIRE.x, z: FIRE.z, r: 1.9, label: () => X.light, use: () => this.shop() });
  }
  solid(x, z, r) { for (const dx of [-r, r]) for (const dz of [-r, r]) { const n = this.town.near(x + dx, z + dz).posts; if (!n.some(p => p.x === x && p.z === z)) n.push({ x, z, r }); } }
  get found() { return save.season?.found ?? []; }
  get left() { return this.on ? this.boxes.filter(b => !this.found.includes(b.i)) : []; }
  // Dots for the small map: presents show up when they are not far.
  marks(b) { return this.on ? this.left.filter(p => Math.hypot(p.x - b.x, p.z - b.z) < 62).map(p => ({ x: p.x, z: p.z, kind: 'present' })) : []; }
  music() { return this.on && this.near < 34; }
  later(s, run) { this.queue.push({ at: this.t + s, run }); }

  // ---- every frame
  tick(dt, hour, playing) {
    if (!this.on) return; this.t += dt; const b = this.me.body, d = this.near = Math.hypot(TREE.x - b.x, TREE.z - b.z), a = this.santa, free = this.open(), film = this.story.busy && !playing; this.glow.intensity = shared.night.value * 17 * (.94 + .06 * Math.sin(this.t * 5));
    a.p.visible = d < 85; if (a.p.visible) { const D = Math.hypot(a.x - b.x, a.z - b.z); a.face = D < 9 ? Math.atan2(b.x - a.x, b.z - a.z) : PI; if (this.talking) a.rest = a.until > this.t ? 'talk' : 'idle'; else a.rest = (this.t % 9 < 2.6 || D < 14 && D > 3.4 && this.t % 5 < 2.2) ? 'wave' : 'idle'; if (d < 45) this.story.live_.call({ t: this.t }, a, dt); a.update(dt); shelter(a.p, this.story.wet > .3 && !this.talking && a.rest !== 'wave', 0); }
    if (this.queue.length && this.t > this.queue[0].at) this.queue.shift().run();
    for (const p of this.boxes) { const near = !this.found.includes(p.i) && free, D = Math.hypot(p.x - b.x, p.z - b.z); p.m.visible = near && !film && D < 90; if (!p.m.visible) continue; p.y ??= this.town.height(p.x, p.z); p.m.position.y = p.y + .12 + Math.sin(this.t * 2 + p.i) * .06; p.m.rotation.y = this.t * .7 + p.i; if (playing && D < (this.me.vehicle ? 2.9 : 1.5)) this.pick(p); }
    this.sky.update(dt); this.low.update(dt); if (!playing || !free) return;
    // The big show over the sea, at eight in the evening and at midnight. And once more when the real year turns while somebody is playing.
    if (NY && !this.story.busy && new Date().getFullYear() > this.turn) { this.turn = new Date().getFullYear(); this.show(true); }
    const h = this.was ?? hour; this.was = hour; if (!film && !this.story.busy && (h < 20 && hour >= 20 && hour < 20.2 || h > 23 && hour < .3)) this.show(hour < 1);
  }
  show(midnight) { this.popup(midnight ? X.wish[SEASON] : X.show); this.shows = 26; if (midnight && NY) { sfx.cheer(.8); for (let s = 1; s < 26; s += .9) this.later(s, () => this.burst()); } for (let s = .4; s < 26; s += .45 + Math.random() * .75) this.later(s, () => this.burst()); for (const s of [24.8, 25, 25.3, 25.5, 25.8]) this.later(s, () => this.burst()); this.queue.sort((a, b) => a.at - b.at); }
  burst(x = this.me.body.x + (Math.random() - .5) * 90, y = 11 + Math.random() * 18, z = Math.max(196, this.me.body.z + 62) + Math.random() * 18, k = 1) { const d = Math.hypot(x - this.me.body.x, z - this.me.body.z); this.sky.burst(x, y, z, 150, (9 + Math.random() * 5) * k); setTimeout(() => sfx.pop(Math.max(.05, .55 - d / 260)), Math.min(500, d * 2.9)); }
  pick(p) { save.season.found.push(p.i); p.m.visible = false; save.bank += FOUND; store(); sfx.pay(); this.puffs.burst(p.x, p.y + .5, p.z, 8, '#ffd873', .4, 1); this.low.burst(p.x, p.y + .7, p.z, 70, 3.2); const n = this.found.length; this.popup(n < LOST.length ? `+${rupees(FOUND)}\n${X.found(n, LOST.length)}` : X.all); }

  // ---- Santa, with the same talk box as the friends
  title() { return NAMES.santa; }
  speak(l) { const [t] = l, a = this.santa; $('askName').textContent = NAMES.santa; tell(t); say(t, voiceOf('santa'), 1); a.until = this.t + Math.max(1.6, lasts(t)); return Math.max(1.6, lasts(t) + .3); }
  greet() { const B = BONDS.santa; this.talking = 'santa'; ready(Object.values(B).map(l => l[0]), 'm'); this.speak(this.met ? B.again : NY ? B.year : B.hello); this.met = true; }
  gone() { this.talking = null; }
  menu() { const S = save.season, n = this.found.length, l = [['gift', S.day === save.day ? X.gaveToday : X.gift, S.day === save.day]]; if (!S.prize) l.push(n >= LOST.length ? ['prize', X.prize] : ['hunt', X.hunt(n, LOST.length)]); if (choices().hat !== 'santa') l.push(['hat', X.hat]); l.push(['bye', X.bye]); return l; }
  answer(a, id) {
    const B = BONDS.santa, S = save.season;
    if (id === 'gift') { S.day = save.day; save.bank += DAILY; store(); this.speak(B.gift); sfx.pay(); this.popup(`+${rupees(DAILY)}`); return 'give'; }
    if (id === 'hunt') { this.speak(this.found.length ? B.more : B.hunt); const b = this.me.body, p = this.left.sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z))[0]; if (p) this.goTo({ x: p.x, z: p.z, name: X.present, quiet: true }); return; }
    if (id === 'prize') { S.prize = true; save.bank += PRIZE; save.respect += 3; store(); this.speak(B.done); sfx.pay(); sfx.cheer(.8); this.popup(`+${rupees(PRIZE)}\n${X.hero}`); this.low.burst(SANTA.x, 2.6, SANTA.z, 160, 4); return 'give'; }
    if (id === 'hat') { this.speak(B.hat); save.look = { ...choices(), hat: 'santa', lid: 'santa' }; store(); this.wear(dressed(save.look)); return 'give'; }
    if (id === 'bye') { if (SEASON === 'xmas') this.speak(B.bye); return 'bye'; }
  }
  eat() { const S = save.season; if (S.cake === save.day) return this.popup(X.cakeDone); S.cake = save.day; sfx.munch(); this.popup(`${X.ate}\n${eat('treat')}`); }

  // ---- crackers
  shop() { const F = FIREWORK; this.deal({ title: X.light, tag: X.wish[SEASON], text: X.fireText, note: '', buttons: [...Object.keys(F).map(k => [`${X.fire[k]} (${rupees(F[k])})`, () => this.fire(k), save.bank < F[k]]), [X.no, null]] }); }
  fire(k) {
    save.bank -= FIREWORK[k]; store(); const { x, z } = FIRE, y = .12; this.away?.(x, z);
    if (k === 'string') for (let i = 0; i < 34; i++) this.later(.9 + i * .085 + Math.random() * .04, () => { const X_ = x + (Math.random() - .5) * 1.1, Z_ = z + (Math.random() - .5) * .5; sfx.pop(.55 + Math.random() * .4); this.low.burst(X_, y + .08, Z_, 16, 3.4, '#ffb04a', .32); if (i % 4 === 0) this.puffs.burst(X_, y + .15, Z_, 1, '#d8d4cc', 1.1, 1.6); if (i % 3 === 0) this.low.burst(X_, y + .2, Z_, 5, 2.2, '#ff2a1c', 1.1); });
    if (k === 'fountain') { for (let i = 0; i < 95; i++) this.later(.6 + i * .055, () => this.low.jet(x, y + .1, z, 11, 5.6 + Math.sin(i / 95 * PI) * 2.4, i % 24 < 12 ? '#ffd36a' : '#fff2c4')); for (let i = 0; i < 9; i++) this.later(.7 + i * .55, () => { sfx.swish(); this.puffs.burst(x, .5, z, 1, '#cfc9bd', 1.2, 2); }); }
    if (k === 'rocket') { for (let i = 0; i < 26; i++) this.later(.8 + i * .034, () => this.low.burst(x + i * .05, y + .4 + i * .92, z + i * 1.3, 6, .9, '#ffb04a', .4)); this.later(.8, () => sfx.swish()); this.later(1.75, () => { this.sky.burst(x + 1.4, 24, z + 34, 300, 12); sfx.pop(1); sfx.cheer(.4); }); }
    this.queue.sort((a, b) => a.at - b.at);
  }
}
