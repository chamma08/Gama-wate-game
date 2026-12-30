// The modelled vehicles and things: GLB files made in Blender (tools/models), which take the place of the shapes drawn in code.
// If a file does not come, or not in time, whoever asks gets null and draws the old shape.
// In a file every material is called "role|kind": the role is a colour chosen here (paint, trim, hood...) or a fixed #colour, the kind is a surface of builder.js. The colours of the points hold the shade in the corners.
import * as THREE from 'three';
import { M } from './builder.js';

const got = new Map(), LATE = 9000;
// Reads one file: { name of the shape: [{ role, kind, p, n, shade }] }, three corners to a triangle, in the axes of the game.
async function read(name, small) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]);
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(new URL(`../art/models/${name}.glb`, import.meta.url).href), all = {}, named = new Set(scene.children.map(o => o.name)), v = new THREE.Vector3(), nm = new THREE.Matrix3(); scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh) return; let q = o; while (q.parent && q.parent !== scene) q = q.parent; const g = o.geometry; if (small ? named.has(q.name + '_1') : q.name.endsWith('_1')) { g.dispose(); return; } // only the form that is drawn is unpacked
    const ix = g.index, N = ix ? ix.count : g.attributes.position.count, P = g.attributes.position, Q = g.attributes.normal, C = g.attributes.color, p = new Float32Array(N * 3), n = new Float32Array(N * 3), shade = new Float32Array(N), [role, kind] = o.material.name.split('|'); nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < N; i++) { const k = ix ? ix.getX(i) : i; v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld).toArray(p, i * 3); v.fromBufferAttribute(Q, k).applyNormalMatrix(nm).toArray(n, i * 3); shade[i] = C ? C.getX(k) : 1; }
    (all[q.name.replace(/_1$/, '')] ??= []).push({ role, kind, p, n, shade }); g.dispose();
  });
  // Each shape is there twice: whole, and with fewer triangles for phones ("_1").
  if (!Object.keys(all).length) throw new Error('empty'); return all;
}
export function heroes(names, small) {
  return Promise.race([Promise.all(names.map(async n => { try { got.set(n, await read(n, small)); } catch (e) { console.info(`The model ${n} did not come; its older shape is drawn.`, e?.message ?? ''); } })), new Promise(r => setTimeout(r, LATE))]).then(() => { shut = true; });
}
// A file that comes too late is left out: what stands in the village must stay the same shape, for new paint and for dents.
let shut = false; const kept = new Map();
export function hero(name, shape = name) { if (!kept.has(name)) { if (!shut) return null; kept.set(name, got.get(name) ?? null); } return kept.get(name)?.[shape] ?? null; }
// Puts a shape into a Builder. looks: { role: colour, or [colour, kind] }. move: [x, y, z], size: [x, y, z]
export function pour(b, parts, looks, size = null) {
  const c = new THREE.Color(); for (const { role, kind, p, n, shade } of parts) {
    const l = looks[role] ?? role, [color, own] = Array.isArray(l) ? l : [l]; if (!color) continue; c.set(color); const m = own ?? M[kind] ?? M.matte, [X, Y, Z] = size ?? [1, 1, 1];
    for (let i = 0; i < shade.length; i++) { const k = i * 3, s = shade[i]; b.p.push(p[k] * X, p[k + 1] * Y, p[k + 2] * Z); b.n.push(n[k], n[k + 1], n[k + 2]); b.c.push(c.r * s, c.g * s, c.b * s); b.k.push(m); }
  } return b;
}
