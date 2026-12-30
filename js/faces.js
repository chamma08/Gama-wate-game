// Faces and hair, prepared from the Microsoft Rocketbox avatars (MIT, see art/faces/LICENSE.txt). They are fetched once the game runs, only those that are needed,
// and take the place of the drawn heads one by one. Until then, and if a file does not arrive, the drawn heads stay.
import * as THREE from 'three';
import { gloss, M, Builder } from './builder.js';
import { deep } from './lod.js';
import { woven, follow, figure, TWILL, LOOM } from './fabric.js';
import { giveStick, limber } from './models.js';
import { NECK as COLUMN, mane, drawGlasses } from './people.js';
import { suit, outfit, ageOf, hashOf, eyeOf } from './bodies.js';
import { faceShape, facePictures, hairOf, shaped, shape } from './visage.js';

const SKIN = ['#8b5a3c', '#a56e49', '#74492f'], C = v => new THREE.Color(v), REF = C('#a56e49'), HAIR = .12, CLOTH = .42, POS = 1 / 16000, UV = 1 / 16384, NECK = [0, .575, -.004], EYES = [.2636, .931]; export const EYE = .6825 - NECK[1];
export const small = matchMedia('(pointer: coarse)').matches, tail = small ? '.s' : ''; const DIR = new URL('../art/faces/', import.meta.url).href, { min, max, sin, abs } = Math, clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, T0 = performance.now(), now = () => (performance.now() - T0) / 1000;

// ---- Who has which face
const lum = c => { const k = C(c ?? '#111'); return (k.r + k.g + k.b) / 3; }, grey_ = c => { const k = C(c ?? '#111'); return lum(c) > .12 && max(k.r, k.g, k.b) - min(k.r, k.g, k.b) < .16 * max(k.r, k.g, k.b) + .05; };
// Named characters keep the face that suits them, found by the colours they wear: top, trousers.
const CAST = {
  '#e9e2d0#4a5a3c': ['m-tea'], '#efe7d4#6b2a2a': ['m-clerk', 'tache'], '#dfe6ee#1f232b': ['m-soft'], '#a8432c#2b3542': ['m-stubble'], '#2f7d4a#23303f': ['m-young'], '#7a5a3a#8a3a2a': ['m-crop', 'stubble'], '#2f7f86#4a3a2c': ['m-slick'],
  '#31343b#4a5563': ['m-crop', 'goatee'], '#f4f2ec#5a1f24': ['m-soft', 'tache'], '#f2f4f3#2b3542': ['m-clerk', 'tache'], '#c79a2e#5b2a68': ['f-aunt'], '#e6e1d6#4f6f8f': ['f-granny'], '#f1ece0#f1ece0': ['f-bun'], '#f6f7f8#f6f7f8': ['f-nurse'], '#2f7f6a#2f7f6a': ['f-mother'], '#b5533a#8a3a52': ['f-aunt'],
  '#d58a2c#c4b48a': ['f-long'], '#8a7a4a#3f5a3a': ['m-tea'], '#d9d2bf#4a5563': ['m-dark', 'tache'], '#efe9da#e6dfcc': ['m-elder', 'tache'],
};
const beardOf = l => l.female ? undefined : l.beard && l.beard !== 'stubble' && l.beard !== 'goatee' ? 'full' : l.beard ?? (l.moustache ? 'tache' : undefined);
// Returns the head, a beard laid over it, and what is done to the hair.
export function choose(l, child, age) {
  const h = hashOf(l), few = !l.fine, pale = lum(SKIN[l.skin ?? 1] ?? l.skin) > .3, p = (...a) => { if (pale) a = a.filter(q => q !== 'm-dark'); return a[h % a.length]; }, grey = grey_(l.hair), known = CAST[`${l.top}${l.bottom}`];
  if (child) return { head: l.female ? 'k-girl' : lum(SKIN[l.skin ?? 1] ?? l.skin) < .13 ? 'k-boy2' : 'k-boy' };
  if (known && !l.style && !!l.female === known[0].startsWith('f')) return { head: known[0], beard: known[1] };
  if (l.female && age === 'old') return { head: p('f-granny', 'f-elder') };
  if (l.female) return { head: few && l.style === 'curly' ? 'f-curl' : few && l.style === 'bob' ? p('f-dark', 'f-teen') : { plait: 'f-pony', pony: 'f-pony', loose: 'f-long', bob: 'f-dark', curly: 'f-nurse' }[l.style] ?? (!few ? p('f-bun', 'f-nurse', 'f-aunt', 'f-mother') : age === 'young' ? p('f-bun', 'f-nurse', 'f-teen') : p('f-aunt', 'f-mother')) };
  const style = l.style ?? 'short', beard = beardOf(l), full = beard === 'full';
  if (l.cap === '#4a3a24') return { head: h % 3 ? 'm-constable' : 'm-young', beard: h % 3 ? 'own' : 'tache' }; // the police
  if (style === 'bald') return { head: grey ? 'm-grandpa' : 'm-monk', beard };
  if (grey) return full ? { head: 'm-greybeard' } : { head: p('m-tea', 'm-clerk', 'm-elder'), beard: beard === 'tache' ? 'tache' : beard };
  if (few && age === 'middle' && !full && style !== 'long' && style !== 'knot') return beard ? { head: p('m-tea', 'm-clerk', 'm-slick'), beard } : { head: p('m-tea', 'm-worker', 'm-clerk') };
  if (few && age === 'young' && style === 'short' && !beard) return { head: p('m-young', 'm-soft', 'm-lad', 'm-crop', 'm-dark') };
  if (style === 'crop') return { head: p('m-crop', 'm-dark', 'm-slick'), beard }; if (style === 'curly') return { head: pale ? 'm-crop' : 'm-dark', beard, more: 'curly' }; if (style === 'long' || style === 'knot') return { head: 'm-slick', beard, more: style };
  return { head: beard === 'stubble' ? 'm-stubble' : beard === 'goatee' ? 'm-goatee' : p('m-young', 'm-soft', 'm-young', 'm-slick'), beard };
}

