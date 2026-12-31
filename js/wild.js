// The sculpted animals: art/models/animals.glb, made by tools/models/animals.mjs on the same bones as the shapes grown in animals.js.
// If the file does not come, or not in time, body() gives null and the older shapes are drawn.
import * as THREE from 'three';
import { M } from './builder.js';

const got = new Map(), LATE = 9000; let shut = false;
const TAGS = ['', 'nose', 'ear', 'claw', 'rim', 'skin', 'horn', 'tusk', 'tuft', 'lip', 'pad', 'wing'], MADE_OF = { nose: M.leather, claw: M.leather, rim: M.leather, lip: M.leather, ear: M.skin, skin: M.skin, pad: M.skin, horn: M.leather, tusk: M.paint, tuft: M.hair };
export async function wild(small) {
  const load = async () => {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]), { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(`../art/models/animals${small ? '_1' : ''}.glb`, import.meta.url).href); scene.updateMatrixWorld(true);
    if (!shut) scene.traverse(o => { if (o.isMesh) got.set(o.name, o); });
  };
  try { await Promise.race([load(), new Promise((_, no) => setTimeout(() => no(new Error('late')), LATE))]); } catch (e) { got.clear(); console.info('The sculpted animals did not come; their older shapes are drawn.', e?.message ?? ''); } shut = true;
}
export const sculpted = kind => got.has(kind);
// The skin of one animal for a SkinnedMesh. Besides the usual there is shade (how dark the folds are), tag (nose, hoof...) and how much of it.
export function body(kind, own = M.fur) {
  const o = got.get(kind); if (!o) return null; const g = o.geometry, A = g.attributes, C = A.color, old = g.index, n = C.count, v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld), kindOf = i => C.getW(i) && C.getZ(i) > .5 ? MADE_OF[TAGS[Math.round(C.getY(i) * 25.5)]] ?? own : own;
  // A triangle is of one stuff only: where two meet, the points between them are there twice.
  const from = Array.from({ length: n }, (_, i) => i), stuff = from.map(kindOf), twin = new Map(), ix = new Uint32Array(old.count); for (let q = 0; q < old.count; q += 3) { const t = [0, 1, 2].map(k => old.getX(q + k)), s = t.map(i => stuff[i]), m = s[1] === s[2] ? s[1] : s[0]; t.forEach((i, k) => { if (stuff[i] !== m) { const key = i * 64 + m; if (!twin.has(key)) { twin.set(key, from.length); from.push(i); stuff.push(m); } i = twin.get(key); } ix[q + k] = i; }); }
  const N = from.length, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), J = new Uint8Array(N * 4), W = new Float32Array(N * 4), S = new Float32Array(N * 3); from.forEach((i, k) => { v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld).toArray(P, k * 3); v.fromBufferAttribute(A.normal, i).applyNormalMatrix(nm).toArray(Q, k * 3); for (let c = 0; c < 4; c++) { J[k * 4 + c] = A._j.array[i * (A._j.isInterleavedBufferAttribute ? A._j.data.stride : 4) + (A._j.offset ?? 0) + c]; W[k * 4 + c] = A._w.getComponent(i, c); } S.set([C.getX(i), Math.round(C.getY(i) * 25.5), C.getZ(i)], k * 3); });
  if (A._j.isInterleavedBufferAttribute) from.forEach((i, k) => { for (let c = 0; c < 4; c++) J[k * 4 + c] = A._j.getComponent(i, c); });
  const out = new THREE.BufferGeometry(), set = (k, a, w) => out.setAttribute(k, new THREE.BufferAttribute(a, w)); set('position', P, 3); set('normal', Q, 3); set('skinIndex', J, 4); set('skinWeight', W, 4); set('m', Float32Array.from(stuff), 1); out.setIndex(new THREE.BufferAttribute(N < 65536 ? Uint16Array.from(ix) : ix, 1)); out.userData.marks = S; g.dispose(); got.set(kind, { ...o, geometry: null, done: true }); return out;
}

