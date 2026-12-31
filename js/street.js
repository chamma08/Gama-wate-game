// What happens between people in the street: somebody is knocked down, somebody hits back, a driver gets out to look at the damage, an ambulance comes, a bag is snatched.
import * as THREE from 'three';
import { Athlete, gesture, lengthOf } from './sport.js';
import { resolve } from './vehicles.js';
import { reach } from './models.js';
import { Fight, FISTS } from './fight.js';
import { Quarrel } from './quarrel.js';
import { Arrest, carrying, tuck } from './arrest.js';
import { Builder, M, gloss } from './builder.js';
import { Patrol, MEDIC, roadSpot } from './patrol.js';
import { route } from './town.js';
import { shelter } from './sky.js';
import { save, store } from './save.js';
import { LAW as L, HURT, rupees } from './text.js';
import { ask, tell } from './talk.js';
import { lasts } from './voice.js';
import { sfx } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), rnd = (a, b) => a + Math.random() * (b - a), some = l => l[Math.floor(Math.random() * l.length)];
const grip = new THREE.Vector3(), pushing = p => { for (const i of [0, 1]) reach(p, i, grip.set(i ? .22 : -.22, .04, .3), .33); }; // both hands on the bar of the stretcher
export const isChild = c => c.p.scale.x < .9;

export class Street {
  // o: scene, town, world, people, traffic, me, walker, fleet, damage, puffs, popup, voice(who, female, text, at, loud), goTo, deal, life, story, shake, seen(x, z), open, law (set later)
  constructor(o) { Object.assign(this, o); this.t = 0; this.list = []; this.swing = null; this.mad = 0; this.low = null; this.amb = null; this.next = 130; this.wallet = null; this.back = 0; this.v3 = new THREE.Vector3(); this.arrest = new Arrest(this); this.fight = new Fight(this); this.quarrel = new Quarrel(this); }
  get free() { return this.open() && !this.story.busy; }

  // ---- people with a body of their own
  // Somebody walking by stops following the pavement and does what happens to them.
  take(c, state) { if (c.body) { this.set(c.body, state); return c.body; } if (c.pal) this.people.partOf(c); const a = new Athlete(null, this.scene, c.p); a.owned = false; a.put(c.x, c.z, c.face); a.floor = a.y = c.y ?? this.town.height(c.x, c.z); a.phase = c.phase; const b = c.body = { a, c, role: 'folk', female: !!c.p.userData.look.female, hp: 30, brave: !c.p.userData.look.female && c.off % 1 < .62, key: 'folk' }; c.state = 'act'; c.hop = 0; this.enlist(b, state); return b; }
  // Somebody new, such as a driver who gets out.
  add(look, x, z, h, role, state, o = {}) { const a = new Athlete(look, this.scene); a.floor = a.y = this.town.height(x, z); a.put(x, z, h); const b = { a, role, female: !!look.female, hp: 34, brave: true, key: role, ...o }; this.enlist(b, state); return b; }
  enlist(b, state) { b.a.host = this; b.a.key = b.key; b.a.body = b; this.list.push(b); this.set(b, state); }
  set(b, state) { if (state !== 'fight' && b.max && b.a.tweak === FISTS) { b.a.tweak = null; b.a.back = false; b.plan = b.land = null; } b.state = state; b.t = 0; b.a.rest = 'idle'; if (b.a.act && state !== 'stun') b.a.act = null; }
  drop(b) { const i = this.list.indexOf(b); if (i >= 0) this.list.splice(i, 1); b.gone = true; const { a, c } = b; a.tweak = null; b.bag?.removeFromParent(); b.bag = null; if (b.car) { b.car.out = false; b.car.fell = 0; b.car.stun = Math.min(b.car.stun, .3); } if (c) { a.lie = 0; c.p.rotation.set(0, a.h, 0); c.body = null; Object.assign(c, { x: a.x, z: a.z, face: a.h, h: a.h, vx: 0, vz: 0, y: null, kind: '' }); if (c.state === 'act') this.people.rejoin(c); } else a.gone(); }
  clear() { this.fight.clear(); this.arrest.end(); this.pick?.clear(); for (const b of [...this.list]) this.drop(b); this.amb?.p.gone(); this.amb?.bed?.removeFromParent(); this.amb = null; this.low = null; this.swing = null; this.lose(); if (this.wallet) { this.wallet.m.removeFromParent(); this.wallet = null; } }
  say(b, text, loud = true) { b.until = this.t + lasts(text); this.voice(b, b.female, text, () => this.v3.set(b.a.x, b.a.y + (b.a.lie > .5 ? .9 : b.state === 'sit' ? 1.35 : 1.95), b.a.z), loud); return b.until - this.t; }
  near(x, z, r, f = () => true) { return this.people.list.filter(c => c.state !== 'away' && c.state !== 'act' && c.state !== 'board' && hyp(c.x - x, c.z - z) < r && f(c)).sort((a, b) => hyp(a.x - x, a.z - z) - hyp(b.x - x, b.z - z)); }
  // Is there nothing solid between two places?
  sees(x0, z0, x1, z1) { const d = hyp(x1 - x0, z1 - z0), n = Math.ceil(d / 1.2); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (this.town.near(x, z).boxes.some(b => b.h > 1.6 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) return false; } return true; }
  // Walk or run to a place: straight when the way is clear, otherwise by the road.
  walk(b, x, z, top, dt) {
    const a = b.a; if ((b.look_ = (b.look_ ?? 0) - dt) <= 0) { b.look_ = .7; b.straight = hyp(x - a.x, z - a.z) < 5 || this.sees(a.x, a.z, x, z); if (!b.straight) { b.way = route(a, { x, z }).slice(1); while (b.way.length > 1 && this.sees(a.x, a.z, b.way[1].x, b.way[1].z) && hyp(b.way[0].x - a.x, b.way[0].z - a.z) < 14) b.way.shift(); } }
    if (b.straight || !b.way?.length) a.go(x, z, top); else { if (b.way.length > 1 && hyp(b.way[0].x - a.x, b.way[0].z - a.z) < 1.6) b.way.shift(); a.go(b.way[0].x, b.way[0].z, top); }
    if (a.speed < .5 && b.t > .6) { b.stuck = (b.stuck ?? 0) + dt; if (b.stuck > .7) { b.stuck = 0; b.side = this.t + .8; b.sway = Math.random() < .5 ? 1 : -1; } } else b.stuck = 0;
    if (b.side > this.t) { const dx = x - a.x, dz = z - a.z, l = hyp(dx, dz) || 1; a.go(a.x + (dz * b.sway + dx * .2) / l * 3, a.z + (-dx * b.sway + dz * .2) / l * 3, top); }
  }
  away(b, x, z, top, dt) { const a = b.a; if ((b.look_ = (b.look_ ?? 0) - dt) <= 0 || !b.to || a.speed < .7 && b.t > .5) { b.look_ = rnd(.5, .9); const h = Math.atan2(a.x - x, a.z - z) + (a.speed < .7 ? rnd(-1.7, 1.7) : rnd(-.35, .35)); b.to = [a.x + Math.sin(h) * 9, a.z + Math.cos(h) * 9]; } a.go(...b.to, top); }

