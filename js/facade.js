// What people have added to their walls over the years: grilles, pipes, cables, coolers, tanks, dishes and painted adverts.
// It keeps its own dice, so the town itself is laid out as before.
import * as THREE from 'three';
import { painted } from './lod.js';
import { M, random } from './builder.js';

const r = random(4021), R = (a, b) => a + r() * (b - a), any = l => l[Math.floor(r() * l.length)], P = { m: M.plain }, T = { m: M.tin }, W = { m: M.wood }, METAL = '#8d9498', RUST = '#6e5a4c';
const CURTAIN = ['#c9b48a', '#a85a4a', '#6f8fa8', '#d9cfb8', '#7a9a6a', '#b98aa0'], BARS = ['#e9e4d6', '#3a3c3f', '#5b4a3c', '#2f5a52'];

// A window in a wall that faces +z: frame, sill, curtain, bars and a small roof against the rain.
export function pane(b, x, y, z, w = 1.05, h = 1.05, { hood = r() < .45, bars = any(BARS), curtain = any(CURTAIN) } = {}) {
  b.box(x, y, z, w + .22, h + .22, .07, '#efe6d2', P).box(x, y + .11, z + .02, w, h, .06, '#2d4a55'); b.box(x, y - .05, z + .06, w + .34, .06, .2, '#cfc6b2', P);
  const k = R(.16, .34) * w; for (const s of [-1, 1]) b.box(x + s * (w / 2 - k / 2), y + .13, z + .035, k, h - .06, .052, curtain, P); b.box(x, y + .11, z + .05, .045, h, .05, '#efe6d2', P); b.box(x, y + .11 + h * .62, z + .05, w, .04, .05, '#efe6d2', P);
  for (let i = 1; i < 6; i++) b.box(x - w / 2 + w * i / 6, y + .11, z + .1, .014, h, .014, bars, P); for (const t of [.28, .74]) b.box(x, y + .11 + h * t, z + .1, w, .014, .014, bars, P);
  if (hood) { b.box(x, y + h + .32, z + .26, w + .5, .05, .58, any(['#9a4a30', '#8a8f92', '#4f6f5a']), { ...T, rx: .3 }); for (const s of [-1, 1]) b.rod([x + s * w * .5, y + h + .08, z + .03], [x + s * w * .5, y + h + .28, z + .46], .012, METAL, P); }
}
export const cooler = (b, x, y, z) => { b.round(x, y, z + .2, .82, .56, .32, .03, '#e4e2da', P).cyl(x - .14, y + .28, z + .355, .21, .012, '#2b2d2f', { ...P, rx: Math.PI / 2, seg: 16 }); for (let i = 0; i < 4; i++) b.box(x - .14, y + .1 + i * .11, z + .368, .4, .01, .006, '#c9c7be', P); b.box(x + .28, y + .06, z + .362, .14, .44, .006, '#d2d0c6', P); for (const s of [-1, 1]) b.box(x + s * .3, y - .05, z + .18, .05, .05, .36, RUST, P); b.rod([x + .42, y + .1, z + .12], [x + .5, y - 1.3, z + .05], .015, '#e4e2da', P); };
export const pipe = (b, x, y0, y1, z, c = '#b9b4a6') => { b.cyl(x, y0, z + .06, .045, y1 - y0, c, { ...P, seg: 8 }); for (let y = y0 + .5; y < y1; y += 1.3) b.box(x, y, z + .04, .13, .05, .09, METAL, P); b.box(x, y1 - .06, z + .06, .2, .14, .16, c, P); };
export const meter = (b, x, y, z) => { b.round(x, y, z + .05, .2, .28, .1, .02, '#3f4346', P).cyl(x, y + .17, z + .1, .06, .012, '#dfe6e6', { ...P, rx: Math.PI / 2, seg: 14 }).rod([x, y + .28, z + .03], [x, y + 1.5, z + .03], .012, '#1c1c1e', P); };
export const door = (b, x, y, z, c = any(['#6a3a22', '#3f5a4a', '#4a5a72', '#7a4a34'])) => { b.box(x, y, z, 1.16, 2.18, .07, '#e2d8c2', P).box(x, y, z + .03, .94, 2.06, .07, c, W); for (const [q, h] of [[.18, .7], [1.06, .82]]) for (const s of [-1, 1]) b.box(x + s * .22, y + q, z + .05, .34, h, .07, `#${new THREE.Color(c).multiplyScalar(.72).getHexString()}`, W); b.ball(x + .38, y + 1.0, z + .1, .03, .03, .03, '#c9a24a', P); };
const dish = (b, x, y, z, turn) => { b.rod([x, y, z], [x, y + .7, z], .025, METAL, P).lathe(x, y + .75, z, [[.02, 0], [.22, .05], [.36, .16], [.37, .17], [.22, .07], [.001, .02]], '#c9c9c2', { ...P, rx: 1, ry: turn }).rod([x, y + .78, z], [x + Math.sin(turn) * .34, y + 1.02, z + Math.cos(turn) * .34], .01, METAL, P); };
const tank = (b, x, y, z) => { b.box(x, y, z, 1.3, .5, 1.3, '#a9a294').cyl(x, y + .5, z, .55, 1.05, '#23262a', { ...P, seg: 18 }).cyl(x, y + 1.55, z, .55, .16, '#23262a', { ...P, top: .4, seg: 18 }); for (let i = 1; i < 4; i++) b.cyl(x, y + .5 + i * .26, z, .565, .03, '#2f3338', { ...P, seg: 18 }); };
const washing = (b, x0, x1, y, z) => { b.rod([x0, y, z], [x1, y - .06, z], .008, '#d8d2c2', P); for (let x = x0 + .35; x < x1 - .3; x += R(.55, .8)) { const h = R(.5, .85); b.box(x, y - .05 - h, z, R(.36, .5), h, .015, any(['#e9e4d6', '#b3305a', '#2f6fb3', '#d99a2b', '#4f7a5a', '#7a4a8a', '#c94f38']), P); } };

