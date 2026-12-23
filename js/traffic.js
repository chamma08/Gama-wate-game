// Buses, cars and tuk-tuks that keep left and follow the road grid, plus wandering cows.
import * as THREE from 'three';
import { LINES, hasEdge } from './town.js';
import { Beast } from './animals.js';
import { bus, car, van, lorry, motorbike, tuk, flattened, person, seatedLook, driverLook, riders, pose, shake } from './models.js';
import { random, pick, shared } from './builder.js';

const KINDS = {
  bus: { cruise: 8.5, half: 4.1, r: 1.3, circles: [-2.8, 0, 2.8] },
  car: { cruise: 9.5, half: 1.9, r: .95, circles: [-.95, .95] },
  tuk: { cruise: 8, half: 1.35, r: .8, circles: [-.6, .6] },
  van: { cruise: 9, half: 2.25, r: 1, circles: [-1.2, 0, 1.2] },
  lorry: { cruise: 7.6, half: 2.8, r: 1.15, circles: [-1.8, 0, 1.8] },
  bike: { cruise: 10, half: 1.05, r: .5, circles: [-.4, .4] },
};
const FLEET = [
  ['bus', () => bus('#a3241c', '#e2ab22')], ['bus', () => bus('#e9e7e1', '#7a2bc4', 0)], ['bus', () => bus('#dfe6e8', '#12407a', 2)],
  ...[['#dcd9cf', 'hatch'], ['#3c5880', 'saloon'], ['#8c9296', 'saloon'], ['#a3241c', 'hatch']].map(c => ['car', () => car(...c)]), ['van', () => van('#e8e6df', 'school')], ['lorry', () => lorry('#d9822b', 0, 0)],
  ...['#7a1d1d', '#1c1c1f', '#1f4f9e'].map(c => ['bike', () => motorbike(c)]),
  ...['#20613f', '#b3221b', '#22528a', '#1c1c1f', '#d9a61e', '#20613f'].map(c => ['tuk', () => tuk(c)]),
];

function lane(a, b) {
  const A = [LINES[a[0]], LINES[a[1]]], B = [LINES[b[0]], LINES[b[1]]], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
  const at = d => [A[0] + dx * d + dz * 2.5, A[1] + dz * d - dx * 2.5];
  return { dx, dz, from: at(6.5), to: at(len - 6.5), end: B };
}
const curve = (p, c, q) => ({ p, c, q, len: (Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(c[0] - p[0], c[1] - p[1]) + Math.hypot(q[0] - c[0], q[1] - c[1])) / 2 });

