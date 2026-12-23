// Waiting passengers, the current ride, moods, fares and tips.
import * as THREE from 'three';
import { PLACES, CORNERS } from './town.js';
import { PASSENGERS } from './passengers.js';
import { person, pose, seatedLook, goat } from './models.js';
import { pick } from './builder.js';

const RADIUS = 4.4, STOPS = [...PLACES, ...CORNERS], walk = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
let beam;
function marker(scene, color) {
  if (!beam) { const c = document.createElement('canvas'); c.width = 1; c.height = 64; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 0, 64); f.addColorStop(0, 'rgba(255,255,255,0)'); f.addColorStop(1, 'rgba(255,255,255,.6)'); g.fillStyle = f; g.fillRect(0, 0, 1, 64); beam = new THREE.CanvasTexture(c); }
  const g = new THREE.Group(), base = { color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false };
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RADIUS, RADIUS, 2.2, 40, 1, true), new THREE.MeshBasicMaterial({ ...base, map: beam, opacity: .55 })); wall.position.y = 1.1;
  const tall = new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, 40, 12, 1, true), new THREE.MeshBasicMaterial({ ...base, map: beam, opacity: .55 })); tall.position.y = 20;
  const ring = new THREE.Mesh(new THREE.RingGeometry(RADIUS - .22, RADIUS, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...base, opacity: .9 })); ring.position.y = .2;
  g.add(wall, tall, ring); g.visible = false; scene.add(g); return g;
}

export class Rides {
  // me.body is what the player controls now; me.taxi says whether it can take a passenger.
  constructor(scene, me, say) {
    this.scene = scene; this.me = me; this.say = say; this.goal = marker(scene, '#ff4d7a'); this.slots = [0, 1, 2, 3].map(() => ({ mark: marker(scene, '#f7b925'), ride: null, wait: 0 }));
    // Each passenger is built once and reused, so nobody appearing causes a stutter.
    this.cast = Object.fromEntries(PASSENGERS.map(p => { const up = person(p.look), sat = person(seatedLook(p.look)); if (p.goat) { const g = goat(); g.position.set(.42, -.22, .1); g.scale.setScalar(.85); sat.add(g); } return [p.id, { up, sat }]; }));
    this.leaving = []; this.reset();
  }
  reset() {
    for (const c of Object.values(this.cast)) { c.up.removeFromParent(); c.sat.removeFromParent(); }
    for (const s of this.slots) { s.ride = null; s.wait = 0; s.mark.visible = false; }
    this.current = null; this.leaving = []; this.goal.visible = false; this.recent = []; this.done = []; this.earned = 0; this.streak = 0; this.lost = 0;
  }
  spawn(slot, first) {
    const body = this.me.body, busy = this.slots.filter(s => s.ride).map(s => s.ride), out = [...this.recent, ...busy.map(b => b.type.id), this.current?.type.id], types = PASSENGERS.filter(p => !out.includes(p.id));
    const type = pick(first ? types.filter(t => t.id !== 'goat' && t.id !== 'fish') : types); this.recent.push(type.id); if (this.recent.length > 2) this.recent.shift();
    const key = pick(type.to), to = PLACES.find(p => p.key === key), far = STOPS.filter(s => s !== to && s !== this.last && !busy.some(b => b.from === s) && walk(s, to) > 70 && walk(s, to) < 300 && walk(s, body) > 24);
    const close = far.filter(s => walk(s, body) < (first ? 60 : 95)), from = pick(!busy.some(b => walk(b.from, body) < 95) && close.length ? close : far); if (!from) { slot.wait = 2; return; }
    const dist = walk(from, to), who = this.cast[type.id].up; this.leaving = this.leaving.filter(l => l.who !== who); who.position.set(from.x, .15, from.z + (from.sea ? 5 : -3.7)); this.scene.add(who);
    slot.ride = { type, from, to, who, dist, fare: Math.round((90 + dist * 1.7) * type.fare / 10) * 10, par: 8 + dist / 9, mood: 100, time: 0, state: 'waiting', talk: 0, extra: 0, face: 0 }; slot.mark.position.set(from.x, 0, from.z);
  }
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
      if (!s.ride) { s.mark.visible = false; s.wait -= dt; if (open && s.wait <= 0) this.spawn(s, !this.done.length && !this.lost); continue; }
      const q = s.ride, w = q.who; s.mark.visible = !r && taxi; w.visible = Math.hypot(w.position.x - p.x, w.position.z - p.z) < 130; if (!w.visible) continue;
      pose(w, taxi && !r ? 'wave' : 'idle', t); w.rotation.y = Math.atan2(p.x - w.position.x, p.z - w.position.z);
    }
    this.leaving = this.leaving.filter(l => { l.t += dt; const k = Math.min(1, l.t / 1.1), dx = l.tx - l.x, dz = l.tz - l.z; l.who.position.set(l.x + dx * k, .15, l.z + dz * k); if (k < 1) { l.who.rotation.y = Math.atan2(dx, dz); pose(l.who, 'walk', l.t * 9, .2); } else { l.who.rotation.y = Math.atan2(p.x - l.tx, p.z - l.tz); pose(l.who, l.happy ? 'wave' : 'idle', t); } if (l.t > 5) l.who.removeFromParent(); return l.t <= 5; });
    if (!r) {
      const s = taxi && this.slots.find(s => s.ride && Math.hypot(s.ride.from.x - p.x, s.ride.from.z - p.z) < RADIUS); if (!s || Math.abs(p.speed) > 2 || !open) return null;
      const ride = this.current = s.ride; s.ride = null; s.wait = 5; this.last = ride.from; ride.state = 'boarding'; ride.sx = ride.who.position.x; ride.sz = ride.who.position.z; ride.hop = 0;
      this.goal.position.set(ride.to.x, 0, ride.to.z); this.goal.visible = true; for (const o of this.slots) o.mark.visible = false; this.talk('board', true); return { type: 'board', ride };
    }
    r.talk -= dt;
    if (r.state === 'boarding') {
      r.hop += dt / .8; const k = Math.min(1, r.hop), e = k * .82; r.who.position.set(r.sx + (p.x - r.sx) * e, .15, r.sz + (p.z - r.sz) * e); r.who.rotation.y = Math.atan2(p.x - r.sx, p.z - r.sz); pose(r.who, 'walk', r.hop * 10, .4);
      if (k === 1) { r.state = 'riding'; r.who.removeFromParent(); if (!p.hidden) { const sat = this.cast[r.type.id].sat; p.seat.add(sat); pose(sat, p.pose === 'bike' ? 'bike' : 'sit'); } } return null;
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
    const p = this.me.body, w = r.who, there = Math.hypot(r.to.x - p.x, r.to.z - p.z) < RADIUS, at = there ? [r.to.x, r.to.z + (r.to.sea ? 5 : -3.7)] : [p.x + Math.cos(p.h) * 2.6, p.z - Math.sin(p.h) * 2.6];
    this.cast[r.type.id].sat.removeFromParent(); w.visible = true; this.scene.add(w); this.leaving.push({ who: w, x: p.x + (at[0] - p.x) * .3, z: p.z + (at[1] - p.z) * .3, tx: at[0], tz: at[1], t: 0, happy }); this.current = null; this.goal.visible = false;
  }
}
