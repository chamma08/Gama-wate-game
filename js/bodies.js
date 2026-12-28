// Scanned bodies in real clothes, from the same Rocketbox avatars as the heads (MIT, see art/faces/LICENSE.txt). They are laid on the ten joints of the drawn figure,
// so every pose, seat and grip works as before, and take its place once they have arrived. A sarong, skirt, sari or frock is a piece of cloth over them.
import * as THREE from 'three';
import { unpack, image, texture, coat, tail, initTexture, small } from './faces.js';

const { min, max, exp, abs } = Math, soft = (a, b, v) => { const k = max(0, min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, V = (...a) => new THREE.Vector3(...a), C = v => new THREE.Color(v);
const NAMES = ['Pelvis', 'Spine', 'Spine2', 'Neck', 'Head', ...['L', 'R'].flatMap(s => ['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Finger1', 'Finger11', 'Finger12', 'Finger0', 'Finger01', 'Thigh', 'Calf', 'Foot'].map(k => `${s}_${k}`))], B = Object.fromEntries(NAMES.map((k, i) => [k, i]));
// The skeletons they were scanned on, in metres: Pelvis, Spine, Spine2, Neck, Head, then the left side. The right side is its mirror. eye: how high the eyes are; size: into the game's figure; hip: where the legs begin there.
const RIGS = {
  m: { eye: 1.6866, size: .94, dz: .004, hip: .862, J: [[0, .8952, 0], [0, 1.0154, -.0016], [0, 1.3212, -.0197], [0, 1.5208, -.0122], [0, 1.5871, .0081], [.0728, 1.4594, -.0236], [.2104, 1.4281, -.0254], [.4161, 1.2299, -.0192], [.5876, 1.0456, .0809], [.6428, .9763, .1004], [.6527, .9463, .1091], [.6573, .9246, .1151], [.5886, 1.0267, .1186], [.587, 1.0058, .1375], [.0884, .8952, 0], [.1095, .497, .0163], [.117, .1016, -.0145]] },
  f: { eye: 1.6129, size: .955, dz: .002, hip: .885, J: [[0, .9233, 0], [0, 1.0436, -.0016], [0, 1.2888, -.0176], [0, 1.4538, -.0717], [0, 1.5224, -.0561], [.0765, 1.4028, -.0562], [.1721, 1.38, -.0605], [.3589, 1.2098, -.0628], [.5244, 1.063, .0306], [.5737, .992, .0547], [.5877, .9593, .0648], [.5929, .9387, .0708], [.5256, 1.044, .0704], [.5241, 1.0238, .0878], [.0884, .9233, 0], [.1039, .4987, -.032], [.1184, .0997, -.0625]] },
  km: { eye: 1.3316, size: 1.2, dz: .004, hip: .862, J: [[0, .7072, 0], [0, .8022, -.0013], [0, 1.0438, -.0156], [0, 1.2015, -.0096], [0, 1.2538, .0064], [.0575, 1.1529, -.0187], [.1662, 1.1282, -.0201], [.3288, .9716, -.0152], [.4642, .826, .0639], [.5078, .7712, .0793], [.5157, .7476, .0862], [.5193, .7304, .0909], [.465, .8111, .0937], [.4637, .7946, .1086], [.0698, .7072, 0], [.0865, .3927, .0129], [.0924, .0803, -.0115]] },
  kf: { eye: 1.326, size: 1.2, dz: .002, hip: .885, J: [[0, .7573, 0], [0, .856, -.0013], [0, 1.0571, -.0145], [0, 1.1925, -.0588], [0, 1.2487, -.046], [.0583, 1.1564, -.0471], [.131, 1.1391, -.0504], [.2928, .9989, -.0558], [.4296, .8692, .0267], [.4683, .821, .0439], [.4791, .7947, .0521], [.4834, .7784, .0569], [.4299, .8589, .0563], [.4305, .8436, .0666], [.0725, .7573, 0], [.086, .4089, -.0238], [.0991, .0659, -.0477]] },
};
for (const r of Object.values(RIGS)) r.J.push(...r.J.slice(5).map(([x, y, z]) => [-x, y, z]));
export const eyeOf = rig => RIGS[rig].eye;
// How somebody is built. belly: metres to the front; torso, limb: how thick.
const BUILD = { slim: { belly: 0, torso: .92, limb: .88 }, plain: { belly: 0, torso: 1, limb: 1 }, broad: { belly: .022, torso: 1.05, limb: 1.05 }, round: { belly: .085, torso: 1.07, limb: 1.06 }, old: { belly: .022, torso: .95, limb: .84 } };
// The game's joints: 0 hips, 1 torso, 2-3 and 4-5 legs, 6-7 and 8-9 arms, the first of each pair on the right side (-x).
const JOINT = NAMES.map(n => { if (n === 'Pelvis') return [[0, 1]]; if (n === 'Spine') return [[0, .45], [1, .55]]; const s = n[0] === 'R' ? 0 : 1; if (!/^[LR]_/.test(n)) return [[1, 1]]; const k = n.slice(2); return k === 'Clavicle' ? [[1, .85], [6 + s * 2, .15]] : k === 'UpperArm' ? [[6 + s * 2, 1]] : k === 'Thigh' ? [[2 + s * 2, 1]] : k === 'Calf' || k === 'Foot' ? [[3 + s * 2, 1]] : [[7 + s * 2, 1]]; }), HAND = NAMES.map(n => /Hand|Finger/.test(n));

// For every bone of the scan, where it goes in the figure at rest: arms straight down, legs straight. curl: how far the fingers close, 0 to 1.
function frames(rig, build, curl = 0) {
  const { J: raw, eye, size: s, dz, hip } = RIGS[rig], J = raw.map(p => V(...p)), out = [], fem = rig === 'f' || rig === 'kf', ax = .16 * (fem ? .88 : 1), neck = J[B.Neck], nz = neck.z, top = (neck.y - eye) * s + 1.5825, ky = (top - hip) / (neck.y - J[0].y);
  const up = y => y > neck.y ? (y - eye) * s + 1.5825 : top + (y - neck.y) * ky, home = p => V(p.x * s, up(p.y), (p.z - nz) * s + dz - .004), mv = (p, q, m) => new THREE.Matrix4().makeTranslation(q.x, q.y, q.z).multiply(m).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
  const seg = (a, b, A, E, wide) => { const d = b.clone().sub(a), D = E.clone().sub(A), l = d.length(), L = D.length(); d.normalize(); D.normalize(); const k = L / l - wide, S = new THREE.Matrix4().set(wide + k * d.x * d.x, k * d.x * d.y, k * d.x * d.z, 0, k * d.x * d.y, wide + k * d.y * d.y, k * d.y * d.z, 0, k * d.x * d.z, k * d.y * d.z, wide + k * d.z * d.z, 0, 0, 0, 0, 1), R = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(d, D)); return { m: mv(a, A, R.clone().multiply(S)), R }; };
  const body = { m: new THREE.Matrix4().set(s, 0, 0, 0, 0, ky, 0, top - neck.y * ky, 0, 0, s, dz - .004 - nz * s, 0, 0, 0, 1) }, head = { m: new THREE.Matrix4().set(s, 0, 0, 0, 0, s, 0, 1.5825 - eye * s, 0, 0, s, dz - .004 - nz * s, 0, 0, 0, 1) }; for (const n of ['Pelvis', 'Spine', 'Spine2', 'Neck']) out[B[n]] = body; out[B.Head] = head;
  for (const side of ['L', 'R']) {
    const q = side === 'L' ? 1 : -1, b = k => B[`${side}_${k}`], j = k => J[b(k)], limb = s * build.limb; out[b('Clavicle')] = body; const U = home(j('UpperArm')), F = V(q * (ax + .014), 1.042, -.004), W = V(q * ax, .792, 0); out[b('UpperArm')] = seg(j('UpperArm'), j('Forearm'), U, F, limb); const fore = out[b('Forearm')] = seg(j('Forearm'), j('Hand'), F, W, limb), hand = out[b('Hand')] = { m: mv(j('Hand'), W, fore.R.clone().scale(V(s, s, s))) };
    let par = hand.m; for (const [k, a] of [['Finger1', .95], ['Finger11', 1.3], ['Finger12', .85]]) { const p = j(k).clone().applyMatrix4(par), R = new THREE.Matrix4().makeRotationZ(-q * a * (curl + .06)); par = mv(p, p, R).multiply(par); out[b(k)] = { m: par }; }
    par = hand.m; for (const [k, a] of [['Finger0', .55], ['Finger01', .75]]) { const p = j(k).clone().applyMatrix4(par), R = new THREE.Matrix4().makeRotationAxis(V(0, 1, .35).normalize(), -q * a * curl); par = mv(p, p, R).multiply(par); out[b(k)] = { m: par }; }
    const A = V(q * .085, hip, -.004), K = V(q * .088, .47, .004), N = V(q * .09, j('Foot').y * s, -.012); out[b('Thigh')] = seg(j('Thigh'), j('Calf'), A, K, limb); out[b('Calf')] = seg(j('Calf'), j('Foot'), K, N, limb); out[b('Foot')] = { m: mv(j('Foot'), N, new THREE.Matrix4().makeScale(s, s, s)) };
  }
  return out.map(f => f.m.elements);
}
// Moves a point of the trunk according to the build; p is changed. w: how much of the trunk is in it.
function shape(p, w, b, k) { const t = exp(-(((p[1] - 1.1 * k) / (.135 * k)) ** 2)), z = p[2], f = soft(1.5 * k, 1.36 * k, p[1]) * w, g = 1 + (b.torso - 1) * f; p[0] *= g * (1 + b.belly * 1.5 * t * w); p[2] = z * g + b.belly * t * w * soft(-.05, .09, z) * exp(-((p[0] / (.19 * k)) ** 2)); return p; }

const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
// A piece in the figure's own rest position. test(region, y in the scan, hand): which triangles; curl and side: only a hand, measured from its wrist.
const laid = (id, rig, how, key, test, curl, side) => once(`${id}|${rig}|${how}|${key}|${curl}|${side}`, async () => {
  const { V: n, S, h } = await unpack(`${id}${tail}.bin`), build = BUILD[how], F = frames(rig, build, curl ?? .16), p = new Int16Array(S.pos), N0 = new Int8Array(S.nor), uv = new Int16Array(S.uv), bone = new Uint8Array(S.bone), wt = new Uint8Array(S.weight), P = new Float32Array(n * 3), N = new Int8Array(n * 4), U = new Float32Array(n * 2), R = new Float32Array(n), I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), Y = new Float32Array(n), H = new Float32Array(n), sc = RIGS[rig].eye / RIGS.m.eye, grown = how !== 'plain', q = [0, 0, 0], off = side === undefined ? null : [(side ? 1 : -1) * .16 * (rig === 'f' || rig === 'kf' ? .88 : 1), .792, 0];
  for (let i = 0; i < n; i++) {
    let x = p[i * 4] / 16000, y = p[i * 4 + 1] / 16000, z = p[i * 4 + 2] / 16000, a = N0[i * 4], b = N0[i * 4 + 1], c = N0[i * 4 + 2], trunk = 0, hand = 0; R[i] = p[i * 4 + 3]; U[i * 2] = uv[i * 2] / 16384; U[i * 2 + 1] = uv[i * 2 + 1] / 16384; Y[i] = y; for (let k = 0; k < 4; k++) { const w = wt[i * 4 + k] / 255, o = bone[i * 4 + k]; if (o < 3) trunk += w; else if (HAND[o]) hand += w; } H[i] = hand;
    if (grown && trunk > .02) { // the slope of the change turns the surface with it
      const e = .004, o = shape([x, y, z], trunk, build, sc), dy = shape([x, y + e, z], trunk, build, sc), dz = shape([x, y, z + e], trunk, build, sc), dx = shape([x + e, y, z], trunk, build, sc), X = [0, 1, 2].map(k => (dx[k] - o[k]) / e), T = [0, 1, 2].map(k => (dy[k] - o[k]) / e), Z = [0, 1, 2].map(k => (dz[k] - o[k]) / e), cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], A = cr(T, Z), D = cr(Z, X), G = cr(X, T); [a, b, c] = [0, 1, 2].map(k => A[k] * a + D[k] * b + G[k] * c); [x, y, z] = o;
    }
    let X = 0, T = 0, Z = 0, A = 0, D = 0, G = 0; const J = {}; for (let k = 0; k < 4; k++) { const w = wt[i * 4 + k] / 255; if (!w) continue; const o = bone[i * 4 + k], m = F[o]; X += w * (m[0] * x + m[4] * y + m[8] * z + m[12]); T += w * (m[1] * x + m[5] * y + m[9] * z + m[13]); Z += w * (m[2] * x + m[6] * y + m[10] * z + m[14]); A += w * (m[0] * a + m[4] * b + m[8] * c); D += w * (m[1] * a + m[5] * b + m[9] * c); G += w * (m[2] * a + m[6] * b + m[10] * c); for (const [j, v] of JOINT[o]) J[j] = (J[j] ?? 0) + v * w; }
    P[i * 3] = X; P[i * 3 + 1] = T; P[i * 3 + 2] = Z; const l = 127 / (Math.hypot(A, D, G) || 1); N[i * 4] = A * l; N[i * 4 + 1] = D * l; N[i * 4 + 2] = G * l; if (off) for (let k = 0; k < 3; k++) q[k] = P[i * 3 + k] -= off[k];
    const s = Object.entries(J).sort((u, v) => v[1] - u[1]).slice(0, 4), sum = s.reduce((u, v) => u + v[1], 0); let left = 255; for (let k = s.length - 1; k >= 0; k--) { I[i * 4 + k] = +s[k][0]; W[i * 4 + k] = k ? Math.round(s[k][1] / sum * 255) : left; left -= k ? W[i * 4 + k] : 0; }
  }
  if (id === 'w-skirt' || id === 'w-sarong') { let top = 0; for (let i = 0; i < n; i++) top = max(top, P[i * 3 + 1]); for (let i = 0; i < n; i++) { const k = soft(top - .05, top, P[i * 3 + 1]); P[i * 3] *= 1 - .09 * k; P[i * 3 + 2] *= 1 - .09 * k; } } // the waist lies close
  const lists = h.tris.map((_, i) => { const l = new Uint16Array(S['i' + i]); if (!test) return l; const o = []; for (let t = 0; t < l.length; t += 3) { const a = l[t], b = l[t + 1], c = l[t + 2]; if (test(R[a], (Y[a] + Y[b] + Y[c]) / 3 / sc, (H[a] + H[b] + H[c]) / 3 > .5, P[a * 3] + (off?.[0] ?? 0))) o.push(a, b, c); } return Uint16Array.from(o); });
  const all = new Uint16Array(lists.reduce((a, l) => a + l.length, 0)), levels = []; let at = 0; for (const l of lists) { all.set(l, at); levels.push([at, l.length]); at += l.length; } while (levels.length < 3) levels.unshift(levels[0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('region', new THREE.BufferAttribute(R, 1)); if (side === undefined) { g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4, true)); } g.setIndex(new THREE.BufferAttribute(all, 1)); g.boundingSphere = new THREE.Sphere(V(0, side === undefined ? .85 : -.07, 0), side === undefined ? 1.35 : .25); return { g, levels };
});

