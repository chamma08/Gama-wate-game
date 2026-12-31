// රන්වැල්ල: a 5 x 5 grid of town blocks with villages, a lake and an estate around it.
// x runs east, z runs south, and the sea is to the south.
import { dressRow, dressHouse, dressHotel, advertMesh, halos, pane, door, cooler, pipe } from './facade.js';
import * as THREE from 'three';
import { PHONE, eye, painted } from './lod.js';
import { Palms } from './palms.js';
import { leafy } from './flora.js';
import { air } from './light.js';
import { UNFILM, onFilm } from './film.js';
import { Builder, M, random, pick, paint, paintTwoSided, gloss, shared, bake, still, settled } from './builder.js';
import { CROWD, HERO, person, pose, settle, statue, bus } from './models.js';
import { Train, railway, platform } from './train.js';
import { Board } from './board.js';
import { CardTable } from './cards.js';
import { MENU } from './text.js';
import { hills, pond } from './land.js';
import { Grass } from './grass.js';
import { raise, PAVED } from './clinic.js';
import { raiseStation, FLOOR } from './station.js';
import { raiseBank, BANKED } from './branch.js';
import { raiseWorkshop, SPRAYED } from './workshop.js';
import { paintLots, lotAt } from './parking.js';
import { onPlot, SOLIDS } from './estate.js';
import { Guests } from './guests.js';
import { grounds, deck, JETTY } from './farm.js';
import { room } from './shopfront.js';
import { house as homestead, roof } from './houses.js';
import * as prop from './props.js';

export const LINES = [-110, -66, -22, 22, 66, 110];
export const ROAD = 5, WALK = 1.7;
// Two cross streets are missing: one makes room for the cricket ground, one for the paddy field.
const closed = new Set(['1,1', '4,2']); // "vertical road index, segment index"
export const hasEdge = (a, b, c, d) => {
  if (c < 0 || d < 0 || c > 5 || d > 5) return false;
  return a !== c ? true : !closed.has(`${a},${Math.min(b, d)}`);
};
const mid = i => -88 + 44 * i;
const stop = (key, name, i, j, dx = 0) => ({ key, name, x: mid(i) + dx, z: mid(j) + 22 - 2.6 });
export const WADIYA = { x: -44, z: 125.5 };
// Where the shopkeeper stands: behind the counter of the hut, between the short eats and the glasses.
export const COUNTER = [WADIYA.x - 4.85, WADIYA.z + .14, Math.PI / 2];
// The middle of the cricket pitch, and of the volleyball court. The pitch runs along x, and so does the court.
// The cricket ground lies in the open country behind the houses on the lake road. rx, rz: from the middle to the boundary rope. door: where one walks in, on the south side.
export const PITCH = { x: 176, z: -76, y: .01, end: 8.2, rx: 40, rz: 28, x0: 126, x1: 226, z0: -111, z1: -39.5, get door() { return { x: this.x + 4, z: this.z + this.rz + 2.6 }; } }, COURT = { x: -68, z: 123.6, y: -.04, long: 8, wide: 4.2, net: 2.25 };

export const PLACES = [
  { key: 'station', name: 'දුම්රිය පොළ', x: 0, z: -112.6 },
  stop('temple', 'පන්සල', 0, 0), stop('hospital', 'රෝහල', 4, 0), { key: 'cricket', name: 'ක්‍රිකට් පිටිය', x: 180, z: -24.6, at: PITCH },
  stop('school', 'පාසල', 3, 1), stop('bus', 'බස් නැවතුම', 2, 2), stop('tea', 'තේ කඩේ', 1, 3), stop('wedding', 'මංගල ශාලාව', 3, 3),
  stop('fish', 'මාළු මාකට් එක', 0, 4), stop('hotel', 'වෙරළ හෝටලය', 2, 4), stop('light', 'ප්‍රදීපාගාරය', 4, 4),
  { key: 'wadiya', name: 'වාඩිය', x: -44, z: 112.6, sea: true }, { key: 'lake', name: 'වැව', x: 170, z: -19.4 }, { key: 'estate', name: 'පොල් වත්ත', x: -170, z: 24.4 },
  { key: 'police', name: 'පොලිස් ස්ටේෂන් එක', x: -44, z: 19.4 },
  { key: 'bank', name: 'රන්වැල්ල බැංකුව', x: 88, z: -24.6 },
  { key: 'paint', name: 'තීන්ත මඩුව', x: 40, z: -68.6 },

  stop('park', 'ළමා පිටිය', 0, 1),

];
export const CORNERS = [
  stop('c1', '', 2, 0), stop('c2', '', 1, 0), stop('c3', '', 3, 0), stop('c4', '', 2, 1), stop('c5', '', 4, 1), stop('c6', '', 0, 2), stop('c7', '', 1, 2), stop('c8', '', 3, 2, 4),
  stop('c9', '', 0, 3), stop('c10', '', 2, 3), stop('c11', '', 4, 3), stop('c12', '', 1, 4), stop('c13', '', 3, 4),
];

// Country roads outside the grid, then every road as a graph for the map, the route line and the surface test.
const COUNTRY = [[110, 110, 230, 110], [110, -22, 230, -22], [230, -22, 230, 110], [-230, 110, -110, 110], [-230, 22, -110, 22], [-230, -66, -110, -66], [-230, -66, -230, 22], [-230, 22, -230, 110]];
export const NODES = [], EDGES = [];
{
  const at = (x, z) => { let i = NODES.findIndex(n => n.x === x && n.z === z); if (i < 0) i = NODES.push({ x, z, to: [] }) - 1; return i; };
  const link = (x0, z0, x1, z1, half) => { const a = at(x0, z0), b = at(x1, z1); NODES[a].to.push(b); NODES[b].to.push(a); EDGES.push({ a, b, x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), half }); };
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { if (hasEdge(a, b, a + 1, b)) link(LINES[a], LINES[b], LINES[a + 1], LINES[b], ROAD); if (hasEdge(a, b, a, b + 1)) link(LINES[a], LINES[b], LINES[a], LINES[b + 1], ROAD); }
  for (const c of COUNTRY) link(...c, 4);
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const toEdge = (e, x, z) => { const px = clamp(x, e.x0, e.x1), pz = clamp(z, e.z0, e.z1); return { x: px, z: pz, d: Math.hypot(x - px, z - pz) }; };
const nearestEdge = (x, z) => EDGES.reduce((b, e) => { const p = toEdge(e, x, z); return !b || p.d < b.d ? { ...p, e } : b; }, null);
// Shortest way along the roads, as a list of points.
export function route(from, to) {
  const s = nearestEdge(from.x, from.z), t = nearestEdge(to.x, to.z), gap = (p, n) => Math.abs(p.x - NODES[n].x) + Math.abs(p.z - NODES[n].z);
  if (s.e === t.e) return [{ x: s.x, z: s.z }, { x: t.x, z: t.z }, { x: to.x, z: to.z }];
  const dist = NODES.map(() => Infinity), prev = [], open = new Set(); for (const n of [s.e.a, s.e.b]) { dist[n] = gap(s, n); open.add(n); }
  while (open.size) { let n = -1; for (const k of open) if (n < 0 || dist[k] < dist[n]) n = k; open.delete(n); for (const k of NODES[n].to) { const d = dist[n] + gap(NODES[n], k); if (d < dist[k]) { dist[k] = d; prev[k] = n; open.add(k); } } }
  let n = dist[t.e.a] + gap(t, t.e.a) < dist[t.e.b] + gap(t, t.e.b) ? t.e.a : t.e.b; const path = [{ x: t.x, z: t.z }, { x: to.x, z: to.z }];
  for (; n != null; n = prev[n]) path.unshift({ x: NODES[n].x, z: NODES[n].z }); path.unshift({ x: s.x, z: s.z }); return path;
}

// Takes every shape and draws nothing: whoever is told to draw on it throws the same dice as before.
const MUTE = new Proxy({}, { get: (_, k) => k === 'low' ? false : k === 'at' ? (x, y, z, t, draw) => (draw(MUTE), MUTE) : () => MUTE, set: () => true });
const WALLS = ['#f6d9a0', '#f2b5a0', '#a8d8cf', '#fbf0d6', '#f7c65b', '#9cc3dd', '#e98d72', '#cfe0a4', '#e9b9cf'];
const ROOFS = ['#b4502f', '#a3442b', '#c0623a', '#93402c'], LEAF = ['#4f8f3a', '#5fa044', '#3f7d3a', '#76ad48'];
const SIGNS = [
  ['රන්වැල්ල දුම්රිය පොළ', '#6d1a20', '#f6edd8'], ['රෝහල', '#1d567c', '#ffffff'], ['රන්වැල්ල විදුහල', '#1f4585', '#f5dc8a'], ['බස් නැවතුම', '#e2ab22', '#1c1512'],
  ['තේ කඩේ', '#2b6b4b', '#f6edd8'], ['මංගල ශාලාව', '#9c2f58', '#f6edd8'], ['මාළු මාකට් එක', '#17697a', '#ffffff'], ['වෙරළ හෝටලය', '#f3ead6', '#a3241c'],
  ['තැපැල් කාර්යාලය', '#a3241c', '#f6edd8'], ['බේකරිය', '#d58a2c', '#1c1512'], ['සිරි ස්ටෝර්ස්', '#285f98', '#f5dc8a'], ['ලකී ටේලර්ස්', '#66296f', '#f5e3ee'],
  ['බත් සහ කරි', '#a3241c', '#f5dc8a'], ['ෆෝන් රිපෙයාර්', '#1c1c1f', '#7fd3c6'], ['නිමල් සැලූන්', '#10766c', '#ffffff'], ['කොත්තු කඩේ', '#e2ab22', '#a3241c'],
  ['මුහුදු වාඩිය', '#5b3a22', '#f5dc8a'], ['ගරාජය', '#24262a', '#f2b61b'],
  ...MENU.map(m => [`${m.name}  ${m.cost}/-`, '#1f3b2c', '#f3ecd8']),
  ['P  වාහන නැවතුම', '#1d4f9e', '#ffffff'],
];
// Every shop front: what is sold there, and the boards over the doors. The first shop of a kind takes the first name.
const LOTS = 18 + MENU.length, BOARDS = {
  grocery: [10, ['රන් ස්ටෝර්ස්', '#2e7d5b', '#f5dc8a'], ['කුමාරි ස්ටෝර්ස්', '#a3241c', '#f6edd8']], bakery: [9, ['සුවඳ බේකර්ස්', '#7a3a16', '#ffd75e']], post: [8], garage: [17], tailor: [11, ['චන්දන ටේලර්ස්', '#12407a', '#f3ead6']],
  rice: [12, ['අම්මගේ කෑම', '#2e7d5b', '#ffffff'], ['සිත්මිණි බත් කඩේ', '#e2ab22', '#1c1512']], phone: [13, ['සිග්නල් ෆෝන්', '#12407a', '#7fd3c6']], salon: [14, ['රූ සැලූන්', '#8a2f5c', '#f5e3ee'], ['සුරූපී සැලූන්', '#17697a', '#f5dc8a']], kottu: [15, ['රෑ කොත්තු', '#1c1c1f', '#f2b61b']],
  pharmacy: [['සුව ෆාමසිය', '#f3f5f4', '#1e7a50'], ['ඔසු සල', '#1e7a50', '#ffffff']], hardware: [['ජය හාඩ්වෙයාර්', '#b34a16', '#ffffff'], ['වැඩබිම හාඩ්වෙයාර්', '#24262a', '#f2b61b']], veg: [['නැවුම් එළවළු', '#3f7d3a', '#f5dc8a'], ['පලතුරු කඩේ', '#d9671f', '#ffffff']], books: [['දැනුම පොත්හල', '#1f4585', '#ffffff'], ['අකුරු පොත්හල', '#7c1f3a', '#f6edd8']], gifts: [['තෑගි සහ මල්', '#9c2f58', '#ffe3ee'], ['සිහින තෑගි', '#5b2a68', '#ffd75e']],
  shut: [['රේඩියෝ රිපෙයාර්', '#4a5a5c', '#f3ead6'], ['සපත්තු කඩේ', '#6a3a22', '#f5dc8a'], ['ඡායාරූප ශිල්පී', '#24262a', '#d9d5cc'], ['රන් භාණ්ඩ', '#7a1f2a', '#f0d27a'], ['බයිසිකල් කඩේ', '#2a5a8a', '#ffffff'], ['විදුලි උපකරණ', '#5a5f2a', '#f6edd8'], ['පාට කඩේ', '#8a4a1e', '#ffffff'], ['ඔරලෝසු කඩේ', '#2f4a4f', '#f0d27a']],
};
for (const l of Object.values(BOARDS)) l.forEach((n, i) => { if (Array.isArray(n)) l[i] = SIGNS.push(n) - 1; });
// Row by row, in the order in which the town is built.
const ROW = ['phone rice post grocery salon', 'shut kottu shut gifts shut', 'pharmacy bakery veg tailor shut', 'shut hardware rice shut books', 'grocery salon bakery kottu tailor', 'shut pharmacy shut veg shut', 'rice phone garage salon grocery', 'shut books hardware shut shut', 'shut gifts shut shut shut'].map(r => r.split(' '));
const ROWS = Math.ceil(SIGNS.length / 2 / 4) * 4, CHAMINDA = { skin: 1, top: '#2f7f86', bottom: '#4a3a2c', hair: '#151210' }, SIRI = { skin: 2, top: '#e9e2d0', bottom: '#4a5a3c', hair: '#a9a49a', moustache: true }, BANDU = { skin: 0, top: '#a8432c', bottom: '#2b3542', hair: '#151210', moustache: true };

