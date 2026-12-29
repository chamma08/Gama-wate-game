// Everybody who only watches the cricket: the tea stall, the benches, the papare band, an old man with an umbrella, children, and a dog.
// After a wicket or a big hit the camera goes to one of them. Places here are in the world; the pitch runs along x and the crowd stands south of it.
import * as THREE from 'three';
import { Builder, M, gloss, bake, paintTwoSided, settled } from './builder.js';
import { statue } from './models.js';
import { Beast } from './animals.js';
import { anybody } from './looks.js';
import { PITCH } from './town.js';
import { Athlete } from './sport.js';
import { sfx } from './audio.js';

const PI = Math.PI, X = PITCH.x, Z = PITCH.z, Y = -.04, small = matchMedia('(pointer: coarse)').matches, R = (a, b) => a + Math.random() * (b - a);
// A place outside the rope: a, the way from the middle (a quarter turn is south), and how far out. Facing the middle.
export const rim = (a, out = 1.4) => { const c = Math.cos(a), s = Math.sin(a), nx = c / PITCH.rx, nz = s / PITCH.rz, l = Math.hypot(nx, nz); return [X + PITCH.rx * c + nx / l * out, Z + PITCH.rz * s + nz / l * out, Math.atan2(-nx, -nz)]; };
export const STALL = { x: X + 14, z: Z + PITCH.rz + 4.4 };
const BAND = rim(1.98, 2.0), BENCH = [2.16, 2.3, 2.44, .82, .68].map(a => rim(a, 3.2));
const LOOKS = [
  { skin: 2, top: '#f4f1e8', bottom: '#7d3b2a', hair: '#d9d5cc', skirt: true, moustache: true, prop: 'aunty', style: 'short' }, // the old man
  { skin: 1, top: '#e2b13c', bottom: '#2f3a4b', hair: '#151210', style: 'crop' }, { skin: 0, top: '#c8372b', bottom: '#5b2a68', hair: '#13100e', female: true, style: 'plait' }, // children
  { skin: 0, top: '#1f4585', bottom: '#23262b', hair: '#151210', cap: '#f2c43c', moustache: true }, { skin: 1, top: '#1f4585', bottom: '#35404f', hair: '#151210', cap: '#f2c43c' }, // drum and trumpet
  { skin: 1, top: '#a84a63', bottom: '#2f7f86', hair: '#151210', skirt: true, female: true, sash: '#2f7f86', style: 'bun' }, { skin: 2, top: '#2f7f86', bottom: '#23262b', hair: '#1d1512', female: true, style: 'pony' },
  { skin: 0, top: '#d9671f', bottom: '#6f7f93', hair: '#151210', beard: 'stubble', style: 'curly' }, { skin: 1, top: '#8fae4a', bottom: '#2b3542', hair: '#13100e', cap: '#b3271f' },
], SIZE = [.97, .68, .63, 1.03, .98, .95, .97, 1, 1.02], ON = small ? [0, 1, 3, 4, 5, 8] : [0, 1, 2, 3, 4, 5, 6, 7, 8];

function drum() { const b = new Builder(M.paint); b.cyl(0, 0, -.17, .27, .34, '#c8372b', { rx: PI / 2, seg: 20, shade: 0 }); for (const z of [-.18, .165]) b.cyl(0, 0, z, .285, .03, '#e2b13c', { rx: PI / 2, seg: 20, shade: 0 }); b.cyl(0, 0, .17, .26, .012, '#f4efe0', { rx: PI / 2, seg: 20, shade: 0 }).cyl(0, 0, -.182, .26, .012, '#f4efe0', { rx: PI / 2, seg: 20, shade: 0 }); for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI; b.rod([Math.cos(a) * .276, Math.sin(a) * .276, -.16], [Math.cos(a + .3) * .276, Math.sin(a + .3) * .276, .16], .006, '#f4efe0'); } const m = b.mesh({ material: gloss }); m.rotation.y = PI / 2; m.position.set(0, .06, .33); return m; }
function trumpet() { const b = new Builder(M.chrome), c = '#e2b13c'; b.rod([0, 0, 0], [0, 0, .4], .011, c).cyl(0, 0, .4, .012, .14, c, { rx: PI / 2, top: 5, seg: 16, shade: 0 }).rod([0, -.07, .08], [0, -.07, .3], .009, c).rod([0, 0, .08], [0, -.07, .08], .009, c).rod([0, 0, .3], [0, -.07, .3], .009, c); for (let k = 0; k < 3; k++) b.cyl(0, -.05, .13 + k * .05, .012, .1, c, { seg: 8 }); const m = b.mesh({ material: gloss }); m.position.set(0, .6, .13); m.rotation.x = -.12; return m; }

