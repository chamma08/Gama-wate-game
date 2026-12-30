// A ride called with DropMe: a driver from the village comes along the roads, waits at the kerb, and takes the player where they want to go.
import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { person, pose, settle, seatedLook } from './models.js';
import { Boarding, guestSeat, guestPose, swing } from './doors.js';
import { along } from './runner.js';
import { NODES, EDGES } from './town.js';
import { save, store } from './save.js';
import { PLATES } from './labels.js';
import { plateNo } from './machines.js';
import { drops, byRoad, placeAt } from './dropme.js';
import { W, DRIVERS, LINES, metres, two } from './phonetext.js';
import { board } from './sport.js';
import { rupees } from './text.js';
import { sfx } from './audio.js';

const hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k, dt) => 1 - Math.exp(-k * dt), pick = l => l[Math.floor(Math.random() * l.length)], $ = id => document.getElementById(id);
const PLAIN = { engine: 1, tyres: 3, seats: 0, horn: 0 }, LOAD = { pull: .8, speed: 1 }, TOP = { tuk: 10.5, bike: 12.5, car: 12.5 }, PRICE = { tuk: [60, .8], bike: [40, .55], car: [100, 1.2] }, HIGH = { tuk: 2.5, bike: 2.15, car: 2.05 }, LANE = 2.3;
export const RIDES = ['tuk', 'bike', 'car'], NEAR = 35;

// ---- the way there
const toEdge = (e, x, z) => { const px = clamp(x, e.x0, e.x1), pz = clamp(z, e.z0, e.z1); return { x: px, z: pz, d: hyp(x - px, z - pz), e }; }, onRoad = (x, z) => EDGES.map(e => toEdge(e, x, z)).reduce((a, b) => b.d < a.d ? b : a), gap = (p, q) => Math.abs(p.x - q.x) + Math.abs(p.z - q.z), TURN = 130;
// Stops are kept clear of the junctions.
const clearOfEnds = t => { const { e } = t, m = Math.min(11, (e.x1 - e.x0 + e.z1 - e.z0) / 2), flat = e.x1 > e.x0; return { ...t, x: flat ? clamp(t.x, e.x0 + m, e.x1 - m) : t.x, z: flat ? t.z : clamp(t.z, e.z0 + m, e.z1 - m) }; };
// The shortest way for somebody who is driving already: turning round in the middle of the road is the last resort. The passenger should be on the left.
export function plan(from, to) {
  const s = onRoad(from.x, from.z), t = clearOfEnds(onRoad(to.x, to.z)), fx = Math.sin(from.h), fz = Math.cos(from.h), behind = p => (p.x - s.x) * fx + (p.z - s.z) * fz < -1.5 ? TURN : 0, side = (a, l = hyp(t.x - a.x, t.z - a.z) || 1) => ((to.x - t.x) * (t.z - a.z) - (to.z - t.z) * (t.x - a.x)) / l < -.6 ? 30 : 0;
  const cost = NODES.map(() => Infinity), prev = [], open = new Set(); for (const [n, o] of [[s.e.a, s.e.b], [s.e.b, s.e.a]]) { cost[n] = gap(s, NODES[n]) + behind(NODES[n]); prev[n] = ~o; open.add(n); }
  while (open.size) { let n = -1; for (const k of open) if (n < 0 || cost[k] < cost[n]) n = k; open.delete(n); const was = prev[n] < 0 ? ~prev[n] : prev[n]; for (const k of NODES[n].to) { if (k === was) continue; const d = cost[n] + gap(NODES[n], NODES[k]); if (d < cost[k]) { cost[k] = d; prev[k] = n; open.add(k); } } }
  let best = null; for (const [n, o] of [[t.e.a, t.e.b], [t.e.b, t.e.a]]) { const via = prev[n] === o || prev[n] === ~o && s.e !== t.e, c = cost[n] + gap(NODES[n], t) + side(NODES[n]) + (via ? TURN : 0); if (!best || c < best.c) best = { c, n }; }
  const P = [[t.x, t.z]]; if (s.e === t.e && gap(s, t) + behind(t) + side(s) <= best.c) P.unshift([s.x, s.z]); else { let n = best.n; for (let i = 0; i < 40; i++) { P.unshift([NODES[n].x, NODES[n].z]); if (prev[n] < 0) break; n = prev[n]; } P.unshift([s.x, s.z]); }
  const Q = P.filter((p, i) => !i || hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 1); if (Q.length < 2) Q.push([t.x + fx * 4, t.z + fz * 4]);
  let l = 0; for (let i = 1; i < Q.length; i++) l += hyp(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]); return { pts: Q, length: l, half: t.e.half };
}

