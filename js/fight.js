// Fights in the street: a chain of punches, kicks, a kick out of a run, a sweep from below, a guard that can be held or raised at the last moment,
// a step out of the way, and people who circle, wait for their turn, cover up and strike back. Nobody is hurt for good, and children are never part of it.
import * as THREE from 'three';
import { gesture, lengthOf, learn } from './sport.js';
import { clench } from './models.js';
import { sfx } from './audio.js';
import { save } from './save.js';
import { seldom } from './stats.js';
import { LAW as L, HURT } from './text.js';

const { min, max, hypot: hyp, abs, sin, cos, atan2, random } = Math, clamp = (v, a, b) => max(a, min(b, v)), turnTo = (a, b) => atan2(sin(b - a), cos(b - a)), rnd = (a, b) => a + random() * (b - a), some = l => l[Math.floor(random() * l.length)];
// The columns are explained in sport.js: hips tip and twist, right thigh and knee, left thigh and knee, right arm forward, out, elbow, the same for the left, feet apart, chest tip.
const G = [.12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12], COVER = [.24, -.1, -.4, .7, -.5, .7, -1.75, .22, -2.05, -1.75, -.22, -2.05, .16, .22];
learn({
  hook: [[0, ...G], [.1, .18, .32, -.2, .5, -.5, .62, -1.25, .12, -1.95, -1.1, .95, -1.35, .15, .14], [.2, .14, -.72, -.4, .55, -.2, .55, -1.3, .12, -1.95, -1.52, .12, -1.2, .15, .1], [.28, .14, -.9, -.4, .55, -.2, .55, -1.3, .12, -1.95, -1.5, -.38, -1.35, .15, .1], [.54, ...G]],
  upper: [[0, ...G], [.13, .34, -.5, -.6, 1.0, -.6, 1.0, -.35, -.1, -1.55, -1.4, -.05, -1.75, .15, .24], [.25, -.04, .4, .06, .15, -.2, .25, -2.0, .03, -1.5, -1.0, -.1, -1.95, .15, -.08], [.36, -.07, .46, .08, .12, -.2, .22, -2.45, .06, -1.25, -.9, -.1, -1.9, .15, -.12], [.7, ...G]],
  sweep: [[0, .35, -.4, -1.3, 1.7, -1.0, 1.6, -.9, -.4, -.7, -.9, .4, -.7, .12, .2], [.12, .3, -.95, -.9, 1.2, -1.45, 2.0, -.3, -.9, -.3, -.9, .5, -.5, .2, .25], [.26, .3, .75, -1.5, .12, -1.45, 2.0, .3, -.9, -.3, -.9, .9, -.3, .08, .25], [.36, .3, .9, -1.4, .3, -1.45, 2.0, .3, -.9, -.3, -.9, .9, -.3, .08, .25], [.6, .35, -.2, -1.2, 1.7, -1.1, 1.7, -.9, -.4, -.7, -.9, .4, -.7, .12, .2]],
  fly: [[0, .05, .1, -1.0, 1.5, -.5, 1.1, -.9, -.4, -1.3, -1.2, .3, -1.2, .08, .1], [.1, -.36, .3, -1.52, .08, -1.0, 1.9, .25, -.65, -.8, -1.15, .45, -1.1, .05, .2], [.42, -.34, .3, -1.5, .12, -1.0, 1.9, .25, -.65, -.8, -1.15, .45, -1.1, .05, .2], [.66, ...G]],
  // A blow being drawn back: the moment to do something about it.
  wind: [[0, ...G], [.2, .02, -.62, -.12, .5, -.5, .5, -.55, -.42, -2.1, -1.35, -.05, -1.8, .16, .02], [.5, 0, -.66, -.12, .5, -.5, .5, -.5, -.45, -2.1, -1.35, -.05, -1.8, .16, 0]],
  gut: [[0, ...G], [.08, .62, 0, -.45, .7, -.4, .7, -.95, .12, -1.5, -.95, -.12, -1.5, .12, .5], [.32, .5, .05, -.4, .7, -.4, .7, -.9, .12, -1.6, -.9, -.12, -1.6, .12, .42], [.6, ...G]],
  spun: [[0, ...G], [.08, -.08, .8, -.25, .45, .15, .45, -.55, -.8, -.6, -.35, .6, -.9, .15, -.16], [.3, .12, .5, -.2, .5, -.05, .5, -.8, -.3, -1.4, -.6, .3, -1.2, .15, .08], [.56, ...G]],
  brace: [[0, ...COVER], [.06, .08, .1, -.35, .7, -.35, .75, -1.6, .26, -2.1, -1.6, -.26, -2.1, .17, .08], [.3, ...COVER]],
  dazed: [[0, -.08, .12, -.2, .4, .05, .35, -.25, -.28, -.55, -.2, .3, -.6, .15, -.06], [.35, .1, -.1, -.05, .35, -.2, .45, -.35, -.3, -.7, -.3, .26, -.5, .15, .16], [.7, -.08, .12, -.2, .4, .05, .35, -.25, -.28, -.55, -.2, .3, -.6, .15, -.06]],
  slip: [[0, ...G], [.09, .34, .25, -.65, 1.1, -.95, 1.35, -1.6, .2, -2.05, -1.6, -.2, -2.05, .2, .22], [.26, .3, .1, -.6, 1.0, -.8, 1.2, -1.5, .16, -2.0, -1.5, -.16, -2.0, .2, .2], [.42, ...G]],
});
// at: when it lands, harm, reach, how the other one takes it, push: how far they are sent, down: off their feet, tall: goes over somebody who crouches, open: a guard does not stop it.
const BLOWS = {
  jab: { at: .1, harm: 7, reach: 1.35, take: 'reel', push: 1.7, tall: true }, cross: { at: .17, harm: 10, reach: 1.38, take: 'reel', push: 2.4, tall: true }, hook: { at: .21, harm: 12, reach: 1.3, take: 'spun', push: 2.5, tall: true },
  upper: { at: .26, harm: 17, reach: 1.3, take: 'reel', push: 3.4, big: true, open: true }, kick: { at: .22, harm: 13, reach: 1.62, take: 'gut', push: 4.6, big: true, open: true }, fly: { at: .1, harm: 18, reach: 1.7, down: true, push: 6, big: true, open: true }, sweep: { at: .24, harm: 8, reach: 1.55, down: true, push: 2, open: true },
};
const CHAIN = ['jab', 'cross', 'hook', 'upper'], PLANS = [['jab'], ['cross'], ['jab', 'cross'], ['jab', 'jab', 'cross'], ['kick'], ['jab', 'cross', 'hook'], ['cross', 'hook'], ['jab', 'kick']], DOWN = ['fall', 'floored', 'rise', 'sit', 'gone', 'carried'];
export const FISTS = p => gesture(p, 'guard', 0, false);

