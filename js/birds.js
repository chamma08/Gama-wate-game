// Hens, crows, egrets and peacocks. They peck about in flocks, scatter from feet and wheels, and fly.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { KIND, grow, dye, trimmings, made } from './animals.js';
import { strip } from './species.js';
import { body, sculpted } from './wild.js';
import { PHONE } from './lod.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
// shank colour, wing colours, folded wing [x, y, z, length, depth], half span, legs [x, ankle, forward, thickness], tail
const LOOK = {
  hen: { hen: ['#a9632f', '#6d3a1c'], blackhen: ['#2d2826', '#171515'], whitehen: ['#efe7d8', '#cfc2aa'], leg: '#d3a02f', fold: [.066, .235, -.03, .2, .06], span: .24, walk: .55, run: 2.6, step: 13 },
  rooster: { rooster: ['#a5481a', '#12352c'], leg: '#cf9a30', fold: [.074, .305, -.04, .22, .068], span: .28, walk: .55, run: 2.8, step: 11 },
  crow: { crow: ['#15161a', '#0b0c10'], leg: '#141414', fold: [.045, .19, -.04, .24, .046], span: .4, walk: .5, run: 1.2, step: 15 },
  egret: { egret: ['#f6f4ee', '#e6e2d6'], leg: '#1c1a18', fold: [.047, .425, -.06, .25, .052], span: .5, walk: .35, run: 1.6, step: 7 },
  peacock: { peacock: ['#8c7a5a', '#5b3b22'], leg: '#8d8372', fold: [.098, .475, -.08, .32, .08], span: .5, walk: .5, run: 3, step: 6 },
};

// A feather: two vanes that meet at the shaft in a shallow roof, seen from both sides. It follows the points, wide(t) is half its width, side the direction of it.
const _c = new THREE.Color(), SHEEN = M.fur;
function quill(b, pts, wide, side, colour, { kind = SHEEN, seg = 5, roof = .16, shaft = 1.25 } = {}) {
  const S = new THREE.Vector3(...side).normalize(), L = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), row = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = L.getPoint(t), T = L.getTangent(t), s = S.clone().addScaledVector(T, -S.dot(T)).normalize(), up = new THREE.Vector3().crossVectors(s, T).normalize(), w = wide(t), k = _c.set(colour(t)).toArray(), m = k.map(v => Math.min(1, v * shaft + .004)); row.push([p.clone().addScaledVector(s, -w).addScaledVector(up, w * roof), p, p.clone().addScaledVector(s, w).addScaledVector(up, w * roof), up.clone().addScaledVector(s, .35).normalize(), up, up.clone().addScaledVector(s, -.35).normalize(), k, m]); }
  const put = (R, q, f) => { const p = R[q], n = R[q + 3], k = q === 1 ? R[7] : R[6]; b.p.push(p.x, p.y, p.z); b.n.push(n.x * f, n.y * f, n.z * f); b.c.push(k[0], k[1], k[2]); b.k.push(kind); };
  for (let i = 0; i < seg; i++) { const A = row[i], B = row[i + 1]; for (const q of [0, 1]) { put(A, q, -1); put(A, q + 1, -1); put(B, q + 1, -1); put(A, q, -1); put(B, q + 1, -1); put(B, q, -1); put(A, q, 1); put(B, q + 1, 1); put(A, q + 1, 1); put(A, q, 1); put(B, q, 1); put(B, q + 1, 1); } }
}
// The outline of a feather: a narrow root, full vanes, a round or a pointed tip.
const vane = (w, tip = .55, root = .35) => t => w * (root + (1 - root) * soft(0, .3, t)) * (t > tip ? Math.sqrt(Math.max(.012, 1 - ((t - tip) / (1 - tip)) ** 2.4)) : 1);

