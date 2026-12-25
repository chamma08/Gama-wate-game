// Where vehicles stand: beside houses and shops, on the verge, and in a few painted bays. Also finding a free place.
import { M } from './builder.js';

// x, z: the middle. n bays of long by wide metres. turn: the way a parked vehicle faces. nose: bays side by side instead of in a row.
// mark: a real car park with lines and a board. Everywhere else people simply leave their vehicles, never quite straight.
const E = Math.PI / 2, W = -Math.PI / 2;
export const LOTS = [
  { key: 'wadiya', x: -23, z: 118, n: 6, long: 6, wide: 3, turn: Math.PI, nose: true }, { key: 'beach', x: -7, z: 116.9, n: 1, long: 12, wide: 3.2, turn: E },
  { key: 'station', mark: true, x: 9, z: -116.3, n: 3, long: 5, wide: 2.2, turn: E }, { key: 'fish', x: -94, z: 103.8, n: 3, long: 6.6, wide: 2.2, turn: E }, { key: 'hotel', mark: true, x: 10.4, z: 103.8, n: 2, long: 6, wide: 2.2, turn: E },
  { key: 'light', x: 75.4, z: 103.8, n: 1, long: 7.4, wide: 2.2, turn: E }, { key: 'tea', x: -33, z: 59.8, n: 2, long: 3.6, wide: 2.2, turn: E }, { key: 'west', x: -75, z: 59.8, n: 1, long: 6.6, wide: 2.2, turn: E },
  { key: 'wedding', x: 54, z: 59.8, n: 2, long: 6.4, wide: 2.2, turn: E }, { key: 'hospital', mark: true, x: 78, z: -72.2, n: 2, long: 5.8, wide: 2.2, turn: E }, { key: 'clinic', x: 98, z: -72.2, n: 1, long: 6, wide: 2.2, turn: E },
  { key: 'farm', x: 57, z: 15.8, n: 1, long: 6, wide: 2.2, turn: E }, { key: 'school', x: 42, z: -28.2, n: 3, long: 4.4, wide: 2.2, turn: E }, { key: 'cricket', x: -88, z: -28.2, n: 3, long: 4.6, wide: 2.2, turn: E }, { key: 'temple', x: -88, z: -72.2, n: 2, long: 5.4, wide: 2.2, turn: E },
  { key: 'house1', x: -50.5, z: -72.2, n: 1, long: 5.4, wide: 2.2, turn: E }, { key: 'house2', x: 47, z: -72.2, n: 1, long: 4, wide: 2.2, turn: E }, { key: 'house3', x: 82, z: 59.8, n: 1, long: 5.4, wide: 2.2, turn: E }, { key: 'house4', x: 40, z: 103.8, n: 1, long: 3.4, wide: 2.2, turn: E }, { key: 'house5', x: 95, z: -28.2, n: 1, long: 5.4, wide: 2.2, turn: E }, { key: 'shops', x: -8.5, z: -28.2, n: 1, long: 3.6, wide: 2.2, turn: E }, { key: 'market', x: 8, z: 59.8, n: 1, long: 3.4, wide: 2.2, turn: E }, { key: 'police', x: -37.4, z: 15.8, n: 1, long: 6, wide: 2.2, turn: E },
  { key: 'estate', x: -160, z: 27.4, n: 2, long: 4.2, wide: 2.2, turn: W }, { key: 'field', x: -150, z: -60.4, n: 1, long: 6, wide: 2.2, turn: W }, { key: 'lake', x: 162, z: -27.2, n: 3, long: 4.4, wide: 2.2, turn: E },
];
export const BAYS = [];
for (const l of LOTS) {
  const step = l.nose ? l.wide : l.long, across = l.n * step; l.w = across; l.d = l.nose ? l.long : l.wide; l.x0 = l.x - across / 2; l.x1 = l.x + across / 2; l.z0 = l.z - l.d / 2; l.z1 = l.z + l.d / 2;
  l.town = Math.abs(l.x) < 112 && l.z < 105; l.y = l.town ? .165 : .02; l.bays = Array.from({ length: l.n }, (_, i) => { const k = l.mark ? 0 : Math.sin(l.x * 3.7 + l.z + i * 2.3); return { lot: l, x: l.x0 + step * (i + .5) + k * .22, z: l.z + Math.sin(k * 5) * .08, h: l.turn + k * (l.nose ? .1 : .055), long: l.long, wide: l.wide }; }); BAYS.push(...l.bays);
}
export const lotAt = (x, z, m = 0) => LOTS.find(l => x > l.x0 - m && x < l.x1 + m && z > l.z0 - m && z < l.z1 + m);
export const bayOf = (key, i = 0) => LOTS.find(l => l.key === key).bays[i];

