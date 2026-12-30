// The Omi table as a real thing in the world: cloth, printed cards, and the three people who sit round it.
import * as THREE from 'three';
import { person, pose, reach } from './models.js';
import { Seat } from './board.js';

const CW = 256, CH = 364, COLS = 9, ORDER = ['S', 'H', 'C', 'D'], INK = { S: '#17181c', C: '#17181c', H: '#b8231a', D: '#b8231a' }, LETTER = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };
export const SHAPE = {
  H: 'M0 .47C-.66 .06-.52-.46-.25-.46C-.11-.46-.02-.36 0-.24C.02-.36 .11-.46 .25-.46C.52-.46 .66 .06 0 .47Z', D: 'M0-.5Q.14-.2 .38 0Q.14 .2 0 .5Q-.14 .2-.38 0Q-.14-.2 0-.5Z',
  S: 'M0-.5C.1-.27 .48-.09 .48 .14C.48 .31 .32 .38 .2 .35C.12 .33 .06 .29 .035 .21C.045 .36 .09 .44 .17 .5L-.17 .5C-.09 .44-.045 .36-.035 .21C-.06 .29-.12 .33-.2 .35C-.32 .38-.48 .31-.48 .14C-.48-.09-.1-.27 0-.5Z',
  C: 'M-.045 .12A.225 .225 0 1 1-.15-.1A.225 .225 0 1 1 .15-.1A.225 .225 0 1 1 .045 .12C.055 .33 .09 .43 .18 .5L-.18 .5C-.09 .43-.055 .33-.045 .12Z',
};
export const suitIcon = s => `<svg class="suit ${s}" viewBox="-.54 -.54 1.08 1.08" aria-hidden="true"><path d="${SHAPE[s]}"/></svg>`;
const PIPS = { 7: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [1, 5], [3, 5]], 8: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3], [2, 4], [1, 5], [3, 5]], 9: [[1, 1], [3, 1], [1, 2.33], [3, 2.33], [2, 3], [1, 3.66], [3, 3.66], [1, 5], [3, 5]], 10: [[1, 1], [3, 1], [2, 1.66], [1, 2.33], [3, 2.33], [1, 3.66], [3, 3.66], [2, 4.33], [1, 5], [3, 5]] };
const paths = {}, mark = (g, s, x, y, size, turned) => { g.save(); g.translate(x, y); if (turned) g.rotate(Math.PI); g.scale(size, size); g.fill(paths[s] ??= new Path2D(SHAPE[s])); g.restore(); };