// What the marked places are coloured like: the same on every coat unless the coat says otherwise.
const PINK = '#c08a78', TINT = {
  dog: { nose: '#14100f', ear: '#a9745f', claw: '#2b2320', rim: '#1d1412', lip: '#2a1a16' }, cat: { nose: '#b9695f', ear: '#cf9a8c', claw: '#e8dfd0', rim: '#3a2620', lip: '#5e3a32' },
  cow: { nose: '#2a211d', ear: '#b48873', claw: '#2b221c', rim: '#241915', lip: '#33251f', skin: '#c39a86', tuft: '#2c211b' }, buffalo: { nose: '#1b1817', ear: '#6b554c', claw: '#1f1b19', rim: '#1a1514', lip: '#241e1c', tuft: '#1b1716' },
  goat: { nose: '#4a322b', ear: '#c39482', claw: '#33271f', rim: '#2e1f1a', lip: '#4b322b', skin: '#c99c8a' }, monkey: { ear: '#a67c63', rim: '#5a382c', skin: '#b48a6d', lip: '#6b3f33', pad: '#5b4137' }, hen: { skin: '#b8332a', horn: '#c99a3a', claw: '#7a6238', rim: '#c4553f', wing: '#6d3a1c' }, rooster: { skin: '#b3241c', horn: '#c59236', claw: '#75592f', rim: '#c24a35', tusk: '#efe4d2', wing: '#12352c' }, crow: { horn: '#1b1b1d', claw: '#0e0e0f', rim: '#1f1e20', wing: '#0c0d12' }, egret: { horn: '#1d1b19', claw: '#121110', rim: '#d9c46a', wing: '#eeeae0' }, peacock: { horn: '#8d8372', claw: '#4c453b', rim: '#e9e5da', wing: '#8c6a3f' },
  elephant: { claw: '#c2b39c', rim: '#3a322e', tuft: '#231f1c', pad: '#4a4340' },
}, OWN = { 'cow cream': { nose: '#4a3a33', lip: '#5a453c' }, 'cat patch': { nose: '#c98077' }, 'hen blackhen': { wing: '#171515', horn: '#5d5a52' }, 'hen whitehen': { wing: '#d8ccb4' }, 'dog white': { nose: '#2a1d1a' } };
const c1 = new THREE.Color();
export const tint = (kind, coat) => { const T = { ...TINT[kind], ...OWN[`${kind} ${coat}`] }, L = TAGS.map(t => T[t] ? new THREE.Color(T[t]) : null); return (c, marks, i) => { const t = L[marks[i * 3 + 1]], w = marks[i * 3 + 2]; if (t && w > .02) c.lerp(t, w); c.multiplyScalar(marks[i * 3]); }; };