// A few have tar, white lines, a kerb stone at the head of each bay and one blue board. The rest is ground worn bare by wheels.
export function paintLots(b, sign, post, id) {
  const o = { shade: 0 }, line = { shade: 0, m: M.plain }, white = '#efeade';
  for (const l of LOTS) {
    if (!l.mark) { if (!l.town) for (const k of l.bays) { b.box(k.x, l.y - .055, k.z, k.long * (l.nose ? .55 : 1), .06, l.nose ? k.long * .95 : k.wide * .95, '#a98f68', o).box(k.x + .3, l.y - .053, k.z - .15, k.long * (l.nose ? .36 : .8), .06, l.nose ? k.long * .7 : k.wide * .6, '#9a815c', o); } continue; }
    const south = l.turn === W || l.z > 112, side = south ? 1 : -1, y = l.y; b.box(l.x, y - .06, l.z, l.w + .3, .06, l.d + .1, '#4f4d50', o);
    if (l.town || l.z < 110) { const z = l.z - side * (l.d / 2 + .16); b.box(l.x, -.02, z, l.w + .3, y - .02, .26, '#8b8780', { shade: 0, rx: 0 }); }
    if (l.nose) { for (let i = 0; i <= l.n; i++) b.box(l.x0 + i * l.wide, y, l.z, .1, .008, l.d - .3, white, line); for (const k of l.bays) b.round(k.x, y, l.z1 - .5, 1.7, .13, .2, .04, '#d9d4c6', { m: M.matte }); }
    else { for (let i = 0; i <= l.n; i++) b.box(l.x0 + i * l.long + (i ? i === l.n ? -.05 : 0 : .05), y, l.z, .1, .008, l.d, white, line); b.box(l.x, y, l.z + side * (l.d / 2 - .06), l.w, .008, .1, white, line); }
    const px = l.x0 - .5, pz = l.z + side * (l.d / 2 - .1); b.cyl(px, y - .1, pz, .045, 2.75, '#8d9296', { seg: 8 }).box(px, y + 2.08, pz, 1.94, .5, .05, '#1d4f9e', o); post(px, pz, .12); sign(id, px, y + 2.33, pz - side * .03, 1.9, south ? Math.PI : 0);
  }
}

const touching = (a, b, room = .15) => { const s = Math.sin(a.h), c = Math.cos(a.h), S = Math.sin(b.h), C = Math.cos(b.h); return a.circles.some(k => b.circles.some(j => Math.hypot(a.x + s * k - b.x - S * j, a.z + c * k - b.z - C * j) < a.r + b.r + room)); };
const length = v => 2 * (Math.max(...v.circles) + v.r);
export function freeBay(v, fleet, { lot, x = v.x, z = v.z } = {}) {
  const fits = BAYS.filter(k => k.long >= length(v) - .2 && k.wide >= v.r * 2 - .1 && !fleet.some(o => o !== v && touching({ ...k, circles: v.circles, r: v.r }, o))), far = k => Math.hypot(k.x - x, k.z - z) + (k.long - length(v)) * .5;
  return fits.filter(k => k.lot.key === lot).sort((a, b) => far(a) - far(b))[0] ?? fits.sort((a, b) => far(a) - far(b))[0];
}
// Put a vehicle in a free bay, near where it is or in the named lot.
export function park(v, fleet, lot, at = {}) { const k = freeBay(v, fleet, { lot, ...at }); if (k) v.reset(k.x, k.z, k.h); return k; }
// Set a vehicle down somewhere. Whatever stood there is moved to a free bay, so nothing is ever parked inside something else.
export function setDown(v, fleet, x, z, h) { v.reset(x, z, h); for (const o of fleet) if (o !== v && touching(v, o)) park(o, fleet); }
