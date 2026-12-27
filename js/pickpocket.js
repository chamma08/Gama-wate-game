// Too much cash in the pocket is seen: a man follows, comes close from behind, snatches the money bag and runs, now and then to a friend on a motorbike. Money in the bank is never touched.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { Patrol, roadSpot } from './patrol.js';
import { Vehicle } from './vehicles.js';
import { person, pose, seatedLook } from './models.js';
import { save, store } from './save.js';
import { HURT, rupees } from './text.js';
import { V } from './village-text.js';
import { sfx } from './audio.js';

const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const RICH = 18000, SURE = 20000, MOST = 8000; // when it begins, when it is likely, the most that is ever taken
const LOOKS = [{ skin: 2, top: '#25272d', bottom: '#33383f', hair: '#0f0d0c', cap: '#17191d', beard: 'stubble' }, { skin: 1, top: '#3b2f3f', bottom: '#2a2d33', hair: '#0f0d0c', cap: '#2b1d1d', moustache: true }, { skin: 3, top: '#2c3a33', bottom: '#3a3f46', hair: '#0f0d0c', cap: '#20252b', beard: 'stubble' }];

// The friend on the motorbike finds the way as a police van does, but has no siren.
const dark = { material: { color: { set() {} } } };
function getaway(scene, world, look) {
  const v = new Vehicle(scene, 'bike', 0, 0, 0, '#22252a'), p = Object.create(Patrol.prototype); v.npc = true; Object.assign(p, { kind: 'getaway', world, crew: 0, s: 0, re: 0, stuck: 0, back: 0, t: 0, siren: false, v, lamps: [dark, dark] });
  p.man = person({ ...seatedLook({ skin: 1, top: '#4a2b25', bottom: '#2b2f36', hair: '#0f0d0c', helmet: '#16181c' }), fine: false }); v.driver.add(p.man); pose(p.man, v.pose); p.mate = person({ ...seatedLook(look), fine: false }); p.mate.visible = false; v.seat.add(p.mate); pose(p.mate, 'pillion'); return p;
}

export class Pickpocket {
  // The same things as the street, and roofed(b): is the player indoors? touch: which hints.
  constructor(o) { Object.assign(this, o); this.b = null; this.bike = null; this.friends = .4; this.wait = rnd(70, 120); this.calm = 0; this.v3 = new THREE.Vector3(); }
  get on() { return !!this.b; }
  get held() { return save.pick.held; }
  // Shown red on the round map as soon as the player has noticed him.
  get mark() { return this.b && (this.seenHim || this.stage === 'run' || this.stage === 'ride') ? this.stage === 'ride' ? this.bike.v : this.b.a : null; }
  get hint() { if (!this.b) return ''; const k = this.touch ? 'touch' : 'keys'; return this.stage === 'run' ? this.b.t > 3 ? V.chase : '' : this.stage === 'ride' ? this.rode > 3 ? V.chaseBike : '' : this.seenHim && ['follow', 'sneak'].includes(this.stage) ? V.watchOut[k] : ''; }
  clear() { const b = this.b; this.b = null; this.stage = ''; this.seenHim = false; if (b && !b.gone) this.street.drop(b); this.unbike(); this.over(); this.wait = Math.max(this.wait, rnd(70, 130)); }
  unbike() { this.leaves?.v.group.removeFromParent(); this.leaves = null; this.bike?.v.group.removeFromParent(); this.bike = null; }
  // The way on the map leads nowhere any more: it ends where the player stands.
  over() { if (this.trail) { this.trail.off = true; this.trail = null; } }

