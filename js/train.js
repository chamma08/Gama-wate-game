// The coast line train: a hood-nosed diesel and red carriages with open windows and doors. Every model faces +z, and y = 0 is the top of the rails.
import * as THREE from 'three';
import { Builder, M, gloss, bake, shared, still, settled } from './builder.js';
import { Labels } from './labels.js';
import { person, pose, driverLook } from './models.js';
import { tinted } from './machines.js';

const dark = { m: M.matte }, chrome = { m: M.chrome }, light = { m: M.light }, flat = { m: M.matte, shade: 0 }, STEEL = '#b9bec1', FRAME = '#2a2725', DUST = '#5b483a';
const P = () => new Builder(M.paint), thing = b => b.mesh({ material: gloss });
export const RAIL = .36, GAUGE = .84; // height of the rail head above the ground, and half the distance between the rails
const COACH = 16.4, PITCH = 17.3, LOCO = 14.4, COUNT = 5, FLOOR = 1.16, W = 1.42, R = .46, RED = '#7c1d1b', BLUE = '#1b4a78';
// Inside walls glow softly at night, as if the lamps in the ceiling were lighting them.
const inner = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .02, emissive: '#ffcf8a', emissiveIntensity: 0 });

// A long tube with a cross-section of [x, y] points, drawn on both sides. look(j, z) gives [colour, surface] or null for an opening.
function tube(b, lining, section, stops, look, wall = .045) {
  const c = new THREE.Color(), n = section.length, normal = section.slice(1).map(([x, y], j) => { const dx = x - section[j][0], dy = y - section[j][1], l = Math.hypot(dx, dy); return [dy / l, -dx / l]; });
  const soft = (j, k) => { const q = normal[k]; if (!q || normal[j][0] * q[0] + normal[j][1] * q[1] < .75) return normal[j]; const x = normal[j][0] + q[0], y = normal[j][1] + q[1], l = Math.hypot(x, y); return [x / l, y / l]; };
  const quad = (to, pts, nn, col, kind) => { for (const i of [0, 1, 2, 0, 2, 3]) { to.p.push(...pts[i]); to.n.push(...nn[i]); to.c.push(...col[i]); to.k.push(kind); } }, tone = (hex, k) => { c.set(hex); return [c.r * k, c.g * k, c.b * k]; };
  for (let i = 0; i < stops.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    const z0 = stops[i], z1 = stops[i + 1], got = look(j, (z0 + z1) / 2); if (!got) continue; const [hex, kind, under] = got, [x0, y0] = section[j], [x1, y1] = section[j + 1], a = soft(j, j - 1), d = soft(j, j + 1), lo = tone(under ?? hex, under ? 1 : .94), hi = tone(hex, 1);
    for (const s of [1, -1]) { const v = [[s * x0, y0, z0], [s * x1, y1, z0], [s * x1, y1, z1], [s * x0, y0, z1]], m = [[s * a[0], a[1], 0], [s * d[0], d[1], 0], [s * d[0], d[1], 0], [s * a[0], a[1], 0]], k = [lo, hi, hi, lo]; s > 0 ? quad(b, v, m, k, kind) : quad(b, [...v].reverse(), [...m].reverse(), [...k].reverse(), kind);
      if (lining) { const q = v.map((p, i) => [p[0] - m[i][0] * wall, p[1] - m[i][1] * wall, p[2]]), o = m.map(p => [-p[0], -p[1], 0]), t = tone(y0 > 2.9 ? '#e6e0cf' : '#cfd3bd', 1), T = [t, t, t, t]; s > 0 ? quad(lining, [...q].reverse(), [...o].reverse(), T, 0) : quad(lining, q, o, T, 0); } }
  }
}
// A flat wall across the end, with a hole for a door. dir: which way it faces.
function end(b, section, z, dir, color, kind, hole) {
  const s = new THREE.Shape(), half = section.map(p => [...p]); s.moveTo(half[0][0], half[0][1]); for (const [x, y] of half.slice(1)) s.lineTo(x, y); for (const [x, y] of half.reverse()) s.lineTo(-x, y);
  if (hole) { const [w, y0, y1] = hole, h = new THREE.Path(); h.moveTo(-w, y0); h.lineTo(-w, y1); h.lineTo(w, y1); h.lineTo(w, y0); s.holes.push(h); }
  const g = new THREE.ShapeGeometry(s).toNonIndexed(); if (dir < 0) g.rotateY(Math.PI); b.add(g, color, 0, 0, z, 1, 1, 1, { shade: 0, m: kind });
}

