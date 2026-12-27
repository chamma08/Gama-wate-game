// The village police station: an open front room with a desk, and a cell behind bars.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { wall } from './clinic.js';

// It stands on x -51.6 to -36.4 and z 4.3 to 11.7, with a verandah towards the road. F is the floor.
export const X = -44, F = .185, B = 4.4, FRONT = 11.6, TOP = 3.05, CELLX = -47.2, CELLZ = 8.6, DESK = { x: -41.6, z: 7.6 };
// Where people stand: the officer behind the desk, whoever is spoken to, the way out, and inside the cell.
export const AT = { officer: [-41.6, 6.55, 0], guest: [-41.6, 8.75, Math.PI], out: [-44, 16.4, 0], cell: [-49.4, 6.9, .6], guard: [-45.6, 8.6, -1.9], door: [-44, 12.6] };
export const FLOOR = [{ x0: -52, x1: -36, z0: 4, z1: 14 }], inStation = (x, z) => x > -51.7 && x < -36.3 && z > 4.3 && z < 13.6;

const cream = '#efe9d6', blue = '#2c5f9e', steel = '#9aa2a8', dark = '#30363b', wood = '#8a5f3a';
const L = -51.5, R = -36.5, WINDOWS = [[-49.9, -48.1, 1.05, 2.35], [-39.9, -38.1, 1.05, 2.35]], GATE = [-46.6, -41.4, 0, 2.6];

