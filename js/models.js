// People, what they eat, and how vehicles are packed for the traffic. Every model faces +z.
import * as THREE from 'three';
import { Beast } from './animals.js';
export { tuk, car, van, bus, lorry, motorbike, bicycle, tractor, tinted, clearer } from './machines.js';
import { Builder, M, gloss, bake, random, settled } from './builder.js';
import { PHONE, deep, thrift, weave } from './lod.js';
import { thin } from './weave.js';
import { lean } from './lean.js';
import { figure, TWILL, LOOM } from './fabric.js';
import { wanted } from './faces.js';
import { drawBody, drawHead, drawArm, drawHand, drawLeg, wrapped, WRIST, HOLD } from './people.js';

const thing = b => b.mesh({ material: gloss }), B = () => new Builder(M.plain), P = () => new Builder(M.paint);
const BLACK = '#17171a', SKIN = ['#8b5a3c', '#a56e49', '#74492f'], dark = { m: M.matte }, chrome = { m: M.chrome }, glass = { m: M.glass }, light = { m: M.light };
// One mesh for the body, plus its windows, with places kept for the people inside.
export function flattened(v) { const m = bake(v.group); v.lean.traverse(o => { if (o.isMesh && o.material !== gloss) { const w = o.clone(); w.castShadow = false; w.renderOrder = 1; m.add(w); } }); m.userData = { lamps: v.lamps, driver: v.driver.position.clone(), seat: v.seat.position.clone(), pose: v.pose }; return m; }

// The same with its wheels taken off, so the traffic can turn them. Wheels of one size share a shape.
const tyres = new Map();
export function driven(v) {
  const wheels = v.rolling.map(({ k, r, key }) => { const hold = k.parent, steers = v.front.includes(hold), { x, z } = hold.position; hold.removeFromParent(); if (!tyres.has(key)) { hold.position.set(0, 0, 0); tyres.set(key, bake(k).geometry); } return { key, geometry: tyres.get(key), r, x, z, steers }; });
  const m = flattened(v); m.geometry.computeBoundingBox(); m.userData.wheels = wheels; m.userData.box = m.geometry.boundingBox; return m;
}

