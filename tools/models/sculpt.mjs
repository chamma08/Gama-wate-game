// The sculptor for the animals: muscles, bones, cuts and thin sheets are melted together into one skin.
// A shape is a list of steps. Every step knows its bone, so the skin follows the bones that already move the animals in the game.
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export { clamp, soft, sub, len, unit, cross, dot };
// Smooth meeting of two distances.
const join = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const turn = ([rx, ry, rz]) => { const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)]; // columns of Ry * Rx * Rz
  return [c * e + d * b * f, -c * f + d * b * e, d * a, a * f, a * e, -b, -d * e + c * b * f, d * f + c * b * e, c * a]; };
// Catmull-Rom through the points, with a radius at each.
export const curve = (P, R, n = 6) => { const o = []; for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < n || i === P.length - 2 && q === n; q++) { const t = q / n, g = j => P[clamp(j, 0, P.length - 1)], r = j => R[clamp(j, 0, R.length - 1)], f = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); o.push({ p: [0, 1, 2].map(c => f(g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c])), r: Math.max(1e-4, f(r(i - 1), r(i), r(i + 1), r(i + 2))), u: i + t }); } return o; };

export class Clay {
  constructor() { this.steps = []; this.marks = []; this.bumps = []; this.into = this.steps; }
  put(o) { this.into.push(o); return this; }
  // A limb from a to b, ra and rb thick, melting in over k, w times as wide as it is deep.
  limb(bone, a, b, ra, rb, k = .02, w = 1) { const d = sub(b, a), q = 1 / (dot(d, d) + 1e-12), W = Math.min(1, w); return this.put({ bone, k, far: Math.max(ra, rb) * Math.max(1, w), box: [a, b], f: (x, y, z) => { const h = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) * q, 0, 1), X = (x - a[0] - d[0] * h) / w, Y = y - a[1] - d[1] * h, Z = z - a[2] - d[2] * h; return (Math.sqrt(X * X + Y * Y + Z * Z) - ra - (rb - ra) * h) * W; } }); }
  egg(bone, c, r, k = .02, rot = null) { const m = rot && turn(rot); return this.put({ bone, k, far: Math.max(...r), box: [c, c], f: (x, y, z) => { let X = x - c[0], Y = y - c[1], Z = z - c[2]; if (m) [X, Y, Z] = [m[0] * X + m[3] * Y + m[6] * Z, m[1] * X + m[4] * Y + m[7] * Z, m[2] * X + m[5] * Y + m[8] * Z]; const a = X / r[0], b = Y / r[1], d = Z / r[2], l = Math.sqrt(a * a + b * b + d * d), g = Math.sqrt((a / r[0]) ** 2 + (b / r[1]) ** 2 + (d / r[2]) ** 2); return g < 1e-9 ? -Math.min(...r) : l * (l - 1) / g; } }); }
  // A bent tube. bones: one, or one for every stretch between the points.
  tube(bones, P, R, k = .01, w = 1) { const C = curve(P, R), B = [].concat(bones); let own = this.into; for (let i = 0; i < C.length - 1; i++) this.limb(B[Math.min(B.length - 1, Math.floor(C[i].u + 1e-6))], C[i].p, C[i + 1].p, C[i].r, C[i + 1].r, i ? Math.min(k, C[i].r * .5) : k, w); return this; }
  // A thin cupped sheet, for ears: from root to tip, facing `face`, wide(t), thick, how hollow, how much the tip hangs over.
  leaf(bone, root, tip, face, wide, thick, cup, k = .006, bend = 0) { const d = sub(tip, root), L = len(d), u = unit(d), f0 = sub(face, u.map(v => v * dot(face, u))), n = unit(f0), s = cross(u, n), W = Math.max(...Array.from({ length: 21 }, (_, i) => wide(i / 20)));
    return this.put({ bone, k, far: L * .6 + W, box: [root, tip], leaf: { root, u, n, s, L, wide, cup, bend, W, thick }, f: (x, y, z) => { const q = [x - root[0], y - root[1], z - root[2]], a = dot(q, u), t = clamp(a / L, 0, 1), S = dot(q, s), e = Math.min(1.3, Math.abs(S) / W), N = dot(q, n) - cup * e * e - bend * t * t + cup * .4, dx = Math.max(Math.abs(S) - wide(t), -a, a - L), dn = Math.abs(N) - thick * (1 - .45 * t); return dx > 0 && dn > 0 ? Math.hypot(dx, dn) * .8 : Math.max(dx, dn) * .8; } }); }
  // Steps that are finished among themselves before they join the rest.
  group(k, make) { const up = this.into, g = this.into = []; make(this); this.into = up; up.push({ group: g, k }); return this; }
  // The same calls, taken away instead of added.
  cut(k, make) { const up = this.into, g = this.into = []; make(this); this.into = up; for (const s of g) { s.cut = true; s.k = k; } up.push(...g); return this; }
  // Paint for the game: which part of the skin is nose, hoof, inside of the ear... w(x, y, z, n) from 0 to 1.
  mark(tag, w) { this.marks.push({ tag, w }); return this; }
  spot(tag, c, r, fade = .25) { return this.mark(tag, (x, y, z) => 1 - soft(1, 1 + fade, Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]))); }
  bump(f) { this.bumps.push(f); return this; }
  // Lids round an eye: a ring of skin with an almond opening. turn: how far the eye looks sideways, tilt: outer corner up.
  lids(bone, c, r, side, turnY, { tilt = .12, open = .62, wide = 1.02, fat = 1.24, k = .006 } = {}) { const d = [Math.sin(turnY) * side, 0, Math.cos(turnY)], front = [0, 1, 2].map(i => c[i] + d[i] * r * 1.0); this.cut(k * .8, q => q.egg(bone, c, [r * 1.02, r * 1.02, r * 1.02])); this.group(k, q => { q.egg(bone, c, [r * fat, r * fat * .98, r * fat]); q.cut(r * .12, h => h.egg(bone, front, [r * wide, r * open, r * 1.1], 0, [0, turnY * side, tilt * side])); q.cut(0, h => h.egg(bone, c, [r * .97, r * .97, r * .97])); }); return this.mark('rim', (x, y, z) => { const X = x - c[0], Y = y - c[1], Z = z - c[2], l = Math.hypot(X, Y, Z), a = (X * d[0] + Z * d[2]) / l; return l > r * 1.6 || a < .1 ? 0 : 1 - soft(r * 1.12, r * 1.26, l); }); }
  bake() { // flat lists are quicker to walk
    const walk = (S, d0, x, y, z) => { let d = d0; for (const s of S) { if (s.group) { d = join(d, walk(s.group, 9, x, y, z), s.k); continue; } if (s.cut) { if (d > s.k + .5) continue; const e = -s.f(x, y, z), h = s.k > 0 ? Math.max(s.k - Math.abs(d - e), 0) / s.k : 0; d = Math.max(d, e) + h * h * s.k * .25; } else { const m = s.mid, D = Math.hypot(x - m[0], y - m[1], z - m[2]) - s.reach; if (D * s.slim > d + s.k) continue; d = join(d, s.f(x, y, z), s.k); } } return d; };
    const prep = S => S.forEach(s => { if (s.group) return prep(s.group); const [a, b] = s.box; s.mid = [0, 1, 2].map(i => (a[i] + b[i]) / 2); s.reach = len(sub(a, b)) / 2 + s.far; s.slim = 1; }); prep(this.steps);
    this.at = (x, y, z) => { let d = walk(this.steps, 9, x, y, z); if (Math.abs(d) < .2) for (const f of this.bumps) d += f(x, y, z, d); return d; };
    this.solid = []; const list = S => S.forEach(s => s.group ? list(s.group) : s.cut || this.solid.push(s)); list(this.steps); return this;
  }
}

