// The weather over the open village. It changes by itself, sometimes after a minute and sometimes after half a day, and leaves the sky to the story whenever the story needs it.
import * as THREE from 'three';
import { shared, gloss, Builder, M } from './builder.js';
import { reach } from './models.js';

const KINDS = { sun: [0, 0, 0], cloud: [.92, 0, 0], mist: [.35, 0, 1], shower: [.95, .55, 0], storm: [1, 1, 0] }; // cloud, rain, mist
const NEXT = { // what may follow, and how likely
  sun: { cloud: .66, shower: .24, storm: .1 }, cloud: { sun: .55, shower: .33, storm: .12 }, mist: { sun: .7, cloud: .3 }, shower: { sun: .5, cloud: .4, storm: .1 }, storm: { shower: .35, sun: .3, cloud: .35 },
};
const TIME = { sun: [170, 560], cloud: [110, 380], mist: [70, 130], shower: [70, 230], storm: [50, 140] }; // seconds, and a day in the village has 720
const ease = (k, dt) => 1 - Math.exp(-k * dt);

export class Weather {
  constructor() { this.kind = Math.random() < .7 ? 'sun' : 'cloud'; this.left = 120 + Math.random() * 300; this.cloud = this.mist = this.damp = this.bow = 0; this.given = 0; this.calm = true; this.news = ''; }
  get raining() { return this.kind === 'shower' || this.kind === 'storm'; }
  set(kind, left) { const [a, b] = TIME[kind], was = this.raining; this.kind = kind; this.left = left ?? a + Math.random() * (b - a); this.news = this.raining && !was || kind === 'mist' ? kind : was && !this.raining ? 'dry' : ''; }
  // What the newspaper says will come next, and so it does.
  forecast(hour) { if (!this.next) { const w = new Weather(); w.kind = this.kind; w.change(hour); this.next = w.kind; } return this.next; }
  change(hour) {
    if (this.next) { const k = this.next; this.next = ''; return this.set(k); }
    if (hour > 4 && hour < 7.4 && this.kind !== 'mist' && Math.random() < .45) return this.set('mist'); let r = Math.random(); for (const [k, p] of Object.entries(NEXT[this.kind])) if ((r -= p) <= 0) return this.set(k); this.set('sun');
  }
  // free: the player is out in the open village. at once: no slow change, for the title and the games.
  tick(dt, story, hour, free, atOnce) {
    if (free && !story.busy) { this.calm = false; if ((this.left -= dt) < 0) this.change(hour); if (this.kind === 'mist' && hour > 9 && hour < 20) this.set('sun'); story.rain = this.given = KINDS[this.kind][1]; }
    else if (!this.calm) { this.calm = true; if (story.rain === this.given) story.rain = 0; this.given = -1; }
    const [cloud, , mist] = this.calm ? [story.rain > 0 ? .9 : 0, 0, 0] : KINDS[this.kind], k = atOnce ? 1 : ease(this.calm ? .32 : .11, dt), wet = story.wet; if (atOnce) { story.wet = story.rain = 0; this.damp = 0; }
    this.cloud += (cloud - this.cloud) * k; this.mist += (mist - this.mist) * k; this.damp = wet > this.damp ? Math.min(wet, this.damp + dt * .16) : Math.max(wet, this.damp - dt * .018); this.bow += ((this.damp > .3 && wet < .25 && this.cloud < .97 && !this.calm ? 1 : 0) - this.bow) * ease(.4, dt); shared.wet.value = this.damp; shared.rain.value = wet;
  }
  // What the little picture beside the clock shows.
  sign(night) { return this.calm ? '' : { sun: night ? '🌙' : '☀️', cloud: '⛅', mist: '🌫️', shower: '🌧️', storm: '⛈️' }[this.kind]; }
}

// Umbrellas. Everyone keeps one colour.
const CLOTH = ['#b3271f', '#1f4585', '#2e7d5b', '#23262b', '#e2b13c', '#5b2a68', '#2f7f86'], made = [], HAND = new THREE.Vector3(-.15, .3, .22);
function umbrella(i) {
  const c = CLOTH[i % CLOTH.length], g = made[i % CLOTH.length] ??= (() => {
    const b = new Builder(M.cloth), n = 8, R = .62, top = [0, .86, 0], ring = Array.from({ length: n }, (_, k) => [Math.sin(k / n * 6.2832) * R, .64, Math.cos(k / n * 6.2832) * R]), mid = Array.from({ length: n }, (_, k) => [Math.sin(k / n * 6.2832) * R * .56, .8, Math.cos(k / n * 6.2832) * R * .56]), dark = '#' + new THREE.Color(c).multiplyScalar(.45).getHexString(), light = '#' + new THREE.Color(c).multiplyScalar(1.12).getHexString();
    for (let k = 0; k < n; k++) { const q = (k + 1) % n, f = k % 2 ? c : light; b.tri(top, mid[k], mid[q], f).tri(mid[k], ring[k], ring[q], f).tri(mid[k], ring[q], mid[q], f).tri(top, mid[q], mid[k], dark).tri(mid[k], ring[q], ring[k], dark).tri(mid[k], mid[q], ring[q], dark); b.rod(mid[k], ring[k], .005, '#3a3c3f'); }
    b.rod([0, -.1, 0], [0, .93, 0], .009, '#c8ccd0', { m: M.chrome }).rod([0, -.16, 0], [0, -.03, 0], .017, '#3a2418', { m: M.paint }); return b.geometry();
  })(); const m = new THREE.Mesh(g, gloss); m.castShadow = true; m.position.copy(HAND); m.position.z += .02; m.rotation.set(-.1, 0, -.09); return m;
}
// Put an umbrella in somebody's hand, or take it away. Call after the figure has been posed.
export function shelter(p, on, i = 0) { const u = p.userData; if (!on) { if (u.brolly?.visible) { u.brolly.visible = false; if (u.fold) u.fold.visible = true; } return; } if (!u.brolly) { u.brolly = umbrella(i); u.torso.add(u.brolly); } u.brolly.visible = true; if (u.fold) u.fold.visible = false; reach(p, 0, HAND, .33); }
