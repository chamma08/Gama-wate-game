// Dogs, cats, cows, goats, buffalo, monkeys and elephants. Each body is one smooth skin grown round its bones, so it bends at the joints instead of coming apart.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { PHONE } from './lod.js';
import { lean } from './lean.js';
import { moreKinds, COATS, DYE, TRIM } from './species.js';
import { body, sculpted, tint, bits as details } from './wild.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, near = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Bones: [name, parent, where it turns]. Flesh: [bone, from, to, thickness there, thickness here, how softly it joins, how narrow].
const both = f => [-1, 1].flatMap(s => f(s, s < 0 ? 'L' : 'R'));
export const KIND = {
  dog: {
    cell: .0125, size: [[-.15, -.005, -.42], [.15, .77, .53]], loose: .014, tall: .5,
    bones: [['hips', null, 0, .44, -.2], ['spine', 'hips', 0, .45, -.06], ['chest', 'spine', 0, .44, .08], ['neck', 'chest', 0, .5, .2], ['head', 'neck', 0, .62, .32], ['jaw', 'head', 0, .622, .37], ['t1', 'hips', 0, .475, -.28], ['t2', 't1', 0, .54, -.36], ['t3', 't2', 0, .62, -.35], ...both((s, k) => [['fa' + k, 'chest', s * .062, .42, .185], ['fb' + k, 'fa' + k, s * .068, .265, .15], ['fc' + k, 'fb' + k, s * .068, .08, .172], ['ha' + k, 'hips', s * .058, .42, -.2], ['hb' + k, 'ha' + k, s * .072, .275, -.13], ['hc' + k, 'hb' + k, s * .072, .14, -.25]])],
    flesh: [['hips', 0, .44, -.24, 0, .452, -.06, .083, .078, .03], ['spine', 0, .452, -.1, 0, .44, .06, .078, .092, .04, .92], ['chest', 0, .425, .05, 0, .415, .19, .1, .1, .04, .8], ['chest', 0, .5, .14, 0, .485, 0, .05, .045, .05], ['neck', 0, .47, .19, 0, .605, .3, .078, .056, .045, .9], ['head', 0, .652, .322, 0, .65, .362, .06, .056, .025], ['head', 0, .638, .385, 0, .622, .478, .038, .026, .024], ['jaw', 0, .612, .375, 0, .598, .458, .025, .017, .01], ['t1', 0, .475, -.28, 0, .54, -.36, .03, .023, .02], ['t2', 0, .54, -.36, 0, .62, -.35, .023, .019, .012], ['t3', 0, .62, -.35, 0, .665, -.285, .019, .013, .012],
      ...both((s, k) => [['fa' + k, s * .055, .43, .19, s * .068, .265, .15, .054, .031, .035], ['fb' + k, s * .068, .265, .15, s * .068, .08, .172, .029, .019, .012], ['fc' + k, s * .068, .05, .178, s * .068, .026, .212, .02, .024, .012], ['ha' + k, s * .05, .42, -.2, s * .072, .275, -.13, .072, .04, .035, .8], ['hb' + k, s * .072, .275, -.13, s * .072, .14, -.25, .037, .02, .012], ['hc' + k, s * .072, .14, -.25, s * .072, .045, -.24, .019, .018, .01], ['hc' + k, s * .072, .03, -.236, s * .072, .026, -.2, .021, .023, .01]])],
  },
  cow: {
    cell: .032, size: [[-.38, -.02, -1.02], [.38, 1.52, 1.36]], loose: .045, tall: 1.2,
    bones: [['hips', null, 0, 1.02, -.5], ['spine', 'hips', 0, 1.0, -.2], ['chest', 'spine', 0, .98, .2], ['neck', 'chest', 0, 1.08, .5], ['head', 'neck', 0, 1.24, .84], ['jaw', 'head', 0, 1.15, .96], ['t1', 'hips', 0, 1.16, -.78], ['t2', 't1', 0, .86, -.87], ['t3', 't2', 0, .5, -.86], ...both((s, k) => [['fa' + k, 'chest', s * .15, .88, .42], ['fb' + k, 'fa' + k, s * .15, .52, .4], ['fc' + k, 'fb' + k, s * .15, .14, .42], ['ha' + k, 'hips', s * .14, .95, -.5], ['hb' + k, 'ha' + k, s * .17, .62, -.42], ['hc' + k, 'hb' + k, s * .16, .42, -.62]])],
    flesh: [['hips', 0, 1.0, -.6, 0, .99, -.2, .235, .27, .08, .92], ['hips', 0, 1.14, -.72, 0, 1.17, -.3, .09, .08, .12], ['spine', 0, .97, -.25, 0, .94, .2, .285, .3, .1, .88], ['chest', 0, .95, .2, 0, .94, .46, .29, .235, .1, .82], ['chest', 0, 1.28, .37, 0, 1.24, .22, .1, .07, .12, .8], ['neck', 0, 1.05, .46, 0, 1.2, .82, .19, .118, .1, .74], ['neck', 0, .78, .56, 0, 1.0, .84, .055, .04, .07, .34], ['head', 0, 1.25, .86, 0, 1.2, .98, .108, .094, .06, .95], ['head', 0, 1.18, .98, 0, 1.06, 1.17, .085, .062, .05], ['head', 0, 1.045, 1.18, 0, 1.035, 1.215, .064, .06, .03, 1.12], ['jaw', 0, 1.11, .96, 0, 1.0, 1.15, .06, .04, .035], ['t1', 0, 1.16, -.78, 0, .86, -.87, .036, .025, .04], ['t2', 0, .86, -.87, 0, .5, -.86, .025, .022, .02], ['t3', 0, .48, -.86, 0, .34, -.86, .042, .03, .03],
      ...both((s, k) => [['fa' + k, s * .13, .9, .42, s * .15, .52, .4, .12, .062, .08], ['fb' + k, s * .15, .52, .4, s * .15, .16, .42, .062, .043, .03], ['fc' + k, s * .15, .12, .425, s * .15, .045, .45, .045, .056, .03], ['ha' + k, s * .12, .96, -.52, s * .17, .62, -.42, .19, .08, .09, .8], ['hb' + k, s * .17, .62, -.42, s * .16, .42, -.62, .078, .05, .04], ['hc' + k, s * .16, .42, -.62, s * .16, .12, -.58, .046, .042, .03], ['hc' + k, s * .16, .1, -.575, s * .16, .045, -.55, .043, .054, .02]])],
  },
  goat: {
    cell: .016, size: [[-.2, -.01, -.46], [.2, .99, .62]], loose: .018, tall: .6,
    bones: [['hips', null, 0, .56, -.22], ['spine', 'hips', 0, .56, -.06], ['chest', 'spine', 0, .55, .1], ['neck', 'chest', 0, .62, .22], ['head', 'neck', 0, .84, .36], ['jaw', 'head', 0, .82, .4], ['t1', 'hips', 0, .63, -.34], ['t2', 't1', 0, .68, -.39], ['t3', 't2', 0, .7, -.42], ...both((s, k) => [['fa' + k, 'chest', s * .07, .5, .2], ['fb' + k, 'fa' + k, s * .075, .32, .18], ['fc' + k, 'fb' + k, s * .075, .08, .19], ['ha' + k, 'hips', s * .068, .54, -.22], ['hb' + k, 'ha' + k, s * .08, .36, -.17], ['hc' + k, 'hb' + k, s * .08, .23, -.28]])],
    flesh: [['hips', 0, .56, -.25, 0, .56, -.06, .115, .13, .04], ['spine', 0, .555, -.1, 0, .54, .08, .135, .14, .05, .94], ['chest', 0, .54, .06, 0, .54, .19, .135, .115, .05, .84], ['neck', 0, .6, .18, 0, .81, .335, .085, .056, .06, .8], ['head', 0, .865, .355, 0, .85, .4, .06, .054, .03, .9], ['head', 0, .845, .42, 0, .79, .515, .042, .029, .025], ['jaw', 0, .81, .4, 0, .772, .49, .026, .019, .015], ['t1', 0, .63, -.34, 0, .7, -.42, .034, .02, .03],
      ...both((s, k) => [['fa' + k, s * .06, .52, .2, s * .075, .32, .18, .062, .034, .04], ['fb' + k, s * .075, .32, .18, s * .075, .08, .19, .031, .021, .014], ['fc' + k, s * .075, .06, .192, s * .075, .028, .208, .021, .027, .014], ['ha' + k, s * .055, .54, -.23, s * .08, .36, -.17, .088, .042, .045, .8], ['hb' + k, s * .08, .36, -.17, s * .08, .23, -.28, .038, .024, .02], ['hc' + k, s * .08, .23, -.28, s * .08, .07, -.265, .022, .021, .014], ['hc' + k, s * .08, .055, -.262, s * .08, .028, -.25, .021, .026, .012]])],
  },
};

