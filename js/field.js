// The village green round the cricket pitch: thick grass, a worn earth pitch, shade under broad trees, houses and hedges.
import * as THREE from 'three';
import { Builder, M, gloss, paint, bake, random, shared } from './builder.js';
import { PITCH, cards, leafMaterial } from './town.js';
import { tuk } from './models.js';

const X = PITCH.x, Z = PITCH.z, Y = .17, PI = Math.PI, small = matchMedia('(pointer: coarse)').matches;
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, sm = t => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g; };
const AREA = { x0: -103.1, x1: -28.9, z0: -59.1, z1: -28.9 };
// Where the broad trees stand, and how big. The four along the back belong to the town.
export const TREES = [[-29.8, -51.2, 1.15], [-30.2, -42.9, 1.25], [-30.6, -33, 1.1], [-102, -52.6, 1.1], [-102.2, -43.2, 1.2], [-101.6, -33.4, 1.15], [-70.4, -29.4, .95], [-43.6, -29.5, .9], [-93.5, -29.4, .9]];

// A broad village tree: a thick trunk, limbs that spread, and a wide crown.
function broad() {
  const b = new Builder(), k = cards(), r = random(77), bark = '#8d7258', limbs = [], tips = [];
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
  return [[b.geometry(), paint], [k.geometry(), mat]];
}

// A small village house: painted walls, a tiled roof over a verandah, a door and barred windows. Its front faces +z.
function cottage(b, w, wall, trim, door) {
  const h = 2.5, d = 2.7; b.box(0, 0, 0, w + .5, .26, d + 1.9, '#b7a78c').box(0, .26, -.45, w, h, d, wall).box(0, .26, -.45, w + .04, .55, d + .04, trim);
  b.at(0, 0, .15, PI / 2, () => b.gable(0, h + .22, 0, d + 2.2, 1.35, w + 1.1, '#b4502f')); b.box(0, h + .14, 1.36, w + .7, .1, .1, '#6a4a32');
  const f = d / 2 - .43; b.box(0, .26, f, 1.14, 2.08, .09, '#fff6e0').box(0, .26, f + .03, .92, 1.96, .09, door);
  for (const s of [-1, 1]) { const x = s * w * .32; b.box(x, 1.08, f, 1.34, 1.2, .09, '#fff6e0').box(x, 1.16, f + .02, 1.14, 1.04, .09, '#2d4a55'); for (let i = -2; i <= 2; i++) b.box(x + i * .22, 1.16, f + .075, .035, 1.04, .03, '#fffaf0'); for (const q of [-1, 1]) b.box(x + q * .86, 1.08, f + .03, .34, 1.2, .05, door); }
  for (const x of [-w / 2 + .1, -.95, .95, w / 2 - .1]) b.cyl(x, .26, 1.32, .075, h - .1, '#fffaf0', { seg: 9 }); for (const s of [-1, 1]) { b.box(s * (w / 4 + .42), .26, 1.34, w / 2 - 1.05, .07, .06, '#fffaf0').box(s * (w / 4 + .42), .86, 1.34, w / 2 - 1.05, .06, .06, '#fffaf0'); for (let x = 1.15; x < w / 2 - .2; x += .24) b.box(s * x, .3, 1.34, .04, .56, .03, '#fffaf0'); }
}
function hedge(b, x0, z0, x1, z1, r) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / .62); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + (r() - .5) * .25, z = z0 + (z1 - z0) * t + (r() - .5) * .25, s = .42 + r() * .2; b.blob(x, Y + s * .62, z, s, s * .95, s, ['#4f8f3a', '#5fa044', '#76ad48', '#3f7d3a'][r() * 4 | 0], { detail: 0 }); if (r() < .6) for (let k = 0; k < 5; k++) { const a = r() * 6.28; b.ball(x + Math.cos(a) * s * .8, Y + s * (.75 + r() * .75), z + Math.sin(a) * s * .8, .06, .05, .06, ['#e2368a', '#ff7fa0', '#ffc31f', '#f3f1ea', '#d8281c'][i % 5]); } } }