export class Fight {
  constructor(street) { this.s = street; this.pace = 1; this.left = 0; this.chain = -1; this.safe = 0; this.up = -9; this.bars = new Map(); this.told = false; this.joined = 0; }
  // ---- time slows for an instant when a blow lands, and longer for the last one
  hold(pace, time) { if (this.s.calm) return; this.pace = pace; this.left = time; }
  tempo(dt) { if (this.left <= 0) return 1; this.left -= dt; return this.pace; }
  ready(b) { if (b.max) return b; const k = (b.c?.off ?? random()) % 1; b.skill = b.role === 'police' ? .7 : .2 + k * .55; b.max = b.hp = b.role === 'police' ? 72 : b.role === 'thief' || b.role === 'pick' ? b.hp : Math.round(42 + k * 26); return b; }
  get foes() { return this.s.list.filter(b => b.state === 'fight' || b.max && b.state === 'stun' && b.after === 'fight' || b.role === 'police' && b.state === 'chase'); }
  // Whom the player looks at while fists are up.
  lock() { const w = this.s.walker; let best = null, n = 4.4; for (const b of this.foes) { const d = hyp(b.a.x - w.x, b.a.z - w.z) - (b === this.aimed ? .5 : 0); if (d < n) { n = d; best = b; } } return this.aimed = best; }
  get hot() { return !!this.aimed && !this.s.me.vehicle; }