moreKinds(KIND);
// Toes that stay flat on the ground when a dog or a cat sits or lies down. Only the sculpted bodies have them.
for (const [k, x, f, h] of [['dog', [.068, .072], [.028, .193], [.028, -.22]], ['cat', [.038, .04], [.014, .106], [.013, -.122]]]) for (const [q, s] of [['L', -1], ['R', 1]]) KIND[k].bones.push(['fd' + q, 'fc' + q, s * x[0], ...f], ['hd' + q, 'hc' + q, s * x[1], ...h]);

// Distance to one tapered limb.
const limb = (f, x, y, z) => { const w = f[10] ?? 1, ax = f[1], ay = f[2], az = f[3], bx = f[4] - ax, by = f[5] - ay, bz = f[6] - az, h = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) / (bx * bx + by * by + bz * bz + 1e-9), 0, 1), dx = (x - ax - bx * h) / w, dy = y - ay - by * h, dz = z - az - bz * h; return (Math.sqrt(dx * dx + dy * dy + dz * dz) - f[7] - (f[8] - f[7]) * h) * Math.min(1, w); };
const skinAt = (flesh, x, y, z) => { let d = 9; for (const f of flesh) { const e = limb(f, x, y, z), k = f[9], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };

// The surface where that distance is zero, one corner in every cell it passes through.
export function grow(K) {
  const s = K.cell * (PHONE ? lean ? 1.7 : 1.35 : 1), [lo, hi] = K.size, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / s) + 1), [X, Y, Z] = n, D = new Float32Array(X * Y * Z).fill(1), at = (i, j, k) => i + X * (j + Y * k), B = 4;
  for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) { // blocks far from the skin are left empty
    if (skinAt(K.flesh, lo[0] + (i + 1.5) * s, lo[1] + (j + 1.5) * s, lo[2] + (k + 1.5) * s) > s * B * 1.1) continue; for (let c = k; c < Math.min(Z, k + B); c++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) D[at(a, b, c)] = skinAt(K.flesh, lo[0] + a * s, lo[1] + b * s, lo[2] + c * s);
  }
  const P = [], N = [], ix = [], id = new Int32Array(X * Y * Z).fill(-1), E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Float32Array(8);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let inside = 0; for (let q = 0; q < 8; q++) { c[q] = D[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) inside++; } if (!inside || inside === 8) continue; let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); m++; }
    id[at(i, j, k)] = P.length / 3; x = lo[0] + (i + x / m) * s; y = lo[1] + (j + y / m) * s; z = lo[2] + (k + z / m) * s; const h = s * .6, d = skinAt(K.flesh, x, y, z), g = v3(skinAt(K.flesh, x + h, y, z) - d, skinAt(K.flesh, x, y + h, z) - d, skinAt(K.flesh, x, y, z + h) - d).normalize(); P.push(x, y, z); N.push(g.x, g.y, g.z);
  }
  const quad = (a, b, c, d, turn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; turn ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const d = D[at(i, j, k)] < 0; if (d !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !d); if (d !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !d); if (d !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !d); }
  // How much each corner follows each bone.
  const names = K.bones.map(b => b[0]), I = [], W = []; for (let q = 0; q < P.length; q += 3) { const d = names.map(() => 9); for (const f of K.flesh) { const b = names.indexOf(f[0]); d[b] = Math.min(d[b], limb(f, P[q], P[q + 1], P[q + 2])); } const best = d.map((e, b) => [e, b]).sort((a, b) => a[0] - b[0]).slice(0, 4), w = best.map(([e]) => Math.exp(-(e - best[0][0]) / K.loose)), t = w.reduce((a, b) => a + b); I.push(...best.map(b => b[1])); W.push(...w.map(e => e / t)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); g.setAttribute('m', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(K.m ?? M.fur), 1)); g.setIndex(ix); return g;
}

