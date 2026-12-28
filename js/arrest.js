// Catching a thief: a grab at the shoulders, a short struggle, down on the knees with the hands on the head. The owner fetches her bag and says thanks, an officer comes and leads the man away; when no officer is near he is let go and slinks off.
import * as THREE from 'three';
import { gesture, learn, clamp, ease, turnTo } from './sport.js';
import { pose, settle, reach } from './models.js';
import { resolve } from './vehicles.js';
import { roadSpot } from './patrol.js';
import { HURT } from './text.js';
import { sfx } from './audio.js';

const hyp = Math.hypot, at = new THREE.Vector3(), to = new THREE.Vector3();
// Hips tip, twist, right thigh, knee, left thigh, knee, right arm forward, out, elbow, left arm, feet apart, chest tip. The hips find their own height, so a foot or a knee is always on the ground.
learn({
  struggle: [[0, .16, .22, -.42, .5, .22, .42, -1.05, -.62, -1.0, -.6, .7, -1.15, .13, .08], [.2, .08, -.2, -.2, .4, .05, .35, -.65, -.75, -1.2, -1.15, .6, -.9, .13, -.04], [.42, .16, .22, -.42, .5, .22, .42, -1.05, -.62, -1.0, -.6, .7, -1.15, .13, .08]],
  // hands up, one knee, both knees
  kneeldown: [[0, .06, 0, -.15, .3, -.05, .25, -2.3, -.5, -1.0, -2.3, .5, -1.0, .12, .04], [.45, .1, 0, -.95, 1.35, -.15, 1.05, -2.45, -.55, -1.2, -2.45, .55, -1.2, .12, .12], [.8, .02, 0, -1.55, 1.72, 0, 1.5, -2.45, -.6, -1.6, -2.45, .6, -1.6, .1, .14], [1.25, 0, 0, -.05, 1.52, -.05, 1.52, -2.35, -.62, -2.1, -2.35, .62, -2.1, .1, .16]],
  kneel: [[0, 0, 0, -.05, 1.52, -.05, 1.52, -2.35, -.62, -2.1, -2.35, .62, -2.1, .1, .16]],
  getup: [[0, 0, 0, -.05, 1.52, -.05, 1.52, -2.0, -.55, -1.8, -2.0, .55, -1.8, .1, .16], [.45, .05, 0, -1.55, 1.72, 0, 1.5, -1.0, -.3, -1.0, -1.0, .3, -1.0, .1, .22], [.85, .24, 0, -.95, 1.2, -.2, .8, -.6, -.1, -.6, -.4, .1, -.6, .1, .26], [1.25, .05, 0, -.06, .14, -.04, .12, .2, -.1, -.3, .2, .1, -.3, .07, .2]],
  seize: [[0, .2, 0, -.5, .55, .28, .3, -1.2, -.15, -.5, -1.2, .15, -.5, .12, .08]],
  // down on the heels to take something up
  fetch: [[0, .1, 0, -.2, .4, -.2, .4, -.4, -.05, -.4, -.4, .05, -.4, .08, .05], [.4, .38, 0, -1.55, 1.95, -1.5, 1.9, -1.15, 0, -.15, -1.15, 0, -.15, .12, .2], [.75, .38, 0, -1.55, 1.95, -1.5, 1.9, -1.15, 0, -.15, -1.15, 0, -.15, .12, .2]],
  steady: [[0, .1, 0, -.2, .3, .06, .12, -.9, -.1, -.5, .05, .1, -.35, .12, .06]],
});

