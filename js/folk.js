// People on the pavements: they walk somewhere, wait to cross, stop to chat, look about, and catch buses.
import { LINES, hasEdge } from './town.js';
import { STOPS } from './traffic.js';
import { LOTS } from './parking.js';
import { person, pose, settle } from './models.js';
import { shelter } from './sky.js';
import { SEASON } from './calendar.js';
import { random, pick } from './builder.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, WHITE = '#e9e6dc';
const MEN = [WHITE, '#a8432c', '#50669e', '#3d7a6d', '#6f8f63', '#c9c2ae', '#7b5a8a', '#2f6f8f', '#b98a3a', '#8f3a3a'], WOMEN = ['#a84a63', '#c79a2e', '#3d7a6d', '#7a4a9a', '#c2583a', '#2f7f86', '#8a2f4f', '#5d8a3a'], LEGS = ['#2b3542', '#3a302b', '#4a4438', '#23303f'], SARONG = ['#35617c', '#7a5a3a', '#5a2f3a', '#2f4a3a'];
function look(i, r) {
  const old = i % 7 === 4, hair = old ? '#9a958c' : '#151210', skin = Math.floor(r() * 3);
  if (i % 6 === 5) return { look: { skin, top: '#f1efe8', bottom: r() < .5 ? '#f1efe8' : '#2c4a86', hair, female: r() < .5, skirt: r() < .5 }, size: .8 + r() * .06 }; // on the way from school
  if (i % 2) { const c = pick(WOMEN, r), saree = r() < .6; return { look: { style: pick(['bun', 'bun', 'plait', 'loose', 'bob', 'pony'], r), glasses: r() < .12 ? 'clear' : undefined, skin, top: saree ? c : pick(WOMEN, r), bottom: saree ? c : pick(SARONG, r), sash: saree ? c : undefined, hair, skirt: true, female: true, prop: i % 9 === 1 ? 'aunty' : undefined }, size: .92 + r() * .06 }; }
  const wrapped = r() < .4 && i % 8 !== 2; /* nobody goes to the office in a sarong */ const more = { style: pick(['short', 'short', 'crop', 'curly', 'long', 'bald'], r), beard: r() < .3 ? pick(['stubble', 'full', 'goatee'], r) : undefined, glasses: r() < .15 ? 'clear' : undefined, stripe: r() < .2 ? '#efe9da' : undefined }; return { look: { ...more, skin, top: pick(MEN, r), bottom: pick(wrapped ? SARONG : LEGS, r), hair, skirt: wrapped, moustache: r() < .45, prop: i % 8 === 2 ? 'office' : undefined, cap: i % 9 === 6 ? '#2f4a6f' : undefined }, size: .97 + r() * .09 };
}

