// Every vehicle the player can take, and walking. Heading 0 faces +z; forward is (sin h, cos h).
import { tuk, motorbike, bicycle, car, van, lorry, bus, tractor, person, pose, settle, seatedLook, leap, sneak } from './models.js';
import { heroLook } from './looks.js';
import { bayOf } from './parking.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt);

// max and acc in m and s, turn in radians per second, rough: speed kept off the road, lean > 0 rolls outward, < 0 leans into bends.
export const KINDS = {
  tuk: { make: tuk, max: 15.5, acc: 8.5, brake: 19, grip: 7, turn: 2.2, rough: .55, lean: .15, circles: [.62, -.72], r: .72, cam: [6.4, 2.9], eng: 42, taxi: true, top: 70 },
  bike: { make: motorbike, max: 23, acc: 11, brake: 20, grip: 9, turn: 2.35, rough: .6, lean: -.5, circles: [.5, -.5], r: .45, cam: [5, 2.3], eng: 62, taxi: true, top: 100 },
  cycle: { make: bicycle, max: 8.5, acc: 4, brake: 11, grip: 10, turn: 2.4, rough: .8, lean: -.35, circles: [.4, -.4], r: .4, cam: [4.6, 2.2], eng: 0, top: 40 },
  car: { make: car, max: 25, acc: 10, brake: 23, grip: 7.5, turn: 1.75, rough: .5, lean: .11, circles: [1.15, 0, -1.15], r: .88, cam: [7.4, 2.9], eng: 34, taxi: true, top: 120 },
  bus: { make: bus, max: 18, acc: 5, brake: 13, grip: 8, turn: 1.05, rough: .45, lean: .1, circles: [2.95, 1, -1, -2.95], r: 1.22, cam: [13.5, 5.4], eng: 22, top: 90 },
  van: { make: van, max: 22, acc: 8, brake: 21, grip: 7.5, turn: 1.6, rough: .5, lean: .13, circles: [1.35, 0, -1.35], r: .92, cam: [8.2, 3.4], eng: 30, taxi: true, top: 110 },
  lorry: { make: lorry, max: 17, acc: 5.5, brake: 14, grip: 8, turn: 1.2, rough: .6, lean: .1, circles: [1.8, .4, -1, -1.9], r: 1.1, cam: [11, 4.7], eng: 20, top: 80 },
  tractor: { make: tractor, max: 8.5, acc: 5, brake: 13, grip: 10, turn: 1.7, rough: 1, lean: .04, circles: [.95, -.6], r: .85, cam: [7, 3.3], eng: 18, top: 40 },
};
const bay = (key, i) => { const k = bayOf(key, i); return [k.x, k.z, k.h]; };
export const PARKED = [
  ['tuk', ...bay('wadiya', 0), '#b3221b'], ['bike', -36.5, 119.2, 2.4, '#1f4f9e'], ['cycle', -52.4, 119.4, 2.2, '#1c5a35'], ['car', ...bay('hotel', 0), '#e2dfd5'], ['bus', 0, 4.8, Math.PI / 2, '#e9e7e1', '#a3170f', 1], ['tractor', ...bay('farm'), '#a8261e'],
  ['tuk', ...bay('station', 0), '#20613f', undefined, 'new'], ['bike', ...bay('tea', 0), '#7a1d1d'], ['car', ...bay('clinic'), '#6f7f8c', 'hatch'], ['van', ...bay('west'), '#dfe3e2'], ['lorry', ...bay('light'), '#1f6f8f', 1, 1], ['cycle', ...bay('lake', 0), '#7a1d1d'], ['bike', ...bay('estate', 0), '#262a30'], ['tractor', ...bay('field'), '#22528a'], ['cycle', ...bay('school', 0), '#22528a'],
  ['car', ...bay('house1'), '#8c9296', 'saloon'], ['tuk', ...bay('house2'), '#d9a61e'], ['car', ...bay('house3'), '#3c5880', 'saloon'], ['bike', ...bay('house4'), '#1f4f9e'], ['car', ...bay('house5'), '#a3241c', 'hatch'], ['tuk', ...bay('shops'), '#22528a'], ['bike', ...bay('market'), '#1c1c1f'],
];