function signMaterial() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = ROWS * 128;
  const g = c.getContext('2d');
  SIGNS.forEach(([text, bg, ink], i) => {
    const x = i % 2 * 512, y = Math.floor(i / 2) * 128;
    // Weathered painted shopboard base with subtle vertical sun-bleach gradient
    g.fillStyle = bg; g.fillRect(x, y, 512, 128);
    const fade = g.createLinearGradient(0, y, 0, y + 128);
    fade.addColorStop(0, 'rgba(255,250,235,0.14)'); fade.addColorStop(0.55, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,0.18)');
    g.fillStyle = fade; g.fillRect(x, y, 512, 128);
    // Double painted border + corner rivet bolts
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 4; g.strokeRect(x + 4, y + 4, 504, 120);
    g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x + 12, y + 12, 488, 104);
    g.fillStyle = 'rgba(30,24,18,0.45)';
    for (const [bx, by] of [[24, 24], [488, 24], [24, 104], [488, 104]]) { g.beginPath(); g.arc(x + bx, y + by, 3.5, 0, 7); g.fill(); }
    let size = 76; g.textAlign = 'center'; g.textBaseline = 'middle';
    do g.font = `700 ${size -= 2}px "Gemunu Libre", "Noto Sans Sinhala", "Nirmala UI", "Iskoola Pota", sans-serif`; while (g.measureText(text).width > 444);
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillText(text, x + 258, y + 71);
    g.fillStyle = ink; g.fillText(text, x + 256, y + 68);
    // Subtle tropical rain streaks & painted-board dust
    for (let k = 0; k < 72; k++) { g.fillStyle = `rgba(40,26,14,${Math.random() * .09})`; g.fillRect(x + Math.random() * 512, y + Math.random() * 128, 2 + Math.random() * 38, 1 + Math.random() * 5); }
    for (let k = 0; k < 8; k++) { const rx = x + 16 + Math.random() * 480, rg = g.createLinearGradient(0, y, 0, y + 40 + Math.random() * 70); rg.addColorStop(0, 'rgba(28,22,16,0.16)'); rg.addColorStop(1, 'rgba(28,22,16,0)'); g.fillStyle = rg; g.fillRect(rx, y, 2 + Math.random() * 5, 120); }
  });
  const t = painted(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: .62, metalness: .06 });
}

// Posts, net and lines of the beach volleyball court.
function courtside(b) {
  const { x, z, y, long, wide, net } = COURT, o = { m: M.plain, shade: 0 };
  for (const q of [-1, 1]) { b.box(x, y + .005, z + q * wide, long * 2, .012, .06, '#2f6fb3', o).box(x + q * long, y + .005, z, .06, .012, wide * 2, '#2f6fb3', o); const pz = z + q * (wide + .55); b.cyl(x, y, pz, .055, net + .12, '#7a5c43', { seg: 9 }).rod([x, y + net, pz], [x - .02, y, pz + q * 1.1], .008, '#e9e2cf').box(x, y, pz + q * 1.1, .08, .16, .08, '#6a4a32'); b.rod([x, y + net - .92, z + q * wide], [x, y + net + .55, z + q * wide], .012, q > 0 ? '#d8281c' : '#f6efe2'); }
  const w = wide + .5; for (let k = 0; k <= 36; k++) b.box(x, y + net - .86, z - w + k * w / 18, .009, .82, .009, '#d8d2c2', o); for (let k = 0; k <= 6; k++) b.box(x, y + net - .86 + k * .135, z, .009, .009, w * 2, '#d8d2c2', o);
  b.box(x, y + net - .055, z, .03, .07, w * 2, '#f6efe2', o).box(x, y + net - .88, z, .025, .05, w * 2, '#f6efe2', o);
}

