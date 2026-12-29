// The cricket ground: a mown outfield, a worn earth pitch, thick grass and broad trees round it, a pavilion, houses and hedges.
import * as THREE from 'three';
import { painted } from './lod.js';
import { air } from './light.js';
import { Builder, LAMPS, M, gloss, paint, bake, random, shared } from './builder.js';
import { PITCH, cards, leafMaterial } from './town.js';
import { tuk } from './models.js';

const X = PITCH.x, Z = PITCH.z, RX = PITCH.rx, RZ = PITCH.rz, Y = -.04, PI = Math.PI, small = matchMedia('(pointer: coarse)').matches;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
const AREA = { x0: X - 49.5, x1: X + 49.5, z0: Z - 34.6, z1: Z + 36 };
// Where the broad trees stand, and how big.
// How far from the middle stump a ball may pass: on the off side and on the leg side of a right-hander.
export const WIDE = { off: .95, leg: .8 };
export const TREES = [[52, -8, 1.2], [53, 9, 1.3], [45.5, 25, 1.1], [44, -25, 1.2], [-51.5, -9, 1.2], [-52, 8, 1.25], [-45.5, 24, 1.15], [-43, -25, 1.1], [-27, -33.6, 1.15], [-12, -34.4, 1.05], [9, -34.2, 1.2], [27, -33.4, 1.1], [-33, 32.4, 1.0], [26, 34.2, .95]].map(([x, z, s]) => [X + x, Z + z, s]);

