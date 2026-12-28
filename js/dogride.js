// The dog goes along: it runs to the vehicle, jumps in, sits there with its ears and tongue in the wind, and jumps out again.
import * as THREE from 'three';
import { Builder, M, gloss, pack } from './builder.js';
import { loose } from './lod.js';
import { swing, hasDoor, guestSeat } from './doors.js';
import { sfx } from './audio.js';
import { V } from './village-text.js';
import { T } from './text.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, soft = k => k * k * (3 - 2 * k), near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// Where it sits, from the middle of the vehicle: x to the left, y the seat under its paws, z forward, and which way it looks. No entry: no room for a dog.
const FITS = { tuk: () => [.02, .73, -.72, 1.15], car: v => [v.seat.position.x + .02, v.seat.position.y + .1, v.seat.position.z - .12, .6], van: v => { const p = guestSeat(v).position; return [p.x - .12, p.y + .16, p.z, 1.2]; }, bike: () => [0, .8, .3, 0] };

export class DogRide {
  // o: scene, story, me, walker, fleet, town, popup, open(v): may the player take that vehicle, room(x, z): may somebody stand there
  constructor(o) { Object.assign(this, o); this.b = this.v = null; this.told = new Set(); this.p = new THREE.Vector3(); this.q = new THREE.Vector3(); }
  // The dog that walks with the player in a mission, unless it is in a vehicle already.
  get dog() { const d = this.story.dog; return d?.loyal && !d.rides && this.story.state() === 'play' ? d : null; }
  // On foot beside a vehicle: the dog first.
  option(w) {
    const d = this.dog; if (!d || hyp(d.x - w.x, d.z - w.z) > 16) return null; let best = null, n = 1.9;
    for (const v of this.fleet) if (FITS[v.kind] && !v.npc && !v.away) for (const c of v.circles) { const k = hyp(v.x + Math.sin(v.h) * c - w.x, v.z + Math.cos(v.h) * c - w.z) - v.r; if (k < n) { n = k; best = v; } }
    return best && this.open(best) ? { text: V.dogIn(T.vehicle[best.kind]), run: () => this.take(d, best) } : null;
  }
  // Already at the wheel: the dog can be called while the vehicle stands.
  get callable() { const v = this.me.vehicle, d = this.dog; return !!d && !!v && !!FITS[v.kind] && Math.abs(v.speed) < 2.5 && hyp(d.x - v.x, d.z - v.z) < 16; }
  call() { if (!this.callable) return false; this.take(this.dog, this.me.vehicle); return true; }
  hint(touch) {
    if (this.callable) return V.dogCall[touch]; const v = this.me.vehicle; if (v && this.dog && !FITS[v.kind] && !this.told.has(v.kind)) { this.told.add(v.kind); this.popup(V.dogNo); } return '';
  }
  take(d, v) { this.b = d; this.v = v; this.stage = 'run'; this.t = 0; this.driven = false; this.side = v.kind === 'bike' ? this.sideOf(d) : 1; d.busy = d.dash = 0; d.rides = dt => this.tick(dt); this.parts ??= this.dress(d); sfx.bark(true); }
  sideOf(d) { const v = this.v; return (d.x - v.x) * Math.cos(v.h) - (d.z - v.z) * Math.sin(v.h) > 0 ? 1 : -1; }
  at(x, z) { const v = this.v, s = Math.sin(v.h), c = Math.cos(v.h); return [v.x + c * x + s * z, v.z - s * x + c * z]; }
  // Ears that can move, and a tongue.
  dress(d) {
    const bits = d.bones.head.children.find(m => m.isMesh && m !== d.lids), g = bits.geometry.userData.levels ? loose(bits.geometry) : bits.geometry.index ? bits.geometry.toNonIndexed() : bits.geometry, P = g.attributes.position, take = f => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], l = []; for (let i = 0; i < P.count; i += 3) if (f(i)) for (let j = 0; j < 3 * a.itemSize; j++) l.push(a.getComponent(i + (j / a.itemSize | 0), j % a.itemSize)); o.setAttribute(k, new THREE.Float32BufferAttribute(l, a.itemSize)); } return pack(o); };
    const ear = i => Math.min(P.getY(i), P.getY(i + 1), P.getY(i + 2)) > .684 && P.getZ(i) < .37 ? Math.sign(P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) : 0, whole = bits.geometry; bits.geometry = take(i => !ear(i));
    const ears = [-1, 1].map(s => { const m = new THREE.Mesh(take(i => ear(i) === s).translate(-s * .036, -.692, -.338), gloss), o = new THREE.Group(); o.position.set(s * .036, .692, .338).add(bits.position); m.castShadow = true; o.add(m); d.bones.head.add(o); return o; });
    const b = new Builder(M.plain); b.ball(0, -.004, .028, .0155, .005, .034, '#d8606f', { m: M.leather, shade: 0 }).ball(0, -.014, .06, .0145, .014, .012, '#cf5262', { m: M.leather, shade: 0 }); const tongue = new THREE.Mesh(b.geometry(), gloss); tongue.position.set(0, -.012, .058); tongue.visible = false; d.bones.jaw.add(tongue);
    return { ears, tongue, bits, whole };
  }
  undress() { const p = this.parts; if (!p) return; p.bits.geometry.dispose(); p.bits.geometry = p.whole; for (const e of p.ears) { e.children[0].geometry.dispose(); e.removeFromParent(); } p.tongue.geometry.dispose(); p.tongue.removeFromParent(); this.parts = null; }
  // Back on its own feet at once, wherever it is. Its place is only set when nobody else has set it.
  drop(x, z) { const { b, v } = this; if (!b) return; b.rides = null; this.scene.add(b.group); if (x != null) { b.x = x; b.z = z; } b.group.position.set(b.x, this.town.height(b.x, b.z), b.z); b.group.rotation.set(0, b.h, 0); if (v && this.door) swing(v, 0, 1); this.door = 0; this.undress(); this.b = this.v = null; }
  gate(dt, want) { const v = this.v; if (v.kind === 'bike' || v.kind === 'tuk' || !hasDoor(v, 1)) return true; const k = this.door ?? 0; if (k !== want) { if (!k) sfx.open?.(); this.door = want > k ? Math.min(want, k + dt * 3.2) : Math.max(want, k - dt * 3); swing(v, this.door, 1); if (!this.door) sfx.door(); } return Math.abs(this.door - want) < .05; }
  tick(dt) {
    const { b, v } = this, S = this.story, w = this.walker, s = Math.sin(v.h), c = Math.cos(v.h), lost = !this.fleet.includes(v) || v.away; this.t += dt;
    if (!b.loyal || S.dog !== b || S.state() === 'film') { const moved = hyp(b.x - this.sx, b.z - this.sz) > .5; if (!moved && this.stage !== 'run') { const [x, z] = this.exit(); return this.drop(x, z); } return this.drop(); } if (lost) return this.drop(...this.exit());
    if (this.me.vehicle === v) this.driven = true; const leave = this.driven ? this.me.vehicle !== v : hyp(w.x - v.x, w.z - v.z) > 9 || !!this.me.vehicle;
    const [X, Y, Z, H] = FITS[v.kind](v), by = [this.side * (v.r + .55), Z];
    if (this.stage === 'run') {
      if (leave || hyp(b.x - v.x, b.z - v.z) > 18) return this.drop(); let [x, z] = this.at(...by); const lx = (b.x - v.x) * c - (b.z - v.z) * s, lz = (b.x - v.x) * s + (b.z - v.z) * c, L = Math.max(...v.circles) + v.r + .45, B = Math.min(...v.circles) - v.r - .45; if (lx * this.side < v.r * .8 && lz < L - .2 && lz > B + .2) [x, z] = this.at((Math.sign(lx) || 1) * Math.max(Math.abs(lx), v.r + .5), Math.abs(lz - L) < Math.abs(lz - B) ? L : B); else if (lx * this.side < v.r * .8) [x, z] = this.at(this.side * (v.r + .6), lz > 0 ? L : B);
      const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz), there = d < .3 && lx * this.side > v.r * .8, go = there ? 0 : Math.min(5, 1.2 + d * 3); this.gate(dt, lx * this.side > 0 && d < 3 ? 1 : 0); b.h += near(b.h, there ? v.h - this.side * Math.PI / 2 : Math.atan2(dx, dz)) * (1 - Math.exp(-10 * dt)); const k = Math.min(d, go * dt); if (d > .01) { b.x += dx / d * k; b.z += dz / d * k; } b.speed = go; b.pose = 'stand'; b.group.position.set(b.x, this.town.height(b.x, b.z), b.z); b.group.rotation.set(0, b.h, 0); b.tick(dt, { speed: go });
      if (there && this.gate(0, 1) || this.t > 6) { this.stage = 'in'; this.t = 0; this.p.copy(b.group.position); this.h0 = b.h; sfx.swish?.(); } this.sx = b.x; this.sz = b.z; return;
    }
    if (this.stage === 'in' || this.stage === 'out') { // one leap
      const out = this.stage === 'out', k = clamp(this.t / .48), e = out ? 1 - soft(k) : soft(k); this.q.set(X, Y, Z); v.lean.updateWorldMatrix(true, false); v.lean.localToWorld(this.q); const P = b.group.position; if (b.group.parent !== this.scene) { this.scene.add(b.group); } P.lerpVectors(this.p, this.q, e); P.y += Math.sin(e * Math.PI) * (v.kind === 'bike' ? .3 : .16); const h1 = v.h + H; b.group.rotation.set(-Math.sin(k * Math.PI * 2) * .3, this.h0 + near(this.h0, h1) * e, 0, 'YXZ'); b.pose = 'stand'; b.tick(dt, { speed: 3.4 });
      b.x = v.x; b.z = v.z; if (k >= 1) { if (out) { b.h = this.h0; b.speed = 0; b.mode = 'follow'; b.glad = 3; sfx.bark(false); return this.drop(this.p.x, this.p.z); } this.stage = 'sit'; this.t = 0; b.glad = 2; sfx.sit?.(); } this.sx = b.x; this.sz = b.z; return;
    }
    // Sitting there
    if (b.group.parent !== v.lean) v.lean.add(b.group); const wind = clamp(Math.abs(v.speed) / 12), t = this.t, open = v.kind === 'tuk' || v.kind === 'bike'; b.group.position.set(X + (v.kind === 'tuk' ? wind * .09 : 0), Y, Z); b.group.rotation.set(0, H + (open ? -wind * .35 * Math.sign(H) : 0), 0, 'YXZ'); b.x = v.x; b.z = v.z; b.h = v.h; b.speed = 0; b.pose = 'sit'; b.glad = Math.max(b.glad, wind > .2 ? .2 : 0); this.sx = b.x; this.sz = b.z; this.gate(dt, leave ? 1 : 0);
    b.tick(dt, { look: Math.sin(t * .7) * .75 + Math.sin(t * 1.9 + 1) * .3 }); const { ears, tongue } = this.parts, f = Math.sin(t * 21) * .16 * wind + Math.sin(t * 13 + 1) * .08 * wind; ears.forEach((e, i) => { const q = i ? 1 : -1; e.rotation.set(-.75 * wind + f * (i ? 1 : .8), 0, -q * (.35 * wind + .1 * Math.max(0, Math.sin(t * 1.3 + i * 2))) + f * .5); }); const hot = wind > .15 || t % 9 > 5; tongue.visible = hot; if (hot) { tongue.rotation.set(.35 + Math.sin(t * 13) * .12, Math.sin(t * 5) * .1 + .35 * wind, .5 * wind + Math.sin(t * 17) * .2 * wind); b.bones.jaw.rotation.x = Math.max(b.bones.jaw.rotation.x, .3); }
    if (wind > .5 && t > (this.woof ?? 7)) { this.woof = t + 11 + Math.random() * 14; sfx.bark(false); }
    if (leave && Math.abs(v.speed) < 1 && (t > .5 && this.gate(0, 1))) { const [x, z] = this.exit(); this.p.set(x, this.town.height(x, z), z); this.h0 = Math.atan2(w.x - x, w.z - z); this.stage = 'out'; this.t = 0; }
  }
  // A free place beside the vehicle to jump down to.
  exit() { const v = this.v, d = v.r + .75; for (const [x, z] of [[d, -.3], [-d, -.6], [d, -1.3], [d, 1], [0, Math.min(...v.circles) - d], [-d, -1.6], [0, Math.max(...v.circles) + d]]) { const p = this.at(x, z); if (this.room(...p) && hyp(p[0] - this.walker.x, p[1] - this.walker.z) > .6) return p; } return this.at(d, 0); }
}
