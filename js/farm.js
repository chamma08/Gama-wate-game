// Grandpa's old field by the paddies, and the jetty on the beach. Beds are planted, watered and harvested, and grow with the hours of the game.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { save, store } from './save.js';
import { FARM, SAID, rupees } from './text.js';
import { sfx } from './audio.js';
import { made, scarecrow, tank } from './props.js';

export const FIELD = { x: 41.2, z: 9.8 }, JETTY = { x: 34, w: 1.25, z0: 126.2, z1: 146.4, y: .52 };
// hours to grow with water, price of the seeds, how many come out of a bed and what one is worth
export const CROPS = { okra: { h: 8, seed: 40, n: 4, v: 35 }, chilli: { h: 14, seed: 70, n: 5, v: 54 }, tomato: { h: 20, seed: 110, n: 6, v: 72 }, brinjal: { h: 26, seed: 160, n: 5, v: 132 }, pumpkin: { h: 40, seed: 260, n: 3, v: 400 } };
export const BEDS = Array.from({ length: 8 }, (_, i) => ({ x: 33 + (i % 4) * 5.4, z: i < 4 ? 7.7 : 11.9 })), WET = 12;
const Y = .17, wood = { m: M.wood }, leaf = { shade: .2 };

// Everything that never changes: soil, fence, shed, stall and jetty.
export function grounds(b, post, solid) {
  b.box(FIELD.x, .1, FIELD.z, 24, .07, 9, '#8a6a42', { shade: 0, m: M.sand }).box(59.8, .1, FIELD.z, 10.4, .07, 9, '#b59263', { shade: 0, m: M.sand });
  for (const { x, z } of BEDS) { b.box(x, Y - .02, z, 4.5, .16, 2.3, '#5b3f28', { shade: .1, m: M.sand }); for (const s of [-1, 1]) b.rod([x - 2.28, Y + .07, z + s * 1.18], [x + 2.28, Y + .07, z + s * 1.18], .055, '#8a6238', wood).rod([x + s * 2.28, Y + .07, z - 1.18], [x + s * 2.28, Y + .07, z + 1.18], .055, '#8a6238', wood); for (const q of [-.55, .55]) b.box(x, Y + .13, z + q, 4.3, .05, .5, '#4c331f', { shade: .1, m: M.sand }); }
  // A low fence, open towards the road
  const rail = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i <= n; i++) b.cyl(x0 + (x1 - x0) * i / n, Y - .1, z0 + (z1 - z0) * i / n, .045, 1, '#7a5a3a', wood); for (const y of [.5, .9]) b.rod([x0, Y + y - .1, z0], [x1, Y + y - .1, z1], .028, '#9a7248', wood); solid((x0 + x1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0) + .1, Math.abs(z1 - z0) + .1, .9); };
  rail(29.6, 5.6, 65, 5.6); rail(29.6, 5.6, 29.6, 14.2); rail(65, 5.6, 65, 14.2); rail(29.6, 14.2, 38, 14.2); rail(43, 14.2, 55.6, 14.2);
  // Tool shed, water tank and scarecrow
  b.box(63, Y, 8, 2.6, 2.1, 2.6, '#9b7a44', { m: M.thatch }).at(63, 2.27, 8, 0, () => b.gable(0, 0, 0, 3.2, .8, 3.2, '#7a5c43')).box(62.4, Y, 9.32, .8, 1.7, .05, '#5a3a24', wood); solid(63, 8, 2.8, 2.8, 2.4); made(b, b => tank(b, 60.4, Y, 7.2), b => b.cyl(60.4, Y, 7.2, .62, 1.35, '#2f6aa0', { seg: 16 }).cyl(60.4, Y + 1.35, 7.2, .5, .1, '#25527c', { seg: 16 })); post(60.4, 7.2, .7);
  made(b, b => scarecrow(b, 53.6, Y, 9.8, 1.24, '#8f4a3c'), b => b.rod([53.6, Y, 9.8], [53.6, 1.95, 9.8], .04, '#7a5a3a', wood).rod([52.8, 1.4, 9.8], [54.4, 1.4, 9.8], .035, '#7a5a3a', wood).round(53.6, .85, 9.8, .42, .62, .2, .06, '#b3271f').ball(53.6, 1.78, 9.8, .15, .17, .15, '#d9b46a').cyl(53.6, 1.88, 9.8, .3, .03, '#c9a55c', { seg: 12 }).cyl(53.6, 1.9, 9.8, .16, .16, '#c9a55c', { seg: 12, top: .8 })); post(53.6, 9.8, .3);
  // The plant stall: a table under a cloth roof
  for (const [i, j] of [[-1.7, -.9], [1.7, -.9], [-1.7, 1.1], [1.7, 1.1]]) b.rod([58.2 + i, Y, 11.4 + j], [58.2 + i, j < 0 ? 2.5 : 2.2, 11.4 + j], .04, '#7a5a3a', wood); for (let k = 0; k < 8; k++) b.box(56.6 + k * .457, 2.36, 11.5, .457, .03, 2.5, k % 2 ? '#f3ead6' : '#3f8a4f', { rx: .15, shade: 0 });
  b.box(58.2, .75, 11.9, 3.2, .06, .9, '#9a6238', wood); for (const [i, j] of [[-1.5, -.35], [1.5, -.35], [-1.5, .35], [1.5, .35]]) b.rod([58.2 + i, Y, 11.9 + j], [58.2 + i, .75, 11.9 + j], .035, '#7a5a3a', wood); solid(58.2, 11.9, 3.2, .9, .9);
  for (let k = 0; k < 11; k++) { const x = 56.9 + k % 6 * .52, z = k < 6 ? 11.68 : 12.12; b.cyl(x, .81, z, .075, .13, '#a9583c', { top: 1.25, seg: 9 }); for (let q = 0; q < 5; q++) b.ball(x + Math.sin(q * 1.3) * .055, 1.0 + q % 3 * .035, z + Math.cos(q * 1.3) * .055, .05, .035, .05, q % 2 ? '#5f9c3a' : '#7fb547', { shade: 0 }); if (k % 2) b.ball(x, 1.13, z, .045, .04, .045, ['#e2508a', '#f2c230', '#f3f1ea'][k % 3], { shade: 0 }); }
  // The jetty: planks on posts, out over the water
  const J = JETTY, n = Math.round((J.z1 - J.z0) / .34); for (let k = 0; k < n; k++) { const z = J.z0 + (k + .5) * .34, y = deck(z); b.box(J.x + Math.sin(k * 5) * .03, y - .06, z, 2.7, .055, .3, ['#9a7248', '#8a6440', '#a57d52'][k * 7 % 3], wood); } for (let z = J.z0 + 2; z <= J.z1; z += 2.9) for (const s of [-1, 1]) b.cyl(J.x + s * 1.25, -2.2, z, .09, 2.2 + deck(z) + (z > J.z1 - 1 ? .75 : .12), '#6a4a32', wood); for (const s of [-1, 1]) b.rod([J.x + s * 1.1, deck(J.z0) - .12, J.z0], [J.x + s * 1.1, J.y - .12, J.z0 + 3], .06, '#6a4a32', wood).rod([J.x + s * 1.1, J.y - .12, J.z0 + 3], [J.x + s * 1.1, J.y - .12, J.z1], .06, '#6a4a32', wood);
  b.cyl(J.x + .95, J.y - .03, J.z1 - 1.2, .17, .3, '#3f7fa8', { top: 1.15, seg: 12 }).round(J.x - .95, J.y - .03, J.z1 - 1.6, .4, .28, .55, .03, '#d8dfe0').round(J.x - .95, J.y + .25, J.z1 - 1.6, .42, .05, .57, .02, '#c8372b');
}
export const deck = z => JETTY.y - Math.max(0, 1 - (z - JETTY.z0) / 3) * .48;