// Shade and worn places, drawn once and laid over the grass.
function shadeSheet() {
  const c = document.createElement('canvas'), W = c.width = small ? 512 : 1024, H = c.height = W * .4063 | 0, g = c.getContext('2d'), r = random(12), px = x => (x - AREA.x0) / (AREA.x1 - AREA.x0) * W, pz = z => (z - AREA.z0) / (AREA.z1 - AREA.z0) * H, S = W / (AREA.x1 - AREA.x0); g.fillStyle = '#0d2a14';
  const clump = (x, z, R, a) => { g.globalAlpha = a; for (let i = 0; i < R * R * 9; i++) { const q = r() * 6.283, d = Math.sqrt(r()) * R * (1 + .25 * Math.sin(q * 5)); g.beginPath(); g.ellipse(px(x + Math.cos(q) * d), pz(z + Math.sin(q) * d * .8), S * (.18 + r() * .5), S * (.12 + r() * .34), r() * 3, 0, 7); g.fill(); } };
  for (const [x, z, s] of TREES) clump(x + 2.4 * Math.sign(X - x), z + (z > Z ? -2.5 : .5), 4.6 * s, .2); for (const k of [-37, -20, 0, 20]) clump(X + k + 1, -55.2, 5.4, .2); for (const [x, z, R] of [[X - 13, Z + 7.5, 4.6], [X + 12.5, Z + 8.5, 4.4], [X + 19, Z - 7.5, 4.8], [X - 1, Z - 9, 3.8], [X - 21, Z - 3, 4.2]]) clump(x, z, R, .13);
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
  // The edges fray.
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; const bite = (x, y, s) => { const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, '#000'); q.addColorStop(.6, 'rgba(0,0,0,.8)'); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }; for (let x = 0; x < W; x += 9) for (const y of [0, H]) bite(x, y, 24 + r() * 24 + 14 * Math.sin(x * .021 + y)); for (let y = 0; y < H; y += 9) for (const x of [0, W]) bite(x, y, 26 + r() * 46);
  return c;
}
const sheet = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Tufts of grass that stay where they grow.
function meadow(shade, blocked) {
  const n = small ? 3600 : 17000, r = random(31), p = [], no = [], u = [], at = new Float32Array(n * 4), tw = new Float32Array(n * 4);
  for (let i = 0; i < 3; i++) { const a = i * 1.047, c = Math.cos(a) * .5, s = Math.sin(a) * .5, q = [[-c, 0, -s, 0, 0], [c, 0, s, 1, 0], [c * 1.2, 1, s * 1.2, 1, 1], [-c * 1.2, 1, -s * 1.2, 0, 1]]; for (const k of [0, 1, 2, 0, 2, 3]) { p.push(q[k][0], q[k][1], q[k][2]); u.push(q[k][3], q[k][4]); no.push(0, 1, 0); } }
  let i = 0, guard = 0; while (i < n && guard++ < n * 9) {
    const x = AREA.x0 + r() * (AREA.x1 - AREA.x0), z = AREA.z0 + r() * (AREA.z1 - AREA.z0), dx = Math.abs(x - X), dz = Math.abs(z - Z), edge = ((x - X) / PITCH.rx) ** 2 + ((z - Z) / PITCH.rz) ** 2, big = noise(x * .42, z * .42), fine = noise(x * 1.7 + 9, z * 1.7), rim = Math.min(x - AREA.x0, AREA.x1 - x, z - AREA.z0, AREA.z1 - z);
    if (rim < .22 || dx < 10.5 && dz < 1.62 + fine * .4 || blocked(x, z) || big * .6 + fine * .4 < r() * .72) continue; const near = Math.min(1, Math.max(dz - 1.6, dx - 10.5) / 2.5), out = edge > 1.02;
    at.set([x, out ? Y - .01 : .174, z, (out ? .2 + fine * .2 : .085 + near * .035 + big * .07) * (small ? 1.25 : 1) * Math.min(1, .3 + rim * .7)], i * 4); tw.set([r() * 6.283, big * .7 + r() * .3, .75 + r() * .6, shade.at(x, z)], i * 4); i++;
  }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('tw', new THREE.InstancedBufferAttribute(tw, 4)); g.instanceCount = i;
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const q = c.getContext('2d'); for (let k = 0; k < 30; k++) { const x = 14 + r() * 228, h = 48 + r() * 78, lean = (x - 128) * .22 + (r() - .5) * 56, w = 3 + r() * 2.6, f = q.createLinearGradient(0, 128, 0, 128 - h); f.addColorStop(0, `hsl(${88 + r() * 12},40%,${25 + r() * 6}%)`); f.addColorStop(.55, `hsl(${80 + r() * 12},44%,${37 + r() * 8}%)`); f.addColorStop(1, `hsl(${66 + r() * 14},50%,${53 + r() * 12}%)`); q.fillStyle = f; q.beginPath(); q.moveTo(x - w, 128); q.quadraticCurveTo(x + lean * .2 - w * .6, 128 - h * .6, x + lean, 128 - h); q.quadraticCurveTo(x + lean * .2 + w * .7, 128 - h * .55, x + w, 128); q.fill(); }
  const m = new THREE.MeshLambertMaterial({ map: sheet(c), alphaTest: .32, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: shared.time, uSun: shared.sun, uSunDir: shared.sunDir });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 at, tw; uniform float uTime; varying vec3 vP; varying vec2 vT; varying float vH;').replace('#include <begin_vertex>', `float cs=cos(tw.x), sn=sin(tw.x), size=at.w*tw.z; vec3 transformed=vec3(position.x*cs-position.z*sn,position.y,position.x*sn+position.z*cs)*vec3(.24+size*1.7,size,.24+size*1.7);
      float wind=sin(uTime*1.6+at.x*.3+at.z*.2)+.5*sin(uTime*3.3+at.x*1.1+at.z); transformed.xz+=vec2(.05,.028)*wind*position.y*size*5.; transformed+=at.xyz; vP=transformed; vT=tw.yw; vH=position.y;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec2 vT; varying float vH; uniform vec3 uSun, uSunDir;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(.98,1.,.84),vec3(1.34,1.16,.86),vT.x)*(1.02+.3*vH); diffuseColor.rgb*=1.-vT.y*.55*min(1.,uSun.g*1.4);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*uSun*(.12+.5*pow(max(dot(normalize(vP-cameraPosition),uSunDir),0.),3.));'); };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; return o;
}