// The upper half of a court card, drawn upwards from the middle line: a Kandyan king, a lady in osariya, and a drummer.
const ROBE = { S: ['#20335f', '#d8a93a'], H: ['#a4231b', '#e3b548'], C: ['#1f5a45', '#d8a93a'], D: ['#b5561a', '#f0cd6a'] };
function court(g, r, s) {
  const [cloth, gold] = ROBE[s], skin = '#a8683f', dark = '#1b120e', p = (d, fill, line, w = 2) => { const q = new Path2D(d); if (fill) { g.fillStyle = fill; g.fill(q); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(q); } }, dot = (x, y, a, c, b = a) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); };
  p('M-74 0C-72-36-52-50-24-55L24-55C52-50 72-36 74 0Z', cloth, dark); // shoulders
  if (r === 13) { p('M-74 0C-72-34-58-46-46-50L-30 0ZM74 0C72-34 58-46 46-50L30 0Z', gold, dark, 1.5); p('M-14-54L0 0L14-54Z', '#f4ead2', dark, 1.5); for (let i = 0; i < 4; i++) { dot(-52 + i * 3, -8 - i * 10, 3, cloth); dot(52 - i * 3, -8 - i * 10, 3, cloth); } for (const x of [-9, 0, 9]) dot(x, -46 + Math.abs(x) * -.3 + 4, 3.4, gold); dot(0, -30, 6, gold); dot(0, -30, 3, '#b8231a'); }
  if (r === 12) { p('M-26-55C-20-30 34-20 66 0L74 0C70-36 52-50 24-55Z', gold, dark, 1.5); for (let i = 0; i < 5; i++) dot(4 + i * 13, -38 + i * 7.6, 2.6, cloth); p('M-22-54Q0-30 22-54', null, gold, 5); p('M-16-55Q0-42 16-55', null, '#fff3cf', 2.5); dot(0, -37, 5, '#b8231a'); }
  if (r === 11) { p('M-30-54L46 0L70 0L-14-56Z', gold, dark, 1.5); p('M-18-55Q0-44 18-55', null, '#f4ead2', 4); g.save(); g.translate(-46, -14); g.rotate(-.35); p('M-20-13Q0-20 20-13L20 13Q0 20-20 13Z', '#8c4a22', dark, 1.5); for (const x of [-20, 20]) dot(x, 0, 5, '#f0dfb8', 13); for (const x of [-10, 0, 10]) p(`M${x}-15L${x + 5} 15`, null, '#e9d6a6', 1.4); g.restore(); }
  p('M-10-62L-11-48Q0-41 11-48L10-62Z', '#935731'); if (r === 12) { p('M-24-84C-28-116 28-116 24-84C27-66 20-58 14-56L-14-56C-20-58-27-66-24-84Z', dark); }
  p('M-19-88C-20-68-10-54 0-54C10-54 20-68 19-88C18-106-18-106-19-88Z', skin, dark, 1.4);
  if (r === 13) { p('M-19-82C-20-60-10-44 0-44C10-44 20-60 19-82C15-74 9-73 0-73C-9-73-15-74-19-82Z', '#e7e2d6', '#8d867a', 1.2); p('M-6-66Q0-63 6-66', null, '#7c2f22', 2.4); } else p(r === 12 ? 'M-5-65Q0-60 5-65Q0-68-5-65Z' : 'M-6-64Q0-60 6-64', r === 12 ? '#a3201c' : null, r === 12 ? null : '#6d2a1c', 2);
  if (r === 11) p('M-11-70Q-5-75 0-71Q5-75 11-70Q5-69 0-70Q-5-69-11-70Z', dark);
  for (const x of [-7.5, 7.5]) { p(`M${x - 5}-84Q${x}-89 ${x + 5}-84Q${x}-81 ${x - 5}-84Z`, '#fff', dark, 1.2); dot(x, -84.4, 2, dark); p(`M${x - 6}-91Q${x}-95 ${x + 6}-91`, null, r === 13 ? '#a59e90' : dark, 2); } p('M-1-83L-3-73Q0-71 3-73', null, '#74401f', 1.5);
  if (r === 13) { p('M-40-101Q0-118 40-101Q34-93 0-96Q-34-93-40-101Z', gold, dark, 1.5); p('M-27-105Q-31-124-14-122Q0-134 14-122Q31-124 27-105Q0-114-27-105Z', cloth, dark, 1.5); for (const x of [-16, 0, 16]) dot(x, -112 - (x ? 0 : 3), 3.2, gold); p('M0-129L0-138', null, gold, 3); dot(0, -139, 4, gold); }
  if (r === 12) { p('M-20-94Q0-112 20-94Q10-104 0-101Q-10-104-20-94Z', dark); p('M0-107L0-95', null, gold, 2.4); dot(0, -94, 3.4, gold); for (const x of [-20, 20]) { dot(x, -76, 3.4, gold); dot(x, -69, 2.4, gold); } for (const [x, y] of [[20, -108], [27, -102], [25, -112]]) dot(x, y, 5, '#fff7e4'); dot(24, -107, 2.6, gold); }
  if (r === 11) { p('M-23-92C-28-120 26-124 23-92Q0-104-23-92Z', '#b8231a', dark, 1.5); p('M-22-96Q0-110 22-100M-19-106Q2-118 20-108', null, '#f0cd6a', 2.4); p('M20-96Q36-92 34-74Q28-84 19-88Z', '#b8231a', dark, 1.3); }
}
function drawFace(g, c) {
  const m = INK[c.s], r = LETTER[c.r] ?? String(c.r); g.fillStyle = m;
  for (const turned of [0, 1]) { g.save(); if (turned) { g.translate(CW, CH); g.rotate(Math.PI); } g.font = '700 58px "Times New Roman", Tinos, serif'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.save(); g.translate(30, 56); if (r === '10') g.scale(.78, 1); g.fillText(r, 0, 0); g.restore(); mark(g, c.s, 30, 84, 34); g.restore(); }
  if (PIPS[c.r]) { for (const [x, y] of PIPS[c.r]) mark(g, c.s, 82 + (x - 1) * 46, 64 + (y - 1) * 59, 50, y > 3); return; }
  if (c.r === 14) { mark(g, c.s, CW / 2, CH / 2, 128); g.strokeStyle = '#c79a3a'; g.lineWidth = 2; for (const R of [92, 98]) { g.beginPath(); g.arc(CW / 2, CH / 2, R, 0, 7); g.stroke(); } for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; g.fillStyle = '#c79a3a'; g.beginPath(); g.arc(CW / 2 + Math.cos(a) * 108, CH / 2 + Math.sin(a) * 108, i % 2 ? 2.4 : 4, 0, 7); g.fill(); } return; }
  const X = 54, Y = 34, W = CW - X * 2, H = CH - Y * 2; g.save(); g.beginPath(); g.rect(X, Y, W, H); g.fillStyle = '#f7e9c4'; g.fill(); g.clip(); g.strokeStyle = 'rgba(170,120,40,.28)'; g.lineWidth = 1.5; for (let i = -8; i < 22; i++) { g.beginPath(); g.moveTo(X + i * 14, Y); g.lineTo(X + i * 14 + H * .5, Y + H); g.moveTo(X + i * 14, Y); g.lineTo(X + i * 14 - H * .5, Y + H); g.stroke(); }
  for (const turned of [0, 1]) { g.save(); g.beginPath(); g.rect(X, turned ? CH / 2 : Y, W, H / 2); g.clip(); g.translate(CW / 2, CH / 2); if (turned) g.rotate(Math.PI); court(g, c.r, c.s); g.fillStyle = m; mark(g, c.s, -W / 2 + 23, -H / 2 + 25, 36); g.restore(); }
  g.fillStyle = ROBE[c.s][1]; g.fillRect(X, CH / 2 - 3.5, W, 7); g.fillStyle = '#1b120e'; g.fillRect(X, CH / 2 - 4.5, W, 1.2); g.fillRect(X, CH / 2 + 3.4, W, 1.2); g.restore(); g.strokeStyle = m; g.lineWidth = 2.4; g.strokeRect(X, Y, W, H);
}
function drawBack(g) {
  g.fillStyle = '#7d1b17'; g.beginPath(); g.roundRect(13, 13, CW - 26, CH - 26, 12); g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(240,196,96,.5)'; g.lineWidth = 2; for (let y = 0; y < 13; y++) for (let x = 0; x < 9; x++) { const X = x * 32 + (y % 2) * 16, Y = y * 30; for (const R of [15, 9]) { g.beginPath(); g.arc(X, Y, R, 0, 7); g.stroke(); } } g.restore();
  g.strokeStyle = '#ecc163'; g.lineWidth = 4; g.beginPath(); g.roundRect(20, 20, CW - 40, CH - 40, 8); g.stroke(); g.translate(CW / 2, CH / 2); g.fillStyle = '#5d110f'; g.beginPath(); g.arc(0, 0, 66, 0, 7); g.fill(); g.stroke();
  for (const [n, a, b, c] of [[12, 60, 13, '#ecc163'], [8, 44, 12, '#c4362b'], [8, 28, 7, '#f7e3ae']]) for (let i = 0; i < n; i++) { g.save(); g.rotate(i * Math.PI * 2 / n); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-b, -a * .6, 0, -a); g.quadraticCurveTo(b, -a * .6, 0, 0); g.fill(); g.restore(); } g.fillStyle = '#ecc163'; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
}
let sheet; // every face, then the back, on one picture that the table and the hand on the screen share
function cards() {
  if (sheet) return sheet; const c = document.createElement('canvas'); c.width = CW * COLS; c.height = CH * 4; const g = c.getContext('2d');
  for (let i = 0; i < 33; i++) { const back = i === 32, col = back ? 8 : i % 8, row = back ? 0 : i >> 3; g.save(); g.translate(col * CW, row * CH); g.beginPath(); g.roundRect(3, 3, CW - 6, CH - 6, 20); g.fillStyle = '#fdfaf1'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(60,44,24,.35)'; g.stroke(); back ? drawBack(g) : drawFace(g, { s: ORDER[row], r: col + 7 }); g.restore(); }
  return sheet = c;
}
const cell = c => c ? [c.r - 7, ORDER.indexOf(c.s)] : [8, 0];
export function cardPicture(c) { const o = document.createElement('canvas'), [x, y] = cell(c); o.width = CW; o.height = CH; o.getContext('2d').drawImage(cards(), x * CW, y * CH, CW, CH, 0, 0, CW, CH); return o; }

export const W = .15, H = W * CH / CW, TOP = .7685; // a card on the table, larger than life so it can be read; height of the cloth
function printed(face, layers = 1) {
  const p = [], n = [], u = [], quad = (c, y, up) => { const [cx, cy] = cell(c), x0 = cx / COLS, x1 = (cx + 1) / COLS, y1 = 1 - cy / 4, y0 = 1 - (cy + 1) / 4, a = [[-1, 1, x0, y0], [1, 1, x1, y0], [1, -1, x1, y1], [-1, 1, x0, y0], [1, -1, x1, y1], [-1, -1, x0, y1]]; for (const [x, z, s, t] of up ? a : a.reverse()) { p.push(x * W / 2, y, z * H / 2); n.push(0, up ? 1 : -1, 0); u.push(up ? s : x0 + x1 - s, t); } };
  for (let i = 0; i < layers; i++) { quad(face, i * .0016 + .0004, true); quad(null, i * .0016, false); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
const texture = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
function cloth() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), R = N / 2; g.fillStyle = '#12545a'; g.fillRect(0, 0, N, N); g.translate(R, R);
  const v = g.createRadialGradient(0, 0, 60, 0, 0, R); v.addColorStop(0, 'rgba(70,170,160,.38)'); v.addColorStop(1, 'rgba(4,22,30,.4)'); g.fillStyle = v; g.fillRect(-R, -R, N, N); const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); };
  const petals = (n, r0, r1, w, col, off = 0) => { g.fillStyle = col; for (let i = 0; i < n; i++) { g.save(); g.rotate((i + off) * Math.PI * 2 / n); g.beginPath(); g.moveTo(0, -r0); g.quadraticCurveTo(-w, -(r0 + r1) / 2, 0, -r1); g.quadraticCurveTo(w, -(r0 + r1) / 2, 0, -r0); g.fill(); g.restore(); } };
  ring(R - 36, 62, '#8c2119'); ring(R - 70, 6, '#e0b04a'); ring(R - 8, 8, '#e0b04a'); petals(44, R - 64, R - 14, 17, '#e0b04a'); petals(44, R - 58, R - 24, 8, '#8c2119'); ring(R - 84, 3, '#e0b04a'); petals(44, R - 104, R - 88, 7, 'rgba(224,176,74,.8)', .5); petals(16, 24, 116, 22, 'rgba(224,176,74,.3)'); petals(16, 24, 84, 12, 'rgba(140,33,25,.5)', .5); ring(128, 3, 'rgba(224,176,74,.34)'); ring(20, 6, 'rgba(224,176,74,.4)');
  g.globalAlpha = .06; for (let i = -R; i < R; i += 4) { g.fillStyle = i % 8 ? '#000' : '#fff'; g.fillRect(i, -R, 1.6, N); g.fillRect(-R, i, N, 1.6); } return texture(c);
}
let kit;
function parts() {
  if (kit) return kit; const map = texture(cards()), cm = cloth(), s = document.createElement('canvas'); s.width = s.height = 64; { const g = s.getContext('2d'); g.shadowColor = 'rgba(0,10,12,.9)'; g.shadowBlur = 11; g.shadowOffsetX = 100; g.fillRect(-86, 15, 36, 34); }
  const hoop = new THREE.Shape(), a = W / 2 + .007, b = H / 2 + .007, r = .015; hoop.moveTo(-a + r, -b); hoop.lineTo(a - r, -b); hoop.quadraticCurveTo(a, -b, a, -b + r); hoop.lineTo(a, b - r); hoop.quadraticCurveTo(a, b, a - r, b); hoop.lineTo(-a + r, b); hoop.quadraticCurveTo(-a, b, -a, b - r); hoop.lineTo(-a, -b + r); hoop.quadraticCurveTo(-a, -b, -a + r, -b);
  return kit = { card: new THREE.MeshStandardMaterial({ map, roughness: .46, alphaTest: .5, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .1 }), cloth: new THREE.MeshStandardMaterial({ map: cm, roughness: .93, emissiveMap: cm, emissive: '#ffffff', emissiveIntensity: .08 }), round: new THREE.CircleGeometry(.532, 48).rotateX(-Math.PI / 2), face: {}, pack: printed(null, 4), back: printed(null), soft: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(s), transparent: true, depthWrite: false }), flat: new THREE.PlaneGeometry(W * 1.75, H * 1.75).rotateX(-Math.PI / 2), hoop: new THREE.ShapeGeometry(hoop).rotateX(-Math.PI / 2), gold: new THREE.MeshBasicMaterial({ color: '#ffbe3c', toneMapped: false }) };
}