// Push a circle out of walls, posts and other vehicles. Slides along what it touches.
export function resolve(o, ends, r, world, self) {
  let power = 0, what = null, nx_ = 0, nz_ = 0, end_ = 0, ref = null; const s = Math.sin(o.h), c = Math.cos(o.h);
  for (const end of ends) {
    let x = o.x + s * end, z = o.z + c * end;
    const push = (nx, nz, depth, vx, vz, thing, who) => { o.x += nx * depth; o.z += nz * depth; x += nx * depth; z += nz * depth; const into = -((o.vx - vx) * nx + (o.vz - vz) * nz); if (into > 0) { o.vx += nx * into * 1.08; o.vz += nz * into * 1.08; if (into > power) { power = into; what = thing; nx_ = nx; nz_ = nz; end_ = end; ref = who ?? null; } } };
    const cell = world.town.near(x, z);
    for (const b of cell.boxes) {
      if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
      const px = clamp(x, b.x0, b.x1), pz = clamp(z, b.z0, b.z1), dx = x - px, dz = z - pz, d = Math.hypot(dx, dz); if (d >= r) continue;
      if (d > 1e-4) push(dx / d, dz / d, r - d, 0, 0, 'wall'); else { const g = [[x - b.x0, -1, 0], [b.x1 - x, 1, 0], [z - b.z0, 0, -1], [b.z1 - z, 0, 1]].sort((a, k) => a[0] - k[0])[0]; push(g[1], g[2], g[0] + r, 0, 0, 'wall'); }
    }
    for (const p of cell.posts) { const dx = x - p.x, dz = z - p.z, m = r + p.r, d = Math.hypot(dx, dz); if (d < m && d > 1e-4) push(dx / d, dz / d, m - d, 0, 0, 'post'); }
    for (const k of world.hulls(x, z, self)) { const dx = x - k.x, dz = z - k.z, m = r + k.r, d = Math.hypot(dx, dz); if (d < m && d > 1e-4) push(dx / d, dz / d, m - d, k.vx, k.vz, k.owner, k.ref); }
  }
  const B = world.town.bounds, J = B.jetty; o.x = clamp(o.x, B.x0, B.x1); if (o.z > 136.8 && Math.abs(o.x - J.x) < J.w + .5) { o.x = clamp(o.x, J.x - J.w, J.x + J.w); o.z = clamp(o.z, B.z0, J.z1 - .35); } else o.z = clamp(o.z, B.z0, B.z1); return { power, what, nx: nx_, nz: nz_, end: end_, ref };
}

