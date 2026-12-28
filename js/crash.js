// What a blow does: a vehicle turns, rocks and bounces, the other one is pushed away, glass and broken pieces fly, and whoever sits on two wheels is thrown off.
import * as THREE from 'three';
import { resolve } from './vehicles.js';
import { sfx } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), MASS = { cycle: .15, bike: .3, tuk: .6, car: 1.2, van: 1.7, tractor: 2, lorry: 4, bus: 6 }, PALE = ['#dfe3e6', '#23262b', '#23262b', '#8d939c'];
const o = new THREE.Object3D(), hue = new THREE.Color();

// Pieces that fall, jump once or twice and stay on the road for a while.
class Debris {
  constructor(scene, height, small) {
    this.height = height; this.kinds = { glass: [new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ color: '#d6ecef', roughness: .08, metalness: .25, transparent: true, opacity: .78 }), small ? 40 : 110], bit: [new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .45, metalness: .2 }), small ? 20 : 56] };
    for (const k in this.kinds) { const [g, m, n] = this.kinds[k], mesh = new THREE.InstancedMesh(g, m, n); mesh.frustumCulled = false; mesh.castShadow = k === 'bit'; mesh.receiveShadow = true; o.scale.setScalar(0); o.updateMatrix(); for (let i = 0; i < n; i++) { mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, hue.set('#ffffff')); } scene.add(mesh); this.kinds[k] = { mesh, n, next: 0, list: Array.from({ length: n }, () => ({ t: 0, live: false })) }; }
  }
  // dx, dz: the way they fly; v: how fast.
  throw(kind, n, x, y, z, dx, dz, v, size, colour) {
    const K = this.kinds[kind]; for (let q = 0; q < n; q++) { const i = K.next = (K.next + 1) % K.n, p = K.list[i], a = rnd(-1.2, 1.2), c = Math.cos(a), s = Math.sin(a), f = v * rnd(.25, 1); Object.assign(p, { live: true, still: false, t: 0, x: x + rnd(-.25, .25), y: y + rnd(-.15, .3), z: z + rnd(-.25, .25), vx: (dx * c - dz * s) * f, vz: (dx * s + dz * c) * f, vy: rnd(1, 2.6 + v * .2), rx: rnd(0, 6), ry: rnd(0, 6), rz: rnd(0, 6), w: rnd(-14, 14), u: rnd(-14, 14), sx: size * rnd(.4, 1.1), sy: size * (kind === 'glass' ? rnd(.15, .4) : rnd(.12, .4)), sz: size * rnd(.4, 1.6) }); if (colour) K.mesh.setColorAt(i, hue.set(Math.random() < .55 ? colour : PALE[Math.floor(Math.random() * 4)])); } if (K.mesh.instanceColor) K.mesh.instanceColor.needsUpdate = true;
  }
  tick(dt) {
    for (const k in this.kinds) { const K = this.kinds[k]; let any = false; K.list.forEach((p, i) => {
      if (!p.live) return; p.t += dt; const end = p.t > 40; if (p.still && !end) return; any = true;
      if (!p.still) { p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.w * dt; p.rz += p.u * dt; const f = this.height(p.x, p.z) + p.sy * .5 + .004; if (p.y <= f) { p.y = f; if (p.vy < -1.1) { p.vy *= -.32; p.vx *= .55; p.vz *= .55; p.w *= .5; p.u *= .5; } else { p.vy = 0; const s = Math.exp(-7 * dt); p.vx *= s; p.vz *= s; p.w = p.u = 0; p.rx += (Math.round(p.rx / Math.PI) * Math.PI - p.rx) * Math.min(1, dt * 14); p.rz += (Math.round(p.rz / Math.PI) * Math.PI - p.rz) * Math.min(1, dt * 14); if (Math.hypot(p.vx, p.vz) < .05) p.still = true; } } }
      const s = end ? Math.max(0, 1 - (p.t - 40) / 2) : 1; if (!s) p.live = false; o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx, p.ry, p.rz); o.scale.set(p.sx * s, p.sy * s, p.sz * s); o.updateMatrix(); K.mesh.setMatrixAt(i, o.matrix);
    }); if (any) K.mesh.instanceMatrix.needsUpdate = true; }
  }
}

