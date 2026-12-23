// Hens, crows, egrets and peacocks. They peck about in flocks, scatter from feet and wheels, and fly.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { KIND, grow, dye, trimmings, made } from './animals.js';
import { strip } from './species.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// shank colour, wing colours, folded wing [x, y, z, length, depth], half span, legs [x, ankle, forward, thickness], tail
const LOOK = {
  hen: { hen: ['#a9632f', '#6d3a1c'], blackhen: ['#2d2826', '#171515'], whitehen: ['#efe7d8', '#cfc2aa'], leg: '#d3a02f', fold: [.066, .235, -.03, .2, .06], span: .24, walk: .55, run: 2.6, step: 13 },
  rooster: { rooster: ['#a5481a', '#12352c'], leg: '#cf9a30', fold: [.074, .305, -.04, .22, .068], span: .28, walk: .55, run: 2.8, step: 11 },
  crow: { crow: ['#15161a', '#0b0c10'], leg: '#141414', fold: [.045, .19, -.04, .24, .046], span: .4, walk: .5, run: 1.2, step: 15 },
  egret: { egret: ['#f6f4ee', '#e6e2d6'], leg: '#1c1a18', fold: [.047, .425, -.06, .25, .052], span: .5, walk: .35, run: 1.6, step: 7 },
  peacock: { peacock: ['#8c7a5a', '#5b3b22'], leg: '#8d8372', fold: [.098, .475, -.08, .32, .08], span: .5, walk: .5, run: 3, step: 6 },
};
const EYE = [['#8a5a22', .046, .06], ['#c48a35', .038, .05], ['#1f9a8a', .029, .036], ['#12329a', .018, .022]];