// Woven patterns, middle grey so that the colour comes from the tint.
const weave = kind => once('weave' + kind, () => {
  const n = small ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), G = (v, a = 1) => `rgba(${v},${v},${v},${a})`; x.scale(n / 256, n / 256); x.fillStyle = G(173); x.fillRect(0, 0, 256, 256);
  if (kind === 'check') for (const [p, w, v] of [[0, 34, 95], [64, 10, 235], [96, 22, 120], [150, 6, 240], [176, 40, 105], [236, 8, 230]]) { x.fillStyle = G(v, .5); x.fillRect(p, 0, w, 256); x.fillRect(0, p, 256, w); }
  if (kind === 'lines') for (const [p, w, v] of [[0, 20, 110], [40, 5, 235], [90, 34, 125], [150, 6, 240], [200, 12, 100]]) { x.fillStyle = G(v, .55); x.fillRect(p, 0, w, 256); }
  if (kind === 'border') { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.fillStyle = 'rgba(222,190,110,.85)'; x.beginPath(); x.arc(22 + j * 42.6 + (i % 2) * 21, 20 + i * 42.6, 3.2, 0, 7); x.fill(); } x.fillStyle = '#d8b257'; x.fillRect(0, 0, 9, 256); x.fillStyle = G(110, .8); x.fillRect(12, 0, 3, 256); }
  if (kind === 'batik') for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const X = 32 + i * 64, Y = 32 + j * 64; x.strokeStyle = G(236, .8); x.lineWidth = 4; x.beginPath(); x.arc(X, Y, 20, 0, 7); x.stroke(); x.fillStyle = G(110, .8); for (let k = 0; k < 6; k++) { x.beginPath(); x.ellipse(X + Math.cos(k * 1.047) * 10, Y + Math.sin(k * 1.047) * 10, 7, 3.4, k * 1.047, 0, 7); x.fill(); } }
  const t = texture(c, true); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});

