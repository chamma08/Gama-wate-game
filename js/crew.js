// The people in a bus: the conductor, and passengers who climb in, look for a seat or hold the rail, and get off again.
// Everything here is measured from the bus: +x is the kerb side, +z the front.
import * as THREE from 'three';
import { Builder, M, gloss, bake } from './builder.js';
import { person, pose, settle, reach, seatedLook } from './models.js';
import { BUS } from './machines.js';

const F = BUS.floor, DOORS = BUS.doors, at = new THREE.Vector3(), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), smooth = k => k * k * (3 - 2 * k);

// He wears a khaki shirt and carries the money in a leather bag.
export function conductor(i = 0) {
  const p = person({ skin: [2, 1, 0][i % 3], top: ['#b8a676', '#7f95a8', '#c2b48c'][i % 3], bottom: '#2b3542', hair: '#151210', moustache: i % 3 !== 1, style: 'short' }), b = new Builder(M.plain), o = { m: M.matte }; b.low = true;
  b.rod([.13, .47, .085], [-.16, .02, .125], .011, '#3a2618', o).rod([.13, .47, -.07], [-.17, .02, -.09], .011, '#3a2618', o).round(-.205, -.17, .02, .07, .2, .25, .02, '#4a2f1c', o).round(-.243, -.08, .02, .014, .11, .25, .006, '#5d3d26', o).ball(-.252, -.07, .02, .008, .012, .012, '#c9a24a', { m: M.chrome });
  const m = b.mesh({ material: gloss }); p.userData.torso.add(m); return p;
}
// On the step with one hand on the rail, looking out of the doorway.
export function hang(p, t) { pose(p, 'idle', t); const { torso } = p.userData; torso.rotation.x += .12 + Math.sin(t * .9) * .04; torso.rotation.y += Math.sin(t * .37) * .35; reach(p, 1, at.set(.3, .5, .15), .3); }
export const HANG = { x: 1.0, y: .445, z: 1.42, h: Math.PI / 2 };

const sitting = new Map();
// A passenger on a bench is one still shape, so a full bus stays cheap.
function sitter(look) { const k = JSON.stringify(look); if (!sitting.has(k)) { const p = person(seatedLook(look)); pose(p, 'sit', sitting.size); const m = bake(p); sitting.set(k, m.geometry); } const m = new THREE.Mesh(sitting.get(k), gloss); m.castShadow = m.receiveShadow = true; return m; }