// Coats. Each gets a point on the standing animal and returns its colour.
const C = c => new THREE.Color(c), blotch = (x, y, z, f, o) => Math.sin(x * f + o) * Math.cos(z * f * .8 + o * 2) + Math.sin(y * f * .9 + z * f * .5 + o * 3) * .6;
const COAT = { ...COATS,
  tan: ['#b9783c', '#ecd5ab', '#83501f', '#3d281b'], black: ['#2c2624', '#efe6d6', '#1b1716', '#1d1817'], white: ['#d3c6ab', '#ded3bd', '#bfae8d', '#5a4234'],
  cream: ['#bfae90', '#d4c8b0', '#97805f', '#54453b'], brown: ['#94613a', '#c79a6c', '#6b4022', '#33241c'], grey: ['#a8a196', '#c4beb2', '#736c62', '#453f3b'], nanny: ['#cfc3aa', '#ddd3bf', '#b5a382', '#7a6350'], kid: ['#7a4a2c', '#d9b88a', '#4f2d19', '#2c1c14'],
};
export function dye(kind, geo, coat) {
  const [base, pale, back, dark] = COAT[coat].map(C), P = geo.attributes.position, N = geo.attributes.normal, out = new Float32Array(P.count * 3), c = new THREE.Color(), I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, ears = kind === 'elephant' ? KIND.elephant.bones.flatMap(([n], i) => n === 'eL' || n === 'eR' ? [i] : []) : [];
  const marks = geo.userData.marks, touch = marks && tint(kind, coat);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), ny = N.getY(i); c.copy(base);
    if (DYE[kind]) DYE[kind](c, x, y, z, ny, { pale, back, dark, coat, fine: !!marks, ear: ears.length ? [0, 1, 2, 3].reduce((s, k) => s + (ears.includes(I.getComponent(i, k)) ? W.getComponent(i, k) : 0), 0) : 0 });
    else if (kind === 'dog') { c.lerp(back, soft(.2, .95, ny) * .75 * soft(.36, .5, y)); const under = Math.max(soft(-.25, -.8, ny) * soft(.25, .32, y), soft(.1, .03, y) * .95, soft(.17, .24, z) * soft(.5, .42, y) * soft(.3, .36, y) * soft(.075, .035, Math.abs(x)) * .95); c.lerp(pale, under); if (z > .3) { c.lerp(pale, soft(.63, .605, y) * .7); c.lerp(dark, soft(.43, .485, z) * (coat === 'white' ? .5 : .85)); } if (y > .5 && z < -.2) c.lerp(pale, soft(.63, .67, y) * .8); if (coat === 'white' && blotch(x, y, z, 11, 1.3) > .55) c.set('#a8642f'); if (coat === 'black' && z > .3 && y < .625 && y > .59) c.lerp(C('#a8642f'), .6); }
    else if (kind === 'cow') { c.lerp(back, soft(.3, 1, ny) * .35 + soft(.25, .5, z) * soft(1.15, 1.3, y) * .5); c.lerp(pale, soft(-.2, -.8, ny) * soft(.5, .7, y) * .9); c.lerp(back, soft(.5, .2, y) * .45); if (y < .085) c.set('#2b211b'); if (z > .8) { c.lerp(pale, soft(1.06, 1.12, z) * .8); c.lerp(dark, soft(1.175, 1.215, z) * .9); } if (z < -.8 && y < .5) c.lerp(dark, .85); if (coat === 'brown' && blotch(x, y, z, 4.2, .4) > .75) c.lerp(pale, .85); }
    else { c.lerp(back, soft(.4, 1, ny) * .5); c.lerp(pale, soft(-.2, -.8, ny) * .8); if (y < .045) c.set('#33271f'); if (z > .36) c.lerp(dark, soft(.47, .52, z) * .55); if (blotch(x, y, z, 8, coat === 'kid' ? .2 : 2.1) > .7) c.lerp(coat === 'kid' ? pale : C('#8a5a36'), .85); }
    touch?.(c, marks, i); const k = .94 + .12 * Math.abs(Math.sin(x * 91 + y * 57 + z * 73)); out[i * 3] = c.r * k; out[i * 3 + 1] = c.g * k; out[i * 3 + 2] = c.b * k;
  }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setAttribute('color', new THREE.BufferAttribute(out, 3)); g.setIndex(geo.index); return g;
}