// ---- Who wears what
// How old somebody is: young, middle or old. What a look says itself counts first, then grey hair, then chance, always the same for the same look.
export const hashOf = l => { if (l.face) return (l.kit ?? 0) * 8; let h = 7; for (const c of JSON.stringify([l.top, l.bottom, l.skin, l.hair, l.style, l.beard, l.sash])) h = h * 31 + c.charCodeAt(0) >>> 0; return (h ^ h >>> 13) >>> 0; };
const grey = c => { const k = C(c ?? '#111'), t = max(k.r, k.g, k.b); return (k.r + k.g + k.b) / 3 > .12 && t - min(k.r, k.g, k.b) < .16 * t + .05; };
export const ageOf = l => l.age ?? (grey(l.hair) ? 'old' : l.fine ? l.moustache || l.sash ? 'middle' : 'young' : hashOf(l) % 100 < (l.moustache || l.sash ? 30 : 62) ? 'young' : 'middle');
const pick = (l, h) => l[h % l.length];
// piece: the scan. cloth: what is laid over it. build: how thick. Nothing: this figure stays drawn (Father Christmas).
export function outfit(l, child, age, h) {
  const low = l.skirt, pr = l.prop, H = h >>> 3; if (pr === 'santa' || l.plain) return null;
  if (child) return l.female ? { piece: low ? 'kb-boy' : 'kb-lass', rig: 'kf', cloth: low ? 'w-frock' : null, build: 'plain' } : { piece: pale(l.bottom) || H % 3 ? 'kb-boy' : 'kb-lad', rig: 'km', build: 'plain' };
  const build = l.fine ? { old: 'old', middle: 'broad', young: 'plain' }[age] : age === 'old' ? pick(['old', 'old', 'broad'], H) : age === 'middle' ? pick(['round', 'broad', 'broad', 'plain'], H) : pick(['slim', 'plain', 'plain', 'slim'], H);
  if (l.female) { const one = p => ({ piece: p, rig: 'f', build }); if (pr === 'nurse') return one('fb-nurse'); if (l.sash || pr === 'bride') return { ...one('fb-tee'), cloth: 'w-sari', weave: 'border' }; if (low) return { ...one(age === 'young' ? 'fb-tee' : pick(['fb-blouse', 'fb-tee'], H)), cloth: 'w-skirt', weave: pick(['plain', 'batik', 'lines'], H) }; return one(age === 'young' ? pick(['fb-tee', 'fb-top', 'fb-blouse'], H) : pick(['fb-blouse', 'fb-nurse'], H)); }
  const one = p => ({ piece: p, rig: 'm', build }); if (l.cap === '#4a3a24') return one('mb-police'); if (pr === 'doctor') return one('mb-doctor'); if (pr === 'office') return one('mb-tie');
  if (low) return { ...one(l.sleeves ? 'mb-long' : l.fine ? 'mb-shirt' : age === 'old' ? pick(['mb-vest', 'mb-shirt', 'mb-vest'], H) : pick(['mb-shirt', 'mb-tee', 'mb-vest', 'mb-bare'], H)), cloth: 'w-sarong', weave: pick(['check', 'lines', 'check', 'batik'], H) };
  if (l.sleeves) return one(age === 'young' ? 'mb-long' : 'mb-tuck'); if (l.fine) return one('mb-shirt'); return one(age === 'young' ? pick(['mb-tee', 'mb-shirt', 'mb-polo', 'mb-work', 'mb-tee'], H) : pick(['mb-shirt', 'mb-tuck', 'mb-shirt', 'mb-work'], H));
}
const pale = c => { const k = C(c); return k.r + k.g + k.b > 1.8; };
// Everything somebody wears: a list of shapes with their materials, and their hands if they hold things. key stands for the colours.
export async function suit(l, child, age, h) {
  const o = outfit(l, child, age, h); if (!o) return null; const { piece, rig, build, cloth } = o, hold = !!l.hold, sari = cloth === 'w-sari', colour = [l.skin, l.top, l.bottom, l.sash, l.stripe, l.print].join('|');
  const pics = await once(`pics${piece}`, async () => { const t = [texture(await image(`${piece}${tail}.webp`), true), texture(await image(`${piece}_n${tail}.webp`), false)]; await initTexture(...t); return t; }), mat = once(`mat${piece}|${colour}`, () => coat('body', ...pics, { ...l, top: piece === 'mb-vest' ? '#e6e1d4' : l.top, low: l.bottom })), list = [];
  // Under a cloth, only what shows of the legs is drawn; a blouse ends above a sari.
  const hem = { 'w-sarong': .30, 'w-skirt': .34, 'w-sari': .24, 'w-frock': .62 }[cloth], sock = cloth === 'w-frock';
  const test = cloth ? (r, y, hand) => hand ? !hold : r === 1 ? y > .72 : r === 2 ? y > (sari ? 1.1 : cloth === 'w-sarong' ? 1.0 : 1.05) : false : hold ? (r, y, hand) => !hand : null;
  list.push({ q: await laid(piece, rig, build, `${cloth ?? ''}${hold}`, test, l.fist && !hold ? .85 : undefined), mat });
  if (cloth) { const id = sock ? 'kb-boy' : 'mb-bare', bare = await once('pics' + id, async () => { const t = [texture(await image(`${id}${tail}.webp`), true), texture(await image(`${id}_n${tail}.webp`), false)]; await initTexture(...t); return t; }); list.push({ q: await laid(id, sock ? 'km' : 'm', sock ? 'plain' : rig === 'f' ? 'slim' : build, 'feet' + hem, (r, y) => y < hem && (!sock || r !== 3)), mat: once(`matfeet${sock}${l.skin}`, () => coat('body', ...bare, { ...l, top: '#fff', low: '#fff', stripe: null, print: 0 })), near: true }); }
  if (cloth) { const c = l.sash ?? l.bottom; list.push({ q: await laid(cloth, rig, build, ''), mat: once(`cloth${cloth}${o.weave}${c}`, () => coat('wrap', weave(o.weave ?? 'plain'), null, { ...l, low: c, stripe: null, print: 0 })) }); }
  let hands = null; if (hold) hands = await Promise.all([0, 1].map(async i => { const cut = (r, y, hand, x) => hand && (i ? x > 0 : x < 0), one = c => laid(piece, rig, build, 'hand', cut, c, i); return { open: await one(.16), grips: await Promise.all([.72, .98].map(one)) }; }));
  return { list, hands, mat };
}
