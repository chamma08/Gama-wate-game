// Fewer triangles for the same picture. Points that are alike are shared, wide scenery is cut into tiles that can be left out when they are out of
// sight, and every shape gets coarser lists of triangles for the distance and for shadows. The points themselves keep their places and their order.
import * as THREE from 'three';
import { CELLS, thin, work } from './weave.js';
import { lean } from './lean.js';

// Phones close a page that takes too much room (Safari on an iPhone above all), so there everything drawn by the code is kept in a lighter form.
export const PHONE = matchMedia('(pointer: coarse)').matches;
export function lighter(g, cell) {
  if (!PHONE || g.index || !g.attributes.m || g.attributes.position.count < 600 || Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute)) return g; const t = thin(g.attributes, lean ? cell * 1.8 : cell).attributes;
  for (const k in t) { const a = g.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(t[k], a.itemSize, a.normalized)); } return g;
}

const TILE = 48, WIDE = 30, FEW = 700;
// The lists are worked out beside the game. Until they are there everything is drawn whole, and if they never come it stays so.
const queue = []; let hands, busy = 0;
const spare = () => { try { return Array.from({ length: PHONE ? 1 : 2 }, () => { const w = new Worker(new URL('./weave.worker.js', import.meta.url), { type: 'module' }); w.free = true; w.onerror = () => { const j = w.job; hands = []; if (j) { w.job = null; busy--; queue.unshift(j); } next(); }; return w; }); } catch { return []; } };
const fits = j => { const { g, p, v } = j; return !g.index && g.attributes.position === p && p.version === v && p.array; };
function land(j, r) {
  const { g } = j; g.userData.waits = false; if (!r || r.error || !fits(j)) return;
  if (r.attributes) { g.dispose(); for (const k in r.attributes) { const a = g.attributes[k], n = new THREE.BufferAttribute(r.attributes[k], a.itemSize, a.normalized); if (g.userData.shed) n.onUpload(gone); g.setAttribute(k, n); } }
  g.setIndex(new THREE.BufferAttribute(r.index, 1)); if (PHONE && g.userData.shed) g.index.onUpload(gone); for (const c of g.userData.copies ?? []) { if (r.attributes) { c.dispose(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); } c.setIndex(g.index); c.setDrawRange(0, Infinity); } g.userData.levels = r.levels.map(l => { const s = l[0][0], e = l.at(-1); return [s, e[0] + e[1] - s]; }); show(g, 0); j.done?.(r.levels);
}
function next() {
  hands ??= spare(); while (queue.length) {
    const w = hands.find(w => w.free); if (hands.length && !w) return; const j = queue[0]; if (!w && busy) return; queue.shift(); if (!fits(j)) { j.g.userData.waits = false; continue; }
    const A = {}; for (const k in j.g.attributes) { const a = j.g.attributes[k]; A[k] = { array: w ? a.array.slice() : a.array, itemSize: a.itemSize }; } const data = { A, parts: j.parts, press: j.press, rough: PHONE && j.press ? lean ? .022 : .01 : 0 }; busy++;
    if (w) { w.free = false; w.job = j; w.onmessage = ({ data: r }) => { if (!w.job) return; w.job = null; w.free = true; busy--; try { land(j, r); } finally { next(); } }; w.postMessage(data, Object.values(A).map(a => a.array.buffer)); }
    else { setTimeout(() => { busy--; let r; try { r = work(data); } catch { /* it stays whole */ } land(j, r); next(); }, 60); return; }
  }
}
// parts, press: see work() in weave.js. done(levels) is called when the lists are there. False if the shape is too small to be worth it.
export function weave(g, { parts = null, press = false, done } = {}) {
  const p = g.attributes.position, V = p?.count ?? 0; if (g.index || g.userData.waits || V < 600 || !g.attributes.normal || !g.attributes.m || Object.values(g.attributes).some(a => a.isInterleavedBufferAttribute)) return false;
  g.userData.waits = true; queue.push({ g, p, v: p.version, parts, press, done }); if (queue.length === 1) queueMicrotask(next); return true;
}
// How many shapes still wait for their lists.
export const waiting = () => queue.length + busy;
// The fixed scenery is read once, by the graphics card. After that the computer's own copy can go; a shape that still waits keeps it until then.
const gone = function () { this.array = null; };
export const forget = g => { if (g.userData.waits) g.userData.shed = true; else for (const k in g.attributes) g.attributes[k].onUpload(gone); if (PHONE && g.index) g.index.onUpload(gone); };
// A painted picture that never changes: once the graphics card has it, a phone lets go of the canvas.
export function painted(t) { if (PHONE) t.onUpdate = () => { t.onUpdate = null; const c = t.image; if (c?.getContext) c.width = c.height = 1; }; return t; }
// Without any lists again, one corner after the other: for whoever bends the metal.
export function loose(g) { if (!g.userData.levels) return g; const c = g.clone(); c.setIndex(null); c.setDrawRange(0, Infinity); c.userData = {}; return c; }