// A cupped ear, thick enough to be seen from both sides.
function ear(b, root, tip, wide, cup, out, inn) {
  const A = v3(...root), D = v3(...tip).sub(A), L = D.length(), u = D.clone().normalize(), n = v3(0, 0, 1).addScaledVector(u, -u.z).normalize(), s = v3().crossVectors(u, n), R = 7, Q = 4, p = (i, j, q) => { const t = i / R, w = wide * Math.sin(Math.PI * Math.min(1, .16 + t * .84)) ** .7 * (j / Q * 2 - 1); return A.clone().addScaledVector(u, t * L).addScaledVector(s, w).addScaledVector(n, -cup * (1 - (w / wide) ** 2) + q); };
  for (const [q, c, flip] of [[0, inn, 0], [-.004, out, 1]]) for (let i = 0; i < R; i++) for (let j = 0; j < Q; j++) { const a = p(i, j, q), e = p(i + 1, j, q), f = p(i + 1, j + 1, q), g = p(i, j + 1, q); for (const t of [[a, g, f], [a, f, e]]) { const [x, y, z] = flip ? [t[0], t[2], t[1]] : t; b.tri(x.toArray(), y.toArray(), z.toArray(), c); } }
}
// Eyes, nose, ears and horns sit on the head. The lids are a piece of their own, shown when it sleeps.
const LID = { cream: '#a58b6c', white: '#c09a78', nanny: '#7d5132' };
export function trimmings(kind, coat) {
  const [base, pale, back, dark] = COAT[coat], b = new Builder(M.plain), l = new Builder(M.fur), eye = (x, y, z, r, turn) => { for (const s of [-1, 1]) { b.ball(s * x, y, z, r * .82, r * 1.02, r * 1.02, '#4b2814', { m: M.glass, shade: 0, ry: s * turn }).ball(s * (x + r * .16), y, z + r * .24, r * .62, r * .72, r * .72, '#0b0706', { m: M.glass, shade: 0, ry: s * turn }).ball(s * (x + r * .46), y + r * .42, z + r * .74, r * .22, r * .22, r * .22, '#ffffff', { shade: 0 }).ball(s * (x + r * .15), y - r * .34, z + r * .76, r * .1, r * .1, r * .1, '#e8f0ff', { shade: 0 }); l.ball(s * x, y, z, r * .88, r * 1.08, r * 1.06, LID[coat] ?? base, { shade: .3, ry: s * turn }); } };
  if (sculpted(kind)) { details(kind, coat, LID[coat] ?? base, b, l); return [b.geometry(), l.geometry()]; }
  TRIM[kind]?.({ b, l, eye, ear, coat });
  if (kind === 'dog') { eye(.035, .668, .4, .0105, .5); b.ball(0, .636, .5, .0165, .0125, .011, '#120d0c', { m: M.glass, shade: 0 }); for (const s of [-1, 1]) ear(b, [s * .034, .692, .335], [s * .066, .762, .352], .0205, .01, coat === 'white' ? '#a8642f' : back, '#8a5a48'); }
  if (kind === 'cow') { eye(.084, 1.215, 1.0, .021, .7); for (const s of [-1, 1]) { b.ball(s * .032, 1.05, 1.262, .014, .012, .008, '#120d0c', { shade: 0 }); ear(b, [s * .085, 1.27, .87], [s * .27, 1.2, .85], .05, .025, base, '#b98a78'); let q = [s * .05, 1.33, .88]; [[.1, 1.4, .87], [.14, 1.47, .88], [.145, 1.54, .91], [.115, 1.6, .94]].forEach(([x, y, z], i) => { b.rod(q, [s * x, y, z], .026 - i * .005, i > 2 ? '#3a2f28' : '#b7a98c', { m: M.leather }); q = [s * x, y, z]; }); } }
  if (kind === 'goat') { eye(.045, .865, .42, .0115, .7); for (const s of [-1, 1]) { b.ball(s * .013, .796, .543, .006, .005, .004, '#2a1c18', { shade: 0 }); ear(b, [s * .05, .875, .35], [s * .125, .79, .37], .032, .014, coat === 'kid' ? base : '#8a5a36', '#c79a86'); let q = [s * .025, .91, .35]; [[.033, .95, .325], [.042, .978, .28], [.052, .98, .232]].forEach(([x, y, z], i) => { b.rod(q, [s * x, y, z], .0135 - i * .003, '#6f5f4c', { m: M.leather }); q = [s * x, y, z]; }); } }
  return [b.geometry(), l.geometry()];
}

const bodies = new Map(), tinted = (kind, coat) => made(kind + coat, () => dye(kind, made(kind, () => body(kind, KIND[kind].m) ?? grow(KIND[kind])), coat)); export const made = (key, make) => { if (!bodies.has(key)) bodies.set(key, make()); return bodies.get(key); };
const euler = new THREE.Euler(), quat = new THREE.Quaternion();