  // ---- blows and falls
  // Somebody is thrown to the ground. dx, dz: the way they are pushed.
  fall(b, dx, dz, power) { const a = b.a, l = hyp(dx, dz) || 1; dx /= l; dz /= l; a.stop(); a.h = Math.atan2(-dx, -dz); a.face = a.h; a.vx = dx * Math.min(9, power * .62); a.vz = dz * Math.min(9, power * .62); this.set(b, 'fall'); b.power = power; a.play('tumble', { hold: true }); if (power > 6) { a.y = a.floor + .06; a.vy = Math.min(5.2, power * .33); } b.lie = 0; }
  // The player goes down.
  tumble(dx, dz, power) { const l = hyp(dx, dz) || 1, w = this.walker; dx /= l; dz /= l; w.h = Math.atan2(-dx, -dz); w.vx = w.vz = w.speed = 0; this.low = { t: 0, vx: dx * Math.min(8, power * .6), vz: dz * Math.min(8, power * .6), vy: power > 6 ? Math.min(3.6, power * .24) : 0, up: 0, stay: clamp(.7 + power * .09, .9, 2.4) }; this.swing = null; sfx.thud(); this.shake(.12); }
  lying(dt) {
    if (this.low.held) return this.arrest.hero(dt); const o = this.low, w = this.walker; o.t += dt; const k = Math.exp(-3.2 * dt); const over = o.over && (o.up > .02 || o.vy > 0); w.x += o.vx * dt; w.z += o.vz * dt; if (!over) { o.vx *= k; o.vz *= k; } w.vx = w.vz = 0; resolve(w, [0], .34, over ? this.open_ ??= { town: this.world.town, hulls: () => [] } : this.world, w); // over the bonnet, not through it
    o.up = Math.max(0, o.up + o.vy * dt); o.vy -= 11 * dt; w.y = this.town.height(w.x, w.z);
    const down = clamp(o.t / .34, 0, 1), rise = clamp((o.t - .34 - o.stay) / .85, 0, 1), lie = down * down * (3 - 2 * down) * (1 - rise * rise * (3 - 2 * rise)), up = w.up; if (rise > 0) gesture(up, 'tumble', .25 + rise * .25); else if (o.t < .5) gesture(up, 'tumble', o.t); else gesture(up, 'floored', (o.t - .5) % lengthOf('floored')); up.position.set(w.x, w.y + o.up + .13 * lie, w.z); up.rotation.set(-Math.PI / 2 * lie, w.h, 0, 'YXZ'); up.visible = true; if (rise >= 1) { this.low = null; w.kind = ''; w.mix = 0; up.rotation.set(0, w.h, 0, 'YXZ'); }
  }
  // Fists: fight.js knows the moves. x, z: the way the player wants to go.
  punch() { return this.fight.hit(false); }
  kick() { return this.fight.hit(true); }
  guarding() { return this.t < this.back; }
  block(x = 0, z = 0) { return this.fight.block(x, z); }
  target(r, wide) { const w = this.walker; let best = null, n = r; const only = this.story.busy; if (only && !this.brawl) return null; for (const b of this.list) { if (b.cast || ['fall', 'floored', 'rise', 'sit', 'gone'].includes(b.state) || b.role === 'medic') continue; const dx = b.a.x - w.x, dz = b.a.z - w.z, d = hyp(dx, dz); if (d < n && Math.abs(turnTo(w.h, Math.atan2(dx, dz))) < wide) { n = d; best = b; } } if (!only) for (const c of this.people.list) { if (c.state === 'away' || c.state === 'act' || c.state === 'board' || isChild(c)) continue; const dx = c.x - w.x, dz = c.z - w.z, d = hyp(dx, dz); if (d < n && Math.abs(turnTo(w.h, Math.atan2(dx, dz))) < wide) { n = d; best = c; } } return best; }
  overlay(dt, held) { this.fight.overlay(dt, held); }
  foes() { return this.fight.foes; }
  strike(q, power, name = 'cross') {
    const w = this.walker, b = q.a ? q : this.take(q, 'idle'), a = b.a, first = !b.hits, dx = a.x - w.x, dz = a.z - w.z, l = hyp(dx, dz) || 1;
    if (b.role === 'pick' || b.role === 'thief') { b.hits = (b.hits ?? 0) + 1; b.last = this.t; sfx.punch(power / 22); this.shake(.08); this.puffs.burst(a.x - dx / l * .2, a.y + 1.45, a.z - dz / l * .2, 3, '#e8dcc6', .13, .3); if (b.role === 'pick') return this.pick.struck(b, dx, dz); if (b.state === 'stalk') { this.lose(); this.set(b, 'flee'); b.for = 12; return; } return this.caught(b); }
    const innocent = b.state !== 'fight' && b.role !== 'police' && b.role !== 'thug' && !b.max; if (this.fight.land(b, power, name, dx, dz, l)) return; if (b.role === 'police') this.law.crime('cop', a, { who: b }); else if (first && innocent) { this.law.crime('punch', a, { who: b }); this.upset(a.x, a.z, b); }
    if (b.role === 'police') b.after = 'chase'; else if (b.after !== 'fight' || !b.brave) b.after = b.brave ? 'fight' : Math.random() < .7 ? 'flee' : 'cower'; const how = this.fight.shaken(b, name, dx, dz, l);
    if (how === 'out') { this.fall(b, dx, dz, name === 'upper' || name === 'fly' ? 6.6 : 4.6); b.floor = null; b.beaten = true; sfx.thud(); if (b.role === 'folk') this.law.karma(-3); this.say(b, some(HURT.fallen)); return; } if (first) this.say(b, b.after === 'fight' ? HURT.dare : some(HURT.stopIt));
  }
  // Those who stand around: some run, some shout, some only stare.
  upset(x, z, b) { let n = 0; for (const c of this.near(x, z, 13)) { if (isChild(c) || n > 2 && Math.random() < .6) { const q = this.take(c, 'flee'); q.for = rnd(5, 8); continue; } c.wary = this.t_ + 7; if (n++ === 0) setTimeout(() => { if (c.state !== 'away') this.voice(c, c.p.userData.look.female, some([HURT.noFight, HURT.police]), () => this.v3.set(c.x, (c.y ?? 0) + 1.95, c.z), true); }, 1300); } }

