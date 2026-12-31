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
// Without a map: leaflets that are really there, with colours of their own.
export const leafy = () => leaves(null, null, { through: .55, lite: false, sway: .032, tint: [1.12, 1.1, 1], own: true, fade: 1 });
function leaves(map, normalMap, { through, sway, tint, lite, own = false, fade = 0 }) {
  const m = new THREE.MeshStandardMaterial({ ...(map ? { map, alphaTest: .38 } : {}), ...(lite || !normalMap ? {} : { normalMap }), vertexColors: own, color: new THREE.Color(...tint), side: THREE.DoubleSide, roughness: .66, metalness: 0, envMapIntensity: .5 }); m.userData.fade = fade;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, air, { uTime: shared.time, uSunD: shared.sunDir, uSunC: shared.sun, uNight: shared.night, uWet: shared.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vLW; varying float vIn; attribute float inner;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vIn=inner; vec2 at=instanceMatrix[3].xz; float far=length(position.xz)*step(.5,position.y), g=sin(uTime*.9+at.x*.11+at.y*.07)*.5+.5;
      transformed+=vec3(sin(uTime*1.3+at.x+position.y),sin(uTime*2.1+position.x*1.5+at.y)*.7,cos(uTime*1.1+position.z))*${sway.toFixed(3)}*far*(.4+g)+vec3(.8,0.,.45)*g*.014*position.y; vLW=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSunD, uSunC; uniform float uNight, uWet; varying vec3 vLW; varying float vIn;')
      // Small pictures of a leaf lose their edge first: give back what is lost, so far trees stay full.
      .replace('#include <alphatest_fragment>', !map ? '' : 'vec2 tz=vec2(textureSize(map,0)), da=dFdx(vMapUv)*tz, db=dFdy(vMapUv)*tz; diffuseColor.a=min(1.,diffuseColor.a*(1.+max(0.,.5*log2(max(dot(da,da),dot(db,db))))*.3));\n#include <alphatest_fragment>')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(.42,1.12,vIn);')
      .replace('#include <normal_fragment_maps>', lite || !normalMap ? 'normal=normalize(vNormal);' : 'normal=normalize(vNormal); { mat3 fr=getTangentFrame(-vViewPosition,normal,vNormalMapUv); vec3 q=texture2D(normalMap,vNormalMapUv).xyz*2.-1.; q.z=sqrt(max(.05,1.-dot(q.xy,q.xy))); normal=normalize(fr*vec3(q.xy*.85,q.z)); }')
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
    // Palms: leaflets (1) and cards (-1) share the points of the picture while one takes the place of the other. How far that is comes along in the red of each palm's own colour, see palms.js.
    if (!fade) return; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <color_vertex>', '#include <color_vertex>\nvFade=floor(instanceColor.r/4.)/16.; vColor.r*=1.-vFade*64./instanceColor.r;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif (vFade${fade > 0 ? '<.99' : '>.01'}) { float mesh=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if (mesh${fade > 0 ? '>=' : '<'}vFade) discard; }`);
  };
  return m;
}
const mesh = () => ({ p: [], n: [], u: [], o: [], i: [],
  quad(P, N, U, I) { const b = this.p.length / 3; for (let i = 0; i < 4; i++) { this.p.push(...P[i]); this.n.push(...N[i]); this.u.push(...U[i]); this.o.push(I[i]); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); },
  geometry() { const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['inner', this.o, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); g.setIndex(this.i); return g; } });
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
    const fresh = { palm: [old.palm.cards[0], leaves(pc, pn, { through: .55, lite, sway: .032, tint: [1.12, 1.1, 1], own: true, fade: lite ? 0 : -1 })], tree: [crown(), leaves(tc, tn, { through: .55, lite, sway: .05, tint: [1.12, 1.1, 1] })] }; await pause();
    // The shaders are made on the side, with one small stand-in each.
    const trial = new THREE.Group(); for (const [g, m] of Object.values(fresh)) { const t = new THREE.InstancedMesh(g, m, 1); t.setColorAt(0, new THREE.Color(1, 1, 1)); t.receiveShadow = true; trial.add(t); }
    const was = renderer.getRenderTarget(); renderer.setRenderTarget(target); const ready = renderer.compileAsync(trial, camera, scene); renderer.setRenderTarget(was); await ready;
    old.palm.leaf(fresh.palm[1]); await pause(); for (const kind of ['tree']) { const list = []; scene.traverse(o => { if (o.isInstancedMesh && o.geometry.userData === old[kind].userData) list.push(o); }); for (const o of list) { o.geometry = fresh[kind][0]; o.material = fresh[kind][1]; o.computeBoundingSphere(); } apart(scene, fresh[kind][0]); await pause(); }
    return true;
  } catch { return false; }
}