const V = new THREE.Vector3(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), euler = new THREE.Euler(), quat = (x, y, z, o = 'XYZ') => new THREE.Quaternion().setFromEuler(euler.set(x, y, z, o)), UPRIGHT = quat(-Math.PI / 2, 0, 0).multiply(quat(0, Math.PI, 0)), FAN = .52;
const SLOT = [[.012, .118, -.04], [.186, .008, -.13], [-.012, -.118, .05], [-.186, -.004, .12]], PILE = [[-.35, .27], [.37, -.25]], PLACE = [[0, .92, Math.PI], [.92, 0, -Math.PI / 2], [0, -.92, 0], [-.92, 0, Math.PI / 2]];
const soft = k => 1 - (1 - k) ** 3;

export class CardTable {
  // turn: the player sits on the side this faces. looks: who sits to the right, across and to the left. idle: what is there between games.
  constructor(scene, x, z, turn, looks, idle) {
    const k = parts(), g = this.group = new THREE.Group(); g.position.set(x, TOP, z); g.rotation.y = turn; this.looks = looks; this.others = idle; this.live = new THREE.Group(); this.live.visible = false; const top = new THREE.Mesh(k.round, k.cloth); top.receiveShadow = true; g.add(top, this.live);
    this.cards = new Map(); this.trick = []; this.flights = []; this.counts = [0, 0, 0, 0]; this.won = [0, 0]; this.turn = -1; this.t = 0; this.still = 0;
    this.shown = [['H', 13], ['H', 9], ['S', 12], ['H', 7]].map(([s, r], i) => { const m = this.card({ s, r }); m.position.set(SLOT[i][0], .001 + i * .0016, SLOT[i][1]); m.rotation.y = SLOT[i][2]; m.visible = true; return m; }); scene.add(g); g.updateMatrixWorld(true);
  }
  card(c) { const id = c.s + c.r, k = parts(); let m = this.cards.get(id); if (!m) { m = new THREE.Mesh(k.face[id] ??= printed(c), k.card); m.visible = false; m.shade = new THREE.Mesh(k.flat, k.soft); m.shade.visible = false; this.group.add(m, m.shade); this.cards.set(id, m); } return m; }
  // The people and the loose cards are only made the first time somebody sits down.
  open() {
    const k = parts(); this.busy = true; if (this.others) this.others.visible = false; for (const m of this.shown) m.visible = false;
    if (!this.guests) { this.guests = [null, ...[1, 2, 3].map(i => { const p = person({ ...this.looks[i - 1], hold: true }); p.position.set(PLACE[i][0], .7 - TOP, PLACE[i][1]); p.rotation.y = PLACE[i][2]; this.live.add(p); return Object.assign(p, { throwing: 0, lean: 0, off: i * 2.3 }); })]; const many = (geo, n) => { const m = new THREE.InstancedMesh(geo, k.card, n); m.count = 0; m.frustumCulled = false; this.live.add(m); return m; }; this.fans = many(k.back, 24); this.piles = many(k.pack, 8); this.packs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => { const m = new THREE.Mesh(k.pack, k.card); m.visible = false; this.live.add(m); return m; }); this.hoop = new THREE.Mesh(k.hoop, k.gold); this.hoop.visible = false; this.live.add(this.hoop); }
    this.live.visible = true; this.clear(); this.group.updateMatrixWorld(true); this.people(0, true);
  }
  close() { this.busy = false; if (!this.guests) return; this.clear(); this.live.visible = false; if (this.others) this.others.visible = true; for (const m of this.shown) m.visible = true; this.shown.forEach((m, i) => { m.position.set(SLOT[i][0], .001 + i * .0016, SLOT[i][1]); m.quaternion.copy(quat(0, SLOT[i][2], 0)); m.scale.setScalar(1); }); }
  clear() { this.flights.length = this.trick.length = 0; this.counts.fill(0); this.won = [0, 0]; this.turn = -1; this.hoop.visible = false; for (const m of this.cards.values()) m.visible = m.shade.visible = false; for (const m of this.packs) m.visible = false; this.stack(); this.hold(); }
  fly(m, to, q, time, { from, fq, fs, size = 1, high = .1, land, delay = 0 } = {}) { if (from) m.position.copy(from); if (fq) m.quaternion.copy(fq); if (fs) m.scale.setScalar(fs); if (m.shade) m.shade.visible = false; this.flights = this.flights.filter(f => f.m !== m); m.visible = !delay; this.flights.push({ m, a: m.position.clone(), b: to, qa: m.quaternion.clone(), qb: q, sa: m.scale.x, sb: size, t: -delay, time, high, land }); }
  // Where the middle of somebody's cards is, and how they face.
  hand(i) { if (!i) return [new THREE.Vector3(0, .3, 1.0), quat(.75, 0, 0)]; const p = this.guests[i]; m4.copy(this.group.matrixWorld).invert().multiply(p.userData.hips.matrixWorld).multiply(m5.compose(V.set(0, .325, .275), quat(-.3, 0, 0), one)); const q = new THREE.Quaternion().setFromRotationMatrix(m4); return [new THREE.Vector3().setFromMatrixPosition(m4), q, q.clone().multiply(UPRIGHT)]; }
  // Four cards at a time, thrown face down across the table.
  deal(from, i, n) { const m = this.packs.find(p => !p.visible && !this.flights.some(f => f.m === p)) ?? this.packs[0], [x, z] = PLACE[from], [X, Z] = PLACE[i]; this.fly(m, new THREE.Vector3(X * .47, .004, Z * .47), quat(0, PLACE[i][2] + Math.random() * .4, 0), .3, { from: new THREE.Vector3(x * .5, .06, z * .5), fq: quat(0, PLACE[from][2], 0), fs: .62, size: .62, high: .05, land: () => { this.fly(m, i ? this.hand(i)[0] : new THREE.Vector3(0, .25, .9), quat(-.7, PLACE[i][2] + Math.PI, 0, 'YXZ'), .24, { size: i ? FAN : 1, high: .02, land: () => { m.visible = false; this.counts[i] += n; this.hold(); } }); } }); }
  play(i, c) {
    const m = this.card(c), [x, z, a] = SLOT[i], [p, q, u] = this.hand(i), n = this.trick.length; this.counts[i] = Math.max(0, this.counts[i] - 1); if (i) this.guests[i].throwing = 1; this.hold(); this.trick.push({ i, m });
    this.fly(m, new THREE.Vector3(x + (Math.random() - .5) * .014, .003 + n * .0022, z + (Math.random() - .5) * .014), quat(0, a + (Math.random() - .5) * .14, 0), .36, { from: p, fq: i ? u : q, fs: i ? FAN : 1.05, high: i ? .05 : .02, land: () => { m.shade.visible = true; m.shade.position.set(m.position.x + .004, m.position.y - .0014, m.position.z + .005); m.shade.rotation.y = m.rotation.y; m.shade.renderOrder = n; } });
  }
  // Somebody lays the cards down and sits this hand out.
  rest(i) { this.counts[i] = 0; this.hold(); }
  best(i) { const c = this.trick.find(t => t.i === i); if (!c) return; const { m } = c, q = this.flights.find(f => f.m === m)?.qb ?? m.quaternion.clone(), [x, z] = SLOT[i]; this.fly(m, new THREE.Vector3(x, .026, z), q, .2, { size: 1.08, high: 0 }); this.hoop.userData.of = m; }
  take(i) { const pair = i % 2, n = this.won[pair], last = this.trick.length - 1; this.hoop.visible = false; this.hoop.userData.of = null; const [x, z] = PILE[pair]; this.trick.forEach(({ m }, k) => this.fly(m, new THREE.Vector3(x + n * .012, .004 + n * .006, z), quat(0, 0, Math.PI).multiply(quat(0, n % 2 ? Math.PI / 2 : 0, 0)), .42, { size: .62, high: .07, delay: k * .04 + .001, land: () => { m.visible = false; if (k === last) this.stack(); } })); for (const { m } of this.trick) m.visible = true; this.won[pair]++; this.trick = []; }
  stack() { let c = 0; [0, 1].forEach(p => { for (let k = 0; k < this.won[p] && c < 8; k++) this.piles.setMatrixAt(c++, m4.compose(V.set(PILE[p][0] + k * .012, .0065 + k * .0062, PILE[p][1]), quat(0, 0, Math.PI).multiply(quat(0, k % 2 ? Math.PI / 2 : 0, 0)), new THREE.Vector3(.62, .8, .62))); }); this.piles.count = c; this.piles.instanceMatrix.needsUpdate = true; this.piles.boundingSphere = null; }
  hold() { let c = 0; for (const i of [1, 2, 3]) { const [p, q] = this.hand(i), n = this.counts[i], s = new THREE.Vector3(FAN, FAN, FAN); for (let k = 0; k < n; k++) { const a = ((n - 1) / 2 - k) * .135; V.set(-Math.sin(a) * .105, Math.cos(a) * .105 - .105, -k * .0014).applyQuaternion(q).add(p); this.fans.setMatrixAt(c++, m4.compose(V, q.clone().multiply(quat(0, 0, a)).multiply(UPRIGHT), s)); } } this.fans.count = c; this.fans.instanceMatrix.needsUpdate = true; }
  people(dt, now) {
    this.t += dt; if (!now && Math.floor(this.t * 30) === Math.floor((this.t - dt) * 30)) return; const step = Math.max(dt, 1 / 30);
    for (const i of [1, 2, 3]) {
      const p = this.guests[i], { hips, legs, hands, torso } = p.userData; pose(p, 'cards', this.t + p.off); p.lean += ((this.turn === i ? 1 : 0) - p.lean) * (1 - Math.exp(-5 * step)); torso.rotation.y = Math.sin(this.t * .5 + p.off) * .05; hips.rotation.x += .07 * p.lean; for (const l of legs) l.a.rotation.x -= .07 * p.lean;
      if (p.throwing > 0) { p.throwing = Math.max(0, p.throwing - step * 1.9); const k = Math.sin(Math.min(1, (1 - p.throwing) * 1.25) * Math.PI) ** .8; if (k > .03) { hips.rotation.x += .16 * k; for (const l of legs) l.a.rotation.x -= .16 * k; hands[0].w.quaternion.identity(); reach(p, 0, new THREE.Vector3(-.052, .2, .27).lerp(new THREE.Vector3(.0, .14, .56), k), .33); } } p.updateMatrixWorld(true);
    } this.hold();
  }
  tick(dt) {
    this.people(dt); const done = []; for (const f of this.flights) { const was = f.t; f.t += dt; if (f.t < 0) continue; if (was < 0) f.m.visible = true; const k = Math.min(1, f.t / f.time), e = soft(k); f.m.position.lerpVectors(f.a, f.b, e); f.m.position.y += Math.sin(e * Math.PI) * f.high; f.m.quaternion.slerpQuaternions(f.qa, f.qb, e); f.m.scale.setScalar(f.sa + (f.sb - f.sa) * e); if (k === 1) done.push(f); }
    if (done.length) { this.flights = this.flights.filter(f => !done.includes(f)); for (const f of done) f.land?.(); } const h = this.hoop.userData.of; if (h) { this.hoop.visible = h.visible; this.hoop.position.copy(h.position); this.hoop.position.y -= .003; this.hoop.quaternion.copy(h.quaternion); this.hoop.scale.setScalar(h.scale.x); h.shade.visible = false; }
  }
  // Just under the cards somebody holds, for their name.
  nameOf(i) { return new THREE.Vector3().copy(this.guests[i].userData.hips.localToWorld(V.set(0, .2, .3))); }
  headOf(i, out = new THREE.Vector3()) { return out.copy(this.guests[i].userData.hips.localToWorld(V.set(0, 1.0, 0))); }
  idle(near) { this.group.visible = near < 60; }
  glow(night) { kit.card.emissiveIntensity = .1 - .08 * night; kit.card.color.setScalar(1 - .4 * night); // white paper under a lamp must not shine like one
    kit.cloth.emissiveIntensity = .08 + .1 * night; }
}

// Your own chair at the table: look round, lean in, or stand up over the cards.
export class CardSeat extends Seat {
  constructor(table) { super(table); }
  place(camera, dt, fov, tall, calm) {
    const e = calm ? 1 : 1 - Math.exp(-13 * dt), slow = calm ? 1 : 1 - Math.exp(-5 * dt), g = this.board.group, mix = (a, b, k) => a + (b - a) * k; this.yaw += (this.toYaw - this.yaw) * e; this.pitch += (this.toPitch - this.pitch) * e; this.near += (this.zoom - this.near) * e; this.above += (this.toAbove - this.above) * slow;
    const k = this.above, y = mix(tall ? 1.2 : .95, tall ? 1.95 : 1.28, k) * this.near, z = mix(tall ? 1.5 : 1.16, .3, k) * this.near, at = mix(0, .12, k), h = mix(tall ? .4 : .2, 0, k);
    g.localToWorld(camera.position.set(0, y, z)); this.base = -Math.atan2(y - h, z - at + (z > at ? 0 : .001)); camera.rotation.set(this.base + this.pitch, g.rotation.y + this.yaw, 0, 'YXZ');
  }
}
