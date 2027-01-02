// Buses, cars and tuk-tuks that keep left and follow the road grid, plus wandering cows.
import * as THREE from 'three';
import { LINES, hasEdge } from './town.js';
import { Beast } from './animals.js';
import { bus, car, van, lorry, motorbike, tuk, driven, person, seatedLook, driverLook, riders, pose, shake } from './models.js';
import { random, pick, shared, gloss } from './builder.js';
import { eye, show } from './lod.js';
import { BUS } from './machines.js';
import { conductor, hang, HANG } from './crew.js';

// cruise and turn: speeds in m/s. acc and brake: how hard it pulls away and slows down in ordinary driving.
const KINDS = {
  bus: { cruise: 8.4, turn: 2.9, acc: 1.35, brake: 2.2, half: 4.1, r: 1.3, circles: [-2.8, 0, 2.8], sway: .075, dive: .0065 },
  car: { cruise: 9.8, turn: 3.9, acc: 2.4, brake: 2.9, half: 1.9, r: .95, circles: [-.95, .95], sway: .085, dive: .011 },
  tuk: { cruise: 8.2, turn: 3.7, acc: 2.0, brake: 2.8, half: 1.35, r: .8, circles: [-.6, .6], sway: .12, dive: .013 },
  van: { cruise: 9.2, turn: 3.6, acc: 2.0, brake: 2.7, half: 2.25, r: 1, circles: [-1.2, 0, 1.2], sway: .1, dive: .011 },
  lorry: { cruise: 7.6, turn: 3, acc: 1.3, brake: 2.2, half: 2.8, r: 1.15, circles: [-1.8, 0, 1.8], sway: .09, dive: .008 },
  bike: { cruise: 10.4, turn: 4.3, acc: 3, brake: 3.4, half: 1.05, r: .5, circles: [-.4, .4], sway: -.62, dive: .012 },
};
const FLEET = [
  ['bus', () => bus('#a3241c', '#e2ab22')], ['bus', () => bus('#e9e7e1', '#7a2bc4', 0)], ['bus', () => bus('#dfe6e8', '#12407a', 2)],
  ...[['#dcd9cf', 'hatch'], ['#3c5880', 'saloon'], ['#8c9296', 'saloon'], ['#a3241c', 'hatch']].map(c => ['car', () => car(...c), c]), ['van', () => van('#e8e6df', 'school'), ['#e8e6df', 'school']], ['lorry', () => lorry('#d9822b', 0, 0), ['#d9822b', 0, 0]],
  ...['#7a1d1d', '#1c1c1f', '#1f4f9e'].map(c => ['bike', () => motorbike(c), [c]]),
  ...['#20613f', '#b3221b', '#22528a', '#1c1c1f', '#d9a61e', '#20613f'].map(c => ['tuk', () => tuk(c), [c]]),
];