export class Crash {
  // o: scene, town, world, traffic, me, walker, damage, streets, law, life, puffs, small, loose() (may the player be thrown out now), alight()
  constructor(q) { Object.assign(this, q); this.debris = new Debris(this.scene, (x, z) => this.town.height(x, z), this.small); this.moving = new Map(); this.t = 0; }
  mass(v) { return MASS[v.kind] ?? 1.2; }
  // A blow of the player's vehicle v against what. i: from resolve(), its push nx, nz and the end of the vehicle that was hit.
  impact(v, power, what, i) {
    const s = Math.sin(v.h), c = Math.cos(v.h), { nx, nz } = i, end = i.end ?? 0, lx = nx * c - nz * s, lz = nx * s + nz * c, hit = Math.min(power, 16), M = this.mass(v), x = v.x + s * end - nx * v.r, z = v.z + c * end - nz * v.r, other = what?.lane ? what : i.ref ?? null, m = other ? this.mass(other) : 30, share = clamp(m / (m + M) * 1.5, .15, 1);
    // Against something light little happens to the one who hits; against a wall everything does.
    v.spin = clamp((v.spin || 0) + (end * lx * .15 + lz * rnd(-.05, .05)) * hit * share, -3.4, 3.4); v.vx += nx * hit * .17 * share; v.vz += nz * hit * .17 * share; this.rock(v, lx, lz, hit * share);
    if (hit > 5 && v.kind !== 'cycle') { const body = v.made?.[0], fly = 1.5 + hit * .28; this.debris.throw('glass', Math.round((hit - 3) * (v.kind === 'bike' ? .8 : 2)), x, .8, z, nx, nz, fly, .026); this.debris.throw('bit', Math.round((hit - 4) * .8), x, .55, z, nx, nz, fly, .12, body); if (other && hit > 6) { this.debris.throw('glass', Math.round(hit), x, .8, z, -nx, -nz, fly, .026); this.debris.throw('bit', Math.round(hit * .4), x, .55, z, -nx, -nz, fly, .11, other.paint?.[0] ?? other.made?.[0]); } }
    const push = hit * clamp(M / (M + m) * 1.5, .06, 1.1); if (what?.lane) this.knock(what, push, power, nx, nz, x, z); else if (i.ref) this.shove(i.ref, push, power, nx, nz, x, z);
    if (this.me.vehicle !== v || !this.loose()) return; const two = v.kind === 'bike' || v.kind === 'cycle', tuk = v.kind === 'tuk' && power > 10 && (Math.abs(lx) > .45 || Math.abs(v.spin) > 1.5); if (!(two && power > (v.kind === 'cycle' ? 5 : 6.8)) && !tuk) return;
    const dx = -nx * power + v.vx, dz = -nz * power + v.vz, l = Math.hypot(dx, dz) || 1, was = [v.vx, v.vz], side = lx * dx > 0 ? 1 : -1; this.alight(); [v.vx, v.vz] = was; v.fell = Math.random() < .5 ? side : -side; this.coast(v, 2.4); const w = this.walker; w.x = v.x - nx * .3 + dx / l * .5; w.z = v.z - nz * .3 + dz / l * .5; this.streets.tumble(dx, dz, clamp(power * 1.05, 6, 13)); const low = this.streets.low; low.vy = clamp(power * .3, 2, 4.6); if (other) { low.over = true; low.vy = 4.4; low.vx = dx / l * 6.6; low.vz = dz / l * 6.6; }
  }
  // The body goes on for a moment where the wheels stop.
  rock(v, lx, lz, hit) { const k = Math.min(hit, 12); if (v.rollV != null) { v.rollV += lx * k * .15; v.pitchV += -lz * k * .12; } if (v.vy != null) v.vy += k * .05; }
  // A vehicle in the traffic is pushed out of its lane. It finds its way back when it drives on.
  knock(v, push, power, nx, nz, x, z) {
    const K = v.knock ??= { x: 0, z: 0, h: 0, vx: 0, vz: 0, w: 0 }, rx = x - v.x, rz = z - v.z; K.vx -= nx * push; K.vz -= nz * push; K.w = clamp(K.w + (rz * -nx - rx * -nz) * push * .16, -2.4, 2.4); const s = Math.sin(v.h), c = Math.cos(v.h); this.rock(v, -(nx * c - nz * s), -(nx * s + nz * c), push * .9); v.v *= .3;
    if (v.kind === 'bike' && power > 3.8) this.streets.unseat(v, power, -nx, -nz);
  }
  // One that stands at the roadside slides and turns until its tyres hold it.
  shove(v, push, power, nx, nz, x, z) {
    const rx = x - v.x, rz = z - v.z, s = Math.sin(v.h), c = Math.cos(v.h); v.vx -= nx * push * .8; v.vz -= nz * push * .8; v.spin = clamp((v.spin || 0) + (rz * -nx - rx * -nz) * push * .2, -3, 3); this.rock(v, -(nx * c - nz * s), -(nx * s + nz * c), push); this.damage.hit(v, power * .85, -nx, -nz); if ((v.kind === 'bike' || v.kind === 'cycle') && power > 3.6 && !v.fell) v.fell = nx * c - nz * s > 0 ? 1 : -1; this.coast(v, 1.6);
    if (power > 5.5 && !this.life.free(v) && !this.law.hot.has(v) && !(this.t < (v.told ?? 0))) { v.told = this.t + 20; if (Math.random() < .3 || !this.streets.quarrel.owner(v, power)) this.law.crime('crash', v); }
  }
  coast(v, time) { v.coasting = true; this.moving.set(v, Math.max(time, this.moving.get(v) ?? 0)); }
  // Back on its wheels.
  right(v) { v.fell = 0; sfx.clack(500); sfx.thud(.4); this.coast(v, 1.2); }
  stop(v) { this.moving.delete(v); v.coasting = false; }
  tick(dt) {
    this.t += dt; this.debris.tick(dt); for (const [v, t] of this.moving) {
      if (this.me.vehicle === v || !v.group.parent) { this.stop(v); continue; } const sp = Math.hypot(v.vx, v.vz), k = sp ? Math.max(0, sp - (v.fell ? 6 : 4.5) * dt) / sp : 0; v.vx *= k; v.vz *= k; v.x += v.vx * dt; v.z += v.vz * dt; v.h += (v.spin || 0) * dt; v.spin = (v.spin || 0) * Math.exp(-2.8 * dt); v.steer *= Math.exp(-3 * dt); v.yaw = 0; const i = resolve(v, v.circles, v.r, this.world, v); if (i.power > 3.5) { sfx.crash(); this.rock(v, 0, 0, i.power); }
      v.speed = v.vx * Math.sin(v.h) + v.vz * Math.cos(v.h); if (v.fell) v.speed = 0; v.place(dt, 0, this.town.height(v.x, v.z)); v.speed = 0; if (t - dt <= 0 && sp < .1 && Math.abs(v.spin) < .05) { v.vx = v.vz = v.spin = 0; this.stop(v); } else this.moving.set(v, Math.max(0, t - dt));
    }
    for (const v of this.traffic.cars) { const K = v.knock; if (!K) continue; K.x += K.vx * dt; K.z += K.vz * dt; K.h += K.w * dt; const f = Math.exp(-3.2 * dt); K.vx *= f; K.vz *= f; K.w *= f; const l = Math.hypot(K.x, K.z); if (l > 1.9) { K.x *= 1.9 / l; K.z *= 1.9 / l; } K.h = clamp(K.h, -.9, .9); if (v.v > .5 && !v.out) { const b = Math.exp(-1.1 * dt); K.x *= b; K.z *= b; K.h *= b; if (l < .02 && Math.abs(K.h) < .01) v.knock = null; } }
  }
}