export class Vehicle {
  constructor(scene, kind, x, z, h, ...look) { this.made = look; Object.assign(this, KINDS[kind], KINDS[kind].make(...look), { kind, style: kind === 'car' ? look[1] ?? 'saloon' : null, home: [x, z, h] }); scene.add(this.group); this.group.userData.parks = true; this.reset(x, z, h); }
  reset(x, z, h) { Object.assign(this, { x, z, h, vx: 0, vz: 0, y: 0, vy: 0, steer: 0, speed: 0, roll: 0, pitch: 0, dip: 0, nudge: 0, crashWait: 0, holeWait: 0, surface: 0, slip: 0, yaw: 0, stopped: false, rollV: 0, pitchV: 0, skid: 0, spin: 0, fell: 0, tip: 0 }); this.place(0, 0); }
  update(dt, input, load, up, world, { hit, bump }) {
    const s = this, max0 = s.max * (1 + .1 * up.engine), acc = s.acc * (1 + .15 * up.engine), brake = s.brake * (1 + .15 * up.tyres), grip = s.grip * (1 + .22 * up.tyres);
    const want = clamp(input.steer + s.nudge, -1, 1); s.nudge *= Math.exp(-2.2 * dt);
    const easy = !!input.easy; s.steer += (want - s.steer) * ease(Math.abs(want) > Math.abs(s.steer) ? easy ? 7 - Math.min(2.6, Math.abs(s.speed) * .16) : 7 : easy ? 14 : 11, dt);
    s.surface = world.town.surface(s.x, s.z);
    let fx = Math.sin(s.h), fz = Math.cos(s.h), vf = s.vx * fx + s.vz * fz;
    // Turning eases in and tightens up as you slow down.
    const turn = -s.steer * s.turn * clamp(vf / 5.5, -1, 1) / (1 + Math.max(0, vf - 7) * (easy ? .085 : .05)); s.yaw += (turn - s.yaw) * ease(12, dt); s.h += (s.yaw + s.spin) * dt; if (s.spin && Math.abs(s.spin *= Math.exp(-2.5 * dt)) < .02) s.spin = 0; // turned by a blow
    // Hands off on a road, nearly straight: it finds the line of the road by itself. All roads of the village run along x or z.
    if (easy && s.surface === 0 && vf > 4 && Math.abs(want) < .06 && !s.spin) { const q = Math.PI / 2, off = s.h - Math.round(s.h / q) * q; if (Math.abs(off) < .3) s.h -= off * ease(1.5, dt); }
    fx = Math.sin(s.h); fz = Math.cos(s.h); vf = s.vx * fx + s.vz * fz; let vl = -s.vx * fz + s.vz * fx;
    // Braking hard into a bend breaks the back loose, as in an old action film.
    const slide = input.throttle < 0 && vf > 8 && Math.abs(s.steer) > .45 && s.kind !== 'cycle' && s.kind !== 'tractor'; if (slide) s.h -= s.steer * .55 * dt; vl *= Math.exp(-grip * (slide ? .34 : 1) * (1 - Math.min(.75, Math.abs(s.spin) * .4)) * dt); s.slip = Math.abs(vl);
    s.skid = s.surface === 2 || s.kind === 'cycle' ? 0 : Math.max(clamp((s.slip - 2.2) / 3, 0, 1), input.throttle < 0 && vf > 6 ? .55 : 0);
    const max = max0 * load.speed * (s.surface === 2 ? s.rough : 1), thr = input.throttle, before = vf;
    if (thr > 0) vf += (vf < 0 ? brake : acc * load.pull * Math.max(0, 1 - Math.max(0, vf / max) ** 2.2)) * thr * dt; else if (thr < 0) vf = vf > .3 ? Math.max(0, vf + brake * thr * dt) : Math.max(vf - acc * .7 * dt, -Math.min(5, s.max * .4)); else vf *= Math.exp(-.45 * dt), vf -= Math.sign(vf) * Math.min(Math.abs(vf), 2.6 * dt);
    if (vf > max) vf -= (vf - max) * ease(3, dt);
    s.vx = fx * vf - fz * vl; s.vz = fz * vf + fx * vl; s.x += s.vx * dt; s.z += s.vz * dt; s.crashWait -= dt; s.holeWait -= dt;
    const i = resolve(s, s.circles, s.r, world, s); if (i.power > 3.6 && s.crashWait <= 0) { s.crashWait = .8; hit(i.power, i.what, i); }
    s.speed = s.vx * Math.sin(s.h) + s.vz * Math.cos(s.h);
    if (s.holeWait <= 0 && Math.abs(s.speed) > 5) for (const o of world.town.holes) if ((o.x - s.x) ** 2 + (o.z - s.z) ** 2 < 1.2) { s.holeWait = .7; s.dip = -1.7; bump(); break; }
    this.place(dt, (vf - before) / Math.max(dt, .001), world.town.height(s.x, s.z, s.surface));
  }
  place(dt, acc, floor = 0) {
    this.y += (floor - this.y) * ease(12, dt); // body rides on springs rather than snapping to the kerb
    this.vy += (-this.lift * 160 - this.vy * 15 || 0) * dt; if (this.dip) { this.vy += this.dip; this.dip = 0; } this.lift = clamp((this.lift || 0) + this.vy * dt, -.12, .2);
    const tilt = clamp(this.yaw * this.speed / 26, -1, 1), wantPitch = clamp(-acc * .0062, -.055, .07); if (this.surface === 2 && Math.abs(this.speed) > 2) this.vy += (Math.random() - .5) * Math.min(12, Math.abs(this.speed)) * .5 * Math.sqrt(dt);
    // Two wheels lean smoothly. The rest sway on their springs and settle.
    if (this.lean_ < 0) { const k = ease(7, dt); this.roll += (tilt * this.lean_ - this.roll) * k; this.pitch += (wantPitch * .6 - this.pitch) * k; }
    else { this.rollV += ((tilt * this.lean_ - this.roll) * 85 - this.rollV * 9.5) * dt; this.roll += this.rollV * dt; this.pitchV += ((wantPitch - this.pitch) * 95 - this.pitchV * 9) * dt; this.pitch += this.pitchV * dt; }
    this.group.position.set(this.x, this.y, this.z); this.group.rotation.y = this.h; this.lean.rotation.set(this.pitch, 0, this.roll); this.lean.position.y = this.lift; if (this.fell || this.tip) { this.tip += (this.fell - this.tip) * ease(this.fell ? 6 : 4, dt); if (!this.fell && Math.abs(this.tip) < .01) this.tip = 0; this.lean.rotation.z += this.tip * 1.42; this.lean.position.y += Math.abs(this.tip) * (this.kind === 'tuk' ? .6 : .17); } // on its side
    for (const f of this.front) f.rotation.y = -this.steer * .5 / (1 + Math.abs(this.speed) * .06); for (const w of this.rolling) w.k.rotation.x += this.speed * dt / w.r;
  }
}
// The model group is called lean, so the spec's lean amount is kept as lean_.
for (const k of Object.values(KINDS)) { k.lean_ = k.lean; delete k.lean; }