  // ---- accidents
  // The player's vehicle against people. Children always get away in time.
  runOver(v) {
    const sp = hyp(v.vx, v.vz); if (sp < 3.4) return; const s = Math.sin(v.h), c = Math.cos(v.h); const touch = (x, z) => v.circles.some(k => hyp(v.x + s * k - x, v.z + c * k - z) < v.r + .24);
    const got = (b, x, z) => { const power = Math.min(16, sp), side = (x - v.x) * c - (z - v.z) * s; this.fall(b, v.vx + c * side * 3, v.vz - s * side * 3, power); sfx.thud(); sfx.crash(); this.shake(.1); this.damage.hit(v, 3 + power * .22, -v.vx / sp, -v.vz / sp); v.vx *= .72; v.vz *= .72; this.say(b, some(HURT.fallen)); b.heavy = power > 8.5; b.mine = true; if (b.role === 'police') return this.law.crime('cop', b.a, { who: b }); this.gather(b); this.law.accident(b); setTimeout(() => this.quarrel.speakUp(b), 5200); };
    for (const f of this.people.list) if (f.state !== 'away' && f.state !== 'act' && f.state !== 'board' && !isChild(f) && Math.abs(f.x - v.x) < 6 && Math.abs(f.z - v.z) < 6 && touch(f.x, f.z)) got(this.take(f, 'idle'), f.x, f.z);
    for (const b of [...this.list]) if (!b.cast && !['fall', 'floored', 'rise', 'sit'].includes(b.state) && !(b.c && isChild(b.c)) && b.role !== 'medic' && this.t > (b.safe ?? 0) && touch(b.a.x, b.a.z)) { b.safe = this.t + 2; if (b.role === 'pick') { this.pick.struck(b, v.vx, v.vz); continue; } if (b.role === 'thief') { this.caught(b, true); continue; } got(b, b.a.x, b.a.z); }
  }
  // People come and stand round whoever lies there.
  gather(b) { let i = 0; for (const c of this.near(b.a.x, b.a.z, 24)) { if (i > 3) break; const q = this.take(c, 'come'); q.at = b; q.ring = i * 1.7 + rnd(0, .6); q.for = rnd(16, 26); if (i === 0) q.word = HURT.look; if (i === 1) q.word = HURT.come; i++; } }
  // The other driver switches off the engine and gets out to look.
  getsOut(v, power, fault) {
    if (v.out || v.cabin || this.story.busy || this.list.some(b => b.role === 'driver' && !b.done) || v.kind === 'bus') return null; v.out = true; v.stun = 1e3; v.hush = 0; const s = Math.sin(v.h), c = Math.cos(v.h), at = this.beside(v); const b = this.add(v.look, at[0], at[1], v.h, 'driver', fault ? 'inspect' : 'sorry', { car: v, look: v.look, power, cost: clamp(Math.round(power * 45 / 50) * 50, 150, 900), brave: v.id % 3 > 0 }); if (fault) this.quarrel.begin(b); b.a.p.visible = true; sfx.open?.(); const P = this.me.body, dx = P.x - v.x, dz = P.z - v.z, on = clamp(dx * s + dz * c, -v.half - .6, v.half + .6), out = Math.sign(dx * c - dz * s) || -1; b.spot = Math.abs(on) > v.half - .2 ? [v.x + s * Math.sign(on) * (v.half + .75) - c * .7, v.z + c * Math.sign(on) * (v.half + .75) + s * .7] : [v.x + s * on + c * out * (v.r + .8), v.z + c * on - s * out * (v.r + .8)]; return b;
  }
  // The rider of a motorbike in the traffic is thrown off, and the bike lies in the road.
  unseat(v, power, dx, dz) {
    if (v.out || this.story.busy) return; v.out = true; v.stun = 1e3; v.hush = 0; v.fell = Math.random() < .5 ? 1 : -1; v.man.visible = false; const b = this.add(v.look, v.x + dx * .4, v.z + dz * .4, v.h, 'folk', 'idle', { car: v, power, mine: true, done: true, heavy: power > 8.5 }); this.fall(b, dx + v.fx * .5, dz + v.fz * .5, clamp(power * 1.15, 5, 14)); sfx.thud(); this.say(b, some(HURT.fallen)); this.gather(b); this.law.accident(b); return b;
  }
  // The player asks for help for themselves.
  self() { const me = this.me; return { hero: true, state: 'sit', gone: false, a: { get x() { return me.body.x; }, get z() { return me.body.z; } } }; }
  beside(v) { const s = Math.sin(v.h), c = Math.cos(v.h), z = v.man?.position.z ?? .3, x = -(v.r + .55); return [v.x + c * x + s * z, v.z - s * x + c * z]; }
  // A vehicle hits the player on foot.
  bowled(v, power, nx, nz) { v.stun = Math.max(v.stun, 1.4); this.damage.hit(v, 3.5, -nx, -nz); this.tumble(nx + v.fx, nz + v.fz, clamp(power * 1.1, 4, 12)); this.getsOut(v, power, false); }

