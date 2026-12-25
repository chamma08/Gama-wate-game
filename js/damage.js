// Dents, smoke and engines that give up. Every vehicle keeps its own marks until it is repaired.
import * as THREE from 'three';
import { fitDoors } from './doors.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), p = new THREE.Vector3(), at = new THREE.Vector3(), way = new THREE.Vector3(), m = new THREE.Matrix4(), inv = new THREE.Matrix4();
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
    if (v.kind === 'cycle' || v.kind === 'tractor') return; const root = v.group ?? v.body, h = v.h; let M = this.marks.get(v); if (!M) { if (v.lean && v.driver) fitDoors(v); this.marks.set(v, M = { harm: 0, list: [], n: 0, puff: 0 }); } M.harm = clamp(M.harm + Math.max(0, power - 3) * (v.kind === 'bus' || v.kind === 'lorry' ? 1.3 : 2.6), 0, 100); if (power < 4.2 || M.n > 9) return M; M.n++;
    // Where on the body: out from the middle against the push, as far as the sides reach.
    const s = Math.sin(h), c = Math.cos(h), lx = -(nx * c - nz * s), lz = -(nx * s + nz * c), front = Math.max(...v.circles) + v.r, side = v.r, k = Math.min(front / Math.max(.05, Math.abs(lz)), side / Math.max(.05, Math.abs(lx))), size = clamp(.45 + power * .055, .5, 1.15), deep = clamp(power * .02, .06, .3); at.set(lx * k, .75, lz * k); way.set(-lx, 0, -lz).normalize();
    root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert();
    for (const o of this.parts(v, root)) {
      m.multiplyMatrices(inv, o.matrixWorld); const g0 = o.geometry; g0.boundingSphere ?? g0.computeBoundingSphere(); if (p.copy(g0.boundingSphere.center).applyMatrix4(m).distanceTo(at) > g0.boundingSphere.radius + size) continue;
      if (!M.list.some(e => e[0] === o)) { M.list.push([o, g0]); o.geometry = g0.clone(); } const P = o.geometry.attributes.position, C = o.geometry.attributes.color, back = m.clone().invert(); let any = false;
      for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i).applyMatrix4(m); if (p.y < .2) continue; const d = Math.hypot(p.x - at.x, (p.y - at.y) * .8, p.z - at.z); if (d > size) continue; const q = (1 - d / size) ** 1.5, rough = Math.sin(p.x * 23 + p.y * 17) * Math.sin(p.z * 19 + p.y * 11); p.addScaledVector(way, q * deep * (1 + rough * .55)); p.y -= q * deep * .16 * (1 + rough); p.applyMatrix4(back); P.setXYZ(i, p.x, p.y, p.z); if (C && q > .18 && rough > -.1) { const f = 1 - .5 * q; C.setXYZ(i, C.getX(i) * f + .05 * q, C.getY(i) * f + .05 * q, C.getZ(i) * f + .05 * q); } any = true; }
      if (any) { P.needsUpdate = true; if (C) C.needsUpdate = true; }
    }
    return M;
  }
  // As good as new.
  mend(v) { const M = this.marks.get(v); if (!M) return; for (const [o, g] of M.list) { if (o.geometry !== g) o.geometry.dispose(); o.geometry = g; } this.marks.delete(v); }
  mendAll() { for (const v of [...this.marks.keys()]) this.mend(v); }
  // Steam first, then black smoke.
  tick(dt, b) {
    this.t += dt; for (const [v, M] of this.marks) { if (M.harm < 52 || Math.hypot(v.x - b.x, v.z - b.z) > 60 || this.t < M.puff) continue; const bad = M.harm > 78; M.puff = this.t + (bad ? .13 : .3); const f = Math.max(...v.circles) * .85; this.puffs.burst(v.x + Math.sin(v.h) * f, 1.0, v.z + Math.cos(v.h) * f, 1, bad ? '#3a3836' : '#d9dad8', bad ? 1.0 : .7, bad ? 1.7 : 1.2); }
  }
}
