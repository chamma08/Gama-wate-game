// A face that stays the same person. One scanned head gives the face, another the hair and the scalp, and age, eyebrows, beard and eye colour are laid over it.
// After that its eyes, brows, nose, mouth and jaw can be shaped. All heads are unwrapped in the same way, so a place in the picture is the same place on every face.
import * as THREE from 'three';
import { piece, image, mixed, curls, tail, texture, initTexture, EYE } from './faces.js';

const { min, max, abs, hypot, exp, sign } = Math, soft = (a, b, v) => { const k = max(0, min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// The faces that can be chosen, and whose hair belongs to which style.
export const FACES = { m: ['m-young', 'm-soft', 'm-crop', 'm-slick', 'm-dark', 'm-clerk', 'm-monk', 'm-grandpa'], f: ['f-bun', 'f-pony', 'f-nurse', 'f-aunt', 'f-mother', 'f-curl', 'f-dark', 'f-long'] };
const MANE = { short: 'm-young', crop: 'm-crop', curly: 'm-young', long: 'm-slick', knot: 'm-slick', bald: 'm-monk', bun: 'f-bun', plait: 'f-pony', loose: 'f-long', bob: 'f-dark', pony: 'f-nurse', curls: 'f-curl' };
export const hairOf = l => MANE[l.female && l.style === 'curly' ? 'curls' : l.style] ?? (l.female ? 'f-bun' : 'm-young');
// The head an earlier version chose, as one of these faces.
export const nearest = (id, f) => FACES[f ? 'f' : 'm'].includes(id) ? id : { 'm-goatee': 'm-young', 'm-stubble': 'm-crop', 'm-trader': 'm-slick', 'm-lad': 'm-soft', 'm-worker': 'm-clerk', 'm-tea': 'm-clerk', 'm-elder': 'm-clerk', 'm-greybeard': 'm-grandpa', 'f-teen': 'f-nurse', 'f-granny': 'f-mother', 'f-elder': 'f-aunt' }[id] ?? FACES[f ? 'f' : 'm'][0];
export const EYES = ['#3a2114', '#6b3f1d', '#8a6a34', '#5f7a4a', '#5d7f9c', '#7d858c'];
// Eyebrows are taken from these heads; 0 is the face's own.
export const BROWS = { m: [null, 'm-dark', 'm-young', 'm-slick', 'm-monk', 'm-crop'], f: [null, 'f-dark', 'f-bun', 'f-nurse', 'f-aunt', 'f-curl'] };
// What can be shaped, in groups. Every value goes from -1 to 1, and 0 is the scan itself.
export const SHAPE = { eyes: ['esize', 'egap', 'etilt', 'ehigh'], brows: ['bhigh', 'btilt'], nose: ['nwide', 'nlong', 'nout', 'nbridge'], mouth: ['mwide', 'mfull', 'mhigh'], jaw: ['cheek', 'jaw', 'clong', 'cout'] };
export const PARTS = Object.values(SHAPE).flat();
// Ready-made forms for browsing. They set the sliders of their group.
export const FORMS = {
  eyes: { own: {}, big: { esize: .9 }, small: { esize: -.9 }, almond: { esize: .15, etilt: .85 }, droop: { etilt: -.8 }, wide: { egap: .9, esize: .25 }, close: { egap: -.85 } },
  nose: { own: {}, narrow: { nwide: -.9, nbridge: .3 }, broad: { nwide: .95, nbridge: -.3 }, long: { nlong: .9, nout: .4 }, short: { nlong: -.9, nout: -.2 }, sharp: { nwide: -.6, nout: .9, nbridge: .8 }, flat: { nwide: .4, nout: -.8, nbridge: -.8 } },
  mouth: { own: {}, full: { mfull: .95 }, thin: { mfull: -.9 }, wide: { mwide: .9 }, small: { mwide: -.9, mfull: .25 } },
  jaw: { own: {}, slim: { cheek: -.7, jaw: -.8 }, round: { cheek: .9, jaw: .7, clong: -.4 }, square: { jaw: 1, clong: .1, cout: .4 }, long: { clong: .95, jaw: -.3 }, pointed: { jaw: -.9, clong: .4, cout: .5 } },
};

// ---- One picture and one shape out of two heads
// How much of the face a place in the picture has: 1 in the middle, 0 from the hairline, the ears and the neck on. Below is the jaw, which reaches farther than the brow.
const oval = (u, v) => { const x = (u - .5) / (v < .36 ? .165 : .185), y = (v - .36) / (v < .36 ? .175 : .185); return 1 - soft(.72, 1, hypot(x, y)); };
// The eyeballs and the inside of the mouth have places of their own in the picture.
const inner = (u, v, y, z) => (u < .2 && v > .6 || u < .37 && v > .83) && y > .01 && y < .15 && z > .01;
function finder(s) {
  const U = s.g.attributes.uv.array, I = s.g.index.array, [at, n] = s.levels[0], T = []; for (let t = at; t < at + n; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], d = (U[b * 2] - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1]); if (abs(d) > 1e-9) T.push([a, b, c, d, min(U[a * 2], U[b * 2], U[c * 2]), max(U[a * 2], U[b * 2], U[c * 2]), min(U[a * 2 + 1], U[b * 2 + 1], U[c * 2 + 1]), max(U[a * 2 + 1], U[b * 2 + 1], U[c * 2 + 1])]); }
  // The three corners around a place and their shares.
  return (u, v) => { let best = null, far = 1e9; for (const t of T) { if (u < t[4] - .012 || u > t[5] + .012 || v < t[6] - .012 || v > t[7] + .012) continue; const [a, b, c, d] = t, p = ((u - U[a * 2]) * (U[c * 2 + 1] - U[a * 2 + 1]) - (U[c * 2] - U[a * 2]) * (v - U[a * 2 + 1])) / d, q = ((U[b * 2] - U[a * 2]) * (v - U[a * 2 + 1]) - (u - U[a * 2]) * (U[b * 2 + 1] - U[a * 2 + 1])) / d, out = max(0, -p, -q, p + q - 1); if (out < far) { far = out; best = [a, b, c, 1 - p - q, p, q]; if (!out) break; } } return far < .6 ? best : null; };
}
const at3 = (A, k, o) => [0, 1, 2].map(c => A[k[0] * 3 + c] * k[3] + A[k[1] * 3 + c] * k[4] + A[k[2] * 3 + c] * k[5]);
// F: the face, H: the hair. Where they meet both lie on one surface.
function join(F, H) {
  const side = (s, o, face) => {
    const g = s.g, V = g.attributes.position.count, P = g.attributes.position.array, U = g.attributes.uv.array, N = g.attributes.normal.array, find = finder(o), O = o.g, w = new Float32Array(V), pos = new Float32Array(P), nor = new Float32Array(V * 3), part = new Uint8Array(V), names = g.morphAttributes.position.map(m => m.name), M = names.map((name, k) => { const j = O.morphAttributes.position.findIndex(m => m.name === name); return { name, p: new Float32Array(g.morphAttributes.position[k].array), n: new Float32Array(g.morphAttributes.normal[k].array), q: O.morphAttributes.position[j]?.array, r: O.morphAttributes.normal[j]?.array }; });
    for (let i = 0; i < V; i++) {
      const u = U[i * 2], v = U[i * 2 + 1]; for (let c = 0; c < 3; c++) nor[i * 3 + c] = N[i * 4 + c] / 127; if (inner(u, v, P[i * 3 + 1], P[i * 3 + 2])) { w[i] = 1; part[i] = 1; continue; } const f = w[i] = oval(u, v), k = face ? 1 - f : f; if (!k || k === 1 && !face) continue; const t = find(u, v); if (!t) continue;
      const q = at3(O.attributes.position.array, t); if (hypot(q[0] - P[i * 3], q[1] - P[i * 3 + 1], q[2] - P[i * 3 + 2]) > .05) continue; const b = [0, 1, 2].map(c => (O.attributes.normal.array[t[0] * 4 + c] * t[3] + O.attributes.normal.array[t[1] * 4 + c] * t[4] + O.attributes.normal.array[t[2] * 4 + c] * t[5]) / 127);
      for (let c = 0; c < 3; c++) { pos[i * 3 + c] += (q[c] - pos[i * 3 + c]) * k; nor[i * 3 + c] += (b[c] - nor[i * 3 + c]) * k; } for (const m of M) if (m.q) { const a = at3(m.q, t), d = at3(m.r, t); for (let c = 0; c < 3; c++) { m.p[i * 3 + c] += (a[c] - m.p[i * 3 + c]) * k; m.n[i * 3 + c] += (d[c] - m.n[i * 3 + c]) * k; } }
    }
    const I = g.index.array, tris = s.levels.map(([a, n]) => { const l = []; for (let t = a; t < a + n; t += 3) { const p = [I[t], I[t + 1], I[t + 2]], keep = face ? p.some(i => w[i] > 0) : p.some(i => !w[i]); if (keep) l.push(...p); } return l; });
    return { V, pos, nor, U, R: g.attributes.region.array, M, tris };
  };
  const a = side(F, H, true), b = side(H, F, false), both = (x, y) => { const o = new Float32Array(x.length + y.length); o.set(x); o.set(y, x.length); return o; }, g = new THREE.BufferGeometry(), set = (k, v, n) => g.setAttribute(k, new THREE.BufferAttribute(v, n));
  set('position', both(a.pos, b.pos), 3); set('normal', both(a.nor, b.nor), 3); set('uv', both(a.U, b.U), 2); set('region', both(a.R, b.R), 1); const mp = [], mn = []; for (const m of a.M) { const o = b.M.find(q => q.name === m.name), p = new THREE.BufferAttribute(both(m.p, o?.p ?? new Float32Array(b.V * 3)), 3); p.name = m.name; mp.push(p); mn.push(new THREE.BufferAttribute(both(m.n, o?.n ?? new Float32Array(b.V * 3)), 3)); } g.morphAttributes.position = mp; g.morphAttributes.normal = mn; g.morphTargetsRelative = true;
  const all = [], levels = a.tris.map((l, i) => { const at = all.length; for (const v of l) all.push(v); for (const v of b.tris[min(i, b.tris.length - 1)]) all.push(v + a.V); return [at, all.length - at]; }); g.setIndex(new THREE.BufferAttribute(new Uint16Array(all), 1)); g.boundingSphere = F.g.boundingSphere.clone(); return { ...F, g, levels };
}