export function buildTown(scene, { modest } = {}) {
  const rnd = random(77), R = (a, b) => a + rnd() * (b - a);
  const ads = [], spots = [], lamps = [], still2 = [], boards = {}; let clinic, branch;
  let workshop;
  const boxes = [], shades = [], posts = [], palms = [], rice = [], trees = [], signs = [], flags = new Builder(M.cloth);
  const solid = (x, z, w, d, h = 6) => boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
  const post = (x, z, r) => posts.push({ x, z, r });
  const sign = (id, x, y, z, w, turn = 0) => signs.push({ id, x, y, z, w, turn });
  const palm = (x, z, s = R(.85, 1.25)) => { if (lotAt(x, z, 1.1)) return R(0, 6.28); palms.push({ x, z, s, r: R(0, 6.28) }); post(x, z, .35); };
  const bushes = [], bush = (x, y, z, a, h, c, color) => bushes.push({ x, y, z, a, h, c, color });
  const tree = (x, z, s = R(.8, 1.3)) => { if (lotAt(x, z, 1.1)) return R(0, 6.28); trees.push({ x, z, s, r: R(0, 6.28) }); post(x, z, .45); };
  const add = b => { if (b.p.length || b.done) scene.add(still(b.mesh())); };
  const offRoad = (x, z, gap = 7) => EDGES.every(e => toEdge(e, x, z).d > gap);

  // Ground and roads
  const g = new Builder(), flatOpt = { shade: 0 };
  g.box(0, -.4, -118, 760, .36, 468, '#79a84a', flatOpt);
  g.box(0, -.5, 125, 760, .46, 18, '#ecd59a', flatOpt).box(0, -1.08, 146, 760, .5, 30, '#dfc282', { shade: 0, rx: .045 });
  for (const [x0, z0, x1, z1] of COUNTRY) x0 === x1 ? g.box(x0, -.3, (z0 + z1) / 2, 8, .3, z1 - z0 + 8, '#5d5a5c', flatOpt) : g.box((x0 + x1) / 2, -.3, z0, x1 - x0 - 10, .3, 8, '#5d5a5c', flatOpt);
  const tar = '#5d5a5c', line = '#f1e9d2', worn = { shade: 0, m: M.line };
  for (const z of LINES) g.box(0, -.3, z, 230, .3, 10, tar, flatOpt);
  LINES.forEach((x, a) => {
    for (let s = 0; s < 5; s++) {
      if (closed.has(`${a},${s}`)) continue;
      const cz = mid(s); g.box(x, -.3, cz, 10, .3, 34, tar, flatOpt);
      for (let k = -14; k <= 14; k += 4) g.box(x, 0, cz + k, .16, .006, 1.9, line, worn);
    }
  });
  for (const z of LINES) for (let s = 0; s < 5; s++) for (let k = -14; k <= 14; k += 4) g.box(mid(s) + k, 0, z, 1.9, .006, .16, line, worn);
  const zebra = (x, z) => { for (let k = -4; k <= 4; k += 1) g.box(x + k, 0, z, .5, .008, 2.4, '#fff6e0', worn); };
  zebra(-22, -28.5); zebra(22, -28.5); zebra(22, 28.5); zebra(-22, 28.5); zebra(-22, 72.5); zebra(22, 72.5); zebra(66, -28.5);
  for (let i = 0; i < 26; i++) { const x = pick(LINES, rnd), z = R(-108, 108); if (Math.abs(x) !== 66) { R(-3, 3); R(1, 2.4); R(1.5, 4); } } // mended squares lay here once; the throws stay, so the town does too

  // Potholes
  const holes = [];
  for (let i = 0; i < 22; i++) {
    const along = mid(Math.floor(rnd() * 5)) + pick([-11, -8, 8, 11], rnd), l = pick(LINES, rnd), off = pick([-2.4, 2.4], rnd) + R(-.7, .7), flip = rnd() < .5 && Math.abs(l) !== 66;
    const x = flip ? l + off : along, z = flip ? along : l + off;
    if (Math.hypot(x + 9, z - 107) < 9 || [...PLACES, ...CORNERS].some(p => Math.hypot(p.x - x, p.z - z) < 6)) continue;
    holes.push({ x, z });
    g.pit(x, .005, z, 1.25);
  }
  paintLots(g, sign, post, LOTS);
  scene.add(still(g.mesh({ cast: false })));

  // Blocks
  const lawns = [], GREEN = ['#8db851', '#9dbb58', '#84b04e', '#bcc98f', '#7fb547', '#8fbf5a', '#a8bf62'], plate = (b, x, z, w, d, inner) => { if (GREEN.includes(inner)) lawns.push({ x0: x - w / 2 + WALK, x1: x + w / 2 - WALK, z0: z - d / 2 + WALK, z1: z + d / 2 - WALK }); b.box(x, -.2, z, w, .34, d, '#cdbfa5', flatOpt).box(x, -.2, z, w - WALK * 2, GREEN.includes(inner) ? .37 : .352, d - WALK * 2, inner, flatOpt); };
  const window3 = (b, x, y, z, w = 1.1, h = 1.1) => b.box(x, y, z, w + .24, h + .24, .08, '#fff6e0').box(x, y + .12, z + .03, w, h, .08, '#2d4a55');

  function house(b, x, z, turn, w = R(8, 10.5), d = R(6.5, 8), gone = false) {
    if (gone) b = new Builder(); // something else stands here, but everything after it stays as it was
    const wall = pick(WALLS, rnd), roof = pick(ROOFS, rnd), h = R(2.9, 3.4), side = Math.abs(Math.sin(turn)) > .5;
    const hip = rnd() < .55, rise = hip ? R(2, 2.6) : R(1.9, 2.4), tower = rnd() < .4, line = rnd() < .5 && [0, 1, 2, 3].map(() => pick(WALLS, rnd));
    // The house as it is drawn now; should that ever fail, the plain one from before stands there.
    let made = false; if (!gone) try { const n = new Builder(); n.base.copy(b.base); n.at(x, .16, z, turn, () => homestead(n, { x, z, w, d, h, rise, hip, wall, color: roof, tower, line: !!line })); b.join(n); made = true; } catch (e) { console.warn('house', e); }
    if (!made && !gone) b.at(x, .16, z, turn, () => {
      b.box(0, 0, 0, w + .5, .3, d + 2.6, '#b7a78c').box(0, .3, -.4, w, h, d - .8, wall);
      hip ? b.hip(0, .2 + h, .2, w + 1.6, rise, d + 2.4, roof) : b.at(0, 0, .2, Math.PI / 2, () => b.gable(0, .2 + h, 0, d + 2.4, rise, w + 1.4, roof));
      const f = d / 2 - .78;
      b.box(0, .3, f, 1.1, 2.1, .1, '#6a3a22'); window3(b, -w * .3, 1.2, f); window3(b, w * .3, 1.2, f);
      for (const s of [-1, -.36, .36, 1]) b.box(s * (w / 2 - .1), .3, d / 2 + .8, .2, h - .1, .2, '#fff6e0');
      if (tower) b.cyl(w * .3, h + .5, -d * .3, .62, 2.3, '#26343a', { seg: 10 }); // water tank
      if (line) { const c = line; b.box(-w / 2 - 2, 0, 0, .1, 2, .1, '#6a4a32').box(-w / 2 - 2, 0, -4, .1, 2, .1, '#6a4a32'); c.forEach((k, i) => b.box(-w / 2 - 2, 1.1, -.6 - i * .9, .04, .8, .7, k)); }
    });
    b.at(x, .16, z, turn, () => dressHouse(made || gone ? MUTE : b, w, d, h)); if (!gone) solid(x, z, side ? d + 1.6 : w + .4, side ? w + .4 : d + 1.6);
  }
  function houses(i, j) {
    const cx = mid(i), cz = mid(j), b = new Builder(), police = i === 1 && j === 2, bank = i === 4 && j === 1, painter = i === 3 && j === 0, gone = police || bank || painter;
    plate(b, cx, cz, 34, 34, pick(['#8db851', '#9dbb58', '#84b04e'], rnd));
    house(b, cx - 8, cz + 8.5, 0, undefined, undefined, gone); house(b, cx + 8, cz + 8.5, 0, undefined, undefined, gone); if (police) raiseStation(scene, b, solid, post, shades, still); if (bank) branch = raiseBank(scene, b, solid, post, shades, still); house(b, cx - 8, cz - 8.5, Math.PI); house(b, cx + 8, cz - 8.5, Math.PI);
    if (painter) workshop = raiseWorkshop(scene, b, solid, post, shades, still);
    for (const [x, z] of [[0, 1], [-14.2, 0], [14.2, 1]]) rnd() < .6 ? palm(cx + x + R(-.5, .5), cz + z) : tree(cx + x, cz + z);
    for (let k = 0, x, z; k < 10; k++) bush(x = cx + pick([-14.3, 14.3, -1, 1], rnd), gone && (z = cz + R(-13, 13)) > cz + 2.5 ? -4 : .12, gone ? z : cz + R(-13, 13), R(.5, .9), R(.45, .8), R(.5, .9), pick([...LEAF, '#e0527a', '#f59a2c'], rnd));
    add(b);
  }
  const fronts = [], used = {}, windowed = { m: M.plain };
  function shopRow(b, cx, cz, turn) {
    const row = ROW[fronts.length / 5], g = Object.assign(new Builder(M.room), { low: true }), sn = Math.sin(turn), cs = Math.cos(turn), first = fronts.length, made = [];
    b.at(cx, .16, cz, turn, () => {
      let x = -15;
      for (let k = 0; k < 5; k++) {
        const w = 6, tall = rnd() < .5, h = tall ? R(6.4, 7.4) : R(3.9, 4.6), c = pick(WALLS, rnd), m = x + w / 2, aw = pick(['#d8281c', '#17798a', '#2f7d55', '#f59a2c', '#7a2d8c'], rnd);
        const type = row[k], shut = type === 'shut', n = used[type] ??= 0, names = BOARDS[type]; used[type]++; made.push({ m, h, tall, shut }); b.box(m, h, 0, w + .1, .25, 8.2, '#efe2c4');
        // A room open to the street, 3 m deep, with the rest of the house behind and above it. Some shops never open.
        if (shut) b.box(m, 0, 0, w - .06, h, 7.8, c); else { b.box(m, 0, -1.5, w - .06, h, 5, c).box(m, 2.55, 2.5, w - .06, h - 2.55, 3, c); for (const s of [-1, 1]) b.box(m + s * (w / 2 - .14), 0, 2.5, .22, 2.55, 3, c); g.at(cx + m * cs, .16, cz - m * sn, turn, () => room(g, type, w)); }
        b.box(m, 0, 4.06, w - .5, .07, .3, '#a49a8e').box(m, 2.44, 4.04, w - .44, .26, .16, '#7f8a90', windowed); for (const s of [-1, 1]) b.box(m + s * (w / 2 - .22), 0, 4.02, .07, 2.5, .08, '#7f8a90', windowed); for (let q = 0; q < 6; q++) rnd();
        for (let s = 0; s < 6; s++) b.box(m - w / 2 + .5 + s, 2.62, 4.7, 1, .05, 1.5, s % 2 ? '#f6efe0' : aw, { rx: .28, m: M.cloth }).box(m - w / 2 + .5 + s, 2.24, 5.41, 1, .2, .03, s % 2 ? '#f6efe0' : aw, { m: M.cloth }); for (const s of [-1, 1]) b.rod([m + s * (w / 2 - .2), 2.02, 4.02], [m + s * (w / 2 - .2), 2.4, 5.36], .018, '#7f8a90', windowed);
        if (tall) { window3(b, m - 1.4, 4.5, 4); window3(b, m + 1.4, 4.5, 4); }
        const id = names[n % names.length], at = new THREE.Vector3(m, 3.22 + .16, 4.12).applyAxisAngle(new THREE.Vector3(0, 1, 0), turn);
        sign(id, cx + at.x, at.y, cz + at.z, 4.4, turn); fronts.push({ type, i: fronts.length, name: SIGNS[id][0], cx: cx + m * cs, cz: cz - m * sn, turn, sn, cs, x: cx + m * cs + 5 * sn, z: cz - m * sn + 5 * cs, shut });
        x += w;
      }
      dressRow(b, made, (px, py, pz, t, w) => ads.push({ x: cx + px * cs + pz * sn, y: py + .16, z: cz - px * sn + pz * cs, w, turn: turn + t }));
    });
    const inside = still(g.mesh({ cast: false })); scene.add(inside); for (let k = first; k < fronts.length; k++) fronts[k].inside = inside;
    solid(cx, cz, 30, 8);
  }
  function shops(i, j) {
    const cx = mid(i), cz = mid(j), b = new Builder();
    plate(b, cx, cz, 34, 34, '#c9ab7c'); shopRow(b, cx, cz + 9, 0); shopRow(b, cx, cz - 9, Math.PI);
    palm(cx - 6, cz); tree(cx + 6, cz); for (let k = 0; k < 6; k++) { const x = cx + R(-13, 13), z = cz + R(-3, 3), h = R(.6, 1), c = pick(['#b9854a', '#17798a', '#d8281c'], rnd); prop.made(b, b => prop.load(b, x, .16, z, h, c, i * 7 + j * 11 + k), b => b.box(x, .16, z, 1, h, 1, c, { m: M.wood })); }
    add(b);
  }

  houses(1, 0); houses(3, 0); houses(4, 1); houses(1, 2); houses(0, 3); houses(4, 3); houses(1, 4); houses(3, 4);
  shops(2, 0); shops(2, 1); shops(0, 2); shops(2, 3);
  spots.push({ kind: 'garage', x: 0, z: 59.6, r: 2.4 });

  // Temple
  { const x = mid(0), z = mid(0), b = new Builder(); plate(b, x, z, 34, 34, '#eadfc4');
    for (const [wx, wz, w, d] of [[-10, 14, 11, .5], [10, 14, 11, .5], [0, -14, 30, .5], [-15, 0, .5, 28], [15, 0, .5, 28]]) { prop.made(b, b => prop.shrineWall(b, x + wx, z + wz, w, d), b => b.box(x + wx, .16, z + wz, w, 1.1, d, '#fffaf0').box(x + wx, 1.26, z + wz, w + .2, .14, d + .2, '#e8c987')); solid(x + wx, z + wz, w, d, 1.4); }
    b.box(x - 4, .16, z - 3, 15, .6, 15, '#f4ead0').cyl(x - 4, .76, z - 3, 6.9, .5, '#fffaf0', { seg: 24 }).cyl(x - 4, 1.26, z - 3, 6.4, .5, '#fffaf0', { seg: 24 }).dome(x - 4, 1.76, z - 3, 5.8, 5.6, '#fffdf7', { shade: .1 });
    b.box(x - 4, 7.1, z - 3, 2.3, 1.2, 2.3, '#fffaf0').cyl(x - 4, 8.3, z - 3, .85, 4.2, '#fff3d6', { top: .12, seg: 12 }).blob(x - 4, 12.6, z - 3, .24, .36, .24, '#ffc31f'); solid(x - 4, z - 3, 15, 15, 9);
    b.box(x + 9.5, .16, z - 6, 8, 3.4, 9, '#f6d9a0').box(x + 9.5, .16, z - 1.45, 1.6, 2.4, .1, '#6a3a22'); b.at(x + 9.5, 0, z - 6, Math.PI / 2, () => roof(b, { x0: -5.5, x1: 5.5, z0: -5, z1: 5, y: 3.56, rise: 2.8, hip: true, color: '#b4502f' })); solid(x + 9.5, z - 6, 8, 9);
    trees.push({ x: x + 9.5, z: z + 6, s: 2, r: 1 }); post(x + 9.5, z + 6, .8); add(b); }

  // Hospital
  { const x = mid(4), z = mid(0), b = new Builder(); plate(b, x, z, 34, 34, '#bcc98f');
    b.box(x, 3.16, z - 3, 24, 6, 11, '#f7f7f0').box(x, 9.16, z - 3, 24.6, .4, 11.6, '#7fb7c9'); clinic = raise(b, solid, post, shades, still2); scene.add(clinic.inside, clinic.panes);
    for (let f = 1; f < 3; f++) for (let k = -10; k <= 10; k += 2.5) window3(b, x + k, 1.1 + f * 2.9, z + 2.5, 1.2, 1.2);
    b.box(x, 9.6, z + 1, .7, 2.4, .4, '#2f9d62').box(x, 10.45, z + 1, 2.4, .7, .4, '#2f9d62'); sign(1, x, 4.38, z + 7.5, 6.4);
    palm(x - 13, z + 11); palm(x + 13, z + 11); tree(x - 12, z - 12); tree(x + 12, z - 12); add(b); }

  // The children's park (two blocks). The lawn, the hall and the trees at the back are here, the rest is in park.js.
  { const x = -66, z = -44, b = new Builder(); plate(b, x, z, 78, 34, '#7fb547');

    b.hip(x + 33, 3.1, z - 11, 9, 2, 8, '#2f7d55'); solid(x + 33, z - 11, 7, 6);
    for (const k of [-37, -20, 0, 20]) tree(x + k, z - 14.6, 1.7); add(b); }

  // School
  { const x = mid(3), z = mid(1), b = new Builder(); plate(b, x, z, 34, 34, '#d9bd86');
    for (const [bx, bz, w, d] of [[0, -9, 28, 7], [-11, 2, 6.5, 14]]) { b.box(x + bx, .16, z + bz, w, 6, d, '#fffaf0').box(x + bx, .16, z + bz, w + .1, 1.1, d + .1, '#4f8fc9').box(x + bx, 3.1, z + bz, w + 1, .2, d + 1.2, '#4f8fc9'); { const l = Math.max(w, d), s = Math.min(w, d); b.at(x + bx, 0, z + bz, w > d ? 0 : Math.PI / 2, () => roof(b, { x0: -l / 2 - .7, x1: l / 2 + .7, z0: -s / 2 - 1, z1: s / 2 + 1, y: 6.1, rise: 2.1, color: '#a3442b', under: 'rafters', wall: '#fffaf0', walls: { x: l / 2, y: 6.1, z0: -s / 2, z1: s / 2 } })); } solid(x + bx, z + bz, w, d); }
    for (let f = 0; f < 2; f++) for (let k = -6; k <= 12; k += 3) window3(b, x + k, 1.5 + f * 2.8, z - 5.5, 1.5, 1.1);
    prop.made(b, b => prop.flag(b, x + 5, z + 6), b => b.cyl(x + 5, .16, z + 6, .07, 8, '#f4f0df', { seg: 6 }).box(x + 5.9, 7.2, z + 6, 1.7, .9, .05, '#ffc31f')); post(x + 5, z + 6, .25);
    b.box(x - 3, .16, z + 14, .3, 3, .3, '#4f8fc9').box(x + 3, .16, z + 14, .3, 3, .3, '#4f8fc9'); sign(2, x, 3.4, z + 14, 6.4); post(x - 3, z + 14, .3); post(x + 3, z + 14, .3);
    tree(x + 13, z + 11); tree(x + 13, z); palm(x - 13, z + 13); add(b); }

  // Bus stand and clock tower
  { const x = mid(2), z = mid(2), b = new Builder(); plate(b, x, z, 34, 34, '#a49a8e');
    for (const k of [-6, -13]) { shades.push({ x, z: z + k, w: 13.4, d: 2.6, lo: 3.1, hi: 4.2 }); prop.made(b, b => prop.shelter(b, x, z + k), b => { b.box(x, 3.4, z + k, 26, .3, 4.4, '#d8281c').box(x, 3.7, z + k, 26.4, .12, 4.8, '#ffc31f'); for (let p = -12; p <= 12; p += 6) b.cyl(x + p, .16, z + k, .14, 3.3, '#fff6e0', { seg: 6 }).box(x + p + 3, .16, z + k, 3, .5, .6, '#9a6238'); }); for (let p = -12; p <= 12; p += 6) post(x + p, z + k, .3); }
    [[-8, 1.5, '#a3241c', '#e2ab22', -1], [7, 1.5, '#e9e7e1', '#12407a', 2]].forEach(([px, pz, c, s, art]) => { const m = bus(c, s, art).group; m.position.set(x + px, .14, z + pz); m.rotation.y = Math.PI / 2; still2.push(m); solid(x + px, z + pz, 8.4, 2.6, 3.2); });
    prop.made(b, b => prop.clock(b, x, z + 9), b => { b.box(x, .16, z + 9, 4.4, .7, 4.4, '#d9c7a0').box(x, .86, z + 9, 2.8, 8.4, 2.8, '#fbf0d6').box(x, 9.2, z + 9, 3.5, .35, 3.5, '#c0623a', { m: M.plaster }).box(x, 9.5, z + 9, 2.9, 2.7, 2.9, '#fffaf0').box(x, 12.2, z + 9, 3.7, .3, 3.7, '#c0623a', { m: M.plaster }).hip(x, 12.5, z + 9, 3.6, 2.6, 3.6, '#b4502f');
    for (const s of [-1, 1]) { b.cyl(x, 10.85, z + 9 + s * 1.47 - .03, 1, .06, '#1c1512', { rx: Math.PI / 2, seg: 18, shade: 0 }).cyl(x, 10.85, z + 9 + s * 1.5 - .03, .9, .06, '#fff6e0', { rx: Math.PI / 2, seg: 18, shade: 0 }).box(x, 10.85, z + 9 + s * 1.55, .1, .66, .05, '#1c1512').box(x + .2, 10.8, z + 9 + s * 1.55, .45, .1, .05, '#1c1512'); } });
    solid(x, z + 9, 4.4, 4.4, 12); sign(3, x, 4.4, z - 3.72, 6); palm(x - 13, z + 11); palm(x + 13, z + 11); add(b); }

  // Paddy field (two blocks)
  { const x = 66, z = 0, b = new Builder(); plate(b, x, z, 78, 34, '#7f9a45');
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const px = x - 31 + i * 12.4, pz = z - 9.6 + j * 9.8, wet = rnd() < .3, ours = i < 3 && j === 2, sown = rice.length; (ours ? new Builder() : b).box(px, .1, pz, 11.4, .14, 8.8, wet ? '#7fb2b0' : pick(['#a9cc4e', '#93c04a', '#c2d25a'], rnd), flatOpt); for (let r = -3.6; r <= 3.6; r += 1.2) for (let c = -5; c <= 5; c += wet ? 2 : 1.25) { rice.push({ x: px + c, z: pz + r, r: c * 7 + r, s: R(.3, .55) * 2.1 }); pick(['#8fc046', '#b4d357', '#7fb03e'], rnd); if (!wet) rice.push({ x: px + c + .6, z: pz + r + .55, r: c * 3 - r, s: .8 }); } if (ours) rice.length = sown; }
    grounds(b, post, solid);
    prop.made(b, b => prop.scarecrow(b, x + 6, .2, z + .2, 1.5), b => b.cyl(x + 6, .2, z + .2, .07, 2, '#6a4a32', { seg: 5 }).box(x + 6, 1.4, z + .2, 1.7, .5, .2, '#d8281c').blob(x + 6, 2.2, z + .2, .25, .25, .25, '#d9b46a')); post(x + 6, z + .2, .3);
    for (let k = 0; k < 7; k++) { const px = x + R(-34, 34), pz = z + R(-13, 13); b.box(px, .2, pz, .05, .5, .05, '#33272a').blob(px, .85, pz, .2, .2, .34, '#fffdf7', { detail: 0 }).box(px, .95, pz + .28, .07, .4, .07, '#fffdf7').box(px, 1.3, pz + .4, .06, .06, .28, '#f59a2c'); }
    palm(x - 37, z - 13); palm(x + 37, z + 13); palm(x + 37, z - 13); add(b); }

  // Tea shop block
  { const x = mid(1), z = mid(3), b = new Builder(); plate(b, x, z, 34, 34, '#b98f5e'); shopRow(b, x, z - 9, Math.PI);
    b.box(x, .16, z + 4, 11, 2.7, 6, '#c98f56').at(x, 2.7, z + 5, Math.PI / 2, () => b.gable(0, 0, 0, 11, 2.8, 14, '#9b7a44')).box(x, .16, z + 7.1, 7, 1.1, .6, '#6a3a22'); for (const k of [-6.2, 6.2]) { b.cyl(x + k, .16, z + 9.8, .13, 2.7, '#6a4a32', { seg: 6 }); post(x + k, z + 9.8, .25); }
    sign(4, x, 3.4, z + 10.55, 6); spots.push({ kind: 'tea', x: x - 1, z: z + 8.7, r: 1.5 }, { kind: 'carrom', x: x + 4, z: z + 13, r: 1.5 }, { kind: 'omi', x: x - 4, z: z + 13, r: 1.5 }); carromTable(b, x + 4, z + 11.8); cardTable(b, x - 4, z + 11.8, .4, .27); boards.shopCards = new CardTable(scene, x - 4, z + 11.8, 0, [BANDU, SIRI, CHAMINDA], null); boards.shop = new Board(scene, x + 4, 0, z + 11.8, 0, CHAMINDA, false); [['#b3312a', 4, 12.82, Math.PI], ['#e8e4d8', 4, 10.86, 0], ['#2f6aa0', 5.02, 11.8, -Math.PI / 2], ['#e8e4d8', -3.02, 11.8, -Math.PI / 2], ['#b3312a', -4.98, 11.8, Math.PI / 2], ['#2f6aa0', -4, 12.78, Math.PI], ['#e8e4d8', -4, 10.82, 0]].forEach(([c, dx, dz, t]) => b.at(x + dx, .16, z + dz, t, () => plastic(b, c))); solid(x, z + 4, 11, 7);
    for (const k of [-4, 4]) post(x + k, z + 11.8, .6);
    house(b, x - 11, z + 7, 0, 7, 7); tree(x + 11, z + 8, 1.5); palm(x + 13, z); add(b); }

  // Wedding hall
  { const x = mid(3), z = mid(3), b = new Builder(); plate(b, x, z, 34, 34, '#9dbb58');
    b.box(x, .16, z - 3, 24, 6, 15, '#fbe3e6').box(x, .16, z + 6.4, 14, .5, 4, '#fffaf0').hip(x, 6.1, z - 3, 26.5, 3.8, 17.5, '#c2386b').box(x, 5.2, z + 6, 14.4, .9, 4.6, '#fffaf0').at(x, 6.1, z + 6, Math.PI / 2, () => b.gable(0, 0, 0, .1, .1, .1, '#fffaf0'));
    for (const k of [-6.4, -2.4, 2.4, 6.4]) b.cyl(x + k, .6, z + 7.6, .34, 4.7, '#fffaf0', { seg: 10 }).blob(x + k, 5, z + 7.7, .6, .5, .5, '#ff6f91');
    b.box(x, .16, z + 4.55, 2.6, 3.2, .1, '#8b2a4b'); for (const k of [-10, -7, 7, 10]) window3(b, x + k, 1.8, z + 4.5, 1.2, 2); sign(5, x, 5.65, z + 8.35, 6); solid(x, z - 1, 24, 19);
    for (let k = -14; k <= 14; k += 2) if (Math.abs(k) > 3) bush(x + k, .14, z + 13.6, .75, .7, .7, k % 4 ? '#ff6f91' : '#ffd75e');
    for (const s of [-1, 1]) b.at(x + s * 12, .16, z - 3, s * Math.PI / 2, () => { for (const k of [-5, -1.7, 1.7, 5]) { pane(b, k, 1.5, 0, 1.3, 2, { hood: false }); b.box(k + (k < 0 ? -1.65 : 1.65), 0, .06, .4, 5.9, .18, '#f3d5da'); } b.box(0, 0, .05, 15, .7, .12, '#c98a94'); }); b.at(x, .16, z - 10.5, Math.PI, () => { for (const k of [-9, -5.4, 5.4, 9]) pane(b, k, 1.6, 0, 1.2, 1.5); door(b, 0, .1, 0); for (const k of [-7.2, 7.2]) cooler(b, k, 3.6, 0); pipe(b, -11.7, 0, 5.8, 0); pipe(b, 11.7, 0, 5.8, 0); b.box(0, 0, .05, 24, .7, .12, '#c98a94'); }); palm(x - 13.5, z + 11); palm(x + 13.5, z + 11); add(b); }

  // Fish market
  { const x = mid(0), z = mid(4), b = new Builder(); plate(b, x, z, 34, 34, '#c4b8a4');
    b.at(x, 4.6, z + 2, Math.PI / 2, () => b.gable(0, 0, 0, 18, 2.8, 28, '#17798a')).box(x, 4.4, z + 2, 27, .25, 17, '#0f5a68');
    for (const px of [-12.5, -4.2, 4.2, 12.5]) for (const pz of [-5, 9.6]) { b.cyl(x + px, .16, z + pz, .24, 4.3, '#fff6e0', { seg: 8 }); post(x + px, z + pz, .35); }
    for (const px of [-8.4, 0, 8.4]) for (const pz of [-1, 5]) { const lie = []; for (let k = -2.2; k <= 2.2; k += .55) lie.push([k, pick(['#9fc4d1', '#c8d6d9', '#f08a72'], rnd), R(-.3, .3)]); prop.made(b, b => prop.stall(b, x + px, z + pz, Math.round((px + 8.4) / 8.4) * 2 + (pz > 0 ? 1 : 0)), b => { b.box(x + px, .16, z + pz, 5.4, 1, 1.8, '#e8e4d8'); for (const [k, c, ry] of lie) b.box(x + px + k, 1.16, z + pz, .26, .16, 1.2, c, { ry }); }); solid(x + px, z + pz, 5.4, 1.8, 1.4); }
    shades.push({ x, z: z + 2, w: 14.4, d: 9.6, lo: 4.1, hi: 7.6 }); sign(6, x, 5.0, z + 11.1, 7); for (let k = 0; k < 8; k++) { const px = x + R(-13, 13), pz = z - 11 + R(-2, 2), c = pick(['#2b6cb0', '#d8281c', '#ffc31f'], rnd); prop.made(b, b => prop.chest(b, px, .16, pz, c, k), b => b.box(px, .16, pz, 1.1, .8, .8, c)); } palm(x - 14, z - 13); palm(x + 14, z - 13); add(b); }

  // Beach hotel
  { const x = mid(2), z = mid(4), b = new Builder(); plate(b, x, z, 34, 34, '#8fbf5a');
    b.box(x, .16, z - 7, 26, 10.4, 9, '#fff1dc').box(x, 10.5, z - 7, 27, .4, 10, '#e98d72'); for (let f = 0; f < 3; f++) { b.box(x, 3.3 + f * 3.4, z - 2, 26, .2, 1.8, '#e98d72').box(x, 3.5 + f * 3.4, z - 1.2, 26, .7, .1, '#fffaf0'); for (let k = -11; k <= 11; k += 3.6) b.box(x + k, .5 + f * 3.4, z - 2.5, 2.2, 2.2, .1, '#2d5a66'); }
    b.at(x, .16, z - 7, 0, () => dressHotel(b)); sign(7, x, 8.72, z - 11.72, 7.6, Math.PI); sign(7, x, 11.9, z - 2.6, 9.5); solid(x, z - 6.5, 26, 11, 10); b.box(x + 4, .16, z + 5.4, 14, .12, 7, '#fff6e0').box(x + 4, .2, z + 5.4, 12.6, .12, 5.6, '#3cc1cf', flatOpt); solid(x + 4, z + 5.4, 14, 7, 1);
    for (const k of [-10, -6.5]) { prop.made(b, b => { prop.shade(b, x + k, .16, z + 6, { r: 1.7, y: 2.3, rise: .7, c: k < -8 ? '#d9a22a' : '#b8372a' }); prop.lounger(b, x + k, .16, z + 7.6, k < -8 ? '#d9b04a' : '#c4584a'); }, b => b.cyl(x + k, .16, z + 6, .06, 2.4, '#fff6e0', { seg: 5 }).cyl(x + k, 2.3, z + 6, 1.7, .7, k < -8 ? '#ffc31f' : '#d8281c', { top: .05, seg: 8 }).box(x + k, .16, z + 7.6, .8, .4, 1.9, '#fffaf0')); post(x + k, z + 6, .4); }
    palm(x - 13.5, z + 12); palm(x + 13.5, z + 12); palm(x - 13.5, z + 1); add(b); }

  // Lighthouse
  { const x = mid(4), z = mid(4), b = new Builder(); plate(b, x, z, 34, 34, '#a8bf62');
    for (let k = 0; k < 13; k++) { const a = k / 13 * 6.28; b.blob(x + 2 + Math.cos(a) * 5, .3, z - 2 + Math.sin(a) * 5, R(1.2, 2), R(.8, 1.7), R(1.2, 2), pick(['#93887a', '#a99c8a', '#82786c'], rnd), { detail: 0, m: M.rock }); }
    for (let k = 0; k < 6; k++) b.cyl(x + 2, .4 + k * 3, z - 2, 3.1 - k * .26, 3, k % 2 ? '#d8281c' : '#fffaf0', { top: (3.1 - (k + 1) * .26) / (3.1 - k * .26), seg: 16, shade: 0 });
    b.cyl(x + 2, 18.4, z - 2, 2.2, .4, '#2a2523', { seg: 16 }).cyl(x + 2, 18.8, z - 2, 1.05, 1.9, '#fff0a8', { seg: 10, shade: 0 }).cyl(x + 2, 20.7, z - 2, 1.5, 1.4, '#d8281c', { top: .1, seg: 10 }); solid(x + 2, z - 2, 12, 12, 19);
    house(b, x - 10, z + 7, 0, 7, 7); palm(x + 13, z + 11); tree(x - 12, z - 11); add(b); }

  // Railway: station north of the ring road
  { const b = new Builder(), z = -120.4; b.box(0, -.1, z, 34, .4, 8, '#cdbfa5').box(0, .3, z, 26, 4.2, 5, '#fbf0d6').at(0, 4.3, z, Math.PI / 2, () => b.gable(0, 0, 0, 7.4, 2.6, 29, '#7c1f24')).box(0, .3, z + 2.5, 3, 2.7, .1, '#33272a');
    for (const k of [-10, -7, -4, 4, 7, 10]) window3(b, k, 1.5, z + 2.5, 1.2, 1.5); sign(0, 0, 3.72, z + 3.82, 7.4); solid(0, z, 26, 6);
    railway(b, -129); platform(b, scene, -129);
    for (let x = -134; x <= 134; x += 3) if (Math.abs(x) > 16) prop.picket(b, x, -119); for (const y of [.36, .74]) for (const s of [-1, 1]) for (let k = 0; k < 39; k++) b.box(s * (17.5 + k * 3), y, -118.915 + k % 2 * .004, 3, .1, .035, '#ece5d2', { m: M.wood }); add(b); }

  // Edges of town: beach, boats, trees and hills
  { const b = new Builder();
    for (let k = 0; k < 9; k++) { const x = -110 + k * 27 + R(-6, 6), z = R(125, 131); if (Math.abs(x - WADIYA.x) < 15 || Math.abs(x - COURT.x) < 11) continue; if (onPlot(x, 2)) { rnd(); rnd(); continue; } const turn = R(-.4, .4), c = pick(['#2b6cb0', '#d8281c', '#2f7d55', '#ffc31f'], rnd); b.at(x, 0, z, turn, () => prop.made(b, b => prop.oruwa(b, { '#2b6cb0': '#2f659c', '#d8281c': '#b8372a', '#2f7d55': '#2f7d5a', '#ffc31f': '#d9a22a' }[c], k), b => { b.box(0, .1, 0, .9, .7, 6.4, c).box(0, .5, 3.6, .7, .7, 1.4, '#fff6e0', { rx: -.5 }).box(0, .5, -3.6, .7, .7, 1.4, '#fff6e0', { rx: .5 }).box(2.6, .1, 0, .28, .28, 4.4, '#b9854a').box(1.3, .85, 1.2, 2.8, .1, .1, '#b9854a').box(1.3, .85, -1.2, 2.8, .1, .1, '#b9854a').cyl(0, .5, .4, .07, 4.4, '#8a6238', { seg: 5 }); })); posts.push({ x, z, r: 1.6 }); }
    for (let k = 0; k < 10; k++) { const x = -100 + k * 23 + R(-4, 4), c = pick(['#a3241c', '#d9a422', '#17697a', '#9c2f58'], rnd); if (Math.abs(x - WADIYA.x) < 14 || Math.abs(x - COURT.x) < 18 || onPlot(x, 2)) continue; prop.made(b, b => prop.shade(b, x, -.04, 120.6, { r: 1.7, y: 2.2, rise: .75, c, k: k * .3 }), b => b.cyl(x, 0, 120.6, .06, 2.4, '#fff6e0', { seg: 5 }).cyl(x, 2.2, 120.6, 1.7, .75, c, { top: .05, seg: 8 })); post(x, 120.6, .3); }
    courtside(b);
    for (let k = 0; k < 24 * 5; k++) rnd(); // keeps everything after this where it was
    add(b); hills(scene); }
  for (let k = 0; k < 50; k++) { const x = -245 + k * 10 + R(-2.5, 2.5), z = R(117.4, 119); if (Math.abs(x - WADIYA.x) > 8 && Math.abs(x - COURT.x) > 10.5) { if (onPlot(x, 1)) { rnd(); rnd(); } else palm(x, z); } }
  for (const q of [-1, 1]) for (let k = 0; k < 17; k++) { const z = -112 + k * 13, x = q * R(119, 127); if (offRoad(x, z)) rnd() < .5 ? palm(x, z) : tree(x, z); }
  // Country: coconut estate, lake, paddy and houses
  for (let x = -220; x <= -122; x += 12) for (let z = 34; z <= 100; z += 12) palm(x + R(-1.5, 1.5), z + R(-1.5, 1.5), R(1, 1.35));
  const LAKE = { x: 172, z: 42, r: 34 }; posts.push(LAKE);
  { let b = new Builder(); const field = (x, z, nx, nz, gone) => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const px = x + i * 12, pz = z + j * 10; b.box(px, -.1, pz, 11, .16, 9, pick(['#a9cc4e', '#93c04a', '#b8c85a'], rnd), { shade: 0, m: M.grass }); for (let r = -3.6; r <= 3.6; r += 1.2) for (let c = -5; c <= 5; c += 1.25) { (gone ?? rice).push({ x: px + c, z: pz + r, r: c * 7 + r, s: R(.3, .55) * 2.3 }); pick(['#8fc046', '#a4c357', '#7fb03e'], rnd); } } };
    field(-212, -52, 7, 6); { const rest = b; b = new Builder(); field(140, -72, 7, 4, []); b = rest; } // the paddy that was here made room for the cricket ground; drawing it keeps the order of the numbers
    for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283; b.blob(LAKE.x + Math.cos(a) * 35.2, -.1, LAKE.z + Math.sin(a) * 35.2, R(1, 1.9), R(.5, .9), R(1, 1.9), pick(['#93887a', '#a99c8a', '#82786c'], rnd), { m: M.rock }); }
    for (const [x, z, t] of [[128, -33, 0], [148, -33, 0], [190, -33, 0], [212, -33, 0], [128, 98, 0], [150, 98, 0], [196, 98, 0], [216, 98, 0], [-132, 11, 0], [-215, 13, 0], [-150, -77, 0], [-175, -77, 0], [-205, -77, 0], [-130, -77, 0], [-242, -20, Math.PI / 2], [-242, 60, Math.PI / 2], [242, 20, -Math.PI / 2], [242, 60, -Math.PI / 2]]) house(b, x, z, t);
    [[LAKE.x - 6, LAKE.z - 37, 0], [LAKE.x + 3, LAKE.z - 37, 0]].forEach(([x, z, t], k) => { const p = statue(CROWD[k * 2], 'idle'); p.position.set(x, 0, z); still2.push(p); b.rod([x - .2, 1.1, z + .3], [x - .2, 2.6, z + 3.4], .02, '#6a4a32'); post(x, z, .3); });
    add(b); }
  for (let k = 0; k < 330; k++) { const x = R(-330, 330), z = R(-250, 114), far = Math.abs(x) > 250 || z < -136; if (Math.abs(x) < 118 && z > -136 || !offRoad(x, z, 6.5) || Math.hypot(x - LAKE.x, z - LAKE.z) < 39 || !far && (Math.abs(x + 176) < 48 && z > -58 && z < 5 || Math.abs(x - 176) < 44 && z > -78 && z < -40) || boxes.some(b => x > b.x0 - 3 && x < b.x1 + 3 && z > b.z0 - 3 && z < b.z1 + 3)) continue; const o = { x, z, s: R(.9, 1.7), r: R(0, 6) }; const kind = rnd() < .4 ? palms : trees; if (Math.abs(z + 129) < 5.5) continue; if (x > PITCH.x0 && x < PITCH.x1 && z > PITCH.z0 && z < PITCH.z1 + 9) continue; kind.push(o); if (!far) post(x, z, .45); }

  for (const q of [-1, 1]) post(COURT.x, COURT.z + q * (COURT.wide + .55), .14);
  spots.push({ kind: 'cricket', x: PITCH.door.x, z: PITCH.door.z, r: 2.4 }, { kind: 'volley', x: COURT.x - 8.6, z: COURT.z - 6.8, r: 2.1 }, { kind: 'race', x: 51.2, z: 116.9, r: 2.2 });
  const players = []; // the card players between games
  // The wadiya: a thatched hut on the beach with a tea counter, a carrom board and a card table
  { const { x, z } = WADIYA, b = new Builder(), fl = .12;
    b.box(x, -.1, z, 13, .2, 8.6, '#ecd59a', flatOpt);
    for (const px of [-5.6, 0, 5.6]) for (const pz of [-3.5, 3.5]) { if (!px && pz < 0) continue; b.rod([x + px, -.1, z + pz], [x + px + R(-.08, .08), 3.05, z + pz], .095, '#7a5c43'); post(x + px, z + pz, .16); }
    for (const pz of [-3.5, 3.5]) b.rod([x - 6.1, 3, z + pz], [x + 6.1, 3, z + pz], .08, '#6a4a32'); for (let k = -5.6; k <= 5.6; k += 1.4) for (const q of [-1, 1]) b.rod([x + k, 2.72, z + q * 4.6], [x + k, 5.05, z], .05, '#7a5c43');
    for (const q of [-1, 1]) { b.box(x, 3.98, z + q * 2.44, 13.2, .17, 5.7, '#9b7a44', { rx: q * .4677 }); for (let k = 0; k < 132; k++) b.box(x - 6.55 + k * .1, 2.42 + R(-.09, .06), z + q * 4.98, .085, .34, .025, '#9b7a44', { rx: q * -.12, rz: R(-.1, .1) }); }
    b.box(x, 0, z + 4.0, 11, .9, .07, '#9b7a44').box(x - 5.75, 0, z + .6, .07, 2.6, 5.6, '#9b7a44');
    b.box(x - .3, .101, z + 1.75, 9.2, .012, 3.1, '#b08a4e', { m: M.thatch, shade: 0 }).box(x + 3.4, .1, z - 1.5, 3, .012, 2.9, '#9f7a42', { m: M.thatch, shade: 0 }); furnish(b, x, z, fl);
    // Fish drying racks and nets, which gave the village its name
    for (const q of [0, 1]) { const rx = x + 9.5 + q * 3.2; b.box(rx, .8, z + 1, 1.9, .05, 4, '#9a6238'); for (const [i, j] of [[-.8, -1.8], [.8, -1.8], [-.8, 1.8], [.8, 1.8]]) b.rod([rx + i, 0, z + 1 + j], [rx + i, .8, z + 1 + j], .045, '#6a4a32'); for (let k = 0; k < 26; k++) b.ball(rx - .7 + (k % 5) * .35, .88, z - .7 + Math.floor(k / 5) * .66, .05, .025, .2, pick(['#b8a88c', '#a3927a', '#c4b698'], rnd), { m: 0, ry: R(-.4, .4) }); solid(rx, z + 1, 1.9, 4, 1); }
    sign(16, x, 3.55, z - 4.95, 3.8, Math.PI); add(b);
    [[SIRI, 'cards', 3.62, 1.9, -Math.PI / 2], [BANDU, 'cards', 2.7, 2.82, Math.PI], [{ ...CROWD[4], top: '#efe6cf', apron: 1 }, 'idle', COUNTER[0] - x, COUNTER[1] - z, Math.PI / 2]].forEach(([l, kind, px, pz, t], k) => { const p = statue(kind === 'idle' ? l : { ...l, hold: kind === 'cards' ? 'cards' : true }, kind, k); p.position.set(x + px, kind === 'idle' ? fl : pz < -5 ? .54 : .7, z + pz); p.rotation.y = t; if (l.apron) { boards.keeper = still(bake(new THREE.Group().add(p))); scene.add(boards.keeper); } else (kind === 'cards' ? players : still2).push(p); });
    { const g = new THREE.Group(); g.add(...players); const idle = still(bake(g)); scene.add(idle); boards.seaCards = new CardTable(scene, x + 2.7, z + 1.9, -Math.PI / 2, [BANDU, SIRI, CHAMINDA], idle); }
    boards.guests = new Guests(scene, x, z);
    boards.sea = new Board(scene, x + 3.4, 0, z - 1.5, Math.PI, CHAMINDA, true);
    spots.push({ kind: 'tea', x: x - 2.9, z: z + 1.6, r: 1.25, sea: true }, { kind: 'carrom', x: x + 2.3, z: z - 1.9, r: 1.3, sea: true }, { kind: 'omi', x: x + 1.5, z: z + 1.9, r: 1.2, sea: true }); }
  // Everything inside and in front of the wadiya.
  function furnish(b, x, z, fl) {
    const at = (dx, dz, turn, draw) => b.at(x + dx, 0, z + dz, turn, () => draw()), P = { m: 0 }, lamp = (dx, y, dz) => b.lathe(x + dx, y, z + dz, [[.2, 0], [.18, .05], [.05, .14], [.02, .18]], '#2f5a48', P).lathe(x + dx, y, z + dz, [[.02, .17], [.05, .13], [.175, .045], [.196, 0]], '#efe6cf', { m: 0, shade: 0 }).ball(x + dx, y + .03, z + dz, .045, .055, .045, '#ffe2a0', { m: M.lamp }).rod([x + dx, y + .18, z + dz], [x + dx, 5 - Math.abs(dz) * .5, z + dz], .006, '#222', P);
    b.low = true;
    // The counter: planks, stove, kettle, glasses, a case of short eats, the radio
    b.box(x - 3.9, fl, z + .4, .72, .9, 3.9, '#6a4a32').box(x - 3.88, fl + .9, z + .4, .95, .06, 4.1, '#9a6238'); for (let k = 0; k < 13; k++) b.box(x - 3.53, fl, z - 1.4 + k * .3, .03, .88, .285, k % 3 ? '#8a6238' : '#7a5c43'); solid(x - 3.9, z + .4, .8, 4, 1.2); b.low = false; const T = fl + .96;
    b.cyl(x - 3.95, T, z + 1.75, .2, .1, '#26282b', P).cyl(x - 3.95, T + .1, z + 1.75, .13, .02, '#e0602a', { m: M.lamp }).lathe(x - 3.95, T + .13, z + 1.75, [[0, 0], [.15, .005], [.185, .05], [.18, .11], [.13, .19], [.07, .215], [.065, .225], [.03, .24], [.018, .26], [.022, .28], [0, .285]], '#b4babc', P).rod([x - 3.8, T + .2, z + 1.75], [x - 3.68, T + .27, z + 1.75], .024, '#b4babc', P).rod([x - 3.68, T + .27, z + 1.75], [x - 3.62, T + .37, z + 1.75], .017, '#b4babc', P).add(new THREE.TorusGeometry(.13, .012, 7, 18, Math.PI).toNonIndexed(), '#33271f', x - 3.95, T + .3, z + 1.75, 1, 1, 1, { shade: 0, m: 0 });
    const glassOf = (px, y, pz, tea) => { b.lathe(px, y, pz, [[.022, 0], [.03, .085]], tea ? '#c7d3d1' : '#b9c8c8', { m: 0, shade: 0 }); b.cyl(px, y + (tea ? .066 : .084), pz, tea ? .0285 : .029, tea ? .001 : .002, tea ?? '#8fa5a6', { m: 0, seg: 12, shade: 0 }); };
    b.box(x - 3.72, T, z + .82, .36, .012, .52, '#8f979a', P); for (let k = 0; k < 8; k++) glassOf(x - 3.82 + (k % 2) * .19, T + .012, z + .64 + (k >> 1) * .12, k < 5 ? k % 2 ? '#b9824f' : '#8c3410' : null); b.low = true;
    at(-3.86, -.78, 0, () => { b.box(0, T, 0, .5, .04, 1, '#6a3a22').box(0, T + .42, 0, .52, .03, 1.02, '#6a3a22').box(0, T + .21, 0, .44, .012, .94, '#9aa3a4', P); for (const i of [-1, 1]) for (const j of [-1, 0, 1]) b.box(i * .235, T, j * .485, .025, .42, .025, '#6a3a22'); for (let k = 0; k < 10; k++) b.ball(-.12 + (k % 2) * .22, T + .06, -.4 + (k >> 1) * .19, .05, .022, .05, k % 3 ? '#a9621f' : '#bd7a2c', P).ball(-.12 + (k % 2) * .22, T + .078, -.4 + (k >> 1) * .19, .02, .01, .02, '#e0713a', P); for (let k = 0; k < 10; k++) b.ball(-.11 + (k % 2) * .21, T + .25, -.38 + (k >> 1) * .19, .04, .03, .075, k % 2 ? '#c98b43' : '#b8702a', P); });
    at(-3.98, 1.22, .25, () => b.round(0, T, 0, .13, .2, .34, .02, '#5a2f22', P).box(.068, T + .1, 0, .006, .06, .28, '#e2cf9a', P).cyl(.068, T + .055, -.09, .026, .012, '#d9d2c0', { m: 0, rz: -Math.PI / 2, seg: 10 }).cyl(.068, T + .055, .09, .026, .012, '#d9d2c0', { m: 0, rz: -Math.PI / 2, seg: 10 }).rod([-.03, T + .2, -.14], [-.1, T + .62, -.3], .004, '#aab0b2', P));
    b.cyl(x - 3.7, T, z + 2.2, .05, .13, '#d9a422', P).cyl(x - 3.7, T + .13, z + 2.2, .051, .012, '#a3241c', P).cyl(x - 3.86, T, z + 2.26, .045, .11, '#a3241c', P);
    // Shelves of bottles and tins on the back wall, price slats, a calendar
    for (const [y, n] of [[1.42, 0], [1.92, 1]]) { b.box(x - 5.5, y, z + .1, .34, .04, 3.3, '#9a6238'); for (const j of [-1.3, 0, 1.3]) b.rod([x - 5.7, y - .16, z + .1 + j], [x - 5.38, y, z + .1 + j], .014, '#6a4a32'); for (let k = 0; k < 14; k++) { const c = ['#a3241c', '#d9a422', '#2e6b4f', '#d9671f', '#e9e2cf'][(k * 3 + n) % 5], pz = z - 1.4 + k * .23; if ((k + n) % 3 === 0) b.cyl(x - 5.5, y + .04, pz, .075, .2, c, { m: 0, seg: 10 }).cyl(x - 5.5, y + .24, pz, .077, .02, '#c9cdd0', { m: 0, seg: 10 }).cyl(x - 5.5, y + .1, pz, .0765, .07, '#efe9d8', { m: 0, seg: 10, shade: 0 }); else b.lathe(x - 5.48, y + .04, pz, [[.042, 0], [.044, .15], [.036, .19], [.014, .24], [.014, .28]], c, P).cyl(x - 5.48, y + .32, pz, .017, .014, '#d9d2c0', { m: 0, seg: 8 }); } }
    for (let k = 0; k < 5; k++) sign(18 + k, x - 5.7, 2.3 - k * .245, z + 2.62, .94, Math.PI / 2); b.box(x - 5.7, 1.3, z - 1.95, .015, .42, .32, '#f3efe4', P).box(x - 5.695, 1.62, z - 1.95, .016, .1, .32, '#a3241c', P); for (let k = 0; k < 20; k++) b.box(x - 5.69, 1.35 + (k >> 2) * .05, z - 2.06 + (k % 4) * .07, .004, .022, .03, k % 7 ? '#4a4a4c' : '#a3241c', P);
    // Bananas and king coconuts
    b.rod([x - 4.2, 1.85, z - 1.9], [x - 4.2, 4.05, z - 1.9], .01, '#8a6b45', P).rod([x - 4.2, 1.72, z - 1.9], [x - 4.2, 2.3, z - 1.9], .022, '#6f7a35', P); for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const q = k * .698 + r * .35, c = Math.cos(q), s = Math.sin(q), y = 1.86 + r * .12, g = r > 2 ? '#a9b04a' : k % 4 ? '#e0b530' : '#d1a326'; b.rod([x - 4.2 + c * .03, y, z - 1.9 + s * .03], [x - 4.2 + c * .1, y - .012, z - 1.9 + s * .1], .017, g, P).rod([x - 4.2 + c * .1, y - .012, z - 1.9 + s * .1], [x - 4.2 + c * .135, y + .07, z - 1.9 + s * .135], .0165, g, P); }
    const nut = (dx, y, dz, q) => b.ball(x + dx, y, z + dz, .105, .125, .105, q % 3 ? '#d5792a' : '#c96c22', { m: 0, rz: Math.sin(q * 9) * .7, rx: Math.cos(q * 5) * .6 }).cyl(x + dx + Math.sin(q * 9) * -.07, y + .1, z + dz, .03, .018, '#7a5a2a', { m: 0, seg: 7 }); [[0, 0], [.21, .04], [.42, -.02], [.1, .2], [.31, .19], [.52, .17]].forEach(([i, j], k) => nut(4.7 + i, .23, 2.7 + j * 1.1, k)); [[.1, .09], [.31, .08], [.21, .24]].forEach(([i, j], k) => nut(4.7 + i, .41, 2.7 + j, k + 7)); nut(4.91, .57, 2.84, 11); post(x + 4.95, z + 2.8, .4);
    // Tables, chairs and what is on them
    carromTable(b, x + 3.4, z - 1.5); cardTable(b, x + 2.7, z + 1.9, -.27, .4); post(x + 3.4, z - 1.5, .55); post(x + 2.7, z + 1.9, .5);
    const seats = [['#b3312a', 4.4, -1.5, -Math.PI / 2], ['#e8e4d8', 3.4, -.55, Math.PI], ['#2f6aa0', 3.4, -2.52, .06], ['#e8e4d8', 3.66, 1.9, -Math.PI / 2], ['#2f6aa0', 2.7, 2.86, Math.PI], ['#b3312a', 2.7, .94, 0], ['#e8e4d8', 1.72, 1.9, Math.PI / 2], ['#b3312a', -2.35, 2.95, .1], ['#2f6aa0', -3.05, 3.0, -.12], ['#e8e4d8', 4.95, .35, -1.9], ['#2e7d5b', -4.12, -6.9, Math.PI / 2], ['#2e7d5b', -2.28, -6.9, -Math.PI / 2], ['#e8e4d8', -3.2, -7.85, .1], ['#b3312a', 1.45, -6.95, Math.PI / 2 - .1], ['#b3312a', 3.35, -6.9, -Math.PI / 2], ['#e8e4d8', 2.45, -7.85, -.2], ['#2f6aa0', 2.4, -5.95, Math.PI + .15]];
    for (const [c, dx, dz, t] of seats) { b.at(x + dx, dz < -5 ? -.04 : .1, z + dz, t, () => plastic(b, c)); post(x + dx, z + dz, .22); } b.cyl(x + 2.32, .1, z - .72, .17, .44, '#9a6238', { seg: 10 }); post(x + 2.32, z - .72, .2);
    for (const [dx, cols] of [[-3.2, ['#d8392c', '#f3ead6']], [2.4, ['#2b77a8', '#f3ead6']]]) { const X = x + dx, Z = z - 6.9; post(X, Z, .5); b.cyl(X, .66, Z, .46, .035, '#e8e4d8', { m: 0, seg: 24 }).cyl(X, -.04, Z, .035, 2.5, '#d9d9d6', { m: 0, seg: 8 }).cyl(X, -.04, Z, .24, .07, '#8f8f8c', { m: 0, seg: 14 }); for (const i of [0, 1, 2]) b.rod([X, .4, Z], [X + Math.sin(i * 2.09) * .3, -.02, Z + Math.cos(i * 2.09) * .3], .017, '#e8e4d8', P);
      shades.push({ x: X, z: Z, r: 1.8, lo: 1.6, hi: 2.8 });
      for (let k = 0; k < 10; k++) { const q = k * .6283, r = q + .6283, A = [X + Math.cos(q) * 1.45, 2.02, Z + Math.sin(q) * 1.45], B = [X + Math.cos(r) * 1.45, 2.02, Z + Math.sin(r) * 1.45], C = [X, 2.52, Z], D = p => [p[0], 1.88, p[2]]; for (const t of [[A, C, B], [A, B, C], [A, B, D(B)], [A, D(B), D(A)], [A, D(B), B], [A, D(A), D(B)]]) b.tri(...t, cols[k % 2]); }
      b.low = false; for (const [i, j, t] of [[-.2, .1, '#b9824f'], [.22, -.08, '#8c3410']]) { b.cyl(X + i, .696, Z + j, .06, .008, '#efe9da', { m: 0, seg: 16 }); glassOf(X + i, .704, Z + j, t); } b.cyl(X + .02, .696, Z - .24, .1, .012, '#efe9da', { m: 0, seg: 18 }); for (const k of [0, 1, 2]) b.ball(X + .02 + Math.sin(k * 2.1) * .042, .725, Z - .24 + Math.cos(k * 2.1) * .042, .035, .017, .035, '#a9621f', P); b.low = true; }
    // The bench by the sea, with a shelf for cups along the low wall
    b.box(x - .55, fl + .4, z + 3.0, 3, .06, .4, '#9a6238'); for (const i of [-1.75, .65]) b.box(x + i, fl, z + 3.0, .09, .4, .34, '#6a4a32'); b.box(x - .55, .8, z + 3.8, 3.2, .04, .3, '#9a6238'); for (const i of [-1.95, .85]) b.box(x + i, .1, z + 3.85, .07, .7, .07, '#6a4a32'); b.low = false; glassOf(x + .16, .84, z + 3.76, '#8c3410'); glassOf(x - .55, .84, z + 3.82, null); b.cyl(x - .28, .84, z + 3.77, .1, .012, '#efe9da', { m: 0, seg: 18 }); for (const k of [0, 1, 2]) b.ball(x - .28 + Math.sin(k * 2.1) * .042, .868, z + 3.77 + Math.cos(k * 2.1) * .042, .036, .017, .036, '#a9621f', P); b.low = true; solid(x - .55, z + 3.0, 3, .4, .6);
    // String lights on their wire, hanging lamps
    let last = null; for (let k = 0; k < 16; k++) { const q = [x - 5.6 + k * .75, 2.66 - Math.sin(k / 15 * Math.PI * 3) ** 2 * .22, z - 4.72]; if (last) b.rod(last, q, .007, '#1f1d1c', P); b.ball(q[0], q[1] - .06, q[2], .035, .045, .035, '#ffe2a0', { m: M.lamp }); last = q; } lamp(2.7, 2.2, 1.9); lamp(-3.9, 2.35, .5); lamp(-.6, 2.4, -.6);
    // Crates of soft drinks, a clay water pot, oars, a lifebuoy, floats
    for (const [i, y, j, c] of [[0, .1, 0, '#a3241c'], [.02, .42, .03, '#b8382a'], [.5, .1, .05, '#2e6b4f']]) { const X = x - 5.15 + i, Z = z - 2.75 + j; for (const [u, w, a, d] of [[0, -.19, .44, .03], [0, .19, .44, .03], [-.205, 0, .03, .36], [.205, 0, .03, .36]]) b.box(X + u, y, Z + w, a, .1, d, c, P).box(X + u, y + .16, Z + w, a, .1, d, c, P); for (let k = 0; k < 12; k++) b.lathe(X - .13 + (k % 4) * .087, y + .02, Z - .1 + (k >> 2) * .1, [[.03, 0], [.03, .15], [.012, .22], [.012, .27]], ['#7a2a12', '#d9671f', '#3f7d4a'][k % 3], P); } solid(x - 4.95, z - 2.7, 1.1, .5, .8);
    b.lathe(x - 5.2, .5, z + 2.95, [[.06, 0], [.17, .07], [.2, .17], [.15, .28], [.075, .33], [.07, .38], [.095, .41]], '#a9552f', P).cyl(x - 5.2, .91, z + 2.95, .1, .015, '#9a6238', { m: M.wood }).box(x - 5.2, .1, z + 2.95, .42, .4, .42, '#8a6238'); post(x - 5.2, z + 2.95, .3);
    b.add(new THREE.TorusGeometry(.26, .065, 9, 28).toNonIndexed(), '#d8452f', x - 5.6, 1.75, z - 3.66, 1, 1, 1, { shade: 0, m: 0 }); for (let k = 0; k < 4; k++) b.add(new THREE.TorusGeometry(.26, .068, 9, 6, .5).rotateZ(k * Math.PI / 2 + .53).toNonIndexed(), '#f1ede2', x - 5.6, 1.75, z - 3.66, 1, 1, 1, { shade: 0, m: 0 });
    for (const k of [0, 1]) { const q = [x + 5.36 - k * .2, .1, z + 3.86 - k * .05], r = [x + 5.6, 2.5, z + 3.6]; b.rod(q, r, .022, '#b9854a').round(...q, .15, .6, .025, .01, k ? '#2b77a8' : '#d8392c', { m: 0, rz: -.09 }); } for (let k = 0; k < 9; k++) b.ball(x + 5.68 + Math.sin(k * 3) * .05, 1.1 + k * .13, z - 3.55 + Math.cos(k * 2) * .06, .06, .075, .06, k % 3 ? '#e2702a' : '#f1ede2', P);
    // Slippers left at the edge
    for (const [i, j, t, c] of [[.3, -4.0, .3, '#2b77a8'], [.75, -3.95, -.2, '#a3241c']]) at(i, j, t, () => { for (const q of [-1, 1]) b.ball(q * .06, .115, 0, .042, .01, .115, c, P).rod([q * .06, .12, .05], [q * .06 + .035, .135, -.02], .006, '#222', P).rod([q * .06, .12, .05], [q * .06 - .035, .135, -.02], .006, '#222', P); }); b.low = false; }
  // The stackable plastic chair found everywhere. Faces +z.
  function plastic(b, c) {
    const o = { m: 0 }; b.round(0, .42, .01, .43, .035, .42, .014, c, o).round(0, .74, -.262, .42, .1, .028, .012, c, { m: 0, rx: -.2 }); for (const s of [-1, 1]) { b.rod([s * .185, .43, .17], [s * .225, .01, .215], .021, c, o).rod([s * .185, .43, -.17], [s * .225, .01, -.235], .021, c, o).rod([s * .195, .43, -.18], [s * .2, .8, -.275], .019, c, o).rod([s * .215, .63, -.23], [s * .225, .63, .13], .019, c, o).rod([s * .225, .63, .13], [s * .195, .44, .17], .018, c, o); }
    for (let k = -2; k <= 2; k++) b.box(k * .068, .44, -.19, .038, .32, .014, c, { m: 0, rx: -.22, shade: 0 }); }
  // Woodwork only; the playing surface and pieces are in board.js.
  function carromTable(b, x, z) { b.box(x, .85, z, .95, .05, .95, '#5a4030', { m: M.wood }); for (const s of [-1, 1]) b.round(x + s * .441, .85, z, .066, .093, .948, .012, '#5a2f1c', { m: M.wood }).round(x, .85, z + s * .441, .948, .093, .066, .012, '#5a2f1c', { m: M.wood }); for (const [i, j] of [[-.36, -.36], [.36, -.36], [-.36, .36], [.36, .36]]) b.rod([x + i * 1.08, .1, z + j * 1.08], [x + i * .9, .85, z + j * .9], .027, '#6a4a32'); for (const s of [-1, 1]) b.rod([x - .36, .32, z + s * .37], [x + .36, .32, z + s * .37], .016, '#6a4a32'); }
  // gx, gz: where the glass of tea stands.
  function cardTable(b, x, z, gx, gz) { b.cyl(x, .72, z, .54, .045, '#7a4a28', { seg: 40, m: M.wood }).cyl(x, .69, z, .5, .03, '#5a3520', { seg: 30 }).cyl(x, .1, z, .06, .62, '#6a4a32').cyl(x, .1, z, .26, .05, '#6a4a32', { seg: 18 }); b.cyl(x + gx, .767, z + gz, .046, .006, '#a39c8c', { m: 0, seg: 18 }).lathe(x + gx, .772, z + gz, [[.022, 0], [.03, .085]], '#98a3a1', { m: 0 }).cyl(x + gx, .836, z + gz, .028, .002, '#b9824f', { m: 0, seg: 12 }); }

  // Power lines and bunting
  { const b = new Builder(), wires = [], poles = (x, z, along) => { prop.made(b, b => prop.pole(b, x, z, lamps.length), b => b.cyl(x, 0, z, .13, 7.4, '#7a5c43', { seg: 6 }).box(x, 6.8, z, along ? .12 : 1.6, .12, along ? 1.6 : .12, '#5a4030').rod([x, 5.9, z], [x, 6.15, z - 1.5], .035, '#3a3c3f', { m: 0 }).ball(x, 6.08, z - 1.55, .16, .07, .24, '#ffe2a0', { m: M.lamp })); post(x, z, .28); lamps.push([x, 6, z - 1.5]); };
    // Concrete lamp posts along the other roads. The light they give is in LAMPS, in builder.js.
    const tall = (x, z, dx, dz) => { prop.made(b, b => prop.lamp(b, x, z, dx, dz, lamps.length), b => b.cyl(x, 0, z, .11, 6.3, '#b7b2a6', { seg: 8, top: .6 }).cyl(x, 0, z, .17, .5, '#a09b8f', { seg: 8 }).rod([x, 6.2, z], [x + dx, 6.3, z + dz], .035, '#8d9498', { m: 0 }).box(x + dx, 6.2, z + dz, dx ? .5 : .2, .08, dz ? .5 : .2, '#8d9498', { m: 0 }).ball(x + dx, 6.19, z + dz, dx ? .2 : .08, .05, dz ? .2 : .08, '#ffe2a0', { m: M.lamp })); post(x, z, .18); lamps.push([x + dx, 6.1, z + dz]); };
    LINES.forEach((x, a) => { for (let s = 0; s < 5; s++) if (!closed.has(`${a},${s}`)) tall(x + 5.8, mid(s), -1.5, 0); }); for (let k = 0; k < 5; k++) tall(-80 + 44 * k, 115.9, 0, -1.5);
    const hang = (a, c) => { for (let k = 0; k < 6; k++) { const s = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(Math.PI * t) * .9, a[2] + (c[2] - a[2]) * t]; wires.push(...s(k / 6), ...s((k + 1) / 6)); } };
    for (const lz of [-66, -22, 22, 66]) for (let k = 0; k < 10; k++) { const x = -99 + k * 22, z = lz + 5.8; poles(x, z, true); if (k) for (const o of [-.7, .7]) hang([x - 22, 6.95, z + o], [x, 6.95, z + o]); }
    const l = new THREE.BufferGeometry(); l.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(l, new THREE.LineBasicMaterial({ color: '#33292a' })));
    const bunting = (x, z) => { for (let k = 0; k < 18; k++) { const t = (k + .5) / 18, px = x - 7 + t * 14, y = 6.2 - Math.sin(Math.PI * t) * 1.1; flags.tri([px - .28, y, z], [px + .28, y, z], [px, y - .62, z], ['#d8281c', '#ffc31f', '#fff6e0', '#17798a', '#f59a2c'][k % 5]); } prop.made(b, b => prop.festoon(b, x, z), b => b.cyl(x - 7, 0, z, .08, 6.3, '#8a6238', { seg: 5 }).cyl(x + 7, 0, z, .08, 6.3, '#8a6238', { seg: 5 })); };
    for (const x of [-22, 22]) for (const z of [-54, -34, -8, 8, 34, 46, 58, 82]) bunting(x, z);
    add(b); scene.add(still(flags.mesh({ cast: false, material: paintTwoSided }))); }

  const oak = treeModel(); hedge(scene, oak[1][1], bushes);
  const lite = PHONE || !!modest, grove = new Palms(scene, palms, { bark: paint, leaf: palmLeaf(), near: lite ? null : leafy(), lite, wild: p => Math.abs(p.x) > 128, tight: p => p.z > 100 && (Math.abs(p.x - WADIYA.x) < 17 || Math.abs(p.x - COURT.x) < 20) }); for (const [g, m] of oak) scatter(scene, g, m, trees);
  scatter(scene, ...riceModel(), rice, false);
  const boardsLit = signMesh(scene, signs), walls = advertMesh(ads); scene.add(still(walls), halos(lamps, shared.night));
  { const areas = new Map(); for (const o of still2) { const k = `${Math.floor(o.position.x / 60)},${Math.floor(o.position.z / 60)}`; if (!areas.has(k)) areas.set(k, new THREE.Group()); areas.get(k).add(o); } for (const box of areas.values()) scene.add(settled(still(bake(box)))); }

  // Pools of light under the street lamps
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), rg = q.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,200,120,.9)'); rg.addColorStop(1, 'rgba(255,180,90,0)'); q.fillStyle = rg; q.fillRect(0, 0, 64, 64);
  const pools = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  // The light lies flat on whatever is under it: small squares at the height of the road, the pavement or the hut floor.
  let pour = town => {
    const P = [], U = [], I = [], W = 15, N = 20, S = W / N, at = (x, z) => town.height(x, z) + .035;
    for (const [x, z] of [[WADIYA.x, WADIYA.z]]) {
      const put = (u, v, s, y) => { const n = P.length / 3; for (const [a, b] of [[0, 0], [0, s], [s, s], [s, 0]]) { P.push(x + u + a, y, z + v + b); U.push((u + a) / W + .5, (v + b) / W + .5); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }, H = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) H.push(at(x - W / 2 + i * S, z - W / 2 + j * S));
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = i * S - W / 2, v = j * S - W / 2; if (Math.hypot(u + S / 2, v + S / 2) > W / 2 + .3) continue; const k = i * (N + 1) + j, h = [H[k], H[k + 1], H[k + N + 1], H[k + N + 2]], lo = Math.min(...h); if (Math.max(...h) - lo < .02) put(u, v, S, lo); else for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) put(u + a * S / 3, v + b * S / 3, S / 3, at(x + u + (a + .5) * S / 3, z + v + (b + .5) * S / 3)); }
    }
    const g = pools.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); scene.add(pools);
  };

  const loco = new Train(scene, -129);
  const water = sea(); scene.add(still(water)); const lake = pond(scene, LAKE, water.material.uniforms);

  const plot = SOLIDS.map(s => ({ ...s })); boxes.push(...plot);
  // Colliders are filed by 10 m squares, so each step only looks at what is close.
  const SIZE = 10, grid = new Map(), none = { boxes: [], posts: [] }, key = (i, j) => (i + 200) * 1000 + j + 200;
  const file = (kind, o, x0, x1, z0, z1) => { for (let i = Math.floor((x0 - 1.5) / SIZE); i <= Math.floor((x1 + 1.5) / SIZE); i++) for (let j = Math.floor((z0 - 1.5) / SIZE); j <= Math.floor((z1 + 1.5) / SIZE); j++) { const n = key(i, j); if (!grid.has(n)) grid.set(n, { boxes: [], posts: [] }); grid.get(n)[kind].push(o); } };
  for (const b of boxes) file('boxes', b, b.x0, b.x1, b.z0, b.z1); for (const p of posts) file('posts', p, p.x - p.r, p.x + p.r, p.z - p.r, p.z + p.r);
  const near = (x, z) => grid.get(key(Math.floor(x / SIZE), Math.floor(z / SIZE))) ?? none;

  // Where grass grows and how tall: kept short on the cricket field, none in the paddies, on bare earth or under the tea stall.
  const lawn = (x, z) => {
    if (Math.abs(x - PITCH.x - 14) < 2.2 && Math.abs(z - PITCH.z - PITCH.rz - 4.2) < 1.6) return null; // under the tea stall
    let y = -.04, tall = .19 + .17 * Math.sin(x * .21 + Math.sin(z * .13) * 2) ** 2; if (Math.abs(x) < 110 && Math.abs(z) < 110) { const l = lawns.find(l => x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1); if (!l) return null; y = .16; tall *= .75;
      // Trodden short along the pavement, with gaps, so a lawn does not end like a hedge.
      const e = Math.min(x - l.x0, l.x1 - x, z - l.z0, l.z1 - z) + .5 * Math.sin(x * 1.7 + Math.sin(z * 2.3)) * Math.sin(z * 1.9 + Math.sin(x * 1.3) * 1.4); if (e < .22) return null; tall *= .32 + .68 * Math.min(1, e / 1.9); }
    else if (x > PITCH.x0 && x < PITCH.x1 && z > PITCH.z0 && z < PITCH.z1) { const dx = (x - PITCH.x) / PITCH.rx, dz = (z - PITCH.z) / PITCH.rz; if (dx * dx + dz * dz < 1.03) { if (Math.abs(x - PITCH.x) < 12 && Math.abs(z - PITCH.z) < 2.1) return null; tall = .085; } }
    else if (z > 115.6 || Math.hypot(x - LAKE.x, z - LAKE.z) < 36 || x > -218.5 && x < -133.5 && z > -57.5 && z < 3 || Math.abs(z + 129) < 3 || Math.abs(x) < 41 && z < -122 && z > -129 || EDGES.some(e => toEdge(e, x, z).d < e.half + .5)) return null;
    if (lotAt(x, z, .3) || [...PAVED, ...FLOOR, ...BANKED, ...SPRAYED].some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1)) return null; for (const b of near(x, z).boxes) if (x > b.x0 - .9 && x < b.x1 + .9 && z > b.z0 - 1.4 && z < b.z1 + 1.4) return null; return [y, tall];
  };
  const small = matchMedia('(pointer: coarse)').matches, turf = new Grass(scene, lawn, { tier: small ? 'phone' : modest ? 'medium' : 'high' });

  return {
    workshop,
    foliage: { palm: grove, tree: oak[1][0] }, turf, clinic, branch, boxes, plot, shades, posts, holes, crowd: [], water, lake, spots, boards, fronts, near, bounds: { x0: -248, x1: 248, z0: -117.6, z1: 137.5, jetty: JETTY },
    // Road surface under a point: 0 road, 1 pavement, 2 off-road
    surface(x, z) { let kind = lotAt(x, z) ? 1 : 2; for (const e of EDGES) { const d = toEdge(e, x, z).d; if (d < e.half) return 0; if (d < ROAD + WALK && e.half === ROAD) kind = 1; } return kind; },
    height(x, z, s) { if (z > JETTY.z0 && z < JETTY.z1 + .4 && Math.abs(x - JETTY.x) < JETTY.w + .15) return deck(z); const u = s ?? this.surface(x, z); return u === 0 ? 0 : u === 1 ? lotAt(x, z)?.y ?? .14 : Math.abs(x) < 104 && Math.abs(z) < 104 ? .17 : Math.abs(x - WADIYA.x) < 6.5 && Math.abs(z - WADIYA.z) < 4.3 ? .1 : z > 131 ? -.04 - (z - 131) * .05 : -.04; },
    // Hold the train at a place on the line, or let it run again with null.
    rail(x) { loco.hold(x); }, train: loco,
    setNight(n) { boardsLit.emissiveIntensity = n * .55; walls.material.emissiveIntensity = n * .16; // the boards are lit in the evening
      if (pour) { pour(this); pour = null; } boards.sea.glow(n); pools.material.opacity = n * .62; pools.visible = n > .02; },
    // The same people never appear twice: whoever is acting in the story leaves their seat at the tables and behind the counter.
    double(who) { const { sea, seaCards, keeper, guests } = boards; keeper.visible = !who.has('mudalali'); if (!sea.busy) sea.guest.visible = !who.has('chaminda'); if (!seaCards.busy) seaCards.others.visible = guests.regulars && !who.has('siri') && !who.has('bandu'); if (guests.cards) guests.cards.visible = !seaCards.busy; },
    update(dt, t, body) {
      grove.tick(dt, eye.at);
      if (boards.guests.cards) boards.guests.cards.visible = !boards.seaCards.busy; // whoever sat there gets up while you play
      boards.guests.tick(dt, Math.hypot(WADIYA.x - body.x, WADIYA.z - body.z));
      for (const b of [boards.sea, boards.shop]) b.idle(dt, Math.hypot(b.group.position.x - body.x, b.group.position.z - body.z));
      for (const b of [boards.seaCards, boards.shopCards]) b.idle(Math.hypot(b.group.position.x - body.x, b.group.position.z - body.z));
      loco.update(dt, t, body); water.material.uniforms.t.value = t;
    },
  };
}

