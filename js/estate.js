// The player's own plot by the sea, the house that grows on it, and the boards that mark businesses.
import * as THREE from 'three';
import { Builder, M, paintTwoSided } from './builder.js';

export const PLOT = { x: 88, z: 122.6, w: 19, d: 13.4 };
export const onPlot = (x, m = 0) => Math.abs(x - PLOT.x) < PLOT.w / 2 + m;
// Where to stand for the front door, before and after there is one, and where a vehicle waits at home.
export const DOOR = { x: 85.6, z: 117.2 }, CARPORT = { x: 94.2, z: 121.6, h: Math.PI };
export const WORKS = [ // cost and daily pay at the first level
  { id: 'tea', x: -54.2, z: 59.2, h: 0, cost: 3000, pay: 350 }, { id: 'fish', x: -81.4, z: 105, h: 0, cost: 4500, pay: 520 }, { id: 'coconut', x: -152, z: 28.4, h: Math.PI, cost: 8000, pay: 950 },
  { id: 'wadiya', x: -36.6, z: 117.4, h: Math.PI, cost: 10000, pay: 1200, after: 7 }, { id: 'boat', x: 22, z: 119.4, h: Math.PI, cost: 12000, pay: 1500 }, { id: 'fleet', x: 7.4, z: 15.4, h: 0, cost: 18000, pay: 2300 }, { id: 'hotel', x: -8.6, z: 104.4, h: 0, cost: 40000, pay: 5200, after: 13 },
];
export const growth = [1, 2.1, 3.5], priceOf = (w, level) => Math.round(w.cost * [1, 1.3, 1.9][level] / 100) * 100;

const wood = { m: M.wood }, flat = { shade: 0 }, BRICK = '#a9583c', WALL = '#f3dfae', TILE = '#b4502f';
function text(lines, back, ink) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = back; g.fillRect(0, 0, 512, 320); g.strokeStyle = ink; g.lineWidth = 10; g.strokeRect(12, 12, 488, 296); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; lines.forEach(([t, size], i) => { g.font = `800 ${size}px "Gemunu Libre", "Noto Sans Sinhala", sans-serif`; g.fillText(t, 256, 160 + (i - (lines.length - 1) / 2) * 110, 450); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: t });
}
const notice = (material, x, y, z, turn, w = 1.5) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * .625), material); m.position.set(x, y, z); m.rotation.y = turn; return m; };