// An eye: one ball with pupil, iris, dark ring and white, looking to the side by yaw. shape: round, slit (standing), bar (lying).
export function orb(b, [x, y, z], r, yaw, { iris = '#4b2814', edge = '#1d0f08', white = '#8a7a6c', pupil = .42, size = .92, shape = 'round', light = .13 } = {}) {
  const c = new THREE.Color(), cy = Math.cos(yaw), sy = Math.sin(yaw), n = 14, f = a => shape === 'slit' ? 1 / Math.hypot(Math.cos(a) / .34, Math.sin(a) / 1.25) : shape === 'bar' ? 1 / Math.hypot(Math.cos(a) / 1.35, Math.sin(a) / .5) : 1;
  const rings = [[() => 0, '#060504'], [a => pupil * f(a), '#060504'], [a => pupil * f(a) + .03, iris, 1.25], [a => Math.max(size * .72, pupil * f(a) + .05), iris, 1], [() => size, edge], [() => size + .12, white, .75], [() => 1.75, white, .5]].map(([p, k, l = 1]) => [p, c.set(k).multiplyScalar(l).toArray()]), at = (i, j) => { const a = j / n * 6.2832, p = rings[i][0](a), s = Math.sin(p), X = s * Math.cos(a), Y = s * Math.sin(a), Z = Math.cos(p), k = rings[i][1]; return [[X * cy + Z * sy, Y, Z * cy - X * sy], k]; };
  const put = ([d, k]) => { b.p.push(x + d[0] * r, y + d[1] * r, z + d[2] * r); b.n.push(...d); b.c.push(...k); b.k.push(M.glass); };
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const A = at(i, j), B = at(i, j + 1), C = at(i + 1, j + 1), D = at(i + 1, j); if (i) for (const q of [A, C, B]) put(q); for (const q of [A, D, C]) put(q); }
  if (light) { const up = .5, s = r * 1.0; b.ball(x + Math.sin(yaw + .28) * s * Math.cos(up), y + Math.sin(up) * s, z + Math.cos(yaw + .28) * s * Math.cos(up), r * light, r * light, r * light, '#ffffff', { shade: 0 }); }
}
// A smooth horn, tusk or beak through the points. thick(t), colour(t), ring(t): how much it swells there.
export function sweep(b, pts, thick, colour, kind = M.leather, { sides = 10, steps = 4, ring = null, flat = 1, side = [1, 0, 0] } = {}) {
  const L = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'centripetal'), n = (pts.length - 1) * steps, c = new THREE.Color(), R = [], S = new THREE.Vector3(...side), t0 = L.getTangent(0); let u = S.addScaledVector(t0, -S.dot(t0)).normalize();
  for (let i = 0; i <= n; i++) { const t = i / n, T = L.getTangent(t), p = L.getPoint(t); u = u.clone().addScaledVector(T, -u.dot(T)).normalize(); const w = new THREE.Vector3().crossVectors(T, u), r = thick(t) * (1 + (ring ? ring(t) : 0)), k = c.set(colour(t)).toArray(), row = []; for (let j = 0; j <= sides; j++) { const a = j / sides * 6.2832, N = u.clone().multiplyScalar(Math.cos(a) * flat).addScaledVector(w, Math.sin(a)); row.push([p.clone().addScaledVector(N, r), u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a) * flat).normalize(), k]); } R.push(row); }
  const put = ([p, N, k]) => { b.p.push(p.x, p.y, p.z); b.n.push(N.x, N.y, N.z); b.c.push(k[0], k[1], k[2]); b.k.push(kind); }; for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) for (const q of [R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i][j], R[i + 1][j + 1], R[i + 1][j]]) put(q);
}
const mixed = (a, b) => { const A = new THREE.Color(a), B = new THREE.Color(b), c = new THREE.Color(); return t => c.copy(A).lerp(B, Math.min(1, Math.max(0, t))).clone(); };