function parts(kind, coat) {
  const K = KIND[kind], L = LOOK[kind], [top, tip] = L[coat], out = {}, half = Math.max(.012, K.tall * .035), paint = kind === 'crow' || kind === 'rooster' || kind === 'peacock' ? M.paint : M.plain, P = new Builder(M.plain);
  // Folded wings and the closed tail
  const [fx, fy, fz, fl, fd] = L.fold, bar = t => t < .55 ? top : tip; for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const u = k / 6, y = fy + fd * (.55 - u * 1.15), x = fx * (1 - .22 * (u - .4) ** 2), l = fl * (1 - u * .28); strip(P, [[s * x * .82, y + .004, fz + fl * .42], [s * (x + .004), y, fz + fl * .12], [s * x * .9, y - .01, fz - l * .32], [s * x * .42, y - .006, fz - l * .72]], t => fd * .24 * Math.sin(Math.PI * Math.min(1, .3 + t * .62)), [s * .35, 1, .1], kind === 'peacock' ? t => (k + Math.floor(t * 9)) % 2 ? '#c9b58c' : '#3f3428' : bar, paint); }
  if (kind === 'hen') for (let k = -3; k <= 3; k++) strip(P, [[k * .006, .3, -.12], [k * .011, .37, -.19], [k * .013, .41 - Math.abs(k) * .012, -.25]], t => .016 * (1 - t * .45), [1, 0, 0], () => k % 2 ? tip : top);
  if (kind === 'rooster') for (let k = -4; k <= 4; k++) { const h = 1 - Math.abs(k) * .09; strip(P, [[k * .005, .36, -.12], [k * .009, .36 + .16 * h, -.19], [k * .013, .36 + .2 * h, -.3], [k * .016, .36 + .13 * h, -.39], [k * .018, .36 + .03 * h, -.43]], t => .017 * (1 - t * .7), [1, 0, .1 * k], t => k % 2 ? '#0f3a30' : '#132622', M.paint); }
  if (kind === 'crow') for (let k = -3; k <= 3; k++) strip(P, [[k * .004, .168, -.12], [k * .011, .16, -.2], [k * .016, .15, -.265 + Math.abs(k) * .008]], t => .012, [1, .1, 0], () => tip, paint);
  if (kind === 'egret') for (let k = -2; k <= 2; k++) strip(P, [[k * .005, .395, -.13], [k * .011, .372, -.2], [k * .015, .35, -.245]], t => .013 * (1 - t * .3), [1, 0, 0], () => top);
  if (kind === 'peacock') { // the train, folded behind it
    const T = out.train = new Builder(M.plain); for (let k = 0; k < 46; k++) { const s = (k % 9 - 4) / 4, l = .35 + (k / 46) * .95, y = .5 + ((k * 7) % 5) * .012 - Math.abs(s) * .05, x = s * (.05 + l * .1), e = [x * 1.5, y - .28 - l * .12, -.2 - l]; strip(T, [[x * .5, y, -.14], [x, y + .02 - l * .1, -.2 - l * .35], [x * 1.3, y - .12 - l * .12, -.2 - l * .72], e], t => .016 + .012 * t, [1, .1 * s, 0], t => t < .3 ? '#1d8f6a' : k % 2 ? '#3c7a3a' : '#5c7f34', M.paint); if (k % 2) for (const [i, [c, w, h]] of EYE.entries()) strip(T, [[e[0], e[1] + .014 + i * .0016 + h * .2, e[2] + h], [e[0], e[1] + .012 + i * .0016, e[2]], [e[0], e[1] + .006 + i * .0016, e[2] - h * .8]], t => w * .62 * Math.sin(Math.PI * (.12 + t * .76)), [1, 0, 0], () => c, M.paint); }
    const F = out.fan = new Builder(M.plain); // and spread
    for (let r = 0; r < 4; r++) { const n = 17 + r * 3, l = .62 + r * .2; for (let k = 0; k < n; k++) { const a = (k / (n - 1) - .5) * (3.5 - r * .06) + (r % 2 ? .06 : 0), X = Math.sin(a), Y = Math.cos(a), at = q => [X * q, Y * q * .96, -.05 - r * .02 - q * q * .1 + .05 * q], n2 = [Y, -X, 0]; strip(F, [at(.04), at(l * .5), at(l * .92), at(l)], t => .012 + .046 * t, n2, t => t < .35 ? '#176a48' : (k + r) % 2 ? '#43702d' : '#2f5c2a'); for (const [i, [c, w, h]] of EYE.entries()) { const m = l - .02, p = q => { const v = at(m + q); v[2] += .006 + i * .003; return v; }; strip(F, [p(-h * .9), p(-h * .4), p(h * .3), p(h)], t => w * 1.05 * Math.sin(Math.PI * (.14 + t * .72)), n2, () => c); } } }
    for (let k = -6; k <= 6; k++) strip(F, [[k * .006, 0, -.03], [Math.sin(k * .2) * .3, Math.cos(k * .2) * .3, -.1]], t => .02 + t * .012, [1, 0, 0], () => '#8a5a34'); }
  out.plumes = P;
  // Open wings, shoulder to wrist and wrist to tip
  for (const [n, s] of [['L', -1], ['R', 1]]) { const w = L.span, A = out['arm' + n] = new Builder(M.plain), H = out['hand' + n] = new Builder(M.plain), c = w * .42; strip(A, [[0, .004, .01], [s * w * .25, .012, .02], [s * w * .48, .004, .03]], () => c * .16, [0, 0, 1], () => top, paint); for (let k = 0; k < 7; k++) strip(A, [[s * w * (.03 + k * .072), .002, .02], [s * w * (.03 + k * .074), 0, -c * .45], [s * w * (.035 + k * .078), -.006, -c * (.92 - k * .02)]], t => w * .05, [1, 0, 0], t => t > .5 ? tip : top, paint);
    strip(H, [[0, .004, .03], [s * w * .2, .004, .025], [s * w * .4, 0, 0]], t => c * .12 * (1 - t * .6), [0, 0, 1], () => top, paint); for (let k = 0; k < 8; k++) { const a = .15 + k * .19, l = c * 1.0 + k * w * .012; strip(H, [[s * w * k * .042, 0, .015], [s * (w * k * .046 + Math.sin(a) * l * .5), .002, .01 - Math.cos(a) * l * .5], [s * (w * k * .048 + Math.sin(a) * l * .85), .006, -Math.cos(a) * l * .85], [s * (w * k * .05 + Math.sin(a) * l), .01, -Math.cos(a) * l]], t => w * .062 * (1 - t ** 3 * .75), [Math.cos(a), 0, s * Math.sin(a)], () => tip, paint); } }
  // Shanks and toes
  for (const [n, s] of [['L', -1], ['R', 1]]) { const b = out['leg' + n] = new Builder(M.plain), T = K.flesh.find(f => f[0] === 'leg' + n), x = T[4], y = T[5], z = T[6], r = half * (kind === 'egret' ? .2 : .34); b.low = true; b.rod([x, y, z], [x, r * 1.4, z + .004], r, L.leg); for (const a of [-.55, 0, .55, Math.PI]) { const l = K.tall * (a > 3 ? .06 : .115) * (kind === 'egret' ? .6 : 1); b.rod([x, r * 1.3, z + .004], [x + Math.sin(a) * l, r * .7, z + .004 + Math.cos(a) * l], r * .82, L.leg); } b.low = false; }
  return Object.fromEntries(Object.entries(out).map(([k, b]) => [k, b.geometry()]));
}