// The bag goes under the arm of whoever runs with it, and now and then he looks back.
export const carrying = b => p => { reach(p, 1, at.set(.13, .13, .235), .3, [1, -.15, -.5]); if (b.state !== 'run' && b.role === 'thief') return; const k = Math.sin(b.t * 1.7); if (k > .6) p.userData.torso.rotation.y += (k - .6) * 1.7; };
export const tuck = (p, bag) => { bag.position.set(.235, .13, .1); bag.rotation.set(.1, 1.35, 0); bag.scale.setScalar(bag.userData.big ? .82 : 1); p.userData.hips.add(bag); };
const onHead = p => { reach(p, 0, at.set(-.085, .79, -.03), .3, [-1, .15, .1]); reach(p, 1, at.set(.085, .79, -.03), .3, [1, .15, .1]); };
const behind = p => { reach(p, 0, at.set(.03, .0, -.165), .3, [-.6, 0, -1]); reach(p, 1, at.set(-.03, .03, -.175), .3, [.6, 0, -1]); };
// The hand of one figure on the shoulder (or upper arm) of another. Nothing when it is too far away.
function touch(p, i, q, j, dx, dy, dz) {
  q.updateMatrixWorld(true); const arm = q.userData.arms[j].a; if (dy < -.05) arm.localToWorld(at.set(dx, dy, dz)); else arm.parent.localToWorld(at.copy(arm.position).add(to.set(dx, dy, dz)));
  p.updateMatrixWorld(true); p.userData.hips.worldToLocal(at); if (at.distanceTo(p.userData.arms[i].a.position) > .68) return false; reach(p, i, at, .3); return true;
}

export class Arrest {
  constructor(street) { this.S = street; this.o = null; }
  get on() { return !!this.o; }
  // b: the thief. fell: a vehicle knocked him down first. bag: what he carries. mine: it is the player's own money. owner: whose bag it is.
  begin(b, { fell = false, bag = null, mine = false, owner = null } = {}) {
    this.end(); const S = this.S, w = S.walker, a = b.a, h = Math.atan2(a.x - w.x, a.z - w.z), front = Math.abs(turnTo(a.h, h)) > 1.75, hero = !fell && !S.me.vehicle; const o = this.o = { b, bag, mine, owner, t: 0, front, h: front ? h + Math.PI : h, side: Math.random() < .5 ? -1 : 1, stage: fell ? 'fell' : 'held', guard: null, lady: null };
    b.cast = 'thief'; b.after_ = true;
    if (fell) { S.fall(b, a.x - S.me.body.x, a.z - S.me.body.z, 3.4); b.stay = 1.6; b.then = 'held'; a.tweak = null; this.loose(); } else { S.set(b, 'held'); a.play('struggle', { loop: true }); a.vx *= .55; a.vz *= .55; sfx.thud?.(.35); S.shake(.06); }
    if (owner) this.claim(o); if (hero) { S.swing = null; S.reel = 0; S.low = { t: 0, held: true, up: 0, stay: 0, vx: 0, vz: 0, phase: 0 }; }
  }
  // Everybody goes back to what they were.
  end() { const o = this.o; if (!o) return; this.o = null; const S = this.S; if (S.low?.held) this.free(); for (const q of [o.b, o.guard, o.lady]) if (q && !q.gone) { q.cast = null; q.a.tweak = null; S.drop(q); } o.bag?.removeFromParent(); }
  free() { const w = this.S.walker; this.S.low = null; w.vx = w.vz = w.speed = 0; w.kind = ''; w.mix = 0; w.up.rotation.set(0, w.h, 0, 'YXZ'); }

  // ---- the player, for as long as he holds on. Called every frame instead of walking.
  hero(dt) {
    const S = this.S, w = S.walker, o = this.o, l = S.low; if (!o || o.b.gone) return this.free(); l.t += dt; const t = l.t, a = o.b.a, up = w.up, k = clamp((t - 1.45) / .75, 0, 1), s = k * k * (3 - 2 * k), A0 = o.front ? 0 : Math.PI, A1 = o.front ? 1.25 : 1.85, ang = o.h + o.side * (A0 + (A1 - A0) * s), r = .57 + .17 * s, x = a.x + Math.sin(ang) * r, z = a.z + Math.cos(ang) * r;
    const q = ease(t < .3 ? 13 : 9, dt), x0 = w.x, z0 = w.z; w.x += (x - w.x) * q; w.z += (z - w.z) * q; resolve(w, [0], .3, S.world, w); w.vx = w.vz = 0; w.y = S.town.height(w.x, w.z); const v = hyp(w.x - x0, w.z - z0) / Math.max(dt, .001), face = Math.atan2(a.x - w.x, a.z - w.z); w.h += turnTo(w.h, face) * ease(14, dt); w.speed = Math.min(v, 5);
    up.visible = true; up.position.set(w.x, w.y, w.z); up.rotation.set(0, w.h, 0, 'YXZ'); if (v > .45) { l.phase += dt * (3.1 + Math.min(v, 5) * 1.5); pose(up, 'walk', l.phase, clamp((v - 2.7) / 3.5, 0, .7)); up.userData.torso.rotation.x += .1; } else gesture(up, t < 1.6 ? 'seize' : 'steady', 0);
    if (t < 1.55) for (const i of [0, 1]) touch(up, i, a.p, o.front ? 1 - i : i, 0, .035, o.front ? .06 : -.07); else if (t < 2.45) { const j = o.side > 0 ? 1 : 0; touch(up, 0, a.p, j, 0, .055, 0); }
    settle(up, ease(t < .3 ? 22 : 15, dt)); if (t > 2.6) this.free();
  }