export class Beast {
  constructor(kind, coat) {
    const K = this.K = KIND[kind], geo = tinted(kind, coat), [bits, lids] = made(`${kind}${coat}bits`, () => trimmings(kind, coat)); this.kind = kind; this.group = new THREE.Group();
    this.bones = {}; const list = K.bones.map(([n, p, x, y, z]) => { const b = new THREE.Bone(), P = p && K.bones.find(o => o[0] === p); b.name = n; b.position.set(x - (P ? P[2] : 0), y - (P ? P[3] : 0), z - (P ? P[4] : 0)); if (p) this.bones[p].add(b); this.bones[n] = b; return b; });
    this.skin = new THREE.SkinnedMesh(geo, gloss); this.skin.castShadow = this.skin.receiveShadow = true; this.skin.add(list[0]); this.group.add(this.skin); this.skin.bind(new THREE.Skeleton(list)); this.skin.boundingSphere = new THREE.Sphere(v3(0, K.tall * .6, 0), K.tall * 1.6);
    const h = K.bones.find(b => b[0] === 'head'), put = g => { const m = new THREE.Mesh(g, gloss); m.position.set(-h[2], -h[3], -h[4]); m.castShadow = true; this.bones.head.add(m); return m; }; put(bits); this.lids = put(lids); this.lids.visible = false;
    this.rest = v3(0, K.bones[0][3], K.bones[0][4]); this.want = {}; this.now = Object.fromEntries(K.bones.map(b => [b[0], [0, 0, 0]])); this.pos = this.rest.clone(); this.t = Math.random() * 20; this.step = 0; this.glad = 0; this.eat = 0; this.gaze = 0; this.move = 0; this.pose = 'stand';
    this.offered = this.out = this.dip = this.nip = this.chews = 0; this.food = null; // food held out to it, a paw or trunk stretched out, head down to a dish, one bite, and chewing
  }
  // pose: stand, sit, lie, sleep, graze. speed in metres a second. look: how far to turn the head towards somebody.
  tick(dt, { speed = 0, look = null } = {}) {
    const { K, kind } = this, w = {}, set = (n, x = 0, y = 0, z = 0) => { w[n] = [x, y, z]; }, dog = kind === 'dog' || kind === 'cat', cat = kind === 'cat', ape = kind === 'monkey', big = kind === 'elephant', bull = kind === 'cow' || kind === 'buffalo', t = this.t += dt, P = this.rest.clone(), S = K.tall / .5; this.glad = Math.max(0, this.glad - dt); this.eat = Math.max(0, this.eat - dt); for (const k of ['offered', 'out', 'dip', 'chews']) this[k] = Math.max(0, this[k] - dt); this.nip = Math.max(0, this.nip - dt * 2.3); const tug = Math.sin(this.nip * Math.PI); this.move += (Math.min(1, speed / .5) - this.move) * (1 - Math.exp(-7 * dt)); const go = this.move > .08, pose = go ? 'stand' : this.pose, breath = Math.sin(t * (dog ? 2.1 : 1.3)); this.step += dt * speed * (cat ? 11 : ape ? 8.5 : dog ? 7.5 : kind === 'goat' ? 6 : big ? 1.75 : 3.1) / (1 + speed * (dog || ape ? .13 : .08));
    this.gaze += (clamp(look ?? 0, -1.1, 1.1) - this.gaze) * (1 - Math.exp(-4 * dt)); const G = this.gaze, idle = Math.sin(t * .43) * .12;
    if (ape && pose === 'sit') { // upright, with its hands on its knees or at its mouth
      const feed = this.eat > 0, bob = Math.sin(t * 6) * .05; P.y = .115; set('hips', -1.12 + breath * .01); set('spine', .1); set('chest', .1); set('neck', .5, G * .5 + idle); set('head', .42 + (feed ? bob : 0), G * .5 + idle * 1.4, Math.sin(t * .37) * .08);
      for (const k of ['L', 'R']) { const s = k === 'L' ? -1 : 1, up = feed && k === 'R'; if (this.out > 0 && k === 'R') { set('ha' + k, -.82, 0, s * .22); set('hb' + k, 1.18); set('hc' + k, .74); set('faR', -.55, 0, .05); set('fbR', -.35); set('fcR', .1); continue; } set('ha' + k, -.82, 0, s * .22); set('hb' + k, 1.18); set('hc' + k, .74); set('fa' + k, up ? .05 : .62, 0, up ? -.2 : s * .1); set('fb' + k, up ? -2.1 + bob : -.72); set('fc' + k, up ? -.4 : .5); } set('t1', 1.0); set('t2', .1, .25 + Math.sin(t * .8) * .1); set('t3', -.25, .3 + Math.sin(t * .8 - .6) * .2);
    } else if (pose === 'sit' || pose === 'lie' || pose === 'sleep') { // dogs and cats
      const lie = pose !== 'sit', tip = lie ? -.05 : -.9; P.y = (lie ? pose === 'sleep' ? .112 : .118 : .132) * S; P.z += lie ? 0 : .05 * S; set('hips', tip, 0, 0); set('spine', lie ? .02 : .08, lie ? .14 : 0); set('chest', lie ? .06 : .06, lie ? .12 : 0);
      for (const k of ['L', 'R']) { const s = k === 'L' ? -1 : 1; if (lie) { set('fa' + k, .76, 0, s * .06); set('fb' + k, -2.2 + s * .02, s * -.06); set('fc' + k, .05); set('fd' + k, 1.38); set('ha' + k, -1.15, s * .16, s * .1); set('hb' + k, 1.45); set('hc' + k, -1.75); set('hd' + k, 1.5); } else { set('fa' + k, .72 + s * .03, 0, s * .03); set('fb' + k, -.05); set('fc' + k, .1); set('ha' + k, -.4, s * .2, s * .1); set('hb' + k, 1.4); set('hc' + k, -1.6); set('hd' + k, 1.5); } }
      if (pose === 'sleep') { set('neck', 1.3, .42, .1); set('head', -1.02, .34, .2); } else if (this.dip > 0) { set('neck', .92 + tug * .12, Math.sin(t * 1.3) * .08); set('head', .32 - tug * .22, 0, Math.sin(t * 2.1) * .14); } else { set('neck', lie ? .02 : .42, G * .45); set('head', lie ? .06 : .24 + idle * .4, G * .5 + idle * .5); } if (cat) { set('t1', lie ? -.72 : .3, .35); set('t2', lie ? -.2 : -.3, .8); set('t3', lie ? -.5 : -.62, 1); } else { set('t1', lie ? -1.4 : -.32, lie ? .3 : .1); set('t2', lie ? -.12 : -.32, .4); set('t3', -.8, .4); }
    } else {
      const q = this.move, sp = speed, run = dog ? soft(2, 5, sp) : soft(1.5, 4, sp), A = q * (big ? .27 : dog || ape ? .42 + run * .32 : bull ? .3 + run * .22 : .36 + run * .2), J = big ? .62 : 1, f = this.step, beat = run > .5 ? { fL: 0, fR: .5, hL: .5, hR: 0 } : { hL: 0, fL: .25, hR: .5, fR: .75 };
      for (const k of ['L', 'R']) { const a = f + beat['f' + k] * 6.283, h = f + beat['h' + k] * 6.283, up = Math.max(0, Math.cos(a)), lift = Math.max(0, Math.cos(h)); set('fa' + k, -Math.sin(a) * A + .05 * q); set('fb' + k, up * A * 1.7 * J); set('fc' + k, up * A * .9 * J); set('ha' + k, -Math.sin(h) * A * .9 - lift * A * .5); set('hb' + k, lift * A * 1.7 * J); set('hc' + k, -lift * A * 1.3 * J); }
      P.y += Math.abs(Math.sin(f)) * .012 * S * q * (1 + run) - .006 * S * q; const sway = Math.sin(f) * .035 * q; set('hips', run * .06 * Math.sin(f * 1), 0, sway); set('spine', 0, sway * .8, -sway); set('chest', -run * .06 * Math.sin(f), -sway * .8, -sway * .6);
      const graze = pose === 'graze' && !(this.eat > 0) && !(this.offered > 0), bite = this.eat > 0 || this.offered > 0 ? 1 : 0, nod = Math.sin(f * 2) * .05 * q;
      if (big) { // the trunk hangs and sways, gathers grass, and curls up to the mouth
        const w1 = Math.sin(t * .9) * .09 + Math.sin(f) * .05 * q, w2 = Math.sin(t * .9 - .8) * .13, cyc = (t * .16) % 1, fold = this.eat > 0 ? 1 : graze ? soft(.45, .62, cyc) * soft(1, .82, cyc) : 0, hail = this.glad > 0 && this.eat <= 0 ? soft(0, .6, Math.min(this.glad, 4.4 - Math.min(this.glad, 4.4) + .6)) : 0;
        set('neck', .02 + nod * .4 - hail * .12, G * .25 + idle * .3); set('head', .05 - nod * .3 - hail * .16, G * .3 + idle * .4, Math.sin(t * .45) * .03); set('k1', mix(mix(.05 + w1 * .6, .5, fold), -1.15, hail), 0, w1); set('k2', mix(mix(.04 + w2 * .5, .95, fold), -.75, hail), 0, w2); set('k3', mix(mix(graze ? .25 : -.05, 1.15, fold), -.7, hail), 0, w2 * 1.2); set('k4', mix(mix(graze ? .5 : -.35 + w2, .7, fold), .9 + Math.sin(t * 7) * .1, hail));
        if (this.out > 0) { set('head', -.06, G * .3); set('k1', -.3 + w1 * .3, 0, w1 * .4); set('k2', -.12); set('k3', -.3, 0, w2 * .3); set('k4', -.4 + Math.sin(t * 3) * .1); }
        for (const [k, s] of [['L', -1], ['R', 1]]) set('e' + k, 0, s * (.16 + .3 * Math.max(0, Math.sin(t * 1.5 + s * .2)) + (this.glad > 0 ? .25 * Math.max(0, Math.sin(t * 5)) : 0)));
      } else if (graze) { const d = bull ? 1.12 : 1.42; set('neck', d + Math.sin(t * .6) * .05, Math.sin(t * .31) * .16); set('head', bull ? .16 : -.1, 0); } else if (bite) { set('neck', (bull ? .42 : .55) - tug * .2, G * .4); set('head', (bull ? -.3 : -.12) - tug * .16, G * .5, tug * .12); } else { set('neck', (dog ? .06 : ape ? -.12 : kind === 'buffalo' ? .24 : .1) + nod + breath * .012 - run * .12, G * .42 + idle * (1 - q) * .8); set('head', (dog ? .04 : ape ? .1 : kind === 'buffalo' ? -.16 : .06) - nod * .6, G * .55 + idle * (1 - q)); }
      if (ape) { set('t1', .12); set('t2', .12, Math.sin(t * .9) * .2); set('t3', -.2, Math.sin(t * .9 - .7) * .25); } else if (cat) { set('t1', this.glad > 0 ? .9 : .1); set('t2', this.glad > 0 ? .35 : 0); set('t3', .1); } else if (dog) { set('t1', -.1 + run * .5); set('t2', 0); set('t3', 0); } else { const flick = Math.max(0, Math.sin(t * .9)) ** 6; set('t1', -.04 + (kind === 'goat' ? 0 : .06 * q), Math.sin(t * 3.2) * .1 * flick, Math.sin(t * 4.4) * .55 * flick); set('t2', 0, 0, Math.sin(t * 4.4 - .8) * .7 * flick); set('t3', 0, 0, Math.sin(t * 4.4 - 1.5) * .7 * flick); }
    }
    const chew = this.nip > 0 ? tug * .34 : this.chews > 0 ? Math.max(0, Math.sin(t * (bull || big ? 5.4 : 10))) * .2 : this.offered > 0 ? .1 : this.eat > 0 || bull && pose === 'graze' ? Math.max(0, Math.sin(t * 7)) * .24 : dog && !cat && (this.glad > 0 || speed > 2.5) ? .2 + Math.sin(t * 13) * .05 : bull ? Math.max(0, Math.sin(t * 2.6)) * .09 : big && this.glad > 0 ? .3 : 0; set('jaw', chew, bull && this.chews > 0 ? Math.sin(t * 5.4 + 1) * .14 : 0);
    if (cat && pose !== 'sleep') { w.t2 = [w.t2[0], w.t2[1] + Math.sin(t * 1.7) * .3, 0]; w.t3 = [w.t3[0], w.t3[1] + Math.sin(t * 1.7 - .9) * .6, 0]; if (this.glad > 0) { w.neck = [w.neck[0], w.neck[1], Math.sin(t * 2.2) * .16]; w.head = [w.head[0] + .08, w.head[1], Math.sin(t * 2.2 - .5) * .22]; } }
    else if (dog && pose !== 'sleep') { const wag = this.glad > 0 ? 1 : look != null ? .45 : .12; w.t1 = [w.t1[0], Math.sin(t * (this.glad > 0 ? 15 : 9)) * .75 * wag, 0]; w.t2 = [w.t2[0], Math.sin(t * (this.glad > 0 ? 15 : 9) - .7) * .5 * wag, 0]; if (this.glad > 0) w.hips = [w.hips[0], w.hips[1] + Math.sin(t * 15) * .05, w.hips[2]]; }
    if (!dog && !big && this.glad > 0) { w.head = [w.head[0] + .1, w.head[1], Math.sin(t * 2.4) * .14]; }
    const e = 1 - Math.exp(-(go ? 16 : pose === 'sleep' ? 3 : 6.5) * dt), quick = 1 - Math.exp(-22 * dt); for (const n in this.now) { const a = this.now[n], b = w[n] ?? [0, 0, 0], k = n[0] === 't' || n === 'jaw' ? quick : e; for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * k; this.bones[n].quaternion.setFromEuler(euler.set(a[0], a[1], a[2], 'YXZ')); } this.pos.lerp(P, e); this.bones.hips.position.copy(this.pos); this.bones.chest.scale.setScalar(1 + breath * (pose === 'sleep' ? .018 : .009)); this.bones.neck.scale.setScalar(1 / this.bones.chest.scale.x);
    if (this.food) { const f = this.food; f.t += dt; f.m.position.y = f.y - chew * .1; f.m.scale.setScalar(f.size * (1 - .85 * soft(f.life * .35, f.life, f.t))); if (f.t > f.life) this.chomp(null); }
    const blink = dog ? 4.1 : 5.3; this.lids.visible = pose === 'sleep' || t % blink < .13 || (cat || !dog) && !big && this.glad > .4;
  }
  // Something that hangs from its mouth and gets smaller while it chews.
  chomp(m, life = 1, size = 1) { this.food?.m.removeFromParent(); this.food = null; if (!m) return; this.mouth(m.position); this.bones.head.worldToLocal(m.position); m.position.z -= this.K.tall * .03; m.visible = true; this.bones.head.add(m); this.food = { m, t: 0, life, y: m.position.y, size }; }
  // The tip of its nose, and the top of its head, in the world.
  mouth(out = v3()) { return this.kind === 'elephant' ? this.bones.k4.localToWorld(out.set(0, -.3, .12)) : this.bones.head.localToWorld(out.set(...{ cow: [0, -.2, .42], buffalo: [0, -.2, .44], goat: [0, -.06, .19], cat: [0, -.005, .078], monkey: [0, -.008, .12] }[this.kind] ?? [0, 0, .19])); }
  crown(out = v3()) { return this.kind === 'elephant' ? this.bones.k1.localToWorld(out.set(0, .1, .2)) : this.bones.head.localToWorld(out.set(...{ cow: [0, .1, .06], buffalo: [0, .13, .06], cat: [0, .055, .02], monkey: [0, .1, .02] }[this.kind] ?? [0, .06, .02])); }
}