const euler = new THREE.Euler(), at = (K, n) => K.bones.find(b => b[0] === n).slice(2), v3 = (...a) => new THREE.Vector3(...a);
export class Bird {
  constructor(kind, coat) {
    const K = this.K = KIND[kind], G = made(`${kind}${coat}parts`, () => parts(kind, coat)), geo = made(kind + coat, () => dye(kind, made(kind, () => grow(K)), coat)); this.L = LOOK[kind]; this.kind = kind; this.coat = coat; this.group = new THREE.Group(); this.lean = new THREE.Group(); this.group.add(this.lean);
    this.bones = {}; const list = K.bones.map(([n, p, ...q]) => { const b = new THREE.Bone(), o = p ? at(K, p) : [0, 0, 0]; b.position.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]); if (p) this.bones[p].add(b); this.bones[n] = b; return b; });
    this.skin = new THREE.SkinnedMesh(geo, gloss); this.skin.castShadow = this.skin.receiveShadow = true; this.skin.add(list[0]); this.lean.add(this.skin); this.skin.bind(new THREE.Skeleton(list)); this.skin.boundingSphere = new THREE.Sphere(v3(0, K.tall * .5, 0), K.tall * 1.5);
    const put = (g, bone, from = at(K, bone), shade = true) => { const m = new THREE.Mesh(g, gloss); m.position.set(-from[0], -from[1], -from[2]); m.castShadow = shade; this.bones[bone].add(m); return m; };
    put(made(`${kind}${coat}bits`, () => trimmings(kind, coat))[0], 'head', undefined, false); this.plumes = put(G.plumes, 'body'); put(G.legL, 'legL', undefined, false); put(G.legR, 'legR', undefined, false); if (G.train) { this.train = put(G.train, 'body'); this.fan = put(G.fan, 'body', [0, -.03, .16]); this.fan.visible = false; }
    this.wings = {}; const [fx, fy] = this.L.fold, base = at(K, 'body'); for (const [n, s] of [['L', -1], ['R', 1]]) { const arm = new THREE.Mesh(G['arm' + n], gloss), hand = new THREE.Mesh(G['hand' + n], gloss); arm.position.set(s * fx * .7, fy + .02 - base[1], .03); hand.position.set(s * this.L.span * .48, 0, 0); arm.add(hand); arm.castShadow = hand.castShadow = true; this.bones.body.add(arm); arm.visible = false; this.wings[n] = [arm, hand]; }
    this.now = Object.fromEntries(K.bones.map(b => [b[0], [0, 0, 0]])); this.t = Math.random() * 30; this.step = 0; this.pose = 'stand'; this.open = 0; this.show = 0;
  }
  // pose: stand, peck, fly, glide. speed in metres a second.
  tick(dt, speed = 0, look = 0) {
    const w = {}, set = (n, x = 0, y = 0, z = 0) => { w[n] = [x, y, z]; }, t = this.t += dt, { kind, L } = this, tall = kind === 'egret' || kind === 'peacock', fly = this.pose === 'fly' || this.pose === 'glide', go = clamp(speed / .3, 0, 1), f = this.step += dt * L.step * Math.min(speed, 3) / (L.walk + .12) * .62;
    const twitch = Math.sin(Math.floor(t * 1.3) * 7.7) * .8, turn = clamp(look || twitch * (1 - go), -1.2, 1.2), bob = Math.sin(f * 2) * .16 * go;
    if (fly) { set('body', this.pose === 'glide' ? 0 : -.12); set('n1', kind === 'egret' ? -.7 : .25); set('n2', kind === 'egret' ? .4 : .05); set('head', .2); for (const k of ['legL', 'legR']) set(k, 1.75); }
    else {
      const peck = this.pose === 'peck' && !go, dip = peck ? soft(.1, .3, (t * .55) % 1) * soft(.95, .75, (t * .55) % 1) : 0, tap = dip * Math.max(0, Math.sin(t * 13)) * .2, big = tall ? 1 : 0;
      set('body', dip * (big ? .55 : .5)); set('n1', dip * (big ? 1.25 : .95) + tap + bob * .6); set('n2', dip * (big ? .35 : .5) - bob * .4, turn * .4 * (1 - dip)); set('head', dip * (big ? .3 : .2) - bob * .3, turn * .6 * (1 - dip));
      for (const [k, o] of [['legL', 0], ['legR', Math.PI]]) set(k, -Math.sin(f + o) * .62 * go - dip * .5 * (big ? 1 : 1)); if (this.show > .2) { set('body', -.12); set('n1', -.16); set('n2', .1, Math.sin(t * .7) * .3); set('head', 0, Math.sin(t * .7) * .4); }
    }
    const e = 1 - Math.exp(-(fly ? 9 : 17) * dt); for (const n in this.now) { const a = this.now[n], b = w[n]; for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * e; this.bones[n].quaternion.setFromEuler(euler.set(a[0], a[1], a[2], 'YXZ')); }
    const flutter = !fly && speed > L.run * .7 && !tall, want = fly || flutter ? 1 : 0; this.open += (want - this.open) * (1 - Math.exp(-14 * dt)); const on = this.open > .12; this.bones.body.position.y = this.K.bones[0][3] + (fly ? 0 : Math.abs(Math.sin(f)) * this.K.tall * .02 * go);
    const beat = kind === 'egret' ? 11 : kind === 'crow' ? 17 : 30, a = this.pose === 'glide' ? .12 + Math.sin(t * 2.4) * .04 : Math.sin(t * beat) * (flutter ? .55 : .75) + .1, b = this.pose === 'glide' ? -.08 : Math.sin(t * beat - 1.0) * .55;
    for (const [n, s] of [['L', -1], ['R', 1]]) { const [arm, hand] = this.wings[n]; arm.visible = on; if (on) { arm.rotation.set(0, s * (1 - this.open) * 1.3, s * a); hand.rotation.z = s * b; arm.scale.setScalar(.4 + .6 * this.open); } } this.plumes.scale.setScalar(1);
    if (this.fan) { this.fan.visible = this.show > .02; this.train.visible = this.show < .5; if (this.fan.visible) { this.fan.scale.set(this.show, .4 + this.show * .6, 1); this.fan.rotation.set(-.12 + (1 - this.show) * -1.1, Math.sin(t * .5) * .05, Math.sin(t * 34) * .006 * (Math.sin(t * .9) > .4 ? 1 : 0)); } }
  }
}