  // ---- the others. Called for each of them every step.
  act(b, dt, pb, d) {
    const o = this.o; if (!o) { b.cast = null; this.S.set(b, 'limpless'); return; } if (b === o.b) this.thief(o, dt, pb, d); else if (b === o.guard) this.officer(o, dt, pb); else if (b === o.lady) this.owner(o, dt, pb);
  }
  // Who is held down stands in nobody's way, and nobody walks through him.
  apart(dt) {
    const S = this.S, w = S.walker, o = this.o, foot = !S.me.vehicle, round = (q, x, z, r) => { const dx = q.x - x, dz = q.z - z, l = hyp(dx, dz) || .01; if (l < r) { const k = r - l, s = turnTo(Math.atan2(-dx, -dz), Math.atan2(q.vx, q.vz)) > 0 ? 1 : -1; q.x += dx / l * k + dz / l * s * k * .6; q.z += dz / l * k - dx / l * s * k * .6; } };
    const lying = (+o.b.a.lie || 0) > .2; for (const q of [o.guard, o.lady]) if (q && !q.gone) { if (!lying) round(q.a, o.b.a.x, o.b.a.z, q === o.guard ? .47 : .66); if (foot) round(q.a, w.x, w.z, .6); } if (o.guard && o.lady) round(o.lady.a, o.guard.a.x, o.guard.a.z, .6);
    if (S.me.vehicle || S.low) return; for (const q of [o.b, o.guard, o.lady]) if (q && !q.gone) { const dx = w.x - q.a.x, dz = w.z - q.a.z, l = hyp(dx, dz) || .01, r = q === o.b && !lying ? .62 : .5; if (l < r) { w.x += dx / l * (r - l); w.z += dz / l * (r - l); } }
  }
  loose() { // the bag drops in front of him
    const o = this.o; if (!o.bag || o.free) return; o.free = true; const a = o.b.a, m = o.bag, S = this.S; a.tweak = null; if (o.mine) { o.pocket = 0; m.position.set(-.2, .12, .3); m.rotation.set(0, 0, 0); if (S.me.vehicle) m.removeFromParent(); else S.walker.up.userData.hips.add(m); return; }
    a.p.updateMatrixWorld(true); m.getWorldPosition(at); S.scene.add(m); m.scale.setScalar(1); const lies = o.stage === 'fell', h = lies ? a.h + 1.2 * o.side : o.h + .35 * o.side, far = lies ? 1.15 : .95, x = a.x + Math.sin(h) * far, z = a.z + Math.cos(h) * far; o.down = { x, z, y: S.town.height(x, z) + .005, t: 0, x0: at.x, y0: at.y, z0: at.z }; m.rotation.set(0, o.h, 0);
  }
  thief(o, dt, pb, d) {
    const S = this.S; o.t += dt; if (S.story.busy) return this.end(); if (d > 75 && o.t > 5) return this.end();
    this.follow(o, dt, d);
  }
  // Every step, also while he lies on the ground: people keep apart, the bag falls, the money goes into the pocket.
  tick(dt) {
    const o = this.o; if (!o) return; const m = o.bag; this.apart(dt); if (!m) return;
    if (o.down && o.down.t < 1) { const g = o.down; g.t = Math.min(1, g.t + dt / .4); m.position.set(g.x0 + (g.x - g.x0) * g.t, g.y0 + (g.y - g.y0) * g.t * g.t, g.z0 + (g.z - g.z0) * g.t); if (g.t === 1) sfx.thud?.(.2); }
    if (o.pocket != null) { o.pocket += dt; m.scale.setScalar(clamp((1.7 - o.pocket) / .3, .01, 1)); if (o.pocket > 1.7) { m.removeFromParent(); o.bag = null; o.pocket = null; } }
  }
  follow(o, dt, d) {
    const S = this.S, b = o.b, a = b.a, pb = S.me.body;
    if (o.stage === 'held') { a.stop(); a.face = o.h; if (o.t > .8 && !o.said) { o.said = true; S.say(b, HURT.giveUp); } if (o.t > 1.05) this.loose(); if (o.t > 1.35) this.down(o); return; }
    if (o.stage === 'fell') { if (!o.said) { o.said = true; S.say(b, HURT.giveUp); } if (b.state !== 'held') return; o.h = a.h; a.lie = 0; return this.down(o); } // back on his feet by himself
    if (o.stage === 'kneel') {
      a.stop(); a.face = o.h; o.k += dt; if (o.k > 1.25) { a.act = null; a.rest = 'kneel'; a.tweak = onHead; } this.call(o, pb); const waits = o.lady && !o.thanked && o.k < 15; if (o.guard) { if (o.guard.t > 30) { S.drop(o.guard); o.guard = null; this.rise(o, 'let'); } return; } if (o.none && o.k > 5 && !waits) this.rise(o, 'let'); return;
    }
    if (o.stage === 'rise') { a.stop(); o.k += dt; if (o.k > 1.2) { a.act = null; o.stage = o.next; o.k = 0; b.look_ = 0; b.t = 0; if (o.next === 'led') { a.tweak = behind; o.goal = this.off(a, pb); } } return; }
    if (o.stage === 'led') { o.k += dt; const g = o.guard; if (!g || g.gone) return this.end(); const [x, z] = o.goal; if (hyp(x - a.x, z - a.z) < 4) o.goal = this.off(a, pb); S.walk(b, x, z, hyp(g.a.x - a.x, g.a.z - a.z) > 1.1 ? .6 : 1.35, dt); this.gone(o, d); return; }
    if (o.stage === 'let') { o.k += dt; if (!a.act) { a.play('trudge', { loop: true, rate: 1.05 }); a.act.moving = true; } S.away(b, pb.x, pb.z, 1.25, dt); this.gone(o, d); }
  }
  gone(o, d) { const S = this.S; if (o.lady && !o.thanked) return; if (d > 55 || o.k > 60 || o.k > 5 && !S.seen(o.b.a.x, o.b.a.z) && (!o.guard || !S.seen(o.guard.a.x, o.guard.a.z))) this.end(); }
  off(a, pb) { return [...Array(8)].map(() => roadSpot(a, 45, 110, () => false)).sort((p, q) => hyp(q[0] - pb.x, q[1] - pb.z) - hyp(p[0] - pb.x, p[1] - pb.z))[0]; }
  down(o) { o.stage = 'kneel'; o.k = 0; this.loose(); o.b.a.tweak = null; o.b.a.play('kneeldown', { hold: true }); }
  rise(o, next) { o.stage = 'rise'; o.next = next; o.k = 0; o.b.a.tweak = null; o.b.a.play('getup', { hold: true }); }