export class Cabin {
  // bus: one from the traffic or one the player drives. taken: seats of people who never get up. height(x, z): how high the ground is in the world.
  constructor(scene, bus, mate, taken, height) {
    this.scene = scene; this.bus = bus; this.body = bus.body ?? bus.lean; this.root = bus.mesh ?? bus.group; this.height = height; this.list = []; this.used = new Set(taken); this.held = new Set(); this.t = 0; this.acc = 0; this.was = 0; this.turn = 0;
    this.mate = { rig: mate, mate: true, ...HANG, state: 'hang', phase: 0, t: 0, path: [], size: 1 }; this.body.add(mate); mate.visible = true; bus.cabin = this; this.fixed = taken.length;
  }
  get speed() { return this.bus.v ?? Math.abs(this.bus.speed); }
  get count() { return this.fixed + this.list.filter(q => q.aboard).length; }
  local(X, Z) { const b = this.bus, s = Math.sin(b.h), c = Math.cos(b.h), dx = X - b.x, dz = Z - b.z; return [c * dx - s * dz, s * dx + c * dz]; }
  world(x, z) { const b = this.bus, s = Math.sin(b.h), c = Math.cos(b.h); return [b.x + c * x + s * z, b.z - s * x + c * z]; }
  // How high somebody stands at a place: the road, the steps or the floor.
  level(x, z) { if (x > 1.24) return this.height(...this.world(x, z)) - this.root.position.y; const d = Object.values(DOORS).find(d => z > d.a - .05 && z < d.b + .05); return d && x > .92 ? .445 : d && x > .66 ? .6 : F; }
  seat(kerb) { const l = BUS.seats.map((s, i) => i).filter(i => !this.used.has(i)); if (kerb) { const w = l.filter(i => Math.abs(BUS.seats[i][0]) > .8 && BUS.seats[i][2] < 2.2 && BUS.seats[i][2] > -2.4), k = w.filter(i => BUS.seats[i][0] > 0); return k[0] ?? w[0] ?? l[0]; } return l[Math.floor(Math.random() * l.length)]; }
  // Somebody to deal with later: waiting on the pavement, in the world.
  wait(look, X, Z, H, size = 1, extra = {}) { const q = { look, rig: person(look), size, x: X, z: Z, y: this.height(X, Z), h: H, state: 'queue', world: true, phase: 0, t: Math.random() * 20, path: [], ...extra }; q.rig.scale.setScalar(size); this.scene.add(q.rig); this.list.push(q); return q; }
  // Already on board when the ride starts.
  put(look, i, size = 1, extra = {}) { const q = { look, rig: null, size, state: 'seated', aboard: true, seat: i, phase: 0, t: 0, path: [], ...extra }; this.used.add(i); [q.x, q.y, q.z] = BUS.seats[i]; q.h = 0; q.sat = sitter(look); q.sat.scale.setScalar(size); q.sat.position.set(q.x, q.y, q.z); this.body.add(q.sat); this.list.push(q); return q; }
  // Get in through a door. seat: which one, null to stand, undefined to look for one.
  come(q, { door = 'front', seat, pace = 1.45 } = {}) {
    if (q.world) { [q.x, q.z] = this.local(q.x, q.z); q.h = wrap(q.h - this.bus.h); q.y -= this.root.position.y; q.world = false; } this.body.add(q.rig); if (!this.list.includes(q)) this.list.push(q);
    const D = DOORS[door], i = seat === undefined ? this.seat() : seat, round = q.x < 1.3 ? [[Math.min(q.x, -1.95), q.z > 0 ? 5 : -5], [2, q.z > 0 ? 5 : -5]] : []; q.out = false; q.door = door; q.pace = pace; q.t = 0; q.seat = i ?? null; if (q.seat != null) this.used.add(q.seat); else { q.slot = BUS.stand.flatMap((z, k) => [[.13, z, k * 2], [-.13, z - .34, k * 2 + 1]]).find(s => !this.held.has(s[2])) ?? [0, -1, 99]; this.held.add(q.slot[2]); }
    const z = q.seat != null ? BUS.seats[q.seat][2] + .3 : q.slot[1]; q.path = [...round, [1.85, D.z, 1], [.8, D.z], [.1, D.z], [q.seat != null ? .1 : q.slot[0], z]]; q.state = 'path'; q.then = q.seat != null ? 'sit' : 'hold'; return q;
  }
  leave(q, door) {
    if (q.out) return; door ??= q.z > -1 ? 'front' : 'rear'; const D = DOORS[door], away = Math.random() < .5 ? 1 : -1; q.out = true; q.door = door; q.pace = 1.4; q.then = 'gone'; q.path = [[-.1, D.z], [.4, D.z, 1], [.8, D.z], [1.9, D.z], [2.5, D.z - .3], [2.7 + Math.random() * .5, D.z - .4 + away * (7 + Math.random() * 6)]];
    if (q.state === 'seated' || q.state === 'sit') { this.rigOf(q); q.state = 'rise'; q.t = 0; } else { q.state = 'path'; } if (q.slot) this.held.delete(q.slot[2]);
  }
  // The figure that moves, made when it is first needed.
  rigOf(q) { if (!q.rig) { q.rig = person(q.look); q.rig.scale.setScalar(q.size); } this.body.add(q.rig); return q.rig; }
  low(q) { if (q.hero) return q.hero; if (!q.look.skirt && !q.look.prop) return q.rig; q.low ??= person(seatedLook(q.look)); q.low.scale.setScalar(q.size); if (q.low.parent !== this.body) this.body.add(q.low); return q.low; }
  // Is anybody still on the way through a door?
  busy() { return this.list.some(q => q.state === 'rise' || q.state === 'path' && !q.world && (q.out ? q.x < 1.75 : q.x > .45)); }
  settled() { return !this.list.some(q => !q.world && ['rise', 'path', 'sit'].includes(q.state) && !(q.out && q.x > 1.75)); }
  blocked(q) { const D = DOORS[q.door], here = o => o !== q && o.door === q.door && !o.world && o.state === 'path' && Math.abs(o.z - D.z) < .7; if (!q.out && this.list.some(o => o.out && o.door === q.door && !o.world && (o.state === 'rise' || o.state === 'path' && o.x < 1.8))) return true; return this.list.some(o => here(o) && (q.out ? o.x > .3 && o.x < 1.7 && (!o.out || o.path.length < q.path.length) : o.x > .62 && o.x < 1.8 && !o.out && o.path.length < q.path.length)); }
  remove(q) { q.rig?.removeFromParent(); q.sat?.removeFromParent(); q.low?.removeFromParent(); if (q.seat != null) this.used.delete(q.seat); if (q.slot) this.held.delete(q.slot[2]); this.list = this.list.filter(o => o !== q); }
  close() { for (const q of [...this.list]) if (!q.hero) this.remove(q); const m = this.mate; Object.assign(m, HANG, { state: 'hang', path: [] }); m.rig.position.set(m.x, m.y, m.z); m.rig.rotation.y = m.h; if (this.bus.cabin === this) this.bus.cabin = null; if (this.bus.crowd) this.bus.crowd.visible = true; }
  // ---- the conductor
  serve(z, side = 1) { const m = this.mate; m.path = [...(m.state === 'hang' ? [[.5, 1.53], [0, 1.53]] : m.state === 'call' ? [[1.8, 1.8], [.8, 1.53], [0, 1.53]] : []), [-.06 * side, z]]; m.state = 'path'; m.then = 'serve'; m.face = side > 0 ? 1.9 : -1.9; m.pace = 1.2; }
  back() { const m = this.mate; if (m.state === 'hang' || m.then === 'hang' && m.path.length) return; m.path = m.state === 'call' ? [[1.8, 1.8], [1.02, 1.5]] : [[0, 1.53], [.6, 1.53], [HANG.x, HANG.z]]; m.state = 'path'; m.then = 'hang'; m.pace = 1.6; }
  down() { const m = this.mate; if (m.state !== 'hang') return; m.path = [[1.75, 1.8], [2.0, 2.65]]; m.state = 'path'; m.then = 'call'; m.pace = 1.5; }

