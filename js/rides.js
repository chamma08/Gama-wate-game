// Waiting passengers, the current ride, moods, fares and tips.
import * as THREE from 'three';
import { PLACES, CORNERS } from './town.js';
import { PASSENGERS } from './passengers.js';
import { person, pose, settle, seatedLook, goat } from './models.js';
import { pick } from './builder.js';
import { Walker, resolve } from './vehicles.js';
import { Boarding, guestSeat, guestPose, swing } from './doors.js';

const RADIUS = 4.4, STOPS = [...PLACES, ...CORNERS], walk = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
export { STOPS as PICKUPS };
let beam;
function marker(scene, color) {
  if (!beam) { const c = document.createElement('canvas'); c.width = 1; c.height = 64; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,.6)'); g.fillStyle = f; g.fillRect(0, 0, 1, 64); beam = new THREE.CanvasTexture(c); }
  const g = new THREE.Group(), base = { color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS, 2.2, 40, 1, true), new THREE.MeshBasicMaterial({ ...base, map: beam, opacity: .55 })); wall.position.y = 1.1;
  const tall = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 40, 12, 1, true), new THREE.MeshBasicMaterial({ ...base, map: beam, opacity: .55 })); tall.position.y = 20;
  const ring = new THREE.Mesh(new THREE.RingGeometry(RADIUS - .22, RADIUS, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...base, opacity: .9 })); ring.position.y = .2;
  g.add(wall, tall, ring); g.visible = false; scene.add(g); return g;
}

// Somebody who walks to the door by themselves: the standing figure outside, the sitting one inside.
class Guest {
  constructor(cast, x, z, h, y) { Object.assign(this, { cast, up: furl(cast.up, true), circles: [0], r: .3 }); Walker.prototype.reset.call(this, x, z, h); this.y = y; }
  update(dt, dx, dz, run, jump, world) { return Walker.prototype.update.call(this, dt, dx, dz, run === true ? 3.1 : run || 2, jump, world); }
  crouch() {}
  // Stand and look at something.
  face(o, dt) { const a = Math.atan2(o.x - this.x, o.z - this.z) - this.h; this.h += Math.atan2(Math.sin(a), Math.cos(a)) * (1 - Math.exp(-6 * dt)); this.vx = this.vz = this.speed = 0; this.up.rotation.set(0, this.h, 0); this.idle += dt; }
  figure(sitting) { const { up, sat } = this.cast, now = sitting ? sat : up, old = sitting ? up : sat; if (now !== this.shown) { if (this.shown) { const a = old.userData.joints, b = now.userData.joints; if (a && b) b.forEach((j, i) => { if (a[i]) { j.q.copy(a[i].q); j.y = a[i].y; } }); } this.shown = now; old.removeFromParent(); this.scene.add(now); } return now; }
}
// An umbrella is only open while somebody stands and waits.
const furl = (p, on) => { p.userData.fold?.scale.set(on ? .13 : 1, 1, on ? .13 : 1); return p; }, probe = { h: 0 };