  // ---- the officer: comes running from where nobody looks, says well done, and takes the man by the arm
  call(o) {
    const S = this.S; if (o.guard || o.none || o.k < .8) return; if (S.law.stars) { o.none = true; return; } if ((o.try_ = (o.try_ ?? 0) + 1) % 20 !== 1) return; const a = o.b.a, s = roadSpot(a, 15, 38, S.seen);
    if (S.seen(s[0], s[1]) || hyp(s[0] - a.x, s[1] - a.z) > 48) { if (o.k > 4) o.none = true; return; } o.guard = S.law.officer(s[0], s[1], s[2]); o.guard.cast = 'guard'; o.stand = null;
  }
  officer(o, dt, pb) {
    const S = this.S, g = o.guard, a = g.a, q = o.b.a, near = (side, back) => [q.x - Math.sin(q.h) * back + Math.cos(q.h) * side, q.z - Math.cos(q.h) * back - Math.sin(q.h) * side], s = -o.side * .6;
    if (o.stage === 'kneel') {
      const [x, z] = near(s, .12), d = hyp(x - a.x, z - a.z); if (!o.stand && d > .22) { this.round(g, x, z, d > 4 ? 4.3 : 1.9, dt, [o.b.a, S.me.vehicle ? null : S.walker, o.lady?.a]); return; }
      if (!o.stand) { o.stand = .001; a.stop(); S.say(g, HURT.well); } o.stand += dt; a.stop(); a.face = o.stand < 2.6 ? Math.atan2(pb.x - a.x, pb.z - a.z) : q.h; a.rest = o.stand < 2.6 ? 'talk' : 'steady'; if (o.stand > 3.1 && !(o.lady && !o.thanked && o.k < 22)) { this.rise(o, 'led'); a.tweak = p => { touch(p, s > 0 ? 0 : 1, o.b.a.p, s > 0 ? 1 : 0, 0, -.16, 0); }; } return;
    }
    if (o.stage === 'rise') { a.stop(); a.face = q.h; a.rest = 'steady'; return; }
    a.rest = 'idle'; const [x, z] = near(s * .82, .14), d = hyp(x - a.x, z - a.z); a.go(x + q.vx * .16, z + q.vz * .16, clamp(q.speed + d * 2.4, .5, 3)); a.face = q.h;
  }

