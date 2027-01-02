// Dents, smoke and engines that give up. Every vehicle keeps its own marks until it is repaired.
import * as THREE from 'three';
import { fitDoors } from './doors.js';
import { loose } from './lod.js';
import { tinted } from './machines.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), p = new THREE.Vector3(), at = new THREE.Vector3(), way = new THREE.Vector3(), m = new THREE.Matrix4(), inv = new THREE.Matrix4(), was = new THREE.Vector3(), DEEP = .17, e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), d0 = new THREE.Vector3(), d1 = new THREE.Vector3(), n0 = new THREE.Vector3(), ray = new THREE.Raycaster(), shards = new THREE.MeshStandardMaterial({ color: '#eef4f4', roughness: .5, transparent: true, opacity: .62, side: THREE.DoubleSide, depthWrite: false });
// Uneven, without any pattern: -1 to 1.
const rnd3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) & 1023) / 511.5 - 1; };
const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; x *= x * (3 - 2 * x); y *= y * (3 - 2 * y); z *= z * (3 - 2 * z); const l = (a, b, t) => a + (b - a) * t, e = (j, k) => l(rnd3(X, Y + j, Z + k), rnd3(X + 1, Y + j, Z + k), x); return l(l(e(0, 0), e(1, 0), y), l(e(0, 1), e(1, 1), y), z); };
// Big flat panels get more points where they are hit, so that they can crumple. Long edges are halved, on both sides alike.
function refine(g, m, at, size, most, fine) {
  const names = Object.keys(g.attributes), A = names.map(n => g.attributes[n]), S = A.map(a => a.itemSize), out = A.map(() => []), P = names.indexOf('position'), pos = new THREE.Vector3(); if (g.index) return; let left = most;
  const vertex = i => { const v = A.map((a, k) => { const l = []; for (let q = 0; q < S[k]; q++) l.push(a.getComponent(i, q)); return l; }); v.at = pos.fromArray(v[P]).applyMatrix4(m).toArray(); return v; }, mid = (a, b) => { const v = a.map((l, k) => names[k] === 'm' ? l : l.map((x, q) => (x + b[k][q]) / 2)); v.at = a.at.map((x, q) => (x + b.at[q]) / 2); return v; };
  const long = (a, b) => { const l = Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2]); return l > fine && Math.hypot((a.at[0] + b.at[0]) / 2 - at.x, (a.at[1] + b.at[1]) / 2 - at.y, (a.at[2] + b.at[2]) / 2 - at.z) < size + l / 2 ? l : 0; };
  const put = (a, b, c, n) => { const x = long(a, b), y = long(b, c), z = long(c, a), top = Math.max(x, y, z); if (!top || n > 9 || left < 0) { for (const v of [a, b, c]) v.forEach((l, k) => out[k].push(...l)); return; } left--; if (top === x) { const q = mid(a, b); put(a, q, c, n + 1); put(q, b, c, n + 1); } else if (top === y) { const q = mid(b, c); put(a, b, q, n + 1); put(a, q, c, n + 1); } else { const q = mid(c, a); put(a, b, q, n + 1); put(q, b, c, n + 1); } };
  // Only triangles near the blow are taken apart; the rest is copied as it is.
  const L = A[P].array, E = m.elements, near = [], N = A[P].count; for (let i = 0; i < N; i += 3) { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let j = i * 3; j < i * 3 + 9; j += 3) { const a = L[j], b = L[j + 1], c = L[j + 2], x = E[0] * a + E[4] * b + E[8] * c + E[12], y = E[1] * a + E[5] * b + E[9] * c + E[13], z = E[2] * a + E[6] * b + E[10] * c + E[14]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const dx = Math.max(x0 - at.x, at.x - x1, 0), dy = Math.max(y0 - at.y, at.y - y1, 0), dz = Math.max(z0 - at.z, at.z - z1, 0), l = Math.max(x1 - x0, y1 - y0, z1 - z0); if (l > fine * .57 && dx * dx + dy * dy + dz * dz < size * size) near.push(i); }
  if (!near.length) return; for (const i of near) put(vertex(i), vertex(i + 1), vertex(i + 2), 0);
  names.forEach((n, k) => { const a = A[k], w = S[k], kept = (N - near.length * 3) * w, l = new a.array.constructor(kept + out[k].length), b = new THREE.BufferAttribute(l, w, a.normalized); let to = 0, from = 0; for (const i of near) { l.set(a.array.subarray(from, i * w), to); to += i * w - from; from = (i + 3) * w; } l.set(a.array.subarray(from), to); const first = kept / w; for (let i = 0; i < out[k].length / w; i++) for (let q = 0; q < w; q++) b.setComponent(first + i, q, out[k][i * w + q]); if (a.gpuType) b.gpuType = a.gpuType; g.setAttribute(n, b); });
}
export class Damage {
  // o: puffs, popup-free: only looks and numbers. Which parts of a model may bend is worked out once.
  constructor(o) { Object.assign(this, o); this.marks = new Map(); this.t = 0; this.bits = null; }
  of(v) { return this.marks.get(v)?.harm ?? 0; }
  dead(v) { return this.of(v) >= 100; }
  parts(v, root) {
    const list = [], skip = new Set([v.driver, v.seat, v.man, v.crowd, v.mate, ...(v.rolling ?? []).map(w => w.k)].filter(Boolean)); const walk = o => { if (skip.has(o)) return; if (o.isMesh && !o.isInstancedMesh && o.geometry?.attributes.position?.count > 300) list.push(o); for (const c of o.children) walk(c); }; walk(root); return list;
  }
  // power: speed of the blow. nx, nz: the way the blow pushed the vehicle, so the mark is on the other side.
  hit(v, power, nx, nz) {
    if (!Number.isFinite(power + nx + nz)) return this.marks.get(v); // two that stood on the very same spot: no side to dent
    if (v.kind === 'cycle' || v.kind === 'tractor') return; const root = v.group ?? v.body, h = v.h; let M = this.marks.get(v); if (!M) { if (v.lean && v.driver) fitDoors(v); this.marks.set(v, M = { harm: 0, list: [], n: 0, puff: 0 }); } M.harm = clamp(M.harm + Math.max(0, power - 3) * (v.kind === 'bus' || v.kind === 'lorry' ? 1.3 : 2.6), 0, 100); v.harm = M.harm; if (power < (this.small ? 6 : 4.2) || M.n > (this.small ? 4 : 9)) return M; M.n++; // a phone stands still for a moment while metal bends
    // Where on the body: out from the middle against the push, as far as the sides reach.
    const s = Math.sin(h), c = Math.cos(h), lx = -(nx * c - nz * s), lz = -(nx * s + nz * c), front = Math.max(...v.circles) + v.r, side = v.r, k = Math.min(front / Math.max(.05, Math.abs(lz)), side / Math.max(.05, Math.abs(lx))), size = clamp(.45 + power * .055, .5, 1.15), deep = clamp(power * (Math.abs(lz) > .6 ? .026 : .02), .07, .38), seed = M.n * 2.3; at.set(lx * k, .75, lz * k); way.set(-lx, 0, -lz).normalize();
    // How far a point gives way: most in the middle, in folds.
    const give = (q, out) => { const d = Math.hypot(q.x - at.x, (q.y - at.y) * .8, q.z - at.z); if (d > size || q.y < .16) return out.set(0, 0, 0); const k = (1 - d / size) ** 1.35, rough = noise(q.x * 9 + seed, q.y * 9, q.z * 9), fold = .4 - Math.abs(noise(q.x * 3.6, q.y * 4.4 + seed, q.z * 3.6)) * 1.5, f = k * deep * (1 + rough * .28 + fold * .75); return out.copy(way).multiplyScalar(f).setY(-f * .16); };
    // A lamp that is crushed goes out.
    for (const [i, l] of (v.lamps ?? []).entries()) for (const q of [-1, 1]) if (give(p.set(l[0] * q, l[1], l[2]), d0).length() > .02) (v.dark ??= new Set()).add(i * 10 + q);
    root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert(); const E = .025;
    for (const o of this.parts(v, root)) {
      m.multiplyMatrices(inv, o.matrixWorld); const g0 = o.geometry; g0.boundingSphere ?? g0.computeBoundingSphere(); if (p.copy(g0.boundingSphere.center).applyMatrix4(m).distanceTo(at) > g0.boundingSphere.radius + size) continue;
      if (!M.list.some(e => e[0] === o)) { M.list.push([o, g0]); o.geometry = g0.userData.levels ? loose(g0) : g0.clone(); o.geometry.setAttribute('was', new THREE.Float32BufferAttribute(Float32Array.from({ length: g0.attributes.position.count * 3 }, (_, i) => g0.attributes.position.getComponent(i / 3 | 0, i % 3)), 3)); } else { const g = o.geometry; o.geometry = g.clone(); g.dispose(); } refine(o.geometry, m, at, size, this.small ? 1200 : 5000, this.small ? .17 : .1); const { position: P, color: C, normal: N, was: G } = o.geometry.attributes, back = m.clone().invert();
      for (let i = 0; i < P.count; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(m); give(p, d0); const f = d0.length(); if (f < .001) continue; const q = f / deep;
        // The light must see the folds as well: the surface is turned the way its points moved.
        n0.fromBufferAttribute(N, i).transformDirection(m); e1.set(Math.abs(n0.y) < .9 ? 0 : 1, Math.abs(n0.y) < .9 ? 1 : 0, 0).cross(n0).normalize(); e2.crossVectors(n0, e1); for (const t of [e1, e2]) { give(was.copy(p).addScaledVector(t, E), d1); t.addScaledVector(d1.sub(d0), 1 / E); } n0.crossVectors(e1, e2).normalize().transformDirection(back); N.setXYZ(i, n0.x, n0.y, n0.z);
        const mark = noise(p.x * 7, p.y * 16 + seed, p.z * 7); p.add(d0); if (v.door || v.door2) { was.fromBufferAttribute(G, i).applyMatrix4(m); p.x = clamp(p.x, was.x - DEEP, was.x + DEEP); } p.applyMatrix4(back); P.setXYZ(i, p.x, p.y, p.z);
        if (C && o.material !== tinted && q > .16 && mark > -.15) { const f = Math.min(.72, q * (.45 + mark * .6)); C.setXYZ(i, C.getX(i) * (1 - f) + .075 * f, C.getY(i) * (1 - f) + .072 * f, C.getZ(i) * (1 - f) + .07 * f); } // scraped paint
      }
      o.geometry.computeBoundingSphere();
    }
    if (power > 6.5 && (M.cracks?.length ?? 0) < 3) this.crack(v, root, M);
    if (Math.abs(way.x) > .15) this.lining(v, true);
    return M;
  }
  // The glass nearest to the blow cracks: a star with broken rings. It is drawn on the surface of the pane itself.
  crack(v, root, M) {
    const pane = []; root.traverse(o => { if (o.isMesh && o.material === tinted) pane.push(o); }); let best = 1e9, spot = null, out = null, on = null; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    for (const o of pane) { const P = o.geometry.attributes.position; if (o.geometry.index && !o.geometry.userData.levels) continue; m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < P.count; i += 3) { a.fromBufferAttribute(P, i).applyMatrix4(m); b.fromBufferAttribute(P, i + 1).applyMatrix4(m); c.fromBufferAttribute(P, i + 2).applyMatrix4(m); n.crossVectors(b.clone().sub(a), c.clone().sub(a)); if (n.length() < .02) continue; n.normalize(); const mid = a.clone().add(b).add(c).divideScalar(3); if (n.x * mid.x + n.z * (mid.z - .1) < 0) n.negate(); if (n.dot(way) > -.3) continue; const d = mid.distanceTo(at); if (d < best) { best = d; spot = mid; out = n.clone(); on = o; } } }
    if (!spot) return; const list = [], u = new THREE.Vector3(0, 1, 0).cross(out).normalize(), w = new THREE.Vector3().crossVectors(out, u), dir = out.clone().negate().transformDirection(root.matrixWorld), touch = (r, t) => { a.copy(spot).addScaledVector(u, Math.cos(t) * r).addScaledVector(w, Math.sin(t) * r).addScaledVector(out, .3).applyMatrix4(root.matrixWorld); ray.set(a, dir); ray.far = .6; const h = ray.intersectObject(on, false)[0]; return h ? h.point.clone().applyMatrix4(inv).addScaledVector(out, .008) : null; };
    const line = (p, q, r) => { const s = q.clone().sub(p).cross(out).normalize().multiplyScalar(r); const A = p.clone().add(s), B = p.clone().sub(s), C = q.clone().add(s), D = q.clone().sub(s); for (const x of [A, B, C, C, B, D]) list.push(x.x, x.y, x.z); };
    const rays = 11, ends = []; for (let i = 0; i < rays; i++) { let t = i / rays * Math.PI * 2 + Math.random() * .4, last = touch(.012, t); const row = []; for (let r = .07, k = 0; k < 6 + Math.random() * 5; k++) { t += (Math.random() - .5) * .22; const q = touch(r, t); if (!q || !last) break; line(last, q, .0034 - k * .0002); row.push(q); last = q; r += .055 + Math.random() * .03; } ends.push(row); }
    for (let k = 0; k < 4; k++) for (let i = 0; i < rays; i++) { const p = ends[i][k], q = ends[(i + 1) % rays][k]; if (p && q && Math.random() < .75 - k * .12) line(p, q, .0026); }
    if (!list.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(list.map((_, i) => out.getComponent(i % 3)), 3)); const star = new THREE.Mesh(g, shards); star.renderOrder = 4; root.add(star); (M.cracks ??= []).push(star);
  }
  // What is behind the skin of the doors gives way too, or it would show through the dent.
  lining(v, bent) { v.lean?.traverse(o => { const k = o.userData.within; if (k === undefined) return; if (k) o.position.x = bent ? -k * DEEP : 0; else o.scale.x = bent ? (o.userData.wide[1] - DEEP - .11) / o.userData.wide[0] : 1; }); }
  // As good as new.
  mend(v) { const M = this.marks.get(v); if (!M) return; for (const [o, g] of M.list) { if (o.geometry !== g) o.geometry.dispose(); o.geometry = g; } for (const s of M.cracks ?? []) { s.removeFromParent(); s.geometry.dispose(); } this.marks.delete(v); v.harm = 0; v.dark = null; this.lining(v, false); }
  mendAll() { for (const v of [...this.marks.keys()]) this.mend(v); }
  // Steam first, then black smoke.
  tick(dt, b) {
    this.t += dt; for (const [v, M] of this.marks) { if (M.harm < 52 || Math.hypot(v.x - b.x, v.z - b.z) > 60 || this.t < M.puff) continue; const bad = M.harm > 78; if (M.harm >= 100 && (M.fire ??= this.t + 15) > this.t) { const e = Math.max(...v.circles) * .8; this.puffs.burst(v.x + Math.sin(v.h) * e, .95, v.z + Math.cos(v.h) * e, 2, Math.random() < .5 ? '#ff7a1c' : '#ffc23a', .42, .38); }/* the engine burns for a while */ M.puff = this.t + (bad ? .13 : .3); const f = Math.max(...v.circles) * .85; this.puffs.burst(v.x + Math.sin(v.h) * f, 1.0, v.z + Math.cos(v.h) * f, 1, bad ? '#3a3836' : '#d9dad8', bad ? 1.0 : .7, bad ? 1.7 : 1.2); }
  }
}