// A row of five shops, in its own space: fronts to +z, 30 m long. heights and doors as built. pic(x, y, z, turn, width) hangs an advert.
export function dressRow(b, list, pic) {
  const keep = b.low; b.low = true;
  list.forEach(({ m, h, tall, shut }, i) => {
    const back = shut ? -3.9 : -4, B = f => b.at(m, 0, back, Math.PI, f); // the yard side
    B(() => { door(b, 1.5, .02, 0); pane(b, -1.3, 1.15, 0, 1, .95); pipe(b, 2.78, 0, h, 0); if (r() < .6) meter(b, .45, 1.5, 0); if (r() < .5) cooler(b, -1.2, 2.72, 0); if (tall) { pane(b, -1.4, 4.3, 0); pane(b, 1.3, 4.3, 0); if (r() < .7) washing(b, -2.4, 2.5, 5.9, .7); } b.box(1.5, 2.5, .35, 1.7, .05, .8, '#8a8f92', { ...T, rx: .2 }); });
    if (tall) { const z = 4; if (r() < .65) cooler(b, m, 4.2, z); b.box(m, 6.02, z + .3, 5.2, .09, .62, '#d9ceb6'); pipe(b, m + 2.85, 3.9, h, z); for (const s of [-1, 1]) for (let q = 1; q < 6; q++) b.box(m + s * 1.4 - .55 + 1.1 * q / 6, 4.64, z + .11, .014, 1.08, .014, '#3a3c3f', P); }
    if (r() < .5) tank(b, m + R(-1.4, 1.4), h + .25, -2.2); if (r() < .5) dish(b, m + R(-2, 2), h + .25, R(-1, 2), R(-1, 1)); if (r() < .6) b.rod([m + 2.2, h + .2, 1.5], [m + 2.2, h + 2.6, 1.5], .02, METAL, P).rod([m + 1.6, h + 2.4, 1.5], [m + 2.8, h + 2.4, 1.5], .012, METAL, P).rod([m + 1.8, h + 2.15, 1.5], [m + 2.6, h + 2.15, 1.5], .012, METAL, P);
    for (const z of [-3.9, 3.95]) b.box(m, h + .25, z, 6, .42, .14, '#d9ceb6'); // a low wall round the flat roof
    b.box(m - 2.55, 2.0, 4.12, .1, .24, .1, '#3f4346', P); b.ball(m, 2.5, 4.9, .07, .09, .07, '#ffe2a0', { m: M.lamp });
  });
  for (const s of [-1, 1]) { const e = list[s < 0 ? 0 : 4], y = Math.min(1.5, e.h - 2.75); b.at(s * 14.98, 0, 0, s * Math.PI / 2, () => { pipe(b, s * 3.3, 0, e.h, 0); if (e.tall) { pane(b, -1.4, 4.4, 0); pane(b, 1.4, 4.4, 0); cooler(b, 0, 4.5, 0); } }); pic(s * 14.98, y + .1, -.2, s * Math.PI / 2, 4.6); }
  b.low = keep;
}

