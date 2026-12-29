// The slow part of lod.js, in plain lists of numbers: it runs in weave.worker.js, beside the game, while people already play.
// Points closer together than this (in metres) become one, for each level after the first.
export const CELLS = [.008, .022, .06, .16];
let table = new Int32Array(1 << 16);
const room = n => { let s = 1 << 16; while (s < n * 2) s <<= 1; if (table.length < s) table = new Int32Array(s); table.fill(-1, 0, s); return s - 1; };
const MIX = (h, v) => { h = Math.imul(h ^ v, 0x9E3779B1); return h ^ h >>> 15; };
const axis = (x, y, z) => { const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z); return a > b && a > c ? x > 0 ? 0 : 1 : b > c ? y > 0 ? 2 : 3 : z > 0 ? 4 : 5; };

// For every corner the first corner that is exactly the same.
function same(A, V) {
  const at = Object.values(A).map(a => { const k = a.array.BYTES_PER_ELEMENT * a.itemSize; return k % 4 ? [a.array, a.itemSize] : [new Uint32Array(a.array.buffer, a.array.byteOffset, V * k / 4), k / 4]; }), out = new Uint32Array(V), top = room(V), L = at.length;
  for (let i = 0; i < V; i++) {
    let h = 7; for (let q = 0; q < L; q++) { const [l, n] = at[q]; for (let k = i * n, e = k + n; k < e; k++) h = MIX(h, l[k]); } h &= top;
    for (; ; h = h + 1 & top) { const j = table[h]; if (j < 0) { table[h] = out[i] = i; break; } let eq = true; for (let q = 0; q < L && eq; q++) { const [l, n] = at[q]; for (let k = 0; k < n; k++) if (l[i * n + k] !== l[j * n + k]) { eq = false; break; } } if (eq) { out[i] = j; break; } }
  } return out;
}
// The triangles that are left when all corners of one little cube, which face the same way and look the same, are taken as one.
function coarse(A, I, from, to, cell) {
  const P = A.position.array, N = A.normal.array, ns = A.normal.itemSize, C = A.color?.array, cs = A.color?.itemSize, K = A.m?.array, S = A.skinIndex?.array, part = C instanceof Uint16Array ? 1 / 8192 : C instanceof Uint8Array ? 1 / 32 : 7.99, tint = i => C ? C[i * cs] * part | (C[i * cs + 1] * part | 0) << 4 | (C[i * cs + 2] * part | 0) << 8 : 0, top = room(to - from), out = [], k = 1 / cell, rep = i => {
    const x = Math.floor(P[i * 3] * k), y = Math.floor(P[i * 3 + 1] * k), z = Math.floor(P[i * 3 + 2] * k), a = axis(N[i * ns], N[i * ns + 1], N[i * ns + 2]), m = K ? K[i] : 0, c = tint(i), s = S ? S[i * 4] : 0;
    let h = MIX(MIX(MIX(MIX(MIX(x, y), z), a * 256 + m), c), s) & top;
    for (; ; h = h + 1 & top) { const j = table[h]; if (j < 0) { table[h] = i; return i; } if (j === i || Math.floor(P[j * 3] * k) === x && Math.floor(P[j * 3 + 1] * k) === y && Math.floor(P[j * 3 + 2] * k) === z && axis(N[j * ns], N[j * ns + 1], N[j * ns + 2]) === a && (K ? K[j] : 0) === m && tint(j) === c && (S ? S[j * 4] : 0) === s) return j; }
  };
  for (let t = from; t < to; t += 3) { const a = rep(I[t]), b = rep(I[t + 1]), c = rep(I[t + 2]); if (a !== b && b !== c && c !== a) out.push(a, b, c); } return out;
}
// The same shape for good with fewer triangles, one corner after the other: for phones, where the finest form would never be seen and only fills the memory.
// cuts: places where one part ends and the next begins. Gives the new lists and the new places.
export function thin(A, cell, cuts = []) {
  const V = A.position.array.length / A.position.itemSize, first = same(A, V), ends = [0, ...cuts, V], all = [], at = []; for (let i = 1; i < ends.length; i++) { const l = coarse(A, first, ends[i - 1], ends[i], cell); all.push(l); at.push(at.length ? at.at(-1) + l.length : l.length); }
  const n = at.at(-1), B = {}; for (const k in A) { const { array, itemSize: s } = A[k], to = new array.constructor(n * s); let o = 0; for (const l of all) for (let i = 0; i < l.length; i++) for (let q = 0, f = l[i] * s; q < s; q++) to[o++] = array[f + q]; B[k] = to; } return { attributes: B, cuts: at.slice(0, -1) };
}
// A: { position: { array, itemSize }, ... }. parts: places in the list of corners where one part ends and the next begins, kept apart in every level.
// press: leave out the points nobody uses any more, only for scenery that nothing else reads.
// Gives index, the lists [start, count] of each part for each level, and with press the new attributes.
// rough: the finest list is left out for good.
export function work({ A, parts, press, rough = 0 }) {
  if (rough) A = { ...A }, Object.entries(thin(A, rough).attributes).forEach(([k, array]) => { A[k] = { array, itemSize: A[k].itemSize }; });
  return lists_({ A, parts, press });
}
function lists_({ A, parts, press }) {
  const V = A.position.array.length / A.position.itemSize, first = same(A, V), cut = [0, ...(parts ?? []), V], lists = [first], levels = [cut.slice(1).map((e, i) => [cut[i], e - cut[i]])]; let at = V, last = first, had = V;
  for (const cell of CELLS) { const row = []; let next = [], n = 0; for (const [s, c] of levels.at(-1)) { const o = at - last.length, l = coarse(A, last, s - o, s - o + c, cell); row.push([at + n, l.length]); n += l.length; for (let i = 0; i < l.length; i++) next.push(l[i]); } if (n > had * .8) { levels.push(levels.at(-1)); continue; } next = Uint32Array.from(next); lists.push(next); levels.push(row); at += n; last = next; had = n; }
  let index = new (V > 65535 ? Uint32Array : Uint16Array)(at), o = 0; for (const l of lists) { index.set(l, o); o += l.length; } if (!press) return { index, levels };
  const to = new Int32Array(V).fill(-1); let n = 0; for (let i = 0; i < V; i++) if (to[index[i]] < 0) to[index[i]] = n++; const from = new Uint32Array(n); for (let i = 0; i < V; i++) if (to[i] >= 0) from[to[i]] = i;
  const B = {}; for (const k in A) { const { array, itemSize: s } = A[k], l = new array.constructor(n * s); for (let i = 0; i < n; i++) for (let q = 0; q < s; q++) l[i * s + q] = array[from[i] * s + q]; B[k] = l; }
  const J = n > 65535 ? new Uint32Array(index.length) : new Uint16Array(index.length); for (let i = 0; i < index.length; i++) J[i] = to[index[i]]; return { index: J, levels, attributes: B };
}
