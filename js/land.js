// The land itself: forested hills with haze, grass that stands up around you, and the lake.
import * as THREE from 'three';
import { air } from './light.js';
import { UNFILM, onFilm } from './film.js';
import { Builder, LAMPS, M, random, shared, still } from './builder.js';

const NOISE = `float hh(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float nn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y); }`;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = t => t * t * (3 - 2 * t), step = (a, b, v) => sm(Math.max(0, Math.min(1, (v - a) / (b - a))));
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };

// Ridges behind the village, with one holy peak above the rest.
export function hills(scene) {
  const A = 250, B = 34, p = [], ix = [], PEAK = [Math.cos(-1.98) * 505, Math.sin(-1.98) * 505 - 20];
  for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const a = -3.02 + i / A * 2.9, r = 292 + 350 * (j / B) ** 1.15, x = Math.cos(a) * r, z = Math.sin(a) * r - 20, ends = step(-3.0, -2.62, a) * step(-.14, -.5, a); let h = 0, amp = 1, f = .0062;
    for (let o = 0; o < 5; o++) { const n = noise(x * f + o * 17.3, z * f - o * 9.1); h += amp * (o < 3 ? 1 - Math.abs(n * 2 - 1) : n); amp *= .47; f *= 2.13; }
    const rise = step(292, 400, r) * .55 + step(380, 560, r) * .75, d = Math.hypot(x - PEAK[0], z - PEAK[1]); h = -7 + ends * (Math.max(0, h - .62) * 66 * rise + 78 * Math.max(0, 1 - d / 118) ** 1.45); p.push(x, h, z);
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(100) < 0) { g.setIndex(ix.reverse()); g.computeVertexNormals(); }
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', fog: false });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, air, { uSky: shared.sky, uSun: shared.sun, uSunDir: shared.sunDir, onFilm });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position; vUp=normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying float vUp; uniform vec3 uSky, uSun, uSunDir; ${UNFILM}\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float big=nn(vW.xz*.019), crowns=nn(vW.xz*.44)*.55+nn(vW.xz*1.05+vW.y*.32)*.3+nn(vW.xz*2.4)*.15, tea=step(.62,nn(vW.xz*.013+40.))*smoothstep(70.,22.,vW.y);
        vec3 wood=mix(vec3(.04,.082,.032),vec3(.125,.175,.058),big*.58+crowns*.52);
        wood=mix(wood,vec3(.165,.245,.075)*(.80+.20*sin(vW.y*2.6+nn(vW.xz*.05)*6.)),tea*.78);
        float cliff=smoothstep(.64,.40,vUp)*smoothstep(32.,68.,vW.y);
        wood=mix(wood,vec3(.24,.215,.185)*(.68+.55*crowns),cliff);
        diffuseColor.rgb=wood*(.58+.78*crowns);`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        float far=distance(vW,cameraPosition), haze=mix(.30,.88,smoothstep(210.,630.,far))+.20*(1.-smoothstep(-6.,36.,vW.y));
        vec3 viewD=normalize(vW-cameraPosition);
        float sunGlow=pow(max(dot(viewD,uSunDir),0.),5.5)*.30;
        vec3 atm=uSky*vec3(.76,.88,.99)+uSun*vec3(1.,.86,.66)*sunGlow;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,unfilm(atm),clamp(haze,0.,.95));`); };
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(still(mesh)); return mesh;
}