// People. look: { skin, top, bottom, skirt, hair, female, cap, prop }
const wardrobe = new Map();
// Flowers in both hands of a bride: araliya and roses with leaves, tied with a ribbon.
const POSY = [0, .115, .2];
function posy(b) {
  const [X, Y, Z] = POSY, o = { shade: .2 }, r = random(11); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.rod([X + Math.cos(a) * .008, Y - .085, Z + .012 + Math.sin(a) * .008], [X + Math.cos(a) * .03, Y + .05, Z + .02 + Math.sin(a) * .025], .0042, '#4f7a3a'); }
  b.lathe(X, Y - .028, Z + .014, [[.0135, 0], [.017, .02], [.0145, .042]], '#f6efe2', { shade: 0 }); for (const s of [-1, 1]) b.rod([X, Y - .01, Z + .03], [X + s * .03, Y - .115, Z + .042], .0035, '#f6efe2');
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .2; b.ball(X + Math.cos(a) * .082, Y + .052 + .012 * (i % 2), Z + .028 + Math.sin(a) * .062, .03, .007, .016, i % 2 ? '#3f6e35' : '#5b8c44', { shade: 0, ry: -a, rz: Math.cos(a) * .35 }); }
  for (let i = 0; i < 17; i++) { const k = Math.sqrt((i + .4) / 17), a = i * 2.4, x = X + Math.cos(a) * k * .074, z = Z + .026 + Math.sin(a) * k * .056, y = Y + .098 - k * k * .036 + r() * .006, c = ['#c9355a', '#f7efe0', '#e8839c', '#f7efe0', '#b52848'][i % 5], R = .0165 + r() * .004; b.ball(x, y, z, R, R * .8, R, c, o); for (let q = 0; q < 5; q++) { const e = q / 5 * 6.283 + i; b.ball(x + Math.cos(e) * R * .72, y + .002, z + Math.sin(e) * R * .72, R * .62, R * .5, R * .62, c, o); } b.ball(x, y + R * .66, z, R * .34, R * .3, R * .34, i % 5 === 1 || i % 5 === 3 ? '#e9b43c' : c, { shade: 0 }); }
}
// Her hands close round the stems whatever the rest of her does.
const clasp = p => { for (const i of [0, 1]) reach(p, i, new THREE.Vector3((i ? 1 : -1) * .021, POSY[1] - .03 - i * .03, POSY[2] + .005), .3, [i ? 1 : -1, -.7, -.5]); };
// One skinned mesh for the whole figure, on the joints every pose already turns, so cloth and skin bend without a gap. The joints are plain groups: whatever hangs on them still does.
// Joint numbers: 0 hips, 1 torso, 2-3 and 4-5 thigh and shin, 6-7 and 8-9 upper arm and forearm. The head comes last in the shape, so a scanned one can take its place.
const REST = fem => { const a = .16 * (fem ? .88 : 1); return [[0, .9, 0], [0, .9, 0], ...[-1, 1].flatMap(s => [[s * .085, .88, 0], [s * .085, .47, 0]]), ...[-1, 1].flatMap(s => [[s * a, 1.302, 0], [s * a, 1.042, 0]])]; };
const ramp = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
function dressUp(look, skin, wear) {
  if (PHONE && look.fine) look = { ...look, fine: false };
  const at = REST(look.female), parts = [], prop = look.prop, B = () => { const b = new Builder(M.plain); b.low = !look.fine; b.wear = wear; return b; };
  // follow(x, y, z): which joints a corner goes with and how much, from its place in the joint's own space.
  const put = (joint, b, follow) => parts.push([joint, b, follow]), thighs = (x, k) => { const l = ramp(.05, -.05, x); return [2, k * l, 4, k * (1 - l)]; };
  { const b = B(); drawBody(b, look, skin); // the hem of the shirt gives way to the thighs, the shoulders to the arms
    put(1, b, (x, y, z) => { if (y < .02 && !look.plain) { const k = (z > 0 ? .95 : .6) * ramp(.05, -.09, y); return [1, 1 - k, ...thighs(x, k)]; } const s = x < 0 ? 6 : 8, k = .35 * ramp(.12, .185, Math.abs(x)) * ramp(.3, .4, y) * ramp(.52, .46, y); return k ? [1, 1 - k, s, k] : null; }); }
  if (look.skirt) { const b = B(), g = wrapped(!!look.female, !!look.fine), n = b.c.length; b.add(g, look.bottom, 0, 0, 0, 1, 1, 1, { shade: .1, low: -.86, high: 0 }); const T = g.attributes.tone; for (let i = 0; i < T.count; i++) for (let q = 0; q < 3; q++) b.c[n + i * 3 + q] *= T.getX(i);
    put(1, b, (x, y) => { const k = ramp(-.02, -.36, y), low = ramp(-.42, -.62, y) * .5, t = thighs(x * 1.4, .95 * k), r = 1 - low; return low ? [1, (1 - .95 * k) * r, 2, t[1] * r, 4, t[3] * r, x < 0 ? 3 : 5, low] : [1, 1 - .95 * k, ...t]; }); }
  for (const i of [0, 1]) { const s = i ? 1 : -1, A = 2 + i * 2, U = 6 + i * 2;
    if (!look.legless) { const u = B(), l = B(); drawLeg(u, l, look, skin, s); put(A, u, (x, y) => { const k = .5 * ramp(-.33, -.43, y), h = .45 * ramp(-.05, .05, y); return [A, 1 - k - h, A + 1, k, 1, h]; }); put(A + 1, l, (x, y) => { const k = .5 * ramp(-.08, .02, y); return [A + 1, 1 - k, A, k]; }); }
    const u = B(), l = B(); drawArm(u, l, look, skin, s, look.hold); put(U, u, (x, y) => { const k = .5 * ramp(-.2, -.265, y), h = .3 * ramp(-.02, .045, y); return [U, 1 - k - h, U + 1, k, 1, h]; }); put(U + 1, l, (x, y) => { const k = .5 * ramp(-.05, .015, y); return [U + 1, 1 - k, U, k]; }); }
  // From here on what is worn over the clothes, which stays when a scanned body takes the place of the drawn one.
  let mark = parts.reduce((n, p) => n + p[1].p.length / 3, 0);
  { const body = B();   if (prop === 'tourist') body.cyl(0, .737, .014, .2, .015, '#d9c48e').dome(0, .742, .014, .106, .1, '#d9c48e').round(0, .24, .15, .14, .1, .09, .02, '#1b1b1e').round(0, .06, -.2, .3, .42, .16, .06, '#2b6a63');
    if (prop === 'santa') { const wool = '#f6f3ea', out = y => .05 + .235 * Math.sqrt(Math.max(0, 1 - ((y - .14) / .25) ** 2)); body.ball(0, .14, .05, .215, .25, .235, '#b3201a', { shade: .1 }).lathe(0, .02, .05, [[.2, 0], [.212, .008], [.224, .058], [.21, .066]], '#17171a', { shade: 0, sz: 1.09, m: M.leather }).round(0, .02, .283, .085, .07, .022, .008, '#e2b13c', { m: M.chrome, rx: -.2 }).lathe(0, -.17, .01, [[.18, 0], [.205, .01], [.205, .055], [.18, .065]], wool, { shade: 0, sz: .92 }); for (let y = .115; y < .4; y += .03) body.ball(0, y, Math.max(.118, out(y) - .004), .03, .025, .022, wool, { shade: 0 }); }
    if (prop === 'doctor') { const c = '#f2f4f3'; body.lathe(0, 0, 0, [[.2, -.3], [.186, -.16], [.168, -.04], [.15, .05]], c, { sz: .8, low: -.3, high: .05, shade: .1 }).box(0, -.29, .152, .008, .5, .02, '#c9d0d0', { shade: 0, rx: -.1 }).box(.1, -.17, .142, .085, .1, .012, '#e4e8e7', { shade: 0, rx: -.1, ry: .5 }).box(-.1, -.17, .142, .085, .1, .012, '#e4e8e7', { shade: 0, rx: -.1, ry: -.5 }); for (const s of [-1, 1]) body.rod([s * .055, .545, -.03], [s * .075, .47, .1], .0065, '#23394a').rod([s * .075, .47, .1], [s * .03, .3, .142], .0065, '#23394a'); body.rod([.03, .3, .142], [.045, .2, .142], .0065, '#23394a').cyl(.045, .19, .14, .02, .01, '#c4c8cb', { seg: 12, rx: Math.PI / 2, m: M.chrome }); }
    if (prop === 'nurse') body.round(0, .782, -.008, .13, .055, .075, .018, '#f8fafa', { rx: -.2 }).box(0, .802, .033, .034, .01, .004, '#c8372b', { shade: 0, rx: -.2 }).box(0, .79, .033, .01, .034, .004, '#c8372b', { shade: 0, rx: -.2 }).box(.075, .34, .098, .05, .03, .006, '#1f4585', { shade: 0, ry: .5 }).lathe(0, 0, 0, [[.161, -.012], [.162, .03]], '#2f5f9e', { sz: .74, shade: 0 });
    if (prop === 'bride') body.lathe(0, .545, -.08, [[.19, -.5], [.17, -.2], [.135, .1], [.095, .2], [.05, .235], [0, .243]], '#f6efe2', { sz: .62 }).lathe(0, .752, -.002, [[.074, 0], [.079, .002], [.079, .009], [.074, .012]], '#e2b13c', { shade: 0, sz: 1.12, m: M.chrome }), [-3, -2, -1, 0, 1, 2, 3].forEach(i => { const a = i * .26, h = .013 - Math.abs(i) * .0026; body.ball(Math.sin(a) * .079, .764 + h * .6, Math.cos(a) * .088 - .002, .006, h, .004, '#e2b13c', { shade: 0, m: M.chrome, ry: a }).ball(Math.sin(a) * .079, .762, Math.cos(a) * .092 - .002, .0032, .0032, .003, i % 2 ? '#f3efe6' : '#a3172c', { shade: 0 }); }), posy(body);
    if (look.helmet) { const o = { m: M.paint, shade: 0 }; body.dome(0, .716, -.004, .124, .112, look.helmet, o).cyl(0, .7, -.004, .125, .018, '#1c1c1f', { shade: 0, m: M.matte }).round(0, .722, .128, .15, .01, .06, .005, '#1c1c1f', { shade: 0, m: M.matte, rx: .15 }); for (const s of [-1, 1]) body.rod([s * .1, .7, .0], [s * .03, .558, .05], .005, '#1c1c1f', { m: M.matte }); }
    if (prop === 'fish') { body.cyl(0, .808, .01, .2, .11, '#9b6f3c', { top: 1.2 }); for (const i of [-1, 0, 1]) body.ball(i * .09, .928, .01, .035, .03, .17, '#8fb0bd', { ry: i * .3 }); }
   // hats, veils and coats
    if (body.p.length) put(1, body, (x, y) => y < -.05 ? [1, .6, ...thighs(x, .4)] : null); }
  let from = 0; if (!look.plain) { const hat = B(), head = B(); drawHead(hat, look, skin, 'hat'); if (hat.p.length) put(1, hat); from = parts.reduce((n, p) => n + p[1].p.length / 3, 0); drawHead(head, look, skin, 'face'); put(1, head); }
  let V = parts.reduce((n, p) => n + p[1].p.length / 3, 0), P = new Float32Array(V * 3), N = new Int16Array(V * 4), C = new Uint16Array(V * 3), K = new Uint8Array(V), I = new Uint8Array(V * 4), W = new Uint8Array(V * 4); let n = 0;
  for (const [joint, b, follow] of parts) { const [X, Y, Z] = at[joint], c = b.p.length / 3; for (let i = 0; i < c; i++) for (let q = 0; q < 3; q++) { N[(n + i) * 4 + q] = b.n[i * 3 + q] * 32767; C[(n + i) * 3 + q] = Math.min(1, b.c[i * 3 + q]) * 65535; } K.set(b.k, n);
    for (let i = 0; i < c; i++) { const x = b.p[i * 3], y = b.p[i * 3 + 1], z = b.p[i * 3 + 2], o = n + i, f = follow?.(x, y, z); P[o * 3] = x + X; P[o * 3 + 1] = y + Y; P[o * 3 + 2] = z + Z; if (f) for (let q = 0; q < f.length; q += 2) { I[o * 4 + q / 2] = f[q]; W[o * 4 + q / 2] = Math.round(f[q + 1] * 255); } else { I[o * 4] = joint; W[o * 4] = 255; } } n += c; }
  // The shares of the joints make one whole. A rounding error of 1/255 would throw a corner half a metre away, a hundred metres from the middle of the map.
  for (let i = 0; i < V * 4; i += 4) { let big = i, sum = 0; for (let q = i; q < i + 4; q++) { sum += W[q]; if (W[q] > W[big]) big = q; } W[big] += 255 - sum; }
  if (PHONE) { const t = thin({ position: { array: P, itemSize: 3 }, normal: { array: N, itemSize: 4 }, color: { array: C, itemSize: 3 }, m: { array: K, itemSize: 1 }, skinIndex: { array: I, itemSize: 4 }, skinWeight: { array: W, itemSize: 4 } }, lean ? .016 : .009, from ? [mark, from] : [mark]); ({ position: P, normal: N, color: C, m: K, skinIndex: I, skinWeight: W } = t.attributes); [mark, from = 0] = t.cuts; V = K.length; }
  const shape = () => { const g = new THREE.BufferGeometry(); for (const k in A) g.setAttribute(k, A[k]); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .85, 0), 1.35); return g; }, A = { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true), color: new THREE.BufferAttribute(C, 3, true), m: new THREE.BufferAttribute(K, 1), skinIndex: new THREE.BufferAttribute(I, 4), skinWeight: new THREE.BufferAttribute(W, 4, true) };
  const late = [], whole = shape(), part = (a, b) => { const g = shape(); g.setDrawRange(a, b - a); late.push([g, a, b]); return g; }, bare = from ? part(0, from) : null, extra = from > mark ? part(mark, from) : null; const none = shape(); none.setDrawRange(0, 0);
  const lace = () => weave(whole, { parts: [mark, from].filter((q, i, l) => q > 0 && q < V && q !== l[i - 1]), done: L => { for (const [g, a, b] of late) { g.setIndex(whole.index); const n = L[0].findIndex(r => r[0] === a), e = L[0].findIndex(r => r[0] + r[1] === b); g.userData.levels = L.map(r => [r[n][0], r[e][0] + r[e][1] - r[n][0]]); g.setDrawRange(...g.userData.levels[0]); } } }); if (!PHONE) lace(); return { whole, bare, extra, none, lace: PHONE ? lace : null };
}
// A figure frozen in the position its joints are in now, for bake(). It keeps the drawn head.
function posed(o, inv) {
  const g = o.geometry, S = o.skeleton, J = S.bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, S.boneInverses[i]).premultiply(inv).elements), V = g.attributes.position.count, P = g.attributes.position.array, N = g.attributes.normal.array, I = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, p = new Float32Array(V * 3), n = new Int16Array(V * 3), K = Uint8Array.from(g.attributes.m.array, k => k > 35 && k < 64 ? M.cloth : k);
  for (let i = 0; i < V; i++) {
    const g = i * 3, h = i * 4, x = P[g], y = P[g + 1], z = P[g + 2], s = N[h], t = N[h + 1], u = N[h + 2]; let X = 0, Y = 0, Z = 0, A = 0, B = 0, C = 0;
    for (let q = 0; q < 4; q++) { const w = W[h + q] / 255; if (!w) continue; const m = J[I[h + q]]; X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); Y += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); A += w * (m[0] * s + m[4] * t + m[8] * u); B += w * (m[1] * s + m[5] * t + m[9] * u); C += w * (m[2] * s + m[6] * t + m[10] * u); }
    const l = 32767 / (Math.sqrt(A * A + B * B + C * C) || 1); p[g] = X; p[g + 1] = Y; p[g + 2] = Z; n[g] = A * l; n[g + 1] = B * l; n[g + 2] = C * l;
  }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(p, 3)); f.setAttribute('normal', new THREE.BufferAttribute(n, 3, true)); f.setAttribute('color', new THREE.BufferAttribute(g.attributes.color.array.slice(), 3, true)); f.setAttribute('m', new THREE.BufferAttribute(K, 1)); return f;
}
const inverse = new Map(), still_ = new THREE.Matrix4();
// Many are only drawn once into a crowd or a bus. A phone need not keep their single shapes; those still in use stay.
export const tidy = () => { if (PHONE) wardrobe.clear(); };
export function person(look) {
  // People dressed alike share their shapes, which keeps loading short.
  const id = JSON.stringify(look), kept = wardrobe.get(id), made = kept ?? []; let part = 0; if (!kept) wardrobe.set(id, made);
  const wear = { [look.bottom]: look.skirt ? LOOM : TWILL, [look.top]: M.cloth + (look.print ? 8 + look.print - 1 : 0), [look.sash ?? look.top]: look.sash ? LOOM : M.cloth + (look.print ? 8 + look.print - 1 : 0), [SKIN[look.skin ?? 1] ?? look.skin]: M.skin, [look.hair]: M.hair, [look.cap ?? look.top]: M.cloth }, B = () => { const b = new Builder(M.plain); b.low = !look.fine; b.wear = wear; return b; }, thing = draw => { const n = part++; made[n] ??= (() => { const b = B(); draw(b); return b.geometry(); })(); const m = new THREE.Mesh(made[n], figure); m.castShadow = m.receiveShadow = true; return m; };
  const g = new THREE.Group(), skin = SKIN[look.skin ?? 1] ?? look.skin, prop = look.prop, G = (parent, x, y, z) => { const o = new THREE.Group(); o.position.set(x, y, z); parent.add(o); return o; };
  const hips = G(g, 0, .9, 0), torso = G(hips, 0, 0, 0), legs = [-1, 1].map(s => { const a = G(hips, s * .085, -.02, 0); return { a, k: G(a, 0, -.41, 0) }; }), arms = [-1, 1].map(s => { const a = G(hips, s * .16 * (look.female ? .88 : 1), .402, 0); return { a, k: G(a, 0, -.26, 0) }; });
  made.body ??= dressUp(look, skin, wear); const body = new THREE.SkinnedMesh(made.body.whole, figure), bones = [hips, torso, ...legs.flatMap(l => [l.a, l.k]), ...arms.flatMap(l => [l.a, l.k])], key = !!look.female; body.castShadow = body.receiveShadow = true; body.posed = posed; thrift(body); if (made.body.lace) { const draw = body.onBeforeRender, m = made.body; body.onBeforeRender = (...a) => { if (m.lace) { const l = m.lace; m.lace = null; l(); } draw(...a); }; } body.customDepthMaterial = deep.skin; g.add(body); g.updateMatrixWorld(true); if (!inverse.has(key)) inverse.set(key, bones.map(b => b.matrixWorld.clone().invert())); body.bind(new THREE.Skeleton(bones, inverse.get(key)), still_); body.boundingSphere = made.body.whole.boundingSphere;
  if (prop === 'cricket') arms[0].k.add(g.prop_ = thing(b => b.rod([0, -.28, 0], [0, -.48, .02], .016, '#222').round(0, -1.02, .02, .11, .55, .045, .018, '#d9b77c')));
  // An umbrella hangs closed from the hand and opens only when the arm holds it up over the head.
  if (prop === 'aunty') { const cloth = '#6b2a7a', stick = b => b.rod([0, -.2, 0], [0, -1.0, 0], .009, '#5a3a2a').rod([0, -.2, 0], [0, -.17, .025], .012, '#5a3a2a').rod([0, -.17, .025], [0, -.2, .05], .012, '#5a3a2a'), open = thing(b => stick(b).add(new THREE.ConeGeometry(.55, .2, 10, 1, true).toNonIndexed().rotateX(Math.PI), cloth, 0, -1, 0, 1, 1, 1, { shade: 0 }).add(new THREE.ConeGeometry(.54, .19, 10, 1, true).toNonIndexed().rotateX(Math.PI), cloth, 0, -.995, 0, -1, 1, 1, { shade: 0 })), shut = thing(b => stick(b).lathe(0, 0, 0, [[.006, -.95], [.016, -.9], [.03, -.62], [.034, -.45], [.02, -.41], [.009, -.4]], cloth, { shade: 0 })), up = open.geometry, down = shut.geometry; g.prop_ = shut; shut.updateMatrix = function () { this.geometry = this.parent.parent.matrixWorld.elements[5] < -.3 ? up : down; proto.updateMatrix.call(this); }; arms[0].k.add(shut); }
  // The shoulders go with the back.
  const base = arms.map(l => l.a.position.clone()); hips.updateMatrix = function () { arms.forEach((l, i) => l.a.position.copy(base[i]).applyQuaternion(q2.identity().slerp(torso.quaternion, .8))); proto.updateMatrix.call(this); };
  g.userData = { hips, torso, legs, arms, look, body, shapes: made.body, fold: prop === 'aunty' ? g.prop_ : null }; if (look.hold) handy(g, thing, skin); if (!look.plain) { const pick = body.onBeforeRender; body.onBeforeRender = (r, sc, c, geo) => { pick(r, sc, c, geo); if (g.userData.face === undefined) wanted(g, r, sc, c); }; }
  if (prop === 'goat') { const k = goat(); k.position.set(.55, 0, .15); g.add(k); g.userData.goat = k; }
  return g;
}
// Where the right hand takes hold, seen from the seat, and which way its thumb points; the left hand is the mirror image. bar: a handlebar; rim: a wheel, its middle, its size, how far it leans, and how high on it the hand is.
const bar = (at, thumb) => ({ at, thumb, flat: true }), rim = (c, r, lean, high = .2) => { const u = [0, Math.cos(lean), Math.sin(lean)], a = Math.sin(high), b = Math.cos(high); return { at: [r * b, c[0] + r * a * u[1], c[1] + r * a * u[2]], thumb: [-a, b * u[1], b * u[2]] }; };
const GRIPS = { tuk: bar([.295, .3125, .395], [-1, 0, .05]), bike: bar([.32, .264, .428], [-1, .08, .65]), cycle: bar([.271, .143, .36], [-.25, .85, .5]), tractor: { ...rim([.33, .45], .19, .97), thumb: [-.3, .9, .35] }, car: rim([.469, .51], .165, .45), hatch: rim([.471, .45], .165, .45), van: rim([.4, .51], .165, .45), lorry: rim([.28, .5], .165, .45, .35), bus: rim([.52, .35], .235, 1, .05) };
const WHEEL = ['car', 'hatch', 'van', 'lorry', 'bus'], turned = (a, x) => { const c = Math.cos(x), s = Math.sin(x); return [a[0], a[1] * c + a[2] * s, a[2] * c - a[1] * s]; };
// kind: idle, walk, sit, tuk, bike, cycle, tractor, wave, cheer, drink. t is a running phase, amount scales the stride.
export function pose(p, kind, t = 0, amount = 1) {
  const u = p.userData; if (u.stick) u.stick.visible = false; if (!u.aged) return pose_(p, kind, t, amount); const go = kind === 'walk'; pose_(p, kind, t, go ? amount * .8 - .25 : amount); if (!go && kind !== 'idle' && kind !== 'talk' && kind !== 'wave') return;
  // Old people stoop a little and keep their knees bent; some lean on a stick, which goes down with the other foot.
  const s = go ? Math.sin(t) : 0; u.hips.position.y -= .012; u.torso.rotation.x += .17; for (const [i, l] of u.legs.entries()) { l.a.rotation.x -= .07; l.k.rotation.x += .13; if (go) l.a.rotation.x += (i ? -s : s) * .1; }
  if (u.stick && kind !== 'wave') { const h = Math.cos(t), at = new THREE.Vector3(.235, -.045 + (go ? Math.max(0, h) * .035 : 0), .2 + s * .13); reach(p, 1, at, .30); u.stick.visible = true; const lean = go ? s * .16 - .04 : -.05; p.updateMatrixWorld(true); tq.setFromEuler(E0.set(lean, 0, .03)).premultiply(p.getWorldQuaternion(q0)); u.stick.quaternion.copy(u.arms[1].k.getWorldQuaternion(q1).invert().multiply(tq)); }
}
const proto = THREE.Object3D.prototype, q2 = new THREE.Quaternion(), forth = new THREE.Vector3();
// Feet and wrists of their own for a scanned body. They follow the leg and the arm by themselves, so every pose, seat and grip stays as it is.
export function limber(p) {
  const { hips, legs, arms, body, hands } = p.userData, S = body.skeleton; if (S.bones.length > 10) return S; const bones = [...S.bones], inv = [...S.boneInverses], put = (o, x, y, z, X, Y, Z, turn) => { const j = new THREE.Group(); j.position.set(x, y, z); j.updateMatrix = function () { turn(this.rotation); proto.updateMatrix.call(this); }; o.add(j); bones.push(j); inv.push(new THREE.Matrix4().makeTranslation(-X, -Y, -Z)); };
  // The sole lies flat while the leg stands on it, the heel comes up first when it is left behind, and in the air the toes hang.
  legs.forEach((l, i) => { const s = i ? 1 : -1; put(l.k, s * .005, -.3745, -.012, s * .09, .0955, -.012, r => { forth.set(0, 0, 1).applyQuaternion(q2.copy(hips.quaternion).multiply(l.a.quaternion).multiply(l.k.quaternion)); const t = Math.atan2(-forth.y, Math.hypot(forth.x, forth.z)); r.set(t < 0 ? Math.min(.38, -t * .5) : t < .32 ? -t : Math.min(.22, -.32 + (t - .32) * 1.1), 0, 0); }); });
  arms.forEach((l, i) => { const s = i ? 1 : -1, ax = .16 * (p.userData.look.female ? .88 : 1); put(l.k, 0, -.25, 0, s * ax, .792, 0, r => { if (hands) return; const w = Math.max(-1, Math.min(1, l.a.rotation.x * 1.6)); r.set(-.07 - .11 * w, 0, -s * .05); }); });
  const was = body.skeleton; body.skeleton = new THREE.Skeleton(bones, inv); was.dispose(); return body.skeleton;
}
const E0 = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(); let cane = null;
// Someone's stick, held in the left hand. The handle lies in the palm.
export function giveStick(p) { cane ??= new Builder(M.wood ?? M.matte).rod([0, .02, 0], [0, -.80, 0], .0115, '#5a3a22').rod([0, .025, -.05], [0, .025, .06], .0125, '#4a2e1a').ball(0, -.80, 0, .015, .015, .015, '#1c1a18').geometry(); const m = new THREE.Mesh(cane, figure); m.castShadow = true; m.visible = false; m.position.set(0, -.315, .012); p.userData.arms[1].k.add(m); p.userData.stick = m; }
function pose_(p, kind, t, amount) {
  const { hips, legs, arms, torso, look } = p.userData, set = (o, x = 0, z = 0) => o.rotation.set(x, 0, z), seated = !['idle', 'walk', 'wave', 'cheer', 'air', 'talk', 'crouch'].includes(kind);
  hips.position.y = .9; hips.rotation.set(0, 0, 0); torso.rotation.set(0, 0, 0);
  if (kind === 'walk') {
    // Hips and shoulders turn against each other, the weight moves from foot to foot, and the front knee gives as it lands.
    const s = Math.sin(t), c = Math.cos(t), run = Math.max(0, amount), skirt = look.skirt ? .45 : 1, a = (.53 + (amount > 0 ? .20 : .37) * amount) * skirt, w = (look.female ? 1.5 : 1) * (1 - run * .4);
    hips.position.y = .885 - .03 * run + (1 - Math.abs(s)) * .03 * skirt * (1 - run) + run * Math.abs(s) * .055; hips.rotation.set(.04 + .15 * run, s * .11, c * .035 * w); torso.rotation.set(.02, -s * (.2 + .16 * run), -c * .05 * w);
    [s, -s].forEach((f, i) => { const swing = Math.max(0, i ? -c : c), land = Math.max(0, f) * Math.max(0, i ? c : -c); set(legs[i].a, -f * a - .06 - (.20 + swing * .30) * run * skirt, (i ? -1 : 1) * .02 * run); set(legs[i].k, (swing * (.85 + 1.05 * run) + land * (.45 + .1 * run) + .07 + (.20 + .22 * Math.max(0, f)) * run) * (.5 + .5 * skirt)); });
    [s, -s].forEach((f, i) => { const back = -f, k = i ? 1 : -1; set(arms[i].a, f * (.42 + .4 * run) + .05 - .2 * run, k * (.1 + .1 * run)); set(arms[i].k, -.22 - 1.25 * run - Math.max(0, back) * .3); }); if (look.prop === 'bride') clasp(p); return;
  }
  const breath = Math.sin(t * 1.7) * .014; torso.scale.set(1, 1 + breath * .4, 1 + breath);
  if (kind === 'crouch') { // one knee on the ground, a hand on the other
    hips.position.y = .5; hips.rotation.x = .3; torso.rotation.x = .1 + breath; set(legs[0].a, -1.75, -.1); set(legs[0].k, 1.52); set(legs[1].a, -.42, .08); set(legs[1].k, 1.72); set(arms[0].a, -.9, -.05); set(arms[0].k, -.35); set(arms[1].a, -.62, .12); set(arms[1].k, -.75); return;
  }
  if (kind === 'idle' || kind === 'wave' || kind === 'talk') { const q = Math.sin(t * .55), z = q * .028; hips.rotation.z = z; torso.rotation.set(breath, Math.sin(t * .37) * .07, -z * 1.4); for (const [i, l] of legs.entries()) { set(l.a, -.02, -z + (i ? .035 : -.035)); set(l.k, .04 + Math.max(0, i ? q : -q) * .16); } set(arms[0].a, .04 + breath, -.11 - z * .5); set(arms[1].a, .03 - breath, .11 - z * .5); set(arms[0].k, -.22 - breath * 2); set(arms[1].k, -.26 + breath * 2); if (kind === 'wave') { set(arms[0].a, 0, -2.6 + Math.sin(t * 6) * .1); set(arms[0].k, 0, (look.prop === 'aunty' ? 0 : -.35) + Math.sin(t * 6 - .6) * .3); } if (kind === 'talk') { const g = Math.sin(t * 2.3), k = Math.sin(t * 3.1 + 1); set(arms[1].a, -.42 - g * .16, .16 + k * .08); set(arms[1].k, -1.15 + k * .32); set(arms[0].a, -.16 + k * .08, -.12); set(arms[0].k, -.55 - g * .22); torso.rotation.y += g * .05; } if (look.prop === 'bride') { if (kind === 'idle') clasp(p); else if (kind === 'wave') { const w = arms[0].a.quaternion.clone(), e = arms[0].k.quaternion.clone(); clasp(p); arms[0].a.quaternion.copy(w); arms[0].k.quaternion.copy(e); } else { const w = arms[1].a.quaternion.clone(), e = arms[1].k.quaternion.clone(); clasp(p); arms[1].a.quaternion.copy(w); arms[1].k.quaternion.copy(e); } } return; }
  if (!seated) { for (const l of legs) { set(l.a, kind === 'air' ? -.5 : 0); set(l.k, kind === 'air' ? .9 : 0); } set(arms[0].a, .02, -.1); set(arms[1].a, .02, .1); set(arms[0].k, -.18); set(arms[1].k, -.18); if (kind === 'wave') { set(arms[0].a, 0, -2.75 + Math.sin(t * 6) * .22); set(arms[0].k, 0, look.prop === 'aunty' ? 0 : -.3); } if (kind === 'cheer') for (const i of [0, 1]) set(arms[i].a, 0, (i ? 1 : -1) * (2.7 + Math.sin(t * 9) * .2)); return; }
  hips.position.y = 0; const S = { sit: [-1.5, 1.45, -.55, -1.1, .1], tuk: [-1.52, 1.0, -.95, -.42, .1], bike: [-1.05, 1.35, -1.0, -.12, .22], cycle: [-1, 1.2, -1.15, 0, .3], tractor: [-1.3, 1.1, -.95, -.5, .1], car: [-1.5, .42, -1.1, -.62, .02], drink: [-1.5, 1.45, -.6, -1.2, .02], pillion: [-1.15, 1.45, -.75, -.5, .12], guest: [-1.5, .42, -.5, -1, .02] }[WHEEL.includes(kind) ? 'car' : kind] ?? [-1.5, 1.45, -.5, -1, 0];
  hips.rotation.x = S[4]; for (const i of [0, 1]) { const k = i ? 1 : -1, turn = kind === 'cycle' ? Math.sin(t + i * Math.PI) * .42 : 0; set(legs[i].a, S[0] - S[4] + turn, k * (kind === 'bike' || kind === 'pillion' ? .3 : .1)); set(legs[i].k, S[1] - turn * .8); set(arms[i].a, S[2], k * -.12 + (kind === 'bike' || kind === 'cycle' ? k * .2 : 0)); set(arms[i].k, S[3]); }
  // Hands on the handlebar or the wheel.
  if (GRIPS[kind]) for (const i of [0, 1]) { const g = GRIPS[kind], s = i ? 1 : -1, way = g => turned([g[0] * s, g[1], g[2]], S[4]), pole = g.flat && kind !== 'cycle' ? [s, -.45, -.3] : [s * .8, -1, -.35];
    if (p.userData.hands) { const r = p.userData.hands[i].grips.at(-1).userData.r; show(p.userData.hands[i], r); lay(p, i, [(i ? -1 : 1) * HOLD(r), -.062, 0], way(g.at), way(g.thumb), pole); } else { const q = way(g.at); reach(p, i, v3([q[0] + (g.flat ? 0 : s * .03), q[1] + (g.flat ? .03 : 0), q[2]]), .31, g.flat ? [s, .1, -.2] : [s * .8, -1, -.35]); } }
  if (kind === 'sit' || kind === 'guest') for (const i of [0, 1]) rest(p, i); if (kind === 'cards') { rest(p, 0, 0); hold(p, 0, [-.052, .275, .27], UPWARD, .012); hold(p, 1, [.052, .275, .27], UPWARD, .012); }
}