  // ---- the player
  hit(heavy) {
    const S = this.s, w = S.walker; if (!S.open() || S.me.vehicle || S.low) return false; S.mad = S.t + 5; const s = S.swing; if (s) { if (s.t > .04) s.more = heavy ? 'k' : 'p'; return true; }
    if (w.air || w.prep > 0) { if (w.air && w.vy > -2.5) this.start('fly'); return true; }
    if (!heavy && w.speed > 4.7) { w.vy = 3.1; w.air = true; w.fast = 1; const k = min(7, w.speed + 1) / w.speed; w.vx *= k; w.vz *= k; const q = S.target(4.6, .95); if (q) { const p = q.a ?? q, h = atan2(p.x - w.x, p.z - w.z), v = hyp(w.vx, w.vz); w.vx = sin(h) * v; w.vz = cos(h) * v; w.h = h; } return this.start('fly'); }
    if (w.duck) { if (heavy) return this.start('sweep'); w.duck = false; return this.start('upper'); }
    if (heavy) { this.chain = -1; return this.start('kick'); } this.chain = S.t - (S.last ?? -9) < .55 ? (this.chain + 1) % CHAIN.length : 0; return this.start(CHAIN[this.chain]);
  }
  start(name) {
    const S = this.s, w = S.walker, B = BLOWS[name]; S.swing = { name, t: 0, hit: false }; S.back = 0; sfx.swish(); if (w.air) return true; const q = S.target(name === 'kick' ? 3 : 2.7, 2.4);
    if (q) { const p = q.a ?? q, dx = p.x - w.x, dz = p.z - w.z, d = hyp(dx, dz) || 1, on = clamp((d - .95) * 10, 0, 8.5); w.h = atan2(dx, dz); w.vx = dx / d * on; w.vz = dz / d * on; // the step towards them
      if (q.a && q.state === 'fight') { this.ready(q); if (!B.open && !q.a.act && random() < q.skill * .62) q.cover = S.t + .55; else if (q.skill > .45 && random() < .12) { q.a.vx = dx / d * 4; q.a.vz = dz / d * 4; q.cover = 0; } } } return true;
  }
  // Space, or the blue button: raised and held. With a direction it is a step aside.
  block(x, z) {
    const S = this.s, w = S.walker; if (S.t > S.mad && !this.hot || S.me.vehicle || S.low) return false; S.mad = S.t + 5; const l = hyp(x, z);
    if (l > .4 && w.speed < 5 && this.hot && !(this.rest > S.t)) { this.rest = S.t + .5; this.safe = S.t + .34; S.swing = null; this.slip = 0; w.vx = x / l * 8.5; w.vz = z / l * 8.5; sfx.swish(); return true; }
    if (!S.guarding()) this.up = S.t; S.back = S.t + .42; return true;
  }
  // Over the walking figure, every frame. held: the guard button is down.
  overlay(dt, held) {
    const S = this.s, w = S.walker, s = S.swing, foe = this.lock(), up = w.up; w.aim = foe && !(w.speed > 4.4) && !w.air ? atan2(foe.a.x - w.x, foe.a.z - w.z) : null; const still = w.speed < .7, fists = !!(s || foe || S.t < S.mad && this.closed) && !w.duck; if (fists !== !!this.closed) clench(up, this.closed = fists);
    if (foe && !this.told) { this.told = true; S.popup(L.moves[S.touch ? 1 : 0]); } if (held && !s && S.t < S.mad && !w.air) { if (!S.guarding()) this.up = S.t; S.back = S.t + .12; S.mad = S.t + 5; }
    if (s) {
      const B = BLOWS[s.name], end = lengthOf(s.name) * (s.name === 'fly' ? 1 : .82); s.t += dt * 1.1; gesture(up, s.name, s.t, still || s.name !== 'jab' && s.name !== 'cross'); if (s.name === 'fly' && w.air) { up.userData.hips.position.y = .9; s.t = min(s.t, .4); }
      if (!s.hit && s.t >= B.at) { const q = S.target(B.reach, s.name === 'sweep' ? 1.5 : 1.1); if (q) { s.hit = true; S.strike(q, B.harm, s.name); } else if (s.name !== 'fly' || !w.air) s.hit = true; }
      if (s.t > end || s.hit && s.more && s.t > B.at + .13) { S.last = S.t; S.swing = null; if (s.name === 'upper') this.chain = -1; if (s.more) this.hit(s.more === 'k'); } return;
    }
    if (this.slip != null) { this.slip += dt; gesture(up, 'slip', this.slip, still); if (this.slip > .42) this.slip = null; return; }
    if (S.reel > 0) { S.reel -= dt; gesture(up, this.took ?? 'reel', .5 - S.reel, still); return; } if (w.duck || w.air) return;
    if (S.guarding()) return gesture(up, 'cover', 0, still); if (S.t < S.mad && foe || foe && hyp(foe.a.x - w.x, foe.a.z - w.z) < 3.4) gesture(up, 'guard', 0, still);
  }
  // What a blow of the player does to somebody. Returns true when that is all that happens.
  land(b, harm, name, dx, dz, l) {
    seldom('fight', { with: b.role });    const S = this.s, a = b.a, B = BLOWS[name] ?? BLOWS.cross; this.ready(b); const covered = b.cover > S.t && !B.open; b.hp -= covered ? harm * .15 : harm; b.hits = (b.hits ?? 0) + 1; b.last = S.t; b.plan = null; b.land = null; const y = B.take === 'gut' ? 1.08 : name === 'sweep' ? .3 : 1.5;
    if (covered) { sfx.punch(.2); a.play('brace'); a.vx = dx / l * 1.2; a.vz = dz / l * 1.2; b.next = rnd(.05, .35); return true; }
    sfx.punch(.45 + harm / 30); if (B.big) sfx.thud(.4); S.shake(.03 + harm * .003); S.puffs.burst(a.x - dx / l * .2, a.y + y, a.z - dz / l * .2, B.big ? 5 : 3, '#e8dcc6', .13, .3); this.hold(.12, B.big ? .09 : .05); if (B.big) save.energy = max(0, save.energy - .5); this.mark(b); return false;
  }
  // How they take it.
  shaken(b, name, dx, dz, l) {
    const S = this.s, B = BLOWS[name] ?? BLOWS.cross, a = b.a; if (b.hp <= 0) { this.hold(.28, .5); return 'out'; } if (B.down || name === 'upper' && random() < .35) { S.fall(b, dx, dz, name === 'fly' ? 6.4 : 3.4); b.floor = 1.1; return 'down'; }
    a.vx = dx / l * B.push; a.vz = dz / l * B.push; S.set(b, 'stun'); b.long = name === 'kick' ? .62 : .46; a.play(B.take ?? 'reel'); return 'stun';
  }