// A coil spring, drawn as a core with a few turns round it.
const spring = (b, x, y, z, r, h) => { b.cyl(x, y, z, r * .7, h, '#2b2724', { seg: 6, ...flat }); for (let i = 0; i < 3; i++) b.cyl(x, y + h * (.08 + i * .32), z, r, h * .16, '#5b544e', { seg: 8, ...dark }); };
// A bogie: side frames, axle boxes on coil springs, brake blocks. axles: where they sit along it.
function bogie(b, z, axles) {
  const e = Math.max(...axles) + .5; b.low = true;
  for (const s of [-1, 1]) {
    b.round(s * 1.06, .5, z, .12, .2, e * 2 - .5, .03, FRAME, dark).box(s * 1.06, .34, z, .14, .16, .9, FRAME, dark).round(s * 1.1, .3, z, .16, .09, 1.1, .03, '#38322e', dark);
    for (const k of [-.26, 0, .26]) spring(b, s * 1.12, .39, z + k, .085, .2);
    for (const a of axles) { b.round(s * 1.08, R - .15, z + a, .2, .3, .32, .04, '#3a3531', dark).cyl(s * 1.17, R, z + a, .1, .05 * s, '#6b655f', { ...dark, rz: -Math.PI / 2, seg: 10 }); for (const q of [-.23, .23]) spring(b, s * 1.12, .47, z + a + q, .06, .16); for (const q of [-1, 1]) b.box(s * GAUGE, R - .16, z + a + q * (R + .06), .1, .3, .06, '#4a3a30', dark); }
  }
  b.box(0, .44, z, 2.0, .18, .4, FRAME, dark); for (const s of [-1, 1]) b.box(0, .42, z + s * (e - .2), 2.1, .12, .1, FRAME, dark); b.low = false;
}
// Two flanged wheels on their axle, the treads polished by the rails.
function axle() {
  const b = new Builder(M.matte), side = { rz: -Math.PI / 2 };
  for (const s of [-1, 1]) { const rim = [[.1, .05], [.13, .02], [.34, .02], [.37, .06], [R, .06], [R, -.055], [R + .028, -.06], [R + .028, -.085], [.36, -.085], [.34, -.03], [.13, -.03], [.1, -.06]], g = new THREE.LatheGeometry(rim.map(p => new THREE.Vector2(...p)), 24).rotateZ(-Math.PI / 2 * s).toNonIndexed(); g.computeVertexNormals(); b.add(g, '#6a5143', s * GAUGE, 0, 0, 1, 1, 1, { shade: 0, m: M.matte }); b.cyl(s * GAUGE - .058, 0, 0, R + .003, .114, '#aeb2b4', { ...side, ...chrome, seg: 24, shade: 0 }); b.cyl(s * (GAUGE + .062) - (s < 0 ? .004 : 0), 0, 0, .365, .004, '#5c463a', { ...side, seg: 24, ...flat }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; b.cyl(s * (GAUGE + .068) - (s < 0 ? .004 : 0), Math.sin(a) * .24, Math.cos(a) * .24, .042, .004, '#17130f', { ...side, seg: 7, ...flat }); } }
  b.cyl(-1.12, 0, 0, .075, 2.24, '#4d423a', { ...side, seg: 10 }); return b.geometry();
}
// The hook, buffers and hoses at one end.
function coupling(b, z, dir, y = .86) { b.low = true; for (const s of [-1, 1]) { b.cyl(s * .88, y, z, .09, .34, '#2c2a29', { rx: dir * Math.PI / 2, seg: 10, ...dark }).cyl(s * .88, y, z + dir * .34, .2, .04, '#55504b', { rx: dir * Math.PI / 2, seg: 18, ...dark }); b.rod([s * .42, y - .06, z], [s * .42, y - .42, z + dir * .2], .024, '#191818', flat).rod([s * .42, y - .42, z + dir * .2], [s * .3, y - .36, z + dir * .4], .024, '#191818', flat); } b.box(0, y - .07, z + dir * .2, .1, .14, .42, '#44403c', dark).ring(0, y - .1, z + dir * .4, .07, .022, '#44403c', dark); b.low = false; }

// People in their seats, simple because only their heads and shoulders show at the windows.
function sitters(places, mix) {
  const b = new Builder(M.plain); b.low = true; const tops = ['#d9d2c0', '#a84a63', '#50669e', '#3d7a6d', '#c79a2e', '#a8432c', '#ece6d6', '#6d4a7c'], skins = ['#8b5a3c', '#a56e49', '#74492f'];
  places.forEach(([x, y, z], i) => { const k = i * 7 + mix * 5, top = tops[k % 8], skin = skins[k % 3], woman = k % 5 < 2, hair = k % 7 === 3 ? '#b9b4ac' : '#17120f'; b.at(x, y, z, Math.sin(k * 3.1) * .7 + (k % 4 === 1 ? Math.PI : 0), () => {
    b.ball(0, .27, 0, .175, .32, .12, top, { m: M.cloth }).ball(0, .47, 0, .215, .09, .105, top, { m: M.cloth }).cyl(0, .5, .005, .05, .12, skin, { seg: 7, m: M.skin }).ball(0, .72, .012, .088, .118, .103, skin, { m: M.skin }).ball(0, .757, -.018, .096, .1, .106, hair, { m: M.hair }).ball(0, .71, .115, .016, .024, .02, skin, { m: M.skin }); if (woman) b.ball(0, .67, -.12, .055, .07, .05, hair, { m: M.hair });
    for (const s of [-1, 1]) b.rod([s * .2, .45, 0], [s * .24, .2, .06], .043, top, { m: M.cloth }).rod([s * .24, .2, .06], [s * .1, .1, .27], .034, skin, { m: M.skin }).rod([s * .09, .04, .02], [s * .1, .04, .4], .07, k % 2 ? '#2f3a4b' : '#5a4636', { m: M.cloth }); }); });
  return b.mesh({ material: gloss });
}