// A leg bent so that the ankle stands z ahead of the hip and y below it.
const THIGH = .41, SHIN = .47;
export function plant(l, z, y, out = 0) { const d = Math.min(THIGH + SHIN - .002, Math.hypot(z, y)), k = Math.PI - Math.acos((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN)), a = Math.atan2(z, y) + Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d)); l.a.rotation.set(-a, 0, out); l.k.rotation.set(k, 0, 0); }
// Low to the ground, standing still or creeping. t: phase of the steps, go: 0 to 1.
export function sneak(p, t, go, idle) {
  const { hips, legs, arms, torso, look } = p.userData, s = Math.sin(t), c = Math.cos(t), b = Math.sin(idle * 1.7) * .012, w = look.skirt ? .55 : 1, y = .575 + .055 * go + Math.abs(c) * .018 * go; hips.position.y = y; hips.rotation.set(.34, s * .1 * go, 0); torso.rotation.set(.16 + b, -s * .16 * go, 0);
  [s, -s].forEach((f, i) => { const swing = Math.max(0, i ? -c : c) * go, stand = i ? -.13 : .15, z = stand * (1 - go) + f * .24 * go * w; plant(legs[i], z, y - .035 - swing * .11, (i ? 1 : -1) * .1); legs[i].a.rotation.x -= .34; });
  [s, -s].forEach((f, i) => { const k = i ? 1 : -1; arms[i].a.rotation.set(-.62 - f * -.22 * go + b, 0, k * .16); arms[i].k.rotation.set(-1.0 - b * 2, 0, 0); });
}
// In the air. up: how fast one rises, run: 0 from standing, 1 at full speed, lead: which leg goes first.
export function leap(p, up, run, lead) {
  const { hips, legs, arms, torso, look } = p.userData, r = Math.max(0, Math.min(1, up / 3.4)), f = Math.max(0, Math.min(1, -up / 3.6)), top = 1 - Math.max(r, f), w = look.skirt ? .5 : 1, q = run, m = 1 - run; hips.position.y = .9; hips.rotation.set(.05 + .12 * q - .06 * f, 0, 0); torso.rotation.set(.04 + .12 * top + .1 * f, 0, 0);
  for (const i of [0, 1]) { const first = i === lead, k = i ? 1 : -1, l = legs[i], a = arms[i], R = first ? [-1.15 - .1 * top + .45 * f, .95 + .25 * top - .65 * f] : [.52 - .25 * top - .55 * f, .75 + .45 * top - .55 * f], J = [.1 * r - .62 * top - .42 * f, .22 * r + 1.12 * top + .5 * f]; l.a.rotation.set((R[0] * q + J[0] * m) * w, 0, k * (.04 + .06 * f)); l.k.rotation.set((R[1] * q + J[1] * m) * (.4 + .6 * w), 0, 0);
    a.a.rotation.set(m * (-2.35 * r - 1.25 * top - .55 * f) + q * (first ? .75 : -1.15) * (1 - .5 * f), 0, k * (.18 + .3 * top + .62 * f)); a.k.rotation.set(-.35 - .35 * top - .8 * q * (1 - f), 0, 0); }
}
// Ease from the pose a person was in towards the one just set. k: 1 takes the new pose at once.
export function settle(p, k) {
  const { hips, torso, legs, arms } = p.userData, list = p.userData.joints ??= [hips, torso, ...legs.flatMap(l => [l.a, l.k]), ...arms.flatMap(l => [l.a, l.k])].map(o => ({ o, q: o.quaternion.clone(), y: o.position.y }));
  for (const j of list) { if (k < 1) { j.o.quaternion.copy(j.q.slerp(j.o.quaternion, k)); if (j.o === hips) j.o.position.y = j.y + (j.o.position.y - j.y) * k; } else j.q.copy(j.o.quaternion); j.y = j.o.position.y; }
}