export class Rides {
  // me.body is what the player controls now; me.taxi says whether it can take a passenger.
  constructor(scene, me, say) {
    this.scene = scene; this.me = me; this.say = say; this.goal = marker(scene, '#ff4d7a'); this.slots = [0, 1, 2, 3].map(() => ({ mark: marker(scene, '#f7b925'), ride: null, wait: 0 }));
    // Each passenger is built once and reused, so nobody appearing causes a stutter.
    this.cast = Object.fromEntries(PASSENGERS.map(p => { const up = person(p.look), sat = person(seatedLook(p.look)); if (p.goat) { const g = goat(); g.position.set(.42, -.22, .1); g.scale.setScalar(.85); sat.add(g); } return [p.id, { up, sat }]; }));
    for (const c of Object.values(this.cast)) for (const p of [c.up, c.sat]) { pose(p, 'idle', 0); settle(p, 1); } this.leaving = []; this.reset();
  }
  reset() {
    for (const c of Object.values(this.cast)) { c.up.removeFromParent(); c.sat.removeFromParent(); }
    for (const s of this.slots) { s.ride = null; s.wait = 0; s.mark.visible = false; }
    if (this.gate) swing(this.gate, 0, 1); this.gate = null; this.current = null; this.leaving = []; this.goal.visible = false; this.recent = []; this.done = []; this.earned = 0; this.streak = 0; this.lost = 0;
  }
  spawn(slot, first) {
    const body = this.me.body, busy = this.slots.filter(s => s.ride).map(s => s.ride), out = [...this.recent, ...busy.map(b => b.type.id), ...this.leaving.map(l => l.id), this.current?.type.id], types = PASSENGERS.filter(p => !out.includes(p.id));
    if (!types.length) { slot.wait = 3; return; }
    const type = pick(first ? types.filter(t => t.id !== 'goat' && t.id !== 'fish') : types); this.recent.push(type.id); if (this.recent.length > 2) this.recent.shift();
    const key = pick(type.to), to = PLACES.find(p => p.key === key), far = STOPS.filter(s => s !== to && s !== this.last && !busy.some(b => b.from === s) && walk(s, to) > 70 && walk(s, to) < 300 && walk(s, body) > 24);
    const close = far.filter(s => walk(s, body) < (first ? 60 : 95)), from = pick(!busy.some(b => walk(b.from, body) < 95) && close.length ? close : far); if (!from) { slot.wait = 2; return; }
    const dist = walk(from, to), who = this.cast[type.id].up; furl(who, false); who.position.set(from.x, .15, from.z + (from.sea ? 5 : -3.7)); this.scene.add(who);
    slot.ride = { type, from, to, who, dist, fare: Math.round((90 + dist * 1.7) * type.fare / 10) * 10, par: 8 + dist / 9, mood: 100, time: 0, state: 'waiting', talk: 0, extra: 0, face: 0 }; slot.mark.position.set(from.x, 0, from.z);
  }
  // In the village nobody stands by the road for just anybody: a passenger waits only where a hire was taken in DropMe (dropme.js). The challenge has them everywhere: auto.
  auto = true;
  get booked() { return this.slots[0].ride; }
  book({ type, from, to, dist, fare }) {
    const slot = this.slots[0], who = this.cast[type.id].up; for (const l of this.leaving) if (l.id === type.id) l.guest?.up.removeFromParent(); this.leaving = this.leaving.filter(l => l.id !== type.id); furl(who, false); who.position.set(from.x, .15, from.z + (from.sea ? 5 : -3.7)); who.rotation.set(0, 0, 0); who.visible = true; this.scene.add(who);
    slot.ride = { type, from, to, who, dist, fare, par: 8 + dist / 9, mood: 100, time: 0, state: 'waiting', talk: 0, extra: 0, face: 0 }; slot.mark.position.set(from.x, 0, from.z);
  }
  // The hire is off: whoever waited walks away.
  unbook() {
    const s = this.slots[0], r = s.ride; if (!r) return; s.ride = null; s.mark.visible = false; furl(r.who, true); const p = r.who.position, guest = new Guest(this.cast[r.type.id], p.x, p.z, r.who.rotation.y, p.y); guest.scene = this.scene; this.leaving.push({ who: r.who, id: r.type.id, v: this.me.body, at: [p.x, p.z], t: 0, happy: false, go: null, guest, past: true, off: 2.7 });
  }
  // The vehicle waits while somebody is at the door.
  get hold() { return this.current?.state === 'boarding' || this.leaving.some(l => l.go); }
  free(g) { return (x, z) => { Object.assign(probe, { x, z, vx: 0, vz: 0 }); resolve(probe, [0], .28, this.world, g); return Math.hypot(probe.x - x, probe.z - z) < .16; }; }
  // Which side of the vehicle a place is on.
  sideOf(v, x, z) { return (x - v.x) * Math.cos(v.h) - (z - v.z) * Math.sin(v.h) < 0 ? -1 : 1; }
  door(v, g, out, side) { const go = new Boarding(v, g, this.free(g), out, true, side); this.gate = go.door ? v : null; this.near = go.side; return go; }
  seated(v, r) { const { up, sat } = this.cast[r.type.id]; up.removeFromParent(); sat.position.set(0, 0, 0); sat.rotation.set(0, 0, 0); sat.visible = true; guestSeat(v).add(sat); pose(sat, guestPose(v)); settle(sat, 1); }
  get load() { const t = this.current?.type; return { pull: t?.pull ?? 1, speed: t?.speed ?? 1 }; }
  get target() { if (this.current) return this.current.to; if (!this.me.taxi) return null; let b = null; for (const s of this.slots) if (s.ride && (!b || walk(s.ride.from, this.me.body) < walk(b, this.me.body))) b = s.ride.from; return b; }
  get offer() { const p = this.me.body; return this.current || !this.me.taxi ? null : this.slots.find(s => s.ride && Math.hypot(s.ride.from.x - p.x, s.ride.from.z - p.z) < 13)?.ride; }
  talk(kind, force) { const r = this.current; if (!r || !force && r.talk > 0) return; r.talk = 2.6; this.say(r.type.name, pick(r.type.say[kind]), r.type); }
  crash(power, cushion) { const r = this.current; if (!r) return; r.mood -= Math.min(26, 6 + power * 1.2) * r.type.bump * cushion; this.talk('bump', true); }
  pothole(cushion) { const r = this.current; if (!r) return; r.mood -= 6 * r.type.bump * cushion; this.talk('bump'); }
  nearMiss() { const r = this.current; if (!r) return 0; r.mood = Math.min(100, r.mood + r.type.thrill); this.talk('near', true); const tip = r.type.thrill > 5 ? 30 : 10; r.extra += tip; return tip; }