const SIDE = [[1.34, .8], [1.4, .9], [W, 1.04], [W, 1.72], [W, 1.8], [W, 1.94], [W - .005, 2.76], [W - .012, 2.9], [W - .035, 3.06], [W - .1, 3.22], [1.17, 3.38], [.9, 3.52], [.55, 3.62], [.25, 3.66], [0, 3.67]], DOORS = [-7.28, 7.28], HOLE = .44, PANES = Array.from({ length: 9 }, (_, i) => -5.6 + i * 1.4), PANE = .47;
// mix picks who sits where and how the shutters stand, so that no two carriages look the same.
function coach(mix, last) {
  const b = P(), glass = P(), lining = new Builder(M.plain), L = new Labels(), H = COACH / 2, rnd = i => Math.abs(Math.sin((i + 1) * 12.9898 + mix * 78.233) * 43758.5453) % 1, near = (z, list, w) => list.some(p => Math.abs(z - p) < w);
  const stops = [-H, H, ...DOORS.flatMap(d => [d - HOLE, d + HOLE]), ...PANES.flatMap(d => [d - PANE, d + PANE])].sort((a, c) => a - c);
  tube(b, lining, SIDE, stops, (j, z) => { if (near(z, DOORS, HOLE) && j >= 1 && j < 8) return null; if (j === 5 && near(z, PANES, PANE)) return null; if (j > 8) return ['#8f918c', M.matte, j === 9 ? '#6f6a62' : null]; if (j === 3) return ['#d8a92c', M.paint]; return [RED, M.paint, j < 2 ? DUST : j === 2 ? '#64201b' : null]; });
  for (const s of [-1, 1]) { end(b, SIDE, s * H, s, RED, M.paint, [.4, FLOOR, 3.02]); end(lining, SIDE, s * (H - .05), -s, '#cfd3bd', 0, [.4, FLOOR, 3.02]);
    // Bellows between carriages, corner steps up to the roof, and the lamps on the last one.
    b.low = true; if (!(last && s < 0)) for (let i = 0; i < 4; i++) { const o = i % 2 ? .02 : 0, z = s * (H + .06 + i * .11); for (const q of [-1, 1]) b.box(q * (.5 - o), FLOOR - .06, z, .12, 1.98, .1, i % 2 ? '#141414' : '#262523', flat); b.box(0, 3.0 - o, z, 1.12, .12, .1, i % 2 ? '#141414' : '#262523', flat).box(0, FLOOR - .1, z, 1.0, .06, .1, '#4a4845', dark); }
    else { b.box(0, FLOOR, -H + .03, .8, 1.86, .04, '#5f1614').round(0, 2.1, -H - .005, .5, .6, .03, .02, '#20282b', { m: M.glass }); for (const q of [-1, 1]) b.cyl(q * 1.12, 2.0, -H, .1, .05, '#222', { rx: -Math.PI / 2, seg: 14, ...dark }).ball(q * 1.12, 2.0, -H - .05, .075, .075, .03, '#d01a12', light); }
    for (let i = 0; i < 7; i++) b.rod([.86, 1.2 + i * .33, s * (H + .05)], [1.2, 1.2 + i * .33, s * (H + .05)], .013, '#3a3836', dark); coupling(b, s * H, s); b.low = false; }
  // Under the floor: sole bars, battery boxes, brake cylinder, air tanks and pipes
  b.box(0, .78, 0, 2.5, .12, COACH - .1, FRAME, dark).box(0, FLOOR - .08, 0, W * 2 - .1, .08, COACH - .12, '#4d4138', dark); for (const s of [-1, 1]) b.box(s * 1.28, .66, 0, .08, .2, COACH - .2, FRAME, dark).round(s * .98, .3, .9 * s, .62, .44, 1.5, .04, '#3a3734', dark).rod([s * .6, .56, -7.6], [s * .6, .56, 7.6], .025, '#3a3734', dark); b.low = true; for (const z of [-1.7, -2.5]) b.cyl(-.5, .5, z, .17, 1.1, '#46413c', { rz: -Math.PI / 2, seg: 14, ...dark }); b.cyl(.2, .5, 2.3, .22, .8, '#46413c', { rx: Math.PI / 2, seg: 14, ...dark }); for (const z of [-5.6, 5.6]) bogie(b, z, [-1.2, 1.2]);
  // Doorways: the door swung back inside, long handles to hang on, and steps
  b.low = true; for (const d of DOORS) for (const s of [-1, 1]) { for (const q of [-1, 1]) b.rod([s * (W + .055), 1.35, d + q * (HOLE + .07)], [s * (W + .055), 2.7, d + q * (HOLE + .07)], .017, STEEL, chrome); const f = Math.sign(d); b.box(s * (W - .46), FLOOR, d + f * (HOLE + .03), .84, 1.84, .035, '#6a1a18').box(s * (W - .46), 2.05, d + f * (HOLE + .008), .5, .62, .012, '#22292c', { m: M.glass }); for (const y of [.36, .66, .94]) b.box(s * (W - .06), y, d, .26, .035, HOLE * 1.8, '#3b3835', dark); for (const q of [-1, 1]) b.box(s * (W - .1), .36, d + q * HOLE * .9, .16, .6, .03, '#3b3835', dark); b.box(s * (W - .02), FLOOR - .02, d, .08, .03, HOLE * 2, '#8d9193', chrome); }
  // Windows: a frame, a sill, and in some a sash or a slatted shutter let down
  PANES.forEach((z, i) => { for (const s of [-1, 1]) { const x = s * (W + .004), k = rnd(i * 2 + (s > 0 ? 1 : 0)); b.box(x, 1.915, z, .05, .035, PANE * 2 + .08, '#c9ccca', chrome).box(x - s * .006, 2.75, z, .04, .03, PANE * 2 + .06, '#5f1614'); for (const q of [-1, 1]) b.box(x - s * .004, 1.94, z + q * PANE, .035, .82, .03, '#5f1614'); b.box(s * (W - .03), 2.33, z, .022, .026, PANE * 2, '#b9bdbd', chrome); if (k < .22) for (let q = 0; q < 9; q++) b.box(s * (W - .035), 2.36 + q * .044, z, .03, .012, PANE * 2 - .02, '#7d5a3c', { ...dark, rz: s * .5 }); else if (k < .8) glass.box(s * (W - .03), k < .45 ? 1.95 : 2.35, z, .008, k < .45 ? .8 : .41, PANE * 2 - .02, '#1c262b'); } });
  // Gutters, roof seams and vents, a water tank over each end
  for (const s of [-1, 1]) b.box(s * (W - .02), 3.05, 0, .05, .03, COACH - .04, '#5c5a55', dark); for (let z = -7; z <= 7; z += 2) b.box(0, 3.668, z, .7, .012, .05, '#7b7d78', dark).box(0, 3.62, z, 1.36, .02, .045, '#7b7d78', dark); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) b.cyl(s * .5, 3.62, -5.2 + i * 2.1, .13, .1, '#6f716c', { seg: 10, ...dark }).cyl(s * .5, 3.72, -5.2 + i * 2.1, .19, .045, '#83857f', { seg: 10, top: .5, ...dark }); for (const s of [-1, 1]) b.round(0, 3.6, s * 7.3, 1.2, .16, .9, .06, '#77736a', dark);
  // Inside: seat backs both ways, luggage racks, poles, straps, lamps and fans
  const B = new Builder(M.plain); B.low = true; B.box(0, FLOOR, 0, W * 2 - .12, .02, COACH - .14, '#6b5f52'); for (const s of [-1, 1]) B.box(0, FLOOR, s * 6.55, W * 2 - .14, 2.05, .05, '#c3c8b0').box(0, FLOOR, s * 6.515, .7, 1.95, .022, '#3c3b36').box(0, FLOOR, s * 6.585, .7, 1.95, .022, '#3c3b36'); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const z = -6.0 + i * 1.4; B.box(s * .86, FLOOR + .4, z + .24, .98, .07, .44, '#2f5c7d').box(s * .86, FLOOR + .4, z, .98, .72, .07, '#2f5c7d').box(s * .86, FLOOR + .4, z - .24, .98, .07, .44, '#2f5c7d').box(s * .4, FLOOR, z, .04, 1.14, .1, '#8f9492'); } for (const s of [-1, 1]) B.box(s * 1.18, 2.86, 0, .4, .02, 12.6, '#9aa09c').box(s * .98, 2.86, 0, .02, .07, 12.6, '#9aa09c'); for (let i = 0; i < 5; i++) { const z = -5 + i * 2.5; b.box(0, 3.5, z, .16, .04, .9, '#fff1cf', light); B.cyl(.0, 3.3, z + 1.2, .02, .22, '#555', { seg: 6 }).cyl(0, 3.28, z + 1.2, .2, .03, '#3c4244', { seg: 12 }); }
  b.low = B.low = false; for (const k of ['p', 'n', 'c', 'k']) for (const q of B[k]) lining[k].push(q);
  for (const s of [-1, 1]) { L.side('railName', 0, s, s * (W + .005), 1.4, 0, 2.5, .27).side('railNo', 1 + mix % 3, s, s * (W + .005), 1.4, 4.6, .95, .22).side('railTo', 0, s, s * (W + .012), 2.98, 0, 1.5, .14); for (const d of [-6.3, 6.3]) L.side('railClass', 0, s, s * (W + .005), 1.42, d, .3, .3); }
  // People: most by a window, and the young ones in the doorways, holding on
  const seats = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) for (const q of [-1, 1]) if (rnd(i * 7 + s * 3 + q + 40) < (last ? .3 : .44)) seats.push([s * (rnd(i + s + q * 9) < .7 ? 1.06 : .7), FLOOR + .47, -6.0 + i * 1.4 + .26]);
  const crowd = new THREE.Group(); crowd.add(sitters(seats, mix)); const hang = (d, s, i, out) => { const p = person({ ...driverLook(i), plain: true, moustache: false }); pose(p, 'idle', i * 1.7); const { arms, legs, torso } = p.userData; arms[0].a.rotation.set(-.35, 0, -1.25); arms[0].k.rotation.set(-.9, 0, 0); arms[1].a.rotation.set(-.35, 0, 1.25); arms[1].k.rotation.set(-.9, 0, 0); if (out) { torso.rotation.x = .12; legs[1].a.rotation.x = -.35; legs[1].k.rotation.x = .5; } p.position.set(s * (out ? W - .1 : W - .32), FLOOR + .01, d); p.rotation.set(0, s * Math.PI / 2 + (i % 3 - 1) * .3, 0); crowd.add(p); };
  if (!last) { hang(DOORS[mix % 2], -1, mix, true); hang(DOORS[(mix + 1) % 2], 1, mix + 2, true); if (mix % 2) hang(DOORS[1], -1, mix + 4, false); } const people = bake(crowd, gloss, .022); people.castShadow = false;
  const g = new THREE.Group(); g.add(thing(b), lining.mesh({ material: inner, cast: false }), people, glass.mesh({ material: tinted, cast: false }), L.mesh()); return settled(g);
}