// Arms that reach for a point. Everything is measured from the hips.
const UPWARD = [0, 1, .12], X = new THREE.Vector3(1, 0, 0), v3 = (a = [0, 0, 0]) => new THREE.Vector3(...a), from = new THREE.Matrix4(), to = new THREE.Matrix4(), tq = new THREE.Quaternion();
// Bend the arm so the point tip metres below its elbow lands on target, with the elbow towards pole. Returns the way the forearm points.
export function reach(p, i, target, tip = .284, pole = [i ? .75 : -.75, -1, -.35]) {
  const { a, k } = p.userData.arms[i], L = .26, u = target.clone().sub(a.position), d = Math.min(L + tip - .003, Math.max(.1, u.length())); u.normalize();
  const bend = Math.acos(Math.max(-1, Math.min(1, (d * d - L * L - tip * tip) / (2 * L * tip)))), P = v3([0, -(L + tip * Math.cos(bend)) / d, tip * Math.sin(bend) / d]), e = v3([0, -P.z, P.y]); k.rotation.set(-bend, 0, 0);
  const E = v3(pole).addScaledVector(u, -v3(pole).dot(u)).normalize(); to.makeBasis(v3().crossVectors(u, E), u, E); from.makeBasis(X, P, e).transpose(); a.quaternion.setFromRotationMatrix(to.multiply(from));
  return v3([0, -1, 0]).applyQuaternion(k.quaternion).applyQuaternion(a.quaternion);
}
// Put a spot on the hand at a point, thumb side along thumb, and let the wrist turn no more than it has to.
export function lay(p, i, spot, target, thumb, pole) {
  const h = p.userData.hands[i], A = v3(thumb).normalize(), T = v3(target), F = v3([0, 0, 1]), m = new THREE.Matrix4(); let dir = F.clone();
  for (let n = 0; n < 5; n++) { F.copy(dir).addScaledVector(A, -dir.dot(A)).normalize(); m.makeBasis(v3().crossVectors(A, F), F.clone().negate(), A); dir = reach(p, i, T.clone().sub(v3(spot).applyMatrix4(m)), WRIST, pole); }
  F.copy(dir).addScaledVector(A, -dir.dot(A)).normalize(); m.makeBasis(v3().crossVectors(A, F), F.clone().negate(), A); const { a, k } = p.userData.arms[i]; h.w.quaternion.copy(tq.copy(a.quaternion).multiply(k.quaternion).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(m)));
}
// The same with the whole hand turned as asked: thumb side along A, fingers along F. k: how much of it the wrist has done.
export function brace(p, i, spot, target, A, F, k = 1, pole) {
  const m = new THREE.Matrix4().makeBasis(v3().crossVectors(A, F), F.clone().negate(), A), dir = reach(p, i, target.clone().sub(v3(spot).applyMatrix4(m)), WRIST, pole), { a, k: e } = p.userData.arms[i]; tq.copy(a.quaternion).multiply(e.quaternion).invert().multiply(new THREE.Quaternion().setFromRotationMatrix(m)); p.userData.hands[i].w.quaternion.identity().slerp(tq, k); return dir; // the way the forearm points
}
export const curled = (p, i, r) => show(p.userData.hands[i], r), letGo = (p, i) => { const h = p.userData.hands?.[i]; if (h) { show(h, 0); h.w.quaternion.identity(); } };
const show = (h, grip) => { h.open.visible = !grip; for (const g of h.grips) g.visible = g.userData.r === grip; };
const hold = (p, i, at, up, r) => { show(p.userData.hands[i], r); lay(p, i, [(i ? -1 : 1) * HOLD(r), -.055, 0], at, up); };
export const clench = (p, on) => { for (const h of p.userData.hands ?? []) show(h, on ? h.grips.at(-1).userData.r : 0); }; // both fists
export const grasp = hold, openHand = (p, i) => { if (p.userData.hands) show(p.userData.hands[i], 0); };
// A hand resting on its thigh.
function rest(p, i, bend = 0) { const s = i ? 1 : -1; if (p.userData.hands) { show(p.userData.hands[i], 0); lay(p, i, [i ? -.0145 : .0145, -.034, .004], [s * .118, .056 + bend, .245], [-s, 0, .25]); } else reach(p, i, v3([s * .118, .075, .26])); }