// ---- the driver at work: keeps left, slows for bends, waits behind traffic and goes round what stands still
class Drive {
  constructor(v, o) { this.v = v; this.o = o; this.path = null; this.s = this.end = 0; this.aside = this.aim = 0; this.held = this.stuck = this.back = this.tries = 0; this.nose = Math.max(...v.circles) + v.r; }
  go(to) {
    const v = this.v, p = plan(v, to); try { this.path = along(p.pts, { off: Math.min(LANE, p.half - 1.7), round: 6 }); } catch { this.path = null; return false; }
    this.kerb = p.half - Math.min(LANE, p.half - 1.7) - v.r - .5; this.end = this.path.length; this.s = 0; let n = 1e9; for (let d = 0; d < Math.min(30, this.end); d++) { const q = this.path.at(d), k = hyp(q.x - v.x, q.z - v.z); if (k < n) { n = k; this.s = d; } }
    this.tries = this.stuck = 0; this.end = this.berth(this.end); return true;
  }
  // A free piece of kerb near the end of the way, with room for somebody at the door.
  berth(end) { for (const k of [0, -3, -6, -9, 3, 6, -12, 9, -15]) { const s = end + k; if (s < this.s + 4 || s > this.path.length + .1) continue; const p = this.at(s, true); if (this.free(p, .15) && this.o.room(p.x + Math.cos(p.h) * (this.v.r + 1), p.z - Math.sin(p.h) * (this.v.r + 1))) return s; } return end; }
  // Pull over soon, wherever the road is straight and the kerb is free.
  pull() { const v = this.v; for (let d = 4 + v.speed ** 2 / 7; d < 46; d += 2) { const s = this.s + d; if (s > this.end) return; const p = this.at(s, true), a = this.path.at(s - 6).h, b = this.path.at(s + 7).h; if (Math.abs(wrap(a - b)) < .1 && this.free(p, .1) && this.o.room(p.x + Math.cos(p.h) * (v.r + 1), p.z - Math.sin(p.h) * (v.r + 1))) { this.end = s; return; } } }
  // A point on the way, in the lane or over at the kerb.
  at(s, over) { const p = this.path.at(s), k = over ? this.kerb : 0; return { x: p.x + Math.cos(p.h) * k, z: p.z - Math.sin(p.h) * k, h: p.h }; }
  free(p, m = .2) { const s = Math.sin(p.h), c = Math.cos(p.h), v = this.v; for (const k of v.circles) { const x = p.x + s * k, z = p.z + c * k, n = this.o.town.near(x, z); if (n.boxes.some(b => x > b.x0 - v.r && x < b.x1 + v.r && z > b.z0 - v.r && z < b.z1 + v.r) || n.posts.some(q => hyp(q.x - x, q.z - z) < q.r + v.r) || this.o.world.hulls(x, z, v).some(q => hyp(q.x - x, q.z - z) < q.r + v.r + m)) return false; } return true; }
  get left() { return this.path ? this.end - this.s : 0; }
  // How far the way is open, and how fast whoever is in front goes.
  ahead(aside, far) {
    const v = this.v, w = this.o.walker, seen = new Set(), list = []; for (let d = 2; d < far + 6; d += 5) { const p = this.path.at(this.s + d); for (const q of this.o.world.hulls(p.x, p.z, v)) { const k = `${Math.round(q.x * 9)},${Math.round(q.z * 9)}`; if (!seen.has(k)) { seen.add(k); list.push({ x: q.x, z: q.z, r: q.r, vx: q.vx, vz: q.vz }); } } }
    if (!this.o.aboard() && !this.o.me.vehicle) list.push({ x: w.x, z: w.z, r: .4, vx: w.vx, vz: w.vz, soft: true }); for (const c of this.o.people.list) { const p = c.p.position; if (c.state !== 'away' && hyp(p.x - v.x, p.z - v.z) < far + 8) list.push({ x: p.x, z: p.z, r: .3, vx: 0, vz: 0, soft: true }); }
    for (let d = this.nose; d < far + this.nose; d += .8) { const p = this.path.at(Math.min(this.end, this.s + d)), x = p.x + Math.cos(p.h) * aside, z = p.z - Math.sin(p.h) * aside, q = list.find(q => hyp(q.x - x, q.z - z) < q.r + v.r + (q.soft ? .12 : .22)); if (q) return { gap: d - this.nose, speed: q.vx * Math.sin(p.h) + q.vz * Math.cos(p.h), soft: q.soft }; if (this.s + d > this.end) break; } return null;
  }
  tick(dt, top, halt) {
    const v = this.v, P = this.path; if (!P || halt) { v.update(dt, { steer: 0, throttle: v.speed > .3 ? -.7 : v.speed < -.3 ? .7 : 0 }, LOAD, PLAIN, this.o.world, this.o.quiet); return; }
    this.s = P.near(v.x, v.z, this.s); let limit = top; const left = this.left, over = clamp(1 - (left - 3) / 11, 0, 1) * this.kerb;
    for (let d = 3; d < 32; d += 4) { const bend = Math.abs(wrap(P.at(this.s + d + 4).h - P.at(this.s + d).h)) / 4; if (bend > .02) limit = Math.min(limit, Math.sqrt(Math.min(9, 6.2 / bend) * 3.6 + 9 * Math.max(0, d - 3))); }
    limit = Math.min(limit, Math.sqrt(6.4 * Math.max(0, left - .5)));
    if ((this.look = (this.look ?? 0) - dt) <= 0) { this.look = .12; this.front = this.ahead(this.aim, 5 + Math.max(0, v.speed) * 1.5); if (this.aim && !this.ahead(0, 13) && this.s > (this.past ?? 0)) this.aim = 0; }
    const f = this.front; if (f) { limit = Math.min(limit, Math.max(0, f.speed) + Math.sqrt(9 * Math.max(0, f.gap - (f.soft ? 1.6 : 1.1)))); if (f.gap < 9 && f.speed < 1 && v.speed < 3.5) this.held += dt; else this.held = Math.max(0, this.held - dt); } else this.held = Math.max(0, this.held - dt * 2);
    // Something stands in the way: a short blast of the horn, then round it if the other side is empty.
    if (f && this.held > (f.soft ? 1.6 : .8) && left > 5) { for (const a of [-2.3, -3.2, -4.3, 1.2]) if (a !== this.aim && (!this.ahead(a, 17) || this.held > 7 && !this.ahead(a, 7))) { this.aim = a; this.past = this.s + f.gap + this.nose + 3; this.held = 0; this.front = null; break; } if (this.held > 2.4 && !(this.beep > 0)) { this.beep = 5; this.o.horn(v); } } this.beep = (this.beep ?? 0) - dt;
    if (this.aim || Math.abs(this.aside) > .6) limit = Math.min(limit, 5.5); this.aside += clamp(this.aim - this.aside, -1, 1) * Math.min(1, dt * 2.6 * clamp(Math.abs(v.speed) / 2.5, .15, 1));
    const a = P.at(Math.min(P.length, this.s + 3 + Math.abs(v.speed) * .42)), k = this.aside + over, tx = a.x + Math.cos(a.h) * k, tz = a.z - Math.sin(a.h) * k, want = wrap(Math.atan2(tx - v.x, tz - v.z) - v.h); let steer = left < 1.4 ? 0 : clamp(-want * 2.3, -1, 1); if (Math.abs(want) > 1.1) limit = Math.min(limit, 4.2);
    let throttle = clamp((limit - v.speed) * .7, -1, .85); if (limit < .4 && v.speed < .4) throttle = 0; if (this.back > 0) { this.back -= dt; throttle = -.8; steer = -steer; }
    v.update(dt, { steer, throttle }, LOAD, PLAIN, this.o.world, this.o.quiet);
    // Caught on something: back a little, and if that does not help, on past it.
    this.stuck = left > 2 && Math.abs(v.speed) < .5 && this.back <= 0 ? this.stuck + dt * (f && limit < 1 ? .3 : 1) : 0; if (this.stuck > 2.2) { this.stuck = 0; this.tries++; if (this.tries % 3) this.back = .9; else this.hop(); }
  }
  hop(n = 7) { for (let d = n; d < n + 24; d += 3) { const s = Math.min(this.end, this.s + d), p = this.at(s, s > this.end - 3); if (this.free(p)) { this.v.reset(p.x, p.z, p.h); this.s = s; this.aside = this.aim = 0; this.front = null; return true; } } return false; }
}