// ---- Files
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
let decoder = null, broken = 0;
async function get(url) { const r = await fetch(DIR + url); if (!r.ok) throw new Error(`${url} ${r.status}`); return r; }
export const image = url => once(url, async () => createImageBitmap(await (await get(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
export function texture(img, colour) { const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = small ? 2 : 4; t.needsUpdate = true; return t; }
// A beard from another head: all of them are unwrapped the same way, so it is a matter of copying a part of the picture with a soft edge. [x, y, half width, half height] as shares of the picture.
const BEARD = { stubble: ['m-stubble', [[.5, .47, .235, .15]]], goatee: ['m-goatee', [[.5, .47, .15, .125]]], full: ['m-trader', [[.5, .47, .20, .115], [.31, .40, .055, .13], [.69, .40, .055, .13]]], tache: ['m-goatee', [[.5, .378, .088, .030]]], chin: ['m-trader', [[.5, .47, .20, .115], [.33, .455, .055, .075], [.67, .455, .055, .075]]] }; // chin: a full beard on a shaved head, which ends below the ears
export async function mixed(id, beard, part) {
  const base = id.getContext ? id : await image(`${id}${part}${tail}.webp`); if (!beard || beard === 'own' || BEARD[beard][0] === id) return base; const top = await image(`${BEARD[beard][0]}${part}${tail}.webp`), S = base.width, mk = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; }, a = mk(), b = mk(), g = b.getContext('2d'), G = a.getContext('2d');
  for (const [x, y, w, h] of BEARD[beard][1]) { g.save(); g.translate(x * S, y * S); g.scale(w * S, h * S); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, '#000'); r.addColorStop(.72, '#000'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }
  g.globalCompositeOperation = 'source-in'; g.drawImage(top, 0, 0, S, S); G.drawImage(base, 0, 0); G.drawImage(b, 0, 0); return a;
}
// Any scanned piece: its header h, the number of corners V, and its streams S.
export const unpack = url => once('raw' + url, async () => {
  if (!decoder) decoder = import('three/addons/libs/meshopt_decoder.module.js').then(async m => { await m.MeshoptDecoder.ready; return m.MeshoptDecoder; }); const D = await decoder, a = await (await get(url)).arrayBuffer(), n = new DataView(a).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n))), S = {};
  for (const [name, count, size, kind, at, len] of h.s) { const o = new Uint8Array(count * size); D[kind === 'v' ? 'decodeVertexBuffer' : 'decodeIndexBuffer'](o, count, size, new Uint8Array(a, 4 + n + at, len)); S[name] = o.buffer; }
  return { h, V: h.V, S };
});
export async function initTexture(...l) { for (const t of l) { await pause(); ctx?.renderer.initTexture(t); } }
// A mesh, moved so that the neck turns about the middle and the eyes are where the drawn ones are.
const RIG = { m: [1.5208, -.0122, .94, .004], f: [1.4538, -.0717, .955, .002], k: [1.2015, -.0096, 1.2, .004], g: [1.1925, -.0588, 1.2, .002] };
const rigOf = id => id[0] === 'k' ? id.includes('girl') ? 'kf' : 'km' : id === 'cap' ? 'm' : id[0];
export const piece = (url, id, whole) => once(url + (whole ? '+' : ''), async () => {
  const { h, S } = await unpack(url);
  const V = h.V, p = new Int16Array(S.pos), u = new Int16Array(S.uv), P = new Float32Array(V * 3), R = new Float32Array(V), U = new Float32Array(V * 2), [, neckZ, size, dz] = RIG[id[0] === 'k' ? id.includes('girl') ? 'g' : 'k' : id === 'cap' ? 'm' : id[0]]; let ey = 0, en = 0, ez = -9;
  for (let i = 0; i < V; i++) { R[i] = p[i * 4 + 3]; U[i * 2] = u[i * 2] * UV; U[i * 2 + 1] = u[i * 2 + 1] * UV; if (R[i] < 6 && Math.hypot(U[i * 2] - EYES[0], U[i * 2 + 1] - EYES[1]) < .05) { ey += p[i * 4 + 1] * POS; ez = max(ez, (p[i * 4 + 2] * POS - neckZ) * size + dz); en++; } }
  const eye = en ? ey / en : null, home = whole ? eyeOf(rigOf(id)) : eye ?? (await piece(`${id === 'cap' ? 'm-young' : id}${tail}.bin`, id === 'cap' ? 'm-young' : id)).eye; for (let i = 0; i < V; i++) { P[i * 3] = p[i * 4] * POS * size; P[i * 3 + 1] = (p[i * 4 + 1] * POS - home) * size + EYE; P[i * 3 + 2] = (p[i * 4 + 2] * POS - neckZ) * size + dz; }
  // The end of the neck is drawn in to the shape of the body's.
  const nor = new Int8Array(S.nor), col = COLUMN(id[0] === 'f' || id.includes('girl')); if (id !== 'cap' && !whole) for (let i = 0; i < V; i++) {
    const y = P[i * 3 + 1], x = P[i * 3], z = P[i * 3 + 2] + .002, r = Math.hypot(x, z), w = soft(.002, -.026, y) * soft(.115, .085, r); if (!w) continue; const low = max(-.05, y < -.02 ? -.02 + (y + .02) * .7 : y), at = low + NECK[1]; let k = 0; while (k < col.length - 2 && at > col[k + 1][1]) k++; const [a, A] = col[k], [b, B] = col[k + 1], R1 = a + (b - a) * clamp((at - A) / (B - A), 0, 1) + .0009, t = Math.atan2(x, z);
    P[i * 3] += (sin(t) * R1 - x) * w; P[i * 3 + 2] += (Math.cos(t) * R1 * 1.02 - z) * w; P[i * 3 + 1] += (low - y) * w; const N = [sin(t) * 127, 0, Math.cos(t) * 127]; for (let c = 0; c < 3; c++) nor[i * 4 + c] += (N[c] - nor[i * 4 + c]) * w;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('region', new THREE.BufferAttribute(R, 1));
  const names = Object.keys(S).filter(k => k.startsWith('m:')); if (names.length) { const M = [], N = []; for (const k of names) { const d = new Int16Array(S[k]), o = new Float32Array(V * 3), q = new Float32Array(V * 3), s = S['n:' + k.slice(2)] && new Int8Array(S['n:' + k.slice(2)]); for (let i = 0; i < h.moving; i++) for (let c = 0; c < 3; c++) { o[i * 3 + c] = d[i * 4 + c] * POS / 2 * size; if (s) q[i * 3 + c] = s[i * 4 + c] / 63; } const b = new THREE.BufferAttribute(o, 3); b.name = k.slice(2); M.push(b); N.push(new THREE.BufferAttribute(q, 3)); } g.morphAttributes.position = M; g.morphAttributes.normal = N; g.morphTargetsRelative = true; }
  // All levels of detail are one list of triangles, and each is a part of it.
  const lists = h.tris.map((_, i) => new Uint16Array(S['i' + i])), all = new Uint16Array(lists.reduce((q, l) => q + l.length, 0)), levels = []; let at = 0; for (const l of lists) { all.set(l, at); levels.push([at, l.length]); at += l.length; } while (levels.length < 3) levels.unshift(levels[0]); g.setIndex(new THREE.BufferAttribute(all, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .08, 0), .4); return { g, levels, eye, front: ez, lift: whole && eye ? (eye - home) * size : 0 };
});

// ---- The material: that of the figures, with pictures for skin and hair. One for each head and pair of tints.
export function coat(kind, map, normalMap, l) {
  const m = new THREE.MeshStandardMaterial({ map, normalMap, roughness: gloss.roughness, metalness: 0 }), hair = C(l.hair), top = max(hair.r, hair.g, hair.b); if (normalMap) m.normalScale.set(1, -1); if (kind === 'hair') { m.alphaTest = .34; m.side = THREE.DoubleSide; } const worn = kind === 'body' || kind === 'wrap'; if (kind === 'wrap') m.side = THREE.DoubleSide;
  const s = C(SKIN[l.skin ?? 1] ?? l.skin), dye = c => C(c ?? '#ffffff').multiplyScalar(1 / CLOTH), st = C(l.stripe ?? '#fff').multiplyScalar(1 / CLOTH); if (top < .02) hair.multiplyScalar(.02 / max(top, .002)); const u = { tSkin: { value: new THREE.Color(s.r / REF.r, s.g / REF.g, s.b / REF.b) }, tHair: { value: l.keep ? C('#ffffff') : hair.multiplyScalar(min(1 / HAIR, 2 / max(top, .002))) }, tHat: { value: C(l.cap ?? '#ffffff').multiplyScalar(1 / CLOTH) }, plainSkin: { value: s }, uCurl: { value: l.curl ? 1 : 0 }, uShaven: { value: l.shaven ?? 0 }, uPlain: { value: l.whole ? 0 : 1 }, uLong: { value: l.long ? 1 : 0 } }; if (worn) Object.assign(u, { tTop: { value: dye(l.top) }, tLow: { value: dye(l.low) }, uStripe: { value: new THREE.Vector4(st.r, st.g, st.b, l.stripe ? 1 : 0) }, uEyeY: { value: l.eyeY ?? EYE }, uFold: { value: new THREE.Vector3(...l.folds ?? [1, 0, 0]) }, uPart: { value: new THREE.Vector2(l.print ? 32 + l.print : 25, l.skirt ? LOOM : TWILL) } });
  m.onBeforeCompile = (q, r) => {
    gloss.onBeforeCompile(q, r); woven(q); Object.assign(q.uniforms, u); q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float region; varying float vRegion;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRegion = region;'); const f = (a, b) => { if (!q.fragmentShader.includes(a)) console.warn('A line of the figures\' shader was not found:', a); q.fragmentShader = q.fragmentShader.replace(a, () => b); };
    f('#include <common>', '#include <common>\nvarying float vRegion; uniform float uCurl, uShaven; uniform float uPlain, uLong; uniform vec3 tSkin, tHair, tHat, plainSkin, tTop, tLow; uniform vec4 uStripe; uniform vec2 uPart; uniform vec3 uFold; uniform float uEyeY; const float kFace = ' + (kind === 'head' ? '1.' : '0.') + '; float kSkin = 0., kHair = 0., kEye = 0.; int part = 26;');
    f('#include <map_fragment>', worn ? `vec4 T = texture2D(map, vMapUv); if (vRegion < 1.5) { kSkin = 1.; T.rgb *= tSkin; } else if (vRegion < 2.5) { part = int(uPart.x + .5); vec3 c = tTop; if (uStripe.w > .5) c = mix(c, uStripe.rgb, smoothstep(.0, .06, abs(fract(vO.y / .082) - .5) - .25)); T.rgb *= c; } else if (vRegion < 3.5) { part = int(uPart.y + .5); T.rgb *= tLow; } else if (vRegion < 4.) part = 25; else { part = int(uPart.y + .5); T.rgb *= tLow; }
      if (vRegion > 1.5) T.rgb /= 1. + .75 * max(0., dot(T.rgb, vec3(.33)) - .42); // washed white, not paper white
      diffuseColor = vec4(T.rgb, 1.);` : kind === 'hair' ? 'vec4 T = texture2D(map, vMapUv); vec3 lock_ = texture2D(map, vec2(.92 + .03 * abs(fract(vO.x * 8.3 + vO.z * 5.1) * 2. - 1.), .3 + .2 * abs(fract(vO.y * .9 + .55) * 2. - 1.))).rgb; T.rgb = mix(T.rgb, lock_, uLong * (1. - smoothstep(.0, .1, vO.y)) * (1. - smoothstep(-.03, .02, vO.z))); T.rgb = mix(vec3(.12), T.rgb, T.a) * tHair; kHair = 1.; part = 27; diffuseColor = vec4(T.rgb, T.a);' : `vec4 T = texture2D(map, vMapUv); float Mk = texture2D(normalMap, vNormalMapUv).b; kSkin = clamp(Mk * 2. - 1., 0., 1.); kHair = 1. - abs(Mk * 2. - 1.); if (uShaven > .5 && vO.y < .05 && vO.z > .045) { kSkin = max(kSkin, kHair); kHair = 0.; }
      if (uShaven < -.5 && vO.y < .035 && vO.z < .03 && length(vO.xz) > .064) { kHair = 1.; kSkin = 0.; } // long hair hanging past the neck
      // Under-strands and ribbons that take no colour, and hair whose place in the picture the eye has taken: both are hair like the rest.
      // They borrow the strands of the outer hair, from a place that is hair on every one of these heads.
      vec3 lock_ = texture2D(map, vec2(.84 + .12 * abs(fract(vO.x * 8.3 + vO.z * 5.1) * 2. - 1.), .27 + .13 * abs(fract(vO.y * .9 + .55) * 2. - 1.))).rgb;
      bool strand = uShaven < -.5 && vRegion < 6.5 && (vO.z < 0. || vO.y > .16 || Mk < .24 && abs(vO.x) > .055) && (Mk < .24 || vMapUv.x > .185 && vMapUv.x < .375 && vMapUv.y > .82); if (strand) { T.rgb = lock_; kHair = 1.; kSkin = 0.; }
      // Long hair runs into those strands little by little, so that no edge shows where the layers meet.
      else if (uLong > .5 && kHair > .5) T.rgb = mix(T.rgb, lock_, (1. - smoothstep(.0, .1, vO.y)) * (1. - smoothstep(-.03, .02, vO.z)));
      if (vRegion > 6.5) { kSkin = kHair = 0.; part = 25; T.rgb *= tHat; } else { kEye = 1. - smoothstep(.04, .06, distance(vMapUv, vec2(${EYES}))); if (strand) kEye = 0.; if (kEye > .5) { part = 0; kSkin = kHair = 0.; T.rgb *= vec3(.80, .77, .73) * (1. - .55 * smoothstep(-.001, .0075, vO.y - uEyeY)); } else part = kHair > .5 ? 27 : 26; }
      vec3 hue = tHair; if (vO.y < .05 && vO.z > .04) hue = min(hue, vec3(1.35)); else if (vO.y < .02 && kHair < .98) hue = min(hue, vec3(1.3)); else if (vO.y < .15 && vO.z > .05 && abs(vO.x) < .056) { hue = min(hue, vec3(1.3)); T.rgb = mix(T.rgb, vec3(dot(T.rgb, vec3(.34)) * vec3(1.04, 1., .94)), kHair); } // grey in a beard and in the brows, not white
      T.rgb *= exp(kSkin * log(tSkin) + kHair * log(max(hue, vec3(.001)))); if (kSkin > .5) T.rgb = mix(vec3(dot(T.rgb, vec3(.35, .5, .15))), T.rgb, .90);
      // The neck runs into the plain skin of the body.
      if (part == 26) T.rgb = mix(plainSkin, T.rgb, uPlain > .5 ? smoothstep(-.018, .022, vO.y) : smoothstep(-.046, .004, vO.y)); diffuseColor = vec4(T.rgb, 1.);`);
    f('k = mk&63;', 'k = part;'); f('uSun * kajiya * .42', 'uSun * kajiya * .09'); f('bumpy=grainy*s*.0020;', '');
    // Folds: they start at the waist and open downwards, the front of a sari lies in narrow pleats, and its end hangs in long ones. Deep down in them it is darker.
    if (kind === 'wrap') f('float worn=', `{ float t = atan(vO.x, vO.z), d = clamp((uFold.x - vO.y) / max(.1, uFold.x - uFold.y), 0., 1.), h; if (vRegion > 4.5) { float q = vMapUv.x * 11. + .25 * vn(vMapUv * vec2(3., 4.)); h = .5 + .5 * sin(q * 6.2832); h = pow(h, .7) * .8; float fine_ = 1. - smoothstep(.12, .35, fwidth(vMapUv.x) * 11.); h = mix(.5, h, fine_); bumpy = h * .0036 * fine_; }
        else { float w = vn(vec2(t * 1.3 + 4., d * 2.)), a = t * 9. + 2.2 * w + 1.2 * sin(t * 3.), f1 = .5 + .5 * sin(a), f2 = vn(vec2(t * 7. + w * 2., d * 3.4)), open = .25 + .75 * smoothstep(.02, .6, d), gath = (1. - smoothstep(.03, .26, d)); h = mix(pow(f1, 1.4), f2, .45) * open; h = mix(h, .5 + .5 * sin(t * 34. + 5. * w), gath * .4 * (1. - smoothstep(.10, .25, fwidth(t) * 5.4)));
          bumpy = h * .0085; if (uFold.z > 1.5 && uFold.z < 2.5) { float p = smoothstep(.5, .38, abs(t + .03)), u = t * 9.5 + .1 * sin(d * 5.), s = fract(u), fine_ = 1. - smoothstep(.10, .30, fwidth(t) * 9.5), tri = smoothstep(0., .62, s) * (1. - smoothstep(.70, 1., s)); h = mix(h, mix(.5, tri, fine_), p); bumpy = mix(bumpy, tri * .0052 * fine_, p); }
          if (uFold.z < .5) { float e = t - .30 - .05 * d, edge = smoothstep(-.012, .012, e); bumpy += edge * .0032; h *= 1. - .6 * exp(-pow((e + .02) / .022, 2.)); float r = (uFold.x - vO.y), roll = smoothstep(.058, .05, r); bumpy += roll * .003 * (1. + .35 * sin(r * 210. + 1.5 * sin(t * 5.))); h = mix(h, .8, roll * .7) * (1. - .4 * exp(-pow((r - .062) / .008, 2.))); } }
        bumpy *= far; diffuseColor.rgb *= mix(1., .60 + .50 * h, far); }
      float worn=`); f('diffuseColor.rgb*=1.+far*(s-1.)*.48;', '');
    f('#include <normal_fragment_maps>', kind === 'hair' || kind === 'wrap' ? '' : 'if (vRegion < 7.5) { vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).rg * 2. - 1., 0.); mapN.xy *= normalScale; mapN.z = sqrt(max(.04, 1. - dot(mapN.xy, mapN.xy))); normal = normalize(tbn * mapN); }\nif (uCurl > .5 && part == 27 && (vO.y > .15 || vO.z < .02)) { vec3 q = vO * 105.; vec3 c = vec3(vn(q.xy + q.z), vn(q.yz + q.x + 7.), vn(q.zx + q.y + 13.)); normal = normalize(normal + (c - .5) * 1.7); diffuseColor.rgb *= .5 + c.x * c.y * 1.8; roughnessFactor = .62; }');
    f('#include <metalnessmap_fragment>', 'if (kEye > .5) roughnessFactor = .1; else if (part == 27) roughnessFactor = .74; else if (part == 26) roughnessFactor = .62 - .07 * kFace * smoothstep(.055, .025, abs(vO.x)) * smoothstep(.055, .09, vO.z) - .03 * dt.z;\n#include <metalnessmap_fragment>\nmetalnessFactor = 0.;');
  };
  m.customProgramCacheKey = () => 'faceUE20' + kind; return follow(m);
}