function engine() {
  const b = P(), pane = P(), L = new Labels(), H = LOCO / 2 - .35, D = 1.36, side = { rx: Math.PI / 2 }; // D: the running board
  b.box(0, D - .16, 0, 2.7, .16, H * 2, FRAME, dark).box(0, D - .005, 0, 2.7, .02, H * 2 - .1, '#4a4a47', dark); for (const s of [-1, 1]) b.box(s * 1.35, D - .2, 0, .05, .24, H * 2, '#d8a92c').box(s * .95, D - .4, 0, .1, .26, H * 2 - .4, FRAME, dark);
  // The hoods: rounded shoulders, a short one ahead of the cab and the engine behind it
  const hood = top => [[.86, D], [.86, D + .34], [.86, D + .4], [.86, D + .52], [.86, top - .3], [.8, top - .13], [.64, top - .04], [.3, top], [0, top + .01]], paintOf = j => j === 2 ? ['#d8a92c', M.paint] : j > 4 ? ['#17385a', M.paint] : [BLUE, M.paint, j === 0 ? '#2c3a44' : null];
  for (const [z0, z1, top, dir] of [[4.35, 6.25, 2.78, 1], [-6.35, 2.35, 3.3, -1]]) { const S = hood(top); tube(b, null, S, [z0, z1], paintOf); end(b, S, dir > 0 ? z1 : z0, dir, BLUE, M.paint); }
  b.low = true;
  // Engine room doors with louvres, latches and hinges; the radiator at the back with its fans
  for (const s of [-1, 1]) { const x = s * .862; for (let i = 0; i < 9; i++) { const z = 1.9 - i * .72; if (i < 7) { b.box(x, D + .56, z, .022, 1.02, .66, '#1a4570'); for (let q = 0; q < 6; q++) if (i % 3 !== 1) b.box(x + s * .012, D + 1.02 + q * .085, z, .022, .03, .5, '#102a44', { rz: s * .5 }); b.box(x + s * .016, D + .95, z + .27, .02, .12, .03, STEEL, chrome); for (const y of [.68, 1.42]) b.box(x + s * .014, D + y, z - .31, .02, .07, .04, '#102a44'); } } b.box(x, D + .56, -5.1, .03, 1.1, 1.9, '#14283a', dark); for (let q = 0; q < 12; q++) b.box(x + s * .02, D + .62 + q * .088, -5.1, .03, .028, 1.84, '#3a4b58', { ...dark, rz: s * .5 }); for (const z of [-5.73, -5.1, -4.47]) b.box(x + s * .03, D + .56, z, .02, 1.1, .04, '#1a4570'); for (let i = 0; i < 2; i++) b.box(x, D + .56, 5.0 + i * .7, .022, .72, .6, '#1a4570').box(x + s * .016, D + .85, 5.24 + i * .7, .02, .1, .03, STEEL, chrome); }
  for (const z of [-5.65, -4.6]) { b.cyl(0, 3.29, z, .47, .13, '#26323c', { seg: 22, ...dark }).cyl(0, 3.42, z, .43, .006, '#0f1417', { seg: 22, ...flat }); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI; b.rod([Math.cos(a) * .44, 3.43, z + Math.sin(a) * .44], [-Math.cos(a) * .44, 3.43, z - Math.sin(a) * .44], .011, '#5b666d', dark); } b.ring(0, 3.43, z, .26, .01, '#5b666d', { ...dark, rz: Math.PI / 2 }); }
  b.round(0, 3.28, -1.2, .5, .22, .8, .05, '#2b2a29', dark).box(0, 3.5, -1.2, .3, .02, .6, '#0c0b0b', flat).round(0, 3.28, -3.1, .9, .1, 1.3, .03, '#17385a').cyl(0, 3.28, .8, .3, .1, '#17385a', { seg: 14 });
  // Cab: walls with real windows, a curved roof with a brow, and the driver's desk
  const c0 = 2.35, c1 = 4.35, cw = 1.34, wallAt = (x, z, w, d, y, h, c = BLUE) => b.box(x, y, z, w, h, d, c); for (const s of [-1, 1]) { const x = s * (cw - .03); wallAt(x, 3.35, .06, 2.0, D, .98); wallAt(x, 3.35, .062, 2.0, D + .4, .12, '#d8a92c'); wallAt(x, 3.35, .06, 2.0, 3.2, .26); for (const [z, w] of [[c0 + .06, .12], [3.35, .08], [c1 - .06, .12]]) wallAt(x, z, .06, w, 2.34, .9); for (const z of [2.86, 3.84]) pane.box(x, 2.34, z, .01, .86, .84, '#1c262b'); b.box(s * (cw + .03), 2.3, 3.35, .08, .04, 1.86, '#2a2927', dark); b.rod([s * (cw + .05), D + .2, c0 - .06], [s * (cw + .05), 2.7, c0 - .06], .017, STEEL, chrome); }
  for (const z of [c0 + .03, c1 - .03]) { wallAt(0, z, cw * 2 - .06, .06, D, .98); wallAt(0, z, cw * 2 - .06, .062, D + .4, .12, '#d8a92c'); wallAt(0, z, cw * 2 - .06, .06, 3.2, .3); for (const x of [-cw + .08, -.05, cw - .08]) wallAt(x, z, .12, .06, 2.34, .9); for (const x of [-.66, .6]) { pane.box(x, 2.34, z, 1.12, .86, .01, '#1c262b'); b.rod([x - .2, 2.36, z + (z > 3 ? .05 : -.05)], [x + .1, 2.92, z + (z > 3 ? .05 : -.05)], .009, '#111', flat); } }
  { const S = [[cw + .07, 3.44], [cw + .05, 3.5], [cw - .1, 3.6], [.9, 3.7], [.45, 3.76], [0, 3.77]]; tube(b, null, S, [c0 - .1, c1 + .22], () => ['#8f918c', M.matte, '#6f6a62']); end(b, S, c0 - .1, -1, '#17385a', M.paint); end(b, S, c1 + .22, 1, '#17385a', M.paint); b.box(0, 3.43, 3.41, cw * 2 + .1, .02, 2.3, '#26282a', dark); }
  b.box(0, D, 4.0, 2.4, .86, .4, '#4b5a50', dark).round(-.6, D + .02, 3.0, .5, .9, .5, .08, '#2a2b2d', { m: M.leather }).round(.6, D + .02, 3.0, .5, .9, .5, .08, '#2a2b2d', { m: M.leather }); for (const s of [-1, 1]) b.rod([s * .18, 3.76, 3.7], [s * .18, 3.86, 4.35], .045, STEEL, chrome).cyl(s * .18, 3.86, 4.3, .06, .24, STEEL, { ...side, top: 1.7, seg: 12, ...chrome });
  // Lamps, number boards, hand rails, steps, buffer beams and cow catcher
  for (const [z, s, y] of [[6.25, 1, 2.38], [-6.35, -1, 2.9]]) { b.round(0, y - .15, z + s * .02, .56, .32, .09, .04, '#1c1c1e', dark); for (const q of [-1, 1]) { b.cyl(q * .13, y + .01, z + s * .06, .105, .04, STEEL, { rx: s * Math.PI / 2, seg: 16, ...chrome }).ball(q * .13, y + .01, z + s * .1, .088, .088, .025, '#fff4d4', s > 0 ? light : { m: M.glass }); b.cyl(q * .66, y - .55, z, .075, .05, '#222', { rx: s * Math.PI / 2, seg: 12, ...dark }).ball(q * .66, y - .55, z + s * .05, .06, .06, .022, s > 0 ? '#e8dcc0' : '#d01a12', light); }
    b.box(0, .72, s * (H + .03), 2.72, .6, .09, '#b3231b').round(0, .24, s * (H + .1), 2.3, .34, .08, .03, '#2b2a28', { ...dark, rx: s * .16 }); for (let i = -4; i <= 4; i++) if (i % 2) b.box(i * .29, .73, s * (H + .078), .16, .58, .006, '#f0c02a', { rz: .0 }); coupling(b, s * (H + .07), s, 1.0);
    for (const q of [-1, 1]) { for (const yy of [.42, .72, 1.02]) b.box(q * 1.2, yy, s * (H - .22), .32, .03, .44, '#4a4a47', dark); b.box(q * 1.05, .42, s * (H - .22), .03, .9, .44, FRAME, dark); b.rod([q * 1.32, .8, s * (H + .02)], [q * 1.32, 2.2, s * (H + .02)], .018, '#e8e4d8').rod([q * .5, D, s * (H + .02)], [q * .5, 2.2, s * (H + .02)], .018, '#e8e4d8').rod([q * 1.32, 2.2, s * (H + .02)], [q * .5, 2.2, s * (H + .02)], .018, '#e8e4d8'); } }
  for (const s of [-1, 1]) { for (const [a, z] of [[-6.8, 2.2], [4.5, 6.8]]) { b.rod([s * 1.32, 2.2, a], [s * 1.32, 2.2, z], .018, '#e8e4d8'); const n = Math.round((z - a) / 1.3); for (let i = 0; i <= n; i++) b.rod([s * 1.32, D, a + (z - a) * i / n], [s * 1.32, 2.2, a + (z - a) * i / n], .014, '#e8e4d8'); } }
  // Fuel tank, air tanks, and two bogies of three axles
  b.round(0, .28, 0, 2.3, .78, 2.5, .16, '#2f2c2a', dark); for (const s of [-1, 1]) b.cyl(s * 1.15, 1.02, -1.2, .12, 2.4, '#46413c', { ...side, seg: 12, ...dark }).box(s * 1.16, .62, .6, .03, .16, .3, STEEL, chrome); for (const z of [-4.1, 4.1]) bogie(b, z, [-1.6, 0, 1.6]); b.low = false;
  for (const s of [-1, 1]) { L.side('railNo', 0, s, s * (cw + .003), 2.1, 3.35, 1.15, .27).side('railName', 0, s, s * .89, D + .24, -1.6, 2.6, .2); } L.front('railNo', 0, 0, 2.02, 6.253, .7, .17).back('railNo', 0, 0, 2.42, -6.353, .7, .17);
  const men = new THREE.Group(); [[-.6, 0], [.6, 3]].forEach(([x, i]) => { const p = person({ ...driverLook(i), plain: true }); pose(p, 'sit', i); p.position.set(x, D + .82, 3.05); men.add(p); });
  const g = new THREE.Group(); g.add(thing(b), pane.mesh({ material: tinted, cast: false }), L.mesh(), bake(men, gloss, .02)); return settled(g);
}