export class Field {
  constructor(scene, solid) {
    const g = this.group = new THREE.Group(), r = random(8), shade = shadeSheet(), rooms = [[-31, -47.2, 4.4, 7.2], [-31, -38, 4.4, 7.2], [-101.2, -48, 4.4, 7], [-101.2, -38.2, 4.4, 7], [-33, -55, 7.6, 6.6], [-99, -57, 6.4, 1], [-40.2, -30.2, 5, 3]]; scene.add(g);
    const earth = this.earth = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 3.586).rotateX(-PI / 2), new THREE.MeshLambertMaterial({ map: sheet(earthSheet()), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })); earth.position.set(X, PITCH.y + .009, Z); earth.receiveShadow = true; g.add(earth);
    const dark = this.dark = new THREE.Mesh(new THREE.PlaneGeometry(AREA.x1 - AREA.x0, AREA.z1 - AREA.z0).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: sheet(shade.c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); dark.position.set((AREA.x0 + AREA.x1) / 2, .186, (AREA.z0 + AREA.z1) / 2); dark.renderOrder = 1; g.add(dark);
    this.grass = meadow(shade, (x, z) => rooms.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2)); g.add(this.grass);
    const o = new THREE.Object3D(), tone = new THREE.Color(); for (const [geo, mat] of broad()) { const m = new THREE.InstancedMesh(geo, mat, TREES.length); TREES.forEach(([x, z, s], i) => { o.position.set(x, 0, z); o.rotation.y = i * 2.1; o.scale.set(s, s * (1 + (i % 3) * .06), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (mat !== paint) m.setColorAt(i, tone.setHSL(.22 + (i % 4) * .02, .3, .86 + (i % 3) * .05)); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); } for (const [x, z] of TREES) solid(x, z, .6);
    const b = new Builder(); [[-31, -47.2, -PI / 2, 6.4, '#f7c65b', '#a3442b', '#2f7d55'], [-31, -38, -PI / 2, 6.4, '#9cc3dd', '#17798a', '#c0623a'], [-101.2, -48, PI / 2, 6.2, '#f2b5a0', '#c0623a', '#17798a'], [-101.2, -38.2, PI / 2, 6.2, '#cfe0a4', '#2f7d55', '#9a6238']].forEach(([x, z, h, w, wall, trim, door]) => { b.at(x, Y, z, h, () => cottage(b, w, wall, trim, door)); for (let k = -3; k <= 3; k++) for (const q of [-1.6, 0, 1.6]) solid(x + q, z + k, .8); });
    // The clubhouse
    b.at(-33, 0, -55, 0, () => { const w = 7, d = 6; b.box(0, .16, 0, w, 3, d, '#fbf0d6', { m: M.plaster }).box(0, .16, 0, w + .05, .8, d + .05, '#4f8fc9').box(-w / 2 - .02, .16, -.2, .1, 2.2, 1.1, '#2b5f9e').box(1, .16, d / 2 + .01, 1.1, 2.2, .1, '#2b5f9e'); for (const z of [-1.9, 1.6]) b.box(-w / 2 - .01, 1.2, z, .1, 1.15, 1.25, '#fff6e0').box(-w / 2 - .04, 1.28, z, .1, .98, 1.05, '#2d4a55'); for (const x of [-1.6]) b.box(x, 1.2, d / 2, 1.7, 1.15, .1, '#fff6e0').box(x, 1.28, d / 2 + .03, 1.5, .98, .1, '#2d4a55'); });
    // Hedges with flowers, and a low wall by the road
    b.low = true; hedge(b, -34.4, -51, -34.4, -44.6, r); hedge(b, -34.2, -41.6, -34.2, -35.2, r); hedge(b, -97.9, -52, -97.9, -45, r); hedge(b, -97.9, -41.4, -97.9, -34.6, r); hedge(b, -83, -59, -71, -59.1, r); hedge(b, -61, -59.1, -50, -59, r); hedge(b, -86, -28.95, -81, -28.95, r); hedge(b, -67, -28.9, -62.5, -28.9, r);
    b.low = false; const base = b.mesh(); g.add(base);
    // A red three-wheeler waits by the stall.
    const t = bake(tuk('#c4201a').group); t.position.set(-43.6, Y, -32.4); t.rotation.y = -PI / 2 - .35; g.add(t); for (const k of [-1, 0, 1]) solid(-43.6 + k * .9, -32.4 + k * .3, .75);
    for (const m of g.children) { m.updateMatrix(); m.matrixAutoUpdate = false; }
  }
  // d: how far away somebody is. The grass is left out from a distance.
  tick(d) { this.grass.visible = d < 74; this.dark.visible = d < 110; this.dark.material.opacity = Math.min(1, shared.sun.value.g * 1.25) * .8; }
}