// The skin of the clay. grid: { lo, hi, cell, fine: [{ lo, hi, cell }] }: the lines of the grid lie closer together where something small is.
export function skin(clay, { lo, hi, cell, fine = [] }, bones, loose) {
  clay.bake(); const at = clay.at, axis = c => { const o = []; let v = lo[c]; while (v < hi[c]) { o.push(v); let s = cell; for (const f of fine) { const d = Math.max(f.lo[c] - v - cell, v - f.hi[c], 0); s = Math.min(s, f.cell + d * .25); } v += s; } o.push(hi[c]); return o; };
  const A = [0, 1, 2].map(axis), [X, Y, Z] = A.map(a => a.length), D = new Float32Array(X * Y * Z).fill(1), id = (i, j, k) => i + X * (j + Y * k), B = 4;
  for (let k = 0; k < Z; k += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) { const e = [Math.min(X - 1, i + B), Math.min(Y - 1, j + B), Math.min(Z - 1, k + B)], p = [i, j, k].map((v, c) => (A[c][v] + A[c][e[c]]) / 2), r = Math.hypot(...[i, j, k].map((v, c) => A[c][e[c]] - A[c][v])) / 2; const m = at(...p); if (Math.abs(m) > r * 2.2 + .004) { if (m < 0) for (let c = k; c < e[2]; c++) for (let b = j; b < e[1]; b++) for (let a = i; a < e[0]; a++) D[id(a, b, c)] = -1; continue; } for (let c = k; c < Math.min(Z, k + B); c++) for (let b = j; b < Math.min(Y, j + B); b++) for (let a = i; a < Math.min(X, i + B); a++) D[id(a, b, c)] = at(A[0][a], A[1][b], A[2][c]); }
  const P = [], ix = [], V = new Int32Array(X * Y * Z).fill(-1), E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Float32Array(8), mix = (a, b, t) => a + (b - a) * t;
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let n = 0; for (let q = 0; q < 8; q++) { c[q] = D[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) n++; } if (!n || n === 8) continue; let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); m++; }
    V[id(i, j, k)] = P.length / 3; P.push(mix(A[0][i], A[0][i + 1], x / m), mix(A[1][j], A[1][j + 1], y / m), mix(A[2][k], A[2][k + 1], z / m));
  }
  const quad = (a, b, c, d, t) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; t ? ix.push(a, c, b, a, d, c) : ix.push(a, b, c, a, c, d); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const d = D[id(i, j, k)] < 0; if (d !== D[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !d); if (d !== D[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !d); if (d !== D[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !d); }
  // Loose crumbs are thrown away: only the largest piece and real parts stay.
  const N = P.length / 3, up = Int32Array.from({ length: N }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let q = 0; q < ix.length; q += 3) { up[find(ix[q])] = find(ix[q + 1]); up[find(ix[q])] = find(ix[q + 2]); } const size = new Map(); for (let q = 0; q < ix.length; q += 3) { const r = find(ix[q]); size.set(r, (size.get(r) ?? 0) + 1); } const big = Math.max(...size.values()), keep = []; let bits = 0; for (const [r, n] of size) if (n < big * .3) bits++; for (let q = 0; q < ix.length; q += 3) if (size.get(find(ix[q])) >= big * .3) keep.push(ix[q], ix[q + 1], ix[q + 2]);
  const Q = new Float32Array(N * 3), S = new Float32Array(N), T = new Uint8Array(N), TW = new Float32Array(N), I = new Uint8Array(N * 4), W = new Float32Array(N * 4), names = bones.map(b => b[0]), h = Math.min(cell, ...fine.map(f => f.cell)) * .8, tags = clay.tags, own = clay.solid.map(s => names.indexOf(s.bone)); if (own.includes(-1)) throw new Error('no such bone: ' + clay.solid[own.indexOf(-1)].bone);
  const tall = hi[1] - lo[1];
  for (let q = 0; q < N; q++) {
    let x = P[q * 3], y = P[q * 3 + 1], z = P[q * 3 + 2]; const g = (e) => unit([at(x + e, y, z) - at(x - e, y, z), at(x, y + e, z) - at(x, y - e, z), at(x, y, z + e) - at(x, y, z - e)]); let n = g(h); { const d = at(x, y, z); if (Math.abs(d) < h * 2) { x -= n[0] * d * .7; y -= n[1] * d * .7; z -= n[2] * d * .7; P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; } } Q.set(n, q * 3);
    let o = 0, w = 1, t = 0; for (const k of [.008, .02, .045, .09]) { const r = k * tall; o += w * clamp((r - at(x + n[0] * r, y + n[1] * r, z + n[2] * r)) / r, 0, 1); t += w; w *= .72; } S[q] = 1 - .62 * (o / t) ** 1.15; // the shade in the folds
    for (const m of clay.marks) { const v = m.w(x, y, z, n); if (v > TW[q]) { TW[q] = v; T[q] = tags.indexOf(m.tag); if (T[q] === 255) throw new Error('no such mark: ' + m.tag); } }
    const d = names.map(() => 9); clay.solid.forEach((s, i) => { const e = s.f(x, y, z); if (e < d[own[i]]) d[own[i]] = e; }); const best = d.map((e, b) => [e, b]).sort((a, b) => a[0] - b[0]).slice(0, 4), v = best.map(([e]) => Math.exp(-(e - best[0][0]) / loose)), sum = v.reduce((a, b) => a + b); best.forEach(([, b], i) => { I[q * 4 + i] = v[i] / sum < .012 ? 0 : b; W[q * 4 + i] = v[i] / sum < .012 ? 0 : v[i] / sum; });
  }
  return { P: Float32Array.from(P), Q, S, T, TW, I, W, ix: Uint32Array.from(keep), bits, grid: [X, Y, Z] };
}
