// Grass of single blades round the camera: tiles of blades are chosen on the processor, everything else happens on the graphics card.
// lawn(x, z) gives the height of the ground and how tall grass grows there, as [y, size], or null. body: who treads the blades down.
import * as THREE from 'three';
import { air } from './light.js';
import { LAMPS, NOISE, random, shared } from './builder.js';

const TILE = 2, SPAN = 128, RES = 512, CELL = SPAN / RES; // the map of where grass grows: 128 m square, 25 cm a point, wrapped round as the camera moves
const TIERS = {
  high: { blades: 2200, rings: [[7, 2200, 3], [15, 900, 2], [30, 300, 1], [60, 90, 1]], wide: .0062 },
  medium: { blades: 640, rings: [[5, 640, 1], [11, 240, 1], [24, 80, 1]], wide: .012 },
  phone: { blades: 480, rings: [[5, 480, 1], [10, 180, 1], [16, 70, 1]], wide: .014 },
};
export class Grass {
  constructor(scene, lawn, { tier = 'high' } = {}) {
    const T = this.T = TIERS[tier]; this.short = { value: 1 }; this.lawn = lawn; this.eye = { value: new THREE.Vector3() }; this.foot = { value: new THREE.Vector3(1e6, 0, 0) }; this.mesh = new THREE.Group(); this.mesh.matrixAutoUpdate = false; scene.add(this.mesh);
    this.data = new Uint8Array(RES * RES * 4); const t = this.map = new THREE.DataTexture(this.data, RES, RES); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; this.at = null; this.todo = [];
    // Blades of one tile in order of rank: a farther ring draws only the first of them, so nothing jumps when a tile changes ring.
    const r = random(5), B = Array.from({ length: T.blades }, () => [r() * TILE, r() * TILE, r(), r(), r() * 6.283]), far = T.rings.at(-1)[0];
    this.rings = T.rings.map(([reach, n, seg], i) => {
      const p = [], b = [], e = [], ix = []; for (let k = 0; k < n; k++) { const q = p.length / 3, [x, z, u, v, a] = B[k]; for (let s = 0; s <= seg; s++) { const h = s / seg; for (const w of s === seg ? [0] : [-1, 1]) { p.push(w, h, a); b.push(x, z, k / T.blades, u); e.push(v); } } for (let s = 0; s < seg; s++) { const a0 = q + s * 2; if (s === seg - 1) ix.push(a0, a0 + 1, a0 + 2); else ix.push(a0, a0 + 1, a0 + 3, a0, a0 + 3, a0 + 2); } }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('b', new THREE.Float32BufferAttribute(b, 4)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1)); g.setIndex(ix);
      const max = Math.ceil(Math.PI * (reach + TILE * 1.5) ** 2 / (TILE * TILE)) + 40, tile = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); tile.setUsage(THREE.DynamicDrawUsage); g.setAttribute('tile', tile); g.instanceCount = 0; const m = new THREE.Mesh(g, this.material(far)); m.frustumCulled = false; m.receiveShadow = true; m.matrixAutoUpdate = false; this.mesh.add(m); return { reach, tile, g, m, max };
    });
    this.tiles = new Map(); this.frustum = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.ball = new THREE.Sphere(new THREE.Vector3(), TILE * .78);
  }
  material(far) {
    const T = this.T; if (this.mat) return this.mat; const m = this.mat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    // How much of the full number stands at a distance: the rings meet on this curve.
    const R = T.rings, N = T.blades, pts = [[0, 1], ...R.slice(0, -1).map(([d], i) => [d - 2.2, R[i + 1][1] / N]), [far, R.at(-1)[1] / N * .4]];
    const dens = `float dens(float d){ float k=${pts[0][1].toFixed(3)}; ${pts.slice(1).map(([d, v], i) => `k=mix(k,${v.toFixed(4)},clamp((d-${pts[i][0].toFixed(1)}*.55)/${(d - pts[i][0] * .55).toFixed(2)},0.,1.));`).join(' ')} return k; }`;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, air, { uMap: { value: this.map }, uEye: this.eye, uFoot: this.foot, uShort: this.short, uTime: shared.time, uSun: shared.sun, uSunDir: shared.sunDir, uNight: shared.night, uWet: shared.wet });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 b; attribute float e; attribute vec3 tile; uniform sampler2D uMap; uniform vec3 uEye, uFoot; uniform float uTime, uWet, uShort; varying vec3 vP, vC; varying float vH;
        ${NOISE}
        ${dens}`)
        .replace('#include <beginnormal_vertex>', `
        vec2 o=b.xy-${(TILE / 2).toFixed(1)}; o=tile.z<1.?o:tile.z<2.?vec2(-o.y,o.x):tile.z<3.?-o:vec2(o.y,-o.x); vec2 root=tile.xy+o; vec4 L=texture2D(uMap,(root+.5*vec2(${CELL.toFixed(3)}))/${SPAN.toFixed(1)});
        float D=distance(root,uEye.xz)*uShort, t=position.y, clump=vn(root*1.9), patchy=vn(root*.55+31.), tall=L.r*.6*(.55+.55*clump+.35*patchy)*(.62+.6*b.w);
        float k=dens(D), grow=smoothstep(k,k*.82,b.z)*(1.-smoothstep(${(far * .72).toFixed(1)},${far.toFixed(1)},D)); tall*=grow*step(.01,L.r); float ang=position.z+tile.z*1.571, lean=(.25+.75*e)*(.55+.5*clump);
        vec2 dir=vec2(cos(ang),sin(ang)), across=vec2(-dir.y,dir.x), toEye=normalize(uEye.xz-root+1e-4); across=normalize(across+toEye.yx*vec2(-1.,1.)*sign(dot(across,vec2(-toEye.y,toEye.x))+1e-4)*.55); // never seen edge on
        float gust=vn(root*.09-uTime*vec2(.55,.32))*1.3-.35+.35*sin(uTime*2.3+root.x*.7+b.w*6.); vec2 bend=dir*lean*.55+vec2(.8,.45)*gust*.42; vec2 f=root-uFoot.xz; float press=1.-smoothstep(.18,.62,length(f)); bend=mix(bend,normalize(f+1e-4)*1.5,press); tall*=1.-press*.45;
        float wide=${T.wide.toFixed(4)}*(.7+.6*b.w)*(1.+D*.17)*(1.-t*t*.85)*step(.004,tall); vec3 objectNormal=normalize(vec3(-bend.x*t*.7+across.x*position.x*.35,1.,-bend.y*t*.7+across.y*position.x*.35));`)
        .replace('#include <begin_vertex>', `vec3 transformed=vec3(root.x,L.g*2.-1.,root.y); transformed.y+=tall*t*(1.-.18*dot(bend,bend)*t); transformed.xz+=bend*tall*t*t+across*position.x*wide; vP=transformed; vH=t;
        // The same tones as the ground below it (kind 2 in builder.js), so a lawn and its far end are one colour.
        float n=fbm(root*.13); vec3 g=mix(vec3(.080,.135,.026),vec3(.190,.250,.062),n)*(.84+.32*vn(root*.031+9.)); float dry=step(.86,b.w)*(.4+.6*patchy); vC=mix(g*mix(vec3(.80,.98,.72),vec3(1.22,1.10,.9),e),vec3(.42,.35,.17),dry*.7)*mix(1.,.72,uWet*.5);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP, vC; varying float vH; uniform vec3 uSun, uSunDir; uniform float uNight;${LAMPS}`)
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=vC*mix(.58,1.4,smoothstep(0.,.95,vH));').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uNight>.01) totalEmissiveRadiance+=diffuseColor.rgb*lampLight(vP,vec3(0.,1.,0.))*uNight;')
        .replace('#include <opaque_fragment>', `float shade=clamp(dot(reflectedLight.directDiffuse,vec3(.4))/max(1e-3,dot(diffuseColor.rgb,vec3(.4))),0.,1.); vec3 look=normalize(vP-cameraPosition); outgoingLight+=diffuseColor.rgb*vec3(1.15,1.2,.5)*uSun*vH*(.10+.95*pow(max(dot(look,uSunDir),0.),3.))*shade*(1.-uNight*.9);\n#include <opaque_fragment>`); };
    return m;
  }
  // Fill one square of the map. The rest of the map keeps what it had.
  point(i, j) { const l = this.lawn(i * CELL, j * CELL), k = ((((j % RES) + RES) % RES) * RES + (((i % RES) + RES) % RES)) * 4; if (l) { this.data[k] = Math.min(255, l[1] / .6 * 255); this.data[k + 1] = (l[0] + 1) * 127.5; } else this.data[k] = 0; }
  survey(eye) {
    const ci = Math.round(eye.x / CELL), cj = Math.round(eye.z / CELL), H = RES / 2 - 4; let some = 0;
    if (!this.at || Math.abs(ci - this.at[0]) > H || Math.abs(cj - this.at[1]) > H) { this.at = [ci, cj]; this.todo = []; const S = 32, l = []; for (let a = -H; a < H; a += S) for (let c = -H; c < H; c += S) l.push([ci + a, cj + c, Math.hypot(a + S / 2, c + S / 2)]); l.sort((p, q) => q[2] - p[2]); this.todo = l.map(p => [p[0], p[1], Math.min(S, ci + H - p[0]), Math.min(S, cj + H - p[1])]); this.data.fill(0); this.tiles.clear(); }
    const [pi, pj] = this.at; if (ci !== pi) { const s = Math.sign(ci - pi); for (let i = pi; i !== ci; i += s) this.todo.push(s > 0 ? [i + H, pj - H, 1, H * 2] : [i - H - 1, pj - H, 1, H * 2]); }
    if (cj !== pj) { const s = Math.sign(cj - pj); for (let j = pj; j !== cj; j += s) this.todo.push(s > 0 ? [ci - H, j + H, H * 2, 1] : [ci - H, j - H - 1, H * 2, 1]); } this.at = [ci, cj];
    const end = performance.now() + (this.warm ? 1.2 : 60); while (this.todo.length && performance.now() < end) { const [i0, j0, w, h] = this.todo.pop(); for (let i = i0; i < i0 + w; i++) for (let j = j0; j < j0 + h; j++) this.point(i, j); some++; this.dirty = true; } this.warm = true; if (some) { this.map.needsUpdate = true; this.tiles.clear(); }
  }
  green(a, c) { const key = a * 4096 + c; let v = this.tiles.get(key); if (v === undefined) { v = 0; const n = TILE / CELL, i0 = a * n, j0 = c * n; for (let i = 0; i <= n && !v; i += 2) for (let j = 0; j <= n; j += 2) if (this.data[((((j0 + j) % RES + RES) % RES) * RES + (((i0 + i) % RES) + RES) % RES) * 4]) { v = 1; break; } this.tiles.set(key, v); } return v; }
  // For a device that cannot keep up: grass nearer only, then less of it, then none.
  set(v) { this.mesh.visible = v > 0; this.short.value = v || 1; }
  lower() { const s = this.short; if (s.value > 2) this.mesh.visible = false; else s.value = s.value > 1 ? 2.2 : 1.5; }
  update(eye, camera, body) {
    if (!this.mesh.visible) return; this.eye.value.copy(eye); this.survey(eye); if (body) this.foot.value.set(body.x, body.y ?? 0, body.z);
    if (camera) { camera.updateMatrixWorld(); this.frustum.setFromProjectionMatrix(this.pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    const n = this.rings.map(() => 0), far = this.rings.at(-1).reach / this.short.value, A = Math.floor(eye.x / TILE), C = Math.floor(eye.z / TILE), q = Math.ceil(far / TILE), c = this.ball.center;
    for (let i = -q; i <= q; i++) for (let j = -q; j <= q; j++) { const x = (A + i + .5) * TILE, z = (C + j + .5) * TILE, d = Math.hypot(x - eye.x, z - eye.z); if (d > far) continue; c.set(x, .2, z); if (camera && !this.frustum.intersectsSphere(this.ball) || !this.green(A + i, C + j)) continue; let k = 0; while (d * this.short.value > this.rings[k].reach) k++; const r = this.rings[k]; if (n[k] >= r.max) continue; r.tile.array.set([x, z, ((A + i) * 7 + (C + j) * 13 & 3) + .5], n[k]++ * 3); }
    this.rings.forEach((r, k) => { r.g.instanceCount = n[k]; r.tile.needsUpdate = true; r.m.visible = n[k] > 0; }); this.shown = n;
  }
}
