// What stands round the beach volleyball court: seats with people, flags, string lights, the umpire's stand, the scoreboard, and the ball itself.
import * as THREE from 'three';
import { Builder, M, gloss, paintTwoSided, bake, shared, settled } from './builder.js';
import { statue } from './models.js';
import { anybody } from './looks.js';
import { COURT as C } from './town.js';
import { Athlete, clamp } from './sport.js';

const PI = Math.PI, small = matchMedia('(pointer: coarse)').matches, CLOTH = ['#d8281c', '#ffc31f', '#fff6e0', '#17798a', '#2f7d55'];

// ---- the ball: six faces of three strips, as on a real one
export const BALLS = [{ id: 'club', cost: 0, c: ['#f4ecd6', '#2f6fb3', '#f0b429'] }, { id: 'wave', cost: 500, c: ['#ffffff', '#1c9aa8', '#0f4c75'] }, { id: 'sunset', cost: 1200, c: ['#ffd9a0', '#f0702a', '#c42a5b'] }, { id: 'lotus', cost: 2500, c: ['#fff1f6', '#e2368a', '#6b2a8c'] }];
const skins = {};
export function ballSkin(id = 'club') {
  const B = BALLS.find(b => b.id === id) ?? BALLS[0]; if (skins[B.id]) return skins[B.id]; const w = 256, h = 128, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h), rgb = B.c.map(x => new THREE.Color(x).getRGB({}, THREE.SRGBColorSpace));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / w * 2 * PI, v = j / h * PI, p = [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)], a = p.map(Math.abs), k = a[0] > a[1] ? a[0] > a[2] ? 0 : 2 : a[1] > a[2] ? 1 : 2, s = p[(k + 1) % 3] / a[k], r = p[(k + 2) % 3] / a[k], q = (s + 1) * 1.5, n = Math.min(2, Math.floor(q)), edge = Math.min(Math.abs(q - 1), Math.abs(q - 2), (1 - Math.abs(r)) * 1.5, (1 - Math.abs(s)) * 1.5), col = rgb[n === 1 ? 0 : (k + (p[k] > 0 ? 1 : 0)) % 2 ? 1 : 2], d = edge < .05 ? .42 : edge < .1 ? .82 : 1 - .05 * Math.random(), o = (j * w + i) * 4;
    I.data[o] = col.r * 255 * d; I.data[o + 1] = col.g * 255 * d; I.data[o + 2] = col.b * 255 * d; I.data[o + 3] = 255;
  }
  g.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return skins[B.id] = new THREE.MeshStandardMaterial({ map: t, roughness: .55 });
}
export const ballShape = r => new THREE.SphereGeometry(r, 26, 18);