export class Crowd {
  constructor(scene, solid) {
    this.scene = scene; this.at = null; this.last = [[], []]; this.stand(solid);
    this.men = ON.map(i => { const a = new Athlete({ ...LOOKS[i] }, scene); a.id = i; a.floor = Y; a.p.scale.setScalar(SIZE[i]); a.pace = R(.88, 1.14); return a; }); const [, , , D, T] = LOOKS.map((_, i) => this.who(i)); D?.p.userData.torso.add(drum()); T?.p.userData.torso.add(trumpet());
    { const a = this.seller = new Athlete({ skin: 1, top: '#c79a2e', bottom: '#4a3a2c', skirt: true, hair: '#151210', moustache: true }, scene); a.floor = Y; this.keeper = [STALL.x + .1, STALL.z + .35, PI]; }
    this.home(); for (const a of this.everybody) a.update(.1);
  }
  who(i) { return this.men.find(a => a.id === i); }
  get everybody() { return [...this.men, this.seller]; }
  // The stall: tea, ginger beer, short eats, king coconuts, a price board, and chairs in front.
  stand(solid) {
    const b = new Builder(M.plain), { x, z } = STALL, y = Y, w = 4.4, d = 2.6, P = { m: M.paint }, o = { shade: 0 };
    // Everything in these browns is timber: boards, poles, shelves.
    const timber = new Set(['#8a6a48', '#7a5638', '#9a6b3f', '#8d6038', '#c79a5e', '#a9783f', '#8a5a30']); for (const k of ['box', 'cyl', 'rod']) { const draw = b[k]; b[k] = (...q) => { const i = q.findIndex(v => typeof v === 'string'); if (timber.has(q[i]) && !q[i + 1]?.m) q[i + 1] = { ...q[i + 1], m: M.wood }; return draw.apply(b, q); }; }
    for (const i of [-1, 1]) for (const j of [-1, 1]) b.cyl(x + i * w / 2, y, z + j * d / 2, .055, j < 0 ? 2.62 : 2.2, '#8a6a48', { seg: 9 }); for (const i of [-1, 1]) b.rod([x + i * w / 2, y + 2.6, z - d / 2], [x + i * w / 2, y + 2.18, z + d / 2], .04, '#7a5638'); for (const j of [-1, 1]) b.rod([x - w / 2, y + (j < 0 ? 2.6 : 2.18), z + j * d / 2], [x + w / 2, y + (j < 0 ? 2.6 : 2.18), z + j * d / 2], .04, '#7a5638');
    // A cloth roof that hangs between its poles, with a waved edge
    const n = small ? 16 : 28, m = 6, roof = (i, j) => { const u = i / n, v = j / m; return [x - w / 2 - .2 + u * (w + .4), y + 2.66 - .46 * v - Math.sin(v * PI) * .09 - Math.abs(Math.sin(u * PI * 2)) * .05, z - d / 2 - .45 + v * (d + .75)]; }, tone = i => Math.floor(i / n * 7) % 2 ? '#f4f1e8' : '#2b6cb0', f = this.flags = new Builder(M.cloth);
    for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) { const a = roof(i, j), c = roof(i + 1, j), e = roof(i + 1, j + 1), g = roof(i, j + 1); f.tri(a, e, c, tone(i)).tri(a, g, e, tone(i)); } for (const j of [0, m]) { const a = roof(i, j), c = roof(i + 1, j), dip = k => .2 + .07 * Math.abs(Math.sin(k / n * 7 * PI)), a2 = [a[0], a[1] - dip(i), a[2]], c2 = [c[0], c[1] - dip(i + 1), c[2]]; f.tri(a, c, c2, tone(i)).tri(a, c2, a2, tone(i)); } }
    // The counter: planks, a cloth with a border, and what is for sale
    b.box(x, y, z - .75, 3.5, .84, .7, '#7a5638'); for (let k = 0; k < 14; k++) b.box(x - 1.625 + k * .25, y + .02, z - 1.115, .235, .78, .03, k % 3 ? '#9a6b3f' : '#8d6038'); b.box(x, y + .84, z - .75, 3.7, .05, .9, '#c79a5e').box(x + .55, y + .891, z - .75, 1.7, .006, .92, '#c8372b', o).box(x + .55, y + .62, z - 1.206, 1.7, .275, .006, '#c8372b', o).box(x + .55, y + .65, z - 1.21, 1.7, .03, .006, '#f2c43c', o);
    const T = y + .89; b.cyl(x - 1.3, T, z - .75, .21, .1, '#26282b').cyl(x - 1.3, T + .1, z - .75, .14, .02, '#ff8a3a', { m: M.lamp }).lathe(x - 1.3, T + .13, z - .75, [[0, 0], [.16, .005], [.19, .06], [.18, .14], [.12, .22], [.06, .24], [.02, .27], [0, .3]], '#b9bcc0', { m: M.chrome }).rod([x - 1.14, T + .23, z - .75], [x - .99, T + .36, z - .8], .018, '#b9bcc0', { m: M.chrome }).cyl(x - .72, T, z - .62, .15, .38, '#b9bcc0', { m: M.chrome }).cyl(x - .72, T + .38, z - .62, .11, .05, '#8a8d92').cyl(x - .72, T + .1, z - .79, .018, .05, '#d8281c');
    b.box(x - .42, T, z - .96, .5, .015, .3, '#8f979a'); for (let i = 0; i < 6; i++) b.cyl(x - .58 + (i % 3) * .15, T + .015, z - 1.03 + (i / 3 | 0) * .13, .032, .08, i % 2 ? '#a5522a' : '#d9e6ea', { seg: 10, top: 1.15 });
    b.box(x + .55, T, z - .8, .86, .36, .46, '#cfe0e4', { m: M.glass }).box(x + .55, T + .36, z - .8, .9, .03, .5, '#8a5a30').box(x + .55, T, z - .8, .9, .02, .5, '#8a5a30'); for (let i = 0; i < 15; i++) { const k = i % 5, q = i / 5 | 0; b.ball(x + .24 + k * .155, T + .06, z - .95 + q * .14, .062, .042, .05, ['#cf8d3e', '#b8702a', '#d9a35c'][(k + q) % 3]); } for (let i = 0; i < 12; i++) b.ball(x + .27 + (i % 4) * .19, T + .42, z - .93 + (i / 4 | 0) * .13, .075, .05, .055, ['#cf8d3e', '#c07a32', '#d9a35c'][i % 3]);
    for (let i = 0; i < 10; i++) { const px = x + 1.18 + (i % 5) * .11, pz = z - .7 - (i / 5 | 0) * .13; b.cyl(px, T, pz, .034, .16, i % 2 ? '#c9471f' : '#e0a52c', { seg: 9, m: M.glass }).cyl(px, T + .16, pz, .034, .08, i % 2 ? '#c9471f' : '#e0a52c', { seg: 9, top: .4, m: M.glass }).cyl(px, T + .24, pz, .016, .02, '#f4f1e8', { seg: 8 }); }
    // Shelves at the back, bananas and king coconuts
    b.box(x, y, z + 1.1, 3.4, .07, .4, '#7a5638'); for (const h of [.65, 1.2]) b.box(x + .2, y + h, z + 1.12, 3.0, .05, .34, '#9a6b3f'); for (const k of [-1.3, 1.7]) b.box(x + k, y, z + 1.12, .06, 1.75, .34, '#7a5638'); for (let i = 0; i < 26; i++) { const row = i / 13 | 0, k = i % 13, c = ['#c8372b', '#f2c43c', '#2e7d5b', '#1f4585', '#f4f1e8'][(i * 7) % 5]; k % 4 === 3 ? b.cyl(x - 1.1 + k * .21, y + .7 + row * .55, z + 1.1, .07, .22, c, { m: M.paint, seg: 10 }) : b.box(x - 1.1 + k * .21, y + .7 + row * .55, z + 1.1, .16, .2 + k % 3 * .05, .1, c, P); }
    b.rod([x - 1.95, y + 2.3, z - 1.05], [x - 1.95, y + 1.95, z - 1.05], .012, '#6a4a32'); for (let i = 0; i < 24; i++) { const a = i * 2.4, h = i / 24; b.ball(x - 1.95 + Math.cos(a) * .12 * (1 - h * .4), y + 1.98 - h * .62, z - 1.05 + Math.sin(a) * .12 * (1 - h * .4), .024, .07, .03, i % 5 ? '#e9c53a' : '#b9c04a'); } for (let i = 0; i < 9; i++) b.ball(x - 2.75 + (i % 3) * .24 + (i > 5 ? .12 : 0), y + .13 + (i > 5 ? .2 : 0), z - 1.0 + ((i / 3 | 0) % 2) * .26, .12, .15, .12, i % 4 ? '#e08a2a' : '#c9741f');
    b.box(x + 2.62, y + .35, z - 1.0, .62, .95, .05, '#17301f', { ry: -.25, rx: -.1 }).box(x + 2.62, y, z - .95, .7, .38, .05, '#8a6a48', { ry: -.25 }); for (let i = 0; i < 5; i++) b.box(x + 2.6, y + .5 + i * .15, z - 1.045 + i * .013, .4 - i % 2 * .1, .035, .012, '#f4f1e8', { ry: -.25, rx: -.1, shade: 0 });
    // Bulbs on a wire along the front, plastic chairs, a crate, a bin
    for (let i = 0; i <= 8; i++) b.ball(x - 2.1 + i * .525, y + 2.24 - Math.sin(i / 8 * PI) * .06, z - 1.62, .045, .055, .045, ['#ffe08a', '#ff8a6a', '#8fe0c0'][i % 3], { m: M.lamp });
    for (const [k, q, h, c] of [[-3.2, -2.3, 2.2, '#c8372b'], [-2.35, -3.1, .4, '#f4f1e8'], [3.6, -2.2, -2.4, '#2f6fb3']]) { b.at(x + k, y, z + q, h, () => { b.box(0, .4, 0, .44, .035, .42, c, P).box(0, .44, -.2, .44, .42, .035, c, { ...P, rx: -.14 }); for (const i of [-1, 1]) for (const j of [-1, 1]) b.rod([i * .19, .4, j * .17], [i * .22, 0, j * .21], .017, c, P); }); solid(x + k, z + q, .3); }
    b.box(x - 1.6, y, z - 1.75, .5, .3, .34, '#c8372b', P).cyl(x + 3.1, y, z + .3, .24, .6, '#2e7d5b', { m: M.paint, top: 1.12 }); for (const q of [-1.3, -.4, .5, 1.4]) solid(x + q, z - .75, .5); solid(x + 1.9, z + .3, .4); solid(x - 1.9, z + .3, .4); solid(x - 2.6, z - .9, .45);
    // Benches round the south side; the families on them are drawn as one piece
    const seats = new THREE.Group(); BENCH.forEach(([bx, bz, h], j) => { b.at(bx, y, bz, h, () => { b.box(0, .4, 0, 3, .06, .38, '#a9783f'); for (const s of [-1, 1]) b.box(s * 1.2, 0, 0, .08, .4, .34, '#7a5638'); }); const c = Math.cos(h), s = Math.sin(h); for (const k of [-1, 0, 1]) solid(bx + c * k, bz - s * k, .3); for (let i = 0; i < 3; i++) if ((i * 7 + j * 5) % 4) { const p = statue(anybody(), 'sit', i * 3 + j), k = (i - 1) * .92; p.position.set(bx + c * k, y + .46, bz - s * k); p.rotation.y = h + R(-.4, .4); p.userData.torso.rotation.set(R(-.05, .14), R(-.35, .35), 0); seats.add(p); } });
    const sat = bake(seats, gloss, .022), base = b.mesh({ material: gloss }), cloth = f.mesh({ material: paintTwoSided }); for (const m of [sat, base, cloth]) { settled(m); m.matrixAutoUpdate = false; this.scene.add(m); } this.fixed = [sat, base, cloth];
  }
  // Where they stand while the others play.
  home() {
    const [bx, bz, bh] = BAND, H = { 0: rim(1.62 + .28, 1.7), 1: rim(1.83, 1.3), 2: rim(1.79, 1.5), 3: [bx, bz, bh], 4: [bx - 1.3, bz - .4, bh], 5: [STALL.x - 2.9, STALL.z - 3.4, PI + .3], 6: [STALL.x - 3.8, STALL.z - 3.0, PI - .1], 7: rim(2.07, 1.6), 8: rim(1.08, 1.5) }; this.at = null; this.glad = 0; if (this.mutt) this.mutt.group.visible = false; if (this.ball) this.ball.visible = false;
    for (const a of this.men) { const [x, z, h] = H[a.id]; a.calm = 0; a.act = null; a.shown = true; a.stop(); a.y = a.floor = Y; a.p.rotation.z = 0; a.put(x, z, h); a.back0 = h; a.face = h; a.rest = a.id === 0 ? 'idle' : ['idle', 'fold', 'hips'][a.id % 3]; if (a.id === 3) a.rest = 'hold'; if (a.id === 4) a.rest = 'idle'; a.top = 5; a.hop = 0; } const s = this.seller, [x, z, h] = this.keeper; s.act = null; s.put(x, z, h); s.face = h; s.rest = 'idle';
  }
  // Something happened: each in their own way, and not all at once.
  roar(v = 1) { if (this.at) return; for (const a of this.men) if (Math.random() < .5 + v * .5) { a.soon = R(0, .5); a.calm = 1.8 + Math.random() * 1.6; } }
  joyOf(a) { return a.id === 0 ? 'parasol' : a.id === 3 ? 'drum' : a.id === 4 ? 'trumpet' : a.id < 3 ? 'hop' : ['clap', 'joy', 'hop', 'wave2', 'dance'][Math.random() * 5 | 0]; }
  watch(dt, ball) {
    const m = this.at; if (m) { m.t += dt; m.step?.(dt, m.t); } for (const a of this.men) { if (!a.shown) continue; if (!m) { if (a.soon != null && (a.soon -= dt) <= 0) { a.soon = null; const j = this.joyOf(a); a.play(j, { loop: true, rate: a.pace }); a.act.t = R(0, .3); a.hop = j === 'hop' ? 1 : 0; } if (a.calm > 0 && (a.calm -= dt) <= 0) { a.act = null; a.hop = 0; } const f = Math.atan2((ball?.x ?? X) - a.x, (ball?.z ?? Z) - a.z); a.face = a.back0 + Math.max(-1, Math.min(1, Math.atan2(Math.sin(f - a.back0), Math.cos(f - a.back0)))); } if (a.hop && a.y <= a.floor + .01 && Math.random() < dt * 3.4) a.jump(R(1.5, 2.3)); a.update(dt); }
    this.seller.update(dt); if (m && this.mutt?.group.visible) this.mutt.tick(dt, m.dog ?? { look: Math.sin(this.mutt.t) * .5 });
  }
  // ---- Scenes
  put(i, x, z, h, act = '', { rest = 'idle', hop = 0, hold = false } = {}) { const a = i === 's' ? this.seller : this.who(i); if (!a) return null; a.stop(); a.act = null; a.hop = hop; a.calm = 0; a.soon = null; a.shown = true; a.floor = Y; a.put(x, z, h); a.face = h; a.back0 = h; a.rest = rest; if (act) { a.play(act, hold ? { hold: true } : { loop: true, rate: a.pace ?? 1 }); if (!hold) a.act.t = R(0, .4); } return a; }
  dog(x, z, h, pose, glad) { if (!this.mutt) { this.mutt = new Beast('dog', 'brown'); this.scene.add(this.mutt.group); } const d = this.mutt; d.group.visible = true; d.pose = pose; d.glad = glad ? 3 : 0; d.group.position.set(x, Y, z); d.group.rotation.y = h; return d; }
  // Runs in and joins the others after a while.
  late(a, x, z, h, act, wait, hop = 0) { if (!a) return () => {}; let s = 0; return (dt, t) => { if (!s && t > wait) { s = 1; a.go(x, z, 4.6); a.face = null; a.act = null; } else if (s === 1 && Math.hypot(a.x - x, a.z - z) < .35) { s = 2; a.stop(); a.face = h; a.play(act, { loop: true, rate: a.pace }); a.hop = hop; } }; }
  // which: a name, or nothing for one of them and none of the last ones. Returns { time, cam(t, portrait) -> { p, l, f, focal } }, all in the world.
  stage(glad, which = '') {
    const list = Object.keys(glad ? GLAD : SORRY), old = this.last[glad ? 1 : 0], names = list.filter(n => !old.includes(n)), n = which || names[Math.random() * names.length | 0]; old.push(n); while (old.length > Math.min(3, list.length - 1)) old.shift(); if (this.mutt) this.mutt.group.visible = false; if (this.ball) this.ball.visible = false; for (const a of this.men) { a.hop = 0; a.soon = null; a.shown = false; } const m = ((glad ? GLAD : SORRY)[n]).call(this); m.t = 0; m.name = n; m.time ??= 2.0; this.at = m; if (glad) m.sound !== 0 && (n === 'band' ? sfx.papare?.(1) : sfx.cheer(.6)); return m;
  }
  over() { if (this.at) this.home(); }
}
const S = STALL, eye = (p, l, f = 42, focal = 6, fp = f + 20) => ({ p: [p[0], Y + p[1], p[2]], l: [l[0], Y + l[1], l[2]], f, fp, focal });
// Somewhere clear beside the rope, for scenes on the grass.
const G = { x: X - 15, z: BAND[1] - 1.2 };
const GLAD = {
  // At the stall: one jumps, one claps, a glass goes up, somebody runs in, the dog barks.
  stall() { this.put('s', S.x + .1, S.z + .3, PI - .2, 'clap'); this.put(7, S.x - 1.35, S.z - 2.35, PI + .75, 'hop', { hop: 1 }); this.put(6, S.x + .95, S.z - 2.0, PI - .9, 'clap'); this.put(5, S.x + 1.9, S.z - 2.35, PI - 1.2, 'wave2'); const k = this.put(1, S.x - 4.6, S.z - 3.2, PI / 2), in_ = this.late(k, S.x - .25, S.z - 2.95, PI + .3, 'hop', .15, 1); this.dog(S.x - 2.35, S.z - 2.9, PI + .9, 'stand', true); return { time: 2.3, step: in_, cam: t => eye([S.x - 2.9 + t * .5, 1.55, S.z - 7.4 + t * .12], [S.x - .1, 1.22, S.z - 1.2], 41, 6) }; },
  // The papare band plays and people dance round it.
  band() { const { x, z } = G; this.put(3, x, z, PI + .15, 'drum'); this.put(4, x - 1.15, z + .35, PI + .5, 'trumpet'); this.put(7, x + 1.15, z - .35, PI - .75, 'dance'); this.put(8, x - 2.1, z - .7, PI + 1.1, 'dance'); this.put(5, x + 1.95, z + .7, PI - .5, 'clap'); this.put(1, x + .35, z - 1.35, PI - .2, 'hop', { hop: 1 }); this.put(2, x - .85, z - 1.45, PI + .8, 'dance'); return { time: 2.7, cam: t => { const q = -.55 + t * .22; return eye([x + Math.sin(q) * 5.6, 1.35, z - Math.cos(q) * 5.6], [x - .1, 1.05, z - .1], 42, 5.4); } }; },
  // The old man dances with his umbrella, and the children run rings round him.
  granddad() { const { x, z } = G, o = this.put(0, x, z, PI, 'parasol'), kids = [this.put(1, x + 1.3, z, 0), this.put(2, x - 1.3, z, 0)].filter(Boolean); this.put(6, x + 2.1, z + 1.15, PI - .5, 'clap'); this.put(8, x - 2.0, z + 1.2, PI + .4, 'hop', { hop: 1 }); return { time: 2.6, step: (dt, t) => { o.face = PI + Math.sin(t * 2.4) * .7; kids.forEach((k, i) => { const q = t * 2.5 + i * PI; k.go(x + Math.sin(q + .5) * 1.4, z + Math.cos(q + .5) * 1.4, 3.7); k.face = null; }); }, cam: t => eye([x + 1.7 - t * .35, .85 + t * .06, z - 5.2], [x, 1.2, z], 44, 5.1) }; },
  // All along the rope, one after the other: the wave.
  rope() { const L = [[0, 1.86], [1, 1.895], [8, 1.925], [5, 1.957], [7, 1.988], [2, 2.018], [6, 2.045], [4, 2.075]].filter(([i]) => this.who(i)), list = L.map(([i], k) => { const [x, z, h] = rim(1.9 + k * .0285, .75); return this.put(i, x, z, h, '', { rest: ['fold', 'hips', 'idle'][k % 3] }); }), mid = rim(1.9 + list.length * .0142, .75); list.forEach(a => { a.up = 0; }); return { time: 2.7, step: (dt, t) => list.forEach((a, k) => { const at = .1 + k * .13; if (!a.up && t > at) { a.up = 1; a.play(a.id === 0 ? 'parasol' : a.id === 4 ? 'trumpet' : 'wave2', { loop: true, rate: a.pace }); a.jump(2.4); } if (a.up === 1 && t > at + 1.0) { a.up = 2; const j = this.joyOf(a); a.play(j, { loop: true, rate: a.pace }); a.hop = j === 'hop' ? 1 : 0; } }), cam: t => eye([mid[0] + 4.1 - t * .75, 1.45, mid[1] - 4.4], [mid[0] + .7 - t * .5, 1.0, mid[1] + .1], 44, 5.6, 62) }; },
  // The ball came down among them. A boy holds it up, and somebody lifts him by the shoulders.
  catch() { const { x, z } = G, k = this.put(1, x, z - .5, PI - .1, 'hop', { hop: 1 }); this.put(8, x + .85, z + .1, PI - 1.0, 'clap'); this.put(5, x - .95, z + .15, PI + 1.0, 'clap'); this.put(7, x + 1.8, z - .35, PI - 1.35, 'wave2'); this.put(0, x - 2.0, z + .2, PI + .9, 'parasol'); this.put(6, x - .5, z + 1.1, PI + .2, 'hop', { hop: 1 }); if (!this.ball) { const b = new Builder(M.plain); b.ball(0, 0, 0, .06, .06, .06, '#c3261c', { shade: 0 }); this.ball = b.mesh({ material: gloss }); k.p.userData.arms[0].k.add(this.ball); this.ball.position.set(.03, -.36, .03); } this.ball.visible = true; return { time: 2.5, cam: t => eye([x + .9 - t * .3, 1.0, z - 4.6 + t * .35], [x - .02, 1.12, z], 42, 4.4) }; },
};
const SORRY = {
  // A silent stall: hands on heads, a slump in a chair, the dog lies down.
  stall() { this.put('s', S.x + .1, S.z + .3, PI - .1, 'head', { hold: true }); this.put(7, S.x - 1.25, S.z - 2.5, PI + .5, 'facepalm'); this.put(6, S.x + 1.0, S.z - 2.1, PI - .7, 'mouth'); this.put(5, S.x + 1.85, S.z - 2.45, PI - 1.1, '', { rest: 'hips' }); this.put(1, S.x - .3, S.z - 3.0, PI + .25, 'sad'); this.dog(S.x - 2.3, S.z - 3.0, PI + .7, 'lie', false); return { time: 2.1, cam: t => eye([S.x + 2.3 - t * .4, 1.5, S.z - 7.1 + t * .3], [S.x - .15, 1.12, S.z - 1.4], 41, 5.8) }; },
  // The band stops in the middle of a tune.
  band() { const { x, z } = G; this.put(3, x, z, PI + .15, '', { rest: 'hold' }); this.put(4, x - 1.15, z + .3, PI + .55, 'shrug'); this.put(7, x + 1.2, z - .2, PI - .8, 'head', { hold: true }); this.put(8, x - 2.1, z - .5, PI + .9, 'facepalm'); this.put(5, x + 2.0, z + .7, PI - .6, 'mouth'); this.put(1, x + .3, z - 1.3, PI - .1, 'sad'); this.put(2, x - .7, z - 1.35, PI + .4, 'sad'); return { time: 2.1, cam: t => eye([x - 1.6 + t * .3, 1.4, z - 5.7 + t * .45], [x - .05, .98, z], 42, 5.4) }; },
  // The old man tells the whole ground what he thinks of that shot.
  granddad() { const { x, z } = G, o = this.put(0, x, z - .1, PI, 'scold'); this.put(6, x + 1.1, z + .75, PI - .2, 'mouth'); this.put(8, x - 1.2, z + .7, PI + .3, 'shrug'); this.put(1, x + .95, z - .45, PI - 1.1, 'sad'); this.put(5, x - 2.1, z + .3, PI + .5, '', { rest: 'fold' }); return { time: 2.2, step: (dt, t) => { o.face = PI + Math.sin(t * 1.7) * .3; }, cam: t => eye([x + 1.5 - t * .15, 1.25, z - 4.5 + t * .2], [x - .05, 1.2, z], 42, 4.5) }; },
};