// Plants, at four ages. The last one carries fruit.
const shapes = new Map();
function plants(kind, age) {
  const key = kind + age; if (shapes.has(key)) return shapes.get(key); const b = new Builder(), r = (i => () => (i = (i * 16807) % 2147483647) / 2147483647)(kind.length * 977 + age), size = [.12, .34, .62, .72][age], vine = kind === 'pumpkin', G = { okra: '#5f9c3a', chilli: '#4f8f35', tomato: '#6aa044', brinjal: '#5b8a4a', pumpkin: '#5a9440' }[kind];
  for (const q of [-.55, .55]) for (let i = 0; i < (vine ? 5 : 8); i++) {
    const x = -1.9 + i * (vine ? .95 : .54) + (r() - .5) * .08, z = q + (r() - .5) * .06, h = size * (kind === 'okra' ? 1.35 : vine ? .32 : 1) * (.88 + r() * .24); if (!vine) b.rod([x, 0, z], [x, h, z], .012 + age * .004, '#6d7a3a', leaf); const n = [3, 7, 12, 13][age];
    for (let k = 0; k < n; k++) { const a = k * 2.4 + r(), up = age ? (k + 1) / n : .9, out = (vine ? .42 : .2) * size / .62 * (1.15 - up * .55) * (.8 + r() * .4), s = (vine ? .13 : .085) * (age ? .55 + size : .5); b.ball(x + Math.sin(a) * out, .03 + h * (vine ? .5 + r() * .6 : .25 + up * .8), z + Math.cos(a) * out * (vine ? .8 : 1), s * 1.25, s * .34, s, k % 3 ? G : '#86b651', { ry: a, rx: (r() - .5) * .7, shade: 0 }); }
    if (age === 2 && !vine) b.ball(x + .06, h * .9, z + .05, .03, .03, .03, kind === 'brinjal' ? '#a77ad0' : '#f3e9a0', { shade: 0 }); if (age === 2 && vine) b.ball(x, h + .06, z, .07, .035, .07, '#f2b230', { shade: 0 });
    if (age === 3) for (let k = 0; k < (vine ? 1 : 4); k++) { const a = k * 1.7 + i, y = h * (.42 + k * .14), X = x + Math.sin(a) * .15, Z = z + Math.cos(a) * .15;
      if (kind === 'okra') b.ball(X * 1 + 0, y + .1, Z, .017, .085, .017, '#9cc45a', { rz: .25 }); if (kind === 'chilli') b.ball(X, y, Z, .013, .06, .013, k % 2 ? '#d2261c' : '#3f8f3a', { rz: .15 }); if (kind === 'tomato') b.ball(X, y, Z, .052, .046, .052, k % 3 ? '#d8331f' : '#e8862e', { shade: .1 }); if (kind === 'brinjal') b.ball(X, y - .03, Z, .036, .1, .036, '#4a1f63', { m: M.paint }).ball(X, y + .06, Z, .03, .02, .03, '#5f8a3a'); if (vine) { for (let q2 = 0; q2 < 7; q2++) b.ball(x + Math.sin(q2 * .9) * .1 + .16, .17, z + Math.cos(q2 * .9) * .1, .13, .15, .13, q2 % 2 ? '#d97a20' : '#e08a2c', { shade: .15 }); b.rod([x + .16, .3, z], [x + .18, .4, z + .02], .018, '#6d7a3a', leaf); } }
  }
  const g = b.geometry(); shapes.set(key, g); return g;
}