// A broad village tree: a thick trunk, limbs that spread, and a wide crown.
let grown = null;
function broad() {
  if (grown) return grown;
  const b = new Builder(M.bark), k = cards(), r = random(77), bark = '#8d7258', limbs = [], tips = [];
  b.rod([0, -.3, 0], [.12, 1.6, .05], .42, bark).rod([.12, 1.5, .05], [-.05, 3.1, 0], .35, bark); for (let s = 0; s < 6; s++) b.rod([Math.cos(s * 1.05) * .15, .5, Math.sin(s * 1.05) * .15], [Math.cos(s * 1.05) * .85, -.12, Math.sin(s * 1.05) * .85], .13, bark);
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + (r() - .5) * .4, l = 1.75 + r() * .5, e = [Math.cos(a) * l, 4.3 + r() * .7, Math.sin(a) * l]; b.rod([-.05, 2.7, 0], e, .19, bark); limbs.push([a, e]); }
  for (const [a, e] of limbs) for (const s of [-1, 1]) { const q = a + s * .42, l = 3.3 + r() * .6, t = [Math.cos(q) * l, 5 + r() * .9, Math.sin(q) * l]; b.rod(e, t, .1, bark); tips.push([...t, 1.35 + r() * .3]); }
  for (let i = 0; i < 6; i++) { const a = i * 1.047 + .5; tips.push([Math.cos(a) * 1.9, 6.5 + r() * .4, Math.sin(a) * 1.9, 1.5]); } tips.push([0, 7.2, 0, 1.6]);
  for (const [cx, cy, cz, R] of tips) {
    b.blob(cx, cy, cz, R * .62, R * .46, R * .62, '#3f7d3a', { m: M.leaf, shade: .5, detail: 0 });
    for (let i = 0; i < (small ? 15 : 24); i++) { const u = r() * 1.6 - .55, a = r() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), n = [q * Math.cos(a), u, q * Math.sin(a)], d = .62 + r() * .42, P = [cx + n[0] * R * d, cy + n[1] * R * d * .74, cz + n[2] * R * d], N = new THREE.Vector3(...n), T = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(N).normalize(), U = N.clone().multiplyScalar(.8).add(new THREE.Vector3(r() - .5, r() - .8, r() - .5)).cross(T).normalize(), s = (small ? .78 : .6) + r() * .25, at = (i, j) => [P[0] + (T.x * i + U.x * j) * s, P[1] + (T.y * i + U.y * j) * s, P[2] + (T.z * i + U.z * j) * s], C = [n[0] * .5 + P[0] * .1, n[1] * .7 + (P[1] - 5) * .2 + .35, n[2] * .5 + P[2] * .1], l = Math.hypot(...C), nn = C.map(v => v / l); k.quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [nn, nn, nn, nn], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  }
  const mat = leafMaterial(g => {
    const leaf = (x, y, a, L) => { g.save(); g.translate(x, y); g.rotate(a); const li = 26 + r() * 24; g.fillStyle = `hsl(${84 + r() * 24},${42 + r() * 14}%,${li}%)`; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .4, -L * .4, L, 0); g.quadraticCurveTo(L * .4, L * .4, 0, 0); g.fill(); g.restore(); };
    for (let i = 0; i < 9; i++) { const a = -PI / 2 + (i - 4) * .38 + (r() - .5) * .2, L = 100 + r() * 24; g.strokeStyle = '#5a4a30'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(128, 214); const pts = []; for (let q = 1; q <= 6; q++) { const f = q / 6 * L * (1 + .55 * Math.abs(Math.sin(a))); pts.push([128 + Math.cos(a) * f, 214 + Math.sin(a) * f]); g.lineTo(...pts.at(-1)); } g.stroke(); for (const [x, y] of pts) for (const s of [-1, 1]) leaf(x, y, a + s * (.7 + r() * .5), 34 + r() * 15); leaf(...pts.at(-1), a, 36); }
  }, 256, 256);
  return grown = [[b.geometry(), paint], [k.geometry(), mat]];
}
// Some of them, drawn together. list: x, z, size.
export function grove(list, solid = () => {}, y = 0) { const g = new THREE.Group(), o = new THREE.Object3D(), tone = new THREE.Color(); for (const [geo, mat] of broad()) { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach(([x, z, s], i) => { o.position.set(x, y, z); o.rotation.y = i * 2.1; o.scale.set(s, s * (1 + (i % 3) * .06), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (mat !== paint) m.setColorAt(i, tone.setHSL(.22 + (i % 4) * .02, .3, .86 + (i % 3) * .05)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); } for (const [x, z] of list) solid(x, z, .6); return g; }

// A small village house: painted walls, a tiled roof over a verandah, a door and barred windows. Its front faces +z.
export function cottage(b, w, wall, trim, door) {
  const h = 2.5, d = 2.7; b.box(0, 0, 0, w + .5, .26, d + 1.9, '#b7a78c').box(0, .26, -.45, w, h, d, wall).box(0, .26, -.45, w + .04, .55, d + .04, trim, { m: M.plaster });
  b.at(0, 0, .15, PI / 2, () => b.gable(0, h + .22, 0, d + 2.2, 1.35, w + 1.1, '#b4502f')); b.box(0, h + .14, 1.36, w + .7, .1, .1, '#6a4a32');
  const f = d / 2 - .43; b.box(0, .26, f, 1.14, 2.08, .09, '#fff6e0').box(0, .26, f + .03, .92, 1.96, .09, door);
  for (const s of [-1, 1]) { const x = s * w * .32; b.box(x, 1.08, f, 1.34, 1.2, .09, '#fff6e0').box(x, 1.16, f + .02, 1.14, 1.04, .09, '#2d4a55'); for (let i = -2; i <= 2; i++) b.box(x + i * .22, 1.16, f + .075, .035, 1.04, .03, '#fffaf0'); for (const q of [-1, 1]) b.box(x + q * .86, 1.08, f + .03, .34, 1.2, .05, door); }
  for (const x of [-w / 2 + .1, -.95, .95, w / 2 - .1]) b.cyl(x, .26, 1.32, .075, h - .1, '#fffaf0', { seg: 9, m: M.paint }); for (const s of [-1, 1]) { b.box(s * (w / 4 + .42), .26, 1.34, w / 2 - 1.05, .07, .06, '#fffaf0').box(s * (w / 4 + .42), .86, 1.34, w / 2 - 1.05, .06, .06, '#fffaf0'); for (let x = 1.15; x < w / 2 - .2; x += .24) b.box(s * x, .3, 1.34, .04, .56, .03, '#fffaf0'); }
}
export function hedge(b, x0, z0, x1, z1, r, Y = -.04) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / .62); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + (r() - .5) * .25, z = z0 + (z1 - z0) * t + (r() - .5) * .25, s = .42 + r() * .2; b.blob(x, Y + s * .62, z, s, s * .95, s, ['#4f8f3a', '#5fa044', '#76ad48', '#3f7d3a'][r() * 4 | 0], { detail: 0 }); if (r() < .6) for (let k = 0; k < 5; k++) { const a = r() * 6.28; b.ball(x + Math.cos(a) * s * .8, Y + s * (.75 + r() * .75), z + Math.sin(a) * s * .8, .06, .05, .06, ['#e2368a', '#ff7fa0', '#ffc31f', '#f3f1ea', '#d8281c'][i % 5]); } } }