// Grass blades that live in a square around the camera and move with it, a few at a time.
export class Turf {
  // lawn(x, z): height of the grass there and how tall it grows, as [y, size], or null.
  constructor(scene, lawn, { count = 7600, reach = 23 } = {}) {
    this.lawn = lawn; this.n = count; this.r = reach; const r = random(5), S = this.side = reach * 2, base = this.base = new Float32Array(count * 2), p = [], n = [], u = [];
    for (let i = 0; i < count; i++) { base[i * 2] = r() * S; base[i * 2 + 1] = r() * S; }
    for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .5, s = Math.sin(a) * .5, q = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c * 1.15, 1, s * 1.15, 1, 1], [-c * 1.15, 1, -s * 1.15, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(q[k][0], q[k][1], q[k][2]); u.push(q[k][3], q[k][4]); n.push(0, 1, 0); } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(count * 4), 4); this.at.setUsage(THREE.DynamicDrawUsage); const tw = new Float32Array(count * 3); for (let i = 0; i < count; i++) tw.set([r() * 6.283, r(), .7 + r() * .6], i * 3); g.setAttribute('at', this.at); g.setAttribute('tw', new THREE.InstancedBufferAttribute(tw, 3)); g.instanceCount = count; this.size = tw;
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.lineCap = 'round';
    for (let i = 0; i < 72; i++) {
      const X = 18 + r() * 476, h = 88 + r() * 158, lean = (X - 256) * .16 + (r() - .5) * 98, l = 35 + r() * 20, k = x.createLinearGradient(0, 256, 0, 256 - h);
      k.addColorStop(0, `hsl(${78 + r() * 16},38%,${l * .56}%)`);
      k.addColorStop(0.65, `hsl(${70 + r() * 20},${34 + r() * 16}%,${l + 2}%)`);
      k.addColorStop(1, `hsl(${58 + r() * 24},${32 + r() * 18}%,${l + 9}%)`);
      x.fillStyle = k; x.beginPath(); x.moveTo(X - 4.8, 256); x.quadraticCurveTo(X + lean * .22 - 3.0, 256 - h * .6, X + lean, 256 - h); x.quadraticCurveTo(X + lean * .22 + 3.2, 256 - h * .55, X + 4.8, 256); x.fill();
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.MeshLambertMaterial({ map, alphaTest: .3, side: THREE.DoubleSide }); this.eye = { value: new THREE.Vector3() };
    m.onBeforeCompile = s => { Object.assign(s.uniforms, air, { uNight: shared.night, uTime: shared.time, uEye: this.eye, uSun: shared.sun, uSunDir: shared.sunDir });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 at; attribute vec3 tw; uniform float uTime; uniform vec3 uEye; varying float vT; varying vec3 vP;').replace('#include <begin_vertex>', `float cs=cos(tw.x), sn=sin(tw.x), D=distance(at.xz,uEye.xz), grow=at.w*(1.-smoothstep(${(reach * .62).toFixed(1)},${(reach * .98).toFixed(1)},D));
        vec3 transformed=vec3(position.x*cs-position.z*sn,position.y*tw.z,position.x*sn+position.z*cs)*vec3(.5+grow*.9,1.,.5+grow*.9); transformed.y*=grow; float wind=sin(uTime*1.7+at.x*.35+at.z*.22)+.5*sin(uTime*3.1+at.x*1.3); transformed.xz+=vec2(.035,.02)*wind*position.y*position.y*grow*2.4; transformed+=at.xyz; vT=tw.y; vP=transformed;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT; varying vec3 vP; uniform vec3 uSun, uSunDir; uniform float uNight;' + LAMPS).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.02,1.12,.74),vec3(1.32,1.2,.84),vT);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uNight>.01) totalEmissiveRadiance+=diffuseColor.rgb*lampLight(vP,vec3(0.,1.,0.))*uNight;\ntotalEmissiveRadiance+=diffuseColor.rgb*uSun*.45*pow(max(dot(normalize(vP-cameraPosition),uSunDir),0.),3.);'); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; scene.add(this.mesh); this.cell = new Float32Array(count * 2).fill(1e9);
  }
  update(eye) {
    if (!this.mesh.visible) return; this.eye.value.copy(eye); if (Math.hypot(eye.x - this.lx, eye.z - this.lz) < .4) return; this.lx = eye.x; this.lz = eye.z; const S = this.side, { base, cell, at } = this, a = at.array, ox = eye.x - this.r, oz = eye.z - this.r; let some = false;
    for (let i = 0; i < this.n; i++) { const x = base[i * 2] + Math.ceil((ox - base[i * 2]) / S) * S, z = base[i * 2 + 1] + Math.ceil((oz - base[i * 2 + 1]) / S) * S; if (x === cell[i * 2] && z === cell[i * 2 + 1]) continue; cell[i * 2] = x; cell[i * 2 + 1] = z; const l = this.lawn(x, z); a[i * 4] = x; a[i * 4 + 1] = l ? l[0] : -9; a[i * 4 + 2] = z; a[i * 4 + 3] = l ? l[1] : 0; some = true; }
    if (some) at.needsUpdate = true;
  }
}