  // ---- help on its way
  call(b) {
    if (this.amb || !b) return; const p = new Patrol(this.scene, this.world, 'aid'), s = roadSpot(b.a, 60, 110, this.seen); p.put(...s); this.amb = { p, b, stage: 'come', t: 0 }; b.wait = true; sfx.dial?.(); return true;
  }
  ambulance(dt, pb) {
    const A = this.amb, { p, b } = A, v = p.v; A.t += dt; p.wail(pb); const lost = b.gone || !['floored', 'sit', 'fall', 'rise', 'carried', 'bed'].includes(b.state);
    if (A.stage === 'come') { const d = hyp(b.a.x - v.x, b.a.z - v.z); p.tick(dt, b.a, { top: 15, traffic: this.traffic, near: 5 }); if (lost) A.stage = 'go'; else if (d < 9 || p.path && p.left < 6 && d < 26 || A.t > 45) { if (A.t > 45 && d > 26) { const s = roadSpot(b.a, 0, 26, () => false); p.put(...s); } A.stage = 'stop'; A.t = 0; } return; }
    if (A.stage === 'stop') { p.tick(dt, b.a, { halt: true }); if (Math.abs(v.speed) > .4) return; v.vx = v.vz = 0; const [x, z] = this.beside({ ...v, x: v.x, z: v.z, h: v.h, r: v.r, man: null }); A.m = this.add(MEDIC, x, z, v.h, 'medic', 'idle'); if (b.heavy) { A.bed = this.stretcher(); A.m.a.tweak = pushing; } A.stage = 'walk'; A.t = 0; sfx.open?.(); return; }
    p.tick(dt, b.a, { halt: A.stage !== 'go', top: 13, traffic: A.stage === 'go' ? this.traffic : null }); const m = A.m;
    if (A.bed && (A.stage === 'walk' || A.stage === 'load')) this.wheel(A.bed, m.a);
    if (A.stage === 'walk' && b.hero) { const d = hyp(m.a.x - b.a.x, m.a.z - b.a.z); this.walk(m, b.a.x, b.a.z, 3.8, dt); if (d < 1.5 + (this.me.vehicle?.r ?? 0)) { m.a.stop(); m.a.face = Math.atan2(b.a.x - m.a.x, b.a.z - m.a.z); A.stage = 'tend'; A.t = 0; } else if (A.t > 40) { this.drop(m); A.m = null; A.stage = 'go'; A.t = 0; } return; }
    if (A.stage === 'tend' && b.hero) { m.a.rest = 'talk'; if (A.t > 1.8) { this.drop(m); A.m = null; A.stage = 'go'; A.t = 0; this.toHospital(); } return; }
    if (A.bed) { // somebody badly hurt is lifted onto the stretcher and rolled to the back doors
      const B = A.bed, s = Math.sin(v.h), c = Math.cos(v.h);
      if (A.stage === 'walk') { if (lost) { this.drop(m); B.removeFromParent(); A.bed = A.m = null; A.stage = 'go'; return; } this.walk(m, b.a.x, b.a.z, 3, dt); if (hyp(m.a.x - b.a.x, m.a.z - b.a.z) < 2.3 || A.t > 14) { m.a.stop(); m.a.tweak = null; A.stage = 'tend'; A.t = 0; } return; }
      if (A.stage === 'tend') { const dx = m.a.x - b.a.x, dz = m.a.z - b.a.z, l = hyp(dx, dz) || 1; if (A.t < 4) { if (l > 1.05) m.a.go(b.a.x + dx / l * .9, b.a.z + dz / l * .9, 2); else m.a.stop(); m.a.face = Math.atan2(-dx, -dz); if (l < 1.3) m.a.rest = 'pick'; return; }
        if (!A.from) { A.from = [b.a.x, b.a.z, b.a.h]; this.set(b, 'bed'); b.a.play('floored', { loop: true, rate: .6 }); } const k = clamp((A.t - 4) / 1.3, 0, 1), q = k * k * (3 - 2 * k), h = B.rotation.y, X = B.position.x + Math.sin(h) * .84, Z = B.position.z + Math.cos(h) * .84; b.a.x = A.from[0] + (X - A.from[0]) * q; b.a.z = A.from[1] + (Z - A.from[1]) * q; b.a.h = A.from[2] + turnTo(A.from[2], h) * q; b.up = .6 * Math.min(1, q * 1.5);
        if (A.t > 5.4) { m.a.rest = 'idle'; m.a.go(B.position.x - Math.sin(h) * 1.3, B.position.z - Math.cos(h) * 1.3, 2); m.a.face = h; if (hyp(m.a.x - B.position.x + Math.sin(h) * 1.3, m.a.z - B.position.z + Math.cos(h) * 1.3) < .3 || A.t > 8.5) { m.a.h = h; m.a.tweak = pushing; this.say(b, HURT.saved, false); A.stage = 'load'; A.t = 0; } } return; }
      if (A.stage === 'load') { const x = v.x - s * 4.2, z = v.z - c * 4.2, lx = (m.a.x - v.x) * c - (m.a.z - v.z) * s, lz = (m.a.x - v.x) * s + (m.a.z - v.z) * c; A.side ??= lx < 0 ? -1 : 1; const wide = A.side * (v.r + 1.15), at = (p, q) => this.walk(m, v.x + c * p + s * q, v.z - s * p + c * q, 1.9, dt); if (lz > -3.6 && !A.past) { if (lz > 0 && Math.abs(lx) < v.r + .75) at(wide, Math.max(lz, Math.max(...v.circles) + v.r + 2)); else at(wide, -4.4); } else { A.past = true; this.walk(m, x, z, 1.7, dt); } /* round the ambulance, not through it */ const h = B.rotation.y; b.a.x = B.position.x + Math.sin(h) * .84; b.a.z = B.position.z + Math.cos(h) * .84; b.a.h = b.a.face = h; b.up = .6; if (hyp(m.a.x - x, m.a.z - z) > 1 && A.t < 18) return; const c0 = b.c; this.drop(b); if (c0) { c0.state = 'away'; c0.x = c0.z = 999; c0.p.visible = false; } this.drop(m); B.removeFromParent(); A.bed = A.m = null; sfx.door(); A.stage = 'go'; A.t = 0; A.to = { x: 88, z: -66 }; if (b.mine) this.law.helped(b, 2); this.popup(L.safe); return; }
    }
    if (A.stage === 'walk') { if (lost) { this.drop(m); A.m = null; A.stage = 'go'; return; } const dx = m.a.x - b.a.x, dz = m.a.z - b.a.z, l = hyp(dx, dz) || 1; this.walk(m, b.a.x + dx / l * .75, b.a.z + dz / l * .75, 3.6, dt); m.a.face = Math.atan2(-dx, -dz); if (l < 1 || A.t > 12) { m.a.stop(); m.a.rest = 'pick'; A.stage = 'tend'; A.t = 0; } return; }
    if (A.stage === 'tend') { m.a.rest = 'pick'; if (A.t > 3.4) { this.say(b, HURT.saved, false); this.set(b, 'rise'); b.then = 'carried'; b.car_ = v; m.a.rest = 'idle'; A.stage = 'load'; A.t = 0; } return; }
    if (A.stage === 'load') { const s = Math.sin(v.h), c = Math.cos(v.h), x = v.x - s * 2.9, z = v.z - c * 2.9; if (A.t > 1.2) this.walk(m, x + c * .8, z - s * .8, 1.5, dt); if (b.gone || hyp(b.a.x - x, b.a.z - z) < 1.1 || A.t > 16) { if (!b.gone) { const c0 = b.c; this.drop(b); if (c0) { c0.state = 'away'; c0.x = c0.z = 999; c0.p.visible = false; } } this.drop(m); sfx.door(); A.stage = 'go'; A.t = 0; A.to = { x: 88, z: -66 }; if (b.mine) this.law.helped(b, 2); this.popup(L.safe); } return; }
    if (A.stage === 'go') { p.tick(0, v, { halt: true }); p.tick(dt, A.to ?? { x: 88, z: -66 }, { top: 14, traffic: this.traffic }); if (hyp(v.x - pb.x, v.z - pb.z) > 75 && !this.seen(v.x, v.z) || A.t > 60) { p.gone(); this.amb = null; } }
  }