export class Folk {
  // world: { town, hulls }. The people live around the player: whoever is left far behind turns up again further on.
  constructor(scene, world, traffic, camera, count) {
    this.world = world; this.town = world.town; this.traffic = traffic; this.camera = camera; this.rnd = random(41); this.road = traffic.walkers = []; this.map(); this.busy = 0;
    this.list = Array.from({ length: count }, (_, i) => { const { look: l, size } = look(i, this.rnd); if (!l.stripe && l.top !== l.bottom && i % 6 !== 5 && l.prop !== 'office') l.print = [1, 2, 0, 1, 3][(i >> 1) % 5] || undefined; if (SEASON && i % 4 === 1) { l.santa = true; delete l.cap; } const p = person(l); p.scale.setScalar(size); p.visible = false; scene.add(p); return { p, x: 999, z: 999, vx: 0, vz: 0, h: 0, face: 0, off: this.rnd() * 40, hop: 0, phase: this.rnd() * 6, talk: 0, pace: .95 + this.rnd() * .5 * (size < .9 ? 1.2 : 1), lane: (this.rnd() - .5) * .7, state: 'away', t: 0, circles: [0], r: .3, rests: 6 + this.rnd() * 14, chatted: 0, speed: 0 }; });
    for (const i of [3, 8]) if (this.list[i + 1]) this.list[i + 1].with = this.list[i]; // two pairs walk together
    this.first = true;
  }
  // ---- where people walk: round every block on the pavement, over the crossings, and along the country roads
  map() {
    const N = this.nodes = [], E = this.edges = [], id = new Map(), node = (x, z) => { const k = `${x.toFixed(1)},${z.toFixed(1)}`; if (!id.has(k)) { id.set(k, N.length); N.push({ x, z, to: [] }); } return id.get(k); }, mid = i => -88 + 44 * i, C = 16.15;
    const free = (x, z) => { const n = this.town.near(x, z); return !n.boxes.some(b => x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35) && !n.posts.some(p => p.r > .4 && hyp(p.x - x, p.z - z) < p.r + .1); };
    const clear = pts => pts.every((p, i) => { if (!i) return free(...p); const q = pts[i - 1], d = hyp(p[0] - q[0], p[1] - q[1]); for (let k = 0; k <= d; k += .5) if (!free(q[0] + (p[0] - q[0]) * k / d, q[1] + (p[1] - q[1]) * k / d)) return false; return true; });
    const link = (x0, z0, x1, z1) => { // walk behind parked vehicles, not through them
      const pts = [[x0, z0]]; if (z0 === z1) for (const l of LOTS.filter(l => l.x0 < Math.max(x0, x1) && l.x1 > Math.min(x0, x1) && z0 > l.z0 - .3 && z0 < l.z1 + .3).sort((a, b) => (a.x - b.x) * Math.sign(x1 - x0))) { const s = Math.sign(x1 - x0), back = Math.abs(z0 - l.z0) < Math.abs(z0 - l.z1) || l.turn > 0 ? l.z0 - .65 : l.z1 + .65, a = s > 0 ? l.x0 : l.x1, b = s > 0 ? l.x1 : l.x0; pts.push([a - s * 1.4, z0], [a - s * .7, back], [b + s * .7, back], [b + s * 1.4, z0]); }
      pts.push([x1, z1]); if (!clear(pts)) return false; const a = node(x0, z0), b = node(x1, z1), e = { a, b, pts }; E.push(e); N[a].to.push(e); N[b].to.push(e); return true;
    };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
      const x = mid(i), z = mid(j); for (const s of [-1, 1]) { link(x - C, z + s * C, x + C, z + s * C); if (hasEdge(s < 0 ? i : i + 1, j, s < 0 ? i : i + 1, j + 1)) link(x + s * C, z - C, x + s * C, z + C); if (i < 4) link(x + C, z + s * C, x + 44 - C, z + s * C); if (j < 4) link(x + s * C, z + C, x + s * C, z + 44 - C); }
    }
    for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const x = s * (117 + k * 22); link(x, -22 + 5.6 * s, x + s * 22, -22 + 5.6 * s); if (s > 0) link(x, 104.3, x + 22, 104.3); else { link(x, 27.6, x - 22, 27.6); link(x, -71.6, x - 22, -71.6); } }
    for (let x = -100; x < 100; x += 20) link(x, 122.2, x + 20, 122.2); for (const x of [-60, 0, 20, 40, 60, 80]) link(x, 122.2, x, 104.15); // the beach
    this.ends = E.filter(e => hyp(N[e.a].x - N[e.b].x, N[e.a].z - N[e.b].z) > 6);
  }
  // A place on some path at a distance from the player and out of sight.
  spawn(c, b) {
    const cam = this.camera, dir = this.dir ??= cam.position.clone(); cam.getWorldDirection(dir); for (let n = 0; n < 30; n++) {
      const e = pick(this.ends, this.rnd), k = 1 + Math.floor(this.rnd() * (e.pts.length - 1)), u = this.rnd(), x = e.pts[k - 1][0] + (e.pts[k][0] - e.pts[k - 1][0]) * u, z = e.pts[k - 1][1] + (e.pts[k][1] - e.pts[k - 1][1]) * u, d = hyp(x - b.x, z - b.z);
      if (d > 84 || d < (this.first ? 9 : 26) || this.town.surface(x, z) === 0 || this.keep && hyp(x - this.keep.x, z - this.keep.z) < this.keep.r + 2) continue; if (!this.first && d < 66) { const dx = x - cam.position.x, dz = z - cam.position.z; if ((dx * dir.x + dz * dir.z) / (hyp(dx, dz) * hyp(dir.x, dir.z) || 1) > .45) continue; }
      if (this.list.some(o => o !== c && hyp(o.x - x, o.z - z) < 2)) continue; const on = this.rnd() < .5; Object.assign(c, { x, z, e, k: on ? k : k - 1, step: on ? 1 : -1, state: 'walk', t: 0, stuck: 0, y: null }); c.h = c.face = Math.atan2(e.pts[c.k][0] - x, e.pts[c.k][1] - z); return true;
    }
    return false;
  }
  // The next piece of the way: mostly onwards, now and then round the corner, never straight back unless there is no other way.
  onward(c) {
    const n = c.step > 0 ? c.e.b : c.e.a, N = this.nodes[n], ways = N.to.filter(e => e !== c.e), e = ways.length ? pick(ways, this.rnd) : c.e; c.step = e.a === n && !(e === c.e && c.step < 0) ? 1 : -1; if (e === c.e) c.step = e.a === n ? 1 : -1; c.e = e; c.k = c.step > 0 ? 1 : e.pts.length - 2;
  }
  update(dt, t, body, { fast = false, say = null, night = 0, keep = null, wet = 0 } = {}) {
    const { town, traffic } = this, L = this.list; this.keep = keep; this.wet = wet; this.road.length = 0; const few = this.few = night > .6 ? Math.ceil(L.length * .55) : L.length;
    // A bus standing at its stop: whoever waits there gets on, and somebody else gets off.
    for (const v of traffic.cars) if (v.kind === 'bus') { if (v.cabin || this.reach && hyp(v.x - body.x, v.z - body.z) < this.reach) continue; /* bus.js looks after the near ones */ if (v.dwell > 0 && !v.calling) { v.calling = true; const side = { x: v.x + v.fz * 1.7 + v.fx * -3.3, z: v.z - v.fx * 1.7 + v.fz * -3.3 }; let n = 0; for (const c of L) if (c.state === 'wait' && hyp(c.x - v.x, c.z - v.z) < 9 && n++ < 3) { c.state = 'board'; c.bus = v; } const out = L.find((c, i) => i < few && c.state === 'away' && !c.with); if (out && hyp(v.x - body.x, v.z - body.z) < 80) { const e = this.ends.reduce((a, e) => { const d = Math.min(...e.pts.map((p, i) => i ? this.off(p, e.pts[i - 1], side) : 99)); return !a || d < a.d ? { e, d } : a; }, null).e; Object.assign(out, { x: side.x, z: side.z, e, k: 1, step: 1, state: 'walk', t: 0, stuck: 0, y: null, h: v.h, face: v.h }); } } else if (!(v.dwell > 0)) v.calling = false; }
    L.forEach((c, i) => {
      const dx = c.x - body.x, dz = c.z - body.z, d = hyp(dx, dz); c.talk -= dt; c.t += dt;
      if (c.state === 'act') { c.p.visible = true; return; } // street.js moves this one now
      if (c.state === 'away' || d > 95 || i >= few && d > 60) { c.p.visible = false; c.state = 'away'; c.x = c.z = 999; if (c.pal) { c.pal.pal = null; c.pal.state = 'walk'; c.pal = null; } if (i >= few || c.with) { if (c.with && c.with.state === 'walk' && i < few) { const w = c.with; Object.assign(c, { x: w.x + Math.cos(w.h) * .8, z: w.z - Math.sin(w.h) * .8, state: 'with', h: w.h, face: w.h, y: null }); } return; } if (c.gone > t) return; if (this.rnd() < .5 || this.first) { const s = i % 5 === 2 && STOPS.filter(s => { const D = hyp(s.x - body.x, s.z - body.z); return D < 84 && D > (this.first ? 6 : 50); })[0]; if (s) { const w = L.filter(o => o.state === 'wait').length; Object.assign(c, { x: s.x + s.dx * (w * .9 - 1.4), z: s.z + s.dz * (w * .9 - 1.4), h: s.h, face: s.h, state: 'wait', spot: null, t: 0, y: null, e: null }); } else if (!this.spawn(c, body)) return; } else return; }
      c.p.visible = true; let vx = 0, vz = 0, want = c.face, kind = 'idle', twist = 0; const near = d < 45, held = c.says > t - 1 || c.said > t + 3 && !fast, calm = c.hop <= 0;
      if (d > 5) c.beside = 0; if (fast && d < 14) this.danger(c, body, dx, dz, d, t, say);
      if (c.hop > 0) { vx = c.dodge.x * c.dodge.v; vz = c.dodge.z * c.dodge.v; want = Math.atan2(-dx, -dz); }
      else if (c.wary > t) { want = Math.atan2(-dx, -dz); if (c.pal) this.partOf(c); }
      else if (held) { want = Math.atan2(-dx, -dz); if (c.pal) this.partOf(c); }
      else if (c.talk > 0) want = Math.atan2(-dx, -dz);
      else if (d < 2.1 && body.speed < 1.2 && c.state !== 'board' && !c.crossing && (c.beside = (c.beside || 0) + dt) < 6) { // a look at whoever stands there, but not all day and never on the road
        want = Math.atan2(-dx, -dz); }
      else if (c.state === 'walk') { const g = this.walk(c, dt, t, L); vx = g[0]; vz = g[1]; if (!c.crossing && this.rnd() < dt * .3) this.queue(c); if (g[2]) { want = g[2]; twist = g[3]; } }
      else if (c.state === 'with') { // beside a friend
        const w = c.with, X = w.x + Math.cos(w.h) * .78, Z = w.z - Math.sin(w.h) * .78, D = hyp(X - c.x, Z - c.z); if (w.state === 'away') { c.state = 'away'; return; } if (D > .25) { const sp = Math.min(2.6, D * 2.2); vx = (X - c.x) / D * sp; vz = (Z - c.z) / D * sp; } else { vx = w.vx; vz = w.vz; } if (w.speed < .2) want = Math.atan2(w.x - c.x, w.z - c.z); if (Math.sin(t * .4 + c.off) > .2 && w.speed < .2) kind = 'talk'; }
      else if (c.state === 'chat') { const o = c.pal; if (!o || c.t > c.until) { this.partOf(c); } else { want = Math.atan2(o.x - c.x, o.z - c.z); const D = hyp(o.x - c.x, o.z - c.z); if (D > 1.25 || D < .85) { const s = clamp((D - 1.05) * 1.6, -.7, .7); vx = (o.x - c.x) / (D || 1) * s; vz = (o.z - c.z) / (D || 1) * s; } if ((Math.floor((t + c.pair) / 2.9) % 2 === 0) === c.lead) kind = 'talk'; } }
      else if (c.state === 'rest') { want = c.gaze; twist = Math.sin(c.t * .9 + c.off) * .4; if (c.t > c.until) { c.state = 'walk'; c.t = 0; c.rests = 12 + this.rnd() * 26; } }
      else if (c.state === 'wait') { if (c.spot) { const s = c.spot, X = s.x - c.x, Z = s.z - c.z, D = hyp(X, Z); if (D > .12) { const sp = Math.min(1.25, D * 2.5); vx = X / D * sp; vz = Z / D * sp; } else want = s.h; } twist = Math.sin(c.t * .33 + c.off) > .3 ? -.55 : 0; if (d > 95) c.state = 'away'; }
      else if (c.state === 'board') { const v = c.bus, X = v.x + v.fz * 1.5 + v.fx * 1.53, Z = v.z - v.fx * 1.5 + v.fz * 1.53, D = hyp(X - c.x, Z - c.z); if (!(v.dwell > 0)) c.state = 'wait'; else { v.dwell = Math.max(v.dwell, .9); vx = (X - c.x) / D * 1.9; vz = (Z - c.z) / D * 1.9; if (D < .5) { c.state = 'away'; c.p.visible = false; return; } } }
      // Step round whoever stands in the way, and off walls and vehicles.
      if ((vx || vz) && calm) for (const o of L) if (o !== c && o !== c.with && o.with !== c && o !== c.pal && o.state !== 'away') { const X = o.x - c.x, Z = o.z - c.z, D = hyp(X, Z); if (D < 1.3 && D > .01 && X * vx + Z * vz > 0) { const s = 1.3 - D, l = hyp(vx, vz); vx += -vz / l * s * 1.1; vz += vx / l * s * 1.1; } }
      if ((vx || vz) && calm && d < 1.3 && d > .01 && body.phase != null && dx * vx + dz * vz < 0) { const s = 1.3 - d, l = hyp(vx, vz), q = -dx * vz + dz * vx > 0 ? 1 : -1; vx += -vz / l * s * 1.6 * q; vz += vx / l * s * 1.6 * q; }
      const k = 1 - Math.exp(-(c.hop > 0 ? 13 : 6) * dt); c.vx += (vx - c.vx) * k; c.vz += (vz - c.vz) * k; if (hyp(c.vx, c.vz) > .04) { c.x += c.vx * dt; c.z += c.vz * dt; if (d < 60 && c.state !== 'board') this.push(c, dt); }
      if (keep && hyp(c.x - keep.x, c.z - keep.z) < keep.r) { c.state = 'away'; c.x = c.z = 999; c.p.visible = false; return; }
      const v = c.speed = hyp(c.vx, c.vz), floor = town.height(c.x, c.z); c.y = c.y == null ? floor : c.y + (floor - c.y) * Math.min(1, dt * 12); c.hop = Math.max(0, c.hop - dt); if (floor < .1 && c.state !== 'wait' && town.surface(c.x, c.z) === 0) this.road.push(c);
      if (v > .22 && c.hop <= 0 && !(c.wary > t)) want = Math.atan2(c.vx, c.vz); const by = wrap(want - c.face); c.face += clamp(by * Math.min(1, dt * (c.hop > 0 ? 9 : 6)), c.hop > 0 ? -7 * dt : -3.4 * dt, c.hop > 0 ? 7 * dt : 3.4 * dt); c.h = c.face; c.p.position.set(c.x, c.y, c.z); c.p.rotation.y = c.face; c.phase += v * 3.35 / c.p.scale.x * dt;
      if (say && !fast && d < 4.2 && !(c.met > t) && !(this.greeted > t) && c.state !== 'chat') { c.met = t + 60; this.greeted = t + 7; c.talk = 2.2; say(c, 'greet'); }
      if (!near && !(Math.floor(t * 30 + c.off) % 2) && this.skip !== false && d > 60) return;
      if (fast && c.hop <= 0 && d < 7 && !(c.wary > t)) { const a = wrap(Math.atan2(-dx, -dz) - c.face); if (Math.abs(a) < 2) twist = clamp(a, -.7, .7); } // a look at whoever comes running
      const mode = v > .22 ? 'walk' : c.says > t ? 'talk' : c.talk > 0 ? 'wave' : kind; mode === 'walk' ? pose(c.p, 'walk', c.phase, clamp((v - 1.5) / 3, -.25, 1)) : pose(c.p, mode, t + c.off); if (twist) c.p.userData.torso.rotation.y += twist; else if (mode === 'walk') c.p.userData.torso.rotation.y += Math.sin(t * .3 + c.off * 3) * .09;
      c.fright = Math.max(0, (c.fright ?? 0) - dt * (c.hop > 0 ? 0 : 1.5)); if (c.fright > 0) this.flinch(c.p, Math.min(1, c.fright), c.dodge.side);
      if (near) { if (c.hop > 0) { c.kind = 'dodge'; c.mix = .35; } else if (mode !== c.kind) { c.kind = mode; c.mix = 0; } c.mix = Math.min(1, (c.mix ?? 1) + dt * 2.6); settle(c.p, c.mix < 1 || twist ? 1 - Math.exp(-(6 + 16 * c.mix) * dt) : 1); }
      shelter(c.p, wet > .2 + (i * 7 % 10) * .02 && i % 6 !== 4 && c.hop <= 0 && c.state !== 'board', i);
    });
    this.first = false;
  }
  // Somebody who walks past a stop waits there for the bus, now and then: at most three, one beside the other.
  queue(c) {
    if (c.with || c.pal || this.list.some(o => o.with === c)) return; const s = STOPS.find(s => hyp(s.x - c.x, s.z - c.z) < 6); if (!s) return; const at = k => ({ x: s.x + s.dx * (k * .9 - 1.4), z: s.z + s.dz * (k * .9 - 1.4), h: s.h }), W = this.list.filter(o => o.state === 'wait' && hyp(o.x - s.x, o.z - s.z) < 8);
    for (let k = 0; k < 3; k++) { const p = at(k); if (W.length < 3 && !W.some(o => hyp((o.spot ?? o).x - p.x, (o.spot ?? o).z - p.z) < .6)) { c.state = 'wait'; c.spot = p; c.t = 0; return; } }
  }
  // Somebody who got off a bus becomes one of the people of the street, with the same body and clothes. False when everybody is out already.
  adopt(p, X, Z, h) {
    const c = this.list.find((c, i) => c.state === 'away' && !c.with && !this.list.some(o => o.with === c) && i < this.few); if (!c) return false; const old = c.p, off = (x, z, e) => Math.min(...e.pts.map((p, i) => i ? this.off(p, e.pts[i - 1], { x, z }) : 99));
    let e = null, d = 1e9; for (const q of this.ends) { const D = off(X, Z, q); if (D < d) { d = D; e = q; } } let k = 1, m = 1e9; for (let i = 1; i < e.pts.length; i++) { const D = this.off(e.pts[i], e.pts[i - 1], { x: X, z: Z }); if (D < m) { m = D; k = i; } } const a = e.pts[k - 1], b = e.pts[k], on = (b[0] - a[0]) * Math.sin(h) + (b[1] - a[1]) * Math.cos(h) >= 0;
    old.removeFromParent(); old.traverse(o => o.skeleton?.dispose()); c.p = p; Object.assign(c, { x: X, z: Z, e, k: on ? k : k - 1, step: on ? 1 : -1, state: 'walk', spot: null, gone: 0, t: 0, stuck: 0, y: null, h, face: h, vx: Math.sin(h) * 1.2, vz: Math.cos(h) * 1.2 }); return true;
  }
  // Somebody comes running, or a vehicle comes close: is this person in the way, and which way is out of it?
  danger(c, body, dx, dz, d, t, say) {
    if (c.hop > 0 || c.state === 'board') return; const sp = hyp(body.vx, body.vz) || .01, fx = body.vx / sp, fz = body.vz / sp, foot = body.phase != null, ends = body.circles ?? [0], tip = foot ? 0 : Math.max(...ends) + body.r, r = body.r ?? .34, f = dx * fx + dz * fz - tip, l = dx * fz - dz * fx, back = foot ? 0 : -tip * 2;
    const wide = foot ? .85 : r + .8, far = foot ? 1.0 + sp * .3 : 1.4 + sp * .62; if (f > far || f < back || Math.abs(l) > wide) return;
    // Some freeze for a moment when a vehicle comes at speed. Children never do.
    if (c.frozen > t) return; if (!foot && sp > 8 && c.p.scale.x > .9 && !(c.froze > t)) { c.froze = t + 5; if (this.rnd() < .5) { c.frozen = t + .3 + this.rnd() * .5; c.wary = c.frozen + .8; c.fright = .8; c.dodge = { x: 0, z: 0, v: 0, side: 1 }; if (c.pal) this.partOf(c); return; } }
    const s = Math.abs(l) > .05 ? Math.sign(l) : c.off > 20 ? 1 : -1, gap = wide + (foot ? .15 : .5) - Math.abs(l), v = foot ? 1.9 : 3.3, close = foot ? f < .75 && Math.abs(l) < .45 : f < sp * .4;
    c.dodge = { x: fz * s - fx * (foot ? 0 : -.12), z: -fx * s - fz * (foot ? 0 : -.12), v, side: s }; c.hop = Math.max(.28, Math.min(.75, gap / v + .12)); c.fright = foot ? close ? .75 : .4 : 1; c.wary = t + c.hop + (foot ? close ? 1.1 : .35 : 1.5); if (c.pal) this.partOf(c);
    if (say && !(c.said > t) && (!foot || close && this.rnd() < .6)) { c.said = t + 6; say(c, 'jump'); }
  }
  // Shoulders back and the hands up in front, as when something comes at you.
  flinch(p, k, side) { const { arms, torso, hips } = p.userData, m = (o, x, z) => { o.rotation.x += (x - o.rotation.x) * k; o.rotation.z += (z - o.rotation.z) * k; }; torso.rotation.x -= .17 * k; hips.rotation.x -= .05 * k; torso.rotation.z += side * .06 * k; for (const i of [0, 1]) { const q = i ? 1 : -1, w = q === side ? 1 : .7; m(arms[i].a, -.75 * w, q * .3); m(arms[i].k, -1.55 * w, 0); } }
  off(p, q, o) { const x = p[0] - q[0], z = p[1] - q[1], l = x * x + z * z || 1, k = clamp(((o.x - q[0]) * x + (o.z - q[1]) * z) / l, 0, 1); return hyp(q[0] + x * k - o.x, q[1] + z * k - o.z); }
  // One step along the way. Returns the speed wanted, and where to look when standing at the kerb.
  walk(c, dt, t, L) {
    const P = c.e.pts, p = P[c.k], q = P[c.k - c.step] ?? p, sx = p[0] - q[0], sz = p[1] - q[1], sl = hyp(sx, sz) || 1, X = p[0] + sz / sl * c.lane, Z = p[1] - sx / sl * c.lane, dx = X - c.x, dz = Z - c.z, d = hyp(dx, dz) || 1, { town, traffic } = this;
    if (d < .55) { c.k += c.step; if (c.k < 0 || c.k >= P.length) this.onward(c); return [c.vx, c.vz]; }
    // At the kerb: look both ways, and cross when there is time.
    const fx = dx / d, fz = dz / d, here = town.surface(c.x, c.z), ahead = town.surface(c.x + fx * .9, c.z + fz * .9); if (ahead === 0 && here !== 0 && !c.crossing) { c.kerb = (c.kerb || 0) + dt; c.look_ = Math.sin(c.kerb * 2.6) * .75; if (c.kerb > .7 && this.traffic.clearFor(c.x + fx * 4.5, c.z + fz * 4.5, 5.2, this.world.player?.())) { c.crossing = true; c.kerb = 0; } else return [0, 0, Math.atan2(fx, fz) || .001, c.look_]; }
    if (here === 0) c.crossing = true; else if (ahead !== 0) c.crossing = false;
    // Stopping for a moment, or to talk to somebody who comes the other way.
    if (here !== 0 && ahead !== 0) {
      if (c.t > c.rests) { c.state = 'rest'; c.t = 0; c.until = 2.5 + this.rnd() * 5; c.gaze = Math.atan2(fx, fz) + (this.rnd() < .5 ? 1 : -1) * (1.2 + this.rnd() * .6); return [0, 0]; }
      if (t > c.chatted) for (const o of L) if (o !== c && o.state === 'walk' && !o.crossing && t > o.chatted && !L.some(k => k.with === o || k.with === c) && hyp(o.x - c.x, o.z - c.z) < 2.2 && c.vx * o.vx + c.vz * o.vz < 0) { c.chatted = o.chatted = t + 45; if (this.rnd() < .6) { const until = 8 + this.rnd() * 10; Object.assign(c, { state: 'chat', pal: o, t: 0, until, lead: true, pair: c.off }); Object.assign(o, { state: 'chat', pal: c, t: 0, until: until + .4, lead: false, pair: c.off }); return [0, 0]; } } }
    if (c.speed < .15) { c.stuck = (c.stuck || 0) + dt; if (c.stuck > 2.5) { c.stuck = 0; c.step *= -1; c.k += c.step; c.k = clamp(c.k, 0, P.length - 1); } } else c.stuck = 0;
    const sp = c.pace * (here === 0 ? 1.35 : 1) * (this.wet > .35 && !c.p.userData.brolly?.visible && !L.some(o => o.with === c) ? 2.1 : 1); return [fx * sp, fz * sp];
  }
  partOf(c) { const o = c.pal; c.pal = null; if (c.state === 'chat') { c.state = 'walk'; c.t = 0; } if (o) { o.pal = null; if (o.state === 'chat') { o.state = 'walk'; o.t = 0; } } }
  push(c) {
    const { town } = this, n = town.near(c.x, c.z), out = (nx, nz, d) => { c.x += nx * d; c.z += nz * d; const into = c.vx * nx + c.vz * nz; if (into < 0) { c.x += -nz * d * .7 * (c.off > 20 ? 1 : -1); c.z += nx * d * .7 * (c.off > 20 ? 1 : -1); } };
    for (const b of n.boxes) { if (c.x < b.x0 - .3 || c.x > b.x1 + .3 || c.z < b.z0 - .3 || c.z > b.z1 + .3) continue; const g = [[c.x - b.x0, -1, 0], [b.x1 - c.x, 1, 0], [c.z - b.z0, 0, -1], [b.z1 - c.z, 0, 1]].sort((a, k) => a[0] - k[0])[0]; out(g[1], g[2], g[0] + .3); }
    for (const p of n.posts) { const x = c.x - p.x, z = c.z - p.z, d = hyp(x, z), m = p.r + .25; if (d < m && d > .001) out(x / d, z / d, m - d); }
    for (const k of this.world.hulls(c.x, c.z, c)) { const x = c.x - k.x, z = c.z - k.z, d = hyp(x, z), m = k.r + .28; if (d < m && d > .001) out(x / d, z / d, m - d); }
  }
  // Back to walking after something happened: on the nearest path.
  rejoin(c) { const e = this.ends.reduce((a, e) => { const d = Math.min(...e.pts.map((p, i) => i ? this.off(p, e.pts[i - 1], c) : 99)); return !a || d < a.d ? { e, d } : a; }, null).e; Object.assign(c, { e, k: 1, step: 1, state: 'walk', t: 0, stuck: 0, hop: 0, wary: 0, talk: 0, frozen: 0, chatted: 0, mix: 0 }); }
  // Everybody near a place goes elsewhere, for a scene.
  clear(x, z, r) { for (const c of this.list) if (c.state !== 'act' && hyp(c.x - x, c.z - z) < r) { if (c.pal) this.partOf(c); c.state = 'away'; c.x = c.z = 999; c.p.visible = false; } }
}