// Shade and worn places, drawn once and laid over the grass.
function shadeSheet() {
  const c = document.createElement('canvas'), W = c.width = small ? 512 : 1280, H = c.height = W * (AREA.z1 - AREA.z0) / (AREA.x1 - AREA.x0) | 0, g = c.getContext('2d'), r = random(12), px = x => (x - AREA.x0) / (AREA.x1 - AREA.x0) * W, pz = z => (z - AREA.z0) / (AREA.z1 - AREA.z0) * H, S = W / (AREA.x1 - AREA.x0); g.fillStyle = '#0d2a14';
  const clump = (x, z, R, a) => { g.globalAlpha = a; for (let i = 0; i < R * R * 9; i++) { const q = r() * 6.283, d = Math.sqrt(r()) * R * (1 + .25 * Math.sin(q * 5)); g.beginPath(); g.ellipse(px(x + Math.cos(q) * d), pz(z + Math.sin(q) * d * .8), S * (.18 + r() * .5), S * (.12 + r() * .34), r() * 3, 0, 7); g.fill(); } };
  for (const [x, z, s] of TREES) clump(x + 2.4 * Math.sign(X - x), z + (z > Z ? -2.5 : .5), 4.6 * s, .2); for (const [x, z, R] of [[-13, 12.5, 4.6], [16.5, 16.5, 4.4], [27, -11.5, 4.8], [-3, -17, 3.8], [-28, -4, 4.2]]) clump(X + x, Z + z, R, .07);
  // Mown in stripes, one way and then the other.
  g.save(); g.beginPath(); g.ellipse(px(X), pz(Z), RX * S, RZ * S, 0, 0, 7); g.clip(); g.globalAlpha = .1; for (let x = -RX; x < RX; x += 9.6) g.fillRect(px(X + x), 0, 4.8 * S, H); g.restore();
  g.globalAlpha = 1; const read = g.getImageData(0, 0, W, H).data; return { c, at: (x, z) => { const i = Math.min(W - 1, Math.max(0, px(x) | 0)), j = Math.min(H - 1, Math.max(0, pz(z) | 0)); return read[(j * W + i) * 4 + 3] / 255; } };
}
// Bare earth, trodden and cracked, with the grass eating into its edges.
function earthSheet() {
  const c = document.createElement('canvas'), W = c.width = 2048, H = c.height = 340, g = c.getContext('2d'), r = random(4), S = W / 21.6; g.fillStyle = '#8f7152'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1500; i++) { const l = r(); g.globalAlpha = .05 + r() * .12; g.fillStyle = l < .45 ? '#6f5438' : l < .8 ? '#b39570' : '#7f654a'; g.beginPath(); g.ellipse(r() * W, r() * H, 8 + r() * 60, 4 + r() * 18, (r() - .5) * .5, 0, 7); g.fill(); }
  for (let i = 0; i < 9000; i++) { g.globalAlpha = .2 + r() * .4; g.fillStyle = r() < .5 ? '#5c432b' : '#cdb48e'; const s = .7 + r() * 2.2; g.fillRect(r() * W, r() * H, s, s); }
  g.globalAlpha = .3; g.strokeStyle = '#5a3a20'; g.lineWidth = 1.4; for (let i = 0; i < 130; i++) { let x = r() * W, y = H * (.2 + r() * .6), a = r() * 6.3; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { a += (r() - .5) * 1.4; x += Math.cos(a) * 12; y += Math.sin(a) * 9; g.lineTo(x, y); } g.stroke(); }
  for (const s of [-1, 1]) { g.globalAlpha = .1; g.fillStyle = '#cdb594'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(W / 2 + s * S * (6.6 + r() * 1.6), H / 2 + (r() - .5) * H * .5, 26 + r() * 40, 10 + r() * 18, 0, 0, 7); g.fill(); } }
  g.globalAlpha = .9; g.strokeStyle = '#fffaf0'; g.lineWidth = 6; const line = (x0, y0, x1, y1) => { for (let k = 0; k < 40; k++) { if (r() < .06) continue; g.beginPath(); g.moveTo(W / 2 + (x0 + (x1 - x0) * k / 40) * S, H / 2 + (y0 + (y1 - y0) * k / 40) * S + (r() - .5)); g.lineTo(W / 2 + (x0 + (x1 - x0) * (k + 1.1) / 40) * S, H / 2 + (y0 + (y1 - y0) * (k + 1.1) / 40) * S); g.stroke(); } };
  for (const s of [-1, 1]) { line(s * 7, -1.6, s * 7, 1.6); line(s * 8.2, -1.25, s * 8.2, 1.25); for (const k of [-.95, .95]) line(s * 6.9, k, s * 8.9, k); }
  // The wide lines, one on each side of the stumps: a ball outside them is a wide.
  g.strokeStyle = '#ffd23f'; g.lineWidth = 8; for (const s of [-1, 1]) for (const k of [WIDE.off * -s, -WIDE.leg * s]) line(s * 5.7, k, s * 8.2, k);
  // The edges fray.
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; const bite = (x, y, s) => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, '#000'); q.addColorStop(.6, 'rgba(0,0,0,.8)'); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }; for (let x = 0; x < W; x += 9) for (const y of [0, H]) bite(x, y, 24 + r() * 24 + 14 * Math.sin(x * .021 + y)); for (let y = 0; y < H; y += 9) for (const x of [0, W]) bite(x, y, 26 + r() * 46);
  return c;
}
const sheet = c => { const t = painted(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Tufts of grass that stay where they grow.
// The earth of the pitch takes the floodlights too.
const floodlit = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, air); s.uniforms.uNight = shared.night; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl=(modelMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFl; uniform float uNight;' + LAMPS).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uNight>.01) totalEmissiveRadiance+=diffuseColor.rgb*flood(vFl,vec3(0.,1.,0.))*uNight;'); }; return m; };
function meadow(shade, blocked) {
  const n = small ? 5200 : 27000, r = random(31), p = [], no = [], u = [], at = new Float32Array(n * 4), tw = new Float32Array(n * 4);
  for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .5, s = Math.sin(a) * .5, q = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c * 1.2, 1, s * 1.2, 1, 1], [-c * 1.2, 1, -s * 1.2, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(q[k][0], q[k][1], q[k][2]); u.push(q[k][3], q[k][4]); no.push(0, 1, 0); } }
  let i = 0, guard = 0; while (i < n && guard++ < n * 14) {
    const x = AREA.x0 + r() * (AREA.x1 - AREA.x0), z = AREA.z0 + r() * (AREA.z1 - AREA.z0), dx = Math.abs(x - X), dz = Math.abs(z - Z), edge = ((x - X) / RX) ** 2 + ((z - Z) / RZ) ** 2, far = Math.hypot(Math.max(0, dx - 9), dz), big = noise(x * .42, z * .42), fine = noise(x * 1.7 + 9, z * 1.7), rim = Math.min(x - AREA.x0, AREA.x1 - x, z - AREA.z0, AREA.z1 - z);
    if (rim < .22 || dx < 10.5 && dz < 1.62 + fine * .4 || blocked(x, z) || big * .6 + fine * .4 < r() * .72 || edge < .9 && far > 13 && r() < Math.min(.62, (far - 13) * .06)) continue; const near = Math.min(1, Math.max(dz - 1.6, dx - 10.5) / 2.5), out = edge > 1.02;
    at.set([x, Y - .01, z, (out ? .2 + fine * .2 : .085 + near * .035 + big * .07) * (small ? 1.25 : 1) * Math.min(1, .3 + rim * .7)], i * 4); tw.set([r() * 6.283, big * .7 + r() * .3, .75 + r() * .6, shade.at(x, z)], i * 4); i++;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('tw', new THREE.InstancedBufferAttribute(tw, 4)); g.instanceCount = i;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); for (let k = 0; k < 30; k++) { const x = 14 + r() * 228, h = 48 + r() * 78, lean = (x - 128) * .22 + (r() - .5) * 56, w = 3 + r() * 2.6, f = q.createLinearGradient(0, 128, 0, 128 - h); f.addColorStop(0, `hsl(${88 + r() * 12},40%,${25 + r() * 6}%)`); f.addColorStop(.55, `hsl(${80 + r() * 12},44%,${37 + r() * 8}%)`); f.addColorStop(1, `hsl(${66 + r() * 14},50%,${53 + r() * 12}%)`); q.fillStyle = f; q.beginPath(); q.moveTo(x - w, 128); q.quadraticCurveTo(x + lean * .2 - w * .6, 128 - h * .6, x + lean, 128 - h); q.quadraticCurveTo(x + lean * .2 + w * .7, 128 - h * .55, x + w, 128); q.fill(); }
  const m = new THREE.MeshLambertMaterial({ map: sheet(c), alphaTest: .32, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, air, { uTime: shared.time, uSun: shared.sun, uSunDir: shared.sunDir, uNight: shared.night });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 at, tw; uniform float uTime; varying vec3 vP; varying vec2 vT; varying float vH;').replace('#include <begin_vertex>', `float cs=cos(tw.x), sn=sin(tw.x), size=at.w*tw.z; vec3 transformed=vec3(position.x*cs-position.z*sn,position.y,position.x*sn+position.z*cs)*vec3(.24+size*1.7,size,.24+size*1.7);
      float wind=sin(uTime*1.6+at.x*.3+at.z*.2)+.5*sin(uTime*3.3+at.x*1.1+at.z); transformed.xz+=vec2(.05,.028)*wind*position.y*size*5.; transformed+=at.xyz; vP=transformed; vT=tw.yw; vH=position.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vT; varying float vH; uniform float uNight; uniform vec3 uSun, uSunDir;' + LAMPS).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.98,1.,.84),vec3(1.34,1.16,.86),vT.x)*(1.02+.3*vH); diffuseColor.rgb*=1.-vT.y*.55*min(1.,uSun.g*1.4);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uNight>.01) totalEmissiveRadiance+=diffuseColor.rgb*flood(vP,vec3(0.,1.,0.))*uNight;\ntotalEmissiveRadiance+=diffuseColor.rgb*uSun*(.12+.5*pow(max(dot(normalize(vP-cameraPosition),uSunDir),0.),3.));'); };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o;
}