// A wall along x or z with holes left for doors and windows: [middle, width, bottom, top].
function wall(b, x, z, long, turn, h, color, holes, t = .22, o) {
  b.at(x, 0, z, turn, () => { const cut = [...holes].sort((a, c) => a[0] - c[0]); let at = -long / 2; for (const [m, w, lo, hi] of cut) { const l = m - w / 2; if (l > at) b.box((at + l) / 2, .3, 0, l - at, h, t, color, o); if (lo > 0) b.box(m, .3, 0, w, lo, t, color, o); b.box(m, .3 + hi, 0, w, h - hi, t, color, o); at = m + w / 2; } if (at < long / 2) b.box((at + long / 2) / 2, .3, 0, long / 2 - at, h, t, color, o); });
}
const W = 10.4, D = 7, H = 3, FRONT = [[-3.1, 1.7, .9, 2.2], [0, 1.15, 0, 2.15], [3.1, 1.7, .9, 2.2]], SIDE = [[-1.4, 1.4, .9, 2.2], [1.6, 1.4, .9, 2.2]];
// Everything is drawn facing +z and turned round, because the road is on the north side.
function draw(stage, extra) {
  const g = new THREE.Group(), b = new Builder(), at = f => b.at(PLOT.x, 0, PLOT.z, Math.PI, f), hx = 2.4, hz = -1.2, [w2, d2] = [PLOT.w / 2, PLOT.d / 2];
  at(() => {
    if (stage === 0) { for (const [x, z] of [[-w2, d2], [w2, d2], [w2, -d2], [-w2, -d2]]) b.cyl(x, -.1, z, .05, 1.0, '#8a6238', wood); const r = [[-w2, d2], [w2, d2], [w2, -d2], [-w2, -d2]]; for (let i = 0; i < 4; i++) { const [p, q] = [r[i], r[(i + 1) % 4]]; b.rod([p[0], .78, p[1]], [q[0], .78, q[1]], .014, '#d8392c'); } for (const s of [-1, 1]) b.cyl(1.9 + s * .8, -.1, d2 - .5, .06, 2.2, '#6a4a32', wood); return; }
    b.box(0, -.12, 0, PLOT.w, .13, PLOT.d, '#8db851', { shade: 0, m: M.grass });
    // Fence of posts and rails, later a low wall with a gate
    const done = stage === 5, gate = [hx - 1.1, hx + 1.1], drive = [-8.4, -4]; const run = (x0, x1, z) => { if (done) { b.box((x0 + x1) / 2, 0, z, x1 - x0, .8, .2, '#fbf0d6', { m: M.plaster }).box((x0 + x1) / 2, .8, z, x1 - x0 + .06, .08, .3, '#b4502f', { m: M.tile }); } else { for (let x = x0; x <= x1 + .01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 2))) b.cyl(x, -.05, z, .05, 1.05, '#8a6238', wood); for (const y of [.45, .85]) b.rod([x0, y, z], [x1, y, z], .03, '#9a7248', wood); } };
    run(-w2, drive[0], d2); run(drive[1], gate[0], d2); run(gate[1], w2, d2); for (const s of [-1, 1]) b.at(s * w2, 0, 0, Math.PI / 2, () => run(-d2, d2, 0)); run(-w2, w2, -d2);
    if (stage < 5) { // building material
      for (let i = 0; i < 3; i++) for (let k = 0; k < 5 - i; k++) for (let q = 0; q < 2; q++) b.box(-7.6 + k * .44 + i * .2, .02 + i * .22, -3.4 + q * .34, .4, .2, .3, i % 2 ? '#b5613f' : BRICK); b.cyl(-6.2, .0, 1.2, 1.25, .8, '#e2c58a', { top: .08, seg: 12, m: M.sand }).cyl(-7.7, 0, 3, .3, .85, '#2f6aa0', { seg: 12 });
      b.box(-3.9, .35, 3.6, .1, .1, 1.5, '#d9a422').cyl(-3.9, .75, 3.4, .42, .75, '#d9671f', { rx: .5, top: .6, seg: 12 }); for (const s of [-1, 1]) b.ring(-3.9 + s * .4, .25, 3.9, .22, .05, '#1c1c1f');
      for (let i = 0; i < 6; i++) b.rod([-8.6, .1 + i * .07, -1.6 + (i % 3) * .12], [-4.6, .1 + i * .07, -1.5 + (i % 3) * .12], .045, '#9a7248', wood);
    }
    if (stage < 2) return;
    b.box(hx, 0, hz, W + .3, .3, D + .3, '#b9b2a4', { m: M.slab }).box(hx, 0, hz + D / 2 + 1.1, W + .3, .26, 2.3, done ? '#b7643f' : '#b9b2a4', { m: done ? M.tile : M.slab }).box(hx, 0, hz + D / 2 + 2.4, 2.2, .14, .5, '#c9c2b2');
    if (stage === 2) for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1], [0, -1]]) for (const [i, j] of [[-.09, -.09], [.09, -.09], [-.09, .09], [.09, .09]]) b.rod([hx + x * (W / 2 - .2) + i, .25, hz + z * (D / 2 - .2) + j], [hx + x * (W / 2 - .2) + i, 1.5, hz + z * (D / 2 - .2) + j], .014, '#8a5a3c');
    if (stage < 3) return;
    const c = done ? WALL : BRICK, o = done ? { m: M.plaster } : {}; b.at(hx, 0, hz, 0, () => {
      wall(b, 0, D / 2 - .11, W, 0, H, c, FRONT, .22, o); wall(b, 0, -D / 2 + .11, W, 0, H, c, [[-3.1, 1.4, .9, 2.2], [3.1, 1.4, .9, 2.2]], .22, o); for (const s of [-1, 1]) wall(b, s * (W / 2 - .11), 0, D - .44, Math.PI / 2, H, c, SIDE, .22, o); b.box(0, .29, 0, W - .4, .02, D - .4, done ? '#8c4a32' : '#8f887a', flat).box(0, .3, 0, .16, H, D - .4, done ? '#e9d3a0' : BRICK, o); if (!done) for (let y = .6; y < 3.2; y += .24) b.box(0, y, D / 2 + .002, W, .012, .01, '#cbb79a', flat);
      if (stage < 4) { for (const x of [-4.6, -1.5, 1.5, 4.6]) { b.rod([x, 0, D / 2 + .7], [x, 3.7, D / 2 + .7], .045, '#b9854a', wood); b.rod([x, 0, D / 2 + 1.5], [x, 3.7, D / 2 + 1.5], .045, '#b9854a', wood); } for (const y of [1.8, 3.2]) for (const z of [.7, 1.5]) b.rod([-4.8, y, D / 2 + z], [4.8, y, D / 2 + z], .04, '#b9854a', wood); b.box(0, 1.85, D / 2 + 1.1, 9.6, .05, .8, '#9a7248', wood); return; }
      b.hip(0, .3 + H, .6, W + 1.7, 2.5, D + 3.9, TILE).box(0, .24 + H, .6, W + 1.4, .1, D + 3.6, '#f3ead6', flat); for (const x of [-4.9, -1.7, 1.7, 4.9]) b.box(x, .26, D / 2 + 1.95, .24, H + .02, .24, done ? '#fff6e0' : '#b9b2a4');
      if (!done) return;
      // Doors, windows, a veranda to sit on
      b.box(0, .3, D / 2 - .1, 1.1, 2.12, .08, '#6a3a22', wood).box(-.24, .55, D / 2 - .05, .38, .7, .03, '#7c4a2c', wood).box(.24, .55, D / 2 - .05, .38, .7, .03, '#7c4a2c', wood).box(-.24, 1.45, D / 2 - .05, .38, .7, .03, '#7c4a2c', wood).box(.24, 1.45, D / 2 - .05, .38, .7, .03, '#7c4a2c', wood).ball(.44, 1.35, D / 2 - .02, .035, .035, .035, '#d9a422');
      const pane = (x, z, turn, w) => b.at(x, 1.2, z, turn, () => { b.box(0, 0, 0, w, 1.3, .06, '#2d4a55', { m: M.window }).box(0, .62, .04, w, .06, .05, '#fff6e0').box(0, 0, .04, .06, 1.3, .05, '#fff6e0').box(0, -.08, .1, w + .24, .08, .22, '#fff6e0').box(0, 1.3, .08, w + .24, .1, .14, '#fff6e0'); }); for (const x of [-3.1, 3.1]) { pane(x, D / 2 - .08, 0, 1.7); pane(x, -D / 2 + .08, Math.PI, 1.4); } for (const s of [-1, 1]) for (const z of [-1.6, 1.4]) pane(s * (W / 2 - .08), z, s * Math.PI / 2, 1.4);
      for (const x of [-3.4, -2.2]) { b.box(x, .66, D / 2 + .9, .56, .06, .5, '#7a4a28', wood).box(x, .72, D / 2 + .68, .56, .5, .06, '#7a4a28', wood); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(x + i * .23, .26, D / 2 + .9 + j * .2, .05, .4, .05, '#6a3a22', wood); } b.cyl(-2.8, .26, D / 2 + 1.0, .2, .42, '#9a6238', wood); b.ball(0, H + .02, D / 2 + 1.1, .13, .1, .13, '#ffe2a0', { m: M.lamp }); for (const x of [-4.4, 4.4]) b.cyl(x, .26, D / 2 + 1.7, .2, .32, '#a9552f', { top: 1.25 }).blob(x, .85, D / 2 + 1.7, .34, .36, .34, '#4f8f3a'); b.cyl(4.4, H + .5, -D / 2 + .8, .62, 1.6, '#26343a', { seg: 12 });
      if (extra.includes('solar')) for (let i = 0; i < 4; i++) b.at(-2.4 + i * 1.6, 4.12, 3.0, 0, () => b.box(0, 0, 0, 1.5, .06, 1.5, '#1c2c4a', { rx: .36, m: M.glass }).box(0, .012, 0, .03, .06, 1.5, '#aab4bb', { rx: .36 }).box(0, .012, 0, 1.5, .06, .03, '#aab4bb', { rx: .36 }));
    });
    if (!done) return; for (let i = 0; i < 3; i++) b.round(hx + (i % 2) * .12, 0, 5.4 + i * .55 - .6, 1.2, .06, .44, .03, '#c9c2b2'); for (const s of gate) b.box(s, 0, d2, .34, 1.35, .34, '#fbf0d6').hip(s, 1.35, d2, .5, .26, .5, TILE);
    if (extra.includes('garage')) { for (const x of [-8.4, -4]) for (const z of [-2.4, 1, 4.2]) b.box(x, 0, z, .14, 2.6, .14, '#8d9296'); b.box(-6.2, 2.62, .9, 5, .08, 7.4, '#8fa0a8', { rx: .05, m: M.tin }).box(-6.2, .01, 1.6, 4.4, .05, 9.8, '#a39c90', { m: M.slab, shade: 0 }).box(-6.2, 0, -2.55, 4.6, 1.3, .16, WALL, { m: M.plaster }); }
    if (extra.includes('garden')) { const cols = ['#e0527a', '#f59a2c', '#ffd75e', '#d8392c', '#f3ead6', '#c26ad0']; for (let i = 0; i < 26; i++) { const x = i < 13 ? -3 + i * .95 : [8.7, 8.9][i % 2], z = i < 13 ? 5.9 - (i % 2) * .3 : 5 - (i - 13) * .8; if (Math.abs(x - hx) < 1.3 && z > 4) continue; b.blob(x, .24, z, .34, .3, .34, i % 2 ? '#4f8f3a' : '#5fa044', { detail: 0 }); for (let k = 0; k < 4; k++) b.ball(x + Math.sin(k * 2 + i) * .2, .46 + (k % 2) * .06, z + Math.cos(k * 2 + i) * .2, .07, .06, .07, cols[(i + k) % 6]); }
      for (const s of [-1, 1]) { b.rod([-3.9 + s * .0, 0, -5.2 + s * .8], [-3.9, 2.2, -5.2], .05, '#8a6238', wood).rod([-6.3, 0, -5.2 + s * .8], [-6.3, 2.2, -5.2], .05, '#8a6238', wood); b.rod([-5.1 + s * .3, 2.2, -5.2], [-5.1 + s * .3, .6, -5.2], .014, '#d9cdb0'); } b.rod([-6.4, 2.2, -5.2], [-3.8, 2.2, -5.2], .05, '#8a6238', wood).box(-5.1, .56, -5.2, .8, .05, .3, '#d8392c'); }
  });
  const m = b.mesh({ material: paintTwoSided }); g.add(m); return g;
}