  // ---- the others
  // A blow at the player: does it land?
  meet(b, name = 'cross') {
    const S = this.s, w = S.walker, a = b.a, B = BLOWS[name], dx = w.x - a.x, dz = w.z - a.z, d = hyp(dx, dz) || 1; if (d > B.reach + .15 || S.low || S.me.vehicle || w.air && name !== 'fly') return; if (this.safe > S.t) { b.next = max(b.next ?? 0, .5); return; } if (B.tall && w.low > .55) return;
    const face = abs(turnTo(w.h, atan2(-dx, -dz))) < 1.5; if (S.guarding() && face) {
      if (S.t - this.up < .22 && name !== 'kick') { this.hold(.25, .22); sfx.punch(.6); S.popup(L.parry); b.plan = null; b.after = 'fight'; S.set(b, 'stun'); b.long = 1.35; a.play('dazed', { loop: true }); a.vx = -dx / d * 2; a.vz = -dz / d * 2; return; }
      sfx.punch(.25); S.shake(.05); w.vx = dx / d * (B.open ? 4 : 1.4); w.vz = dz / d * (B.open ? 4 : 1.4); if (B.open) { S.back = 0; this.took = 'gut'; S.reel = .4; S.life.hurt(2); } return; }
    sfx.punch(.8); S.shake(.1 + B.harm * .004); this.hold(.3, .05); S.mad = S.t + 5; w.vx = dx / d * B.push; w.vz = dz / d * B.push; w.duck = false; this.took = B.take ?? 'reel'; S.reel = .48; S.swing = null; this.slip = null; S.life.hurt(Math.round(B.harm * rnd(.42, .62)));
    S.taken = (S.taken ?? 0) + 1; if ((B.big || S.taken % 6 === 0) && random() < .5 && document.body.dataset.screen === 'play') S.tumble(dx, dz, 3.4);
  }
  think(b, dt, pb, d) {
    const S = this.s, a = b.a, w = S.walker, car = S.me.vehicle; this.ready(b); a.face = atan2(pb.x - a.x, pb.z - a.z); a.back = d < 5; if (b.role === 'owner' && car) return S.set(b, 'after'); const covered = b.cover > S.t; a.rest = covered ? 'cover' : 'guard'; if (a.act) a.tweak = null; else a.tweak = FISTS;
    // One of them at a time comes close, the rest keep their distance and move round.
    const all = S.list.filter(q => q.state === 'fight').sort((p, q) => hyp(p.a.x - pb.x, p.a.z - pb.z) - hyp(q.a.x - pb.x, q.a.z - pb.z)), turn = all.indexOf(b) === 0 || all.indexOf(b) === 1 && b.skill > .6, near = turn && (b.next ?? 1) < .35, R = near ? 1.05 : turn ? 1.65 : 2.5; b.next = (b.next ?? rnd(.4, .9)) - dt;
    if ((b.orbit = (b.orbit ?? 0) - dt) <= 0) { b.orbit = rnd(1, 2.6); b.way_ = some([-1, 1, 0]); }
    if (!a.act && !b.plan) { if (d > 4) a.go(pb.x, pb.z, 4.5); else { const g = atan2(a.x - pb.x, a.z - pb.z) + b.way_ * .42, x = pb.x + sin(g) * R, z = pb.z + cos(g) * R; if (hyp(x - a.x, z - a.z) > .14) a.go(x, z, near ? 3.3 : 1.7); else a.stop(); } } else a.stop();
    if (turn && !a.act && !b.plan && !covered && b.next <= 0 && d < 1.5 && !S.low && !car) { b.plan = [...PLANS[Math.floor(random() * (3 + b.skill * 6.5)) % PLANS.length]]; b.draw = .3 - b.skill * .12; a.play('wind', { hold: true }); }
    if (b.plan) { // drawn back, then one after another
      if (b.draw > 0) { if ((b.draw -= dt) <= 0) a.act = null; } if (!(b.draw > 0) && b.land == null && (!a.act || a.act.t > BLOWS[a.act.name]?.at + .16)) { const n = b.plan.shift(); if (!n) { b.plan = null; b.next = rnd(.7, 1.7) - b.skill * .5; } else { a.play(n); b.land = n; sfx.swish(); if (d > 1.05) { a.vx = sin(a.face) * 2.6; a.vz = cos(a.face) * 2.6; } } }
      if (b.land && a.act && a.act.t >= BLOWS[b.land].at) { const n = b.land; b.land = null; this.meet(b, n); } }
    // Enough is enough.
    const weak = b.hp < b.max * .24; if (weak && !b.asked_) { b.asked_ = true; if (b.role !== 'police' && random() < .5) { S.say(b, HURT.enoughNow); b.beaten = true; S.set(b, random() < .5 ? 'cower' : 'flee'); b.for = 7; return; } }
    if (car && b.t > 3 || d > 16 && b.t > 4 || b.t > 60 || S.t - (b.last ?? S.t) > 24) { if (S.low || random() < .5) S.say(b, HURT.enoughNow); S.set(b, b.role === 'driver' ? 'back' : 'limpless'); }
    if (S.low && S.low.t < .1) { b.plan = null; b.next = 2.2; if (random() < .5) S.say(b, HURT.enoughNow); }
    if (b.t > 5 && this.joined < S.t && b.role === 'folk' && all.length < 3) { this.joined = S.t + rnd(9, 20); if (random() < .55) { const c = S.near(a.x, a.z, 14, c => !c.p.userData.look.female && c.p.scale.x >= .9 && !c.p.userData.aged)[0]; if (c) { const q = S.take(c, 'fight'); q.next = rnd(1.4, 2.4); S.say(q, HURT.dare); } } }
  }