// Where buses pick people up: the piece of road they drive along, and how far down it.
// The last word is the place beside it.
export const HALTS = [[[1, 2], [2, 2], 16, 'park'], [[3, 3], [2, 3], 16, 'bus'], [[3, 3], [3, 2], 15, 'bus'], [[2, 5], [3, 5], 7, 'hotel'], [[3, 4], [4, 4], 7, 'wedding'], [[2, 1], [1, 1], 16, 'temple'], [[4, 1], [5, 1], 15.5, 'hospital'], [[3, 2], [4, 2], 15.5, 'school'], [[0, 5], [1, 5], 15.5, 'fish'], [[2, 0], [3, 0], 15.5, 'station'], [[0, 1], [1, 1], 15.5, 'temple']];
// Where the timekeeper of the bus stand is spoken to.
export const STAND = { x: -8.4, z: 6.7 };
export const haltOf = key => HALTS.findIndex(h => nameOf(h[0], h[1]) === key);
const nameOf = (a, b) => `${a}>${b}`;
function lane(a, b) {
  const A = [LINES[a[0]], LINES[a[1]]], B = [LINES[b[0]], LINES[b[1]]], len = Math.hypot(B[0] - A[0], B[1] - A[1]), dx = (B[0] - A[0]) / len, dz = (B[1] - A[1]) / len;
  const at = d => [A[0] + dx * d + dz * 2.5, A[1] + dz * d - dx * 2.5];
  return { key: nameOf(a, b), dx, dz, from: at(6.5), to: at(len - 6.5), end: B, halt: HALTS.find(h => nameOf(h[0], h[1]) === nameOf(a, b))?.[2] };
}
// Stops for the people who wait there: the place on the pavement, and the way the road runs.
export const STOPS = HALTS.map(([a, b, d]) => { const l = lane(a, b); return { x: l.from[0] + l.dx * d + l.dz * 3.5, z: l.from[1] + l.dz * d - l.dx * 3.5, h: Math.atan2(-l.dz, l.dx), dx: l.dx, dz: l.dz, key: l.key, place: HALTS.find(h => h[0] === a && h[1] === b)[3], bay: [l.from[0] + l.dx * d + l.dz * 1.05, l.from[1] + l.dz * d - l.dx * 1.05, Math.atan2(l.dx, l.dz)] }; });
// A bend with its length measured, so speed along it stays even.
const PARTS = 12;
function curve(p, c, q) {
  const steps = [0]; let x = p[0], z = p[1]; for (let i = 1; i <= PARTS; i++) { const t = i / PARTS, u = 1 - t, X = u * u * p[0] + 2 * u * t * c[0] + t * t * q[0], Z = u * u * p[1] + 2 * u * t * c[1] + t * t * q[1]; steps.push(steps[i - 1] + Math.hypot(X - x, Z - z)); x = X; z = Z; }
  return { p, c, q, steps, len: steps[PARTS] };
}
const along = l => curve(l.from, [(l.from[0] + l.to[0]) / 2, (l.from[1] + l.to[1]) / 2], l.to), at_ = { x: 0, z: 0, fx: 0, fz: 1 };
// The point a distance along a path, moved sideways to the left by aside.
function point(path, s, aside = 0, out = at_) {
  const { p, c, q, steps, len } = path; let i = 1; while (i < PARTS && steps[i] < s) i++; const t = Math.max(0, Math.min(1.4, (i - 1 + (s - steps[i - 1]) / (steps[i] - steps[i - 1] || 1)) / PARTS)), u = 1 - t, dx = u * (c[0] - p[0]) + t * (q[0] - c[0]), dz = u * (c[1] - p[1]) + t * (q[1] - c[1]), d = Math.hypot(dx, dz) || 1;
  out.fx = dx / d; out.fz = dz / d; const over = Math.max(0, s - len), k = over ? 1 : Math.min(1, t), v = 1 - k; out.x = v * v * p[0] + 2 * v * k * c[0] + k * k * q[0] + out.fx * over + out.fz * aside; out.z = v * v * p[1] + 2 * v * k * c[1] + k * k * q[1] + out.fz * over - out.fx * aside; return out;
}
const ends = [{}, {}];
function clash(a, b) { if (a.p[0] === b.p[0] && a.p[1] === b.p[1]) return false; for (let i = 0; i <= 8; i++) { const A = point(a, a.len * i / 8, 0, ends[0]); for (let j = 0; j <= 8; j++) { const B = point(b, b.len * j / 8, 0, ends[1]); if ((A.x - B.x) ** 2 + (A.z - B.z) ** 2 < 7) return true; } } return false; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Traffic {
  constructor(scene) {
    this.scene = scene; this.rnd = random(5);
    this.cars = FLEET.map(([kind, make, paint_], i) => {
      const mesh = new THREE.Group(), body = driven(make()), { driver, seat, pose: sit, wheels, box, lamps } = body.userData, man = person({ ...seatedLook(driverLook(i)), fist: true, helmet: kind === 'bike' ? ['#e8e6df', '#1c1c1f', '#b3221b'][i % 3] : null }); man.position.copy(driver); pose(man, sit); body.add(man); mesh.add(body); scene.add(mesh);
      const taken = kind === 'bus' ? BUS.seats.map((_, k) => k).filter(k => (k * 7 + i * 5) % 13 < 5) : [], back = kind === 'bus' ? taken.map(k => BUS.seats[k]) : kind === 'tuk' ? [[[.25, .77, -.72], [-.27, .77, -.72]], [], [[0, .77, -.72]], [[.26, .77, -.72]], [], [[-.26, .77, -.72], [.26, .77, -.72]]][i % 6] : kind === 'van' ? [[.4, .74, .72], [-.45, .74, -.55], [.2, .74, -.5], [.5, .74, -1.45], [-.2, .74, -1.4]] : i % 2 ? [[seat.x, seat.y, seat.z]] : [];
      let crowd = null; if (back.length) body.add(crowd = riders(back, i + 3, kind)); let mate = null; if (kind === 'bus') { mate = conductor(i); hang(mate, i * 3); mate.position.set(HANG.x, HANG.y, HANG.z); mate.rotation.y = HANG.h; body.add(mate); } const zs = wheels.map(w => w.z), front = Math.max(...zs), rear = Math.min(...zs); return { kind, paint: paint_, look: driverLook(i), mate, taken, crowd, ...KINDS[kind], mesh, body, man, sit, wheels, box, lamps, front, base: front - rear, spin: 0, high: false, id: i };
    });
    // All wheels of one size are drawn together, each turning at the speed of its own vehicle.
    { const sizes = new Map(); for (const v of this.cars) for (const w of v.wheels) { if (!sizes.has(w.key)) sizes.set(w.key, { geometry: w.geometry, list: [] }); sizes.get(w.key).list.push({ v, w }); } this.wheels = [...sizes.values()].map(({ geometry, list }) => { const [m, far] = [0, 1].map(l => { const m = new THREE.InstancedMesh(geometry, gloss, list.length); m.frustumCulled = false; m.receiveShadow = true; m.onBeforeRender = () => show(m.geometry, l * 3); m.onAfterRender = () => show(m.geometry, 0); /* its own: lod.js gives every group a copy of the shape */ scene.add(m); return m; }); return { m, far, list }; }); }
    // Brake lamps and indicators.
    this.lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), FLEET.length * 4 + 4); this.lamps.frustumCulled = false; for (let i = 0; i < FLEET.length * 4 + 4; i++) this.lamps.setColorAt(i, new THREE.Color('#000')); scene.add(this.lamps);
    { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const q = c.getContext('2d'), I = q.createImageData(64, 128); // two soft cones that widen and fade
      for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const d = 1 - y / 127, w = .1 + .3 * d; let a = 0; for (const o of [-.13, .13]) a += Math.exp(-(((x / 63 - .5 - o * (1 + d * .5)) / w) ** 2) * 2.2); const edge = Math.min(1, Math.min(x, 63 - x) / 14); a *= Math.min(1, d * 9) * (1 - d) ** 1.4 * edge * .75; I.data.set([255, 236, 196, Math.min(255, a * 255)], (y * 64 + x) * 4); } q.putImageData(I, 0, 0);
      this.beams = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 11).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, 0, 5.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }), FLEET.length); this.beams.frustumCulled = false; this.beams.visible = false; scene.add(this.beams); this.spot = new THREE.Object3D(); }
    this.cows = [[-32, -24.4], [33, 64], [-66, 78], [22, 8], [88, 108], [-90, 23], [-8, -64]].map(([x, z], i) => { const b = new Beast('cow', ['cream', 'brown', 'grey'][i % 3]); scene.add(b.group); return { b, kind: 'cow', head: true, group: b.group, x, z }; });
    this.reset();
  }
  reset() {
    this.quiet(false); const starts = [];
    for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (const [c, d] of [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]])
      if (hasEdge(a, b, c, d) && !(b === 5 && d === 5)) starts.push([[a, b], [c, d]]);
    for (const v of this.cars) {
      const [from, to] = starts.splice(Math.floor(this.rnd() * starts.length), 1)[0], l = lane(from, to);
      Object.assign(v, { from, to, lane: l, turning: false, path: along(l), s: 5 + this.rnd() * 17, v: 4, a: 0, stun: 0, wait: 0, held: 0, ignore: 0, aside: 0, goal: 0, asideFor: 0, honk: 0, near: 0, rage: 0, hush: 0, honks: 0, chat: 0, go: false, asked: 0, dwell: 0, errand: 0, been: '', lag: 0, signal: 0, roll: 0, pitch: 0, rollV: 0, pitchV: 0, knock: null, off: 0, fell: 0, steer: 0, max: v.cruise * (.88 + this.rnd() * .24), calm: .8 + this.rnd() * .6, sway_: this.rnd() * 9 });
      this.plan(v); const P = point(v.path, v.s); v.bx = P.x - P.fx * v.base; v.bz = P.z - P.fz * v.base; v.h = Math.atan2(P.fx, P.fz); this.place(v, .016);
    }
    for (const c of this.cows) {
      c.hx ??= c.x; c.hz ??= c.z; Object.assign(c, { x: c.hx, z: c.hz, h: this.rnd() * 6, hold: 0, away: 0, scared: 0, near: 0 });
      // The verge is whichever pavement is closer.
      const nx = LINES.reduce((p, l) => Math.abs(l - c.hx) < Math.abs(p - c.hx) ? l : p), nz = LINES.reduce((p, l) => Math.abs(l - c.hz) < Math.abs(p - c.hz) ? l : p);
      if (Math.abs(nx - c.hx) < Math.abs(nz - c.hz)) { c.sx = nx + (Math.sign(c.hx - nx) || 1) * 6.4; c.sz = c.hz; } else { c.sx = c.hx; c.sz = nz + (Math.sign(c.hz - nz) || 1) * 6.4; }
    }
  }
  // Empty roads, for a race or a procession. Everybody comes back afterwards, away from where the player is.
  quiet(on, x = 0, z = 0) {
    if (on === !!this.whole) return; if (on) { this.whole = this.cars; for (const v of this.cars) { v.mesh.visible = false; v.x = 9e3; v.mesh.position.x = 9e3; } this.shine(); this.roll(); this.cars = []; this.lamps.visible = this.beams.visible = false; }
    else { this.cars = this.whole; this.whole = null; this.lamps.visible = true; for (const v of this.cars) { v.mesh.visible = true; this.place(v, .016); } this.clear(x, z, 45); }
  }
  // Everybody driving near a place goes elsewhere, for a scene.
  clear(x, z, r) {
    for (const v of this.cars) { if (Math.hypot(v.x - x, v.z - z) > r) continue;
      for (let n = 0; n < 60; n++) { const a = [Math.floor(this.rnd() * 6), Math.floor(this.rnd() * 6)], b = pick([[a[0] + 1, a[1]], [a[0] - 1, a[1]], [a[0], a[1] + 1], [a[0], a[1] - 1]], this.rnd); if (!hasEdge(...a, ...b)) continue; const l = lane(a, b), s = 7 + this.rnd() * 14, P = point(along(l), s); if (Math.hypot(P.x - x, P.z - z) < r + 25 || this.cars.some(o => o !== v && Math.hypot(o.x - P.x, o.z - P.z) < 13)) continue;
        this.put(v, a, b, s); break; } }
  }
  // The way for a bus to a stop, as the junctions still to come, passing other stops when that is not much longer.
  way(v, i) {
    const [a, b] = HALTS[i], goal = nameOf(a, b), L = v.lane; if (L.key === goal && !v.turning && v.been !== goal && v.s < L.halt + v.front - 5) return { nodes: [], cost: 0 };
    const fixed = !v.turning && (v.go || v.path.len - v.s < 10), start = fixed ? [v.to, v.plan_.to] : [v.from, v.to], open = [{ p: start[0], q: start[1], cost: 0, nodes: [] }], seen = new Set(); if (fixed && nameOf(...start) === goal) return { nodes: [], cost: 1, fixed };
    while (open.length) { open.sort((x, y) => x.cost - y.cost); const n = open.shift(), k = nameOf(n.p, n.q); if (seen.has(k)) continue; if (n.nodes.length && k === goal) return { nodes: n.nodes, cost: n.nodes.length + (fixed ? 1 : 0), fixed }; if (n.nodes.length) seen.add(k); const [c, d] = n.q; for (const w of [[c + 1, d], [c - 1, d], [c, d + 1], [c, d - 1]]) if (hasEdge(c, d, ...w) && !(w[0] === n.p[0] && w[1] === n.p[1])) open.push({ p: n.q, q: w, cost: n.cost + (haltOf(nameOf(n.q, w)) >= 0 ? .7 : 1), nodes: [...n.nodes, w] }); }
    return null;
  }
  send(v, i) { const w = this.way(v, i); if (!w) return false; v.course = w.nodes; if (!v.turning && !w.fixed) this.plan(v); return true; }
  // The stops a bus still passes on its way, nearest first.
  coming(v) { const out = [], add = k => { const i = haltOf(k); if (i >= 0) out.push(i); }; if (!v.turning && v.been !== v.lane.key && v.lane.halt && v.s < v.lane.halt + v.front) add(v.lane.key); else if (v.turning) add(v.lane.key); let p = v.to; if (!v.turning) { add(nameOf(v.to, v.plan_.to)); p = v.plan_.to; } for (const n of v.course ?? []) { add(nameOf(p, n)); p = n; } return out; }
  // Somebody puts a hand out at a stop: the nearest bus comes, or one drives up from round the corner. seen(x, z): would the player notice it appear?
  hail(i, at, seen) {
    const list = this.cars.filter(v => v.kind === 'bus' && !v.cabin).map(v => ({ v, w: this.way(v, i) })).filter(o => o.w).sort((a, b) => a.w.cost - b.w.cost); if (!list.length) return null; const near = list[0]; let v = near.v;
    if (near.w.cost > 3) { const far = [...list].sort((a, b) => Math.hypot(b.v.x - at.x, b.v.z - at.z) - Math.hypot(a.v.x - at.x, a.v.z - at.z)).find(o => !seen(o.v.x, o.v.z)), [a, b] = HALTS[i], round = ([c, d]) => [[c + 1, d], [c - 1, d], [c, d + 1], [c, d - 1]].filter(w => hasEdge(c, d, ...w));
      if (far) spots: for (const q of round(a)) { if (`${q}` === `${b}`) continue; for (const p of round(q)) { if (`${p}` === `${a}`) continue; const l = lane(p, q), s = 9, P = point(along(l), s); if (Math.hypot(P.x - at.x, P.z - at.z) < 40 || seen(P.x, P.z) || this.cars.some(o => o !== far.v && Math.hypot(o.x - P.x, o.z - P.z) < 14)) continue; v = far.v; this.put(v, p, q, s); break spots; } } }
    this.send(v, i); v.called = nameOf(HALTS[i][0], HALTS[i][1]); v.skip = false; return v;
  }
  put(v, a, b, s) { const l = lane(a, b), P = point(along(l), s); Object.assign(v, { from: a, to: b, lane: l, turning: false, path: along(l), s, v: 5, a: 0, aside: 0, goal: 0, held: 0, wait: 0, dwell: 0, leaving: 0, been: '', course: null, errand: 0, stun: 0, rage: 0, knock: null, off: 0, fell: 0 }); this.plan(v); v.bx = P.x - P.fx * v.base; v.bz = P.z - P.fz * v.base; v.h = Math.atan2(P.fx, P.fz); this.place(v, .016); }
  // Choose the way at the next junction early, so the indicator can go on and the speed can come down in time.
  plan(v) {
    const [a, b] = v.to, ways = [[a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]].filter(([c, d]) => hasEdge(a, b, c, d) && !(c === v.from[0] && d === v.from[1]));
    const ahead = ways.find(([c, d]) => c - a === v.to[0] - v.from[0] && d - b === v.to[1] - v.from[1]);
    const sent = v.course?.[0] && ways.find(w => w[0] === v.course[0][0] && w[1] === v.course[0][1]); if (sent) v.course = v.course.slice(1); else v.course = null;
    const stop = v.kind === 'bus' && ways.find(w => HALTS.some(h => nameOf(h[0], h[1]) === nameOf(v.to, w))), to = sent ? sent : stop && this.rnd() < .8 ? stop : ahead && this.rnd() < (v.kind === 'bus' ? .75 : .5) ? ahead : pick(ways, this.rnd);
    const l = lane(v.to, to), o = v.lane, cross = o.dz * l.dx - o.dx * l.dz, side = Math.abs(cross) < .5 ? 0 : cross > 0 ? 1 : -1; // 1 left, -1 right
    const c = side ? [o.end[0] + (o.dz + l.dz) * 2.5, o.end[1] - (o.dx + l.dx) * 2.5] : [(o.to[0] + l.from[0]) / 2, (o.to[1] + l.from[1]) / 2];
    v.plan_ = { to, lane: l, side, path: curve(o.to, c, l.from), fast: side ? v.turn * (side < 0 ? 1.3 : 1) : v.max * .86 }; v.go = false; v.asked = 0;
  }
  next(v) {
    if (v.turning) { v.turning = false; v.path = along(v.lane); v.errand = v.kind !== 'bus' && !v.lane.halt && this.rnd() < .16 ? 11 + this.rnd() * (v.path.len - 24) : 0; v.leaving = v.half + v.front + 1; this.plan(v); return; }
    const n = v.plan_; v.node = `${v.to}`; v.turning = true; v.side = n.side; v.path = n.path; v.lane = n.lane; v.from = v.to; v.to = n.to; v.fast = n.fast; v.skip = false;
  }
  // The front wheels follow the path and the back wheels are drawn after them, as on a real vehicle.
  place(v, dt) {
    const P = point(v.path, v.s, v.aside), dx = P.x - v.bx, dz = P.z - v.bz, d = Math.hypot(dx, dz) || 1, h = Math.atan2(dx, dz), K = v.knock, yaw = wrap(h - v.h + (v.off || 0)) / Math.max(dt, .001);
    v.fx = dx / d; v.fz = dz / d; v.bx = P.x - v.fx * v.base; v.bz = P.z - v.fz * v.base; v.x = P.x - v.fx * v.front; v.z = P.z - v.fz * v.front; v.off = K?.h ?? 0; v.h = h + v.off; if (K) { v.x += K.x; v.z += K.z; }
    v.steer += (clamp(wrap(Math.atan2(P.fx, P.fz) - h) + clamp(v.slide || 0, -.5, .5), -.62, .62) - v.steer) * ease(9, dt); v.spin += v.v * dt;
    const lean = clamp(yaw * v.v / 9, -1, 1) * v.sway; if (v.sway < 0) { v.roll += (lean - v.roll) * ease(6, dt); v.pitch += (-v.a * v.dive - v.pitch) * ease(6, dt); } else { const rough = v.v > 1 ? (this.rnd() - .5) * .5 * Math.sqrt(dt) * Math.min(1, v.v / 6) : 0; v.rollV += ((lean - v.roll) * 70 - v.rollV * 8.5) * dt + rough; v.roll += v.rollV * dt; v.pitchV += ((-v.a * v.dive - v.pitch) * 80 - v.pitchV * 8) * dt; v.pitch += v.pitchV * dt; }
    v.tip = (v.tip || 0) + ((v.fell || 0) - (v.tip || 0)) * ease(6, dt); const down = Math.abs(v.tip) > .01 ? v.tip : v.tip = 0; v.mesh.position.set(v.x, 0, v.z); v.mesh.rotation.y = v.h; v.body.rotation.set(v.pitch, 0, v.roll + down * 1.42); v.body.position.y = Math.abs(down) * .17;
  }
  // Free distance along the way it is about to drive, who is there and how fast they move that way.
  gap(v, bodies, player) {
    const over = v.half - v.front, reach = 9 + v.v * 1.9, res = this.found ??= {}; res.gap = 99; res.who = null; res.speed = 0; const list = this.around ??= []; list.length = 0;
    const add = (x, z, r, tag, vx, vz) => { if (Math.abs(x - v.x) < reach + 6 && Math.abs(z - v.z) < reach + 6) list.push(x, z, r, tag, vx, vz); };
    for (const o of this.cars) if (o !== v && !(v.ignore > 0) && Math.abs(o.x - v.x) < 32 && Math.abs(o.z - v.z) < 32) for (const k of o.circles) add(o.x + o.fx * k, o.z + o.fz * k, o.r, 'traffic', o.fx * o.v, o.fz * o.v);
    for (const p of bodies) if (Math.abs(p.x - v.x) < 32 && Math.abs(p.z - v.z) < 32 && !(v.ignore > 0 && Math.abs(p.speed) < .5)) for (const k of p.circles) add(p.x + Math.sin(p.h) * k, p.z + Math.cos(p.h) * k, p.r, p === player || p.phase != null ? 'player' : 'parked', p.vx, p.vz);
    for (const c of this.cows) add(c.x, c.z, .9, 'cow', 0, 0); for (const f of this.walkers ?? []) add(f.x, f.z, .4, 'folk', 0, 0);
    if (!list.length) return res; const P = this.look ??= {};
    for (let d = Math.max(0, over - .6); d < reach + over; d += 1) {
      const side = v.aside + clamp(v.goal - v.aside, -d * .5, d * .5); let path = v.path, s = v.s + d; if (s > path.len) { s -= path.len; path = v.turning ? this.straight(v) : v.plan_.path; } point(path, s, side, P);
      for (let i = 0; i < list.length; i += 6) { const dx = list[i] - P.x, dz = list[i + 1] - P.z, m = v.r + list[i + 2] + .12, f = dx * P.fx + dz * P.fz, l = dx * P.fz - dz * P.fx; if (Math.abs(l) >= m || f > 1.2 || f < -.6) continue; const g = d - over + f - Math.sqrt(m * m - l * l) + v.r; if (g < res.gap && (list[i] - v.x) * v.fx + (list[i + 1] - v.z) * v.fz > 0) { res.gap = g; res.who = list[i + 3]; res.speed = Math.max(0, list[i + 4] * P.fx + list[i + 5] * P.fz); } }
      if (res.gap < d - over - 2.5) break;
    }
    return res;
  }
  // Somebody is just overtaking it, so a bus waits before it pulls out.
  passing(v) { return this.cars.some(o => { if (o === v || o.dwell > 0 || o.fx * v.fx + o.fz * v.fz < .5) return false; const dx = o.x - v.x, dz = o.z - v.z; return Math.abs(dx * v.fx + dz * v.fz) < v.half + o.half + 1.5 && Math.abs(dx * v.fz - dz * v.fx) < 4 && (o.aside < -.6 || o.goal < -.6); }); }
  straight(v) { if (v.straightOf !== v.lane) { v.straightOf = v.lane; v.straight = along(v.lane); } return v.straight; }
  // Something standing in the lane is passed on the right, once nobody is coming the other way.
  dodge(v, bodies, player) {
    if (v.turning || v.dwell > 0) return v.turning ? v.goal * .9 : v.goal; const L = v.lane, cx = v.path.p[0] + L.dx * v.s, cz = v.path.p[1] + L.dz * v.s, left = v.path.len - v.s; let want = v.asideFor > 0 ? v.r > .9 ? .8 : 1.4 : v.sway_ != null && v.r < .9 ? Math.sin(v.t * .35 + v.sway_) * .28 : 0;
    const look = (x, z, r) => { const f = (x - cx) * L.dx + (z - cz) * L.dz, l = (x - cx) * L.dz - (z - cz) * L.dx; if (f > -v.half - v.front - 1.6 && f < Math.min(17, left + 7) && Math.abs(l) < v.r + r + .3) want = Math.min(want, l - v.r - r - .5); };
    for (const p of bodies) if (Math.abs(p.speed) < .5 && Math.abs(p.x - v.x) < 26 && Math.abs(p.z - v.z) < 26 && (v.goal < -.6 || p !== player || v.held > (p.phase != null ? 3 : 1.4))) for (const k of p.circles) look(p.x + Math.sin(p.h) * k, p.z + Math.cos(p.h) * k, p.r);
    for (const o of this.cars) if (o !== v && (o.dwell > 0 || o.stun > 2) && Math.abs(o.x - v.x) < 26 && Math.abs(o.z - v.z) < 26 && (v.held > .8 * v.calm || v.goal < -.6)) for (const k of o.circles) look(o.x + o.fx * k, o.z + o.fz * k, o.r);
    for (const c of this.cows) if (Math.abs(c.x - v.x) < 26 && Math.abs(c.z - v.z) < 26 && (v.held > 3.5 || v.goal < -.6)) look(c.x, c.z, .8);
    want = Math.max(-4.6, want);
    if (want < -1 && v.goal > -1) { // is the other side free?
      const seen = (x, z, r, vx, vz) => { const f = (x - cx) * L.dx + (z - cz) * L.dz, l = (x - cx) * L.dz - (z - cz) * L.dx, to = vx * L.dx + vz * L.dz; return f > -7 && f < 15 - Math.min(0, to) * 3.2 && l < -1.2 && l > want - v.r - r - .4 && (to < -.4 || f > 0 && f < 12); };
      if (this.cars.some(o => o !== v && seen(o.x, o.z, o.r, o.fx * o.v, o.fz * o.v)) || Math.abs(player.speed) > .5 && seen(player.x, player.z, player.r, player.vx, player.vz)) return 0;
    }
    return want;
  }
  // Whoever has the junction goes first. Others whose way does not cross theirs may go too.
  mayGo(v, player) {
    if (v.go) return true; const n = v.plan_, key = `${v.to}`, X = LINES[v.to[0]], Z = LINES[v.to[1]]; v.asked ||= this.time;
    for (const o of this.cars) {
      if (o === v) continue; if (o.turning && o.node === key || o.leaving > 0 && o.node === key) { if (clash(n.path, o.turning ? o.path : o.last ?? o.path)) return false; }
      else if (`${o.to}` === key && !o.turning) { if (o.go) { if (clash(n.path, o.plan_.path)) return false; } else if (o.asked && o.asked < v.asked - .01 && this.time - o.asked > 1.5 && o.held > .8 && clash(n.path, o.plan_.path) && !(this.time - v.asked > 9)) return false; }
      if (!o.turning && o.lane.key === n.lane.key && o.v < 1 && o.s < v.half * 2 + o.half + 2 && this.time - v.asked < 12) return false;
    }
    const sp = Math.hypot(player.vx, player.vz); if (player.phase == null && sp > 2.5 && this.time - v.asked < 7) { const dx = X - player.x, dz = Z - player.z, d = Math.hypot(dx, dz), to = (dx * player.vx + dz * player.vz) / sp; if (d < 24 && (to > 0 || d < 7) && d / sp < 2.6 && (player.x - v.x) * v.fx + (player.z - v.z) * v.fz > -1 && !(player.vx * v.fx + player.vz * v.fz > sp * .8)) return false; }
    return v.go = true;
  }
  // bodies: everything the player owns or is, so traffic stops for it and drives around parked vehicles.
  // Pools of headlight on the road in front of every vehicle.
  shine() {
    const n = shared.night.value, B = this.beams, o = this.spot; B.visible = n > .1 && !this.whole; B.material.opacity = n * .34; if (!B.visible) return;
    this.cars.forEach((v, i) => { const h = v.mesh.rotation.y, f = v.circles.at(0) + .3; o.position.set(v.x + Math.sin(h) * f, .05, v.z + Math.cos(h) * f); o.rotation.y = h; o.scale.setScalar(v.kind === 'tuk' ? .8 : 1); o.updateMatrix(); B.setMatrixAt(i, o.matrix); }); B.instanceMatrix.needsUpdate = true;
  }
  update(dt, player, sound, bodies = [player]) {
    this.shine();
    this.hailed = (this.hailed ?? 6) - dt;
    if (this.answer && (this.answer.wait -= dt) <= 0) { const { v } = this.answer; this.answer = null; sound.traffic(v.kind, this.close(v, player), false, v.id); this.shout(v, 'horn', sound); }
    this.time = (this.time || 1) + dt;
    for (const v of this.cars) {
      v.stun -= dt; v.rage -= dt; v.hush -= dt; v.chat -= dt; v.t = (v.t || 0) + dt; v.ignore -= dt; v.honk -= dt; v.near -= dt; v.asideFor -= dt; if (v.leaving > 0) v.leaving -= v.v * dt;
      const { gap, who, speed: lead } = this.gap(v, bodies, player), over = v.half - v.front, left = v.path.len - v.s; let top = v.max, room = gap, ahead = lead;
      // Come down to the speed of the bend before reaching it, and stop at the line when the junction is taken.
      if (v.turning) top = v.fast; else { top = Math.min(top, Math.sqrt(v.plan_.fast ** 2 + 2 * v.brake * .75 * Math.max(0, left))); if (left < 5 + v.v * v.v / (2 * v.brake) + v.v * .6 && !this.mayGo(v, player) && left - over + .2 < room) { room = Math.max(.05, left - over + 1.2); ahead = 0; } }
      // Buses pull in where people wait.
      const halt = !v.turning && (v.kind === 'bus' ? !v.skip && v.been !== v.lane.key && v.lane.halt : v.errand); if (halt) { const d = halt + v.front - v.s; if (d < -1) { v.been = v.lane.key; v.errand = 0; } else if (d + 1.3 < room) { room = Math.max(.05, d + 1.3); ahead = 0; if (d < .7 && v.v < .3) { v.dwell = v.kind !== 'bus' ? 9 + this.rnd() * 16 : v.called === v.lane.key ? 16 : 5 + this.rnd() * 4; v.errand = 0; v.called = null; v.been = v.lane.key; if (v.kind === 'bus' && this.close(v, player) > .3) sound.door?.(this.close(v, player)); } } } if (v.dwell > 0) { v.dwell -= dt; if (v.dwell < .7 && v.lag < 12 && this.passing(v)) { v.dwell = .7; v.lag += dt; } } else v.lag = 0;
      // The usual rule of the road: keep a gap that grows with speed, and brake harder the faster it closes.
      const v0 = Math.max(.5, top), close = v.v - ahead, hold = 1.5 + v.v * 1.05 * v.calm + v.v * close / (2 * Math.sqrt(v.acc * v.brake)); let a = v.acc * (1 - (v.v / v0) ** 4 - (Math.max(1.5, hold) / Math.max(.15, room)) ** 2); const sudden_ = who === 'player' || who === 'folk' || who === 'cow'; a = clamp(a, sudden_ ? -12 : -7, v.acc); if (v.stun > 0 || v.dwell > 0) a = -6;
      v.a += (a - v.a) * ease(a < -4 ? 18 : 5, dt); if (v.v < .06 && a <= .02) { v.v = 0; v.a *= Math.exp(-8 * dt); } else v.v = Math.max(0, v.v + v.a * dt); if (gap < .25 && v.v > 0) v.v *= Math.exp(-14 * dt);
      v.goal = halt && halt + v.front - v.s < 12 || v.dwell > .6 ? v.kind === 'bus' ? .9 : v.r > .9 ? 1.4 : 1.75 : this.dodge(v, bodies, player); { const was = v.aside, step = v.v * dt * (v.v < 2 ? .9 : .42); v.aside += clamp((v.goal - v.aside) * ease(3, dt), -step, step); v.slide = v.v > .3 ? Math.atan2(v.aside - was, v.v * dt) : (v.slide || 0) * .95; }
      if (v.goal < -1 && !v.past && v.honk <= 0 && Math.hypot(v.x - player.x, v.z - player.z) < 16) { v.honk = 4; sound.traffic(v.kind, this.close(v, player) * .8, false, v.id); } v.past = v.goal < -1; // a toot before overtaking
      v.signal = v.dwell > .6 || halt && halt + v.front - v.s < 14 ? 1 : v.turning ? v.side : v.goal < -1 ? -1 : left < 19 ? v.plan_.side : 0;
      v.wait = v.v < .3 ? v.wait + dt : 0;
      // Only when everything else has failed does a vehicle squeeze through.
      v.held = v.v < .3 && !(v.dwell > 0) ? (v.held || 0) + dt : 0; if (v.held > (who === 'traffic' ? 11 : who === 'player' ? 14 : 9) && gap < 4) { v.ignore = 3.5; v.held = 0; }
      if (v.wait > (who === 'player' ? .6 : 1.6) && who && who !== 'traffic' && who !== 'folk' && gap < 8 && v.honk <= 0) { v.honk = 2.4 + this.rnd() * 2.2; if (Math.hypot(v.x - player.x, v.z - player.z) < 40) sound.traffic(v.kind, this.close(v, player), v.honks > 0, v.id); if (who === 'cow') this.scare(v.x, v.z, 14); if (v.honks++ > 0 || this.rnd() < .7) this.shout(v, who === 'cow' ? 'cow' : player.phase != null && Math.hypot(v.x - player.x, v.z - player.z) < 9 ? 'walk' : 'block', sound); }
      if (v.v > 1.5) v.honks = 0;
      // Somebody stepped out in front.
      const sudden = gap < 7 && (v.gapWas ?? 99) - gap > 3; v.gapWas = gap;
      if (who === 'player' && v.v > 3 && (sudden || gap < 3.2) && v.hush <= 0) { sound.traffic(v.kind, this.close(v, player), true, v.id); this.shout(v, 'brake', sound); v.honk = 3; }
      // Ordinary road noise: a toot in a queue, before a bend, or at somebody by the road.
      if (v.honk <= 0 && this.rnd() < dt * (who === 'traffic' && v.v < 1 && !(v.dwell > 0) ? .16 : v.turning ? .16 : .045) && this.close(v, player) > .12) { v.honk = 4; sound.traffic(v.kind, this.close(v, player) * .6, false, v.id); if (who === 'traffic' && v.v < 1 && this.rnd() < .5) this.shout(v, 'traffic', sound); }
      v.s += v.v * dt; while (v.s >= v.path.len) { v.s -= v.path.len; if (v.turning) v.last = v.path; this.next(v); }
      // An empty three-wheeler going past someone on foot asks for a hire.
      if (v.kind === 'tuk' && player.phase != null && this.hailed <= 0 && v.v > 2 && who !== 'player' && Math.hypot(v.x - player.x, v.z - player.z) < 11) { this.hailed = 16; sound.traffic(v.kind, .5, false, v.id); this.shout(v, 'hail', sound); }
      this.place(v, dt); const far = Math.hypot(v.x - player.x, v.z - player.z), show = far < (v.kind === 'tuk' ? 110 : 60); v.man.visible = show && !v.out; if (v.mate && !v.cabin) v.mate.visible = far < 75;
      if (show && (v.rage > 0 || v.shook || v.chat > 0)) { pose(v.man, v.sit, v.t); if (v.rage > 0) shake(v.man, v.t); else if (v.chat > 0) v.man.userData.torso.rotation.y = Math.atan2(Math.sin(Math.atan2(player.x - v.x, player.z - v.z) - v.mesh.rotation.y), Math.cos(Math.atan2(player.x - v.x, player.z - v.z) - v.mesh.rotation.y)) * .35; v.shook = v.rage > 0 || v.chat > 0; }
      else if (far < 26) v.man.userData.torso.rotation.y = v.steer * .55;
    }
    this.roll();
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
  // Wheels, brake lamps and indicators, drawn in a few calls for everybody.
  roll() {
    const o = this.spot, h = this.hub ??= new THREE.Object3D(), t = this.tint ??= new THREE.Color(), B = this.lamps, night = shared.night.value; if (h.parent !== o) o.add(h);
    for (const { m, far, list } of this.wheels) { let a = 0, b = 0; list.forEach(({ v, w }) => { const d = Math.hypot(v.x - eye.at.x, v.z - eye.at.z); if (d > 230) return; const near = d < 32; o.position.set(v.x, Math.abs(v.tip || 0) * .17, v.z); o.rotation.set(0, v.h, (v.tip || 0) * 1.42); o.scale.setScalar(1); o.updateMatrix(); h.position.set(w.x, w.r, w.z); h.rotation.set(v.spin / w.r, w.steers ? v.steer : 0, 0, 'YXZ'); h.updateMatrix(); (near ? m : far).setMatrixAt(near ? a++ : b++, h.matrix.premultiply(o.matrix)); }); m.count = a; far.count = b; m.visible = a > 0; far.visible = b > 0; m.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true; }
    const blink = this.time % .72 < .38; let n = 0; h.rotation.set(0, 0, 0); for (const v of this.mine?.lamps ? [...this.cars, this.mine] : this.cars) {
      const s = Math.sin(v.h), c = Math.cos(v.h), [L, R, F] = v.lamps, put = (l, q, r, color, k) => { const [x, y, z] = l; if (v.dark?.has(v.lamps.indexOf(l) * 10 + q)) k = 0; o.position.set(v.x + c * x * q + s * z, (v === this.mine ? v.y : 0) + y, v.z - s * x * q + c * z); o.rotation.set(0, v.h, 0); o.scale.set(r, r * .8, .05); if (!k) o.scale.setScalar(0); o.updateMatrix(); B.setMatrixAt(n, o.matrix); B.setColorAt(n++, t.set(color).multiplyScalar(k)); };
      const stop = v === this.mine ? v.stopping ? 1 : night > .1 ? .28 : 0 : v.a < -.9 || v.v < .2 ? 1 : night > .1 ? .28 : 0; put(L, -1, .085, '#ff2a12', stop); put(L, 1, .085, '#ff2a12', L[0] ? stop : 0); const on = v.signal && blink ? 1 : 0; put(R, v.signal, .065, '#ff9a1e', on); put(F, v.signal, .065, '#ff9a1e', on);
    }
    B.count = n; B.instanceMatrix.needsUpdate = true; B.instanceColor.needsUpdate = true;
  }
  // Is there time to walk across here? How long until something comes past.
  clearFor(x, z, time, player) { const near = (px, pz, vx, vz, r) => { const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), sp = Math.hypot(vx, vz); if (d < r + 2.4) return true; if (sp < .6) return false; const f = (dx * vx + dz * vz) / sp; return f > -1 && f / sp < time && Math.abs(dx * vz - dz * vx) / sp < 6; }; return !this.cars.some(v => near(v.x, v.z, v.fx * v.v, v.fz * v.v, v.half)) && !(player && player.phase == null && near(player.x, player.z, player.vx, player.vz, 2)); }
  close(v, p) { return Math.max(0, 1 - Math.hypot(v.x - p.x, v.z - p.z) / 45); }
  shout(v, why, sound) { if (v.hush > 0) return; v.hush = 3.2; if (why === 'hail') v.chat = 2; else if (why !== 'horn') v.rage = 1.5; sound.shout?.(v, why); }
  // The nearest vehicle standing still beside someone on foot, or a bus at its stop with the doorway in reach.
  stopped(p) { return this.cars.find(v => v.kind === 'bus' && v.v < .5 && (v.dwell > 0 || v.held > 0) && Math.hypot(v.x + v.fx * 1.53 + v.fz * 1.8 - p.x, v.z + v.fz * 1.53 - v.fx * 1.8 - p.z) < 5) ?? this.cars.find(v => v.v < .8 && v.circles.some(k => Math.hypot(v.x + v.fx * k - p.x, v.z + v.fz * k - p.z) < v.r + 1.5)); }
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