  // ---- whose bag it was
  claim(o) { const S = this.S, c = o.owner; if (!c || c.state === 'away' || c.state === 'board') return; const q = S.take(c, 'claim'), t = o.b.a; o.lady = q; q.cast = 'lady'; if (hyp(q.a.x - t.x, q.a.z - t.z) > 22 && !S.seen(q.a.x, q.a.z)) { const s = roadSpot(t, 10, 24, S.seen); if (!S.seen(s[0], s[1])) q.a.put(s[0], s[1], s[2]); } }
  // Close by, people go round each other instead of through.
  round(q, x, z, top, dt, others) {
    const a = q.a, d = hyp(x - a.x, z - a.z); if (d > 7) return this.S.walk(q, x, z, top, dt); const ux = (x - a.x) / (d || 1), uz = (z - a.z) / (d || 1); let best = null, near = d;
    for (const p of others) { if (!p) continue; const px = p.x - a.x, pz = p.z - a.z, along = px * ux + pz * uz, off = px * uz - pz * ux; if (along > -.1 && along < near + .2 && Math.abs(off) < .85) { near = along; best = [p, off]; } }
    if (!best) return a.go(x, z, top); const [p, off] = best, s = q.way_ && q.way_[0] === p ? q.way_[1] : off > 0 ? -1 : 1; q.way_ = [p, s]; a.go(p.x + uz * s * 1.1, p.z - ux * s * 1.1, Math.min(top, 2.6));
  }
  owner(o, dt, pb) {
    const S = this.S, q = o.lady, a = q.a, g = o.down; if (!g) { const t = o.b.a; if (hyp(t.x - a.x, t.z - a.z) > 2.6) S.walk(q, t.x, t.z, 4.1, dt); else { a.stop(); a.face = Math.atan2(t.x - a.x, t.z - a.z); } return; } const h = Math.atan2(g.x - o.b.a.x, g.z - o.b.a.z), x = g.x + Math.sin(h) * .48, z = g.z + Math.cos(h) * .48, d = hyp(x - a.x, z - a.z);
    if (!o.got) { if (d > .25 && q.t < 24) { this.round(q, x, z, d > 3 ? 4.1 : 1.9, dt, [o.b.a, S.me.vehicle ? null : S.walker, o.guard?.a]); return; } o.got = .001; a.stop(); if (d < 1) a.play('fetch', { hold: true }); return; }
    o.got += dt; a.stop(); if (o.got < .7) { a.face = Math.atan2(g.x - a.x, g.z - a.z); return; } if (o.bag) { q.bag = o.bag; o.bag = null; tuck(a.p, q.bag); a.tweak = p => reach(p, 1, at.set(.13, .13, .235), .3, [1, -.15, -.5]); a.act = null; } a.face = Math.atan2(pb.x - a.x, pb.z - a.z);
    if (o.got > 1.05 && !o.thanked) { o.thanked = true; S.say(q, HURT.hero); } a.rest = o.got < 3.6 ? 'talk' : 'idle'; if (o.got > 4.4) { o.lady = null; q.cast = null; S.set(q, 'off'); }
  }
}