// The scoreboard frame, the sight screens and the pavilion with its steps, seats and flag. Everything is measured from the middle of the pitch.
function buildings(b, solid) {
  const at = (x, z, turn, draw) => b.at(X + x, Y, Z + z, turn, draw), wood = '#8a6a48', white = '#fffaf0';
  at(46.5, 18.5, -PI / 2, () => { b.box(0, 0, 0, 7.2, 5.4, .4, '#1f3b2d').box(0, 5.4, 0, 7.6, .16, .9, '#2f7d55').box(0, 4.35, .23, 6.7, .8, .05, '#fff6e0'); for (const s of [-1, 1]) b.box(s * 3.5, 0, .25, .18, 5.4, .14, white).rod([s * 3, 0, -2], [s * 3, 4.2, -.2], .07, wood); }); for (const k of [-3, -1, 1, 3]) solid(X + 46.5, Z + 18.5 + k, .8);
  for (const s of [-1, 1]) { at(s * 42.4, 0, -s * PI / 2, () => { b.box(0, .5, 0, 6.4, 3.6, .1, '#f6f4ec', { shade: .1 }); for (const k of [-3, 0, 3]) b.box(k, 0, -.1, .12, 4.1, .12, '#d9d4c6').rod([k, .1, -1.3], [k, 3.2, -.1], .05, '#d9d4c6').cyl(k, .16, .25, .16, .1, '#23262b', { rz: PI / 2 }); }); for (const k of [-2.8, -1.4, 0, 1.4, 2.8]) solid(X + s * 42.4, Z + k, .5); }
  // The pavilion
  at(48.5, -15.5, -PI / 2, () => {
    const w = 13, d = 5.4; b.box(0, 0, 0, w, .8, d, '#b7a78c').box(0, .8, -.8, w, 2.9, d - 1.6, '#fbf0d6', { m: M.plaster }).box(0, .8, -.8, w + .06, .75, d - 1.54, '#1f4585'); b.at(0, 0, 0, PI / 2, () => b.gable(0, 3.72, 0, d + 2.2, 1.7, w + 1.4, '#a3442b')); b.box(0, 3.62, d / 2 + .7, w + 1, .24, .1, white);
    for (let k = 0; k < 3; k++) b.box(0, .54 - k * .26, d / 2 + .3 + k * .46, w - 1.4, .26, .48, k % 2 ? '#a99c86' : '#b7a78c'); for (let k = 0; k < 6; k++) { const x = -w / 2 + .3 + k * (w - .6) / 5; b.cyl(x, .8, d / 2 - .2, .09, 2.9, white, { seg: 9, m: M.paint }); if (k < 5 && k !== 2) { b.box(x + (w - .6) / 10, 1.5, d / 2 - .2, (w - .6) / 5, .06, .06, white); for (let q = 1; q < 8; q++) b.box(x + q * (w - .6) / 40, .8, d / 2 - .2, .035, .7, .03, white); } }
    b.box(0, .8, 1.13, 1.2, 2.1, .08, '#2b5f9e'); for (const x of [-4.4, -2.2, 2.2, 4.4]) b.box(x, 1.75, 1.12, 1.3, 1.2, .08, '#fff6e0').box(x, 1.82, 1.15, 1.1, 1.05, .08, '#2d4a55'); for (const x of [-3.6, 3.6]) b.box(x, 1.2, 1.7, 3, .07, .4, '#a9783f').box(x - 1.2, .8, 1.7, .07, .4, .36, '#7a5638').box(x + 1.2, .8, 1.7, .07, .4, .36, '#7a5638');
    b.cyl(w / 2 + 1.4, 0, 2.4, .05, 7.4, white, { seg: 8 }); });
  for (let k = -6; k <= 6; k += 1.5) for (const q of [-2, 0, 2]) solid(X + 48.5 + q, Z - 15.5 + k, 1);
}
// The way in from the lake road, with a gate.
export const GATE = { x: X + 4, z: Z + RZ + 9.5 };
export class Field {
  constructor(scene, solid) {
    const g = this.group = new THREE.Group(), r = random(8), shade = shadeSheet(), HOUSES = [[49.5, 8, -PI / 2, 6.4, '#9cc3dd', '#17798a', '#c0623a'], [-49.5, -17, PI / 2, 6.4, '#f2b5a0', '#c0623a', '#17798a'], [-49.5, 0, PI / 2, 6.2, '#f7c65b', '#a3442b', '#2f7d55'], [-49.5, 16.5, PI / 2, 6.2, '#cfe0a4', '#2f7d55', '#9a6238']], rooms = [...HOUSES.map(h => [X + h[0], Z + h[1], 4.4, 7.4]), [X + 48.5, Z - 15.5, 8.6, 14], [X + 46.5, Z + 18.5, 3, 8], [X + 14, Z + RZ + 4.4, 5, 3], [GATE.x, Z + 33, 3, 8]]; scene.add(g);
    const flat = new Builder(), o = { shade: 0 }; flat.cyl(X, Y, Z, RX, .012, '#8fbf5a', { seg: 72, shade: 0, rz2: RZ }).box(X, Y, Z, 19.4, .045, 2.4, '#dcc48e', o).box(GATE.x, Y - .05, (Z + RZ + .6 - 26) / 2, 2.6, .065, -26 - Z - RZ - .6, '#a98f68', o); g.add(flat.mesh({ cast: false }));
    const earth = this.earth = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 3.586).rotateX(-PI / 2), floodlit(new THREE.MeshLambertMaterial({ map: sheet(earthSheet()), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }))); earth.position.set(X, PITCH.y + .009, Z); earth.receiveShadow = true; g.add(earth);
    const dark = this.dark = new THREE.Mesh(new THREE.PlaneGeometry(AREA.x1 - AREA.x0, AREA.z1 - AREA.z0).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sheet(shade.c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); dark.position.set((AREA.x0 + AREA.x1) / 2, Y + .02, (AREA.z0 + AREA.z1) / 2); dark.renderOrder = 1; g.add(dark);
    this.grass = meadow(shade, (x, z) => Math.abs(x - GATE.x) < 1.35 && z > Z + RZ + .6 || rooms.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2)); g.add(this.grass); g.add(...grove(TREES, solid).children);
    const b = new Builder(); HOUSES.forEach(([x, z, h, w, wall, trim, door]) => { b.at(X + x, Y, Z + z, h, () => cottage(b, w, wall, trim, door)); for (let k = -3; k <= 3; k++) for (const q of [-1.6, 0, 1.6]) solid(X + x + q, Z + z + k, .8); });
    buildings(b, solid);
    // Hedges with flowers
    b.low = true; const H = (a, c, d, e) => hedge(b, X + a, Z + c, X + d, Z + e, r); H(45.8, -7, 45.8, 1.6); H(45.8, 3.6, 45.8, 6.6); H(45.8, 9.4, 45.8, 13.6); H(-46, -22, -46, -10.6); H(-46, -5.4, -46, 5.2); H(-46, 9.8, -46, 21); H(-39, -32.6, -30, -33.4); H(18, -33.6, 24, -33.6); H(30, -33.2, 39, -31); H(-41, 30, -36, 32.4); H(32, 32.6, 40, 30);
    b.low = false; const base = b.mesh(); g.add(base);
    // A red three-wheeler waits by the stall.
    const t = bake(tuk('#c4201a').group), tx = X + 19.6, tz = Z + RZ + 4.4; t.position.set(tx, Y, tz); t.rotation.y = -PI / 2 - .35; g.add(t); for (const k of [-1, 0, 1]) solid(tx + k * .9, tz + k * .3, .75);
    for (const m of g.children) { m.updateMatrix(); m.matrixAutoUpdate = false; }
  }
  // d: how far away somebody is. The grass is left out from a distance.
  tick(d) { this.group.visible = d < 330; this.grass.visible = d < 84; this.dark.visible = d < 120; this.dark.material.opacity = Math.min(1, shared.sun.value.g * 1.25) * .8; }
}