// Eyes with their lids, horns, tusks, whiskers for the sculpted heads. b: always seen, l: the lids, seen when it sleeps or blinks.
export function bits(kind, coat, base, b, l) {
  const eyes = (p, r, yaw, look, lid = base) => { for (const s of [-1, 1]) { const at = [p[0] * s, p[1], p[2]]; orb(b, at, r * .97, s * yaw * .8, look); const R = r * 1.2; l.ball(...at, R, R, R, lid, { shade: .15, ry: s * yaw }); const arc = [-1, -.5, 0, .5, 1].map(q => { const a = s * yaw + q * .95, e = -.3 - .16 * (1 - q * q); return [at[0] + Math.sin(a) * Math.cos(e) * R * 1.0, at[1] + Math.sin(e) * R, at[2] + Math.cos(a) * Math.cos(e) * R * 1.0]; }); sweep(l, arc, t => r * .075 * Math.sin(Math.PI * (.1 + t * .8)), () => '#1c1310', M.leather, { sides: 5, steps: 3, side: [0, 1, 0] }); } }, two = f => { f(-1); f(1); }; if (kind === 'cat' && coat === 'patch') base = '#f3eee3';
  const whisk = (s, p, q) => sweep(b, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + .003, (p[2] + q[2]) / 2 + .003], q].map(v => [v[0] * s, v[1], v[2]]), t => .00042 * (1 - t * .8), () => '#e9e4d8', M.plain, { sides: 3, steps: 2 });
  const beak = (y, z, long, r, c, hook = .2, low = .8) => { const k = mixed(c, new THREE.Color(c).multiplyScalar(.55)); sweep(b, [[0, y + r * .2, z - long * .25], [0, y + r * .28, z + long * .28], [0, y, z + long * .72], [0, y - long * hook, z + long]], t => r * (1 - t ** 1.7 * .86), k, M.leather, { flat: .82, steps: 3 }); sweep(b, [[0, y - r * .5, z - long * .2], [0, y - r * .55, z + long * .3], [0, y - r * .42, z + long * low]], t => r * .72 * (1 - t ** 1.6 * .84), k, M.leather, { flat: .85, steps: 3 }); two(s => b.ball(s * r * .55, y + r * .55, z + long * .16, r * .12, r * .1, r * .22, '#2a1d14', { shade: 0 })); };
  if (kind === 'hen') { eyes([.0182, .382, .148], .0046, 1.25, { iris: '#b8641f', pupil: .5, size: 1.15, white: '#7a3a22', light: .16 }); beak(.3765, .162, .027, .0078, '#c89a4a', .26); }
  if (kind === 'rooster') { eyes([.0202, .518, .1635], .005, 1.25, { iris: '#c46a1c', pupil: .46, size: 1.15, white: '#7a3a22', light: .16 }); beak(.5115, .179, .031, .0088, '#c79c4a', .3); }
  if (kind === 'crow') { eyes([.0205, .271, .11], .0043, 1.25, { iris: '#2c1b12', edge: '#0a0807', pupil: .7, size: 1.2, white: '#151314', light: .18 }); beak(.2655, .121, .049, .0096, '#1b1b1e', .15, .88); }
  if (kind === 'egret') { eyes([.0108, .6765, .1185], .0032, 1.25, { iris: '#e8d25a', edge: '#6a5a1c', pupil: .42, size: 1.2, white: '#c9b95a', light: .16 }); beak(.669, .135, .082, .0062, '#dba432', .02, .97); }
  if (kind === 'peacock') { eyes([.0198, .878, .2295], .0048, 1.25, { iris: '#4a2413', pupil: .6, size: 1.2, white: '#2a1a14', light: .17 }); beak(.8665, .249, .029, .0085, '#a79f90', .3);
    for (let i = -6; i <= 6; i++) { const a = i * .13, z = .205 - Math.sin(a) * .085, y = .895 + Math.cos(a) * .088; sweep(b, [[i * .0008, .892, .212 - i * .0012], [i * .0012, (y + .892) / 2 + .003, (z + .212) / 2], [i * .0016, y, z]], () => .0009, () => '#26397a', M.plain, { sides: 3, steps: 1 }); sweep(b, [[i * .0016, y - .004, z + Math.sin(a) * .004], [i * .0016, y + .005, z], [i * .0016, y + .0145, z - Math.sin(a) * .0085]], t => .0088 * Math.sin(Math.PI * (.08 + t * .86)), t => t > .3 && t < .75 ? '#1746c0' : '#1b6f86', M.fur, { sides: 6, steps: 2, flat: .3 }); } }
  if (kind === 'dog') eyes([.0335, .6645, .3955], .0102, .62, { iris: coat === 'white' ? '#6b4320' : '#57300f', pupil: .44, size: 1.0, white: '#6a564a' });
  if (kind === 'cat') { eyes([.0198, .3452, .2335], .0099, .42, { iris: coat === 'tabby' ? '#a9a23c' : coat === 'ginger' ? '#b98a2c' : '#8fa04a', edge: '#2a2410', pupil: .46, size: 1.12, shape: 'slit', white: '#3d3428' }); two(s => { for (const [k, z] of [[-1, 0], [0, .002], [1, 0], [2, -.002]]) whisk(s, [.0125, .3245 + k * .0018, .2545 + z], [.064 - Math.abs(k) * .004, .326 + k * .0105, .246 - k * .003]); }); }
  if (kind === 'cow' || kind === 'buffalo') {
    const u = kind === 'cow' ? 1 : 1.02; eyes([.083 * u, 1.226 * u, .998 * u], .0195 * u, .95, { iris: '#2c1a10', edge: '#0d0705', pupil: .6, size: 1.12, shape: 'bar', white: '#5b4a40', light: .11 });
    if (kind === 'cow') { const k = mixed('#a39579', '#2b231e'); two(s => sweep(b, [[.052, 1.315, .892], [.088, 1.368, .876], [.13, 1.44, .872], [.148, 1.515, .892], [.128, 1.585, .925], [.112, 1.612, .94]].map(p => [s * p[0], p[1], p[2]]), t => .0275 * (1 - t) ** .72 + .0015, t => k((t - .35) * 1.7), M.leather, { ring: t => t < .35 ? Math.sin(t * 90) * .05 : 0 })); }
    else { const k = mixed('#4a423c', '#1a1715'); two(s => sweep(b, [[.055, 1.335, .905], [.15, 1.362, .862], [.255, 1.352, .775], [.335, 1.338, .665], [.392, 1.345, .54], [.41, 1.375, .42], [.392, 1.42, .315], [.35, 1.462, .245]].map(p => [s * p[0], p[1], p[2]]), t => .056 * (1 - t) ** .62 + .002, t => k(t * 1.15), M.leather, { sides: 12, ring: t => t < .8 ? Math.abs(Math.sin(t * 62)) * .06 : 0, flat: 1, side: [0, 1, 0] })); }
  }
  if (kind === 'goat') { eyes([.0405, .861, .4175], .0108, 1.0, { iris: '#a8843a', edge: '#3a2a14', pupil: .44, size: 1.1, shape: 'bar', white: '#6e5a48' }); const k = mixed('#7d6c57', '#3f342a'); two(s => sweep(b, [[.021, .894, .362], [.03, .938, .34], [.041, .972, .296], [.052, .982, .242], [.062, .97, .196]].map(p => [s * p[0], p[1], p[2]]), t => .0142 * (1 - t) ** .6 + .0012, t => k(t), M.leather, { steps: 7, flat: .72, ring: t => t < .82 ? Math.sin(t * 72) * .085 : 0 })); }
  if (kind === 'monkey') eyes([.0202, .5425, .3085], .0078, .35, { iris: '#7a4a1e', edge: '#24140a', pupil: .4, size: .95, white: '#5a4336' }, '#d3a48e');
  if (kind === 'elephant') {
    eyes([.318, 2.045, 1.478], .031, 1.05, { iris: '#6b4522', edge: '#24160c', pupil: .4, size: .95, white: '#4c403a' }); const k = mixed('#d9caa8', '#f0e8d4'); two(s => sweep(b, [[.165, 1.76, 1.56], [.178, 1.6, 1.7], [.19, 1.46, 1.86], [.188, 1.385, 2.03], [.17, 1.375, 2.19], [.152, 1.4, 2.29]].map(p => [s * p[0], p[1], p[2]]), t => .056 * (1 - t ** 2.2) ** .6 + .003, t => k(t * 1.4), M.paint, { sides: 12 }));
    for (let i = 0; i < 54; i++) { const a = i * 2.4, r = Math.sqrt(i / 54) * .3, x = Math.cos(a) * r, z = 1.2 + Math.sin(a) * r * .62, y = 2.5 - r * r * 1.0; sweep(b, [[x, y - .02, z], [x * 1.12, y + .055 + (i % 5) * .008, z + Math.sin(a) * .03]], t => .0024 * (1 - t * .6), () => '#2f2a27', M.plain, { sides: 3, steps: 2 }); }
  }
}