  tick(dt) {
    this.t += dt; const sp = this.speed, b = this.bus, T = this.t; { const a = b.a ?? (b.speed - this.was) / Math.max(dt, .001); this.was = b.speed ?? 0; this.acc += (clamp(a, -9, 5) - this.acc) * ease(6, dt); const w = this.h0 == null ? 0 : wrap(b.h - this.h0) / Math.max(dt, .001) * sp; this.h0 = b.h; this.turn += (clamp(w, -8, 8) - this.turn) * ease(4, dt); }
    for (const q of [this.mate, ...this.list]) {
      q.t += dt; const r = q.rig;
      if (q.state === 'seated') { if (q.hero) { pose(q.hero, 'sit', q.t); this.sway(q.hero, .5); settle(q.hero, ease(9, dt)); q.hero.position.set(q.x, q.y, q.z); q.hero.rotation.set(0, 0, 0); q.after?.(q.hero, dt); } else if (q.live) { const p = this.low(q); pose(p, q.says > this.t ? 'talk' : 'sit', q.t); if (q.says > this.t) { pose(p, 'sit', q.t); p.userData.torso.rotation.y = q.look_ ?? 0; p.userData.arms[1].k.rotation.x -= .5 + Math.sin(q.t * 5) * .25; } this.sway(p, .5); settle(p, ease(8, dt)); } continue; }
      if (q.state === 'sit' || q.state === 'rise') { this.bench(q, dt); continue; }
      if (q.state === 'path') { // the bus has pulled away from somebody who was still outside
        if (!q.mate && !q.world && q.x > 1.26 && sp > .4) { const out = q.out; [q.x, q.z] = this.world(q.x, q.z); q.path = out ? q.path.map(p => this.world(...p)) : []; q.h = wrap(q.h + b.h); q.y += this.root.position.y; q.world = true; this.scene.add(r); if (!out) { q.state = 'queue'; q.missed = true; if (q.seat != null) this.used.delete(q.seat); q.seat = null; } else q.state = 'gone'; continue; }
        if (this.follow(q, dt)) { q.state = q.then; q.t = 0; if (q.then === 'gone') { [q.x, q.z] = this.world(q.x, q.z); q.world = true; q.h = wrap(q.h + b.h); q.y += this.root.position.y; this.scene.add(r); } }
        if (!q.mate && !q.out && !q.aboard && q.x < .9) { q.aboard = true; q.on?.(q); } if (q.out && q.aboard && q.x > 1.3) { q.aboard = false; if (q.seat != null) this.used.delete(q.seat); q.seat = null; q.off?.(q); } continue; }
      if (q.state === 'gone') { if (q.path.length) this.follow(q, dt); else { pose(r, 'idle', q.t); settle(r, ease(8, dt)); } if (this.adopt?.(q)) { this.list = this.list.filter(o => o !== q); q.low?.removeFromParent(); q.sat?.removeFromParent(); } else if (!q.hero && (q.t > 16 || hyp(q.x - b.x, q.z - b.z) > 46)) this.remove(q); continue; }
      if (q.state === 'queue') { const d = hyp(q.x - b.x, q.z - b.z); if (q.missed && d > 60) { this.remove(q); continue; } const wave = !q.missed && d < 34 && d > 9 && sp > 1; pose(r, wave ? 'wave' : 'idle', q.t); const want = d < 40 ? Math.atan2(b.x - q.x, b.z - q.z) : q.h; q.h += clamp(wrap(want - q.h), -dt * 2.5, dt * 2.5); r.position.set(q.x, q.y, q.z); r.rotation.set(0, q.h, 0); settle(r, ease(8, dt)); r.visible = d < 90; continue; }
      if (q.state === 'hang') { hang(r, q.t); q.x += (HANG.x - q.x) * ease(8, dt); q.z += (HANG.z - q.z) * ease(8, dt); q.h += wrap(HANG.h - q.h) * ease(7, dt); }
      else if (q.state === 'serve') { pose(r, 'talk', q.t); q.h += wrap(q.face - q.h) * ease(6, dt); reach(r, 1, at.set(.16, .14 + Math.sin(q.t * 3) * .015, .3), .3); }
      else if (q.state === 'call') { pose(r, 'talk', q.t); q.h += wrap(1.9 - q.h) * ease(5, dt); reach(r, 0, at.set(-.34, .5 + Math.sin(q.t * 5) * .1, .3), .3); }
      else { pose(r, 'idle', q.t); const s = (q.slot?.[0] ?? q.x) > 0 ? 1 : 0; q.h += wrap((q.face ?? 0) - q.h) * ease(5, dt); if (!q.loose) reach(r, s, at.set((s ? 1 : -1) * .2, .74 / q.size, .05), .3); }
      if (q.says > this.t) r.userData.torso.rotation.y += Math.sin(q.t * 4) * .1;
      this.sway(r, 1); q.y += (this.level(q.x, q.z) - q.y) * ease(10, dt); r.position.set(q.x, q.y, q.z); r.rotation.set(0, q.h, 0); q.after?.(r, dt); settle(r, ease(9, dt));
    }
  }
  // Everybody leans when the bus brakes, pulls away or takes a bend.
  sway(p, k) { const { hips, torso } = p.userData, h = p.rotation.y, f = -this.acc * .022 * k, l = this.turn * .018 * k, c = Math.cos(h), s = Math.sin(h); hips.rotation.x += (f * c + l * s) * .4; torso.rotation.x += f * c + l * s; torso.rotation.z -= f * s - l * c + Math.sin(this.t * 7.3) * .004 * Math.min(6, this.speed) * k; }
  follow(q, dt) {
    const p = q.path[0], r = q.rig; if (!p) return true; const dx = p[0] - q.x, dz = p[1] - q.z, d = hyp(dx, dz); let v = q.pace ?? 1.3, stop = false;
    if (p[2] && d < .35 && !q.mate) { if (this.blocked(q)) stop = true; else p[2] = 0; } else if (!q.world && !q.mate && !q.out && q.x > 1.6 && this.list.some(o => o !== q && !o.world && !o.out && o.state === 'path' && o.door === q.door && o.path.length <= q.path.length && o.t > q.t && hyp(o.x - q.x, o.z - q.z) < .62)) stop = true;
    if (!q.world && q.x < 1.5 && q.x > .5) v *= .72; if (stop) v = 0; if (d < Math.max(.05, v * dt)) { q.x = p[0]; q.z = p[1]; q.path.shift(); } else if (v) { q.x += dx / d * v * dt; q.z += dz / d * v * dt; }
    if (v && d > .1) q.h += clamp(wrap(Math.atan2(dx, dz) - q.h), -dt * 7, dt * 7); q.phase += v * 3.35 / q.size * dt; v ? pose(r, 'walk', q.phase, clamp((v - 1.5) / 3, -.25, 1)) : pose(r, 'idle', q.t);
    const door = !q.world && q.x < 1.55 && q.x > .5; if (door) { r.userData.torso.rotation.x += .16; reach(r, q.out ? 0 : 0, at.set(-.27, .34, .26), .3); } if (!q.world && this.speed > .5) this.sway(r, 1);
    const y = q.world ? this.height(q.x, q.z) : this.level(q.x, q.z); q.y += (y - q.y) * ease(11, dt); r.visible = true; const shade = r.userData.fold; if (shade) shade.visible = q.world || q.x > 2.1; /* a parasol is closed at the door */ r.position.set(q.x, q.y, q.z); r.rotation.set(0, q.h, 0); q.after?.(r, dt); settle(r, ease(10, dt)); return !q.path.length;
  }
  // Slide in along the bench and sit down, or the other way round.
  bench(q, dt) {
    const [X, Y, Z] = BUS.seats[q.seat], up = q.state === 'rise', k = clamp(q.t / .95), e = up ? 1 - k : k, side = smooth(clamp(e / .5)), down = smooth(clamp((e - .42) / .58)), p = down > .02 && e > .42 ? this.low(q) : q.rig; if (q.rig !== p) q.rig.visible = false; else { q.rig.visible = true; if (q.low) q.low.visible = false; if (q.hero) q.hero.visible = false; } if (q.sat) q.sat.visible = false;
    if (q.hero && p === q.hero && p.parent !== this.body) this.body.add(p); p.visible = true; q.x = .1 + (X - .1) * side; q.z = Z + .3 * (1 - down); q.y = F + (Y - F) * down; q.h += wrap(0 - q.h) * ease(9, dt); if (p !== q.last) { q.last = p; pose(p, 'idle', q.t); settle(p, 1); } if (down > .05) pose(p, 'sit', q.t); else { q.phase += dt * 5; pose(p, side < 1 && side > 0 ? 'walk' : 'idle', q.phase, -.25); } settle(p, ease(9, dt)); p.position.set(q.x, q.y, q.z); p.rotation.set(0, q.h, 0);
    if (k < 1) return; q.t = 0; if (up) { q.rig.visible = true; if (q.low) q.low.visible = false; if (q.hero) q.hero.visible = false; q.x = .1; q.state = 'path'; return; } q.state = 'seated'; q.x = X; q.z = Z; q.y = Y; q.done?.(q); if (q.hero || q.live) return; q.rig.visible = false; if (q.low) q.low.visible = false; q.sat ??= sitter(q.look); q.sat.scale.setScalar(q.size); q.sat.position.set(X, Y, Z); q.sat.visible = true; if (q.sat.parent !== this.body) this.body.add(q.sat);
  }
}
