// The customers of the beach hut. Different people come and go, and they sit where they like.
import * as THREE from 'three';
import { statue } from './models.js';
import { bake } from './builder.js';
import { anybody } from './looks.js';

// Chairs, from the middle of the hut: x, z, which way they face. The two at the carrom board belong to the players.
const SEATS = [[4.36, -1.5, -Math.PI / 2], [.42, 3.0, -.5], [-2.35, 2.92, .1], [-3.05, 2.97, -.12], [4.92, .35, -1.9], [-4.1, -6.9, Math.PI / 2], [-2.3, -6.9, -Math.PI / 2], [-3.2, -7.82, .1], [1.48, -6.95, Math.PI / 2 - .1], [3.32, -6.9, -Math.PI / 2], [2.45, -7.82, -.2], [2.4, -5.98, Math.PI + .15]];
const CARDS = [[3.62, 1.9, -Math.PI / 2], [2.7, 2.82, Math.PI], [2.7, .98, 0]];
const shuffled = l => { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

export class Guests {
  constructor(scene, x, z) { Object.assign(this, { scene, x, z, now: null, cards: null, queue: null, made: [], since: 0, regulars: true }); this.plan(); while (this.queue) this.work(); }
  // Who comes next: four to eight people on any chairs, and either the regulars or somebody else at the card table.
  plan() {
    const n = 4 + Math.floor(Math.random() * 5), q = shuffled(SEATS.map((s, i) => [...s, i])).slice(0, n).map(([px, pz, t]) => ({ px, pz, t, kind: 'sit' })); this.next = { regulars: Math.random() < .45 };
    q.push({ px: CARDS[2][0], pz: CARDS[2][1], t: CARDS[2][2], kind: 'cards', table: 'all' }); if (!this.next.regulars) for (const i of [0, 1]) if (i || Math.random() < .8) q.push({ px: CARDS[i][0], pz: CARDS[i][1], t: CARDS[i][2], kind: 'cards', table: 'all' }); this.queue = q; this.made = [];
  }
  // One person at a time, so nothing stutters.
  work() {
    const o = this.queue.pop(); if (o) { const l = anybody(), cup = Math.random() < .62, p = o.kind === 'cards' ? statue({ ...l, hold: 'cards' }, 'cards', Math.random() * 9) : cup ? statue({ ...l, hold: true }, 'sit', Math.random() * 9) : statue(l, 'sit', Math.random() * 9); if (o.kind === 'sit') { p.userData.torso.rotation.y = (Math.random() - .5) * .5; if (!cup) for (const [i, a] of p.userData.arms.entries()) { a.a.rotation.set(-.42 - Math.random() * .15, 0, (i ? 1 : -1) * .06); a.k.rotation.set(-.55 - Math.random() * .2, 0, (i ? -1 : 1) * .1); } } p.position.set(this.x + o.px, o.pz < -5 ? .54 : .7, this.z + o.pz); p.rotation.y = o.t + (Math.random() - .5) * .16; this.made.push([p, o]); return; }
    for (const m of [this.now, this.cards]) if (m) { m.removeFromParent(); m.geometry.dispose(); } const group = k => { const g = new THREE.Group(), l = this.made.filter(([, o]) => (o.kind === 'cards') === k); if (!l.length) return null; g.add(...l.map(([p]) => p)); const m = bake(g); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.scene.add(m); return m; };
    this.now = group(false); this.cards = group(true); this.regulars = this.next.regulars; this.queue = null; this.made = []; this.since = 0;
  }
  // d: how far the player is. Nobody changes places while somebody is looking.
  tick(dt, d) { this.since += dt; if (this.queue) { if (d > 70) this.work(); } else if (this.since > 75 && d > 95) this.plan(); }
  // Before the title page or a new start, all at once.
  fresh() { if (this.since < 4) return; this.plan(); while (this.queue) this.work(); }
}