// Leaves are small textured cards, cut out by their alpha, shaded with UE5 Two-Sided Foliage waxy specular & sunlit subsurface translucency.
export function leafMaterial(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = painted(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ map: t, alphaTest: .38, side: THREE.DoubleSide, roughness: .62, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, air, { uTime: shared.time, uSunD: shared.sunDir, uSunC: shared.sun, uNight: shared.night, uWet: shared.wet });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vLW;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float far = length(position.xz);
          transformed += vec3(sin(uTime*1.3+instanceMatrix[3].x+position.y),sin(uTime*2.1+position.x*1.5+instanceMatrix[3].z)*.7,cos(uTime*1.1+position.z))*.035*far;
          vLW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
        #else
          vLW = (modelMatrix * vec4(transformed, 1.)).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunD, uSunC; uniform float uNight, uWet; varying vec3 vLW;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <opaque_fragment>', 'vec3 vDirL = normalize(vLW - cameraPosition); float sssBack = pow(max(dot(vDirL, uSunD), 0.), 3.4); float sssWrap = .25 + .75 * max(0., dot(vDirL, uSunD)); outgoingLight += diffuseColor.rgb * vec3(1.12, 1.18, .44) * uSunC * (sssBack * .68 + sssWrap * .14) * (1. - uNight * .9);\n#include <opaque_fragment>')
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          float ueFog = smoothstep(fogNear, fogFar, vFogDepth);
          float sunScat = pow(max(dot(normalize(vLW - cameraPosition), uSunD), 0.), 6.) * (1. - uNight) * (1. - uWet * .65);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor + uSunC * vec3(1., .84, .62) * sunScat * .26, ueFog);
        #endif`);
  };
  return m;
}
export const cards = () => ({ p: [], n: [], u: [], quad(P, N, U) { for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(...P[i]); this.n.push(...N[i]); this.u.push(...U[i]); } }, geometry() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); return g; } });
// The leaves of palms until the scanned ones have come: a green one on the left, a dead one on the right.
function palmLeaf() {
  const r = random(3), leaf = (g, dead) => {
    g.lineCap = 'round';
    for (let i = 0; i < 96; i++) {
      const y = 508 - i * 5.2, w = Math.min(1, (i + 5) / 18) * Math.min(1, (98 - i) / 36);
      for (const s of [-1, 1]) {
        const hue = (dead ? 34 : 68) + r() * (dead ? 8 : 26), sat = 34 + r() * 18, lig = (dead ? 24 : 21) + r() * 20;
        const grd = g.createLinearGradient(128, y, 128 + s * 124 * w, y - 34);
        grd.addColorStop(0, `hsl(${hue - 4},${sat}%,${lig - 3}%)`);
        grd.addColorStop(0.75, `hsl(${hue},${sat + 4}%,${lig + 5}%)`);
        grd.addColorStop(1, `hsl(${hue - 8},${sat - 4}%,${lig + 10}%)`);
        g.strokeStyle = grd; g.lineWidth = 4.2 + w * 2.2;
        g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 62 * w, y - 19, 128 + s * 124 * w, y - 36 + r() * 11); g.stroke();
      }
    }
    const spine = g.createLinearGradient(122, 0, 134, 0); spine.addColorStop(0, '#6a6830'); spine.addColorStop(0.5, '#b4af5c'); spine.addColorStop(1, '#6a6830');
    g.strokeStyle = spine; g.lineWidth = 9; g.beginPath(); g.moveTo(128, 512); g.lineTo(128, 10); g.stroke();
  };
  return leafMaterial(g => { leaf(g, false); g.translate(256, 0); leaf(g, true); }, 512, 512);
}
function treeModel() {
  // A short trunk, limbs that fork, and a loose crown: many small sprays of leaves round the ends of the limbs, open enough to see the sky through.
  const b = new Builder(M.bark), k = cards(), r = random(9), bark = '#6d5440', tips = [[0, 4.5, 0, 1.25], [1.35, 3.7, .55, 1.05], [-1.35, 3.8, -.4, 1.1], [.25, 3.6, -1.35, 1], [-.35, 3.5, 1.35, 1], [1.05, 4.75, -.7, .85], [-.85, 4.95, .65, .85], [1.75, 2.95, -.55, .72], [-1.85, 2.9, .5, .72]];
  b.rod([0, -.2, 0], [.06, 1.0, .02], .21, bark).rod([.06, .95, .02], [0, 1.9, 0], .165, bark); for (const s of [0, 1, 2, 3, 4]) b.rod([0, .05, 0], [Math.cos(s * 1.26) * .42, -.1, Math.sin(s * 1.26) * .42], .07, bark);
  for (const [i, [x, y, z]] of tips.entries()) { const e = [x * .48, 1.7 + (y - 1.7) * .52, z * .48]; b.rod([0, 1.7, 0], e, i < 5 ? .085 : .06, bark).rod(e, [x * .92, y - .15, z * .92], i < 5 ? .05 : .035, bark); }
  for (const [cx, cy, cz, R] of tips) { b.blob(cx, cy - .1, cz, R * .46, R * .34, R * .46, '#38552a', { m: M.leaf, shade: .5, detail: 0 });
    for (let i = 0; i < 24; i++) { const u = r() * 1.7 - .7, a = r() * 6.283, q = Math.sqrt(Math.max(0, 1 - u * u)), n = [q * Math.cos(a), u, q * Math.sin(a)], d = .55 + r() * .5, P = [cx + n[0] * R * d, cy + n[1] * R * d * .72, cz + n[2] * R * d], N = new THREE.Vector3(...n), T = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(N).normalize(), U = N.clone().multiplyScalar(.7).add(new THREE.Vector3(r() - .5, r() - .8, r() - .5)).cross(T).normalize(), s = .4 + r() * .2, at = (i, j) => [P[0] + (T.x * i + U.x * j) * s, P[1] + (T.y * i + U.y * j) * s, P[2] + (T.z * i + U.z * j) * s], C = [P[0] * .3, (P[1] - 3.3) * .42 + .55, P[2] * .3], l = Math.hypot(...C), nn = C.map(v => v / l); k.quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [nn, nn, nn, nn], [[0, 0], [1, 0], [1, 1], [0, 1]]); } }
  // One spray: twigs from the middle of the lower edge, detailed veined leaves in pairs along them.
  const mat = leafMaterial(g => {
    const leaf = (x, y, a, L, young) => {
      g.save(); g.translate(x, y); g.rotate(a);
      const hue = young ? 68 + r() * 18 : 76 + r() * 28, sat = 36 + r() * 18, li = young ? 34 + r() * 14 : 21 + r() * 22;
      const lg = g.createLinearGradient(0, -L * .3, L, L * .3);
      lg.addColorStop(0, `hsl(${hue},${sat}%,${li - 4}%)`); lg.addColorStop(.55, `hsl(${hue},${sat + 4}%,${li + 5}%)`); lg.addColorStop(1, `hsl(${hue - 4},${sat}%,${li + 9}%)`);
      g.fillStyle = lg; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * .45, -L * .36, L, 0); g.quadraticCurveTo(L * .45, L * .36, 0, 0); g.fill();
      g.strokeStyle = `hsla(${hue},46%,${li + 18}%,.55)`; g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, 0); g.lineTo(L * .92, 0);
      for (const v of [.28, .5, .72]) { g.moveTo(L * v, 0); g.lineTo(L * (v + .14), -L * .14); g.moveTo(L * v, 0); g.lineTo(L * (v + .14), L * .14); }
      g.stroke(); g.restore();
    };
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i - 4.5) * .34 + (r() - .5) * .18, L = 192 + r() * 52, sx = 256, sy = 434, bend = (i - 4.5) * .048;
      g.strokeStyle = '#58462c'; g.lineWidth = 3.8; g.beginPath(); g.moveTo(sx, sy); const pts = [];
      for (let q = 1; q <= 8; q++) { const f = q / 8 * L * (1 + .52 * Math.abs(Math.sin(a))), A = a + bend * q; pts.push([sx + Math.cos(A) * f, sy + Math.sin(A) * f, A, q >= 7]); g.lineTo(pts.at(-1)[0], pts.at(-1)[1]); }
      g.stroke();
      for (const [x, y, A, young] of pts) for (const s of [-1, 1]) leaf(x, y, A + s * (.68 + r() * .5), 50 + r() * 24, young);
      leaf(pts.at(-1)[0], pts.at(-1)[1], pts.at(-1)[2], 58, true);
    }
  }, 512, 512);
  return [[b.geometry(), paint], [k.geometry(), mat]];
}
// A tuft of rice: three crossed cards of thin blades with golden grain tips.
function riceModel() {
  const k = cards(), r = random(21); for (let i = 0; i < 3; i++) { const a = i * 1.047 + .3, c = Math.cos(a) * .62, s = Math.sin(a) * .62, n = [[s * .3, .95, -c * .3]]; k.quad([[-c, .02, -s], [c, .02, s], [c * 1.12, 1, s * 1.12], [-c * 1.12, 1, -s * 1.12]], [n[0], n[0], n[0], n[0]], [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  return [k.geometry(), leafMaterial(g => {
    g.lineCap = 'round';
    for (let i = 0; i < 120; i++) {
      const x = 18 + r() * 220, h = 96 + r() * 144, lean = (x - 128) * .28 + (r() - .5) * 68;
      const hue = 66 + r() * 26, sat = 38 + r() * 18, lig = 25 + r() * 19;
      const grd = g.createLinearGradient(0, 256, 0, 256 - h);
      grd.addColorStop(0, `hsl(${hue + 6},${sat}%,${lig - 6}%)`);
      grd.addColorStop(0.8, `hsl(${hue},${sat + 4}%,${lig + 6}%)`);
      grd.addColorStop(1, `hsl(${52 + r() * 14},${sat + 8}%,${lig + 14}%)`);
      g.strokeStyle = grd; g.lineWidth = 4.2 + r() * 3.0;
      g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + lean * .26, 256 - h * .7, x + lean, 256 - h); g.stroke();
    }
  }, 256, 256)];
}
// Garden bushes: a dome of leaf sprays, some of them in flower.
function hedge(scene, material, list) {
  const k = cards(), r = random(31), f = new Builder(M.plain); f.low = true; for (let i = 0; i < 34; i++) { const u = r() * .95, a = i * 2.4, q = Math.sqrt(1 - u * u), n = [q * Math.cos(a), u, q * Math.sin(a)], d = .62 + r() * .3, P = n.map(v => v * d), N = new THREE.Vector3(...n), T = new THREE.Vector3(r() - .5, r() - .5, r() - .5).cross(N).normalize(), U = N.clone().multiplyScalar(.8).add(new THREE.Vector3(0, .5, 0)).cross(T).normalize(), s = .42 + r() * .14, at = (i, j) => [0, 1, 2].map(q => P[q] + (T.getComponent(q) * i + U.getComponent(q) * j) * s), nn = [n[0] * .7, .55 + n[1] * .6, n[2] * .7]; k.quad([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [nn, nn, nn, nn], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (let e = 0; e < 2; e++) { const t = a + r() * 1.2, h = .25 + r() * .72, w = Math.sqrt(Math.max(.05, 1 - h * h)) * (.98 + r() * .12); const N = new THREE.Vector3(Math.cos(t) * w, h, Math.sin(t) * w), O = N.clone().normalize(), A = new THREE.Vector3(0, 1, .01).cross(O).normalize(), B = O.clone().cross(A), to = (q, l, out) => N.clone().addScaledVector(A, Math.cos(q) * l).addScaledVector(B, Math.sin(q) * l).addScaledVector(O, out).toArray(); for (let p = 0; p < 5; p++) f.tri(to(p * 1.257, .012, .03), to(p * 1.257 - .5, .085, .05), to(p * 1.257 + .5, .085, .05), '#ffffff'); } }
  const o = new THREE.Object3D(), all = (g, m, l, color) => { const M3 = new THREE.InstancedMesh(g, m, l.length); l.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.y = p.x * 3.7; o.scale.set(p.a, p.h * 1.15, p.c); o.updateMatrix(); M3.setMatrixAt(i, o.matrix); M3.setColorAt(i, color(p)); }); M3.castShadow = M3.receiveShadow = true; M3.computeBoundingSphere(); scene.add(still(M3)); };
  all(k.geometry(), material, list, p => tone.setHSL(.19 + Math.sin(p.x * 5 + p.z) * .05, .25, .8)); const bloom = list.filter(p => !LEAF.includes(p.color)); all(f.geometry(), paintTwoSided, bloom, p => tone.set(p.color));
}
const tone = new THREE.Color();
function scatter(scene, geometry, material, list, cast = true, tones = material !== paint) {
  // Split into regions so off-screen ones are skipped.
  const groups = new Map(); for (const o of list) { const k = `${Math.floor(o.x / 85)},${Math.floor(o.z / 85)}`; (groups.get(k) ?? groups.set(k, []).get(k)).push(o); }
  for (const part of groups.values()) { const m = new THREE.InstancedMesh(geometry, material, part.length), o = new THREE.Object3D(); part.forEach((p, i) => { o.position.set(p.x, 0, p.z); o.rotation.y = p.r; o.scale.setScalar(p.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (tones) m.setColorAt(i, tone.setHSL(.2 + Math.sin(p.x * 7.3 + p.z) * .06, .28, .84 + Math.sin(p.x * 3.1 + p.z * 5.7) * .1)); }); m.castShadow = cast; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(still(m)); }
}
function signMesh(scene, signs) {
  const p = [], uv = [], n = [], up = new THREE.Vector3(0, 1, 0);
  for (const s of signs) {
    const w = s.w / 2, h = w / 4, u = s.id % 2 / 2, v = 1 - Math.floor(s.id / 2) / ROWS, q = [[-w, -h, u, v - 1 / ROWS], [w, -h, u + .5, v - 1 / ROWS], [w, h, u + .5, v], [-w, h, u, v]];
    for (const i of [0, 1, 2, 0, 2, 3]) { const c = new THREE.Vector3(q[i][0], q[i][1], .06).applyAxisAngle(up, s.turn); p.push(c.x + s.x, c.y + s.y, c.z + s.z); uv.push(q[i][2], q[i][3]); n.push(Math.sin(s.turn), 0, Math.cos(s.turn)); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  const m = signMaterial(); m.emissiveMap = m.map; m.emissive.set('#ffe2b8'); m.emissiveIntensity = 0; scene.add(new THREE.Mesh(g, m)); return m;
}
function sea() {
  const m = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, fog: { value: new THREE.Color() }, sky: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, lit: { value: 1 }, onFilm, near: { value: 140 }, far: { value: 460 } },
    vertexShader: 'varying vec3 w; varying float d; void main(){ vec4 p = modelMatrix*vec4(position,1.); w=p.xyz; vec4 q=viewMatrix*p; d=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: `varying vec3 w; varying float d; uniform float t, lit, near, far; uniform vec3 fog, sky, sun, dir; ${UNFILM}
      float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
      float hgt(vec2 p){
        float w1 = sin(p.y*.26 + t*.85 + noise(p*.06)*2.4)*.56;
        float w2 = noise(p*vec2(.22,.28)+vec2(t*.22,t*.34))*1.05;
        float w3 = noise(p*vec2(.64,.95)-vec2(t*.34,-t*.52))*.46;
        float w4 = noise(p*2.3+vec2(t*.68,-t*.42))*.16;
        float w5 = noise(p*5.8-vec2(t*.95,t*.75))*.055;
        float w6 = noise(p*13.5+vec2(t*1.2,-t*1.1))*.02;
        return w1+w2+w3+w4+w5+w6;
      }
      float caustic(vec2 p){
        float a = abs(noise(p*1.4 + vec2(t*.38, -t*.28)) - .5);
        float b = abs(noise(p*2.1 - vec2(t*.26, t*.42) + 7.3) - .5);
        return pow(max(0., 1. - min(a, b) * 2.), 5.5);
      }
      void main(){
        float off = w.z-139.+sin(w.x*.09)*1.1+noise(w.xz*.3)*1.2, e=.25, fade=1.-smoothstep(65.,300.,d);
        float h=hgt(w.xz);
        vec3 n=normalize(vec3((h-hgt(w.xz+vec2(e,0.)))*fade,e*1.40,(h-hgt(w.xz+vec2(0.,e)))*fade)), v=normalize(cameraPosition-w);
        // UE5 SingleLayerWater optical absorption: sunlit shallow sand + dancing caustics -> turquoise -> deep Indian Ocean indigo
        vec3 shallow = vec3(.12,.48,.43), midWater = vec3(.028,.21,.27), deep = vec3(.009,.065,.13);
        vec3 body = mix(shallow, midWater, smoothstep(2.,24.,off));
        body = mix(body, deep, smoothstep(18.,76.,off)) * (.30+.70*lit);
        vec3 sandBed = vec3(.62,.52,.36) * (.30+.70*lit);
        float causMask = smoothstep(-1.5, 2.5, off) * (1. - smoothstep(4., 15., off)) * (1. - smoothstep(20., 85., d));
        sandBed += sun * caustic(w.xz * .75) * causMask * .55 * lit;
        body = mix(sandBed, body, smoothstep(-1.2, 7.2, off));
        // Emerald subsurface wave-crest translucency
        float crest = smoothstep(.55, 1.55, h);
        float sss = pow(max(0., dot(v, -dir + n*.45)), 3.0) * crest * (1.-smoothstep(0.,95.,d)*.4);
        body += vec3(.04,.44,.38) * sun * sss * .78 * lit;
        // Fresnel sky reflection + dual-lobe GGX-style solar glitter path
        float fr = .022+.978*pow(1.-max(dot(n,v),0.),5.);
        vec3 refSky = mix(sky, fog, .16);
        vec3 c = mix(body, refSky, clamp(fr,0.,.90));
        vec3 halfV = normalize(v+dir);
        float specBroad = pow(max(dot(n,halfV),0.),120.)*1.2;
        float specSharp = pow(max(dot(n,halfV),0.),580.)*3.8;
        c += sun * (specBroad + specSharp * .55) * lit;
        // Multi-layered surf breakers, double-wash receding foam & open-ocean whitecaps
        float roll = sin(off*.36+t*.78+noise(vec2(w.x*.05,t*.07))*5.);
        float lace = noise(w.xz*2.6+t*.42)*.52 + noise(w.xz*6.8-t*.3)*.30 + noise(w.xz*16.)*.18;
        float swash1 = (1.-smoothstep(0.,2.4,abs(off-1.5-sin(t*.72+w.x*.05)*1.6))) * smoothstep(.18,.56,lace);
        float swash2 = (1.-smoothstep(0.,1.8,abs(off-5.2-sin(t*.72+w.x*.05+1.8)*1.4))) * smoothstep(.32,.66,lace) * .65;
        float breaker = smoothstep(.83,1.,roll) * smoothstep(46.,4.,off) * smoothstep(.26,.60,lace);
        float cap = smoothstep(1.38,1.72,h) * smoothstep(12.,48.,off) * smoothstep(.40,.72,lace) * .48;
        float foam = clamp(swash1 + swash2 + breaker + cap, 0., .94);
        c = mix(c, vec3(.94,.97,.96)*(.28+.72*lit), foam);
        // UE5 directional sun inscattering in horizon haze
        float sunHaze = pow(max(dot(-v, dir), 0.), 6.) * lit * .22;
        vec3 fogTint = fog + sun * vec3(1., .84, .62) * sunHaze;
        gl_FragColor = vec4(unfilm(mix(c,fogTint,smoothstep(near,far,d)))+sun*specSharp*.85*lit*onFilm,1.);
        #include <colorspace_fragment>
      }`,
  });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1200, 460).rotateX(-Math.PI / 2), m); s.position.set(0, -.42, 137 + 230); return s;
}