function parts(kind, coat) {
  const K = KIND[kind], L = LOOK[kind], [top, tip] = L[coat], out = {}, half = Math.max(.012, K.tall * .035), shine = SHEEN, P = new Builder(M.plain), new_ = sculpted(kind), few = PHONE;
  // Folded wings, where the body has none of its own
  const [fx, fy, fz, fl, fd] = L.fold, bar = t => t < .55 ? top : tip; if (!new_) for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const u = k / 6, y = fy + fd * (.55 - u * 1.15), x = fx * (1 - .22 * (u - .4) ** 2), l = fl * (1 - u * .28); strip(P, [[s * x * .82, y + .004, fz + fl * .42], [s * (x + .004), y, fz + fl * .12], [s * x * .9, y - .01, fz - l * .32], [s * x * .42, y - .006, fz - l * .72]], t => fd * .24 * Math.sin(Math.PI * Math.min(1, .3 + t * .62)), [s * .35, 1, .1], kind === 'peacock' ? t => (k + Math.floor(t * 9)) % 2 ? '#c9b58c' : '#3f3428' : bar, shine); }
  // The tips of the long wing feathers, lying over the root of the tail
  else for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const u = k / 3, l = fl * (.86 - u * .16), y = fy + fd * (.12 - u * .42); quill(P, [[s * fx * .74, y, fz - fl * .16], [s * fx * (.62 - u * .04), y - fd * .02, fz - l * .5], [s * fx * (.34 - u * .06), y - fd * (kind === 'crow' ? .52 - u * .3 : kind === 'egret' ? .62 - u * .3 : .06 * (1 + u)), fz - l * (kind === 'crow' || kind === 'egret' ? .98 : .84)]], vane(fd * .17, .6, .7), [s * .28, 1, 0], kind === 'peacock' ? t => '#8a5a34' : () => tip, { kind: shine, seg: 4 }); }
  // The tail: pairs of feathers, the middle ones on top
  if (kind === 'hen') for (let k = -5; k <= 5; k++) { const a = Math.abs(k), s = Math.sign(k) || 1; quill(P, [[k * .0035, .29 - a * .004, -.105], [k * .0085 + s * .003, .352 - a * .006, -.168], [k * .011 + s * .004, .402 - a * .0125, -.222 - a * .002]], vane(.0165, .55, .5), [1, a * .16 * s, .25], t => k % 2 ? tip : _c.set(top).lerp(new THREE.Color(tip), soft(.3, 1, t)).getHex(), { roof: -.22 }); }
  if (kind === 'rooster') { for (let k = -6; k <= 6; k++) { const a = Math.abs(k), s = Math.sign(k) || 1, h = 1 - a * .075; quill(P, [[k * .003, .35, -.1], [k * .006, .36 + .13 * h, -.165], [k * .0095, .36 + .205 * h, -.25], [k * .013, .36 + .195 * h, -.335], [k * .0165, .36 + .1 * h, -.4], [k * .019, .36 + .0 * h, -.42]], vane(.0155, .45, .5), [1, .12 * s, .1 * k], t => k % 2 ? '#0f3f33' : '#142a2a', { kind: SHEEN, seg: few ? 6 : 8, roof: -.2 }); } // sickles
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) quill(P, [[s * (.014 + k * .005), .368 - k * .003, -.075], [s * (.034 + k * .005), .362 - k * .008, -.12], [s * (.05 + k * .0035), .326 - k * .01, -.17 + k * .004]], vane(.0062, .4, .5), [s * .5, 1, .2], t => t > .6 ? '#c9661c' : '#a84a16', { kind: SHEEN, seg: 4 }); } // saddle
  if (kind === 'crow') for (let k = -4; k <= 4; k++) { const a = Math.abs(k); quill(P, [[k * .0035, .171 - a * .0014, -.1], [k * .008, .162 - a * .0016, -.18], [k * .0118, .152 - a * .0015, -.262 + a * .007]], vane(.0098, .72, .6), [1, .06 * k, 0], () => tip, { kind: shine, roof: -.1 }); }
  if (kind === 'egret') { for (let k = -3; k <= 3; k++) { const a = Math.abs(k); quill(P, [[k * .003, .395 - a * .001, -.12], [k * .0075, .374 - a * .002, -.19], [k * .01, .35 - a * .001, -.243 + a * .006]], vane(.0095, .7, .6), [1, .08 * k, 0], () => top, { roof: -.12 }); } for (const s of [-1, 1]) for (let k = 0; k < 5; k++) quill(P, [[s * (.008 + k * .004), .452 - k * .004, -.02], [s * (.016 + k * .004), .43 - k * .006, -.12], [s * (.02 + k * .004), .372 - k * .004, -.232 + k * .012]], t => .0022 * (1 - t * .7), [s * .5, 1, 0], () => '#fffdf6', { seg: 4 }); }
  if (kind === 'peacock') { // the train, folded behind it: scales near the back, then eyes, longer and longer
    const T = out.train = new Builder(M.plain), n = few ? 40 : 58, J = 137.5 / 57.3; for (let k = n - 1; k >= 0; k--) { const u = k / (n - 1), s = Math.sin(k * J), l = .22 + u ** .8 * 1.05, x = s * (.045 + l * .085), y = .515 - Math.abs(s) * .05 - u * .012 + (k % 3) * .004, e = [x * 1.45, Math.max(.03, y - .1 - l * .27), -.17 - l], W = .015 + .012 * u; quill(T, [[x * .5, y, -.1], [x, y - .012 - l * .03, -.17 - l * .3], [x * 1.28, y - .05 - l * .14, -.17 - l * .7], e], t => W * (.5 + .5 * soft(0, .5, t)) * (t > .85 ? Math.sqrt(Math.max(.03, 1 - ((t - .85) / .15) ** 2)) : 1), [1, -.35 * s, 0], t => t < .25 ? '#1a7f63' : (k + Math.floor(t * 8)) % 2 ? '#3f7a38' : '#56702c', { kind: SHEEN, seg: few ? 3 : 4, roof: -.14 });
      if (k % 2 || u < .25) eyeOn(T, [e[0], e[1], e[2]], [x * .17 / .3 * .3, -.3, -1], [1, -.35 * s, 0], .55 + .2 * u, few); }
    const F = out.fan = new Builder(M.plain); // and spread
    for (let r = 0; r < 4; r++) { const n = 15 + r * 3, l = .62 + r * .2; for (let k = 0; k < n; k++) { const a = (k / (n - 1) - .5) * (3.5 - r * .06) + (r % 2 ? .06 : 0), X = Math.sin(a), Y = Math.cos(a), at = q => [X * q, Y * q * .96, -.05 - r * .02 - q * q * .1 + .05 * q], n2 = [Y, -X, 0]; quill(F, [at(.04), at(l * .5), at(l * .9), at(l + .03)], t => (.012 + .062 * soft(.1, .85, t)) * (t > .85 ? Math.sqrt(Math.max(.03, 1 - ((t - .85) / .15) ** 2)) : 1), n2, t => t < .35 ? '#176a48' : (k + r) % 2 ? '#2c5a26' : '#1f4a24', { seg: few ? 3 : 4, roof: -.1 }); const e = at(l - .02); e[2] += .004; eyeOn(F, e, [X, Y * .96, -.2 * l + .05], n2, 1, few, 1); } }
    for (let k = -6; k <= 6; k++) quill(F, [[k * .006, 0, -.03], [Math.sin(k * .2) * .16, Math.cos(k * .2) * .16, -.06], [Math.sin(k * .2) * .3, Math.cos(k * .2) * .3, -.1]], vane(.03, .7, .6), [1, 0, 0], () => '#8a5a34', { seg: 3 }); }
  out.plumes = P;
  // Open wings, shoulder to wrist and wrist to tip: long feathers behind, two rows of short ones laid over their roots, the arm in front.
  for (const [n, s] of [['L', -1], ['R', 1]]) { const w = L.span, A = out['arm' + n] = new Builder(M.plain), H = out['hand' + n] = new Builder(M.plain), c = w * .42, q = { kind: shine, seg: 3, roof: -.12 }, edge = kind === 'peacock' ? '#b98a55' : top;
    const bone = (B, a, b, r0, r1) => { for (const [y, z, r] of [[.004, .012, 1], [.002, -.004, .8]]) B.rod([a[0], a[1] + y, a[2] + z], [b[0], b[1] + y, b[2] + z], r0 * r, edge, { m: shine }); }; A.low = H.low = true; bone(A, [0, 0, .012], [s * w * .48, 0, .02], c * .05, c * .042); bone(H, [0, 0, .02], [s * w * .36, 0, .004], c * .042, c * .022); A.low = H.low = false;
    for (let k = 0; k < 8; k++) quill(A, [[s * w * (.02 + k * .064), .001, .014], [s * w * (.022 + k * .066), -.001, -c * .45], [s * w * (.028 + k * .069), -.007, -c * (.94 - k * .012)]], vane(w * .043, .6, .8), [1, .05, 0], t => t > .55 ? tip : top, q);
    for (const [y, l, m] of [[.004, .55, 7], [.0075, .32, 7]]) for (let k = 0; k < m; k++) quill(A, [[s * w * (.03 + k * .068), y, .016], [s * w * (.032 + k * .069), y + .002, -c * l * .5], [s * w * (.036 + k * .07), y - .002, -c * l]], vane(w * .042, .5, .85), [1, .05, 0], () => edge, { ...q, seg: 2 });
    for (let k = 0; k < 9; k++) { const a = .12 + k * .165, l = c * 1.02 + k * w * .011, X = u => s * (w * k * .042 + Math.sin(a) * l * u), Z = u => .012 - Math.cos(a) * l * u; quill(H, [[X(0), .001, Z(0)], [X(.5), .003, Z(.5)], [X(1), .011, Z(1)]], vane(w * .046, .5, .8), [Math.cos(a), .05, s * Math.sin(a)], () => tip, { ...q, seg: 4 }); quill(H, [[X(0), .005, Z(0) + .004], [X(.2), .007, Z(.2)], [X(.42), .005, Z(.42)]], vane(w * .042, .5, .85), [Math.cos(a), .05, s * Math.sin(a)], () => edge, { ...q, seg: 2 }); } }
  // Shanks and toes
  if (!new_) for (const [n, s] of [['L', -1], ['R', 1]]) { const b = out['leg' + n] = new Builder(M.plain), T = K.flesh.find(f => f[0] === 'leg' + n), x = T[4], y = T[5], z = T[6], r = half * (kind === 'egret' ? .2 : .34); b.low = true; b.rod([x, y, z], [x, r * 1.4, z + .004], r, L.leg); for (const a of [-.55, 0, .55, Math.PI]) { const l = K.tall * (a > 3 ? .06 : .115) * (kind === 'egret' ? .6 : 1); b.rod([x, r * 1.3, z + .004], [x + Math.sin(a) * l, r * .7, z + .004 + Math.cos(a) * l], r * .82, L.leg); } b.low = false; }
  return Object.fromEntries(Object.entries(out).map(([k, b]) => [k, b.geometry()]));
}
// The eye at the end of a peacock's feather: rings of bronze, green and turquoise round a dark blue heart. Both sides, flat, one ring inside the other.
const RINGS = [['#7a6224', 1.08], ['#b9812f', .82], ['#1f9a8a', .62], ['#0f6fae', .46], ['#10236f', .3]];
function eyeOn(b, at, along, side, size, few, front = 0) {
  const u = new THREE.Vector3(...along).normalize(), s = new THREE.Vector3(...side).normalize(), n = new THREE.Vector3().crossVectors(s, u).normalize(), o = new THREE.Vector3(...at), N = few ? 6 : 9, w = .042 * size, h = .056 * size; if (front ? n.z < 0 : n.y < 0) n.negate(); const p = (r, j) => { const a = j / N * 6.2832; return o.clone().addScaledVector(s, Math.sin(a) * w * r).addScaledVector(u, Math.cos(a) * h * r - (r < .5 ? h * .12 : 0)).addScaledVector(n, .0025); };
  const put = (q, k, f) => { b.p.push(q.x, q.y, q.z); b.n.push(n.x, n.y, n.z); b.c.push(k[0], k[1], k[2]); b.k.push(SHEEN); };
  const face = (A, B, C, k) => { const t = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A)).dot(n) > 0; for (const q of t ? [A, B, C] : [A, C, B]) put(q, k); };
  RINGS.forEach(([c, r], i) => { const k = _c.set(c).toArray(), r2 = RINGS[i + 1]?.[1]; for (let j = 0; j < N; j++) { const A = p(r, j), B = p(r, j + 1); if (r2) { const C = p(r2, j + 1), D = p(r2, j); face(A, B, C, k); face(A, C, D, k); } else face(A, B, p(0, 0), k); } });
}