const sheet = S => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
// A copy of a round part of a picture with a soft edge. spots: [x, y, half width, half height, where the edge begins].
function patch(g, src, S, spots) { const b = sheet(S), q = b.getContext('2d'); for (const [x, y, w, h, e = .6] of spots) { q.save(); q.translate(x * S, y * S); q.scale(w * S, h * S); const r = q.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, '#000'); r.addColorStop(e, '#000'); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(-1, -1, 2, 2); q.restore(); } q.globalCompositeOperation = 'source-in'; q.drawImage(src, 0, 0, S, S); g.drawImage(b, 0, 0); }
const read = (img, S, box) => { const c = sheet(S), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, S, S); return g.getImageData(...box).data; };
const dim = (img, S, n) => { const a = sheet(n), b = sheet(S); a.getContext('2d').drawImage(img, 0, 0, n, n); const g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(a, 0, 0, S, S); return b; };
// Wrinkles: what an old face has more than a young one, laid over this face.
async function aged(g, S, part, fem, much) {
  const box = [.28, .14, .44, .42].map(v => Math.round(v * S)), old = await image(`${fem ? 'f-granny' : 'm-grandpa'}${part}${tail}.webp`), plain = fem ? await image(`f-mother${part}${tail}.webp`) : dim(old, S, 40), A = read(old, S, box), B = read(plain, S, box), I = g.getImageData(...box), D = I.data, W = box[2], H = box[3];
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const u = (box[0] + x) / S, v = (box[1] + y) / S; let k = oval(u, v) * much; if (!k) continue; if (!fem) k *= min(soft(.7, 1.15, hypot((abs(u - .5) - .098) / .055, (v - .278) / .032)), soft(.7, 1.1, hypot((u - .5) / .075, (v - .405) / .04)), soft(.7, 1.1, hypot((u - .5) / .05, (v - .355) / .03))); for (let c = 0; c < (part ? 2 : 3); c++) D[i + c] = part ? D[i + c] + (A[i + c] - B[i + c]) * k * 1.3 : D[i + c] * (1 + (max(.5, min(1.5, A[i + c] / max(10, B[i + c]))) - 1) * k * (fem ? 1.05 : 1)); }
  g.putImageData(I, box[0], box[1]);
}
async function picture(l, hair, beard, part) {
  const base = await image(`${hair}${part}${tail}.webp`), S = base.width, c = sheet(S), g = c.getContext('2d', { willReadFrequently: true }), face = await image(`${l.face}${part}${tail}.webp`), fem = !!l.female; g.drawImage(base, 0, 0, S, S);
  if (hair === 'm-young') { const f = sheet(S), q = f.getContext('2d'); q.translate(S, 0); q.scale(-1, 1); q.drawImage(base, 0, 0, S, S); patch(g, f, S, [[.665, .165, .075, .1, .7]]); } // one temple of this scan has stray red strands, the other is clean
  if (l.face !== hair) { const m = sheet(S), q = m.getContext('2d'), n = 128, I = q.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) I.data[(y * n + x) * 4 + 3] = 255 * soft(.0, .8, oval((x + .5) / n, (y + .5) / n)); const t = sheet(n); t.getContext('2d').putImageData(I, 0, 0); q.imageSmoothingQuality = 'high'; q.drawImage(t, 0, 0, S, S); q.globalCompositeOperation = 'source-in'; q.drawImage(face, 0, 0, S, S); g.drawImage(m, 0, 0); }
  const from = BROWS[fem ? 'f' : 'm'][l.brow ?? 0]; if (from && from !== l.face) patch(g, await image(`${from}${part}${tail}.webp`), S, [[.4, .258, .083, .028, .55], [.6, .258, .083, .028, .55]]);
  const old = { young: 0, middle: .5, old: 1 }[l.age] ?? 0; if (old && l.face !== 'm-grandpa') await aged(g, S, part, fem, old);
  if (!part && l.eye) { const x = .2636 * S, y = .931 * S, R = .0215 * S, r = g.createRadialGradient(x, y, 0, x, y, R), k = new THREE.Color(l.eye).getHexString(), a = v => '#' + k + Math.round(v * 255).toString(16).padStart(2, '0'); r.addColorStop(.36, a(0)); r.addColorStop(.46, a(.8)); r.addColorStop(.8, a(.62)); r.addColorStop(1, a(0)); g.fillStyle = r; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
  return beard ? mixed(c, beard === 'full' && l.style === 'bald' ? 'chin' : beard, part) : c;
}