// Animals with a place of their own: dogs that sleep, wake, make friends and follow, and goats that wander and graze.
export class Pets {
  constructor(scene, list) { this.list = list.map(o => { const b = new Beast(o.kind, o.coat); scene.add(b.group); return Object.assign(b, o, { x: o.x, z: o.z, h: o.h ?? 0, speed: 0, mode: 'home', fond: 0, alert: 0, busy: 0, dash: 0, goX: o.x, goZ: o.z, rest: b.rest, waits: Math.random() * 6 }); }); for (const b of this.list) { b.pose = b.kind === 'dog' || b.kind === 'cat' ? 'sleep' : b.kind === 'monkey' ? 'sit' : 'graze'; b.group.position.set(b.x, b.y ?? 0, b.z); b.group.rotation.y = b.h; for (let i = 0; i < 40; i++) b.tick(.1); } }
  home() { for (const b of this.list) { b.homeX ??= b.x; b.homeZ ??= b.z; b.homeH ??= b.h; Object.assign(b, { loyal: false, x: b.homeX, z: b.homeZ, h: b.homeH, mode: 'home', speed: 0, dash: 0, busy: 0, goX: b.homeX, goZ: b.homeZ }); b.group.position.set(b.x, b.y ?? 0, b.z); } }
  // who: the player. ride: true in a moving vehicle. push(b): keeps it out of walls. floor(x, z): ground height.
  update(dt, who, ride, push, floor) {
    for (const b of this.list) {
      if (b.rides) { b.group.visible = true; b.rides(Math.min(dt, .05)); continue; } // in a vehicle: dogride.js
      const dx = who.x - b.x, dz = who.z - b.z, d = Math.hypot(dx, dz); b.group.visible = d < 80; b.busy -= dt; b.alert -= dt; b.dash -= dt; if (d > 80 && b.mode !== 'follow') { if (b.mode === 'back') { b.x = b.homeX ?? b.x; b.z = b.homeZ ?? b.z; } continue; }
      b.homeX ??= b.x; b.homeZ ??= b.z; b.homeH ??= b.h; let tx = b.x, tz = b.z, want = 0, turn = null; const dog = b.kind === 'dog' || b.kind === 'cat', ape = b.kind === 'monkey', big = b.kind === 'elephant';
      if (ride && !big && d < 4.2 && b.busy < 0) { b.dash = 1.3; b.goX = b.x - dx / d * 6; b.goZ = b.z - dz / d * 6; if (b.mode === 'home') b.mode = 'back'; }
      if (b.dash > 0) { tx = b.goX; tz = b.goZ; want = dog ? 5.5 : 4; }
      else if (b.mode === 'follow') { if (b.loyal && d > 42) { const k = 1 - 24 / d; b.x += dx * k; b.z += dz * k; push(b); } if (d > 70 && !b.loyal) { b.mode = 'back'; b.x = b.homeX; b.z = b.homeZ; } else if (d > (b.going ? 1.7 : 2.6)) { b.going = true; tx = who.x; tz = who.z; want = d > 9 ? b.loyal ? Math.max(7.4, Math.abs(who.speed) + 1) : 7.4 : d > 4 ? Math.max(3.4, Math.abs(who.speed) + .8) : Math.max(1.6, Math.abs(who.speed)); } else { b.going = false; turn = Math.atan2(dx, dz); } }
      else if (b.mode === 'stay' && b.lead) { const l = Math.hypot(b.lead.x - b.x, b.lead.z - b.z); if (l > b.lead.gap) { tx = b.lead.x; tz = b.lead.z; want = Math.min(2.5, .5 + (l - b.lead.gap) * .7); } }
      else if (b.mode === 'back') { tx = b.homeX; tz = b.homeZ; want = 1.7; if (Math.hypot(tx - b.x, tz - b.z) < .5) b.mode = 'home'; }
      else if (b.mode === 'home' && !dog && b.busy < 0) { b.waits -= dt; if (b.waits < 0) { b.waits = 7 + Math.random() * 9; const a = Math.random() * 6.3, r = Math.random() * (b.roam ?? 5); b.goX = b.homeX + Math.sin(a) * r; b.goZ = b.homeZ + Math.cos(a) * r; } tx = b.goX; tz = b.goZ; want = Math.hypot(tx - b.x, tz - b.z) > .5 ? ape ? 1 : .7 : 0; }
      if (b.busy > 0) { want = 0; turn = Math.atan2(dx, dz); } if (dog && b.alert < 0 && b.mode === 'home' && d < 3.4 && !ride) b.alert = 5;
      const gx = tx - b.x, gz = tz - b.z, g = Math.hypot(gx, gz); if (want && g > .05) turn = Math.atan2(gx, gz); else want = 0; if (turn != null && (want || b.pose !== 'sleep' || b.busy > 0)) b.h += near(b.h, turn) * (1 - Math.exp(-(big ? .9 : want ? 7 : 2.4) * dt)); b.speed += (want - b.speed) * (1 - Math.exp(-5 * dt));
      if (b.speed > .05) { const px = b.x, pz = b.z; b.x += Math.sin(b.h) * b.speed * dt; b.z += Math.cos(b.h) * b.speed * dt; b.vx = b.vz = 0; push(b); b.real = Math.hypot(b.x - px, b.z - pz) / Math.max(dt, .001); } else b.real = 0;
      if (dog) b.pose = b.mode === 'follow' || b.mode === 'stay' || b.busy > 0 ? 'sit' : b.alert > 0 ? 'lie' : b.mode === 'home' ? 'sleep' : 'stand'; else if (ape) b.pose = 'sit'; else b.pose = b.busy > 0 || d < (big ? 6 : 3) ? 'stand' : 'graze'; if ((b.eat > 0 || b.offered > 0) && dog) b.pose = 'stand'; if (b.dip > 0) b.pose = 'lie';
      b.group.position.set(b.x, b.mode === 'home' && b.y != null ? b.y : b.group.position.y + (floor(b.x, b.z) - b.group.position.y) * (b.real > 0 || b.y == null ? 1 - Math.exp(-14 * dt) : 0), b.z); b.group.rotation.y = b.h; if (d < 45 || b.real > 0) b.tick(Math.min(dt, .05), { speed: Math.min(b.real, b.speed), look: d < 7 && b.pose !== 'sleep' ? near(b.h, Math.atan2(dx, dz)) : null });
    }
  }
  nearest(p, reach) { let best = null, score = reach; for (const b of this.list) { const d = Math.hypot(b.x - p.x, b.z - p.z) - (b.kind === 'elephant' ? 1.7 : b.kind === 'buffalo' ? .6 : 0); if (d < score) { score = d; best = b; } } return best; }
}
