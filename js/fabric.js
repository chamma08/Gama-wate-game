// What people are made of, close up: threads of poplin, twill and handloom, and skin with pores. It builds on the material for things, gloss.
// The small surface pictures repeat, and they lie on the figure as it stands at rest, so they do not swim when it moves.
import * as THREE from 'three';
import { gloss, random } from './builder.js';

// Kinds only figures know. Elsewhere they count as plain cloth.
export const TWILL = 36, LOOM = 37;

// Height maps, turned into slopes. x, y: the slope; z: how deep in the hollow; w: the shade of the yarn.
let small = null;
function detail() {
  if (small) return small; const n = 128, L = 4, D = new Uint8Array(n * n * 4 * L), rnd = random(7), H = new Float32Array(n * n), T = new Float32Array(n * n), { sin, PI } = Math, yarn = c => Array.from({ length: c }, () => rnd()), wrap = v => (v + n) % n;
  const out = (l, k) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (l * n * n + y * n + x) * 4, dx = (H[y * n + wrap(x + 1)] - H[y * n + wrap(x - 1)]) * k, dy = (H[wrap(y + 1) * n + x] - H[wrap(y - 1) * n + x]) * k, q = 1 / Math.hypot(dx, dy, 1); D[i] = 127.5 - dx * q * 127; D[i + 1] = 127.5 - dy * q * 127; D[i + 2] = 255 * Math.min(1, H[y * n + x]); D[i + 3] = 255 * T[y * n + x]; } };
  const weave = (l, c, over, wild, k) => { const A = yarn(c), B = yarn(c), W = yarn(c), V = yarn(c); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * c, v = y / n * c, i = u | 0, j = v | 0, fu = u - i, fv = v - j, warp = over(i, j), wa = .5 + wild * (A[i] - .5), wb = .5 + wild * (B[j] - .5), up = Math.sqrt(Math.max(0, 1 - ((fu - .5) / wa) ** 2)), acr = Math.sqrt(Math.max(0, 1 - ((fv - .5) / wb) ** 2)); H[y * n + x] = warp ? up * (.62 + .38 * sin(fv * PI)) : acr * (.62 + .38 * sin(fu * PI)); T[y * n + x] = warp ? W[i] : V[j]; } out(l, k); };
  weave(0, 16, (i, j) => (i + j) % 2, .25, 1.5); weave(1, 16, (i, j) => (i + j) % 4 < 3, .2, 1.7); weave(3, 10, (i, j) => (i + j) % 2, .6, 1.8);
  { const P = Array.from({ length: 110 }, () => [rnd() * n, rnd() * n, 2.2 + rnd() * 3.6]); H.fill(.86); for (const [px, py, r] of P) for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const i = wrap(Math.round(py) + y) * n + wrap(Math.round(px) + x), d = Math.hypot(x, y * .8) / r; if (d < 1.6) H[i] = Math.max(.1, H[i] - .5 * Math.exp(-d * d * 2.4)); } for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0; H[i] += .08 * sin((x * 3 + y * 5) / n * 2 * PI + 2 * sin(y / n * 8 * PI)) * sin((x * 11 - y * 7) / n * 2 * PI); T[i] = rnd(); } out(2, 1.4); }
  const t = new THREE.DataArrayTexture(D, n, n, L); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return small = { value: t };
}

// Puts the surfaces into a shader that gloss has already prepared. A line that has changed there is left as it is.
export function woven(s) {
  s.uniforms.uDetail = detail(); const f = (a, b) => { if (!s.fragmentShader.includes(a)) console.warn('A line of the figures\' shader was not found:', a); s.fragmentShader = s.fragmentShader.replace(a, () => b); };
  f('uniform vec3 uSky, uSun, uSunDir, uGround;', 'uniform vec3 uSky, uSun, uSunDir, uGround; uniform highp sampler2DArray uDetail;');
  f('float bumpy = 0.;', `float weft=-1., weftAmt=0.; if(k==25) weft=0.; if(k==${TWILL}){ weft=1.; k=25; } if(k==${LOOM}){ weft=3.; k=25; } if(k==26) weft=2.;
        vec4 dt=vec4(.5,.5,.8,.5); vec2 duv=vec2(0.), dux=vec2(0.), duy=vec2(0.);
        { vec3 dn=abs(vON), ox=dFdx(vO), oy=dFdy(vO); if(dn.x>dn.y&&dn.x>dn.z){ duv=vO.zy; dux=ox.zy; duy=oy.zy; } else if(dn.y>dn.z){ duv=vO.xz; dux=ox.xz; duy=oy.xz; } else { duv=vO.xy; dux=ox.xy; duy=oy.xy; }
          if(weft>=0.){ float z=weft<.5?84.:weft<1.5?60.:weft<2.5?95.:52.; dt=textureGrad(uDetail,vec3(duv*z,weft),dux*z,duy*z); weftAmt=weft<.5?.5:weft<1.5?.75:weft<2.5?.28:.75; } }
        float bumpy = 0.;`);
  // Threads: their hollows are darker, no two have quite the same shade, and wide patches are a little worn.
  f('bumpy=(f*.016*far)+(weave*.00085*grainy);', 'float worn=vn(duv*vec2(9.,7.)+3.);');
  f('diffuseColor.rgb*=(1.+far*(f-.72)*.20)*(1.+grainy*(weave-.5)*.16);', 'diffuseColor.rgb*=(1.+far*(f-.72)*.08)*(.86+.22*dt.z)*(1.+(dt.w-.5)*(weft>2.5?.26:weft>.5?.20:.08))*(.95+.1*worn);');
  f('if(k==26) roughnessFactor=.49;', 'if(k==26) roughnessFactor=.6;');
  f('bumpy=grainy*.0005*pore;', 'diffuseColor.rgb*=.95+.08*dt.z;');
  f('#include <emissivemap_fragment>', `if(weftAmt>0.){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition), a1=cross(q1,normal), a0=cross(normal,q0), T=a1*dux.x+a0*duy.x, B=a1*dux.y+a0*duy.y; float dd=max(dot(T,T),dot(B,B)), sc=dd==0.?0.:faceDirection*inversesqrt(dd); vec2 nn=(dt.xy*2.-1.)*weftAmt; normal=normalize(mat3(T*sc,B*sc,normal)*vec3(nn,sqrt(max(.05,1.-dot(nn,nn))))); }
        #include <emissivemap_fragment>`);
}
export const figure = gloss.clone(); figure.onBeforeCompile = (s, r) => { gloss.onBeforeCompile(s, r); woven(s); }; figure.customProgramCacheKey = () => 'figureUE5';
// The reflections change with the hour, and figures follow what everything else is given.
export const follow = m => { for (const k of ['envMap', 'envMapIntensity']) Object.defineProperty(m, k, { get: () => gloss[k], set() {}, enumerable: true }); return m; };
follow(figure);