  // A stretcher on wheels: a steel frame, a mattress, a pillow and a blanket.
  stretcher() { this.bedShape ??= (() => { const b = new Builder(M.paint), g = '#c9ced4'; b.round(0, .5, 0, .56, .1, 1.86, .04, '#d8622a').round(0, .59, -.72, .44, .07, .3, .03, '#f3f4f2').box(0, .46, 0, .6, .04, 1.92, g); for (const x of [-.29, .29]) { b.rod([x, .1, -.7], [x, .47, .55], .016, g).rod([x, .1, .7], [x, .47, -.55], .016, g).rod([x, .62, -.45], [x, .62, .45], .012, g).rod([x, .5, -.45], [x, .62, -.45], .012, g).rod([x, .5, .45], [x, .62, .45], .012, g).rod([x, .5, -.95], [x * .9, .92, -1.12], .014, g); for (const z of [-.7, .7]) b.rod([x - .016, .075, z], [x + .016, .075, z], .075, '#1c1e22'); } b.rod([-.26, .92, -1.12], [.26, .92, -1.12], .015, '#1c1e22'); return b.mesh({ material: gloss }); })(); const m = this.bedShape.clone(); m.position.set(0, -9, 0); this.scene.add(m); return m; }
  wheel(bed, a) { const x = a.x + Math.sin(a.h) * 1.42, z = a.z + Math.cos(a.h) * 1.42; bed.position.set(x, this.town.height(x, z), z); bed.rotation.y = a.h; }

  // ---- what the person in front of the player can be asked. The talk box calls these.
  title(k) { return L.who[k] ?? L.who.folk; }
  greet(a) { const b = a.body; this.talking = b; const t = b.ask ? this.quarrel.greet(b) : b.role === 'driver' ? b.state === 'sorry' || b.kind_ ? HURT.pardon : HURT.see : b.role === 'police' ? HURT.what : b.state === 'sit' || b.state === 'floored' ? some(HURT.fallen) : HURT.stopIt; this.tell_(b, t); }
  tell_(b, t) { tell(t); b.until = this.t + lasts(t); this.voice(b, b.female, t, null, false); }
  gone() { this.talking = null; }
  menu(a) {
    const b = a.body, A = L.act; if (b.ask) return this.quarrel.menu(b); if (b.role === 'driver') return b.state === 'sorry' ? [['fine', A.fine], ['take', A.take(rupees(200))], ['bye', A.bye]] : [['sorry', A.sorry, b.asked], ['pay', A.pay(rupees(b.cost)), save.bank < b.cost], ['argue', A.argue, b.argued], ['bye', A.bye]];
    const l = []; if (!b.heavy) l.push(['lift', A.lift]); l.push(['amb', b.wait ? A.coming : A.amb, !!this.amb]); l.push(['money', A.money(rupees(300)), save.bank < 300 || b.paid]); if (!b.robbed) l.push(['wallet', A.wallet]); l.push(['bye', A.bye]); return l;
  }
  answer(a, id) {
    const b = a.body; if (id === 'bye') return 'bye'; const end = t => { this.tell_(b, t); return 'bye'; }; if (b.ask) { const [t, over] = this.quarrel.answer(b, id) ?? [HURT.see]; if (over) return end(t); this.tell_(b, t); return; }
    if (b.role === 'driver') {
      if (id === 'fine') { this.law.karma(3); this.leave(b); return end(HURT.thanks); } if (id === 'take') { save.bank += 200; store(); sfx.pay(); this.leave(b); return end(HURT.medicine); }
      if (id === 'sorry') { b.asked = true; if (Math.random() < .5 + save.law.k / 180 - b.power * .02) { this.law.karma(1); this.leave(b); return end(HURT.forgiven); } this.tell_(b, HURT.notEnough); return; }
      if (id === 'pay') { if (save.bank < b.cost) return; save.bank -= b.cost; store(); sfx.pay(); this.law.karma(3); this.leave(b); end(HURT.enough); return 'bye'; }
      if (id === 'argue') { b.argued = true; if (Math.random() < .35) { this.leave(b); return end(HURT.both); } this.tell_(b, HURT.callPolice); this.law.karma(-1); this.law.report('crash', b.a, b, 3); return; }
    }
    if (id === 'lift') { this.set(b, 'rise'); b.then = b.car ? 'back' : 'limp'; b.helped = true; this.law.helped(b, 1); return end(HURT.better); }
    if (id === 'amb') { this.call(b); b.helped = true; return end(HURT.wait); }
    if (id === 'money') { save.bank -= 300; store(); sfx.pay(); b.paid = b.helped = true; this.law.karma(4); this.law.forgive(b); this.tell_(b, HURT.better); return 'give'; }
    if (id === 'wallet') { b.robbed = true; const n = Math.round(rnd(8, 42)) * 10; save.bank += n; store(); sfx.pay(); this.popup(L.got(rupees(n))); this.law.crime('rob', b.a, { who: b }); this.tell_(b, HURT.thief); return 'bye'; }
  }
  leave(b) { b.done = true; b.t = 0; b.state = 'back'; }
  // The person the action button would speak to.
  option(w, meet) { this.meetWith = meet; let best = null, n = 1.9; for (const b of this.list) { const ok = b.role === 'driver' ? !b.done && ['inspect', 'argue', 'sorry'].includes(b.state) && b.t > .8 : ['floored', 'sit'].includes(b.state); if (!ok || b.role === 'police') continue; let d = hyp(b.a.x - w.x, b.a.z - w.z) - (b.role === 'driver' ? .7 : 0); if (b.role !== 'driver' && d < 1.9 && !b.helped && !b.wait) d -= 3; /* the hurt come first */ if (d < n) { n = d; best = b; } } if (best) { best.a.gap = best.role === 'driver' ? 1.35 : 1.05; return { text: best.role === 'driver' ? best.car ? L.driver : L.speak : L.help, run: () => meet(best.a) }; } const W = this.wallet; if (W && !W.got && hyp(W.x - w.x, W.z - w.z) < 1.5) return { text: L.pick, run: () => this.found() }; return null; }

