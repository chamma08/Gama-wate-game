// Somebody else at the wheel, on a way laid down beforehand: to be followed, chased or raced.
import { Vehicle } from './vehicles.js';
import { person, pose, seatedLook } from './models.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// A line along the left lane through road corners, rounded where it turns. Every step is about a metre and a half.
export function along(corners, { off = 2.4, round = 7, loop = false } = {}) {
  const P = []; const lane = corners.slice(1).map((b, i) => { const a = corners[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return { x: a[0] + dz * off, z: a[1] - dx * off, dx, dz, l }; });
  const cross = (p, q) => { const d = p.dx * q.dz - p.dz * q.dx; if (Math.abs(d) < 1e-6) return [q.x, q.z]; const t = ((q.x - p.x) * q.dz - (q.z - p.z) * q.dx) / d; return [p.x + p.dx * t, p.z + p.dz * t]; }, step = 1.5; let from = [lane[0].x, lane[0].z];
  const line = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / step)); for (let i = 0; i < n; i++) P.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
  lane.forEach((l, i) => { const next = lane[i + 1]; if (!next) { const e = [l.x + l.dx * l.l, l.z + l.dz * l.l]; line(from, e); P.push(e); return; } const c = cross(l, next); if (Math.abs(l.dx * next.dx + l.dz * next.dz) > .99) { line(from, c); from = c; return; } const a = [c[0] - l.dx * round, c[1] - l.dz * round], b = [c[0] + next.dx * round, c[1] + next.dz * round]; line(from, a); for (let k = 0; k < 8; k++) { const t = k / 8, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } from = b; });
  const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const length = S.at(-1), find = s => { let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = lo + hi >> 1; S[m] <= s ? lo = m : hi = m; } return lo; };
  const at = s => { s = loop ? (s % length + length) % length : clamp(s, 0, length); const i = Math.min(P.length - 2, find(s)), k = (s - S[i]) / (S[i + 1] - S[i] || 1), [a, b] = [P[i], P[i + 1]]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; };
  // How far along somebody is, looking only a little ahead of where they were.
  return { length, loop, at, near(x, z, was) { let best = was, n = 1e9; for (let d = -4; d < 40; d += 1) { const p = at(was + d), q = Math.hypot(p.x - x, p.z - z); if (q < n) { n = q; best = was + d; } } return n < 16 ? clamp(best, 0, length) : was; } };
}

const PLAIN = { engine: 2, tyres: 3, seats: 0, horn: 0 }, LOAD = { pull: 1, speed: 1 }, silent = { hit() {}, bump() {} };
export class Runner {
  constructor(scene, kind, look, face, path, top, world) { Object.assign(this, { path, top, world, s: 0, side: 0, go: false, done: false, slow: 0 }); this.v = new Vehicle(scene, kind, 0, 0, 0, ...look); this.v.npc = true; this.man = person({ ...seatedLook(face), fist: true, fine: false }); this.v.driver.add(this.man); pose(this.man, this.v.pose); this.at(0); }
  at(s) { this.s = s; const p = this.path.at(s); this.v.reset(p.x, p.z, p.h); }
  empty() { this.man.visible = false; }
  tick(dt, player) {
    const v = this.v; if (!dt) return; const left = this.path.loop ? 1e9 : this.path.length - this.s; if (left < 2) this.done = true;
    // Look ahead: further when fast. Slow down for the sharpest turn that is coming.
    this.s = this.path.loop ? this.follow() : this.path.near(v.x, v.z, this.s); const ahead = this.path.at(this.s + 3.2 + Math.abs(v.speed) * .42), s = Math.sin(ahead.h), c = Math.cos(ahead.h); let side = this.side; { const fx = Math.sin(v.h), fz = Math.cos(v.h), dx = player.x - v.x, dz = player.z - v.z, f = dx * fx + dz * fz, l = dx * fz - dz * fx; if (f > 0 && f < 13 && Math.abs(l) < 2.3) side += l > 0 ? -2.3 : 2.3; } this.now = (this.now ?? this.side) + clamp(side - (this.now ?? this.side), -dt * 2.4, dt * 2.4);
    const tx = ahead.x + c * this.now, tz = ahead.z - s * this.now, want = wrap(Math.atan2(tx - v.x, tz - v.z) - v.h); let limit = this.go ? this.top : 0; for (let d = 4; d < 34; d += 5) { const bend = Math.abs(wrap(this.path.at(this.s + d + 5).h - this.path.at(this.s + d).h)) / 5; if (bend > .02) limit = Math.min(limit, Math.sqrt((Math.min(9, 6.2 / bend) ** 1) * 6 + 2 * 7 * Math.max(0, d - 4))); } if (left < 26) limit = Math.min(limit, Math.sqrt(2 * 5 * Math.max(0, left - 1.4)));
    v.update(dt, { steer: clamp(-want * 2.4, -1, 1), throttle: clamp((limit - v.speed) * .7, -1, 1), x: 0, y: 0 }, LOAD, PLAIN, this.world, silent);
    // Caught on something: set it back on its way.
    this.slow = this.go && Math.abs(v.speed) < .8 && left > 6 ? this.slow + dt : 0; if (this.slow > 1.6) { this.slow = 0; const p = this.path.at(this.s + 3); v.reset(p.x, p.z, p.h); }
  }
  follow() { let best = this.s, n = 1e9; for (let d = -4; d < 30; d += 1) { const p = this.path.at(this.s + d), q = Math.hypot(p.x - this.v.x, p.z - this.v.z); if (q < n) { n = q; best = this.s + d; } } return n < 16 ? best : this.s; }
  gone() { this.v.group.removeFromParent(); }
}