// Things to eat and drink. Each stands upright round its middle, and shrinks as it is finished.
export const clear = new THREE.MeshPhysicalMaterial({ color: '#e6f3f3', transparent: true, opacity: .20, roughness: .03, metalness: .06, clearcoat: 1, clearcoatRoughness: .02, ior: 1.5, reflectivity: 1, envMapIntensity: 1.55, depthWrite: false, side: THREE.DoubleSide });
const slab = (R, y0, y1, thick) => { const s = new THREE.Shape(), n = 9, at = y => Math.sqrt(Math.max(0, R * R - y * y)); for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; i ? s.lineTo(at(y), y) : s.moveTo(at(y), y); } for (let i = n; i >= 0; i--) { const y = y0 + (y1 - y0) * i / n; s.lineTo(-at(y), y); } return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: .0015, bevelThickness: .004, bevelSegments: 1, curveSegments: 4 }).translate(0, 0, -thick / 2).rotateY(Math.PI / 2).toNonIndexed(); };
export const FOOD = {
  plain: { r: .03, top: .043, tea: '#a83c10' }, milk: { r: .03, top: .043, tea: '#c58a52' },
  wade: { r: .012, top: .058, bites: 4, draw(b, k) { const y0 = -.034 + k * .023; b.add(slab(.046, y0 - .012, y0 + .011, .014), '#a9621f', 0, .012, 0, 1, 1, 1, { shade: 0 }); for (let i = 0; i < 9; i++) { const y = y0 - .008 + (i * .37 % 1) * .015, z = (i * .61 % 1 - .5) * .07; if (y * y + z * z < .0018) b.ball(i % 2 ? .011 : -.011, .012 + y, z, .004, .0055, .006, i % 3 ? '#c9812c' : '#6f3a12', { shade: 0 }); } if (k > 1) b.ring(.012, .024, 0, .013, .0045, '#e0713a'); } },
  bun: { r: .03, top: .07, bites: 4, draw(b, k) { const y = -.055 + k * .029, w = [.026, .031, .031, .022][k]; b.ball(0, y + .0145, 0, w, .0205, w * .92, '#b8702a', { shade: 0 }).ball(0, y + .0145, w * .35, w * .72, .0185, w * .62, '#cf8d3e', { shade: 0 }); if (k < 3) b.ball(0, y + .028, 0, w * .62, .008, w * .56, '#e9d3a2', { shade: 0 }).ball(.004, y + .031, .003, w * .32, .008, w * .3, '#7a4a2a', { shade: 0 }); } },
  coconut: { both: true, tea: '#e8dfb8' },
};
function handy(p, thing, skin) {
  const { arms, hips, look } = p.userData, group = (parent, ...m) => { const g = new THREE.Group(); if (m.length) g.add(...m); g.visible = false; parent.add(g); return g; }, glassy = pts => new THREE.Mesh(new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), 24), clear), items = {};
  p.userData.hands = arms.map(({ k }, i) => { const w = new THREE.Group(), s = i ? 1 : -1; w.position.y = -WRIST; k.add(w); const open = thing(b => drawHand(b, look, skin, s, WRIST)), grips = (look.hold === 'free' ? [.045, .03, .017] : [.03, .012]).map(r => { const g = thing(b => drawHand(b, look, skin, s, WRIST, r)); g.userData.r = r; g.visible = false; return g; }); w.add(open, ...grips); if (look.hold === 'free') w.add(thing(b => b.ball(0, .002, 0, .0205, .026, .0265, skin, { shade: 0 }))); return { w, open, grips }; });
  if (look.hold === 'cards') { const m = thing(b => { for (let k = 0; k < 5; k++) b.box((k - 2) * .021, -.045 - Math.abs(k - 2) * .004, -k * .0012, .056, .088, .001, '#f3eee0', { rz: (2 - k) * .16, shade: 0 }).box((k - 2) * .021, -.04 - Math.abs(k - 2) * .004, .0008 - k * .0012, .046, .078, .0006, '#a02c22', { rz: (2 - k) * .16, shade: 0 }); }); m.position.set(0, .315, .275); m.rotation.x = -.3; hips.add(m); return; }
  if (!look.fine || look.hold === 'free') return;
  for (const [id, f] of Object.entries(FOOD)) {
    if (f.both) { const g = group(hips, thing(b => { b.lathe(0, 0, 0, [[0, -.1], [.045, -.093], [.074, -.05], [.082, 0], [.072, .05], [.05, .08]], '#d5792a').cyl(0, .078, 0, .052, .009, '#efe3bd', { shade: 0 }).cyl(0, .0835, 0, .027, .004, '#4a3a22', { shade: 0 }).rod([.004, .03, 0], [0, .162, -.036], .0036, '#d8362c'); })); items[id] = { g }; continue; }
    const g = group(p.userData.hands[0].w), parts = []; g.position.set(HOLD(f.r), WRIST - .305, 0); g.rotation.x = Math.PI / 2;
    if (f.tea) { const tea = thing(b => b.lathe(0, 0, 0, [[0, 0], [.0222, 0], [.0282, .072], [0, .0724]], f.tea, { shade: 0, m: M.matte })); tea.position.y = -.039; g.add(tea, glassy([[0, -.043], [.0235, -.043], [.0255, -.036], [.0305, .043], [.0295, .043], [.0245, -.034], [0, -.036]])); items[id] = { g, tea }; }
    else { for (let k = 0; k < f.bites; k++) { const m = thing(b => f.draw(b, k)); parts.push(m); g.add(m); } items[id] = { g, parts }; }
  }
  p.userData.items = items;
}
// Eating and drinking, t seconds after it was served. Returns how many mouthfuls are gone.
const MOUTH = [0, .633, .117], LAP = [-.085, .2, .285], mixed = (a, b, k) => a + (b - a) * k, soft = (a, b, v) => { const k = Math.max(0, Math.min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
export const mouthfuls = id => FOOD[id]?.bites ?? 6;
export function savour(p, id, t) {
  const { hips, legs, items } = p.userData, f = FOOD[id], all = mouthfuls(id), round = f?.bites ? 4.4 : 6.4, u = t % round, n = Math.floor(t / round), gone = Math.min(all, n + (u > (f?.bites ? 2.05 : 3.3) ? 1 : 0)), over = !f || n >= all;
  pose(p, 'sit', t); for (const [k, i] of Object.entries(items)) i.g.visible = k === id && !(over && f.bites); if (over && (!f || f.bites)) { const k = f ? soft(0, .9, t - all * round) : 1; if (k < 1) lay(p, 0, [mixed(.0255, .0145, k), mixed(-.055, -.034, k), .004 * k], LAP.map((a, i) => mixed(a, [-.118, .056, .245][i], k)), [k, 1 - k, .25 * k - .1 * (1 - k)]); return all; }
  const up = over ? 0 : f.bites ? soft(.9, 1.75, u) * (1 - soft(2.35, 3.1, u)) : soft(1.5, 2.6, u) * (1 - soft(4.1, 5.1, u)), item = items[id], left = 1 - gone / all, lean = -.07 * up * (f.bites ? -.6 : 1), mix = (a, b) => a + (b - a) * up; hips.rotation.x += lean; for (const l of legs) l.a.rotation.x -= lean;
  if (f.both) { const c = [0, mix(.2, .468), mix(.275, .165)], tip = -.02 - .1 * up; item.g.position.set(...c); item.g.rotation.x = tip; for (const i of [0, 1]) { show(p.userData.hands[i], 0); lay(p, i, [i ? -.0145 : .0145, -.045, 0], [(i ? 1 : -1) * .083, c[1] - .012, c[2] + .012], [i ? -.12 : .12, 1, -.35 - .2 * up]); } return gone; }
  const tilt = f.bites ? mix(.1, .62) : mix(0, 1.02 + .3 * (1 - left)), top = f.bites ? f.top - .028 * Math.min(gone, all - 1) * (id === 'wade' ? .8 : 1) : f.top, A = [0, Math.cos(tilt), -Math.sin(tilt)], B = [0, -Math.sin(tilt), -Math.cos(tilt)], rim = f.bites ? 0 : f.r, away = Math.sin(up * Math.PI) * .05, L = LAP;
  const at = [0, 1, 2].map(i => mix(L[i], MOUTH[i] - A[i] * top - B[i] * rim)); at[2] += away; hold(p, 0, at, A, f.r);
  if (item.tea) { item.tea.visible = left > .01; item.tea.scale.set(1, Math.max(.02, left * .92), 1); } else item.parts.forEach((m, k) => { m.visible = k < all - gone; });
  return gone;
}
// Skirts and sarongs are modelled standing, so seated figures use trousers of the same cloth.
export const seatedLook = l => ({ ...l, skirt: false, prop: ['aunty', 'goat', 'cricket'].includes(l.prop) ? null : l.prop });
export function statue(look, kind, t = 1) { const p = person(kind === 'idle' || kind === 'wave' ? look : seatedLook(look)); pose(p, kind, t); return p; }

export const goat = () => new Beast('goat', 'nanny').group;
const W = '#e9e6dc';
export const CROWD = [
  { skin: 0, top: W, bottom: '#35617c', skirt: true, hair: '#151210', moustache: true }, { skin: 1, top: '#a8432c', bottom: '#2b3542', hair: '#151210' }, { skin: 2, top: '#3d7a6d', bottom: '#7a5a3a', skirt: true, hair: '#1d1512' },
  { skin: 1, top: '#c79a2e', bottom: '#5b2a68', skirt: true, hair: '#151210', female: true, sash: '#5b2a68' }, { skin: 0, top: '#50669e', bottom: '#3a302b', hair: '#77736e', moustache: true }, { skin: 1, top: '#a84a63', bottom: '#a84a63', skirt: true, hair: '#151210', female: true },
];
// Who is at the wheel in the traffic, and riding along.
const DRIVERS = [['#e9e4d6', '#35404f', '#151210', 1], ['#5d7f9b', '#2f3a4b', '#151210'], ['#a8432c', '#3a302b', '#1d1512', 1], ['#c79a2e', '#2b3542', '#151210'], ['#6f8f63', '#3a302b', '#77736e', 1], ['#8a5a77', '#2f3a4b', '#151210']];
export const driverLook = i => { const [top, bottom, hair, moustache] = DRIVERS[i % 6]; return { skin: i % 3, top, bottom, hair, moustache: !!moustache }; };
// A still group of people for back seats: places are [x, y, z].
export function riders(places, seed, inside) { const g = new THREE.Group(), r = random(seed); for (const [x, y, z] of places) { const fem = r() < .5, i = Math.floor(r() * 30), l = { ...driverLook(i), female: fem, helmet: inside === 'bike' ? '#a3241c' : null, moustache: false, plain: inside === 'bus', legless: !['tuk', 'bike', 'bus'].includes(inside), top: ['#d9d2c0', '#a84a63', '#50669e', '#3d7a6d', '#c79a2e', '#a8432c'][i % 6] }, p = person(l); pose(p, inside === 'bike' ? 'pillion' : 'sit', i); p.position.set(x, y, z); p.rotation.y = inside === 'bike' ? 0 : (r() - .5) * .5; g.add(p); } return settled(bake(g, gloss, .02)); }
// Shaking an arm out of the window at whoever is in the way.
export function shake(p, t, side = 0) { const { arms, torso } = p.userData; arms[side].a.rotation.set(-.5, 0, (side ? 1 : -1) * (1.75 + Math.sin(t * 11) * .3)); arms[side].k.rotation.set(-.35 - Math.sin(t * 11) * .3, 0, 0); torso.rotation.y = (side ? 1 : -1) * .3; }
export const HERO = { skin: 1, top: '#7f9fbd', bottom: '#2f3a4b', hair: '#13100e', cap: '#b3271f', fine: true };