// A house in its own space: porch to +z. w and d as built, h is the height of the walls.
export function dressHouse(b, w, d, h) {
  const f = d / 2 - .78, back = -d / 2, y = .3, mid = -.4, keep = b.low; b.low = true;
  door(b, 0, y, f + .02); b.box(0, y, f + .5, 1, .03, .55, any(['#7a4a2a', '#5a6a4a', '#8a3a30']), P).ball(0, y + 2.45, f + .16, .09, .11, .09, '#ffe2a0', { m: M.lamp }); for (const s of [-1, 1]) { const x = s * w * .3; for (let q = 1; q < 6; q++) b.box(x - .55 + 1.1 * q / 6, 1.34, f + .1, .014, 1.08, .014, '#3a3c3f', P); for (const t of [.3, .75]) b.box(x, 1.32 + 1.1 * t, f + .1, 1.1, .014, .014, '#3a3c3f', P); b.box(x, 1.13, f + .06, 1.44, .06, .2, '#cfc6b2', P); for (const q of [-1, 1]) b.box(x + q * .42, 1.35, f + .045, .24, 1.02, .05, any(CURTAIN), P); }
  for (const s of [-1, 1]) b.at(s * w / 2, 0, mid, s * Math.PI / 2, () => { const q = (d - .8) / 2; pane(b, -q * .5, 1.25, 0); if (r() < .75) pane(b, q * .5, 1.25, 0); if (s > 0) { meter(b, q - .5, 1.5, 0); if (r() < .4) cooler(b, 0, 2.05, 0); } pipe(b, -q + .12, 0, h + .1, 0, '#9aa0a2'); });
  b.at(0, 0, back, Math.PI, () => { door(b, -w * .28, y, 0); pane(b, w * .05, 1.3, 0, .9, .8); pane(b, w * .33, 1.25, 0); b.box(-w * .28, 2.62, .5, 1.9, .05, 1.1, '#8a8f92', { ...T, rx: .16 }); for (const s of [-1, 1]) b.rod([-w * .28 + s * .8, 2.5, .95], [-w * .28 + s * .8, 0, .95], .03, METAL, P); });
  // Porch: a gutter, pots, a cane chair or two, slippers by the door
  b.rod([-w / 2 - .6, h + .1, d / 2 + 1.35], [w / 2 + .6, h + .1, d / 2 + 1.35], .05, '#b9b4a6', P); for (const s of [-1, 1]) { const x = s * (w / 2 - .7), z = d / 2 + .5; b.lathe(x, y, z, [[.1, 0], [.19, .06], [.21, .26], [.24, .29], [.2, .29], [.001, .26]], any(['#a4552f', '#e2ddd0', '#4f6f7a']), { m: M.matte }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .12 + r() * .16; b.rod([x, y + .28, z], [x + Math.cos(a) * q, y + .5 + r() * .4, z + Math.sin(a) * q], .012, '#4a6a34', P).ball(x + Math.cos(a) * q, y + .55 + r() * .4, z + Math.sin(a) * q, .09, .05, .07, any(['#4f7a35', '#5d8a3f', '#44692e']), P); } if (r() < .5) b.ball(x, y + .95, z, .06, .06, .06, any(['#c2385a', '#e2a52c', '#e9e4d6']), P); }
  if (r() < .7) { const x = any([-1, 1]) * w * .2, z = f + .75; b.box(x, y + .38, z, .5, .05, .5, '#b48a52', W).box(x, y + .43, z - .24, .5, .55, .04, '#b48a52', { ...W, rx: -.12 }); for (const i of [-.21, .21]) { for (const j of [-.21, .21]) b.box(x + i, y, z + j, .045, .4, .045, '#8a6238', W); b.box(x + i, y + .62, z, .05, .04, .5, '#8a6238', W); } }
  for (const s of [-.08, .08]) b.box(.75 + s, y, f + .45, .1, .02, .24, any(['#2b4c73', '#8a2f2a']), P); if (r() < .35) dish(b, -w * .3, h + .9, d * .2, .4); b.low = keep;
}