export function raiseStation(scene, b, solid, post, shades, still) {
  const o = { shade: 0 }, skin = (along, at, from, to, holes) => { wall(b, along, at, from, to, F + 1.15, TOP, .16, cream, holes); wall(b, along, at, from, to, F, F + 1.1, .17, blue, holes); wall(b, along, at, from, to, F + 1.1, F + 1.15, .19, '#f4f1e6', holes); };
  const keep = b.wear; b.wear = { ...keep, [cream]: M.plaster, [blue]: M.plaster, '#f4f1e6': M.plaster }; // lime plaster with an oil-paint foot
  b.box(X, .165, 8, 15.3, .02, 7.4, '#b9beb8', { m: M.slab, shade: 0 }).box(X, .02, 12.7, 15.6, .165, 2.1, '#a9a498', { m: M.slab, shade: 0 }).box(X, TOP, 8, 15.3, .05, 7.4, '#f1f0ea', o).box(X, TOP - .1, 12.6, 15.6, .12, 2.2, '#e8e3d2', o);
  skin('x', B, L, R, []); skin('x', FRONT, L, R, [...WINDOWS, GATE]); skin('z', L, B, FRONT, [[9.4, 10.8, 1.05, 2.35]]); skin('z', R, B, FRONT, [[6.2, 7.6, 1.05, 2.35]]);
  for (const [a, z, y0, y1] of WINDOWS) { for (let k = 0; k <= 6; k++) b.box(a + (z - a) * k / 6, F + y0 - .15, FRONT, .025, y1 - y0, .03, dark, o); b.box((a + z) / 2, F + y0 - .22, FRONT + .04, z - a + .2, .07, .28, '#f4f1e6', o); }
  b.box(X, F + 2.62, FRONT, 5.3, .1, .24, '#f4f1e6', o); for (const x of [-46.65, -41.35]) b.box(x, F, FRONT, .14, 2.65, .24, '#f4f1e6', o);
  // Verandah: pillars, a low wall and a roof of red tiles
  for (const x of [-51.4, -46.7, -41.3, -36.6]) { b.box(x, .16, 13.5, .3, 2.85, .3, cream, o).box(x, .16, 13.5, .36, .9, .36, blue, o); post(x, 13.5, .24); } for (const [x, w] of [[-49.05, 4.4], [-38.95, 4.4]]) { b.box(x, .16, 13.5, w, .62, .14, cream, o).box(x, .78, 13.5, w + .02, .06, .22, '#c9c2ac', o); solid(x, 13.5, w, .16, 1); }
  b.hip(X, TOP + .05, 9.1, 17, 2.1, 11, '#9c4430'); for (const z of [3.7, 14.5]) b.box(X, TOP - .02, z, 17, .16, .07, blue, o); for (const x of [-52.5, -35.5]) b.box(x, TOP - .02, 9.1, .07, .16, 10.9, blue, o);
  // The cell: iron bars with flat rails, a barred gate, a bunk of cement, a high window and what earlier guests left on the wall
  b.low = true; const bar = { m: M.chrome }; for (let x = L + .22; x < CELLX; x += .17) b.rod([x, F, CELLZ], [x, F + 2.5, CELLZ], .0175, steel, bar); for (let z = B + .2; z < CELLZ; z += .17) b.rod([CELLX, F, z], [CELLX, F + 2.5, z], .0175, steel, bar); b.low = false;
  for (const y of [.06, 1.2, 2.5]) b.box((L + CELLX) / 2, F + y, CELLZ, CELLX - L, .05, .05, steel, bar).box(CELLX, F + y, (B + CELLZ) / 2, .05, .05, CELLZ - B, steel, bar); for (const x of [-49.05, -48.02]) b.box(x, F, CELLZ + .035, .055, 2.5, .03, steel, bar); for (const y of [.32, 2.05]) b.box(-49.05, F + y, CELLZ + .06, .1, .14, .03, steel, bar).cyl(-49.09, F + y - .02, CELLZ + .07, .018, .18, steel, { ...bar, seg: 8 });
  b.box(-48.1, F + 1.08, CELLZ + .05, .2, .28, .05, '#5b6064', bar).cyl(-48.08, F + 1.25, CELLZ + .074, .024, .012, '#b99a55', { ...bar, seg: 14, rx: Math.PI / 2 }).box(-48.082, F + 1.2, CELLZ + .076, .008, .045, .004, '#111214', o).rod([-48.15, F + 1.14, CELLZ + .1], [-48.0, F + 1.14, CELLZ + .1], .012, steel, bar); wall(b, 'x', CELLZ, L, CELLX, F + 2.5, TOP, .1, cream, []); wall(b, 'z', CELLX, B, CELLZ, F + 2.5, TOP, .1, cream, []);
  b.round(-50.72, F, 5.9, 1.06, .38, 2.42, .03, '#a39c8c', { m: M.slab, shade: .2 }).round(-50.72, F + .38, 5.93, .88, .075, 2.22, .035, '#5f6b52', { m: M.cloth, shade: .1 }).round(-50.75, F + .45, 5.1, .62, .1, .4, .05, '#c9c6b8', { m: M.cloth }).round(-50.66, F + .452, 6.72, .7, .07, .46, .03, '#7c6048', { m: M.cloth }).round(-50.66, F + .52, 6.72, .69, .03, .45, .014, '#8c6e52', { m: M.cloth });
  for (const k of [-.3, 0, .3]) b.box(-50.72 + k, F + .456, 5.9, .035, .003, 1.3, '#49533f', { m: M.cloth, shade: 0 }); // stripes of the mattress
  b.lathe(-48, F, 5, [[.001, .012], [.11, .01], [.125, .012], [.155, .3], [.165, .305], [.15, .3], [.118, .03], [.001, .03]], '#3f6f8c', { m: 0 }).ring(-48, F + .31, 5, .15, .006, '#8f979b', { rz: Math.PI / 2, m: 0 }).cyl(-49.95, F, 4.78, .055, .16, '#c8ccca', { seg: 14, top: .86, m: 0 }).cyl(-49.95, F + .158, 4.78, .045, .003, '#2b3a42', { seg: 14, m: 0, shade: 0 }); // a bucket and a cup of water
  { const x = L + .1, z = 6.6, y = F + 1.98; b.box(x, y - .06, z, .06, .06, 1.02, '#b8b2a0', o).box(x + .01, y, z, .02, .5, .9, '#2d4a55'); for (let k = -4; k <= 4; k++) b.rod([x + .035, y, z + k * .1], [x + .035, y + .5, z + k * .1], .009, steel, bar); b.box(x, y + .5, z, .06, .06, 1.02, '#b8b2a0', o); for (const s of [-1, 1]) b.box(x, y - .06, z + s * .48, .06, .62, .06, '#b8b2a0', o); }
  for (const [n, z, y] of [[5, 5.55, 1.46], [5, 5.75, 1.45], [3, 5.95, 1.47], [5, 5.6, 1.30], [4, 5.82, 1.30]]) { for (let k = 0; k < Math.min(n, 4); k++) b.box(L + .0975, F + y, z + k * .026, .003, .085, .005, '#6b6457', { shade: 0, m: M.matte, rx: (k % 3 - 1) * .07 }); if (n === 5) b.box(L + .0975, F + y + .04, z + .039, .003, .005, .13, '#6b6457', { shade: 0, m: M.matte, rx: .35 }); } // days counted
  b.box(-49.3, F + .003, 7.9, .26, .004, .26, '#4a4d4f', { m: M.chrome, shade: 0 }); for (let k = -3; k <= 3; k++) b.box(-49.3 + k * .034, F + .006, 7.9, .012, .003, .22, '#0e0f10', o); // the drain
  // The desk with its papers, a telephone, a lamp and a lidded glass of water
  const D = DESK; b.box(D.x, F + .72, D.z, 2.3, .05, .82, wood, { m: M.wood }).box(D.x, F, D.z + .36, 2.2, .72, .05, '#7a5232', { m: M.wood }); for (const s of [-1, 1]) b.box(D.x + s * 1.05, F, D.z, .06, .72, .74, '#7a5232', { m: M.wood });
  b.box(D.x + .1, F + .77, D.z + .02, .42, .05, .3, '#23402f', o).box(D.x - .45, F + .77, D.z + .05, .3, .012, .21, '#f6f4ea', { ry: .2, shade: 0 }).round(D.x - .88, F + .77, D.z - .1, .24, .08, .2, .03, '#1c1c1f').round(D.x - .88, F + .86, D.z - .1, .27, .045, .06, .02, '#1c1c1f').cyl(D.x + .8, F + .77, D.z - .1, .032, .12, '#cfe0e4', { seg: 10 }).cyl(D.x + .8, F + .89, D.z - .1, .036, .012, blue, { seg: 10 }).box(D.x + .45, F + .77, D.z + .3, .5, .09, .04, dark, o);
  b.box(D.x, F + .42, D.z - 1.32, .5, .06, .46, dark, o).box(D.x, F + .5, D.z - 1.54, .5, .55, .05, dark, o).cyl(D.x, F, D.z - 1.32, .03, .42, steel, { seg: 7 });
  // Cupboards, boards on the wall, a bench for those who wait
  for (const [x, c] of [[-37.3, '#6f7f88'], [-38.25, '#78878f']]) { b.box(x, F, 4.9, .86, 1.75, .5, c, o); for (let k = 0; k < 4; k++) b.box(x, F + .1 + k * .42, 5.16, .74, .36, .012, '#87969e', o).box(x, F + .28 + k * .42, 5.175, .16, .02, .02, dark, o); }
  b.box(-43.6, F + 1.35, 4.5, 1.7, 1.05, .04, '#7a5232', o).box(-43.6, F + 1.4, 4.525, 1.6, .95, .01, '#3d6b4c', o); for (const [x, y, w, h, c] of [[-44.1, 1.85, .3, .4, '#f3efe2'], [-43.65, 1.8, .34, .3, '#efe2b4'], [-43.2, 1.88, .3, .38, '#e8eef2'], [-44, 1.46, .36, .28, '#f1d9d2'], [-43.3, 1.44, .4, .28, '#f3efe2']]) b.box(x, F + y, 4.535, w, h, .006, c, o);
  b.box(-40.2, F + 1.3, 4.5, 1.5, 1.1, .03, '#e9e2c6', o).box(-40.35, F + 1.5, 4.52, .7, .6, .006, '#7fae78', o).box(-39.8, F + 1.42, 4.52, .3, .7, .006, '#79b4cf', o); for (let k = 0; k < 4; k++) b.box(-40.2, F + 1.45 + k * .25, 4.527, 1.4, .02, .005, '#d8b04a', o);
  b.cyl(-41.9, F + 2.35, 4.5, .2, .04, '#f6f4ea', { seg: 20, rx: Math.PI / 2 }).box(-41.9, F + 2.35, 4.55, .012, .13, .006, dark, o).box(-41.85, F + 2.35, 4.55, .1, .012, .006, dark, o);
  b.box(-37.1, F + .42, 9.6, .46, .05, 2.6, wood, { m: M.wood }).box(-36.7, F + .66, 9.6, .05, .4, 2.6, wood, { m: M.wood }); for (const z of [8.5, 10.7]) b.box(-37.1, F, z, .4, .42, .08, dark, o);
  for (const [x, z] of [[-49.3, 6.6], [-41.6, 8], [-44, 12.7]]) b.box(x, TOP - .07, z, 1.1, .05, .14, '#fff3d6', { m: M.lamp });
  // A flag of plain blue on a pole, and flower pots by the step
  b.cyl(-53, .16, 14.2, .045, 6.2, '#e9e6dc', { seg: 8 }).box(-52.35, 5.4, 14.2, 1.25, .75, .02, blue, o); post(-53, 14.2, .2); for (const x of [-47.4, -40.6]) { b.cyl(x, F, 14.15, .2, .34, '#b4623a', { seg: 11, top: 1.25 }); for (let i = 0; i < 9; i++) { const a = i * 2.4; b.ball(x + Math.sin(a) * .2, F + .45 + i % 3 * .12, 14.15 + Math.cos(a) * .2, .13, .08, .1, i % 3 ? '#4f8f3a' : '#e0527a'); } }
  solid(X, B, 15.2, .3); solid(L, 8, .3, 7.4); solid(R, 8, .3, 7.4); solid(-49.05, FRONT, 4.95, .3); solid(-38.95, FRONT, 4.95, .3); solid((L + CELLX) / 2, CELLZ, CELLX - L, .16, 2.6); solid(CELLX, (B + CELLZ) / 2, .16, CELLZ - B, 2.6); solid(D.x, D.z, 2.4, .95, .8); solid(-37.8, 4.9, 1.9, .7); solid(-37, 9.6, .7, 2.7, .7);
  b.wear = keep;
  shades.push({ x: X, z: 9.1, w: 8.4, d: 5.4, lo: 2.8, hi: 5 });
  // The board over the steps
  const c = document.createElement('canvas'); c.width = 1024; c.height = 150; const g = c.getContext('2d'); g.fillStyle = '#1f4585'; g.fillRect(0, 0, 1024, 150); g.strokeStyle = '#f6edd8'; g.lineWidth = 7; g.strokeRect(12, 12, 1000, 126); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 84px "Gemunu Libre", "Noto Sans Sinhala", sans-serif'; g.fillText('පොලීසිය', 300, 80); g.font = '700 76px "Gemunu Libre", sans-serif'; g.fillText('POLICE', 742, 80); g.fillRect(508, 34, 4, 82);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(6.2, .91), new THREE.MeshLambertMaterial({ map: t })); m.position.set(X, 3.42, 14.62); m.rotation.x = -.05; scene.add(still(m));
}