// flocks: { kind, coats, x, z, r (how far they roam), n, y }. blocked(x, z): true inside a wall. ground(x, z): its height. say(kind, bird): makes the call.
export class Flocks {
  constructor(scene, flocks, { ground, blocked, say }) {
    Object.assign(this, { ground, blocked, say }); this.list = []; this.quiet = 4;
    for (const F of flocks) for (let i = 0; i < (F.n ?? F.coats.length); i++) { const coat = F.coats[i % F.coats.length], b = new Bird(F.kind === 'hen' && coat === 'rooster' ? 'rooster' : F.kind, coat); b.F = F; b.wait = Math.random() * 5; b.speed = 0; b.h = Math.random() * 6.3; const s = F.y ? { x: F.x + i * .5, z: F.z } : this.spot(F, null); b.x = b.gx = s.x; b.z = b.gz = s.z; b.y = F.y ?? ground(b.x, b.z); b.mode = 'walk'; b.group.scale.setScalar(.94 + Math.random() * .12); scene.add(b.group); this.list.push(b); b.tick(.1); this.place(b); }
  }
  spot(F, away, far = 6) { let s = null; for (let k = 0; k < 24; k++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * F.r; s = { x: F.x + Math.sin(a) * r, z: F.z + Math.cos(a) * r }; if (!this.blocked(s.x, s.z) && (!away || Math.hypot(s.x - away.x, s.z - away.z) > far)) return s; } return s; }
  place(b) { b.group.position.set(b.x, b.y, b.z); b.group.rotation.y = b.h; }
  fly(b, to, up) { b.mode = 'fly'; b.from = { x: b.x, y: b.y, z: b.z }; b.to = to; b.up = up; b.air = 0; b.time = Math.max(1.1, Math.hypot(to.x - b.x, to.z - b.z) / (b.kind === 'egret' ? 5.2 : 7)); }
  scare(b, who) { const away = Math.atan2(b.x - who.x, b.z - who.z) + (Math.random() - .5) * 1.3; if (b.kind === 'crow' || b.kind === 'egret') { const s = this.spot(b.F, who, 9); this.fly(b, { ...s, y: this.ground(s.x, s.z) }, b.kind === 'crow' ? 4 + Math.random() * 3 : 3); this.say(b.kind, b); } else { for (let k = 0; k < 8; k++) { const a = away + (k % 2 ? 1 : -1) * k * .35, r = 3 + Math.random() * 2.5; b.gx = b.x + Math.sin(a) * r; b.gz = b.z + Math.cos(a) * r; if (!this.blocked(b.gx, b.gz)) break; } b.mode = 'run'; b.wait = 1.6 + Math.random(); this.say(b.kind, b); } }
  // who: { x, z, speed }, ride: in a moving vehicle.
  update(dt, who, ride) {
    this.quiet -= dt;
    for (const b of this.list) {
      const dx = who.x - b.x, dz = who.z - b.z, d = Math.hypot(dx, dz), seen = b.group.visible = d < (b.kind === 'peacock' || b.kind === 'egret' ? 75 : 55); if (!seen && b.mode !== 'fly') continue; const L = b.L, home = b.F; let want = 0;
      if (b.on) { const o = b.on; b.x = o.x; b.z = o.z; b.y = (o.group.position.y) + 1.33; b.h = o.h + 1.2; b.pose = 'stand'; b.tick(dt, 0, 0); this.place(b); continue; }
      const shy = ride ? 6.5 : Math.abs(who.speed) > 3 ? b.kind === 'hen' || b.kind === 'rooster' ? 2.6 : 5 : b.kind === 'crow' ? 2.8 : b.kind === 'egret' ? 4 : b.kind === 'peacock' ? 1.8 : 1.15;
      if (b.mode === 'fly') {
        b.air += dt / b.time; const k = Math.min(1, b.air), A = b.from, B = b.to, e = k; b.x = A.x + (B.x - A.x) * e; b.z = A.z + (B.z - A.z) * e; const lift = Math.sin(Math.PI * Math.min(1, k * 1.02) ** .8); b.y = A.y + (B.y - A.y) * k + lift * b.up; b.h += near(b.h, Math.atan2(B.x - A.x, B.z - A.z)) * (1 - Math.exp(-6 * dt)); b.pose = k > .5 && k < .82 ? 'glide' : 'fly'; if (k >= 1) { b.mode = 'walk'; b.y = B.y; b.wait = 1 + Math.random() * 3; b.gx = b.x; b.gz = b.z; b.pose = 'stand'; }
        if (seen) b.tick(dt, 0, 0); this.place(b); continue;
      }
      if (d < shy && b.mode !== 'run' && !(b.kind === 'peacock' && b.show > .5 && !ride)) this.scare(b, who);
      b.wait -= dt; const gx = b.gx - b.x, gz = b.gz - b.z, g = Math.hypot(gx, gz);
      if (b.mode === 'run') { want = L.run; if (g < .3 || b.wait < 0) { b.mode = 'walk'; b.wait = 1; b.gx = b.x; b.gz = b.z; } }
      else if (g > .15) want = L.walk; else if (b.wait < 0) { b.wait = 2 + Math.random() * 6; const r = Math.random(); if (home.y) { b.pose = 'stand'; if (r < .12 && home.down) this.fly(b, { x: b.x, y: b.y, z: b.z }, 2); } else if (r < .6) { b.pose = r < .45 ? 'peck' : 'stand'; } else { const s = Math.hypot(b.x - home.x, b.z - home.z) > home.r ? this.spot(home) : { x: b.x + (Math.random() - .5) * 3.4, z: b.z + (Math.random() - .5) * 3.4 }; if (!this.blocked(s.x, s.z)) { b.gx = s.x; b.gz = s.z; } } }
      if (b.kind === 'peacock') { const proud = d < 13 && d > 1.8 && !ride && b.mode !== 'run' && Math.sin(b.t * .12 + 1) > -.3; b.show += ((proud ? 1 : 0) - b.show) * (1 - Math.exp(-2.4 * dt)); if (b.show < .01) b.show = 0; if (proud) { want = 0; b.gx = b.x; b.gz = b.z; b.pose = 'stand'; b.h += near(b.h, Math.atan2(dx, dz)) * (1 - Math.exp(-1.6 * dt)); } }
      if (want) b.h += near(b.h, Math.atan2(gx, gz)) * (1 - Math.exp(-9 * dt)); b.speed += (want - b.speed) * (1 - Math.exp(-9 * dt)); if (b.speed > .03) { const nx = b.x + Math.sin(b.h) * b.speed * dt, nz = b.z + Math.cos(b.h) * b.speed * dt; if (this.blocked(nx, nz)) { b.gx = b.x; b.gz = b.z; } else { b.x = nx; b.z = nz; } if (!home.y) b.y += (this.ground(b.x, b.z) - b.y) * (1 - Math.exp(-14 * dt)); }
      if (this.quiet < 0 && d < 22) { this.quiet = 5 + Math.random() * 9; this.say(b.kind, b, true); }
      if (d < 38 || b.speed > .1) b.tick(Math.min(dt, .05), b.speed, d < 6 ? clamp(near(b.h, Math.atan2(dx, dz)), -1, 1) : 0); this.place(b);
    }
  }
}