// The whole train. It comes through one way and then the other, and stops at the platform each time.
export class Train {
  constructor(scene, z, stop = 36) {
    Object.assign(this, { group: new THREE.Group(), cars: [], x: -330, v: 0, dir: 1, stop, rest: 0, away: 6, halt: null, called: false, time: 0, roll: 0, z, events: [] });
    const a = engine(), kinds = [coach(0), coach(1), coach(2), coach(3), coach(4, true)]; this.cars.push(a, ...kinds); kinds.forEach((c, i) => c.position.z = -(LOCO / 2 + .1 + COACH / 2 + i * PITCH)); this.tail = LOCO / 2 + COUNT * PITCH; for (const c of this.cars) this.group.add(c);
    const at = [-5.7, -4.1, -2.5, 2.5, 4.1, 5.7, ...kinds.flatMap(c => [-6.8, -4.4, 4.4, 6.8].map(q => c.position.z + q))]; this.axles = at; this.wheels = new THREE.InstancedMesh(axle(), gloss, at.length); this.wheels.castShadow = true; this.wheels.frustumCulled = false; this.group.add(this.wheels); this.turn();
    // The headlamp's glare, seen from in front
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 1, 32, 32, 32); f.addColorStop(0, 'rgba(255,246,220,1)'); f.addColorStop(.06, 'rgba(255,240,205,.55)'); f.addColorStop(.2, 'rgba(255,232,185,.16)'); f.addColorStop(.5, 'rgba(255,228,170,.04)'); f.addColorStop(1, 'rgba(255,225,160,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); this.flare = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); this.flare.position.set(0, 2.4, 6.6); this.group.add(this.flare);
    this.group.position.set(this.x, RAIL, z); this.group.rotation.y = Math.PI / 2; scene.add(this.group);
  }
  turn() { const o = this.o ??= new THREE.Object3D(); this.axles.forEach((z, i) => { o.position.set(0, R, z); o.rotation.set(this.roll + i, 0, 0); o.updateMatrix(); this.wheels.setMatrixAt(i, o.matrix); }); this.wheels.instanceMatrix.needsUpdate = true; }
  // Held in place by a film, or running again with null.
  hold(x) { const was = this.halt; this.halt = x; if (x != null) { this.dir = 1; this.away = 0; if (was == null || Math.abs(x - this.x) > 12) { this.x = x; this.v = 0; } } else if (was != null) { this.v = 0; this.rest = Math.abs(this.x - this.stop) < 4 ? 9 : 0; this.done = this.x >= this.stop - 4; this.called = true; if (this.x < -200) this.x = -330; } }
  // How far somebody is from the nearest part of it.
  far(x, z) { const a = this.x + this.dir * LOCO / 2, b = this.x - this.dir * this.tail, lo = Math.min(a, b), hi = Math.max(a, b); return Math.hypot(Math.max(0, lo - x, x - hi), z - this.z); }
  update(dt, t, who) {
    this.events.length = 0; const was = this.x, stop = this.stop * this.dir;
    if (this.halt != null) this.x = this.halt;
    else if (this.away > 0) { if ((this.away -= dt) <= 0) { this.dir = this.next ?? 1; this.next = -this.dir; this.x = -330 * this.dir; this.v = 17; this.done = this.called = false; } }
    else {
      const left = (stop - this.x) * this.dir; if (!this.done && !this.called && left < 190) { this.called = true; this.events.push('horn'); }
      if (this.rest > 0) { this.v = 0; if ((this.rest -= dt) <= 0) { this.done = true; this.events.push('horn', 'off'); } }
      else if (!this.done) { const safe = Math.sqrt(2 * .72 * Math.max(0, left)); this.v = Math.min(17, safe, this.v + .5 * dt); if (left < .06 || this.v < .05 && left < 2) { this.v = 0; this.rest = 17; this.events.push('brake'); } }
      else this.v = Math.min(17, this.v + (this.v < 5 ? .55 : .42) * dt);
      this.x += this.v * this.dir * dt; if (this.x * this.dir > 440) this.away = 38;
    }
    const go = this.away > 0 ? 0 : (this.x - was) * this.dir; if (this.halt != null) this.v = Math.abs(go) > 9 ? 0 : THREE.MathUtils.lerp(this.v, Math.max(0, go / Math.max(dt, .001)), .3); this.pulling = this.halt == null && this.done && !(this.rest > 0) && this.v < 16;
    const g = this.group, gap = Math.abs(go) > 9 ? 0 : go; g.visible = !(this.away > 0) && this.far(who.x, who.z) < 330; g.position.x = this.x; g.rotation.y = this.dir * Math.PI / 2; if (!g.visible) return;
    if (gap) { this.roll += gap / R; this.turn(); } this.time += dt * (.3 + this.v * .16); const s = Math.min(1, this.v / 14); this.cars.forEach((c, i) => { const far = Math.abs(this.x + this.dir * c.position.z - who.x) + Math.abs(this.z - who.z) > 190; c.children[2].visible = i ? !far : true; c.rotation.z = Math.sin(this.time * 1.9 + i * 1.7) * .0065 * s; c.position.y = Math.sin(this.time * 3.1 + i * 2.3) * .012 * s; });
    const n = shared.night.value; inner.emissiveIntensity = n * .42; this.flare.material.opacity = .12 + .5 * n; this.flare.scale.setScalar(1.2 + 3 * n);
    // Wheels over the joints between rails, a pair of beats for every bogie
    const J = 13; for (const a of this.axles) { const p = this.x * this.dir + a; if (Math.floor(p / J) !== Math.floor((p - gap) / J)) this.events.push('beat'); }
  }
  get stack() { return [this.x - this.dir * 1.2, RAIL + 3.6, this.z]; }
}

