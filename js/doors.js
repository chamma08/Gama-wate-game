// Doors that open, and the way a person gets into and out of every kind of vehicle.
import * as THREE from 'three';
import { Builder, M, gloss, pack } from './builder.js';
import { tinted } from './machines.js';
import { pose, settle, reach } from './models.js';

// The driver's door, on the right: rear edge, front edge (where it hangs), sill, window sill, half the width of the body, top of the glass.
const DOORS = { saloon: [-.32, .83, .33, .915, .81, 1.42], hatch: [-.32, .765, .33, .895, .735, 1.44], van: [.3, .92, .33, 1.07, .84, 1.9], lorry: [1.18, 2.38, .96, 1.35, 1.02, 2.0], bus: [2.73, 3.72, 1.02, 1.37, 1.2, 2.18] };
// The passenger's door, on the left: the front one of a car, and the sliding one of a van.
const SLIDE = [-.82, .28, .36, 1.07, .84, 1.9], OPEN = 1.12;
const specOf = (v, side = -1) => v.kind === 'bus' || v.kind === 'lorry' ? side < 0 ? DOORS[v.kind] : null : v.kind === 'van' && side > 0 ? SLIDE : DOORS[v.kind === 'car' ? v.style ?? 'saloon' : v.kind];

// Cut the triangles of a mesh along three planes. What lies inside moves to the door.
function cut(mesh, [z0, z1, y0, belt, W, top], glass, m) {
  const g = mesh.geometry, names = Object.keys(g.attributes), size = names.map(n => g.attributes[n].itemSize), P = g.attributes.position, N = g.attributes.normal, stay = names.map(() => []), go = names.map(() => []);
  const vertex = i => names.map((n, k) => Array.from({ length: size[k] }, (_, q) => g.attributes[n].getComponent(i, q))), at = names.indexOf('position'), mix = (a, b, t) => a.map((v, k) => v.map((x, q) => names[k] === 'm' ? x : x + (b[k][q] - x) * t));
  const planes = [p => p[2] - z0, p => z1 - p[2], p => p[1] - y0, p => top - p[1]], fan = (list, poly) => { for (let i = 1; i < poly.length - 1; i++) for (const v of [poly[0], poly[i], poly[i + 1]]) v.forEach((x, k) => list[k].push(...x)); };
  const split = (poly, f) => { const a = [], b = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], d = f(p[at]), e = f(q[at]); (d >= 0 ? a : b).push(p); if (d >= 0 !== e >= 0) { const m = mix(p, q, d / (d - e)); a.push(m); b.push(m); } }); return [a, b]; };
  const whole = []; // triangles that stay as they are
  for (let i = 0; i < P.count; i += 3) {
    const x = Math.max(m * P.getX(i), m * P.getX(i + 1), m * P.getX(i + 2)), y = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, nx = m * (N.getX(i) + N.getX(i + 1) + N.getX(i + 2)) / 3, dark = g.attributes.color.getX(i) + g.attributes.color.getY(i) < .06;
    // Only the outer skin: below the window everything at the side, above it only glass and its rubber.
    if (x > -W + (y > belt ? .32 : .09) || y > belt + .02 && !glass && !dark || y > belt && nx > -.45) { whole.push(i); continue; } const zs = [P.getZ(i), P.getZ(i + 1), P.getZ(i + 2)], ys = [P.getY(i), P.getY(i + 1), P.getY(i + 2)]; if (Math.max(...zs) < z0 || Math.min(...zs) > z1 || Math.max(...ys) < y0 || Math.min(...ys) > top) { whole.push(i); continue; } let poly = [vertex(i), vertex(i + 1), vertex(i + 2)]; for (const f of planes) { const [a, b] = split(poly, f); if (b.length > 2) fan(stay, b); poly = a; if (a.length < 3) break; } if (poly.length > 2) fan(go, poly);
  }
  const kept = names.map((n, k) => { const A = g.attributes[n], a = A.array, w = size[k], l = new a.constructor((whole.length * 3 + stay[k].length / w) * w), b = new THREE.BufferAttribute(l, w, A.normalized); if (A.gpuType) b.gpuType = A.gpuType; whole.forEach((i, j) => { for (let q = 0; q < 3 * w; q++) l[j * 3 * w + q] = a[i * w + q]; }); for (let i = 0; i < stay[k].length / w; i++) for (let q = 0; q < w; q++) b.setComponent(whole.length * 3 + i, q, stay[k][i * w + q]); return b; });
  const make = l => { const o = new THREE.BufferGeometry(); names.forEach((n, k) => o.setAttribute(n, new THREE.Float32BufferAttribute(l[k], size[k]))); return pack(o); }; g.dispose(); const rest = new THREE.BufferGeometry(); names.forEach((n, k) => rest.setAttribute(n, kept[k])); mesh.geometry = rest; return make(go);
}
// Turn a vehicle's painted-on door into a real one, with a lining, and a dark space behind it.
function hinge(v, side = -1) {
  const s = specOf(v, side), n = -side; if (!s) return null; const [z0, z1, y0, belt, W] = s, body = v.lean.children.find(o => o.isMesh && o.material === gloss), pane = v.lean.children.find(o => o.isMesh && o.material === tinted), door = new THREE.Group(); door.position.set(side * W, 0, z1);
  const skin = cut(body, s, false, n).translate(-side * W, 0, -z1), m = new THREE.Mesh(skin, gloss); m.castShadow = true; m.receiveShadow = body.receiveShadow; door.add(m); if (pane) { const g = cut(pane, s, true, n).translate(-side * W, 0, -z1); door.add(new THREE.Mesh(g, tinted)); }
  const l = z1 - z0, h = belt - y0, b = new Builder(M.plain), o = { m: M.matte, shade: 0 }; b.box(n * .05, y0 + .02, -l / 2, .02, h - .03, l - .03, '#34373b', o).box(n * .03, y0 + .01, -l + .012, .05, h - .02, .02, '#26282b', o).box(n * .03, y0 + .01, -.012, .05, h - .02, .02, '#26282b', o).box(n * .03, y0, -l / 2, .06, .02, l - .02, '#26282b', o).box(n * .035, belt - .035, -l / 2, .05, .03, l - .02, '#1c1c1f', o).box(n * .075, y0 + h * .52, -l / 2, .04, .05, l * .5, '#4a4e53', o).box(n * .075, y0 + h * .3, -l * .45, .03, .07, .16, '#1c1c1f', o).box(n * .072, y0 + .05, -l * .5, .03, h * .2, l * .7, '#2a2c2f', o); const lining = new THREE.Mesh(b.geometry(), gloss); lining.receiveShadow = true; door.add(lining); lining.userData.within = side;
  // The space inside: floor, far side, seat base, pedals. Drawn from within.
  const wide = v.kind === 'bus' || v.kind === 'lorry', q = new Builder(M.plain), a = z0 - .12, z = z1 + .1, X = W - .09, dark = '#2b2c2f', mid = wide ? 0 : side * (X / 2 - .02), w = wide ? X * 2 : X + .04; q.box(mid, y0 - .02, (a + z) / 2, w, .03, z - a, '#232427', o).box(wide ? n * (X - .02) : n * .03, y0, (a + z) / 2, .02, h - .04, z - a, dark, o).box(mid, y0, a, w, h - .06, .02, dark, o).box(mid, y0, z, w, h - .06, .02, '#1c1d1f', o); const p = side > 0 ? guestSeat(v).position : v.driver.position; q.round(p.x, y0 + .02, p.z - .02, .46, Math.max(.06, p.y - y0 - .02), .46, .05, '#4a4038', o); if (side < 0) for (const k of [-.1, .04]) q.box(p.x + k, y0 + .06, z - .06, .07, .09, .02, '#6c7074', o); const tub = new THREE.Mesh(q.geometry(), gloss); tub.receiveShadow = true; tub.userData.within = 0; tub.userData.wide = [X, W]; v.lean.add(tub, door); return door;
}
export function swing(v, k, side = -1) {
  if (side < 0) { const d = v.door ??= hinge(v); if (d) d.rotation.y = OPEN * k; return; }
  const d = v.door2 ??= hinge(v, 1); if (!d) return; if (v.kind !== 'van') { d.rotation.y = -OPEN * k; return; } const s = SLIDE; d.position.set(s[4] + .075 * Math.min(1, k * 6), 0, s[1] - (s[1] - s[0] + .02) * Math.max(0, (k - .1) / .9));
}
export const hasDoor = (v, side = -1) => !!specOf(v, side);
// Both doors, before a crash bends the body they are cut from.
export function fitDoors(v) { if (hasDoor(v)) v.door ??= hinge(v); if (hasDoor(v, 1)) v.door2 ??= hinge(v, 1); }
// Where a passenger sits. In a van that is behind the sliding door.
export function guestSeat(v) { if (v.kind !== 'van') return v.seat; if (!v.bench) { v.bench = new THREE.Group(); v.bench.position.set(.4, .74, -.36); v.lean.add(v.bench); } return v.bench; }
export const guestPose = v => v.kind === 'car' ? 'guest' : v.kind === 'bike' ? 'pillion' : 'sit';