// The sides of the hotel that look at the streets, in its own space: middle of the building on the ground, 26 m wide, 9 m deep, three floors of 3.4 m.
export function dressHotel(b) {
  const keep = b.low, H = 3.4, trim = '#e98d72', pale = '#f3e6cb', q = { m: M.plaster }, no = { hood: false }; b.low = true;
  const band = (w, d0) => { b.box(0, 0, d0 + .04, w + .2, .7, .1, '#b9977c', q); for (const y of [H, H * 2]) b.box(0, y - .04, d0 + .07, w + .16, .2, .18, trim, q).box(0, y - .1, d0 + .04, w + .1, .06, .1, pale, q); b.box(0, 10.0, d0 + .06, w + .16, .4, .14, pale, q); for (const s of [-1, 1]) b.box(s * (w / 2 - .2), .7, d0 + .03, .5, 9.3, .1, pale, q); };
  // A small balcony: slab, rail with turned bars, a door with louvres and a lamp
  const balcony = (x, y, w = 2.5) => { b.box(x, y, .55, w, .14, 1.12, pale, q).box(x, y - .1, .3, w * .8, .1, .5, trim, q); b.box(x, y + 1.0, 1.05, w, .06, .09, '#fffaf0', q); for (const s of [-1, 1]) b.box(x + s * (w / 2 - .04), y + 1.0, .55, .08, .06, 1.05, '#fffaf0', q).box(x + s * (w / 2 - .05), y + .14, 1.05, .1, .88, .1, '#fffaf0', q); const n = Math.round(w / .17); for (let i = 1; i < n; i++) b.cyl(x - w / 2 + w * i / n, y + .14, 1.05, .022, .87, '#4b5357', { ...P, seg: 6 }); for (const s of [-1, 1]) for (let i = 1; i < 6; i++) b.cyl(x + s * (w / 2 - .05), y + .14, .06 + i * .17, .022, .87, '#4b5357', { ...P, seg: 6 });
    b.box(x, y + .14, .02, 1.5, 2.24, .08, '#efe6d2', P).box(x, y + .16, .05, 1.3, 2.12, .06, '#2d4a55'); for (const s of [-1, 1]) { b.box(x + s * .68, y + .16, .1, .05, 2.12, .06, '#5a3a26', W).box(x + s * .02, y + .16, .1, .05, 2.12, .06, '#5a3a26', W); for (const v of [0, .95, 2.06]) b.box(x + s * .34, y + .16 + v, .1, .66, .07, .06, '#5a3a26', W); b.box(x + s * .4, y + .3, .062, .34, 1.9, .05, any(CURTAIN), P); } b.ball(x + .95, y + 1.95, .12, .07, .1, .07, '#ffe2a0', { m: M.lamp }); if (r() < .6) b.lathe(x - w / 2 + .28, y + .14, .8, [[.08, 0], [.13, .05], [.16, .22], [.13, .22], [.001, .2]], '#a4552f', { m: M.matte }); if (r() < .5) b.box(x + .35, y + .72, 1.09, .5, .6, .03, any(['#e9e4d6', '#b3305a', '#2f6fb3', '#d99a2b', '#4f7a5a']), { m: M.cloth }); };
  // The back, to the street in the north: stairs in the middle behind pierced blocks, corridors and bathrooms on both sides, the kitchen below
  b.at(0, 0, -4.5, Math.PI, () => { band(26, 0);
    b.box(0, 2.9, .05, 2.9, 7.0, .12, pale, q); for (let i = 0; i < 6; i++) for (let j = 0; j < 16; j++) { const X = -1.05 + i * .42, Y = 3.2 + j * .4; b.box(X, Y, .1, .3, .28, .05, '#3a3631', { ...P, shade: 0 }).box(X, Y + .115, .13, .3, .05, .04, '#e6d8bb', { ...P, shade: 0 }).box(X - .025, Y, .13, .05, .28, .04, '#e6d8bb', { ...P, shade: 0 }); }
    for (const f of [1, 2]) for (const x of [-10.9, -5.6, 5.6, 10.9]) pane(b, x, f * H + 1.0, 0, 1.25, 1.35, no); for (const f of [1, 2]) for (const x of [-8.25, 8.25]) balcony(x, f * H + .12);
    for (const x of [-3.2, 3.2]) for (const f of [1, 2]) { b.box(x, f * H + 1.7, 0, .8, .6, .07, '#efe6d2', P).box(x, f * H + 1.74, .02, .62, .5, .06, '#2d4a55'); for (let k = 0; k < 4; k++) b.box(x, f * H + 1.77 + k * .12, .07, .62, .07, .02, '#c9d2d0', { ...P, rx: .6 }); }
    door(b, 0, .02, .02, '#3f5a4a'); b.box(0, 2.42, .6, 2.6, .1, 1.25, pale, q); for (const s of [-1, 1]) b.rod([s * 1.1, 2.5, 1.1], [s * 1.1, 3.2, .1], .02, METAL, P); b.box(0, 0, .55, 2, .12, 1, '#b7a78c');
    for (const x of [-9.6, -6.2, 6.2, 9.6]) pane(b, x, 1.15, 0, 1.5, 1.3, { hood: true }); door(b, 3.4, .02, .02, '#7a4a34'); b.round(-3.3, 1.3, .16, 1.1, .8, .3, .03, '#9aa0a2', P); for (let k = 0; k < 6; k++) b.box(-3.3, 1.4 + k * .11, .32, .9, .05, .02, '#6f7678', { ...P, rx: .5 }); b.box(-3.3, 2.1, .16, .5, 1.1, .34, '#8d9498', P);
    for (const [x, y] of [[-12.0, 4.0], [-6.9, 7.4], [6.95, 4.0], [12.0, 7.4]]) cooler(b, x, y, 0); for (const x of [-12.55, -4.35, 4.35, 12.55]) pipe(b, x, 0, 10.2, .02); meter(b, 1.35, 1.5, .02); meter(b, 1.65, 1.5, .02);
    b.box(-1.9, 0, .4, .6, .95, .62, '#3d6b4c', P).box(-1.9, .95, .4, .64, .06, .66, '#2f5440', P).box(-2.65, 0, .4, .6, .95, .62, '#2f5f8a', P).box(-2.65, .95, .4, .64, .06, .66, '#244a6c', P); });
  // The two ends
  for (const s of [-1, 1]) b.at(s * 13, 0, 0, s * Math.PI / 2, () => { band(9, 0); for (const f of [1, 2]) { balcony(0, f * H + .12, 2.7); for (const x of [-2.9, 2.9]) pane(b, x, f * H + 1.0, 0, 1.0, 1.3, no); } for (const x of [-2.6, 2.6]) pane(b, x, 1.1, 0, 1.4, 1.4, { hood: true }); cooler(b, 0, 2.3, 0); pipe(b, -4.05, 0, 10.2, .02); });
  // The sea side: frames, handrails and thin walls between the rooms
  b.at(0, 0, 4.5, 0, () => { for (let f = 0; f < 3; f++) { for (let k = -11; k <= 11; k += 3.6) { const y = .34 + f * H; b.box(k, y, -.02, 2.4, 2.4, .06, '#efe6d2', P); for (const v of [-1.06, 0, 1.06]) b.box(k + v, y + .08, .07, .07, 2.2, .06, '#5a3a26', W); b.box(k, y + 2.2, .07, 2.2, .08, .06, '#5a3a26', W); for (const v of [-.86, .86]) b.box(k + v, y + .12, .055, .3, 2.1, .02, any(CURTAIN), P); if (f && k < 10) b.box(k + 1.8, f * H + .1, .7, .1, 2.6, 1.7, pale, q); } if (f) for (let x = -12.6; x <= 12.7; x += 1.05) b.cyl(x, f * H + .8, 1.35, .02, .28, '#8d9498', { ...P, seg: 6 }); if (f) b.rod([-12.9, f * H + 1.1, 1.35], [12.9, f * H + 1.1, 1.35], .035, '#8d9498', P); } });
  for (const x of [-8, -3, 6]) tank(b, x, 10.74, -1.5); b.box(9.4, 10.74, -1.2, 3, 2.1, 3, '#fff1dc').box(9.4, 12.84, -1.2, 3.4, .16, 3.4, trim, q); b.low = keep;
}