// Ballast, sleepers and rails, from one end of the map to the other.
export function railway(b, z, to = 350) {
  const s = new THREE.Shape(); s.moveTo(-2.9, -.12); s.lineTo(-1.75, .15); s.lineTo(1.75, .15); s.lineTo(2.9, -.12); const bed = new THREE.ExtrudeGeometry(s, { depth: to * 2, bevelEnabled: false, steps: 24 }).translate(0, 0, -to).rotateY(Math.PI / 2).toNonIndexed(); bed.computeVertexNormals(); b.add(bed, '#86827c', 0, 0, z, 1, 1, 1, { shade: 0, m: M.sand });
  const o = { shade: 0, m: M.plain }; for (let x = -230, i = 0; x < 230; x += .78, i++) b.box(x, .1, z + ((i * 7) % 5 - 2) * .02, .24, .11, 2.7, ['#5a4232', '#4e3a2d', '#66503f'][i % 3], { shade: 0, m: M.wood });
  for (const q of [-1, 1]) b.box(0, .2, z + q * GAUGE, to * 2, .025, .15, '#5d4333', o).box(0, .22, z + q * GAUGE, to * 2, .1, .035, '#5a3c2c', o).box(0, .315, z + q * GAUGE, to * 2, .045, .075, '#a9adb0', o);
}
// The platform behind the station, with a roof, benches and people waiting.
export function platform(b, scene, z) {
  const face = z + W + .2, back = z + 6.05, mid = (face + back) / 2, top = RAIL + .72, X = 40; b.box(0, -.1, mid, X * 2, top + .1, back - face, '#b7a78c').box(0, top, face + .3, X * 2, .035, .6, '#cdbfa5', { shade: 0 }).box(0, top + .012, face + .78, X * 2, .03, .12, '#f2e6b4', { shade: 0, m: M.plain }); for (const s of [-1, 1]) b.gable(s * X, -.1, mid, .01, .01, .01, '#b7a78c');
  for (let x = -24; x <= 24; x += 6) { b.box(x, top, mid + .5, .14, 3.2, .14, '#2f5c7d', { m: M.plain }); b.rod([x, 3.5, mid + .5], [x, 4.28, face + .7], .04, '#2f5c7d', { m: M.plain }); } b.box(0, 4.3, mid + .3, 54, .07, 4.1, '#7c1f24', { rx: -.07 });
  for (const x of [-20, -14, 14, 20, 30, -30]) { b.box(x, top + .4, back - .75, 1.8, .06, .42, '#8a6238').box(x, top + .5, back - .52, 1.8, .42, .05, '#8a6238'); for (const s of [-.75, .75]) b.box(x + s, top, back - .72, .07, .42, .4, '#5a4030'); }
  for (let x = -X; x <= X; x += 2.5) if (Math.abs(x) > 13.5) b.box(x, top, back - .06, .1, 1.0, .1, '#fff6e0'); for (const s of [-1, 1]) for (const y of [.45, .85]) b.box(s * (X + 13.5) / 2, top + y, back - .06, X - 13.5, .08, .05, '#fff6e0');
  const g = new THREE.Group(); [[-29.7, 'sit', 2], [-19.6, 'sit', 7], [-20.5, 'sit', 4], [14.3, 'sit', 9], [-16, 'idle', 5], [-25, 'idle', 1], [9, 'idle', 8], [24.5, 'idle', 3], [31, 'talk', 10], [32.1, 'talk', 6]].forEach(([x, how, i]) => { const p = person({ ...driverLook(i), female: i % 3 === 1, moustache: false, plain: true }); pose(p, how, i * 2.1); const sit = how === 'sit'; p.position.set(x, sit ? top + .47 : top, sit ? back - .74 : face + 1.6 + (i % 3) * .5); p.rotation.y = i === 10 ? Math.PI / 2 : i === 6 ? -Math.PI / 2 : Math.PI + (i % 3 - 1) * .2; g.add(p); }); scene.add(settled(still(bake(g))));
}