// Who can be called in need: somebody for the hurt, the police, and the garage.
export class Rescue {
  // o: me, streets, law, damage, popup, crash, price(v), pay(n), driven(), health(), busy(), mended(v)
  constructor(q) { Object.assign(this, q); }
  // The nearest person who lies or sits hurt by the road.
  get patient() { const b = this.me.body; let best = null, n = 70; for (const q of this.streets.list) { if (q.cast || !['floored', 'sit', 'fall'].includes(q.state) || q.role === 'police' || q.role === 'thief' || q.role === 'pick') continue; const d = Math.hypot(q.a.x - b.x, q.a.z - b.z); if (d < n) { n = d; best = q; } } return best; }
  get coming() { const A = this.streets.amb, b = this.me.body; return A && A.stage !== 'go' ? Math.round(Math.hypot(A.p.v.x - b.x, A.p.v.z - b.z)) : null; }
  get hurt() { return this.health() < 70; }
  help(self) { const b = self ? this.streets.self() : this.patient; if (!b || this.streets.amb) return false; if (!self) { b.helped = true; if (b.mine) this.law.forgive(b); } return this.streets.call(b); }
  // An accident that has not been settled: the other driver, or somebody who was knocked down.
  get case_() { const b = this.me.body; return this.streets.list.find(q => Math.hypot(q.a.x - b.x, q.a.z - b.z) < 45 && (q.role === 'driver' && !q.done && ['inspect', 'argue'].includes(q.state) || q.mine && !q.settled)) ?? null; }
  report() { const b = this.case_; if (!b) return false; this.law.forgive(b); this.law.karma(3); if (b.role === 'driver') this.streets.leave(b); return true; }
  get wreck() { const v = this.me.vehicle ?? this.driven(), b = this.me.body; return v && (this.damage.of(v) > 6 || v.fell) && Math.hypot(v.x - b.x, v.z - b.z) < 90 ? v : null; }
  mend() { const v = this.wreck; if (!v || !this.pay(this.price(v))) return false; this.damage.mend(v); if (v.fell) this.crash.right(v); this.mended(v); return true; }
}