  // ---- a small bar over whoever is being fought
  mark(b) { let m = this.bars.get(b); if (!m) { const c = document.createElement('canvas'); c.width = 128; c.height = 18; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(.62, .087, 1); s.renderOrder = 8; this.s.scene.add(s); this.bars.set(b, m = { s, g: c.getContext('2d'), t, v: 1, was: -1 }); } m.at = this.s.t; }
  tick(dt) {
    const S = this.s; for (const [b, m] of this.bars) { const k = clamp(b.hp / (b.max || 1), 0, 1); m.v += (k - m.v) * (1 - Math.exp(-7 * dt)); const old = S.t - m.at; if (b.gone || old > 6 || DOWN.includes(b.state) && old > 1.4) { m.s.removeFromParent(); m.t.dispose(); m.s.material.dispose(); this.bars.delete(b); continue; }
      m.s.position.set(b.a.x, b.a.y + (b.a.lie > .5 ? .75 : 2.02), b.a.z); m.s.material.opacity = clamp((6 - old) * 2, 0, 1); if (abs(m.v - m.was) > .004) { m.was = m.v; const g = m.g; g.clearRect(0, 0, 128, 18); g.beginPath(); g.roundRect(1, 1, 126, 16, 8); g.fillStyle = 'rgba(12,14,18,.78)'; g.fill(); g.beginPath(); g.roundRect(4, 4, max(2, 120 * m.v), 10, 5); g.fillStyle = m.v > .5 ? '#7fd06a' : m.v > .24 ? '#f3bd3c' : '#e8513f'; g.fill(); m.t.needsUpdate = true; } }
    if (!this.foes.length && !(S.t < S.mad)) S.walker.aim = null;
  }
  clear() { for (const m of this.bars.values()) { m.s.removeFromParent(); m.t.dispose(); m.s.material.dispose(); } this.bars.clear(); this.aimed = null; this.slip = null; this.left = 0; const w = this.s.walker; if (w) { w.aim = null; if (this.closed) clench(w.up, this.closed = false); } }
}