export class Courtside {
  constructor(scene, solid = () => {}) {
    this.scene = scene; const b = new Builder(M.plain), flags = new Builder(M.cloth), lights = new Builder(M.plain), y = C.y, X = C.x, Z = C.z, back = Z - 7.85;
    // Flags and bulbs on a line along the village side, and round the far end
    const line = (x0, z0, x1, z1, n) => { const L = Math.hypot(x1 - x0, z1 - z0), at = t => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], m = Math.round(L / .58); for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); b.cyl(x, y, z, .05, 3.5, '#8a6a48', { seg: 8 }).ball(x, y + 3.54, z, .065, .065, .065, '#ffc31f'); solid(x, z, .12); } const ux = (x1 - x0) / L, uz = (z1 - z0) / L; let p = null; for (let k = 0; k <= m; k++) { const t = k / m, f = t * n % 1, h = y + 3.42 - Math.sin(PI * f) * .5, [x, z] = at(t); if (p) b.rod(p, [x, h, z], .006, '#3a3c3f'); p = [x, h, z]; if (k % 2) flags.tri([x - ux * .2, h, z - uz * .2], [x + ux * .2, h, z + uz * .2], [x, h - .44, z], CLOTH[(k >> 1) % 5]); else if (f > .02 && f < .98) lights.ball(x, h - .07, z, .05, .065, .05, '#ffe7ac', { m: M.lamp }); } };
    line(X - 9.5, back, X + 10.6, back, 3); line(X + 10.6, back, X + 11.4, Z + 5.4, 2);
    // Tall flags of the beach at the corners
    for (const [x, z, c, d] of [[X - 9.2, Z - 5.9, '#d8281c', '#ffc31f'], [X + 9.6, Z - 5.9, '#17798a', '#fff6e0'], [X + 9.8, Z + 5.8, '#ffc31f', '#d8281c']]) { b.cyl(x, y, z, .025, 3.4, '#e9e2cf', { seg: 7 }).cyl(x, y, z, .2, .07, '#3b4347', { seg: 10 }); const S = [[0, .62], [.52, .8], [.62, 1.7], [.6, 2.6], [.4, 3.2], [0, 3.46]]; for (let i = 0; i < S.length - 1; i++) { const [a, p] = S[i], [e, q] = S[i + 1], k = i % 2 ? d : c; flags.tri([x, y + p, z], [x + a, y + p, z], [x + e, y + q, z], k).tri([x, y + p, z], [x + e, y + q, z], [x, y + q, z], k); } solid(x, z, .15); }
    // Two low stands with people, on both sides of the umpire
    const seats = new THREE.Group(); for (const s of [-1, 1]) { const x = X + s * 5; for (const [r, z] of [[0, Z - 6.55], [1, Z - 7.25]]) { b.box(x, y + .36 + r * .36, z, 5.4, .06, .42, '#a9783f'); for (const q of [-2.4, -.8, .8, 2.4]) b.box(x + q, y, z, .09, .36 + r * .36, .36, '#7a5638'); for (let k = -2.5; k <= 2.5; k += .5) solid(x + k, z, .28); for (let i = 0; i < 6; i++) if ((i * 5 + r * 3 + (s > 0 ? 2 : 0)) % 7 > (small ? 3 : 1)) { const p = statue(anybody(), 'sit', i * 3 + x + r); p.position.set(x - 2.2 + i * .88 + (Math.random() - .5) * .2, y + .42 + r * .36, z); p.rotation.y = (Math.random() - .5) * .6 - s * .25; p.userData.torso.rotation.y = (Math.random() - .5) * .4; seats.add(p); } } }
    // The umpire's stand by the net
    { const x = X, z = Z - 6.05; for (const p of [-.42, .42]) for (const q of [-.36, .36]) b.rod([x + p, y, z + q], [x + p * .8, y + 1.3, z + q * .8], .035, '#f1eee4'); b.box(x, y + 1.3, z, .9, .06, .8, '#2f6fb3').rod([x - .36, y + 1.36, z + .33], [x - .36, y + 2.2, z + .33], .022, '#f1eee4').rod([x + .36, y + 1.36, z + .33], [x + .36, y + 2.2, z + .33], .022, '#f1eee4').rod([x - .36, y + 2.2, z + .33], [x + .36, y + 2.2, z + .33], .024, '#f1eee4'); for (let i = 0; i < 4; i++) b.box(x, y + .22 + i * .27, z - .42 + i * .02, .7, .035, .07, '#f1eee4'); solid(x, z, .55); }
    // Water, towels, a parasol and spare balls behind our end
    { const x = X - 10.2, z = Z - 5.2; b.round(x, y, z, .74, .42, .46, .05, '#2b6cb0').round(x, y + .42, z, .78, .09, .5, .04, '#f4f6f4').box(x + .2, y + .2, z + .235, .22, .07, .01, '#f4f6f4'); for (let i = 0; i < 3; i++) b.cyl(x - .7, y, z - .2 + i * .16, .035, .2, '#8fd0e6', { seg: 9 }).cyl(x - .7, y + .2, z - .2 + i * .16, .016, .04, '#1f4585', { seg: 7 }); b.round(x + .95, y, z, .5, .09, .34, .03, '#d8281c').round(x + .95, y + .09, z, .46, .08, .32, .03, '#fff6e0').cyl(x - .1, y, z - .95, .035, 2.4, '#f1eee4', { seg: 8 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI, e = a + PI / 4; b.tri([x - .1, y + 2.55, z - .95], [x - .1 + Math.cos(a) * 1.45, y + 2.05, z - .95 + Math.sin(a) * 1.45], [x - .1 + Math.cos(e) * 1.45, y + 2.05, z - .95 + Math.sin(e) * 1.45], i % 2 ? '#fff6e0' : '#17798a').tri([x - .1, y + 2.54, z - .95], [x - .1 + Math.cos(e) * 1.45, y + 2.04, z - .95 + Math.sin(e) * 1.45], [x - .1 + Math.cos(a) * 1.45, y + 2.04, z - .95 + Math.sin(a) * 1.45], i % 2 ? '#d9d2be' : '#125f6d'); } solid(x, z, .5); solid(x - .1, z - .95, .15); }
    { const g = new THREE.Group(); for (const [x, z, k] of [[-9.1, -4.9, 0], [-9.35, -4.72, 1], [-9.0, -4.62, 2]]) { const m = new THREE.Mesh(ballShape(.125), ballSkin(BALLS[k].id)); m.position.set(X + x, y + .125, Z + z); m.rotation.set(x, z, k); m.castShadow = true; g.add(m); } this.spare = g; scene.add(g); }
    // The board behind the far end
    { const x = X + 12.2, z = Z - 2.2; for (const q of [-1.7, 1.7]) b.box(x + .1, y, z + q, .1, 2.9, .1, '#5a4030'); b.box(x + .06, y + 1.05, z, .08, 1.75, 3.7, '#6a4a32'); solid(x, z - 1.7, .2); solid(x, z + 1.7, .2); solid(x, z, .5); const c = this.sheet = document.createElement('canvas'); c.width = 512; c.height = 232; const t = this.print = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.52, 1.6), new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); m.position.set(x + .01, y + 1.925, z); m.rotation.y = -PI / 2; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); this.post([0, 0], [0, 0]); }
    const crowd = bake(seats, gloss, .022), base = b.mesh({ material: gloss }), wave = flags.mesh({ cast: false, material: paintTwoSided }), bulbs = lights.mesh({ cast: false }); this.set = [crowd, base, wave, bulbs]; for (const m of this.set) { settled(m); m.matrixAutoUpdate = false; scene.add(m); }
    // Those who stand jump and cheer. The umpire has the best place.
    this.fans = (small ? [[-1.8, -6.6], [1.6, -6.7], [8.6, -6.7]] : [[-1.8, -6.6], [-1.2, -7.2], [1.6, -6.7], [1.9, -7.3], [8.6, -6.7]]).map(([x, z], i) => { const a = new Athlete(anybody(), scene); a.floor = y; a.put(X + x, Z + z, 0); a.rest = i % 2 ? 'fold' : 'idle'; a.update(.1); return a; });
    this.ref = new Athlete({ skin: 1, top: '#fbf8f0', bottom: '#2b2b2f', hair: '#77736e', brim: '#f1eee4', moustache: true }, scene); this.ref.floor = y + 1.36; this.ref.put(X, Z - 6.05, 0); this.ref.rest = 'idle'; this.ref.update(.1);
  }
  post(pts, sets) { const k = pts + '|' + sets; if (this.posted === k) return; this.posted = k; const g = this.sheet.getContext('2d'); g.fillStyle = '#122a3a'; g.fillRect(0, 0, 512, 232); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; g.strokeRect(7, 7, 498, 218); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 150px Arial, sans-serif'; g.fillStyle = '#ffc531'; g.fillText(pts[0], 130, 108); g.fillStyle = '#f6f1de'; g.fillText(pts[1], 382, 108); g.fillRect(247, 96, 18, 8); for (const s of [0, 1]) for (let i = 0; i < 2; i++) { g.beginPath(); g.arc((s ? 382 : 130) - 18 + i * 36, 200, 10, 0, 7); g.fillStyle = i < sets[s] ? s ? '#f6f1de' : '#ffc531' : 'rgba(255,255,255,.16)'; g.fill(); } this.print.needsUpdate = true; }
  roar(v = 1) { for (const f of this.fans) if (Math.random() < .5 + v * .4) { f.play('joy', { loop: true }); f.calm = 1.5 + Math.random() * 1.4; } }
  // side: who has the point, 0 at the west end.
  signal(side, out) { const r = this.ref; r.play(out ? 'six' : 'wide', { hold: true }); r.calm = 1.3; }
  show(on) { for (const a of [...this.fans, this.ref]) a.shown = on; }
  watch(dt, p) { for (const f of [...this.fans, this.ref]) { if (f.calm > 0 && (f.calm -= dt) <= 0) f.act = null; f.face = clamp(Math.atan2((p?.x ?? C.x) - f.x, (p?.z ?? C.z) - f.z), -.9, .9); f.update(dt); } }
}