// The adverts themselves: made-up village brands, painted by hand and faded by the sun.
const ADS = [['සඳ තේ', 'රසයි සුවඳයි', '#b3201a', '#f6e3b0', 'cup'], ['රන් බිස්කට්', 'තේ එකට හොඳම යාළුවා', '#e2a21f', '#5a1b12', 'biscuit'], ['වෙරළ සබන්', 'දවසම පිරිසිදුයි', '#1c6f8f', '#ffffff', 'wave'], ['ජය පේන්ට්', 'වැස්සට බය නෑ', '#f3ead6', '#1f4585', 'brush'], ['කුරුඳු මැජික්', 'අම්මගේ රස', '#5a2c14', '#f2c14e', 'leaf'], ['සයුර තෙල්', 'පිරිසිදු පොල් තෙල්', '#2f6b45', '#f6efe0', 'nut'], ['ගම වටේ රේඩියෝ', 'හැමදාම ඔයත් එක්ක', '#5b2a68', '#ffd76a', 'radio'], ['දිය බීම', 'හොඳටම සීතලයි', '#e2502f', '#fff6e0', 'bottle']];
export function adverts() {
  const S = 512, H = 256, c = document.createElement('canvas'); c.width = S * 2; c.height = H * 4; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineCap = 'round';
  const icon = { cup(q) { g.beginPath(); g.moveTo(-60, -20); g.quadraticCurveTo(-50, 58, 0, 58); g.quadraticCurveTo(50, 58, 60, -20); g.fill(); g.lineWidth = 12; g.beginPath(); g.arc(66, 8, 22, -1.4, 1.6); g.stroke(); g.lineWidth = 7; for (const x of [-22, 6, 32]) { g.beginPath(); g.moveTo(x, -36); g.bezierCurveTo(x - 16, -52, x + 16, -62, x, -84); g.stroke(); } }, biscuit() { for (const [x, y, k] of [[-22, 22, 1], [26, -26, .9]]) { g.beginPath(); g.arc(x, y, 50 * k, 0, 7); g.fill(); g.save(); g.fillStyle = '#e2a21f'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(x + Math.cos(i * .8) * 30 * k * (i % 2 ? 1 : .4), y + Math.sin(i * .8) * 30 * k * (i % 2 ? 1 : .4), 4.5, 0, 7); g.fill(); } g.restore(); } }, wave() { g.lineWidth = 14; for (const y of [-34, 6, 46]) { g.beginPath(); for (let x = -70; x <= 70; x += 5) g[x === -70 ? 'moveTo' : 'lineTo'](x, y + Math.sin(x * .07) * 14); g.stroke(); } for (const [x, y, s] of [[-40, -70, 12], [-8, -82, 18], [34, -72, 10]]) { g.lineWidth = 5; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke(); } }, brush() { g.save(); g.rotate(-.6); g.fillRect(-10, -90, 20, 90); g.fillRect(-34, 0, 68, 24); g.fillStyle = '#c4281e'; g.fillRect(-32, 24, 64, 44); g.restore(); }, leaf() { for (const a of [-.8, 0, .8]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 60); g.quadraticCurveTo(-34, 0, 0, -80); g.quadraticCurveTo(34, 0, 0, 60); g.fill(); g.restore(); } }, nut() { g.beginPath(); g.arc(0, 6, 62, 0, 7); g.fill(); g.fillStyle = '#5a3a1c'; for (const [x, y] of [[-16, -16], [16, -16], [0, 8]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); } }, radio() { g.beginPath(); g.roundRect(-78, -34, 156, 96, 14); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(-40, -34); g.lineTo(44, -92); g.stroke(); g.fillStyle = '#5b2a68'; g.beginPath(); g.arc(-34, 14, 28, 0, 7); g.fill(); g.fillRect(12, -12, 50, 16); for (const x of [22, 50]) { g.beginPath(); g.arc(x, 34, 9, 0, 7); g.fill(); } }, bottle() { g.beginPath(); g.moveTo(-13, -92); g.lineTo(13, -92); g.lineTo(14, -44); g.quadraticCurveTo(34, -22, 32, 6); g.lineTo(32, 70); g.lineTo(-32, 70); g.lineTo(-32, 6); g.quadraticCurveTo(-34, -22, -14, -44); g.fill(); g.fillStyle = '#e2502f'; g.fillRect(-32, 8, 64, 30); } };
  ADS.forEach(([name, line, bg, ink, pic], i) => {
    g.save(); g.translate(i % 2 * S, (i >> 1) * H); g.beginPath(); g.rect(0, 0, S, H); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, S, H); g.fillStyle = g.strokeStyle = ink; g.lineWidth = 7; g.strokeRect(12, 12, S - 24, H - 24); g.save(); g.translate(108, 138); icon[pic](); g.restore();
    const fit = (t, y, size, font, w) => { do g.font = `800 ${size -= 2}px ${font}`; while (g.measureText(t).width > w); g.fillText(t, 338, y); }; g.fillStyle = ink; fit(name, 104, 92, '"Gemunu Libre", "Noto Sans Sinhala", sans-serif', 296); fit(line, 186, 40, '"Noto Sans Sinhala", sans-serif', 288);
    for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(${r() < .5 ? '214,202,176' : '60,48,36'},${r() * .16})`; const x = r() * S, y = r() * H; g.fillRect(x, y, 1 + r() * (r() < .2 ? 60 : 7), 1 + r() * (r() < .2 ? 40 : 6)); } for (let k = 0; k < 16; k++) { const x = r() * S, q = g.createLinearGradient(0, 0, 0, H * (.4 + r() * .6)); q.addColorStop(0, `rgba(70,58,42,${.1 + r() * .16})`); q.addColorStop(1, 'rgba(70,58,42,0)'); g.fillStyle = q; g.fillRect(x, 0, 3 + r() * 16, H); } g.restore();
  });
  const t = painted(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: .84, metalness: .02, emissive: '#ffd9a0', emissiveMap: t, emissiveIntensity: 0 });
}
// All of them in one mesh. list: { x, y, z, w, turn }, y is the lower edge.
export function advertMesh(list) {
  const p = [], u = [], n = [], v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); list.forEach((s, k) => { const i = k * 3 % 8, w = s.w / 2, h = s.w / 2, U = i % 2 / 2, V = 1 - (i >> 1) / 4, q = [[-w, 0, U, V - .25], [w, 0, U + .5, V - .25], [w, h, U + .5, V], [-w, h, U, V]]; for (const j of [0, 1, 2, 0, 2, 3]) { v.set(q[j][0], q[j][1], .035).applyAxisAngle(up, s.turn); p.push(v.x + s.x, v.y + s.y, v.z + s.z); u.push(q[j][2], q[j][3]); n.push(Math.sin(s.turn), 0, Math.cos(s.turn)); } });
  const g = new THREE.BufferGeometry(); for (const [k, d, c] of [['position', p, 3], ['uv', u, 2], ['normal', n, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, c)); const m = new THREE.Mesh(g, adverts()); m.receiveShadow = true; return m;
}
// Every street lamp shines as a soft star, seen from far away.
export function halos(list, night) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { night, high: { value: 700 } },
    vertexShader: 'uniform float night, high; varying float a; void main(){ vec4 v=modelViewMatrix*vec4(position,1.); float d=-v.z; a=night*(1.-smoothstep(120.,230.,d)); v.xyz*=1.-.35/max(d,1.); gl_PointSize=a<.01?0.:clamp(1.9*high*projectionMatrix[1][1]/max(d,1.)*.5,7.,170.); gl_Position=projectionMatrix*v; }',
    fragmentShader: 'varying float a; void main(){ vec2 q=gl_PointCoord-.5; float d=length(q)*2., s=max(0.,1.-d), ray=max(0.,1.-abs(q.x)*26.)*max(0.,1.-abs(q.y)*2.2)+max(0.,1.-abs(q.y)*26.)*max(0.,1.-abs(q.x)*2.2); gl_FragColor=vec4(vec3(1.,.70,.36)*(s*s*s*.55+smoothstep(.22,.05,d)*1.5+ray*.18*s)*a,1.); }' })); m.frustumCulled = false; m.renderOrder = 4; m.onBeforeRender = q => { m.material.uniforms.high.value = q.getRenderTarget()?.height ?? 700; }; return m;
}

// The tea stall by the cricket ground (the counter stands at x, z - .55, customers come from -z): shelf, jars, bananas, king coconuts, a crate of bottles, a gas ring, a bench
export function dressStall(b, x, y, z) {
  const wood = { m: M.wood };
  // Roof poles and a shelf on the back posts
  for (const [h, j] of [[2.47, -1], [2.12, 1]]) b.rod([x - 1.75, y + h, z + j * 1.1], [x + 1.75, y + h, z + j * 1.1], .032, '#7d5f40', wood);
  for (const i of [-1.7, 0, 1.7]) b.rod([x + i, y + 2.5, z - 1.12], [x + i, y + 2.13, z + 1.12], .026, '#7d5f40', wood);
  b.box(x, y + 1.25, z + 1.02, 3.3, .035, .28, '#8a5f3a', wood).box(x, y + .55, z + 1.02, 3.3, .035, .28, '#8a5f3a', wood);
  for (let i = 0; i < 6; i++) { const q = x - 1.4 + i * .3, c = ['#d99a3a', '#b5482a', '#e6d3a0', '#7a4a2a', '#c9b04a', '#a8b85a'][i]; b.cyl(q, y + 1.285, z + 1.0, .085, .2, c, { seg: 10 }).cyl(q, y + 1.485, z + 1.0, .088, .035, '#a5271f', { seg: 10 }); }
  for (let i = 0; i < 4; i++) b.box(x + .55 + i * .25, y + 1.285, z + 1.02, .2, .17 + (i % 2) * .07, .16, ['#c9471f', '#2f6b4a', '#e0c25a', '#2b5f8c'][i], { shade: 0 });
  b.rod([x, y + 2.3, z - .3], [x, y + 2.16, z - .3], .007, '#23262b').ball(x, y + 2.12, z - .3, .05, .06, .05, '#fff3d6', { m: M.lamp });
  // Bananas on a string from the front pole
  b.rod([x + 1.35, y + 2.45, z - 1.08], [x + 1.35, y + 1.78, z - 1.08], .008, '#c8b48a'); for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + r * .5; b.ball(x + 1.35 + Math.cos(a) * .075, y + 1.76 - r * .11, z - 1.08 + Math.sin(a) * .075, .024, .075, .024, k % 3 ? '#e3bd35' : '#c9b83c', { seg: 6 }); }
  // King coconuts in a heap beside the counter, a crate of bottles, a gas bottle behind
  for (let i = 0; i < 9; i++) { const u = i < 6; b.ball(x + 1.62 + (u ? i % 3 : (i - 6) * .9 + .25) * .19, y + (u ? .12 : .3), z - .95 + (u ? Math.floor(i / 3) * .2 : .1), .105, .125, .105, i % 4 ? '#d98324' : '#c96f1c', { seg: 9 }); }
  b.box(x - 1.95, y, z - .7, .46, .26, .34, '#a5271f'); for (let i = 0; i < 6; i++) b.cyl(x - 2.09 + (i % 3) * .14, y + .1, z - .78 + Math.floor(i / 3) * .15, .036, .27, '#4a2a16', { seg: 8, top: .5 });
  b.cyl(x - 1.25, y, z + .62, .16, .48, '#2f6f9c', { seg: 14 }).cyl(x - 1.25, y + .48, z + .62, .07, .09, '#23262b', { seg: 8 });
  // A low bench for the customers, out of the way of the counter, and a price board
  b.box(x - 2.75, y + .4, z - .2, .3, .05, 1.5, '#8a5f3a', wood); for (const k of [-.6, .6]) b.box(x - 2.75, y, z - .2 + k, .26, .4, .06, '#6a4527', wood);
  b.box(x - 1.45, y + 1.5, z - 1.13, .5, .62, .025, '#5a4030', wood).box(x - 1.45, y + 1.53, z - 1.146, .44, .56, .012, '#23302a', { shade: 0 }); for (let i = 0; i < 5; i++) b.box(x - 1.52, y + 2.0 - i * .095, z - 1.154, .2 - (i % 3) * .03, .02, .004, '#d8d6c8', { shade: 0 }).box(x - 1.31, y + 2.0 - i * .095, z - 1.154, .07, .02, .004, '#e8cf7a', { shade: 0 });
}