// Still water with the sky in it, reeds and lotus. sea: the uniforms the sea already keeps up to date.
export function pond(scene, { x, z, r }, U) {
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, mid: { value: new THREE.Vector3(x, 0, z) }, R: { value: r } }, vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; vec4 q=viewMatrix*p; d=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec3 w; varying float d; uniform float t, lit, near, far, R; uniform vec3 fog, sky, sun, dir, mid; ${UNFILM}\n${NOISE}
      float H(vec2 p){ return nn(p*.85+t*vec2(.20,.15))*.55+nn(p*2.4-t*vec2(.32,.22))*.28+nn(p*6.2+t*.55)*.12+nn(p*13.-t*.8)*.05; }
      float caust(vec2 p){ float a=abs(nn(p*1.7+vec2(t*.25,-t*.2))-.5), b=abs(nn(p*2.4-vec2(t*.18,t*.28)+5.)-.5); return pow(max(0.,1.-min(a,b)*2.),5.); }
      void main(){ float calm=.32+.68*nn(w.xz*.06+t*.02), e=.14, h=H(w.xz), k=(1.-smoothstep(32.,140.,d))*.14*calm; vec3 n=normalize(vec3((h-H(w.xz+vec2(e,0.)))*k/e,1.,(h-H(w.xz+vec2(0.,e)))*k/e)), v=normalize(cameraPosition-w);
        float edge=1.-smoothstep(R-9.5,R,length(w.xz-mid.xz)), fr=.03+.97*pow(1.-max(dot(n,v),0.),4.5); vec3 q=reflect(-v,n), body=mix(vec3(.20,.18,.085),vec3(.018,.075,.058),edge)*(.3+.7*lit);
        body += sun * caust(w.xz * .9) * (1. - edge) * .28 * lit * (1. - smoothstep(15., 65., d));
        vec3 up=mix(fog,sky*vec3(.56,.76,.96),smoothstep(0.,.55,q.y)), c=mix(body,mix(up,vec3(.04,.095,.045)*(.3+.7*lit),smoothstep(.085,.026,q.y+nn(vec2(atan(q.x,q.z)*28.,1.))*.055)*.80),clamp(fr,0.,.88));
        float glint=pow(max(dot(q,dir),0.),380.)*1.85+pow(max(dot(q,dir),0.),46.)*.16;
        vec3 fogTint=fog+sun*vec3(1.,.84,.62)*pow(max(dot(-v,dir),0.),6.)*lit*.20;
        gl_FragColor=vec4(unfilm(mix(c,fogTint,smoothstep(near,far,d)))+sun*glint*lit,1.);
        #include <colorspace_fragment>
      }` });
  const s = new THREE.Mesh(new THREE.CircleGeometry(r + 1, 56).rotateX(-Math.PI / 2), m); s.position.set(x, .02, z); scene.add(still(s));
  const b = new Builder(M.plain), q = random(31); for (let i = 0; i < 9; i++) { const a = q() * 6.283, d = r - 4 - q() * 5, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; for (let k = 0; k < 11; k++) { const px = X + (q() - .5) * 5, pz = Z + (q() - .5) * 5, R = .22 + q() * .3; b.cyl(px, .035, pz, R, .012, ['#4d7a35', '#5c8a3c', '#3f6a33'][k % 3], { seg: 11, shade: 0, rx: (q() - .5) * .05 }); if (k % 4 === 0) for (let f = 0; f < 9; f++) { const t = f * .698, o = f % 2 ? .5 : .85; b.ball(px + Math.sin(t) * .07 * o, .17, pz + Math.cos(t) * .07 * o, .035, .1, .02, f % 2 ? '#f0a5bd' : '#e783a5', { ry: t, rx: .5 * o, shade: 0 }); } } }
  for (let i = 0; i < 90; i++) { const a = (i % 9) * .69 + q() * .16, d = r - .4 - q() * 1.6, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = .7 + q() * .9, l = (q() - .5) * .5; b.tri([X - .02, 0, Z], [X + .02, 0, Z], [X + l, h, Z + l * .6], '#6d8a3f').tri([X + .02, 0, Z], [X - .02, 0, Z], [X + l, h, Z + l * .6], '#6d8a3f'); }
  const c = b.mesh({ cast: false }); scene.add(still(c)); return s;
}