export class Traffic {
  constructor(scene) {
    this.scene = scene; this.rnd = random(5);
    this.cars = FLEET.map(([kind, make], i) => {
      const mesh = flattened(make()), { driver, seat, pose: sit } = mesh.userData, man = person({ ...seatedLook(driverLook(i)), helmet: kind === 'bike' ? ['#e8e6df', '#1c1c1f', '#b3221b'][i % 3] : null }); man.position.copy(driver); pose(man, sit); mesh.add(man); scene.add(mesh);
      const back = kind === 'bus' ? Array.from({ length: 14 }, (_, k) => [k % 2 ? .62 : -.62, 1.2, 2.45 - (k >> 1) * .92]).filter((_, k) => (k * 7 + i * 5) % 11 < 6) : kind === 'tuk' ? [[[.25, .77, -.72], [-.27, .77, -.72]], [], [[0, .77, -.72]], [[.26, .77, -.72]], [], [[-.26, .77, -.72], [.26, .77, -.72]]][i % 6] : kind === 'van' ? [[.4, .74, .72], [-.45, .74, -.55], [.2, .74, -.5], [.5, .74, -1.45], [-.2, .74, -1.4]] : i % 2 ? [[seat.x, seat.y, seat.z]] : [];
      if (back.length) mesh.add(riders(back, i + 3, kind)); return { kind, ...KINDS[kind], mesh, man, sit, high: false };
    });
    { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const q = c.getContext('2d'), I = q.createImageData(64, 128); // two soft cones that widen and fade
      for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const d = 1 - y / 127, w = .1 + .3 * d; let a = 0; for (const o of [-.13, .13]) a += Math.exp(-(((x / 63 - .5 - o * (1 + d * .5)) / w) ** 2) * 2.2); const edge = Math.min(1, Math.min(x, 63 - x) / 14); a *= Math.min(1, d * 9) * (1 - d) ** 1.4 * edge * .75; I.data.set([255, 236, 196, Math.min(255, a * 255)], (y * 64 + x) * 4); } q.putImageData(I, 0, 0);
      this.beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 11).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 5.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }), FLEET.length); this.beams.frustumCulled = false; this.beams.visible = false; scene.add(this.beams); this.spot = new THREE.Object3D(); }
    this.cows = [[-32, -24.4], [33, 64], [-66, 78], [22, 8], [88, 108], [-90, 23], [-8, -64]].map(([x, z], i) => { const b = new Beast('cow', ['cream', 'brown', 'grey'][i % 3]); scene.add(b.group); return { b, kind: 'cow', head: true, group: b.group, x, z }; });
    this.reset();
  }
  reset() {
    const starts = [];
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (const [c, d] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]])
      if (hasEdge(a, b, c, d) && !(b === 5 && d === 5)) starts.push([[a, b], [c, d]]);
    for (const v of this.cars) {
      const [from, to] = starts.splice(Math.floor(this.rnd() * starts.length), 1)[0], l = lane(from, to);
      Object.assign(v, { from, to, lane: l, turning: false, path: curve(l.from, [(l.from[0] + l.to[0]) / 2, (l.from[1] + l.to[1]) / 2], l.to), s: 4 + this.rnd() * 18, v: 4, stun: 0, wait: 0, ignore: 0, aside: 0, asideFor: 0, passing: 0, honk: 0, near: 0, rage: 0, hush: 0, honks: 0, chat: 0, max: v.cruise * (.9 + this.rnd() * .2) });
      this.place(v, 0);
    }
    for (const c of this.cows) {
      c.hx ??= c.x; c.hz ??= c.z; Object.assign(c, { x: c.hx, z: c.hz, h: this.rnd() * 6, hold: 0, away: 0, scared: 0, near: 0 });
      // The verge is whichever pavement is closer.
      const nx = LINES.reduce((p, l) => Math.abs(l - c.hx) < Math.abs(p - c.hx) ? l : p), nz = LINES.reduce((p, l) => Math.abs(l - c.hz) < Math.abs(p - c.hz) ? l : p);
      if (Math.abs(nx - c.hx) < Math.abs(nz - c.hz)) { c.sx = nx + (Math.sign(c.hx - nx) || 1) * 6.4; c.sz = c.hz; } else { c.sx = c.hx; c.sz = nz + (Math.sign(c.hz - nz) || 1) * 6.4; }
    }
  }
  next(v) {
    if (v.turning) { v.turning = false; v.lane = v.nextLane; const l = v.lane; v.path = curve(l.from, [(l.from[0] + l.to[0]) / 2, (l.from[1] + l.to[1]) / 2], l.to); return; }
    const [a, b] = v.to, ways = [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]].filter(([c, d]) => hasEdge(a, b, c, d) && !(c === v.from[0] && d === v.from[1]));
    const ahead = ways.find(([c, d]) => c - a === v.to[0] - v.from[0] && d - b === v.to[1] - v.from[1]);
    const to = ahead && this.rnd() < (v.kind === 'bus' ? .7 : .45) ? ahead : pick(ways, this.rnd);
    const l = lane(v.to, to), o = v.lane, bend = Math.abs(o.dx * l.dx + o.dz * l.dz) < .5;
    const c = bend ? [o.end[0] + (o.dz + l.dz) * 2.5, o.end[1] - (o.dx + l.dx) * 2.5] : [(o.to[0] + l.from[0]) / 2, (o.to[1] + l.from[1]) / 2];
    v.path = curve(o.to, c, l.from); v.turning = true; v.nextLane = l; v.from = v.to; v.to = to;
  }
  place(v) {
    const { p, c, q, len } = v.path, t = Math.min(1, v.s / len), u = 1 - t;
    const dx = u * (c[0] - p[0]) + t * (q[0] - c[0]), dz = u * (c[1] - p[1]) + t * (q[1] - c[1]), d = Math.hypot(dx, dz) || 1;
    v.fx = dx / d; v.fz = dz / d;
    v.x = u * u * p[0] + 2 * u * t * c[0] + t * t * q[0] + v.fz * v.aside; v.z = u * u * p[1] + 2 * u * t * c[1] + t * t * q[1] - v.fx * v.aside;
    v.mesh.position.set(v.x, 0, v.z); v.mesh.rotation.y = Math.atan2(v.fx, v.fz) + (v.side = (v.side || 0) * .9 + (v.aside - (v.was ?? v.aside)) * .5); v.was = v.aside;
  }
  // Free distance in front of a vehicle, and who is blocking it.
  gap(v, bodies, player) {
    let best = 99, who = null;
    const test = (x, z, r, tag) => { const dx = x - v.x, dz = z - v.z, f = dx * v.fx + dz * v.fz; if (f <= 0 || f > v.half + 14) return; if (Math.abs(dx * v.fz - dz * v.fx) < v.r + r + .15) { const g = f - v.half - r; if (g < best) { best = g; who = tag; } } };
    if (v.ignore <= 0) for (const o of this.cars) if (o !== v && Math.abs(o.x - v.x) < 20 && Math.abs(o.z - v.z) < 20) for (const k of o.circles) test(o.x + o.fx * k, o.z + o.fz * k, o.r, 'traffic');
    for (const p of bodies) if (Math.abs(p.x - v.x) < 24 && Math.abs(p.z - v.z) < 24 && !(v.passing > 0 && Math.abs(p.speed) < 1)) for (const k of p.circles) test(p.x + Math.sin(p.h) * k, p.z + Math.cos(p.h) * k, p.r, p === player || p.phase != null ? 'player' : 'parked');
    for (const c of this.cows) test(c.x, c.z, .9, 'cow');
    return [best, who];
  }
  // bodies: everything the player owns or is, so traffic stops for it and drives around parked vehicles.
  // Pools of headlight on the road in front of every vehicle.
  shine() {
    const n = shared.night.value, B = this.beams, o = this.spot; B.visible = n > .1; if (!B.visible) return; B.material.opacity = n * .34;
    this.cars.forEach((v, i) => { const h = v.mesh.rotation.y, f = v.circles.at(0) + .3; o.position.set(v.x + Math.sin(h) * f, .05, v.z + Math.cos(h) * f); o.rotation.y = h; o.scale.setScalar(v.kind === 'tuk' ? .8 : 1); o.updateMatrix(); B.setMatrixAt(i, o.matrix); }); B.instanceMatrix.needsUpdate = true;
  }
  update(dt, player, sound, bodies = [player]) {
    this.shine();
    this.hailed = (this.hailed ?? 6) - dt;
    if (this.answer && (this.answer.wait -= dt) <= 0) { const { v } = this.answer; this.answer = null; sound.traffic(v.kind === 'bus', this.close(v, player)); this.shout(v, 'horn', sound); }
    for (const v of this.cars) {
      const [gap, who] = this.gap(v, bodies, player), want = v.stun > 0 ? 0 : gap < 1.4 ? 0 : Math.min(v.max * (v.turning ? .62 : 1), (gap - 1.2) * 1.5);
      v.stun -= dt; v.rage -= dt; v.hush -= dt; v.chat -= dt; v.t = (v.t || 0) + dt; v.ignore -= dt; v.honk -= dt; v.near -= dt; v.asideFor -= dt; v.passing -= dt;
      v.v += Math.max(-26 * dt, Math.min(6 * dt, want - v.v)); if (v.v < 0) v.v = 0;
      v.wait = v.v < .3 ? v.wait + dt : 0;
      // held counts the whole time spent standing, so cars queueing together cannot keep resetting each other.
      v.held = v.v < .3 ? (v.held || 0) + dt : 0; if (who === 'player' && v.held > 5 || who === 'parked' && v.held > .7) { v.passing = 3.8; v.wait = 0; if (v.held > 9) v.ignore = 3.8; }
      if (v.wait > 2.5 && who === 'traffic') { v.ignore = 2.5; v.wait = 0; }
      if (v.wait > (who === 'player' ? .6 : 1.6) && who && who !== 'traffic' && v.honk <= 0) { v.honk = 2.4 + this.rnd() * 2.2; if (Math.hypot(v.x - player.x, v.z - player.z) < 40) sound.traffic(v.kind === 'bus', this.close(v, player), v.honks > 0); if (who === 'cow') this.scare(v.x, v.z, 14); if (v.honks++ > 0 || this.rnd() < .7) this.shout(v, who === 'cow' ? 'cow' : player.phase != null && Math.hypot(v.x - player.x, v.z - player.z) < 9 ? 'walk' : 'block', sound); }
      if (v.v > 1.5) v.honks = 0;
      // Somebody stepped out in front.
      const sudden = gap < 9 && (v.gapWas ?? 99) - gap > 3; v.gapWas = gap;
      if (who === 'player' && v.v > 3 && (sudden || gap < 3.2) && v.hush <= 0) { sound.traffic(v.kind === 'bus', this.close(v, player), true); this.shout(v, 'brake', sound); v.honk = 3; }
      // Ordinary road noise: a toot in a queue, before a bend, or at somebody by the road.
      if (v.honk <= 0 && this.rnd() < dt * (who === 'traffic' && v.v < 1 ? .3 : v.turning ? .3 : .08) && this.close(v, player) > .12) { v.honk = 4; sound.traffic(v.kind === 'bus', this.close(v, player) * .6); if (who === 'traffic' && v.v < 1 && this.rnd() < .5) this.shout(v, 'traffic', sound); }
      v.aside += ((v.passing > 0 ? v.turning ? -2.8 : -3.6 : v.asideFor > 0 && !v.turning ? 1.5 : 0) - v.aside) * (1 - Math.exp(-2.6 * dt));
      v.s += v.v * dt; while (v.s >= v.path.len) { v.s -= v.path.len; this.next(v); }
      // An empty three-wheeler going past someone on foot asks for a hire.
      if (v.kind === 'tuk' && player.phase != null && this.hailed <= 0 && v.v > 2 && who !== 'player' && Math.hypot(v.x - player.x, v.z - player.z) < 11) { this.hailed = 16; sound.traffic(false, .5); this.shout(v, 'hail', sound); }
      this.place(v); const far = Math.hypot(v.x - player.x, v.z - player.z), show = far < (v.kind === 'tuk' ? 110 : 60); v.man.visible = show;
      if (show && (v.rage > 0 || v.shook || v.chat > 0)) { pose(v.man, v.sit, v.t); if (v.rage > 0) shake(v.man, v.t); else if (v.chat > 0) v.man.userData.torso.rotation.y = Math.atan2(Math.sin(Math.atan2(player.x - v.x, player.z - v.z) - v.mesh.rotation.y), Math.cos(Math.atan2(player.x - v.x, player.z - v.z) - v.mesh.rotation.y)) * .35; v.shook = v.rage > 0 || v.chat > 0; }
    }
    for (const c of this.cows) {
      c.away -= dt; c.scared -= dt; c.near -= dt;
      const tx = c.away > 0 ? c.sx : c.hx, tz = c.away > 0 ? c.sz : c.hz, dx = tx - c.x, dz = tz - c.z, d = Math.hypot(dx, dz);
      const near = Math.hypot(player.x - c.x, player.z - c.z); c.group.visible = near < 170; const nearTuk = Math.hypot(player.x - c.x, player.z - c.z) < 6;
      const going = d > .3 && !(c.away <= 0 && nearTuk) && !(c.hold > 0); c.hold -= dt; if (going) { const sp = c.scared > 0 ? 5 : .9; c.x += dx / d * Math.min(d, sp * dt); c.z += dz / d * Math.min(d, sp * dt); const a = Math.atan2(dx, dz); c.h += Math.atan2(Math.sin(a - c.h), Math.cos(a - c.h)) * Math.min(1, dt * 5); c.step = (c.step || 0) + dt * (c.scared > 0 ? 14 : 5); }
      c.b.pose = nearTuk ? 'stand' : 'graze'; if (near < 90) c.b.tick(Math.min(dt, .05), { speed: going ? c.scared > 0 ? 4 : .9 : 0, look: near < 6 ? Math.atan2(Math.sin(Math.atan2(player.x - c.x, player.z - c.z) - c.h), Math.cos(Math.atan2(player.x - c.x, player.z - c.z) - c.h)) : null });
      if (c.meet) { // being talked to: it turns round, head just beside the person
        const a = Math.atan2(player.x - c.x, player.z - c.z) + .34 - c.h, by = Math.atan2(Math.sin(a), Math.cos(a)); c.h += Math.sign(by) * Math.min(Math.abs(by), dt * 1.9); if (near < 90 && Math.abs(by) > .06) c.b.tick(dt * .4, { speed: .7, look: null }); c.meet = false; }
      c.group.position.set(c.x, 0, c.z); c.group.rotation.y = c.h;
    }
  }
  close(v, p) { return Math.max(0, 1 - Math.hypot(v.x - p.x, v.z - p.z) / 45); }
  shout(v, why, sound) { if (v.hush > 0) return; v.hush = 3.2; if (why === 'hail') v.chat = 2; else if (why !== 'horn') v.rage = 1.5; sound.shout?.(v, why); }
  // The nearest vehicle standing still beside someone on foot.
  stopped(p) { return this.cars.find(v => v.v < .8 && v.circles.some(k => Math.hypot(v.x + v.fx * k - p.x, v.z + v.fz * k - p.z) < v.r + 1.5)); }
  scare(x, z, range) { let n = 0; for (const c of this.cows) if (Math.hypot(c.x - x, c.z - z) < range) { c.away = 11; c.scared = 2.2; n++; } return n; }
  // The player's horn: cows trot off, and vehicles in front pull over.
  horn(player, range) {
    for (const v of this.cars) { const dx = v.x - player.x, dz = v.z - player.z, d = Math.hypot(dx, dz); if (d < range + 6 && dx * Math.sin(player.h) + dz * Math.cos(player.h) > 0) { v.asideFor = 2.4; if (d < range && this.rnd() < .5) this.answer = { v, wait: .5 + this.rnd() * .5 }; } }
    return this.scare(player.x, player.z, range);
  }
  // Circles close to a point, added to out.
  hulls(x, z, out) {
    for (const v of this.cars) if (Math.abs(v.x - x) < 7 && Math.abs(v.z - z) < 7) for (const k of v.circles) out.push({ x: v.x + v.fx * k, z: v.z + v.fz * k, r: v.r, vx: v.fx * v.v, vz: v.fz * v.v, owner: v });
    for (const c of this.cows) if (Math.abs(c.x - x) < 4 && Math.abs(c.z - z) < 4) out.push({ x: c.x, z: c.z, r: .7, vx: 0, vz: 0, owner: c });
    return out;
  }
  // Something just passed at speed with very little room to spare.
  nearMiss(player) {
    if (player.speed < 9) return false;
    for (const v of this.cars) {
      if (v.near > 0) continue;
      const rel = Math.hypot(player.vx - v.fx * v.v, player.vz - v.fz * v.v); if (rel < 9) continue;
      for (const k of v.circles) if (Math.hypot(v.x + v.fx * k - player.x, v.z + v.fz * k - player.z) < v.r + 1.75) { v.near = 4; return true; }
    }
    return false;
  }
}