// ---- the vehicles: each driver has one, and it is built when it is first needed
let sign = null;
function topper() {
  if (!sign) { const c = document.createElement('canvas'); c.width = 256; c.height = 80; const g = c.getContext('2d'), f = g.createLinearGradient(0, 0, 256, 80); f.addColorStop(0, '#7d5bff'); f.addColorStop(1, '#5a35e0'); g.fillStyle = f; g.fillRect(0, 0, 256, 80); g.fillStyle = '#fff'; g.beginPath(); g.arc(34, 34, 15, 0, 7); g.moveTo(20, 41); g.lineTo(34, 66); g.lineTo(48, 41); g.fill(); g.fillStyle = '#6a45f0'; g.beginPath(); g.arc(34, 34, 6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '800 44px "Noto Sans Sinhala", Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('DropMe', 62, 43); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const face = new THREE.MeshBasicMaterial({ map: t }), edge = new THREE.MeshStandardMaterial({ color: '#4a2bc0', roughness: .5 }); sign = [new THREE.BoxGeometry(.62, .2, .13), [edge, edge, edge, edge, face, face]]; }
  return new THREE.Mesh(...sign);
}
const built = new Map(); function vehicleOf(d, o) {
  let v = built.get(d.id); if (!v) {
    v = new Vehicle(o.scene, d.kind, 0, 0, 0, ...d.look); v.npc = true; v.tint = '#a58bff'; const man = v.man = person({ ...seatedLook(d.face), fist: true, fine: false }); v.driver.add(man); pose(man, v.pose); settle(man, 1); const t = topper(); d.kind === 'bike' ? (t.scale.setScalar(.55), t.position.set(0, .93, -.93)) : t.position.set(0, d.kind === 'tuk' ? 1.86 : 1.5, d.kind === 'tuk' ? .25 : -.1); v.lean.add(t);
    v.glow = new THREE.Mesh(o.traffic.beams.geometry, o.traffic.beams.material); v.glow.position.set(0, .06, .95); v.glow.scale.setScalar(.85); v.group.add(v.glow); built.set(d.id, v);
  } o.scene.add(v.group); return v;
}
export const plateOf = d => PLATES[plateNo(d.kind === 'car' ? d.look[0] + d.look[1] : d.look[0])];

export class Cab {
  // o: scene, camera, town, world, people, traffic, me, walker, fleet, law, story, popup, seen(x, z), hour(), night(), wet(), room(x, z), begin(api), pass(dt), bubble(who, text, at), fade(on), faded(), blocked(x, y, z), input, open(), rate(trip), coarse
  constructor(o) {
    Object.assign(this, o); this.trip = null; this.v = null; this.drive = null; this.offers = {}; this.t = 0; this.quiet = { hit: p => { if (p > 6) sfx.bump(); }, bump() {} }; this.head = new THREE.Vector3();
    // Seen from outside while climbing in, the player is a standing figure first and a sitting one after.
    const w = this.walker; w.figure = sitting => { const now = sitting ? w.down : w.up, old = sitting ? w.up : w.down; if (now !== w.shown_ || now.parent !== this.scene) { const a = old.userData.joints, b = now.userData.joints; if (w.shown_ && a && b) b.forEach((j, i) => { if (a[i]) { j.q.copy(a[i].q); j.y = a[i].y; } }); w.shown_ = now; old.visible = false; now.visible = true; this.scene.add(now); } return now; };
  }
  aboard() { return this.trip?.phase === 'ride'; }
  horn(v) { const d = hyp(v.x - this.me.body.x, v.z - this.me.body.z); if (d < 60) sfx.traffic(v.kind, 1 - d / 60); }
  why() { return this.law.stars ? 'law' : this.story.busy || this.busy() ? 'busy' : this.me.vehicle ? 'foot' : ''; }
  price(kind, to) { const [a, b] = PRICE[kind], k = this.wet() > .3 || this.night() > .7 ? 1.2 : 1; return Math.round((a + b * byRoad(this.walker, to)) * k / 10) * 10; }
  // Who could come, and from where: a place on the road out of sight, not too far. Asked once each time the list is opened.
  quote() {
    this.offers = {}; const w = this.walker, spots = []; for (const e of EDGES) for (const k of [.3, .5, .7]) for (const back of [0, 1]) { const x = e.x0 + (e.x1 - e.x0) * k, z = e.z0 + (e.z1 - e.z0) * k, d = hyp(x - w.x, z - w.z); if (d < 48 || d > 190) continue; const h = Math.atan2(e.x1 - e.x0, e.z1 - e.z0) + (back ? Math.PI : 0), off = Math.min(LANE, e.half - 1.7); spots.push({ x: x + Math.cos(h) * off, z: z - Math.sin(h) * off, h, d }); }
    spots.sort(() => Math.random() - .5); for (const kind of RIDES) {
      const list = DRIVERS.filter(d => d.kind === kind && !(drops().rated[d.id] < 3)), d = pick(list.length > 1 ? list.filter(q => q.id !== this.last) : list.length ? list : DRIVERS.filter(q => q.kind === kind)), want = { tuk: 95, bike: 85, car: 135 }[kind]; let best = null, n = 0;
      for (const p of spots) { if (this.seen(p.x, p.z) || this.world.hulls(p.x, p.z).some(q => hyp(q.x - p.x, q.z - p.z) < q.r + 3)) continue; const l = plan(p, w).length, off = Math.abs(l - want); if (l > 45 && l < 330 && (!best || off < best.off)) best = { ...p, l, off, d }; if (++n > 26) break; } if (best) this.offers[kind] = { ...best, secs: this.secs(best.l, kind) };
    } return this.offers;
  }
  secs(l, kind) { const n = l / (TOP[kind] * .7) + 3; return Math.max(5, Math.round(n / 5) * 5); }
  // Asked for on the telephone. The driver answers after a moment, on the telephone's own clock.
  book(kind, to) { const q = this.offers[kind], price = this.price(kind, to); if (this.trip || this.why() || !q || save.bank < price) return false; this.drop(); this.trip = { phase: 'seek', t: 0, kind, to, price, d: q.d, from: q, plate: plateOf(q.d), again: 0, dist: byRoad(this.walker, to) }; return true; }
  seek(dt) { const T = this.trip; if (T?.phase !== 'seek' || (T.t += dt) < 2.2) return false; this.set('come'); this.last = T.d.id; const v = this.v = vehicleOf(T.d, this); v.reset(T.from.x, T.from.z, T.from.h); v.away = false; v.man.visible = true; this.drive = new Drive(v, this); this.fetch(); T.all = Math.max(20, this.drive.left); return true; }
  set(phase) { this.trip.phase = phase; this.trip.t = 0; }
  fetch() { const w = this.me.body; this.trip.at = { x: w.x, z: w.z }; this.drive.go(w); }
  // The driver goes home. text: what the player hears about it.
  release(text) { const v = this.v; this.trip = null; if (text) { this.popup(text); sfx.refused(); } if (!v) return; this.gone = { t: 0 }; const far = NODES.filter(n => hyp(n.x - v.x, n.z - v.z) > 90), n = far.length ? pick(far) : NODES[0]; this.drive.go({ x: n.x + 12, z: n.z + 12 }); }
  drop() { if (this.v) { this.v.group.removeFromParent(); swing(this.v, 0, 1); } this.v = this.drive = this.gone = null; }
  clear() { this.trip = null; this.toRate = null; this.drop(); const w = this.walker; if (!this.me.vehicle) w.down.removeFromParent(); }
  cancel() { const p = this.trip?.phase; if (!p || p === 'ride') return false; if (p === 'seek') { this.trip = null; this.popup(W.dropped2); } else this.release(W.dropped2); return true; }
  say(kind, bike) { const v = this.v, T = this.trip; if (!v) return; const l = LINES[kind === 'hello' && bike ? 'helloBike' : kind], at = pick(l.filter(x => x !== this.said)) ?? l[0]; this.said = at; this.bubble(v, two(at), () => this.head.set(v.x + Math.sin(v.h) * (v.driver?.position.z ?? 0), HIGH[T?.kind ?? v.kind], v.z + Math.cos(v.h) * (v.driver?.position.z ?? 0))); return 1.6 + two(at).length * .055; }
  get eta() { return this.drive ? this.secs(this.drive.left, this.trip.kind) : this.trip?.from.secs ?? 0; }
  get name() { return two(this.trip.d.name); }
  get card() {
    const T = this.trip; if (!T || T.phase === 'ride' || T.phase === 'seek') return null; const d = T.d, come = T.phase === 'come';
    return { who: this.name, trait: come ? W.inn(W.secs(this.eta)) : W.here, where: `${two(d.colour)} ${W.kinds[T.kind]} · ${T.plate}`, mood: come ? 100 * (1 - this.drive.left / T.all) : 100 };
  }
  // The vehicle that waits for the player, so that the way to it is shown.
  get spot() { return this.trip?.phase === 'wait' ? this.v : null; }
  // Within reach of the vehicle that waits.
  option(w) { const T = this.trip, v = this.v; if (!T || !v || T.phase !== 'wait' && !(T.phase === 'come' && Math.abs(v.speed) < .5 && this.drive.left < 4)) return null; const k = Math.min(...v.circles.map(c => hyp(v.x + Math.sin(v.h) * c - w.x, v.z + Math.cos(v.h) * c - w.z) - v.r)); return k < 2.6 ? { text: W.getIn[T.kind], run: () => this.begin(this.ride()) } : null; }

  // ---- while the player walks about
  tick(dt) {
    this.t += dt; if (this.seek(dt)) sfx.taken(); /* the telephone may be put away before anybody answers */ if (this.toRate && (this.toRate.t -= dt) <= 0) { const r = this.toRate; this.toRate = null; if (this.open() && !this.me.vehicle && !this.law.stars && !this.story.busy) this.rate(r); } const v = this.v, D = this.drive; if (!v) return; v.glow.visible = this.night() > .1; const w = this.me.body, T = this.trip;
    if (this.gone) { const g = this.gone; g.t += dt; D.tick(dt, TOP[v.kind]); const d = hyp(v.x - w.x, v.z - w.z); if (g.t > 60 || d > 130 || d > 42 && !this.seen(v.x, v.z) || D.left < 2 && d > 25) this.drop(); return; }
    if (!T || T.phase === 'ride') return; T.t += dt; if (this.story.busy) return this.release(); if (this.law.stars) return this.release(W.scared); const d = hyp(v.x - w.x, v.z - w.z);
    if (T.phase === 'come') {
      if (hyp(w.x - T.at.x, w.z - T.at.z) > 14) this.fetch(); D.tick(dt, TOP[T.kind] * (this.wet() > .3 ? .85 : 1)); T.total = (T.total ?? 0) + dt;
      if (D.left < 1.6 && Math.abs(v.speed) < .35 || d < 7 && Math.abs(v.speed) < .3 && D.left < 9) { this.set('wait'); sfx.traffic(v.kind, .8); this.popup(W.here); this.say('come'); }
      // Held up somewhere for too long: on from a place nearer, when nobody sees it.
      else if (T.total > 75 && !T.moved && d > 40 && !this.seen(v.x, v.z)) { T.moved = true; const s = Math.max(D.s, D.end - 55); for (let k = 0; k < 40; k += 4) { const p = D.at(s - k); if (s - k > D.s && !this.seen(p.x, p.z) && D.free(p)) { v.reset(p.x, p.z, p.h); D.s = s - k; break; } } } else if (T.total > 190) this.release(W.lost);
    } else {
      D.tick(dt, 0, true); if (d > 17) { if ((T.off = (T.off ?? 0) + dt) > 2.5) { if (++T.again > 3) return this.release(W.left(this.name)); this.set('come'); T.off = 0; T.all = 60; this.fetch(); } } else T.off = 0;
      if (T.t > 24 && !T.told) { T.told = true; sfx.traffic(v.kind, .7); this.popup(W.waits(this.name)); } if (T.t > 55) this.release(W.left(this.name));
    }
  }

  // ---- on board. The game hands over the picture and the keys, as on the bus.
  ride() {
    const T = this.trip, v = this.v, D = this.drive, w = this.walker, me = this, host = $('sport'), rig = { yaw: .5, pitch: 0, view: 'out', d: 7, p: new THREE.Vector3(), l: new THREE.Vector3(), cut: true }; T.phase = 'ride'; let step = 'walk', go = new Boarding(v, w, this.room, false, true, this.sideOf(w)), leave = () => {}, t = 0, talk = 5, over = false, asleep = 0, stopping = false, seated = false, wait = 0, asked = false; w.shown_ = null; w.down.removeFromParent();
    const start = D.end; host.classList.add('bus', 'cab'); board.open({ us: W.rideTo, them: W.rideLeft, leave: W.skip }); board.score(T.to.name, metres(T.dist));
    const sit = () => { seated = true; w.up.visible = false; w.up.position.set(w.x, w.y, w.z); const d = w.down; d.removeFromParent(); d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); guestSeat(v).add(d); pose(d, guestPose(v)); settle(d, 1); d.visible = rig.view !== 'eyes'; };
    const depart = () => { step = 'ride'; D.go(T.to); T.all = Math.max(10, D.left); talk = this.say('hello', T.kind === 'bike') + 5; };
    const arrive = kind => { hush(); step = 'pay'; wait = this.say(kind) * .6; board.keys('', ''); }, done = () => clamp(1 - D.left / T.all, 0, 1);
    const pay = () => { const n = Math.min(save.bank, stopping && D.left > 12 ? Math.max(30, Math.round(T.price * Math.max(.4, done()) / 10) * 10) : T.price); save.bank -= n; T.paid = n; store(); sfx.pay(); board.big(W.paid(this.name, rupees(n))); };
    const out = () => { step = 'out'; seated = false; rig.view = 'out'; const d = w.down; d.removeFromParent(); w.shown_ = d; me.scene.add(d); d.visible = true; go = new Boarding(v, w, me.room, true, true, 1); if (!go.ok) { swing(v, 0, 1); go = null; } };
    const end = () => { d2(); over = true; }, d2 = () => { w.down.removeFromParent(); w.up.visible = true; };
    const choose = () => { asked = true; board.pick(W.ask, `${T.to.name} · ${metres(Math.max(10, D.left))}`, [[W.go, () => { asked = false; }], [W.off2, () => { asked = false; halt(); }], [W.skip2, () => { asked = false; api.quit(); }]]); }, halt = () => { if (step !== 'ride' || stopping) return; stopping = true; const was = D.end; D.pull(); if (D.end !== was) this.say('stop'); }, hush = () => { asked = false; $('spPick').hidden = true; };
    const place = () => { const p = go?.stand ?? { x: v.x + Math.cos(v.h) * (v.r + 1), z: v.z - Math.sin(v.h) * (v.r + 1) }; return p; };
    const api = {
      cab: true, trip: T, get step() { return step; }, get view() { return rig.view; }, set onLeave(f) { leave = f; }, get focus() { return { x: v.x, z: v.z }; }, get motor() { return { speed: Math.abs(v.speed), throttle: .5, base: v.eng }; },
      // Where the player stands in the village meanwhile: on the pavement beside the vehicle, so that a saved game starts there.
      get at() { if (step === 'walk') return { x: w.x, z: w.z, h: w.h }; const p = step === 'ride' ? { x: v.x + Math.cos(v.h) * 3.2, z: v.z - Math.sin(v.h) * 3.2 } : place(); return { x: p.x, z: p.z, h: v.h }; },
      press(k) { if (asked) { if (k === 'a') (document.activeElement?.closest('#spPick button') ?? document.querySelector('#spPick button'))?.click(); return; } if (k === 'a') halt(); else if (k === 'b' && step === 'ride') { rig.view = rig.view === 'out' ? 'eyes' : 'out'; rig.cut = true; w.down.visible = rig.view !== 'eyes'; } },
      key: c => c === 'KeyC' ? 'b' : null, back() { if (asked) hush(); else if (step === 'ride' && !asleep) choose(); return true; }, quit() { if (step !== 'ride' || asleep || D.left < 14) return; hush(); asleep = 1; me.fade(true); },
      tick(dt) {
        if (over) return leave(); t += dt; rig.yaw -= me.input.lookX * .0052; rig.pitch = clamp(rig.pitch + me.input.lookY * .0035, -.35, .75); me.input.lookX = me.input.lookY = 0; v.glow.visible = me.night() > .1;
        if (step === 'walk') { D.tick(dt, 0, true); if (go.approach(dt, me.world)) { step = 'door'; w.vx = w.vz = w.speed = 0; } } else if (step === 'door') { D.tick(dt, 0, true); w.idle += dt; if (go.update(dt, n => sfx[n]?.())) { sit(); wait = .5; step = 'settle'; } }
        else if (step === 'settle') { D.tick(dt, 0, true); if ((wait -= dt) < 0) depart(); }
        else if (step === 'ride') {
          if (asleep === 1 && me.faded()) { asleep = 2; const p = D.at(D.end, true), s = D.left / TOP[T.kind]; me.traffic.clear(p.x, p.z, 16); v.reset(p.x, p.z, p.h); D.s = D.end; for (let n = 0; n < s; n++) me.pass(1); rig.cut = true; wait = .4; }
          if (asleep === 2) { D.tick(dt, 0, true); if ((wait -= dt) < 0) { me.fade(false); asleep = 0; arrive('there'); } }
          else { D.tick(dt, asleep ? 4 : TOP[T.kind] * (me.wet() > .3 ? .85 : 1)); if (D.left < 1.6 && Math.abs(v.speed) < .35 || t > 260) arrive(stopping ? 'stop' : 'there'); else if ((talk -= dt) < 0 && !stopping && D.left > 40) talk = me.say(me.wet() > .3 && Math.random() < .5 ? 'rain' : me.night() > .7 && Math.random() < .5 ? 'night' : 'chat') + 9 + Math.random() * 6; }
          board.score(T.to.name, metres(Math.max(0, start && D.left)));
        } else if (step === 'pay') { D.tick(dt, 0, true); if ((wait -= dt) < 0) { pay(); out(); } }
        else if (step === 'out') { D.tick(dt, 0, true); w.idle += dt; if (!go || go.update(dt, n => sfx[n]?.())) { const p = place(); w.x = p.x; w.z = p.z; me.say('bye'); end(); } }
        const riding = step === 'ride' && !asleep; board.keys(riding && !stopping ? W.stop : '', riding ? W.view : ''); board.note(riding ? stopping ? W.stopping : me.coarse ? `${this.trip.d.name[save.lang === 'en' ? 1 : 0]} · ${rupees(T.price)}` : W.keys : `${two(T.d.name)} · ${rupees(T.price)}`); $('spLeave').hidden = !riding || D.left < 14;
      },
      place(camera, dt, portrait) {
        const s = Math.sin(v.h), c = Math.cos(v.h), snap = rig.cut || dt === 0; rig.cut = false; let fov = portrait ? 70 : 56, near = .25;
        if (rig.view === 'eyes' && seated) {
          if (snap) rig.yaw = v.kind === 'bike' ? .2 : .25; const q = guestSeat(v); q.updateWorldMatrix(true, false); rig.p.set(v.kind === 'bike' ? .22 : 0, v.kind === 'car' ? .62 : .74, .06); q.localToWorld(rig.p); const a = v.h + clamp(wrap(rig.yaw), -2.4, 2.4), f = Math.cos(rig.pitch); camera.position.copy(rig.p); rig.l.set(rig.p.x + Math.sin(a) * f, rig.p.y - Math.sin(rig.pitch) - .04, rig.p.z + Math.cos(a) * f); near = .06; fov = portrait ? 74 : 62;
        } else {
          // Behind the vehicle; from the left while somebody gets in or out.
          const door = step !== 'ride', want = door ? 2.25 : Math.PI - .34; if (snap && !rig.set) { rig.set = true; rig.yaw = want; } if (rig.was !== door) { rig.was = door; rig.turn = 1.6; } if (rig.turn > 0) { rig.turn -= dt; rig.yaw += wrap(want - rig.yaw) * ease(3, dt); }
          rig.head = snap || rig.head == null ? v.h : rig.head + wrap(v.h - rig.head) * ease(3.4, dt); const a = rig.head + rig.yaw, D0 = (door ? 4.6 : T.kind === 'bike' ? 5.4 : 6.6) * (portrait ? 1.25 : 1), up = (door ? 1.7 : 2.5) + rig.pitch * 4.5; let k = 1; for (let q = .25; q <= 1; q += .08) if (me.shut(v.x + Math.sin(a) * D0 * q, 1.2 + (up - 1.2) * q, v.z + Math.cos(a) * D0 * q)) { k = Math.max(.3, q - .1); break; }
          rig.k = snap || rig.k == null ? k : rig.k + (k - rig.k) * ease(k < rig.k ? 14 : 2.5, dt); camera.position.set(v.x + Math.sin(a) * D0 * rig.k, Math.max(.5, v.y + 1.2 + (up - 1.2) * rig.k), v.z + Math.cos(a) * D0 * rig.k); rig.l.set(v.x + (door ? c * .5 : s * 1.2), v.y + (door ? .95 : 1.25), v.z + (door ? -s * .5 : c * 1.2));
        }
        camera.up.set(0, 1, 0); camera.lookAt(rig.l); if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
      },
      close() {
        const p = api.at; hush(); d2(); swing(v, 0, 1); w.kind = ''; w.mix = 0; w.shown_ = null; me.camera.near = .25; me.camera.updateProjectionMatrix(); host.classList.remove('bus', 'cab'); $('spLeave').hidden = false; me.fade(false); if (over) { me.toRate = { t: 1.3, d: T.d, to: T.to, paid: T.paid }; me.release(); me.gone.t = 0; } else { me.trip = null; me.drop(); }
        return p;
      },
    }; return api;
  }
  // Walls and tree trunks are in the way of the picture.
  shut(x, y, z) { return this.blocked(x, y, z) || this.town.near(x, z).posts.some(p => p.r > .22 && p.r < 2 && hyp(p.x - x, p.z - z) < p.r + .45); }
  sideOf(w) { const v = this.v; return (w.x - v.x) * Math.cos(v.h) - (w.z - v.z) * Math.sin(v.h) < 0 ? -1 : 1; }
  // Head lamps while the player rides behind them, and a roof against the rain.
  beam(lamp, night) { if (!this.aboard() || !(night > .2)) return; const v = this.v, s = Math.sin(v.h), c = Math.cos(v.h), n = Math.max(...v.circles) + .5; lamp.position.set(v.x + s * n, 1, v.z + c * n); lamp.target.position.set(v.x + s * 18, 0, v.z + c * 18); lamp.angle = .5; lamp.intensity = night * 62; }
  roof(r) { if (!this.aboard() || this.v.kind === 'bike') return; const v = this.v, s = Math.abs(Math.sin(v.h)), c = Math.abs(Math.cos(v.h)), l = v.kind === 'car' ? 1.3 : 1.05, b = v.kind === 'car' ? .75 : .68; r.set(v.x, v.z, s * l + c * b, c * l + s * b); }
  // A lower rating than three stars, and this driver does not come again.
  rated(d, n, tip) { drops().rated[d.id] = n; if (tip) { save.bank -= Math.min(save.bank, tip); sfx.pay(); } store(); }
}
void placeAt;