export class Walker {
  constructor(scene) {
    this.scene = scene; this.dress(heroLook());
    this.circles = [0]; this.r = .34; this.reset(-12, 111, 1.6);
  }
  reset(x, z, h) { Object.assign(this, { x, z, h, vx: 0, vz: 0, y: 0, vy: 0, speed: 0, phase: 0, air: false, idle: 0, mix: 1, kind: '', land: 0, turn: 0, push: 0, prep: 0, wind: 1, fast: 0, lead: 0, low: 0, duck: false, aim: null, thump: 0 }); }
  // Three figures: standing, at the wheel and with a glass in hand. New clothes take the place of the old ones wherever they are.
  dress(l) {
    const old = [this.up, this.down, this.glass], now = [person({ ...l, hold: 'free' }), person({ ...seatedLook(l), hold: 'free' }), person({ ...seatedLook(l), hold: true })]; now.forEach((p, i) => { const o = old[i], home = o ? o.parent : i === 1 ? null : this.scene; p.visible = o ? o.visible : i === 0; if (o) { p.position.copy(o.position); p.rotation.copy(o.rotation); o.removeFromParent(); } home?.add(p); });
    [this.up, this.down, this.glass] = now; this.look = l; pose(this.up, 'idle', 0); pose(this.down, this.ride ?? 'tuk'); pose(this.glass, 'sit', 0);
  }
  // dx, dz: wanted direction, length 0 to 1.
  update(dt, dx, dz, run, jump, world) {
    if (jump && this.duck) this.duck = jump = false; this.low += ((this.duck ? 1 : 0) - this.low) * ease(9, dt);
    const h0 = this.h, v0 = this.speed, want = this.duck ? 1.45 : run === true ? 6.4 : run || 2.7, k = ease(this.air ? 1.2 : this.prep > 0 && v0 < 3 ? 4 : 11, dt); this.vx += (dx * want - this.vx) * k; this.vz += (dz * want - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt;
    this.struck = resolve(this, this.circles, this.r, world, this); this.speed = Math.hypot(this.vx, this.vz);
    // The knees bend first, then the feet leave the ground.
    const floor = world.town.height(this.x, this.z); if (jump && !this.air && !(this.prep > 0) && this.land < .5) { this.fast = clamp((this.speed - 1.6) / 3, 0, 1); this.prep = this.wind = .13 - .075 * this.fast; }
    if (this.prep > 0 && (this.prep -= dt) <= 0) { this.prep = 0; this.vy = 4.5 + .35 * this.fast; this.air = true; this.lead = Math.sin(this.phase) > 0 ? 0 : 1; }
    if (this.air) { this.vy -= 13 * dt; this.y += this.vy * dt; if (this.y <= floor && this.vy < 0) { this.y = floor; this.air = false; this.land = Math.min(1, -this.vy / 5); this.thump = this.land; this.vy = 0; if (this.fast > .4) this.phase = this.lead ? 4.4 : 1.25; } } else this.y += (floor - this.y) * ease(16, dt);
    if (Math.hypot(dx, dz) > .05 && this.aim == null) { const t = Math.atan2(dx, dz); this.h += Math.atan2(Math.sin(t - this.h), Math.cos(t - this.h)) * ease(this.air ? 3 : 11, dt); } else if (this.aim != null) this.h += Math.atan2(Math.sin(this.aim - this.h), Math.cos(this.aim - this.h)) * ease(14, dt);
    const stride = this.phase; this.phase += dt * (this.speed < .1 ? 0 : this.duck ? 2 + this.speed * 2.6 : 3.1 + this.speed * 1.5); this.idle += dt; this.up.position.set(this.x, this.y, this.z); this.up.rotation.y = this.h;
    const go = this.speed > .25, kind = this.air ? 'air' : this.duck ? go ? 'sneak' : 'squat' : go ? 'walk' : 'idle'; if (kind !== this.kind) { this.kind = kind; this.mix = 0; } this.mix = Math.min(1, this.mix + dt * 3.4);
    if (kind === 'air') leap(this.up, this.vy, this.fast, this.lead); else if (this.duck) sneak(this.up, this.phase, clamp(this.speed / 1.3, 0, 1), this.idle); else pose(this.up, kind, kind === 'walk' ? this.phase : this.idle, clamp((this.speed - 2.7) / 3.5, 0, 1)); if (this.aim != null && go && !this.air) { let r = Math.atan2(Math.sin(Math.atan2(this.vx, this.vz) - this.h), Math.cos(Math.atan2(this.vx, this.vz) - this.h)); if (Math.abs(r) > 1.7) { r -= Math.sign(r) * Math.PI; this.phase -= dt * 2 * (3.1 + this.speed * 1.5); } const { hips, torso } = this.up.userData; hips.rotation.y += r * .75; torso.rotation.y -= r * .75; } this.crouch(dt); settle(this.up, this.mix < 1 ? ease((kind === 'air' ? 12 : 7) + 20 * this.mix, dt) : 1);
    // Lean into turns, forward to speed up and back to stop.
    this.turn += (clamp(Math.atan2(Math.sin(this.h - h0), Math.cos(this.h - h0)) / Math.max(dt, .001) * this.speed * .012, -.22, .22) - this.turn) * ease(8, dt); this.push += (clamp((this.speed - v0) / Math.max(dt, .001) * .014, -.16, .16) - this.push) * ease(9, dt); this.up.rotation.set(this.push, this.h, -this.turn, 'YXZ');
    return !this.air && this.speed > .6 && Math.floor(this.phase / Math.PI) !== Math.floor(stride / Math.PI); // true on each footfall
  }
  // Knees give when the feet land after a jump.
  crouch(dt) {
    const { hips, legs, torso, arms } = this.up.userData, w = this.prep > 0 ? 1 - this.prep / this.wind * .5 : 0, l = Math.max(this.land * (1 - .45 * (this.fast ?? 0)), w); if (l <= 0) return; const deep = .27 * l; hips.position.y -= deep; torso.rotation.x += .32 * l;
    for (const g of legs) { g.a.rotation.x -= .92 * l; g.k.rotation.x += 1.62 * l; } for (const [i, a] of arms.entries()) { a.a.rotation.x += (w ? .75 : .35) * l; a.a.rotation.z += (i ? 1 : -1) * .22 * l; } this.land = Math.max(0, this.land - dt * 3.1);
  }
  board(v) { this.up.visible = false; this.down.visible = !v.hidden; if (!v.hidden) { v.driver.add(this.down); this.ride = v.pose; pose(this.down, v.pose); } }
  leave(v, world) {
    const fx = Math.sin(v.h), fz = Math.cos(v.h), side = v.r + .75, reach = Math.max(...v.circles) + v.r + .7;
    for (const [a, b] of [[side, 0], [-side, 0], [side, -1.4], [-side, -1.4], [side, 1.4], [-side, 1.4], [0, -reach], [0, reach]]) {
      const x = v.x + fz * a + fx * b, z = v.z - fx * a + fz * b, probe = { x, z, h: 0, vx: 0, vz: 0 }; resolve(probe, [0], this.r, world, this);
      if (Math.hypot(probe.x - x, probe.z - z) < .12) { this.reset(x, z, v.h); this.y = world.town.height(x, z); this.down.removeFromParent(); this.up.visible = true; this.up.position.set(x, this.y, z); this.up.rotation.y = v.h; return true; }
    }
    return false;
  }
}