  // ---- taking what belongs to others
  // From somebody who walks by: some pay, some shout and run, some hit back.
  rob(c) {
    const b = this.take(c, 'idle'), a = b.a, w = this.walker; a.face = Math.atan2(w.x - a.x, w.z - a.z); this.mad = this.t + 6; const k = Math.random(), afraid = b.female ? .62 : .42; b.robbed = true;
    if (k < afraid) { this.set(b, 'yield'); this.say(b, HURT.takeIt); setTimeout(() => { if (b.gone || b.state !== 'yield' || hyp(a.x - w.x, a.z - w.z) > 5) return; const n = Math.round(rnd(9, 46)) * 10; save.bank += n; store(); sfx.pay(); this.popup(L.got(rupees(n))); this.law.crime('rob', a, { who: b }); }, 1700); }
    else if (k < .8 && b.brave) { this.set(b, 'fight'); this.say(b, HURT.dare); this.law.karma(-5); } else if (k < .7) { this.say(b, HURT.no); this.set(b, 'stand'); b.for = 3; this.law.karma(-4); } else { this.say(b, HURT.thief); this.set(b, 'flee'); b.for = 12; this.law.crime('rob', a, { who: b }); }
    this.upset(a.x, a.z, b);
  }
  // Somebody loses a vehicle: they shout, then run after it or after a telephone.
  owner(look, x, z, h, text, angry) { const b = this.add(look, x, z, h, 'owner', angry ? 'fight' : 'after', { brave: angry }); b.for = 9; this.say(b, text); return b; }