const smooth = k => k * k * (3 - 2 * k), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), part = (t, a, b) => smooth(clamp((t - a) / (b - a))), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k, dt) => 1 - Math.exp(-k * dt), hand = new THREE.Vector3();
// Where a point beside the vehicle is in the world.
const place = (v, x, z) => { const s = Math.sin(v.h), c = Math.cos(v.h); return { x: v.x + c * x + s * z, z: v.z - s * x + c * z }; };
// The points somebody passes: beside the door, then the seat. side: -1 right, 1 left.
function marks(v, side, guest) {
  const p = guest ? guestSeat(v).position : v.driver.position, s = specOf(v, side); if (s) { const [z0, z1, , , W] = s; if (guest && v.kind === 'van') return { by: [W + .5, z1 - .3], back: [W + .56, z1 - .36], sill: [W + .26, z1 - .5], turn: -Math.PI / 2 }; return { by: [side * (W + .5), z0 - .02], back: [side * (W + .72), z0 - .3], sill: [side * (W + .3), Math.min(p.z + .12, s[1] - .3)], turn: -side * Math.PI / 2 }; }
  if (guest && v.kind === 'tuk') return { by: [side * 1.04, -.12], back: null, sill: [side * .6, -.3], turn: -side * Math.PI / 2 };
  const x = v.kind === 'tuk' ? 1.02 : v.kind === 'tractor' ? 1.25 : .56; return { by: [side * x, p.z + (v.kind === 'tuk' ? .16 : v.kind === 'tractor' ? .35 : .12)], back: null, sill: [side * (x * .62), p.z + .1], turn: -side * Math.PI / 2 };
}
export class Boarding {
  // free(x, z): may somebody stand there? out: getting out instead of in. guest: a passenger, who comes from the left; side: where they would rather be.
  constructor(v, w, free, out, guest = false, side = 1) {
    this.v = v; this.w = w; this.out = out; this.t = 0; this.walk = 0; const s = Math.sin(v.h), c = Math.cos(v.h), near = ((w.x - v.x) * c - (w.z - v.z) * s) > 0 ? 1 : -1, ok = m => { const q = place(v, ...(m.back ?? m.by)), r = place(v, ...m.by); return free(q.x, q.z) && free(r.x, r.z); };
    this.guest = guest; this.door = hasDoor(v, guest ? 1 : -1); this.side = this.door ? guest ? 1 : -1 : guest ? side : out ? 1 : near; this.m = marks(v, this.side, guest); this.ok = ok(this.m); if (!this.ok && !this.door) { this.side = -this.side; this.m = marks(v, this.side, guest); this.ok = ok(this.m); } this.time = this.door ? guest ? 2.5 : 1.75 : guest ? 1.35 : v.kind === 'tractor' ? 1.05 : .95; if (this.door && this.ok) swing(v, 0, this.side);
    this.stand = place(v, ...this.m.by); // round the vehicle to the right side of it, without walking through
    this.way = []; if (!out && this.ok) { const lx = (w.x - v.x) * c - (w.z - v.z) * s, lz = (w.x - v.x) * s + (w.z - v.z) * c, R = v.r + .55, L = Math.max(...v.circles) + v.r + .55, B = Math.min(...v.circles) - v.r - .55; if (Math.sign(lx || 1) !== this.side && Math.abs(lx) > .1 || Math.abs(lx) < v.r) { const e = Math.abs(lz - L) + Math.abs(this.m.by[1] - L) < Math.abs(lz - B) + Math.abs(this.m.by[1] - B) ? L : B; if (Math.abs(lx) >= v.r * .9) this.way.push(place(v, Math.sign(lx) * R, e)); this.way.push(place(v, this.side * R, e)); } this.way.push(place(v, this.side * (v.r + .5), this.m.by[1]), this.stand); }
  }
  // Walk to the door. True once standing there.
  approach(dt, world) {
    const w = this.w, p = this.way[0]; this.walk += dt; if (!p) return true; const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz), last = this.way.length === 1; if (d < (last ? .16 : .5)) { this.way.shift(); return !this.way.length; } if (this.walk > 5.5) { this.way = []; return true; }
    const l = this.way.reduce((a, q, i) => a + (i ? Math.hypot(q.x - this.way[i - 1].x, q.z - this.way[i - 1].z) : d), 0), top = last ? Math.min(1, d * 2 + .15) : 1; this.foot = w.update(dt, dx / d * top, dz / d * top, l > 2.6, false, world); if (this.held?.x === Math.round(w.x * 20) && this.held?.z === Math.round(w.z * 20)) { if ((this.stuck = (this.stuck ?? 0) + dt) > .5) { this.way = []; return true; } } else this.stuck = 0; this.held = { x: Math.round(w.x * 20), z: Math.round(w.z * 20) }; return false;
  }
  // One moment of opening the door, turning and sitting down. True when it is over. sound(name) is called on the way.
  update(dt, sound) {
    const { v, w, m, out, side } = this; this.t += dt; const T = Math.min(1, this.t / this.time), k = out ? 1 - T : T, seat = this.guest ? guestSeat(v) : v.driver, sat = this.guest ? guestPose(v) : v.pose, low = this.guest && v.kind === 'tuk', down = this.door ? .6 : low ? .5 : .42, up = this.guest ? w.figure(k > down) : w.up, p = seat.position, floor = this.floor ??= w.y; this.from ??= { x: w.x, z: w.z, h: w.h };
    let x, z, y = floor - v.y, h, name = 'idle', grab = null, i = side > 0 ? 1 : 0; const lerp = (a, b, q) => a + (b - a) * q;
    if (this.door) {
      // Handle, pull, step back, in past the door, sit, pull it shut
      const pull = part(k, .1, .36), step = part(k, .32, .54), sit = part(k, .52, .8), shut = part(k, .8, .97); swing(v, pull * (1 - shut), side); const a = m.by, b = m.back, c = m.sill, q = part(k, .1, .3) * (1 - part(k, .3, .42)); x = lerp(lerp(a[0], b[0], q), c[0], step); z = lerp(lerp(a[1], b[1], q), c[1], step); h = lerp(m.turn, -side * .35, part(k, .34, .58)); const high = p.y > .95;
      x = lerp(x, p.x, sit); z = lerp(z, p.z, sit); y = lerp(y, p.y, high ? part(k, .5, .74) : sit); h = lerp(h, 0, sit); if (high && k > .46 && k < .66) name = 'walk'; if (k > .6) name = sat; else if (k > .32 && k < .52) name = 'walk';
      const S = specOf(v, side), open = pull * (1 - shut), swung = OPEN * open, L = S[1] - S[0] - .12; if (side > 0 && v.kind === 'van') { if (k < .34 || k > .8) grab = [S[4] + (k > .8 ? .02 : .1), S[3] - .15, S[1] - .1 - (S[1] - S[0]) * open]; } else { if (k < .34 || k > .8) grab = [side * (S[4] + Math.sin(swung) * L + .02), Math.min(S[3] - .13, 1.25), S[1] - Math.cos(swung) * L]; if (k > .8) grab = [side * (S[4] + Math.sin(swung) * L * .5 - .09), S[3] - .16, S[1] - Math.cos(swung) * L * .5]; } if (k > .1 && k < .9 && !this.opened) { this.opened = true; sound('open'); } if ((out ? k < .13 : k > .95) && !this.closed) { this.closed = true; sound('door'); }
    } else {
      // Three-wheeler: a hand on the pole, duck and slide in. Two wheels: a hand on the bar and a leg over. Tractor: step up.
      const go = part(k, .25, .85), lift = v.kind === 'tractor' ? part(k, .15, .6) : go; x = lerp(m.by[0], p.x, go); z = lerp(m.by[1], p.z, go); y = low ? lerp(lerp(y, .24, part(k, .24, .42)), p.y, part(k, .46, .68)) : v.kind === 'tractor' || v.kind === 'tuk' ? lerp(y, p.y, lift) : lerp(y, p.y, part(k, .38, .54)) + Math.sin(go * Math.PI) * (v.kind === 'tuk' ? .05 : .1); h = lerp(m.turn, 0, part(k, .1, v.kind === 'bike' || v.kind === 'cycle' ? .4 : .7)); name = k > down ? sat : low && k > .22 ? 'walk' : v.kind === 'tractor' && k > .15 ? 'walk' : 'idle';
      if (k > .06 && k < .6) { if (this.guest) { i = side > 0 ? 0 : 1; grab = v.kind === 'tuk' ? [side * .605, 1.36, -.68] : [side * .1, 1.36, v.driver.position.z - .1]; } else if (v.kind === 'tuk') grab = [this.side * .57, 1.32, .66]; else if (v.kind === 'tractor') grab = [this.side * .3, 1.5, p.z + .55]; else { grab = [this.side * .3, v.kind === 'cycle' ? 1.02 : 1.04, p.z + .56]; } } if (k > .3 && !this.opened) { this.opened = true; sound('sit'); }
    }
    const s = Math.sin(v.h), c = Math.cos(v.h); let X = v.x + c * x + s * z, Z = v.z - s * x + c * z, H = v.h + h; if (!out && k < .1) { const q = k / .1; X = lerp(this.from.x, X, q); Z = lerp(this.from.z, Z, q); H = this.from.h + wrap(H - this.from.h) * q; }
    up.visible = true; up.position.set(X, v.y + y, Z); up.rotation.set(0, H, 0, 'YXZ'); pose(up, name, name === 'walk' ? this.t * 9 : w.idle, 0);
    const { torso, legs, hips } = up.userData; if (this.door || v.kind === 'tuk') { const duck = low ? part(k, .2, .42) * (1 - part(k, .6, .9)) : Math.sin(part(k, .45, .85) * Math.PI); torso.rotation.x += duck * (p.y > .95 ? .25 : low ? .95 : .5); hips.rotation.z += duck * .12 * -side; }
    if (v.kind === 'bike' || v.kind === 'cycle') { const o = Math.sin(part(k, .22, .8) * Math.PI), l = legs[this.side > 0 ? 0 : 1]; l.a.rotation.set(l.a.rotation.x * (1 - o) + .55 * o, 0, (this.side > 0 ? -1 : 1) * o * 1.15); l.k.rotation.x = l.k.rotation.x * (1 - o) + .5 * o; torso.rotation.x += o * .3; }
    settle(up, ease(13, dt)); if (grab) { up.updateMatrixWorld(true); hand.set(grab[0], grab[1], grab[2]); v.lean.localToWorld(hand); hips.worldToLocal(hand); if (hand.length() < 1.05) reach(up, i, hand); }
    w.kind = 'climb'; return T >= 1;
  }
}