const E = new THREE.Vector3(), S = new THREE.Sphere();
export const eye = { fine: .8, shadow: 1, at: E, far: 210 }; // how many points of the picture one little cube may cover, and the level used for shadows
const level = (d, camera, renderer) => { renderer.getCurrentViewport(V4); const px = V4.w / (2 * Math.tan((camera.fov ?? 50) * Math.PI / 360)); let l = 0; while (l < CELLS.length && CELLS[l] * px < d * eye.fine) l++; return l; }, V4 = new THREE.Vector4();
export const show = (g, l) => { const L = g.userData.levels; if (L) g.setDrawRange(...L[Math.min(l, L.length - 1)]); };
// A group of things that stand here and there is as far away as the nearest of them, not as the middle of the whole group.
const near = (o, g) => {
  const a = o.instanceMatrix.array ?? o.userData.spots, n = o.count; if (!a || n > 240) return null; const m = o.matrixWorld.elements, s = g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere), c = s.center; let best = 1e9;
  for (let i = 0, k = 0; i < n; i++, k += 16) { const x = a[k] * c.x + a[k + 4] * c.y + a[k + 8] * c.z + a[k + 12], y = a[k + 1] * c.x + a[k + 5] * c.y + a[k + 9] * c.z + a[k + 13], z = a[k + 2] * c.x + a[k + 6] * c.y + a[k + 10] * c.z + a[k + 14], big = Math.sqrt(a[k] * a[k] + a[k + 1] * a[k + 1] + a[k + 2] * a[k + 2]); if (!big) continue;
    const X = m[0] * x + m[4] * y + m[8] * z + m[12] - E.x, Y = m[1] * x + m[5] * y + m[9] * z + m[13] - E.y, Z = m[2] * x + m[6] * y + m[10] * z + m[14] - E.z, d = (Math.sqrt(X * X + Y * Y + Z * Z) - s.radius * big) / big; if (d < best) best = d; }
  return best;
};
// E is where the eye was when the last thing was drawn.
export function thrift(o) {
  if (PHONE && o.isInstancedMesh && o.count <= 240 && o.instanceMatrix.array) o.userData.spots = o.instanceMatrix.array;
  o.onBeforeRender = (r, s, camera, g) => { if (!g.userData.levels) return; if (o.isInstancedMesh) { E.setFromMatrixPosition(camera.matrixWorld); const d = near(o, g); if (d !== null) { show(g, level(Math.max(.01, d), camera, r)); return; } } const b = o.isInstancedMesh ? (o.boundingSphere ?? (o.computeBoundingSphere(), o.boundingSphere)) : g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere); S.copy(b).applyMatrix4(o.matrixWorld); show(g, level(Math.max(.01, E.setFromMatrixPosition(camera.matrixWorld).distanceTo(S.center) - S.radius) / (o.isInstancedMesh ? 1 : o.matrixWorld.getMaxScaleOnAxis()), camera, r)); };
  o.onBeforeShadow = (r, x, c, sc, g) => { let l = eye.shadow + 1; if (o.isInstancedMesh) l++; else if (g.boundingSphere) { S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); const d = E.distanceTo(S.center) - S.radius; l += d > 34 ? 2 : d > 12 ? 1 : 0; } show(g, l); }; o.onAfterRender = o.onAfterShadow = (r, s, c, g) => show(g?.isBufferGeometry ? g : o.geometry, 0); return o;
}
// Everything that is there when the game has loaded: vehicles, statues, things that stand many times.
// swap: materials for what stands many times or has bones, so that the renderer need not look for its program again at every change.
const depth = () => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
export const deep = { skin: depth(), many: depth(), tinted: depth() };
export function attend(root, swap) {
  root.traverse(o => { if (!o.isMesh || Array.isArray(o.material)) return; const how = o.isSkinnedMesh ? 'skin' : o.isInstancedMesh ? o.instanceColor ? 'tinted' : 'many' : null; if (!how) return; o.material = swap(o.material, how); if (o.castShadow && !o.material.alphaTest && !o.morphTargetInfluences) o.customDepthMaterial ??= deep[how]; });

  const plain = THREE.Object3D.prototype.onBeforeRender, done = new Set(); root.traverse(o => { const g = o.geometry; if (!o.isMesh || o.isSkinnedMesh || o.userData.tile || !g?.attributes.m || g.attributes.position.count < 600 || o.onBeforeRender !== plain) return; if (!done.has(g)) { done.add(g); weave(g); } if (g.userData.levels || g.userData.waits) thrift(o); });
}
// Things that stand many times are kept in groups, and the groups share one shape. The graphics card then has to be told anew where everything is at every change
// from one group to the next, hundreds of times for each picture. With a shape of its own for each group, made of the same points, it remembers.
export function apart(root, only = null) {
  const seen = new Set(); root.traverse(o => { if (!o.isInstancedMesh) return; const g = o.geometry; if (only && g !== only) return; if (!seen.has(g)) { seen.add(g); return; }
    const c = new THREE.BufferGeometry(); for (const k in g.attributes) c.setAttribute(k, g.attributes[k]); c.setIndex(g.index); for (const p of g.groups) c.addGroup(p.start, p.count, p.materialIndex); c.setDrawRange(g.drawRange.start, g.drawRange.count); c.boundingSphere = g.boundingSphere; c.boundingBox = g.boundingBox; c.userData = g.userData; (g.userData.copies ??= []).push(c); o.geometry = c; });
}
// Whoever is hidden need not be placed in the world. three.js does it all the same, for every bone; most people of the village are out of sight.
// Nor whoever is behind the eye, or well out to the side: an animal or somebody on a chair has some thirty joints. Far away every fourth picture will do. eye.all: everything, for scenes with an eye of their own.
export function resting(scene, camera) { let turn = 0; const A = new THREE.Vector3(); scene.updateMatrix(); scene.updateMatrixWorld(true); scene.matrixAutoUpdate = scene.matrixWorldNeedsUpdate = false; // it never moves; if it says so, everything in it is placed again
  scene.updateMatrixWorld = function (force) { if (this.matrixAutoUpdate) this.updateMatrix(); if (this.matrixWorldNeedsUpdate || force) { this.matrixWorld.copy(this.matrix); this.matrixWorldNeedsUpdate = false; force = true; } const e = camera.position; camera.getWorldDirection(A); const l = Math.hypot(A.x, A.z) || 1, ax = A.x / l, az = A.z / l, wide = .25 + Math.tan(camera.fov * Math.PI / 360) * Math.max(1, camera.aspect) * 1.25, all = eye.all || l < .5; turn++; let n = 0; for (const c of this.children) if (c.visible || force) {
    if (!force && !all && c.isGroup && (c.position.x || c.position.z) && (c.userData.seen_ = (c.userData.seen_ ?? 0) + 1) > 3) { const x = c.position.x - e.x, z = c.position.z - e.z, f = x * ax + z * az, s = Math.abs(x * az - z * ax), room = c.userData.room ?? 16; if (f < -room || s > Math.max(0, f) * wide + room || f > 100 && (turn + n++) % 4) continue; }
    // A vehicle that stands some way off has not moved since the last picture, and nothing in it has.
    if (!force && c.userData.parks) { const u = c.userData, p = c.position, h = c.rotation.y; if (u.px === p.x && u.pz === p.z && u.ph === h && Math.hypot(p.x - e.x, p.z - e.z) > 26) { if (u.still > 20) continue; u.still++; } else { u.still = 0; u.px = p.x; u.pz = p.z; u.ph = h; } }
    c.updateMatrixWorld(force); } };
}
// Scenery that never moves: cut into tiles, each with its own lists. The first mesh stays what others know, and holds the rest.
export function tiled(o) {
  const g = o.geometry, V = g.attributes.position.count; if (V < 600) return o; g.computeBoundingSphere(); const P = g.attributes.position.array, bins = new Map(), put = (k, t) => (bins.get(k) ?? bins.set(k, []).get(k)).push(t);
  if (g.boundingSphere.radius < TILE * .8) put(0, null); else for (let t = 0; t < V; t += 3) { const a = t * 3, x0 = Math.min(P[a], P[a + 3], P[a + 6]), x1 = Math.max(P[a], P[a + 3], P[a + 6]), z0 = Math.min(P[a + 2], P[a + 5], P[a + 8]), z1 = Math.max(P[a + 2], P[a + 5], P[a + 8]); put(x1 - x0 > WIDE || z1 - z0 > WIDE ? 'wide' : `${Math.floor((x0 + x1) / 2 / TILE)},${Math.floor((z0 + z1) / 2 / TILE)}`, t); }
  const make = l => { const c = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize * 3, to = new a.array.constructor(l.length * s); l.forEach((t, i) => { const f = t * a.itemSize; for (let q = 0; q < s; q++) to[i * s + q] = a.array[f + q]; }); c.setAttribute(k, new THREE.BufferAttribute(to, a.itemSize, a.normalized)); } return c; };
  // A tile with next to nothing in it is not worth a call of its own.
  { const rest = []; for (const [k, l] of bins) if (k !== 0 && l.length < FEW) { rest.push(...l); bins.delete(k); } if (rest.length || !bins.size) bins.set('wide', rest); if (bins.size === 1 && !bins.has(0)) { bins.clear(); bins.set(0, [null]); } }
  if (bins.size === 1) { if (weave(g, { press: true })) thrift(o); return o; }
  const whole = g.boundingSphere, none = new THREE.BufferGeometry(); for (const k in g.attributes) none.setAttribute(k, new THREE.BufferAttribute(g.attributes[k].array.slice(0, g.attributes[k].itemSize * 3), g.attributes[k].itemSize, g.attributes[k].normalized)); none.setDrawRange(0, 0); none.boundingSphere = whole; o.geometry = none;
  for (const l of bins.values()) { const c = make(l), m = new THREE.Mesh(c, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.matrixAutoUpdate = false; m.userData.tile = true; c.computeBoundingSphere(); if (weave(c, { press: true })) thrift(m); o.add(m); } return o;
}
