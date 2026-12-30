// Leaves of palms and roadside trees from scanned leaves. The town starts with leaves that are drawn in code; when the pictures are here,
// the leaves of all palms and trees are changed for these. Trunks, places and sizes stay. If a picture does not come, nothing changes.
import * as THREE from 'three';
import { air } from './light.js';
import { random, shared } from './builder.js';
import { apart } from './lod.js';

const V = (...a) => new THREE.Vector3(...a);
async function picture(name, srgb) {
  const r = await fetch(new URL(`../art/flora/${name}.webp`, import.meta.url)); if (!r.ok) throw new Error(name); const b = await createImageBitmap(await r.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const t = new THREE.Texture(b); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t;
}
function leaves(map, normalMap, { through, sway, tint, lite }) {
  const m = new THREE.MeshStandardMaterial({ map, ...(lite ? {} : { normalMap }), color: new THREE.Color(...tint), alphaTest: .38, side: THREE.DoubleSide, roughness: .66, metalness: 0, envMapIntensity: .5 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, air, { uTime: shared.time, uSunD: shared.sunDir, uSunC: shared.sun, uNight: shared.night, uWet: shared.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vLW; varying float vIn; attribute float inner;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vIn=inner; vec2 at=instanceMatrix[3].xz; float far=length(position.xz)*step(.5,position.y), g=sin(uTime*.9+at.x*.11+at.y*.07)*.5+.5;
      transformed+=vec3(sin(uTime*1.3+at.x+position.y),sin(uTime*2.1+position.x*1.5+at.y)*.7,cos(uTime*1.1+position.z))*${sway.toFixed(3)}*far*(.4+g)+vec3(.8,0.,.45)*g*.014*position.y; vLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunD, uSunC; uniform float uNight, uWet; varying vec3 vLW; varying float vIn;')
      // Small pictures of a leaf lose their edge first: give back what is lost, so far trees stay full.
      .replace('#include <alphatest_fragment>', 'vec2 tz=vec2(textureSize(map,0)), da=dFdx(vMapUv)*tz, db=dFdy(vMapUv)*tz; diffuseColor.a=min(1.,diffuseColor.a*(1.+max(0.,.5*log2(max(dot(da,da),dot(db,db))))*.3));\n#include <alphatest_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.12,vIn);')
      .replace('#include <normal_fragment_maps>', lite ? 'normal=normalize(vNormal);' : 'normal=normalize(vNormal); { mat3 fr=getTangentFrame(-vViewPosition,normal,vNormalMapUv); vec3 q=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; q.z=sqrt(max(.05,1.-dot(q.xy,q.xy))); normal=normalize(fr*vec3(q.xy*.85,q.z)); }')
      .replace('#include <opaque_fragment>', `float lit=${lite ? '.6' : '1.'};
        #if ${lite ? 0 : 1} && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
          lit=sunSeen(1.);
        #elif ${lite ? 0 : 1} && defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
          DirectionalLightShadow ds=directionalLightShadows[0]; lit=getShadow(directionalShadowMap[0],ds.shadowMapSize,ds.shadowIntensity,ds.shadowBias,ds.shadowRadius,vDirectionalShadowCoord[0]);
        #endif
        vec3 look=normalize(vLW-cameraPosition); outgoingLight-=reflectedLight.directSpecular*.55; outgoingLight+=diffuseColor.rgb*vec3(1.25,1.25,.45)*uSunC*(.25+.75*lit)*(.16+pow(max(dot(look,uSunD),0.),3.)*1.5)*${through.toFixed(2)}*vIn*(1.-uNight*.9);\n#include <opaque_fragment>`)
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          float haze=smoothstep(fogNear,fogFar,vFogDepth), glow=pow(max(dot(normalize(vLW-cameraPosition),uSunD),0.),6.)*(1.-uNight)*(1.-uWet*.65); gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uSunC*vec3(1.,.84,.62)*glow*.26,haze);
        #endif`);
  };
  return m;
}
const mesh = () => ({ p: [], n: [], u: [], o: [], i: [],
  quad(P, N, U, I) { const b = this.p.length / 3; for (let i = 0; i < 4; i++) { this.p.push(...P[i]); this.n.push(...N[i]); this.u.push(...U[i]); this.o.push(I[i]); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); },
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['inner', this.o, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.setIndex(this.i); return g; } });
// Fronds of a coconut palm: the leaflets rise a little from the rib, then hang; three dead ones hang down the trunk. The foot is where palmModel() in town.js ends its trunk.
function fronds(lite) {
  const k = mesh(), r = random(3), G = V(), S = lite ? 4 : 7, parts = lite ? [[0, 1]] : [[0, .5], [.5, 1]]; let x = 0, y = -.2; for (let i = 0; i < 9; i++) { const lean = .03 + i * .026; x += Math.sin(lean) * .87; y += Math.cos(lean) * .87; }
  const frond = (a, lift, L, dead, W) => {
    const c = Math.cos(a), s = Math.sin(a), P = [], J = 7 / S; let px = .04, py = .12, t = lift; for (let q = 0; q <= S; q++) { P.push([px, py, t]); px += Math.cos(t) * L / S; py += Math.sin(t) * L / S; t -= (.13 + q * J * .062) * J * (dead ? .7 : 1); }
    const at = (j, i, e) => { const [f, h, T] = P[j], o = e * i * W * (1 - .1 * i), sag = i <= .5 ? i * .16 * W : .08 * W - (i - .5) * W * (.75 + .5 * (j / S)), nx = -Math.sin(T) * sag, ny = Math.cos(T) * sag; return [x + c * (f + nx) - s * o, y + h + ny, s * (f + nx) + c * o]; }, nn = (j, i, e) => { G.set(-Math.sin(P[j][2]) * .5, .95, e * i * .75).normalize(); return [c * G.x - s * G.z + c * .25, G.y, s * G.x + c * G.z + s * .25]; }, uv = (j, i, e) => [(dead ? .5 : 0) + .25 + e * i * .235, .015 + j / S * .97];
    for (let q = 0; q < S; q++) for (const e of [-1, 1]) for (const [i0, i1] of parts) { const c4 = [[q, i0, e], [q + 1, i0, e], [q + 1, i1, e], [q, i1, e]]; k.quad(c4.map(v => at(...v)), c4.map(v => nn(...v)), c4.map(v => uv(...v)), c4.map(v => Math.min(1, .35 + v[0] / S * 1.3) * (dead ? .75 : 1))); }
  };
  const n = lite ? 17 : 23; for (let i = 0; i < n; i++) { const f = i / n; frond(i * 2.399, 1.42 - f * 1.55 + (r() - .5) * .16, 3.5 + r() * .7 + Math.sin(f * 3.1) * .5, false, .74 + r() * .12); } for (let i = 0; i < (lite ? 2 : 3); i++) frond(i * 2.3 + .8, -.75 - r() * .35, 2.9 + r() * .4, true, .5);
  return k.geometry();
}
// Sprays of leaves that grow outwards from inside each clump; those deep inside are darker. The clumps are those of treeModel() in town.js.
function crown() {
  const k = mesh(), r = random(9), tips = [[0, 4.6, 0, 1.3], [1.35, 3.8, .55, 1.12], [-1.35, 3.9, -.4, 1.15], [.25, 3.7, -1.35, 1.08], [-.35, 3.6, 1.35, 1.08], [1.05, 4.75, -.7, .95], [-.85, 4.95, .65, .95], [1.75, 3.0, -.55, .8], [-1.85, 2.95, .5, .8]];
  for (const [cx, cy, cz, R] of tips) for (let i = 0; i < 26; i++) {
    const u = r() * 1.75 - .72, a = i * 2.399 + r() * .5, q = Math.sqrt(Math.max(0, 1 - u * u)), n = V(q * Math.cos(a), u, q * Math.sin(a)), size = .62 + r() * .3, deep = r() ** .6, from = V(cx, cy, cz).addScaledVector(n.clone().multiply(V(1, .78, 1)), R * deep * .95 - size * .42);
    const U = n.clone().add(V((r() - .5) * .9, .25 + (r() - .5) * .7, (r() - .5) * .9)).normalize(), T = V(r() - .5, r() - .5, r() - .5).cross(U).normalize(), c = r() * 4 | 0, u0 = c % 2 * .5, v0 = (c >> 1) * .5, half = size * .56;
    const P = [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([i, j]) => from.clone().addScaledVector(T, i * half).addScaledVector(U, j * size * 1.12)), N = p => V(p.x * .32, (p.y - 3.35) * .5 + .42, p.z * .32).normalize().multiplyScalar(.7).addScaledVector(n, .45).normalize().toArray(), I = p => { const d = Math.hypot(p.x, (p.y - 3.9) * 1.15, p.z) / 2.6; return Math.min(1, Math.max(.12, .1 + d * d * 1.15 + Math.max(0, (p.y - 3.9) * .12))); };
    k.quad(P.map(p => p.toArray()), P.map(N), [[u0 + .01, v0 + .01], [u0 + .49, v0 + .01], [u0 + .49, v0 + .49], [u0 + .01, v0 + .49]], P.map(I));
  }
  return k.geometry();
}
// old: { palm, tree }, the leaf geometries that stand in the scene now. target: where the picture is drawn, so the shaders are made for it beforehand.
export async function grow(scene, camera, renderer, old, { target = null, lite = false } = {}) {
  const pause = () => new Promise(r => setTimeout(r, 60)); try {
    const [pc, pn, tc, tn] = await Promise.all([picture('frond_c', true), !lite && picture('frond_n'), picture('spray_c', true), !lite && picture('spray_n')]); for (const t of [pc, pn, tc, tn]) if (t) { renderer.initTexture(t); await pause(); }
    const fresh = { palm: [fronds(lite), leaves(pc, pn, { through: .55, lite, sway: .032, tint: [1.12, 1.1, 1] })], tree: [crown(), leaves(tc, tn, { through: .55, lite, sway: .05, tint: [1.12, 1.1, 1] })] }; await pause();
    // The shaders are made on the side, with one small stand-in each.
    const trial = new THREE.Group(); for (const [g, m] of Object.values(fresh)) { const t = new THREE.InstancedMesh(g, m, 1); t.setColorAt(0, new THREE.Color(1, 1, 1)); t.receiveShadow = true; trial.add(t); }
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); const ready = renderer.compileAsync(trial, camera, scene); renderer.setRenderTarget(was); await ready;
    for (const kind in fresh) { const list = []; scene.traverse(o => { if (o.isInstancedMesh && o.geometry.userData === old[kind].userData) list.push(o); }); for (const o of list) { o.geometry = fresh[kind][0]; o.material = fresh[kind][1]; o.computeBoundingSphere(); } apart(scene, fresh[kind][0]); await pause(); }
    return true;
  } catch { return false; }
}