  // ---- small moments in which the player can do good, or not
  moments(dt, pb) {
    if (this.thief) { const { b, c } = this.thief, d = hyp(b.a.x - pb.x, b.a.z - pb.z); if (b.state === 'run') { const w = this.walker; if (!this.me.vehicle && !this.low && d < 1.15) return this.caught(b); if (d > 95 || b.t > 75) { this.popup(L.lostThief); this.drop(b); this.lose(); } } return; }
    if (this.wallet) { const W = this.wallet; W.t += dt; W.m.rotation.y += dt * .8; W.ring.material.opacity = .3 + Math.sin(W.t * 3) * .15; if (!W.got && (W.t > 80 || hyp(W.x - pb.x, W.z - pb.z) > 90)) { W.m.removeFromParent(); this.wallet = null; } return; }
    if (this.pick?.on) return;
    if (!this.free || this.law.stars || this.amb || (this.next -= dt) > 0 || Math.abs(pb.x) > 112 || Math.abs(pb.z) > 112) return; this.next = rnd(210, 380); if (this.turn = !this.turn) this.snatch(pb); else this.lay(pb);
  }
  // A man comes from where nobody looks and walks up behind a woman with a bag. at once: he is there already.
  snatch(pb, once = false) {
    const c = this.near(pb.x, pb.z, 24, c => c.p.userData.look.female && !['aunty', 'fish', 'cricket'].includes(c.p.userData.look.prop) && !isChild(c) && hyp(c.x - pb.x, c.z - pb.z) > (once ? 0 : 5))[0]; if (!c) { this.next = 15; this.turn = !this.turn; return; }
    let at = null; if (!once) for (let i = 0; i < 24 && !at; i++) { const h = rnd(0, 6.28), r = rnd(9, 18), x = c.x + Math.sin(h) * r, z = c.z + Math.cos(h) * r; if (!this.seen(x, z) && this.sees(x, z, c.x, c.z) && !this.town.near(x, z).boxes.some(o => x > o.x0 - .6 && x < o.x1 + .6 && z > o.z0 - .6 && z < o.z1 + .6)) at = [x, z]; }
    if (!at && !once) { this.next = 12; this.turn = !this.turn; return; } const h = c.face ?? c.h ?? 0; at ??= [c.x - Math.sin(h) * .8, c.z - Math.cos(h) * .8];
    const b = this.add({ skin: 2, top: '#2b2d33', bottom: '#3a3f46', hair: '#0f0d0c', cap: '#23262b', beard: 'stubble' }, at[0], at[1], Math.atan2(c.x - at[0], c.z - at[1]), 'thief', 'stalk', { hp: 20 }); this.thief = { b, c }; if (once) this.seize(b, c); return b;
  }
  // One pull at the bag, and off he goes with it under his arm. She is thrown round, and runs after him.
  seize(b, c) {
    const pb = this.me.body, a = b.a, dx = c.x - a.x, dz = c.z - a.z, l = hyp(dx, dz) || 1; this.set(b, 'run'); a.h = a.face = Math.atan2(dx, dz); a.play('jab', { rate: .8 }); sfx.swish?.(); b.bag = this.bag(); tuck(a.p, b.bag); a.tweak = carrying(b); a.face = null;
    b.goal = [...Array(12)].map(() => roadSpot(c, 60, 130, () => false)).sort((p, q) => hyp(q[0] - pb.x, q[1] - pb.z) - hyp(p[0] - pb.x, p[1] - pb.z))[0]; const q = this.take(c, 'stun'); shelter(c.p, false); q.a.vx = dx / l * 1.6; q.a.vz = dz / l * 1.6; q.a.play('reel'); q.after = 'after'; q.for = 70; this.say(q, HURT.bag); this.popup(L.thief); this.goTo({ get x() { return b.a.x; }, get z() { return b.a.z; }, name: L.who.thief, quiet: true });
  }
  bag() { this.bagShape ??= (() => { const b = new Builder(M.paint); b.round(0, 0, 0, .3, .24, .12, .05, '#8a2f4f').rod([-.1, .22, 0], [-.05, .36, 0], .012, '#5a1f33').rod([.1, .22, 0], [.05, .36, 0], .012, '#5a1f33').rod([-.05, .36, 0], [.05, .36, 0], .012, '#5a1f33'); return b.mesh({ material: gloss }); })(); const m = this.bagShape.clone(); m.userData.big = true; return m; }
  caught(b, fell) {
    if (b.state !== 'run') return; const c = this.thief?.c, bag = b.bag; b.bag = null; this.lose(); this.arrest.begin(b, { fell, bag, owner: c }); sfx.cheer?.(.4); this.law.karma(9); save.respect += 1; save.bank += 250; store(); setTimeout(() => { sfx.pay(); this.popup(L.caught(rupees(250))); }, 1500);
  }
  lose() { this.thief = null; }
  // A purse on the pavement.
  lay(pb) {
    const E = this.people.ends, near = []; for (const e of E) for (let i = 1; i < e.pts.length; i++) { const x = (e.pts[i][0] + e.pts[i - 1][0]) / 2, z = (e.pts[i][1] + e.pts[i - 1][1]) / 2, d = hyp(x - pb.x, z - pb.z); if (d > 9 && d < 32 && this.town.surface(x, z) === 1) near.push([x, z]); } if (!near.length) { this.next = 20; return; } const [x, z] = some(near);
    const b = new Builder(M.paint); b.round(0, .01, 0, .2, .05, .13, .02, '#5a3420').box(0, .062, .02, .03, .006, .05, '#e2b13c'); const m = b.mesh({ material: gloss }), ring = new THREE.Mesh(new THREE.RingGeometry(.32, .42, 26).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd75e', transparent: true, depthWrite: false })); ring.position.y = .02; m.add(ring); m.position.set(x, this.town.height(x, z), z); this.scene.add(m); this.wallet = { m, ring, x, z, t: 0, sum: Math.round(rnd(24, 90)) * 10 };
  }
  found() { const W = this.wallet; W.got = true; this.deal({ title: L.purse, tag: '', text: L.purseText(rupees(W.sum)), note: '', buttons: [[L.toPolice, () => { W.m.visible = false; this.popup(L.bringIt); this.goTo({ x: -44, z: 14.6, name: L.who.police, quiet: true }); this.carry = W.sum; this.wallet = null; }], [L.keep, () => { W.m.removeFromParent(); this.wallet = null; save.bank += W.sum; store(); sfx.pay(); this.law.karma(-5); this.popup(`+${rupees(W.sum)}`); }]] }); if (document.body.dataset.screen === 'play') W.got = false; }

  // ---- every step
  tick(dt, now) {
    this.t += dt; this.t_ = now; const pb = this.me.body, v = this.me.vehicle; if (v && !this.story.busy) this.runOver(v); this.moments(dt, pb); this.arrest.tick(dt); if (this.amb) this.ambulance(dt, pb);
    this.pick?.tick(dt, pb); this.fight.tick(dt);
    for (const b of [...this.list]) { if (b.gone) continue; this.act(b, dt, pb); if (b.gone) continue; const a = b.a, lie = +a.lie || 0; a.floor = this.town.height(a.x, a.z) + .13 * lie + (b.up ?? 0); if (a.vy <= 0 && a.y < a.floor + .3) a.y = Math.abs(a.y - a.floor) < .02 || a.y < a.floor ? a.floor : Math.max(a.floor, a.y - dt * 3);
      const d = hyp(a.x - pb.x, a.z - pb.z); if (d > 100 && b.role !== 'police') { if (b.car && !b.done) this.fled(b); this.drop(b); continue; } if (hyp(a.vx, a.vz) > .1 && b.state !== 'in') resolve(a, [0], .28, this.world, b); if (d < .92 && d > .01 && b.max && (b.state === 'fight' || b.state === 'stun') && !this.me.vehicle && !this.low) { const k = Math.min(.92 - d, dt * 4) / d; a.x += (a.x - pb.x) * k; a.z += (a.z - pb.z) * k; } /* nobody stands inside the other one */ a.update(dt); if (b.c) { b.c.x = a.x; b.c.z = a.z; b.c.h = b.c.face = a.h; } a.p.visible = !(this.talking && this.talking !== b && hyp(a.x - this.camera.position.x, a.z - this.camera.position.z) < 1.9); if (this.town.surface(a.x, a.z) === 0) this.traffic.walkers.push(a); }
  }
  // The other driver watched the player drive off.
  fled(b) { if (b.state === 'sorry' || b.done) return; this.law.crime('crash', b.car ?? b.a, { who: b, sure: true }); }
  act(b, dt, pb) {
    const a = b.a, w = this.walker, d = hyp(pb.x - a.x, pb.z - a.z), look = () => { a.face = Math.atan2(pb.x - a.x, pb.z - a.z); }; b.t += dt; const talk = (b.until ?? 0) > this.t;
    if (b.cast && !['fall', 'floored', 'rise'].includes(b.state)) return this.arrest.act(b, dt, pb, d); if (this.law.think(b, dt, pb, d)) return;
    if (b.role === 'pick' && this.pick.think(b, dt, pb, d)) return;
    switch (b.state) {
      case 'fall': { b.lie = clamp(b.t / .3, 0, 1); a.lie = b.lie * b.lie * (3 - 2 * b.lie); const k = Math.exp(-(a.y > a.floor + .05 ? .6 : 4) * dt); a.vx *= k; a.vz *= k; if (b.t > .55 && a.y <= a.floor + .02) { this.set(b, 'floored'); a.play('floored', { loop: true, rate: .8 }); b.stay = b.floor && b.hp > 0 ? b.floor : b.role === 'police' ? 4 : b.heavy ? 60 : b.mine ? 3 : 6; sfx.thud(.5); } break; }
      case 'floored': a.lie = 1; a.vx *= .9; a.vz *= .9; if (b.t > b.stay && this.talking !== b) { if (b.heavy) { if (!this.amb) this.call(b); b.stay = 1e9; } else if (b.mine && !b.sat) { b.sat = true; this.set(b, 'rise'); b.then = 'sit'; } else { this.set(b, 'rise'); b.then = b.cast ? 'held' : b.floor && b.hp > 0 && b.role !== 'police' && b.role !== 'pick' ? b.brave ? 'fight' : 'flee' : b.role === 'pick' && b.then ? b.then : b.role === 'police' ? 'chase' : b.role === 'driver' ? 'back' : 'limp'; } } break;
      case 'bed': a.stop(); a.vx = a.vz = 0; a.lie = 1; break;
      case 'rise': { const k = clamp(b.t / .8, 0, 1); a.lie = b.sat && !b.risen ? 1 - k : Math.max(0, (a.lie || 0) - dt * 1.4); a.act ??= { name: 'tumble', t: .2, hold: true, rate: .4 }; if (k >= 1 && (a.lie || 0) < .02) { a.lie = 0; b.risen = true; a.act = null; b.hp = Math.max(b.hp, 14); this.set(b, b.then ?? 'limp'); b.look_ = 0; } break; }
      case 'sit': a.rest = 'hurtsit'; a.stop(); if (b.mine && !b.helped && !b.plea && d > 13) { b.plea = true; this.say(b, HURT.leaving); } if (b.t > 42 && this.talking !== b && !b.wait) { this.set(b, b.car ? 'back' : 'limp'); if (b.mine && !b.helped) this.law.ignored(b); } if (d < 7 && b.t > 6 && this.t > (b.moan ?? 0) && !b.wait) { b.moan = this.t + 11; this.say(b, some(HURT.fallen)); } break;
      case 'limp': if (!a.act) { a.play('limp', { loop: true, rate: .8 }); a.act.moving = true; } this.away(b, pb.x, pb.z, .95, dt); if (b.t > 13 && b.t > 13 + (d < 25 ? 9 : 0) || d > 60) this.drop(b); break;
      case 'carried': { const v = b.car_; if (!a.act) { a.play('limp', { loop: true, rate: .8 }); a.act.moving = true; } this.walk(b, v.x - Math.sin(v.h) * 2.9, v.z - Math.cos(v.h) * 2.9, 1.15, dt); if (b.t > 20) this.set(b, 'limp'); break; }
      case 'stun': a.vx *= .9; a.vz *= .9; if (b.t > (b.long ?? .48)) { b.long = null; this.set(b, b.after); b.next = rnd(.25, .7); if (b.after === 'flee') b.for = 11; if (b.after === 'cower') b.for = 6; } break;
      case 'fight': this.fight.think(b, dt, pb, d); break;
      case 'flee': this.away(b, b.from?.x ?? pb.x, b.from?.z ?? pb.z, 4.7, dt); if (b.t > (b.for ?? 10)) this.set(b, 'limpless'); break;
      case 'limpless': this.drop(b); break;
      case 'cower': look(); a.stop(); a.rest = 'cower'; if (b.t > (b.for ?? 6)) { if (b.role === 'thief') { this.set(b, 'flee'); b.for = 9; b.after_ = false; } else this.set(b, 'limpless'); } break;
      case 'yield': look(); a.stop(); a.rest = 'yield'; if (b.t > 4.5) { this.set(b, 'flee'); b.for = 10; } break;
      case 'stand': look(); a.stop(); a.rest = talk ? 'talk' : 'hips'; if (b.t > (b.for ?? 4)) this.set(b, 'limpless'); break;
      case 'after': { // running behind a stolen vehicle, or behind the thief
        const g = this.thief && b.c === this.thief.c ? this.thief.b.a : pb; this.walk(b, g.x, g.z, 3.9, dt); if (b.t > (b.for ?? 8)) this.set(b, b.role === 'owner' ? 'off' : 'limpless'); break; }
      case 'off': this.away(b, pb.x, pb.z, 1.5, dt); if (b.t > 14 && !this.seen(a.x, a.z) || d > 55) this.drop(b); break;
      case 'come': { const q = b.at; if (q.gone || b.t > b.for) { this.set(b, 'limpless'); break; } const s = b.ring, x = q.a.x + Math.sin(s) * (b.wide ?? 2.3), z = q.a.z + Math.cos(s) * (b.wide ?? 2.3); if (hyp(x - a.x, z - a.z) > .5) this.walk(b, x, z, b.t < 6 ? 3.2 : 1.6, dt); else { a.stop(); a.face = Math.atan2(q.a.x - a.x, q.a.z - a.z); a.rest = talk ? 'talk' : ['fold', 'hips', 'head', 'idle'][Math.floor(s * 7) % 4]; } if (b.word && b.t > 1.2) { this.say(b, b.word); b.word = null; } break; }
      case 'stalk': { // from behind, quicker as he comes near
        const c = this.thief?.c; if (!c || c.state === 'away' || c.state === 'board' || c.state === 'act' || b.t > 16) { this.lose(); this.set(b, 'limpless'); break; } const D = hyp(c.x - a.x, c.z - a.z); if (D > .8) { const h = c.face ?? c.h ?? 0, back = D > 3 ? 1.2 : .3; this.walk(b, c.x - Math.sin(h) * back, c.z - Math.cos(h) * back, D > 6 ? 3.6 : 2.9, dt); if (D < 3) a.go(c.x, c.z, 3.2); } else this.seize(b, c); break; }
      case 'run': { a.top = 5.3; const tired = b.t > 8, [x, z] = b.goal; this.walk(b, x, z, tired ? 3.6 : 5.1, dt); if (hyp(x - a.x, z - a.z) < 4) b.goal = roadSpot(a, 50, 110, () => false); break; }
      case 'inspect': case 'argue': {
        if (b.state === 'inspect') { if (b.t < 6 && hyp(b.spot[0] - a.x, b.spot[1] - a.z) > .35) { a.go(...b.spot, 1.9); break; } a.stop(); a.face = Math.atan2(b.car.x - a.x, b.car.z - a.z); a.rest = b.t % 5 < 2.5 ? 'head' : 'hips'; b.look0 ??= b.t; if (b.ask) { if (!b.cried) { b.cried = true; a.play(b.mood ? 'rage' : 'facepalm'); } if (b.t > b.look0 + .5 && this.quarrel.open(b, d)) break; if (b.t > b.look0 + 1.5) this.set(b, 'argue'); break; } if (b.t > 2 && !b.spoke) { b.spoke = true; this.say(b, HURT.see); if (this.me.vehicle) this.popup(L.getDown); } if (b.t > 5 || d < 3) this.set(b, 'argue'); break; }
        if (b.ask) { this.quarrel.tick(b, dt, pb, d); break; } if (d < 14) look(); a.stop(); a.rest = talk || this.talking === b ? 'talk' : 'hips'; if (this.talking === b) b.t = Math.min(b.t, 20); if (d > 34) { this.say(b, HURT.dontRun); this.fled(b); this.leave(b); } else if (b.t > 38) { if (!b.argued) this.fled(b); this.leave(b); } else if (b.t > 14 && !b.again && this.me.vehicle) { b.again = true; this.say(b, HURT.see); } break; }
      case 'sorry': if (b.t > .8) { if (d > 1.7) a.go(pb.x, pb.z, 3); else { a.stop(); look(); a.rest = talk ? 'talk' : 'idle'; } if (!b.spoke && d < 5) { b.spoke = true; this.say(b, HURT.pardon); } } if (b.t > 24 && this.talking !== b || d > 30) this.leave(b); break;
      case 'back': { if (this.talking === b) break; if (!b.car) { this.set(b, b.c ? 'limpless' : 'off'); break; } const [x, z] = this.beside(b.car); if (hyp(x - a.x, z - a.z) > .5 && b.t < 9) a.go(x, z, 2); else { sfx.door(); this.drop(b); } break; }
    }
  }
}
