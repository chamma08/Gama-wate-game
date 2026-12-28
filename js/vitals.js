// What the body needs: food, water and breath for running. Health itself lives in life.js. Also the clay water pots by the road, free for everybody.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { NEEDS as N, SHOP as S, BAG } from './text.js';
import { nourish, gain, eat } from './meals.js';
import { onLang } from './lang.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LOW = 25, POTS = [[9.6, 28.1, Math.PI], [-103.6, -104.4, .8], [-28.2, 104.2, Math.PI], [58.2, -58.8, Math.PI]];
export const IDS = ['health', 'breath', 'food', 'water'];

// A clay pot with a lid and a coconut-shell cup on a small roofed stand.
function stand() {
  const b = new Builder(M.plain), W = '#7a4a28', w = { m: M.wood }, clay = { m: M.matte };
  for (const [x, z] of [[-.42, -.3], [.42, -.3], [-.42, .3], [.42, .3]]) b.cyl(x, 0, z, .035, z < 0 ? 1.95 : 1.8, W, { seg: 7, ...w }); b.box(0, .72, 0, 1, .05, .72, '#8a5a34', w).box(0, .28, 0, .9, .04, .6, '#8a5a34', w);
  for (let i = 0; i < 7; i++) b.box(0, 1.98 - i * .022, -.46 + i * .155, 1.3, .035, .19, i % 2 ? '#a88a55' : '#96784a', { m: M.matte, rx: .14 });
  b.lathe(-.16, .77, 0, [[.1, 0], [.2, .05], [.26, .16], [.25, .27], [.15, .37], [.12, .41], [.16, .45], [.14, .46]], '#b4623a', clay).lathe(-.16, 1.22, 0, [[.15, 0], [.13, .03], [.03, .06], [.035, .09], [.001, .1]], '#9c5230', clay);
  b.lathe(.26, .77, .08, [[.02, 0], [.06, .02], [.075, .07], [.07, .075], [.05, .03], [.001, .02]], '#5a3a22', clay).lathe(.3, .77, -.16, [[.05, 0], [.055, .1], [.05, .1], [.045, .01], [.001, .01]], '#c9ced2', { m: M.chrome }); return b.mesh({ material: gloss });
}
function board() {
  const c = document.createElement('canvas'); c.width = 384; c.height = 84; const g = c.getContext('2d'); g.fillStyle = '#f6edd8'; g.fillRect(0, 0, 384, 84); g.strokeStyle = '#17697a'; g.lineWidth = 7; g.strokeRect(6, 6, 372, 72); g.fillStyle = '#17697a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 42px "Noto Sans Sinhala", sans-serif'; g.fillText('පිං තාලිය', 192, 46); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshLambertMaterial({ map: t });
}

export class Vitals {
  // o: scene, town, solid, popup, body, open (are needs running now), busy (story), toil (a short action of the player), goTo, spots of food
  constructor(o) {
    Object.assign(this, o); this.breath = 100; this.rest = 0; this.winded = false; this.told = {}; this.t = 0; this.on = {}; this.up = {}; const model = stand(), sign = board(), plate = new THREE.PlaneGeometry(.96, .21);
    this.pots = POTS.map(([x, z, h]) => { const g = model.clone(), p = new THREE.Mesh(plate, sign); p.position.set(0, 1.66, .335); g.add(p); g.position.set(x, o.town.height(x, z), z); g.rotation.y = h; o.scene.add(g); o.solid(x, z, .5); const s = { kind: 'pot', x: x + Math.sin(h) * .85, z: z + Math.cos(h) * .85, r: 1, quiet: true, label: () => N.pot, use: () => o.toil('drink', () => { o.popup([eat('pot'), this.bag?.fill()].filter(Boolean).join('\n')); }) }; o.town.spots.push(s); return s; });
    const box = $('vitals'); for (const k of IDS) $(k).append(document.createElement('em')); box.onclick = () => { box.blur(); const k = save.energy < save.water ? 'food' : 'water'; if (!this.bag?.offer(k)) this.find(k); }; const names = () => { for (const k of IDS) { const e = $(k); e.querySelector('span').textContent = N[k]; e.querySelector('[role=meter]').setAttribute('aria-label', N[k]); } }; names(); onLang(names); this.box = box;
  }
  value(k) { return k === 'health' ? save.health : k === 'breath' ? this.breath : k === 'food' ? save.energy : save.water; }
  feed(...a) { return nourish(...a); }
  // May the player run now? Out of breath one jogs for a while.
  pace(run) { return run && (this.winded ? 3.5 : save.energy < 8 || save.water < 8 ? 4.7 : true); }
  jump() { this.breath = Math.max(0, this.breath - 7); this.rest = .8; }
  tick(dt, { foot, running, moving, hot, sat }) {
    this.t += dt; const weak = save.energy < LOW || save.water < LOW, calm = this.busy(); this.rest -= dt;
    if (foot && running) { this.breath = Math.max(0, this.breath - dt * (weak ? 11 : 7.5) * (calm ? .35 : 1)); this.rest = .7; if (this.breath <= 0 && !this.winded) { this.winded = true; sfx.pant?.(); } } else if (this.rest < 0) this.breath = Math.min(100, this.breath + dt * (moving && foot ? 11 : 19) * (weak ? .6 : 1)); if (this.breath > 32) this.winded = false;
    if (sat) return; save.energy = Math.max(0, save.energy - dt * (!foot ? .045 : running ? .19 : moving ? .08 : .05)); save.water = Math.max(0, save.water - dt * (!foot ? .055 : running ? .28 : moving ? .1 : .06) * (hot ? 1.35 : 1));
    for (const [k, v] of [['food', save.energy], ['water', save.water]]) if (v < LOW && this.t > (this.told[k] ?? 4)) { this.told[k] = this.t + (v < 8 ? 50 : 110); if (!calm) this.popup([v < 1 ? N.none[k] : N.low[k], this.bag?.best(k) && BAG.have].filter(Boolean).join('\n')); return; } else if (v > LOW + 10) this.told[k] = 0;
  }
  // The nearest place to eat or drink gets the marker. k: food, water or pot.
  find(k) {
    const b = this.body(); let best = null, near = 1e9; for (const s of this.town.spots) { if (k === 'pot' ? s.kind !== 'pot' : s.kind !== 'tea' && !(k === 'water' && s.kind === 'pot') && !s.eats?.()) continue; const d = Math.hypot(s.x - b.x, s.z - b.z); if (d < near) { near = d; best = s; } } if (!best || this.busy()) return;
    this.goTo({ x: best.x, z: best.z, name: best.kind === 'pot' ? N.pots : best.kind === 'tea' ? N.tea : best.name?.() ?? N.tea }); this.popup(N.way[k] ?? N.way.water);
  }
  draw() {
    for (const k of IDS) {
      const v = Math.round(this.value(k)), e = $(k), up = k === 'breath' ? '' : gain(k); if (up !== (this.up[k] ?? '')) { this.up[k] = up; e.classList.toggle('up', !!up); e.querySelector('em').textContent = up; }
      if (this.on[k] === v) continue; this.on[k] = v; const m = e.querySelector('[role=meter]'); m.firstElementChild.style.transform = `scaleX(${v / 100})`; m.setAttribute('aria-valuenow', v); e.classList.toggle('low', v < (k === 'breath' ? 12 : LOW));
    } this.box.classList.toggle('winded', this.winded);
  }
}