  // Returns an event object when something worth announcing happens.
  update(dt, t, open) {
    const p = this.me.body, taxi = this.me.taxi, r = this.current;
    for (const s of this.slots) {
      if (!s.ride) { s.mark.visible = false; s.wait -= dt; if (open && this.auto && s.wait <= 0) this.spawn(s, !this.done.length && !this.lost); continue; }
      const q = s.ride, w = q.who; s.mark.visible = !r && taxi; w.visible = Math.hypot(w.position.x - p.x, w.position.z - p.z) < 130; if (!w.visible) continue;
      { const call = taxi && !r; pose(w, call ? 'wave' : 'idle', t); furl(w, !call); } w.rotation.y = Math.atan2(p.x - w.position.x, p.z - w.position.z);
    }
    this.leaving = this.leaving.filter(l => this.depart(l, dt, t));
    if (!r) {
      const s = taxi && this.slots.find(s => s.ride && Math.hypot(s.ride.from.x - p.x, s.ride.from.z - p.z) < RADIUS); if (!s || Math.abs(p.speed) > 2 || !open || this.hold) return null;
      const ride = this.current = s.ride; s.ride = null; s.wait = 5; this.last = ride.from; ride.state = 'boarding'; const w = ride.who; ride.guest = new Guest(this.cast[ride.type.id], w.position.x, w.position.z, w.rotation.y, w.position.y); ride.guest.scene = this.scene; w.visible = true; ride.go = null;
      this.goal.position.set(ride.to.x, 0, ride.to.z); this.goal.visible = true; for (const o of this.slots) o.mark.visible = false; this.talk('board', true); return { type: 'board', ride };
    }
    r.talk -= dt;
    if (r.state === 'boarding') {
      const g = r.guest; if (Math.abs(p.speed) > .15) { g.face(p, dt); pose(g.up, 'idle', t); return null; } // the vehicle is still rolling
      r.go ??= this.door(p, g, false, this.sideOf(p, g.x, g.z)); if (!r.there) { r.there = r.go.approach(dt, this.world); g.idle += dt; return null; }
      g.idle += dt; if (r.go.update(dt, n => this.sound(n))) { r.state = 'riding'; this.gate = null; this.seated(p, r); } return null;
    }
    r.time += dt; if (r.time > r.par) { r.mood -= 2.9 * r.type.hurry * dt; if (r.talk < -5) this.talk('late'); }
    if (r.mood <= 0) { this.streak = 0; this.lost++; this.talk('quit', true); this.leave(r, false); return { type: 'quit', ride: r }; }
    if (Math.hypot(r.to.x - p.x, r.to.z - p.z) < RADIUS && Math.abs(p.speed) < 2) {
      const stars = Math.max(1, Math.ceil(r.mood / 20)); this.streak = stars >= 4 ? this.streak + 1 : 0; const bonus = Math.min(.5, Math.max(0, this.streak - 1) * .1), tip = Math.round((r.fare * .7 * (r.mood / 100) ** 1.5 + r.extra + r.fare * bonus) / 10) * 10, pay = r.fare + tip;
      this.earned += pay; this.done.push({ name: r.type.name, to: r.to.name, stars, pay }); this.talk(stars >= 4 ? 'good' : 'poor', true); this.leave(r, stars >= 4); return { type: 'paid', ride: r, pay, tip, stars, streak: this.streak };
    }
    if (r.type.goat && (r.goatIn = (r.goatIn ?? 3) - dt) <= 0) { r.goatIn = 3.5 + Math.random() * 3; if (p.speed > 6) { p.nudge = (Math.random() < .5 ? -1 : 1) * .5; return { type: 'goat' }; } }
    return null;
  }
  leave(r, happy) {
    const p = this.me.body, w = r.who, there = Math.hypot(r.to.x - p.x, r.to.z - p.z) < RADIUS, at = there ? [r.to.x, r.to.z + (r.to.sea ? 5 : -3.7)] : null;
    w.visible = true; this.leaving.push({ who: w, id: r.type.id, v: p, at, t: 0, happy, go: 1 }); this.current = null; this.goal.visible = false;
  }
  // Out of the door, over to the pavement, a wave, and on their way.
  depart(l, dt, t) {
    const v = l.v, cast = this.cast[l.id]; if (l.go) {
      if (Math.abs(v.speed) > .15) return true; // not before it stands still
      if (l.go === 1) { const g = l.guest = new Guest(cast, v.x, v.z, v.h, 0); g.scene = this.scene; g.shown = cast.sat; l.at ??= [v.x + Math.cos(v.h) * 3.4, v.z - Math.sin(v.h) * 3.4]; l.go = this.door(v, g, true, this.sideOf(v, ...l.at)); const s = l.go.stand; g.y = this.world.town.height(s.x, s.z); cast.sat.removeFromParent(); this.scene.add(cast.sat); }
      l.guest.idle += dt; if (!l.go.update(dt, n => this.sound(n))) return true; const { x, z } = l.go.stand, g = l.guest; Object.assign(g, { x, z, h: cast.up.rotation.y, kind: '', mix: 0, vx: 0, vz: 0 }); cast.sat.removeFromParent(); l.go = null; this.gate = null; l.t = 0; return true;
    }
    const g = l.guest, me = this.me.body, dx = l.at[0] - g.x, dz = l.at[1] - g.z, d = Math.hypot(dx, dz), far = Math.hypot(me.x - g.x, me.z - g.z); l.t += dt; l.off = (l.off ?? 0) + (l.past ? dt : 0);
    if (!l.past && (d < .5 || l.t > 6)) l.past = true; if (!l.past) g.update(dt, dx / d, dz / d, 1.7, false, this.world); else if (l.off < 2.6) { g.idle += dt; g.face(me, dt); pose(g.up, l.happy ? 'wave' : 'idle', t); settle(g.up, 1 - Math.exp(-9 * dt)); g.kind = ''; g.mix = 0; }
    else { const way = l.way ??= Math.sign(g.x - me.x) || 1; g.update(dt, way, 0, 1.45, false, this.world); if (g.speed < .3) l.still = (l.still ?? 0) + dt; if (l.still > .6) { l.way = -way; l.still = 0; } }
    if (l.off < 12 && (far < 30 || l.off < 5)) return true; g.up.removeFromParent(); return false;
  }
}