export class Farm {
  // o: scene, spots, pay, popup, deal, toil (a short piece of work, then something happens), wet (is it raining)
  constructor(o) {
    Object.assign(this, o); this.last = null; this.beds = BEDS.map((p, i) => {
      const g = new THREE.Group(); g.position.set(p.x, Y + .15, p.z); this.scene.add(g); const m = new THREE.Mesh(new THREE.BufferGeometry(), gloss); m.castShadow = m.receiveShadow = true; m.visible = false; const damp = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 1.75).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#160c05', transparent: true, opacity: .42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); damp.position.y = .035; damp.visible = false;
      const sign = new THREE.Group(), drop = new THREE.Mesh(new THREE.SphereGeometry(.13, 12, 9), new THREE.MeshBasicMaterial({ color: '#4fb4ea', toneMapped: false })), tip = new THREE.Mesh(new THREE.ConeGeometry(.112, .22, 12), drop.material); tip.position.y = .15; sign.add(drop, tip); sign.position.y = 1.35; const done = new THREE.Mesh(new THREE.OctahedronGeometry(.17), new THREE.MeshBasicMaterial({ color: '#ffc22e', toneMapped: false })); done.position.y = 1.35; g.add(m, damp, sign, done); sign.visible = done.visible = false;
      this.spots.push({ kind: 'bed', i, x: p.x, z: p.z, r: 2.3, label: () => this.label(i), use: () => this.use(i) }); return { m, damp, sign, done, key: '' };
    });
  }
  state(i) { const s = save.beds[i]; return !s ? 'empty' : s.g >= CROPS[s.k].h ? 'ripe' : s.w <= 0 ? 'dry' : 'grow'; }
  label(i) { const s = save.beds[i], w = this.state(i); return w === 'empty' ? FARM.plant : w === 'ripe' ? FARM.pick(FARM.crops[s.k]) : w === 'dry' ? FARM.water(FARM.crops[s.k]) : FARM.wait(FARM.crops[s.k], Math.floor(s.g / CROPS[s.k].h * 100)); }
  use(i) {
    const s = save.beds[i], w = this.state(i); if (w === 'grow') return this.popup(FARM.wait(FARM.crops[s.k], Math.floor(s.g / CROPS[s.k].h * 100)));
    if (w === 'empty') return this.deal({ title: FARM.what, tag: FARM.field, text: FARM.how, note: '', buttons: [...Object.keys(CROPS).map(k => [FARM.seed(FARM.crops[k], rupees(CROPS[k].seed), CROPS[k].h), () => this.sow(i, k), save.bank < CROPS[k].seed]), [FARM.leave, null]] });
    if (w === 'dry') return this.toil('pour', () => { s.w = WET; store(); this.show(i); sfx.splash?.(.4); });
    this.toil('pick', () => { const c = CROPS[s.k]; save.beds[i] = null; stash(s.k, c.n, c.n * c.v); store(); this.show(i); sfx.pay(); this.popup(`${FARM.crops[s.k]} ×${c.n}\n${SAID.bag}`); });
  }
  sow(i, k) { if (!this.pay(CROPS[k].seed)) return; this.toil('dig', () => { save.beds[i] = { k, g: 0, w: 0 }; store(); this.show(i); this.popup(FARM.sown); }); }
  // clock: hours since the first day. Beds without water stand still.
  tick(clock, near, t) {
    if (this.last == null) this.last = save.grown || clock; const dh = clock - this.last; if (dh < 0) this.last = clock; else if (dh > .05) { this.last = save.grown = clock; for (const s of save.beds) if (s) { const c = CROPS[s.k].h, d = Math.min(dh, s.w); if (this.wet()) s.w = WET; s.g = Math.min(c, s.g + d); s.w = Math.max(0, s.w - dh); } }
    this.beds.forEach((b, i) => { b.m.parent.visible = near < 130; if (near < 130) { this.show(i); if (b.sign.visible || b.done.visible) { b.sign.position.y = b.done.position.y = 1.3 + Math.sin(t * 2.4 + i) * .07; b.done.rotation.y = t * 1.6; } } });
  }
  show(i) { const b = this.beds[i], s = save.beds[i], w = this.state(i), age = !s ? -1 : w === 'ripe' ? 3 : Math.min(2, Math.floor(s.g / CROPS[s.k].h * 3)), key = `${s?.k}${age}${w}`; if (key === b.key) return; b.key = key; b.m.visible = !!s; if (s) b.m.geometry = plants(s.k, age); b.damp.visible = w === 'grow'; b.sign.visible = w === 'dry'; b.done.visible = w === 'ripe'; }
}
// The bag the player carries home: how many of a thing, and what they are worth together.
export function stash(k, n, v) { const b = save.bag[k] ??= [0, 0]; b[0] += n; b[1] += v; }
// Everything that is worth money goes. What was bought as a present stays.
export const empty = () => { for (const k in save.bag) if (save.bag[k][1] > 0 || k === 'shoe') delete save.bag[k]; };
export const worth = () => Object.values(save.bag).reduce((a, [, v]) => a + v, 0);