// ---- Putting a head on a figure
const waiting = new Set(), queue = []; let busy = false, ctx = null;
export const facesWait = () => waiting.size + queue.length;
if (typeof window !== 'undefined') window.facesWait = facesWait;
const pause = () => new Promise(r => setTimeout(r, 0));
// Curls: the hair is lifted off the skull in small heaps.
export const curls = (s, id) => once('curls' + id, async () => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(await image(`${id}_n${tail}.webp`), 0, 0, 128, 128); const D = x.getImageData(0, 0, 128, 128).data, g = s.g.clone(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
  // Corners that lie together move together, or the hair would open along the seam of the picture.
  const same = new Map(), much = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); if (Y < .06 || Z > .03 && Y < EYE + .035) continue; const k = 1 - abs(D[((min(127, U.getY(i) * 128) | 0) * 128 + min(127, U.getX(i) * 128) | 0) * 4 + 2] / 127.5 - 1), key = [X, Y, Z].map(v => Math.round(v * 2e4)).join(); if (!same.has(key)) same.set(key, []); same.get(key).push(i); much[i] = k < .3 ? 0 : soft(.3, .8, k) * soft(.06, .1, Y) * (.0135 + .005 * sin(X * 190 + 1) * sin(Y * 170) + .004 * sin(Z * 210 + X * 90)); }
  for (const l of same.values()) { const o = max(...l.map(i => much[i])); if (!o) continue; const n = [0, 0, 0]; for (const i of l) { n[0] += N.getX(i); n[1] += N.getY(i); n[2] += N.getZ(i); } const q = o / (Math.hypot(...n) || 1), i = l[0], X = P.getX(i) + n[0] * q, Y = P.getY(i) + n[1] * q, Z = P.getZ(i) + n[2] * q; for (const v of l) P.setXYZ(v, X, Y, Z); }
  return { ...s, g };
});
// The crown of the bob is high: under a hat it is pressed down.
const low = s => { const g = s.g.clone(), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > .13) { const k = soft(.13, .17, y); P.setXYZ(i, P.getX(i) * (1 - .06 * k), .13 + (y - .13) * (1 - .3 * k), P.getZ(i) * (1 - .06 * k)); } } return { ...s, plain: undefined, g }; };
// How far a head reaches from its middle, in every direction and at every height.
function reach(g) {
  const P = g.attributes.position, A = 40, H = 30, Y0 = -.07, DY = .01, R = new Float32Array(A * H); for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), h = Math.round((P.getY(i) - Y0) / DY); if (h < 0 || h >= H) continue; const a = Math.round(Math.atan2(x, z) / Math.PI / 2 * A + A) % A; R[h * A + a] = max(R[h * A + a], Math.hypot(x, z)); }
  for (let n = 0; n < 6; n++) { const Q = R.slice(); for (let h = 0; h < H; h++) for (let a = 0; a < A; a++) if (!Q[h * A + a]) { let s = 0, c = 0; for (const [i, j] of [[0, 1], [0, A - 1], [1, 0], [-1, 0]]) { const v = Q[(h + i) * A + (a + j) % A]; if (v) { s += v; c++; } } if (c) R[h * A + a] = s / c; } }
  return (t, y) => { const h = clamp((y - Y0) / DY, 0, H - 1.001), a = ((t / Math.PI / 2 * A) % A + A) % A, i = h | 0, j = a | 0, f = h - i, k = a - j, v = (i, j) => R[i * A + j % A]; return (v(i, j) * (1 - k) + v(i, j + 1) * k) * (1 - f) + (v(i + 1, j) * (1 - k) + v(i + 1, j + 1) * k) * f; };
}
// A knot at the back of the crown.
const knot = c => new Builder(M.hair).ball(0, .19, -.086, .036, .032, .036, c, { shade: .25 }).ball(0, .172, -.074, .026, .022, .026, c, { shade: .25 }).geometry();
async function set(l, child) {
  const age = ageOf(l), whole = !!outfit(l, child, age, hashOf(l)), own = !child && !!l.face, c = own ? { beard: beardOf(l), head: hairOf(l), more: ['long', 'knot'].includes(l.style) || l.style === 'curly' && !l.female ? l.style : undefined } : choose(l, child, age), id = c.head, keep = !own && ['m-greybeard', 'm-elder', 'm-grandpa', 'm-monk'].includes(id) && grey_(l.hair), more = l.cap || l.brim || l.santa || l.helmet ? undefined : c.more, key = [id, c.beard, more, l.skin, l.glasses, keep ? '' : l.hair, l.cap, l.prop === 'bride', whole, age].join('|');
  return own ? build(l, own, whole, c, id, keep, more, age) : once('set' + key, () => build(l, own, whole, c, id, keep, more, age));
}
async function build(l, own, whole, c, id, keep, more, age) {
    const plain = own ? shaped(await faceShape(l, whole), l.shape) : await piece(`${id}${tail}.bin`, id, whole), body = !own && more === 'curly' ? await curls(plain, id) : plain, pic = own ? await facePictures(l, c.beard) : await once(`pic${id}|${c.beard}`, async () => { const a = await mixed(id, c.beard, ''), b = await mixed(id, c.beard, '_n'); const t = [texture(a, true), texture(b, false)]; for (const q of t) { await pause(); ctx?.renderer.initTexture(q); } return t; }), crown = id === 'f-dark' && (l.cap || l.brim || l.santa || l.helmet) ? low(body) : body, L = { ...l, eyeY: EYE + (plain.lift || 0), hair: !l.fine && age === 'middle' && hashOf(l) % 5 < 2 && !grey_(l.hair) ? '#3b3733' : l.hair, whole, keep, curl: more === 'curly', long: id === 'f-long', shaven: id[0] === 'f' || id === 'k-girl' ? -1 : c.beard || ['m-stubble', 'm-goatee', 'm-trader', 'm-greybeard'].includes(id) ? 0 : 1 }, out = { id, body: crown, mat: coat('head', ...pic, L) }; if (more === 'knot') out.extra = knot(l.hair ?? '#15100e'); if (more === 'long') out.extra = mane(l.hair ?? '#15100e', reach(crown.g), small);
    if (['f-bun', 'f-pony', 'f-nurse', 'f-aunt', 'f-mother', 'f-granny', 'f-long', 'f-curl', 'f-teen', 'f-elder'].includes(id) && l.prop !== 'bride') { out.hair = await piece(`${id}.h.bin`, id, whole); out.hairMat = coat('hair', await once(`hair${id}`, async () => { const t = texture(await image(`${id}.h${tail}.webp`), true); ctx?.renderer.initTexture(t); return t; }), null, L); }
    if (l.cap && id !== 'm-constable') { out.cap = await piece(`cap${tail}.bin`, 'cap', whole); out.capMat = coat('head', ...await once('piccap', async () => [texture(await image(`cap${tail}.webp`), true), texture(await image(`cap_n${tail}.webp`), false)]), L); }
    if (l.glasses) { const b = new Builder(M.paint); drawGlasses(b, l, plain.front + .013, EYE + plain.lift - .008); out.specs = b.geometry(); }
    // Everything is prepared for the graphics card before anybody wears it.
    if (ctx) { const g = new THREE.Group(), r = ctx.renderer, was = r.getRenderTarget(); for (const [q, m] of [[out.body, out.mat], [out.hair, out.hairMat], [out.cap, out.capMat]]) if (q) { const o = new THREE.Mesh(q.g, m); o.receiveShadow = true; o.frustumCulled = false; g.add(o); } r.setRenderTarget(ctx.target); const wait = r.compileAsync(g, ctx.camera, ctx.scene); r.setRenderTarget(was); await wait; for (const o of g.children) { const q = r.properties.get(o.material).currentProgram; q?.getUniforms(); if (q?.diagnostics?.runnable === false) { broken = 99; throw new Error('the shader was refused'); } } }
    return out;
}
// The clothes, made ready in the same way. Without them the drawn body stays under the scanned head.
async function dress(l, child, p) {
  const s = await suit(l, child, ageOf(l), hashOf(l)); if (s && ctx) { const g = new THREE.Group(), r = ctx.renderer, was = r.getRenderTarget(); for (const { q, mat } of s.list) { const o = new THREE.SkinnedMesh(q.g, mat); o.skeleton = p.userData.body.skeleton; o.receiveShadow = true; o.frustumCulled = false; g.add(o); } if (s.hands) { const o = new THREE.Mesh(s.hands[0].open.g, s.mat); o.receiveShadow = true; o.frustumCulled = false; g.add(o); } r.setRenderTarget(ctx.target); const wait = r.compileAsync(g, ctx.camera, ctx.scene); r.setRenderTarget(was); await wait; for (const o of g.children) { const q = r.properties.get(o.material).currentProgram; q?.getUniforms(); if (q?.diagnostics?.runnable === false) { broken = 99; throw new Error('the shader was refused'); } } } return s;
}
const hidden = ['cap', 'brim', 'santa', 'helmet'];
function wear(p, s) {
  const u = p.userData, l = u.look, head = new THREE.Group(), mesh = (q, m) => { const o = new THREE.Mesh(q.g, m); o.castShadow = o.receiveShadow = true; const at = l => () => { const [a, n] = q.levels[Math.min(2, f.level + l)]; q.g.setDrawRange(a, n); }, part = at(0); o.onBeforeShadow = at(1); o.onBeforeRender = part; head.add(o); return o; };
  const f = u.face = { head, level: 1, talk: 0, blink: null, said: -9, at: -9, next: Math.random() * 4, seed: Math.random() * 99, turn: 0, nod: 0, still: !!(l.cap || l.brim || l.santa || l.helmet || l.glasses || l.prop === 'bride' || l.prop === 'nurse' || l.prop === 'tourist' || l.prop === 'fish') };
  head.position.set(...NECK); const o = mesh(s.body, s.mat), D = o.morphTargetDictionary, I = o.morphTargetInfluences; f.main = o; f.plain = s.body.plain; if (s.hair && !hidden.some(k => l[k]) || s.hair && l.cap) mesh(s.hair, s.hairMat); if (s.cap) { const c = mesh(s.cap, s.capMat); if (p.scale.x < .8) { c.scale.setScalar(1.1); c.position.y = -.004; } else c.scale.set(1.035, 1.0, 1.035); } for (const q of [s.extra, s.specs]) if (q) { const e = new THREE.Mesh(q, figure); e.castShadow = e.receiveShadow = true; head.add(e); } if (I && (l.prop === 'tourist' || hidden.some(k => l[k])) && s.id !== 'm-constable') I[D.cap] = 1;
  const bend = () => head.position.set(NECK[0], NECK[1] - f.nod * .03, NECK[2] + f.nod * .02); // the neck goes forward with it, inside the collar
  const bows = !(l.brim || l.santa || l.helmet || l.prop); // a drawn hat stays where it is
  // The eyes stay on the way ahead while the back sways and turns under them.
  if (bows) head.updateMatrix = function () { const was = Q0.copy(this.quaternion), q = Q1.copy(u.hips.quaternion).multiply(u.torso.quaternion).invert(), a = 2 * Math.acos(min(1, abs(q.w))); if (a > .001) this.quaternion.premultiply(Q2.identity().slerp(q, min(.7, .3 / a))); THREE.Object3D.prototype.updateMatrix.call(this); this.quaternion.copy(was); };
  const part = o.onBeforeRender, v = new THREE.Vector3(); o.onBeforeRender = (r, sc, camera) => {
    const t = now(), dt = min(.1, t - f.at); f.at = t; const d = v.setFromMatrixPosition(o.matrixWorld).distanceTo(camera.getWorldPosition(W)) * camera.fov / 45; f.level = d < 7 ? 0 : d < 20 ? 1 : 2; part(); if (!I || d > 16) return;
    // The eyes close now and then and look about, and the mouth follows the voice.
    const led = t - f.said < .3; f.next -= dt; if (f.next < -.14) f.next = 1.6 + Math.random() * 3.6; const shut = led ? f.blink : f.next < 0; I[D.blink] += ((shut ? 1 : .2 + f.nod * .7) - I[D.blink]) * min(1, dt * 34); const m = led ? f.talk : 0; I[D.open] = m * .62; I[D.round] = m * .3 * (.5 + .5 * sin(t * 7 + f.seed)); I[D.brow] = m * .35 * max(0, sin(t * 1.9 + f.seed)); I[D.smile] = .12 + .1 * sin(t * .3 + f.seed); I[D.look] = clamp(sin(t * .41 + f.seed) * 1.4, -.5, .5) * (f.nod > .1 ? .12 : .5);
    if (!f.still) { f.turn += (((sin(t * .33 + f.seed) * .16 + m * .05) * (1 - min(1, f.nod * 3))) - f.turn) * min(1, dt * 3); head.rotation.set(sin(t * .53 + f.seed * 2) * .03 + m * .04 + f.nod, f.turn, 0); bend(); } else if (bows) { head.rotation.x = f.nod; bend(); }
  };
  u.torso.add(head); u.body.geometry = u.shapes.bare; if (p.scale.x > .85 && ageOf(l) === 'old') { u.aged = true; const h = hashOf(l); if (!l.fine && !l.hold && !l.prop && !l.legless && h % 5 < 2) giveStick(p); } if (!s.suit) return f;
  // The scanned body moves on the same joints. Only what is worn over the clothes is left of the drawn one.
  const extra = l.prop === 'doctor' ? null : u.shapes.extra, rest = extra ?? u.shapes.none, S = limber(p), parts = f.parts = []; u.body.geometry = rest; if (!extra) u.body.castShadow = false;
  const at = (q, o) => { const at = l => () => { const [a, n] = q.levels[Math.min(2, f.level + l)]; q.g.setDrawRange(a, n); }, part = at(0); o.castShadow = o.receiveShadow = true; o.onBeforeShadow = at(1); o.onBeforeRender = part; return o; };
  for (const { q, mat, near } of s.suit.list) { const o = at(q, new THREE.SkinnedMesh(q.g, mat)); o.bind(S, new THREE.Matrix4()); o.boundingSphere = u.shapes.whole.boundingSphere; if (!mat.alphaTest) o.customDepthMaterial = deep.skin; if (near) o.castShadow = false; p.add(o); parts.push(o); }
  if (s.suit.hands && u.hands) u.hands.forEach((h, i) => { const k = s.suit.hands[i], swap = (m, q) => { const o = at(q, new THREE.Mesh(q.g, s.suit.mat)); o.visible = true; m.isMesh ? (m.geometry = q.g, m.material = s.suit.mat, m.onBeforeRender = o.onBeforeRender, m.onBeforeShadow = o.onBeforeShadow) : m.add(o); }; swap(h.open, k.open); h.grips.forEach((g, n) => swap(g, k.grips[n] ?? k.grips[0])); });
  return f;
}
const W = new THREE.Vector3(), Q0 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
// Shapes the face that somebody wears, at once.
export function reshape(p, shapes) { const f = p.userData.face; if (!f?.plain) return false; shape(f.plain, shapes, f.main.geometry); return true; }
// Called for every figure that is drawn. The first time it asks for its head.
export function wanted(p, renderer, scene, camera) {
  if (broken > 6 || p.userData.face !== undefined || !camera.isPerspectiveCamera) return; if (performance.now() - T0 < 1500 || document.body.dataset.screen === 'loading') return; const d = W.setFromMatrixPosition(p.matrixWorld).distanceTo(camera.position); if (d > 45) return;
  ctx = { renderer, scene, camera, target: renderer.getRenderTarget() }; ask(p);
}
// The same before somebody is seen, so that no drawn head shows in between. Says whether it can be done, then the promise is false if nothing came.
export const prepare = p => ctx && broken <= 6 && p.userData.face === undefined ? ask(p) : null;
function ask(p) {
  p.userData.face = null; waiting.add(p); const child = p.scale.x < .8;
  return Promise.all([set(p.userData.look, child), dress(p.userData.look, child, p).catch(e => { console.info('Clothes did not arrive, the drawn ones stay:', e.message); return null; })]).then(([s, suit]) => { queue.push([p, { ...s, suit }]); if (!busy) { busy = true; requestAnimationFrame(work); } return true; }, e => { broken++; console.info('A face did not arrive, the drawn one stays:', e.message); return false; }).finally(() => waiting.delete(p));
}
// A few in every picture, so nothing stutters.
function work() { for (let n = 0; n < 3 && queue.length; n++) { const [p, s] = queue.shift(); wear(p, s); } if (queue.length) requestAnimationFrame(work); else busy = false; }