  tick(dt, pb) {
    // The friend rides on alone until nobody sees him.
    if (this.leaves) { const p = this.leaves; p.t0 += dt; p.tick(dt, { x: p.to[0], z: p.to[1] }, { top: 13 }); if (hyp(p.to[0] - p.v.x, p.to[1] - p.v.z) < 12) p.to = roadSpot(p.v, 55, 130, () => false); if (p.t0 > 40 || p.t0 > 4 && !this.seen(p.v.x, p.v.z)) { p.v.group.removeFromParent(); this.leaves = null; } }
    if (this.b) return this.stage === 'ride' ? this.riding(dt, pb) : undefined; const S = this.street; if (!S.free || S.law.stars || S.thief || S.amb || S.foes().length) return; this.wait -= dt;
    // The day after: sometimes the police have found him, and part of the money with him.
    const P = save.pick; if (P.held && save.day > P.day && this.wait < 60) { const back = Math.random() < .45 ? Math.round(P.held / 100) * 50 : 0; P.held = 0; if (back) { save.bank += back; sfx.pay(); this.popup(V.police(rupees(back))); } store(); return; }
    if (save.bank < RICH) return; if (!P.told) { if (this.wait > 60) return; P.told = 1; store(); this.wait = rnd(45, 80); this.popup(V.tip); return; }
    if (P.day === save.day || this.wait > 0 || !this.free(pb) || Math.random() > dt / (save.bank < SURE ? 150 : save.bank < 50000 ? 55 : 35)) return; this.begin(pb);
  }
  // On foot, outdoors, in the village, and nothing else is going on.
  free(pb) { return !this.me.vehicle && !this.street.low && !this.walker.air && !this.roofed(pb) && Math.abs(pb.x) < 108 && Math.abs(pb.z) < 116; }
  begin(pb) {
    const look = LOOKS[Math.floor(Math.random() * LOOKS.length)]; let at = null, n = 0; const c = this.camera.position, back = Math.atan2(c.x - pb.x, c.z - pb.z);
    for (let i = 0; i < 26 && !at; i++) { const h = back + rnd(-1.3, 1.3), d = rnd(20, 32), x = pb.x + Math.sin(h) * d, z = pb.z + Math.cos(h) * d; if (this.town.near(x, z).boxes.some(o => x > o.x0 - .6 && x < o.x1 + .6 && z > o.z0 - .6 && z < o.z1 + .6) || this.seen(x, z) || Math.abs(x) > 116 || Math.abs(z) > 118) continue; at = [x, z]; n = h + Math.PI; }
    if (!at) { this.wait = 8; return false; } const b = this.b = this.street.add(look, at[0], at[1], n, 'pick', 'follow', { hp: 40 }); this.look = look; this.stage = 'follow'; this.seenHim = false; this.stare = 0; this.behind = 0; this.patience = rnd(13, 24); this.shy = 0; this.warned = false; return b;
  }
  // Does the player look at him? The picture counts, not the way the walker faces.
  watched(a, r) { const q = this.camera.getWorldDirection(this.v3), c = this.camera.position, w = this.walker, dx = a.x - c.x, dz = a.z - c.z, d = hyp(dx, dz), l = hyp(q.x, q.z) || 1, X = a.x - w.x, Z = a.z - w.z, D = hyp(X, Z); return D < r && (X * q.x + Z * q.z) / (D * l || 1) > .3 && // between the picture and the player's back he has not been seen yet
     (dx * q.x + dz * q.z) / (d * l || 1) > .8 && this.street.sees(c.x, c.z, a.x, a.z); }
  // Everything he does. The street calls this for him every step.
  think(b, dt, pb, d) {
    if (b !== this.b) { if (b.state === 'slink' || b.state === 'follow') { this.street.away(b, pb.x, pb.z, 3.4, dt); if (b.t > 9 && !this.seen(b.a.x, b.a.z) || b.t > 30) this.street.drop(b); return true; } return false; }
    const a = b.a, S = this.street, w = this.walker; if (S.story.busy) { this.clear(); return true; }
    if (this.stage === 'follow' || this.stage === 'sneak') {
      const eyes = this.watched(a, 19), car = this.me.vehicle; if (eyes) this.stare += dt; else this.stare = Math.max(0, this.stare - dt * .3); if (this.stare > .55 && !this.seenHim) { this.seenHim = true; save.pick.day = save.day; store(); this.popup(V.seen); }
      if (this.seenHim && d < 15) S.mad = Math.max(S.mad, S.t + .4); if (d > 62 || b.t > 85 || S.law.stars || save.bank < RICH / 2 || (car || this.roofed(pb)) && b.t > 30 && (this.shy += dt) > 14) return this.slink(b);
      if (this.stage === 'follow') {
        this.patience -= dt; if (eyes && d < 15 || d < 7.5) { a.stop(); a.rest = Math.floor(b.t / 5) % 2 ? 'phone' : 'fold'; if (eyes) a.face = a.h + .02; else a.face = Math.atan2(pb.x - a.x, pb.z - a.z); } else if (d > 8.5) { a.rest = 'idle'; S.walk(b, pb.x, pb.z, d > 17 ? 4.6 : clamp(w.speed + .5, 1.5, 4.4), dt); }
        if (this.patience < 0 && !eyes && d < 17 && this.free(pb)) { this.stage = 'sneak'; this.creep = 0; } return true;
      }
      // Coming close. Somebody who turns round in time stops him; looked at long enough from near he gives it up.
      this.creep += dt; if (car || this.roofed(pb)) { this.stage = 'follow'; this.patience = 8; return true; }
      if (eyes) { a.stop(); a.rest = 'phone'; if (d < 9 && (this.behind += dt) > 1.3) { this.popup(V.scared); S.law.karma(1, true); return this.slink(b); } return true; }
      if (d < 5.5 && !this.warned) { this.warned = true; this.popup(V.behind); S.mad = Math.max(S.mad, S.t + 3); } S.walk(b, pb.x, pb.z, d < 5.5 ? clamp(w.speed + 1.5, 2.6, 6.2) : clamp(w.speed + 1.9, 2.8, 5.6), dt); if (this.creep > 26) return this.slink(b); if (d < 1.05 && !S.low) this.grab(b); return true;
    }
    if (this.stage === 'run') {
      if (!this.me.vehicle && !S.low && d < 1.2 && b.t > 1.3) return this.caught(b), true; const B = this.bike; let [x, z] = b.goal; if (B) { x = B.v.x; z = B.v.z; if (hyp(x - a.x, z - a.z) < 1.7) { this.stage = 'ride'; this.rode = 0; B.mate.visible = true; a.p.visible = false; this.trail && (this.trail.o = B.v); b.state = 'hidden'; a.stop(); sfx.start?.(); this.popup(V.bike); return true; } }
      S.walk(b, x, z, b.t < 2.6 ? 6.6 : b.t < 11 ? 5.5 : 3.9, dt); if (!B && hyp(x - a.x, z - a.z) < 4) b.goal = roadSpot(a, 50, 110, () => false); if (d > 95 || b.t > 80) this.escaped(); return true;
    }
    if (this.stage === 'ride') { a.stop(); a.p.visible = false; return true; }
    return false;
  }
  slink(b) { this.b = null; this.stage = ''; this.seenHim = false; save.pick.day = save.day; store(); this.wait = rnd(90, 160); this.street.set(b, 'slink'); return true; }
  grab(b) {
    const S = this.street, w = this.walker, a = b.a, dx = w.x - a.x, dz = w.z - a.z, l = hyp(dx, dz) || 1; save.pick.day = save.day; a.h = a.face = Math.atan2(dx, dz); a.play('jab', { rate: .8 }); sfx.swish?.(); S.mad = S.t + 6;
    if (S.guarding() || S.swing && !S.swing.hit) { sfx.punch(.5); a.vx = -dx / l * 4; a.vz = -dz / l * 4; store(); this.popup(V.blocked); S.law.karma(2, true); return this.slink(b); }
    const n = clamp(Math.round(save.bank * rnd(.15, .35) / 50) * 50, 50, MOST); save.bank -= n; save.pick.held = n; store(); S.reel = .45; w.vx = dx / l * 2.6; w.vz = dz / l * 2.6; this.shake(.1); sfx.punch(.35); this.puffs.burst(w.x, w.y + 1.1, w.z, 4, '#d8c9a0', .13, .4);
    this.stage = 'run'; b.t = 0; b.look_ = 0; b.bag = this.bag(); a.p.userData.hips.add(b.bag); const far = o => [...Array(12)].map(() => roadSpot(o, 45, 120, () => false)).sort((p, q) => hyp(q[0] - w.x, q[1] - w.z) - hyp(p[0] - w.x, p[1] - w.z))[0]; b.goal = far(w);
    if (Math.random() < this.friends) { const s = [1, 2, 3, 4].map(() => roadSpot(a, 24, 60, this.seen)).find(s => hyp(s[0] - w.x, s[1] - w.z) > 18); if (s) { this.bike = getaway(this.scene, this.world, this.look); this.bike.put(...s); this.bike.to = far(w); } }
    this.popup(V.snatched(rupees(n))); const t = this.trail = { o: a, off: false, get x() { return this.off ? w.x : this.o.x; }, get z() { return this.off ? w.z : this.o.z; }, name: V.him, quiet: true }; this.goTo(t); setTimeout(() => { if (this.b === b) this.cry(HURT.thief); }, 500);
  }
  // Somebody who stands near shouts.
  cry(t) { const w = this.walker, c = this.street.near(w.x, w.z, 26, c => c.p.scale.x > .9)[0]; if (c) { c.wary = this.street.t_ + 6; this.voice(c, c.p.userData.look?.female, t, () => new THREE.Vector3(c.x, (c.y ?? 0) + 1.95, c.z), true); } }
  bag() { this.shape ??= new Builder(M.paint).round(0, 0, 0, .2, .17, .08, .035, '#6b4526').box(0, .06, .045, .2, .015, .012, '#d9a441').mesh({ material: gloss }); const m = this.shape.clone(); m.position.set(.24, .16, .1); return m; }
  riding(dt, pb) {
    const p = this.bike, v = p.v, S = this.street, d = hyp(v.x - pb.x, v.z - pb.z), car = this.me.vehicle; this.rode += dt; p.tick(dt, { x: p.to[0], z: p.to[1] }, { top: Math.min(11.5, 4 + this.rode * 1.6) }); this.b.a.x = v.x; this.b.a.z = v.z; if (S.story.busy) return this.clear();
    if (hyp(p.to[0] - v.x, p.to[1] - v.z) < 12) p.to = roadSpot(v, 55, 130, () => false); if (d < (car ? car.r + 1.9 : 1.5)) { const b = this.b, s = Math.sin(v.h), c = Math.cos(v.h); sfx.crash(); b.a.put(v.x + c * 1.1, v.z - s * 1.1, v.h); b.a.p.visible = true; p.mate.visible = false; this.bike = null; this.leaves?.v.group.removeFromParent(); this.leaves = p; p.t0 = 0; return this.caught(b, true); } if (d > 135 || this.rode > 100) this.escaped();
  }
  // Got him: everything comes back.
  caught(b, fell) {
    const n = save.pick.held, S = this.street, a = b.a; this.b = null; this.stage = ''; this.seenHim = false; if (this.bike) this.unbike(); this.over(); this.wait = rnd(120, 200); b.bag?.removeFromParent(); if (fell) { S.fall(b, a.x - this.me.body.x, a.z - this.me.body.z, 3.4); b.then = 'cower'; } else S.set(b, 'cower'); b.for = 6; S.say(b, HURT.giveUp); sfx.cheer?.(.4);
    save.bank += n; save.pick.held = 0; save.respect += 1; S.law.karma(7); store(); setTimeout(() => { sfx.pay(); this.popup(V.back(rupees(n))); this.cry(HURT.hero); }, 1200);
  }
  // Hit by the player: before, that is the end of it. Afterwards he lets go of the money.
  struck(b, dx, dz) { if (b !== this.b) { if (b.state !== 'cower') this.street.fall(b, dx, dz, 3); return; } if (this.stage === 'run') return this.caught(b, true); if (this.stage === 'ride') return; this.b = null; this.stage = ''; this.seenHim = false; save.pick.day = save.day; store(); this.wait = rnd(90, 160); this.popup(V.drove); this.street.fall(b, dx, dz, 3.4); b.then = 'slink'; this.street.say(b, HURT.enoughNow); }
  escaped() { const n = save.pick.held; this.popup(V.gone(rupees(n))); const b = this.b; this.b = null; this.stage = ''; if (b && !b.gone) this.street.drop(b); this.unbike(); this.over(); this.wait = rnd(120, 200); }
}