export class Estate {
  constructor(scene, town) {
    this.scene = scene; this.solids = town.plot; this.kept = this.solids.map(s => ({ ...s })); this.stage = -1; this.sale = notice(text([['ඉඩම විකිණීමට', 78], ['LAND FOR SALE', 54]], '#f5dc8a', '#7a1410'), PLOT.x - 1.9, 1.6, PLOT.z - PLOT.d / 2 + .46, Math.PI, 1.7); scene.add(this.sale);
    // Standing boards where money can be put to work
    const signs = town.modern = new THREE.Group(); scene.add(signs); const b = new Builder(), face = text([['ව්‍යාපාරයට', 84], ['INVEST  රු.', 62]], '#1f5c46', '#ffe08a'); for (const w of WORKS) { const y = town.height(w.x, w.z), s = Math.sin(w.h), c = Math.cos(w.h); b.at(w.x, y, w.z, w.h, () => { for (const k of [-1, 1]) for (const q of [-1, 1]) b.rod([k * .48, 0, q * .3], [k * .46, 1.25, q * .03], .025, '#6a4a32', wood); b.box(0, .42, .19, 1.0, .78, .03, '#5a3a22', { rx: -.22, m: M.wood }); }); const n = notice(face, w.x + s * .24, y + .82, w.z + c * .24, w.h, .94); n.rotation.set(-.22, w.h, 0, 'YXZ'); signs.add(n); } signs.add(b.mesh());
  }
  // Which walls are really there depends on how far the house has come.
  show(stage, extra) {
    const key = stage + extra.join(); if (this.key === key) return; this.key = key; this.stage = stage; this.model?.removeFromParent(); this.model?.traverse(o => o.geometry?.dispose()); this.model = draw(stage, extra); this.scene.add(this.model); this.sale.visible = stage === 0;
    this.solids.forEach((s, i) => { const k = this.kept[i], on = stage >= k.from && (!k.extra || extra.includes(k.extra)); Object.assign(s, on ? { x0: k.x0, x1: k.x1, z0: k.z0, z1: k.z1 } : { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }); });
  }
}
// Walls in the world: [x0, x1, z0, z1, height, from which stage, which extra].
export const SOLIDS = [[80.2, 91.1, 120.2, 127.5, 5, 3], [78.4, 78.7, 116, 129.4, 1, 1], [97.3, 97.6, 116, 129.4, 1, 1], [78.4, 97.6, 129.1, 129.5, 1, 1], [78.4, 84.4, 115.7, 116, 1, 1], [86.8, 91.9, 115.7, 116, 1, 1], [96.4, 97.6, 115.7, 116, 1, 1], [91.9, 96.6, 125, 125.4, 2, 5, 'garage']].map(([x0, x1, z0, z1, h, from, extra]) => ({ x0, x1, z0, z1, h, from, extra }));