const euler = new THREE.Euler(), at = (K, n) => K.bones.find(b => b[0] === n).slice(2), v3 = (...a) => new THREE.Vector3(...a);
export class Bird {
  constructor(kind, coat) {
    const K = this.K = KIND[kind], G = made(`${kind}${coat}parts`, () => parts(kind, coat)), geo = made(kind + coat, () => dye(kind, made(kind, () => body(kind) ?? grow(K)), coat)); this.L = LOOK[kind]; this.kind = kind; this.coat = coat; this.group = new THREE.Group(); this.lean = new THREE.Group(); this.group.add(this.lean);
    this.bones = {}; const list = K.bones.map(([n, p, ...q]) => { const b = new THREE.Bone(), o = p ? at(K, p) : [0, 0, 0]; b.position.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]); if (p) this.bones[p].add(b); this.bones[n] = b; return b; });
    this.skin = new THREE.SkinnedMesh(geo, gloss); this.skin.castShadow = this.skin.receiveShadow = true; this.skin.add(list[0]); this.lean.add(this.skin); this.skin.bind(new THREE.Skeleton(list)); this.skin.boundingSphere = new THREE.Sphere(v3(0, K.tall * .5, 0), K.tall * 1.5);
    const put = (g, bone, from = at(K, bone), shade = true) => { const m = new THREE.Mesh(g, gloss); m.position.set(-from[0], -from[1], -from[2]); m.castShadow = shade; this.bones[bone].add(m); return m; };
    put(made(`${kind}${coat}bits`, () => trimmings(kind, coat))[0], 'head', undefined, false); this.plumes = put(G.plumes, 'body'); if (G.legL) { put(G.legL, 'legL', undefined, false); put(G.legR, 'legR', undefined, false); } if (G.train) { this.train = put(G.train, 'body'); this.fan = put(G.fan, 'body', [0, -.03, .16]); this.fan.visible = false; }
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