// ---- Shaping
// Where things are on this face.
function marks(s) {
  const g = s.g, P = g.attributes.position.array, U = g.attributes.uv.array, f = finder(s), on = (u, v) => { const t = f(u, v); return t ? at3(P, t) : null; }, e = [0, 0, 0]; let n = 0, tip = [0, 0, -9]; for (let i = 0; i < P.length / 3; i++) { const u = U[i * 2], v = U[i * 2 + 1]; if (hypot(u - .2636, v - .931) < .05 && P[i * 3] > 0 && P[i * 3 + 2] > .02) { for (let c = 0; c < 3; c++) e[c] += P[i * 3 + c]; n++; } if (abs(u - .5) < .03 && v > .3 && v < .38 && P[i * 3 + 2] > tip[2]) tip = [0, P[i * 3 + 1], P[i * 3 + 2]]; }
  const eye = n ? e.map(v => v / n) : [.031, EYE, .07], mouth = on(.5, .408) ?? [0, tip[1] - .033, tip[2] - .018], chin = on(.5, .475) ?? [0, mouth[1] - .035, mouth[2] - .004], brow = on(.4, .258) ?? [.031, eye[1] + .02, eye[2] + .01]; return { eye, tip, mouth, chin, brow };
}
const bell = (x, y, z, a, b, c) => exp(-(x * x / (a * a) + y * y / (b * b) + z * z / (c * c)));
function bend(p, k, m) {
  let [x, y, z] = p; const s = x < 0 ? -1 : 1, { eye: e, tip: t, mouth: o, chin: c, brow: b } = m, front = soft(-.01, .03, z);
  { const q = x - s * e[0], h = y - e[1], w = (1 - soft(.017, .032, hypot(q * .85, h))) * soft(e[2] - .05, e[2] - .03, z); if (w) { const f = k.esize * .17 * w, a = k.etilt * .2 * w; x += q * f + s * .0038 * k.egap * w; y += h * f + s * q * a + .0045 * k.ehigh * w; z += (z - e[2]) * f; } }
  { const w = bell(abs(x) - b[0], y - b[1] - .003, 0, .026, .0095, 1) * front; y += (.0055 * k.bhigh + (abs(x) - .03) * .26 * k.btilt) * w; }
  { const w = bell(x, y - t[1] + .003, z - t[2] + .014, .024, .0135, .024); x += x * .52 * k.nwide * w; const v = bell(x, y - t[1], z - t[2], .02, .017, .026); y -= .0085 * k.nlong * v; z += .0085 * k.nout * v; const r = bell(x, y - (t[1] * .42 + e[1] * .58), 0, .0095, .0125, 1) * front; z += .0065 * k.nbridge * r; }
  { const w = bell(x, y - o[1], z - o[2], .034, .0125, .032), v = bell(x, y - o[1], z - o[2], .026, .0095, .022); x += x * .34 * k.mwide * w; y += (y - o[1]) * (k.mfull < 0 ? .7 : 1.05) * k.mfull * v + .006 * k.mhigh * w; z += .0036 * k.mfull * v; }
  { const f = soft(-.03, .025, z) * soft(c[1] - .045, c[1] - .01, y), w = exp(-(((y - (o[1] - .012)) / .03) ** 2)) * f, h = exp(-(((y - t[1]) / .024) ** 2)) * f; x += x * (.17 * k.jaw * w + .11 * k.cheek * h); const v = bell(x, y - c[1], 0, .036, .021, 1) * front; y -= .010 * k.clong * v; z += .0085 * k.cout * v; }
  return [x, y, z];
}
// The slope of the surface, corners that lie together counted as one.
function slope(P, I, same) { const N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2], n = [y * w - z * v, z * u - x * w, x * v - y * u]; for (const k of [a, b, c]) { const q = same[k / 3] * 3; N[q] += n[0]; N[q + 1] += n[1]; N[q + 2] += n[2]; } } for (let i = 0; i < N.length; i += 3) { const l = hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } return N; }
const plan = new WeakMap(); // for every joined head: its marks and corners, worked out once
// Writes the shaped form of s into the geometry g.
export function shape(s, shapes, g) {
  let a = plan.get(s); if (!a) { const P = s.g.attributes.position.array, n = P.length / 3, same = new Uint16Array(n), seen = new Map(); for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`; if (!seen.has(k)) seen.set(k, i); same[i] = seen.get(k); } const I = s.g.index.array.subarray(s.levels[0][0], s.levels[0][0] + s.levels[0][1]); a = { m: marks(s), same, I, N: slope(P, I, same) }; plan.set(s, a); }
  const k = Object.fromEntries(PARTS.map(p => [p, shapes?.[p] ?? 0])), src = s.g, P = src.attributes.position.array, N = src.attributes.normal.array, O = g.attributes.position.array, Q = g.attributes.normal.array, n = P.length / 3; for (let i = 0; i < n; i++) { const o = bend([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], k, a.m); O[i * 3] = o[0]; O[i * 3 + 1] = o[1]; O[i * 3 + 2] = o[2]; }
  src.morphAttributes.position.forEach((m, j) => { const A = m.array, B = g.morphAttributes.position[j].array; for (let i = 0; i < n; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2]; if (!x && !y && !z) { B[i * 3] = B[i * 3 + 1] = B[i * 3 + 2] = 0; continue; } const o = bend([P[i * 3] + x, P[i * 3 + 1] + y, P[i * 3 + 2] + z], k, a.m); for (let c = 0; c < 3; c++) B[i * 3 + c] = o[c] - O[i * 3 + c]; } });
  const T = slope(O, a.I, a.same); for (let i = 0; i < n; i++) { const q = a.same[i] * 3, x = N[i * 3] + T[q] - a.N[q], y = N[i * 3 + 1] + T[q + 1] - a.N[q + 1], z = N[i * 3 + 2] + T[q + 2] - a.N[q + 2], l = hypot(x, y, z) || 1; Q[i * 3] = x / l; Q[i * 3 + 1] = y / l; Q[i * 3 + 2] = z / l; }
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return g;
}
export const shaped = (s, shapes) => ({ ...s, plain: s, g: shape(s, shapes, s.g.clone()) });

// ---- Keeping only the last few, since every choice makes a new picture. Letting go of one that is still seen only makes the graphics card fetch it again.
const kept = new Map(), held = (k, much, f) => { const key = k; let v = kept.get(key); if (v) { kept.delete(key); kept.set(key, v); return v; } v = f(); kept.set(key, v); v.catch(() => kept.delete(key)); const kind = key.split('|')[0], mine = [...kept.keys()].filter(q => q.split('|')[0] === kind); for (const q of mine.slice(0, max(0, mine.length - much))) { const old = kept.get(q); kept.delete(q); old.then(list => { for (const t of [list].flat()) (t.g ?? t).dispose?.(); }, () => {}); } return v; };
export const faceShape = (l, whole) => held(`shape|${l.face}|${hairOf(l)}|${l.style === 'curly'}|${whole}`, 4, async () => { const H = hairOf(l); let h = await piece(`${H}${tail}.bin`, H, whole); if (l.style === 'curly' && !l.female) h = await curls(h, H); const f = await piece(`${l.face}${tail}.bin`, l.face, whole); return join(f, h); });
export const facePictures = (l, beard) => held(`pics|${l.face}|${hairOf(l)}|${beard}|${l.brow}|${l.age}|${l.eye}`, 4, async () => { const [a, b] = await Promise.all([picture(l, hairOf(l), beard, ''), picture(l, hairOf(l), beard, '_n')]), t = [texture(a, true), texture(b, false)]; await initTexture(...t); return t; });
