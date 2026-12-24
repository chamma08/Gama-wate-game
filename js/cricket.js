// Cricket on the village ground. One engine plays every match: the one the villagers play by themselves, and the player's own.
import * as THREE from 'three';
import { Builder, M, gloss, paintTwoSided, bake } from './builder.js';
import { statue, bicycle } from './models.js';
import { Beast } from './animals.js';
import { anybody } from './looks.js';
import { PITCH } from './town.js';
import { Field, TREES } from './field.js';
import { moments } from './moments.js';
import { Athlete, Ball, mark, board, clamp, mix, ease, bell, turnTo, BATS } from './sport.js';
import { arena, kept, best, today } from './arena.js';
import { CRICKET as T, CRICKET_TALK, ARENA as A } from './text.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';

const E = PITCH.end, CREASE = 6.95, BAT = -6.45, G = 9.8, SWING = .14, RUN = 14, PACE = 6.3, GRASS = -.04, PI = Math.PI, small = matchMedia('(pointer: coarse)').matches;
const us = [{ skin: 1, top: '#2f6fb3', bottom: '#f1eee4', cap: '#1f4585' }, { skin: 0, top: '#2f6fb3', bottom: '#35404f', cap: '#1f4585' }, { skin: 2, top: '#3d80c4', bottom: '#f1eee4' }].map(l => ({ hair: '#151210', ...l })), them = [{ skin: 2, top: '#2e7d5b', bottom: '#f1eee4', cap: '#24573f' }, { skin: 1, top: '#c79a2e', bottom: '#2b3542', cap: '#24573f' }, { skin: 0, top: '#2e7d5b', bottom: '#3a302b' }].map(l => ({ hair: '#151210', ...l }));
const UMPIRE = { skin: 0, top: '#fbf8f0', bottom: '#2b2b2f', hair: '#77736e', brim: '#f1eee4' };
// Where the fielders wait, from the middle of the pitch: keeper first.
const FIELD = [[-E - 3.2, .1], [-1, 8.2], [-9.5, 9.6], [10, 6.6], [24, -5], [23, 6.5], [0, -8.6], [-9.5, -9.4]];
const GARDEN = { x0: -14.5, x1: .5, z: -13.6 }; // the flower bed behind the batter, from the middle of the pitch
export const wicketsFor = overs => overs >= 5 ? 5 : 3;

// Runs, wickets and balls. A chase has one innings, with the target set beforehand.
export class Score {
  constructor(first, balls = 12, wickets = 3, target = 0) { Object.assign(this, { first, side: first, balls_: balls, wickets, chase: target, innings: 0, runs: [0, 0], out: [0, 0], balls: [0, 0], log: [[], []], fours: 0, sixes: 0 }); if (target) { this.innings = 1; this.runs[1 - first] = target - 1; } }
  get target() { return this.innings ? this.runs[1 - this.side] + 1 : null; }
  get left() { return this.balls_ - this.balls[this.side]; }
  add(runs, wicket, extra = '') { const s = this.side; this.runs[s] += runs; if (wicket) this.out[s]++; if (!extra) this.balls[s]++; if (!extra && runs === 4) this.fours++; if (!extra && runs === 6) this.sixes++; this.log[s].push(wicket ? 'W' : extra ? extra : runs); }
  get done() { const s = this.side; return this.left <= 0 || this.out[s] >= this.wickets || this.innings > 0 && this.runs[s] >= this.target; }
  next() { if (this.innings) return false; this.innings = 1; this.side = 1 - this.side; return true; }
  get winner() { return this.runs[0] === this.runs[1] ? -1 : this.runs[0] > this.runs[1] ? 0 : 1; }
}

// One step of a ball in play. b: { x, y, z, vx, vy, vz, hop } round the middle of the pitch, y above the grass.
function fly(b, dt) {
  const s = Math.hypot(b.vx, b.vy, b.vz), drag = b.roll ? 0 : .0065 * s * dt; b.vx -= b.vx * drag; b.vy -= b.vy * drag; b.vz -= b.vz * drag;
  if (b.roll) { const h = Math.hypot(b.vx, b.vz), k = Math.max(0, h - 3.4 * dt) / (h || 1); b.vx *= k; b.vz *= k; } else b.vy -= G * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
  if (b.y < .036 && b.vy < 0) { b.y = .036; b.hop = (b.hop ?? 0) + 1; if (b.vy > -1.3) { b.vy = 0; b.roll = true; } else { b.vy *= -.46; b.vx *= .84; b.vz *= .84; } return true; } return false;
}
const inside = (x, z) => (x / PITCH.rx) ** 2 + (z / PITCH.rz) ** 2 < 1;

// The strokes. v, q: speed at worst and what good timing adds. up: how steep. win: how early or late still touches the ball.
export const STROKES = { drive: { v: 9, q: 13, up: .08, win: [.17, .115], side: 2.0 }, smash: { v: 12, q: 11, up: .6, win: [.13, .09], side: 1.9 }, tap: { v: 4.4, q: 4.6, up: .03, win: [.25, .19], side: 2.2 }, scoop: { v: 9.5, q: 8, up: .86, win: [.12, .08], side: 2.8 } };
// What the bat makes of the ball. late: seconds after the right moment, negative for early. aim: the angle, 0 straight back past the bowler, negative to the leg side.
export function shot(kind, late, aim, reach = 1, extra = 0) {
  const S = STROKES[kind], near = Math.abs(late) / S.win[late < 0 ? 0 : 1]; if (near > 1 || reach < .12) return null; const q = clamp((1 - near) * 1.25, 0, 1) * reach, edge = q < .3, base = kind === 'scoop' ? Math.sign(aim || -1) * Math.max(2.35, Math.abs(aim)) : clamp(aim, -S.side, S.side);
  const a = base + late * (late < 0 ? 3.6 : 4.2) * (kind === 'tap' ? .5 : 1) + bell() * .1 * (1.3 - q) + (edge && kind !== 'smash' ? bell() * .8 : 0), v = (edge ? 7 + q * 14 : S.v + S.q * q) * (1 + extra), up = edge ? kind === 'smash' || kind === 'scoop' ? 1.05 : Math.random() * .7 : S.up + (S.up > .3 ? (1 - q) * .22 : Math.random() * .1);
  return { kind, q, vx: Math.cos(a) * Math.cos(up) * v, vz: Math.sin(a) * Math.cos(up) * v, vy: Math.sin(up) * v, perfect: Math.abs(late) < .036, a };
}

// ---- The ground: people, stumps, the flower bed, a tea stall, benches and the score on the board
export class CricketGround {
  // env(): { wet, hour } says whether anybody plays now. solid(x, z, r): something to walk round.
  constructor(scene, env = () => ({ wet: 0, hour: 10 }), solid = () => {}) {
    this.posts = TREES.map(([x, z, s]) => [x, z, .55 * s]); const keep = solid; solid = (x, z, r) => { this.posts.push([x, z, r]); keep(x, z, r); };
    this.scene = scene; this.env = env; this.at = { x: PITCH.x, z: PITCH.z }; this.men = FIELD.map((f, i) => { const a = new Athlete(them[i % 3], scene); a.floor = PITCH.y + GRASS; a.put(PITCH.x + f[0], PITCH.z + f[1], Math.atan2(-f[0], -f[1])); a.rest = i ? 'idle' : 'keep'; return a; }); this.bowlerMan = new Athlete(them[1], scene); this.bowlerMan.floor = PITCH.y; this.bowlerMan.put(PITCH.x + 9, PITCH.z - 1, -PI / 2);
    this.batters = [us[1], us[2]].map(l => new Athlete(l, scene)); this.umpire = new Athlete(UMPIRE, scene); for (const a of [...this.batters, this.umpire]) a.floor = PITCH.y; this.all = [...this.men, this.bowlerMan, ...this.batters, this.umpire]; for (const a of this.all) a.update(.1);
    this.stumps = []; for (const s of [-1, 1]) for (const k of [-.11, 0, .11]) { const b = new Builder(M.plain); b.cyl(0, 0, 0, .019, .72, '#e8cf98', { seg: 9, shade: 0 }).cyl(0, .5, 0, .0195, .05, '#a3241c', { seg: 9, shade: 0 }); if (k < .1) b.rod([0, .728, .02], [0, .728, .1], .009, '#a3241c'); const m = b.mesh({ material: gloss }); m.position.set(PITCH.x + s * E, PITCH.y, PITCH.z + k); scene.add(m); this.stumps.push({ m, s, k, f: null }); }
    this.dress(solid); this.field = new Field(scene, solid); this.live = match({ scene, ground: this, auto: true, near: () => this.near }); this.mode = ''; this.near = 0;
  }
  dress(solid) {
    const b = new Builder(M.plain), y = .17, X = PITCH.x, Z = PITCH.z, cloth = ['#d8281c', '#ffc31f', '#fff6e0', '#17798a', '#2f7d55'], flags = new Builder(M.cloth);
    // Bunting along the road side and between the trees at the back
    const line = (x0, x1, z, n) => { for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; b.cyl(x, y, z, .045, 3.3, '#8a6a48', { seg: 7 }).ball(x, y + 3.34, z, .06, .06, .06, '#ffc31f'); solid(x, z, .1); } const m = Math.round((x1 - x0) / .62); for (let k = 0; k < m; k++) { const t = (k + .5) / m, f = t * n % 1, x = x0 + (x1 - x0) * t, h = y + 3.2 - Math.sin(PI * f) * .55; flags.tri([x - .2, h, z], [x + .2, h, z], [x, h - .42, z], cloth[k % 5]); } };
    line(-61, -37, -28.9, 3); line(-97, -84, -28.9, 2); line(-82.5, -51, -57.9, 4);
    // The flower bed: a low fence, plants and three red flags
    { const x0 = X + GARDEN.x0, x1 = X + GARDEN.x1, z = Z + GARDEN.z - .25; b.box((x0 + x1) / 2, y - .02, z - .75, x1 - x0, .1, 1.5, '#7a5638'); for (let x = x0; x <= x1 + .01; x += .5) b.box(x, y, z, .07, .5, .035, '#f3ead6'); for (const h of [.16, .38]) b.box((x0 + x1) / 2, y + h, z - .03, x1 - x0, .05, .025, '#e2d5ba'); b.low = true; for (let i = 0; i < 34; i++) { const x = x0 + .3 + (x1 - x0 - .6) * (i * .618 % 1), q = z - .3 - (i * .37 % 1) * 1.0, h = .28 + (i * .73 % 1) * .3; b.blob(x, y + h * .6, q, .2, h * .7, .2, ['#4f8f3a', '#5fa044', '#3f7d3a'][i % 3], { detail: 0 }); for (let k = 0; k < 3; k++) b.ball(x + Math.sin(k * 2.1 + i) * .15, y + h * 1.15 + k * .04, q + Math.cos(k * 2.1 + i) * .13, .065, .05, .065, ['#e2368a', '#ffc31f', '#f3f1ea', '#d8281c'][i % 4]); } b.low = false; for (const x of [x0, (x0 + x1) / 2, x1]) { b.cyl(x, y, z + .1, .035, 2.7, '#f3ead6', { seg: 7 }); flags.tri([x, y + 2.65, z + .1], [x, y + 1.95, z + .1], [x + 1.0, y + 2.3, z + .1], '#d8281c'); solid(x, z, .12); } }
    // Little flags round the edge
    for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI + .26, x = X + Math.cos(a) * 31, z = Z + .15 + Math.sin(a) * 13.2; b.cyl(x, y, z, .018, .95, '#f3ead6', { seg: 6 }); flags.tri([x, y + .95, z], [x, y + .66, z], [x + .42, y + .8, z], k % 2 ? '#ffc31f' : '#d8281c'); }
    // A stall with tea, ginger beer and short eats
    { const x = -38.6, z = -31.4, w = 3.4, d = 2.2; for (const i of [-1, 1]) for (const j of [-1, 1]) { b.cyl(x + i * w / 2, y, z + j * d / 2, .045, j < 0 ? 2.5 : 2.15, '#8a6a48', { seg: 7 }); } for (let k = 0; k < 6; k++) b.box(x - w / 2 + (k + .5) * w / 6, y + 2.345, z, w / 6, .03, d + .5, k % 2 ? '#f4f1e8' : '#2b6cb0', { rx: .16, shade: 0 }).box(x - w / 2 + (k + .5) * w / 6, y + 2.33, z - d / 2 - .245, w / 6, .25, .025, k % 2 ? '#f4f1e8' : '#2b6cb0', { shade: 0 }).box(x - w / 2 + (k + .5) * w / 6, y + 1.9, z + d / 2 + .245, w / 6, .25, .025, k % 2 ? '#f4f1e8' : '#2b6cb0', { shade: 0 }); b.box(x, y, z - .55, 2.7, .84, .75, '#9a6b3f').box(x, y + .84, z - .55, 2.9, .05, .9, '#c79a5e').cyl(x - .9, y + .89, z - .55, .17, .4, '#b9bcc0', { m: M.chrome }).cyl(x - .9, y + 1.29, z - .55, .12, .06, '#8a8d92').cyl(x - .9, y + 1.0, z - .32, .02, .06, '#d8281c'); for (let i = 0; i < 6; i++) b.cyl(x - .45 + (i % 3) * .11, y + .89, z - .42 - Math.floor(i / 3) * .12, .034, .075, '#d9e6ea', { seg: 9 }); for (let i = 0; i < 8; i++) b.cyl(x + .1 + (i % 4) * .1, y + .89, z - .5 - Math.floor(i / 4) * .12, .032, .24, i % 2 ? '#c9471f' : '#e0a52c', { seg: 9, top: .55 }); b.box(x + .95, y + .89, z - .55, .62, .3, .42, '#e9e2d0').box(x + .95, y + 1.19, z - .55, .66, .03, .46, '#b9854a'); for (let i = 0; i < 9; i++) b.ball(x + .76 + (i % 3) * .19, y + 1.25, z - .67 + Math.floor(i / 3) * .12, .06, .045, .05, ['#cf8d3e', '#b8702a', '#d9a35c'][i % 3]); for (const q of [-1, 0, 1]) solid(x + q, z - .55, .5); this.keeper = [x + .1, z + .35, PI]; }
    // Kit bag, spare bats, water and the roller
    { const x = X + 16, z = Z + 13.9; b.round(x, y, z, 1.3, .36, .42, .13, '#1f4585').box(x, y + .33, z, .5, .06, .05, '#f3ead6').box(x + .3, y + .06, z + .215, .5, .2, .01, '#f3ead6'); for (const k of [0, .22]) b.box(x + .95 + k, y, z, .11, .62, .05, '#dcbd80', { rz: .14, m: M.matte }).box(x + .87 + k, y + .6, z, .035, .3, .035, '#23262b', { rz: .14 }); b.cyl(x - 1.1, y, z, .17, .42, '#2b6cb0', { top: .9 }).cyl(x - 1.1, y + .42, z, .1, .06, '#f3ead6'); solid(x, z, .6); solid(x - 1.1, z, .25); const rx = X + 26, rz = Z + 12.2; b.cyl(rx, y + .33, rz - .5, .33, 1, '#8d8a80', { rx: PI / 2 }).rod([rx, y + .33, rz - .55], [rx + 1.1, y + .8, rz - .55], .03, '#5a4030').rod([rx, y + .33, rz + .55], [rx + 1.1, y + .8, rz + .55], .03, '#5a4030').rod([rx + 1.1, y + .8, rz - .55], [rx + 1.1, y + .8, rz + .55], .03, '#5a4030'); solid(rx, rz, .55); }
    // Benches with people on them, drawn as one piece
    const seats = new THREE.Group(), rows = [[-59.4, -29.7], [-55.6, -29.75], [-51.8, -29.7]]; for (const [x, z] of rows) { b.box(x, y + .4, z, 2.9, .06, .38, '#a9783f').box(x - 1.15, y, z, .08, .4, .34, '#7a5638').box(x + 1.15, y, z, .08, .4, .34, '#7a5638'); for (const k of [-1, 0, 1]) solid(x + k, z, .3); for (let i = 0; i < 3; i++) if ((i * 7 + x * 10 | 0) % 4) { const p = statue(anybody(), 'sit', i * 3 + x); p.position.set(x - .9 + i * .9, y + .46, z); p.rotation.y = PI + (Math.random() - .5) * .7; p.userData.torso.rotation.y = (Math.random() - .5) * .4; seats.add(p); } }
    const crowd = bake(seats); crowd.matrixAutoUpdate = false; const base = b.mesh({ material: gloss }), wave = flags.mesh({ cast: false, material: paintTwoSided }); for (const m of [base, wave]) { m.matrixAutoUpdate = false; } this.scene.add(crowd, base, wave);
    for (const [x, h] of [[-89.6, .5], [-88.5, .62], [-46.4, -.4]]) { const c = bake(bicycle(['#14532d', '#7a1410', '#1f4585'][Math.abs(x) % 3 | 0]).group ?? bicycle()); c.position.set(x, y, -29.7); c.rotation.set(0, h, .1); c.matrixAutoUpdate = false; c.updateMatrix(); this.scene.add(c); solid(x, -29.7, .5); }
    this.fans = (small ? [[-48.6, -29.9], [-63, -30.1]] : [[-48.6, -29.9], [-49.5, -29.6], [-63, -30.1], [-64, -29.7], [-41.4, -30.6]]).map(([x, z], i) => { const a = new Athlete(anybody(), this.scene); a.floor = .17; a.put(x, z, PI + (i % 2 ? .3 : -.3)); a.rest = i % 2 ? 'fold' : 'idle'; a.update(.1); return a; }); { const [x, z, h] = this.keeper, a = this.seller = new Athlete({ ...anybody(), cap: null, brim: null }, this.scene); a.floor = .17; a.put(x, z, h); a.rest = 'idle'; a.update(.1); }
    // Numbers on the old scoreboard
    const c = this.sheet = document.createElement('canvas'); c.width = 512; c.height = 216; const t = this.print = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 2.24), new THREE.MeshStandardMaterial({ map: t, roughness: .85 })); m.position.set(-99, 1.95, -56.7); m.matrixAutoUpdate = false; m.updateMatrix(); this.scene.add(m); this.post('0/0', '0.0', '');
    // A sheet over the pitch when it rains
    const w = new Builder(M.plain); w.box(0, 0, 0, 20.4, .05, 3.3, '#2b5f9e').box(-10, .05, 0, .3, .1, 3.3, '#8d8a80').box(10, .05, 0, .3, .1, 3.3, '#8d8a80'); for (let i = -3; i < 4; i++) w.box(i * 2.9, .05, 0, .05, .02, 3.3, '#3f78bd'); this.cover = w.mesh({ material: gloss }); this.cover.position.set(X, PITCH.y + .002, Z); this.cover.visible = false; this.scene.add(this.cover);
  }
  post(runs, overs, target) {
    const k = `${runs}${overs}${target}`; if (this.posted === k) return; this.posted = k; const g = this.sheet.getContext('2d'); g.fillStyle = '#17301f'; g.fillRect(0, 0, 512, 216); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 3; g.strokeRect(7, 7, 498, 202); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f6f1de'; g.font = '800 104px Arial, sans-serif'; g.fillText(runs, target ? 190 : 256, 90); g.font = '700 44px "Noto Sans Sinhala", sans-serif'; g.fillStyle = '#f2c34b'; g.fillText(`${overs}`, target ? 190 : 256, 176); if (target) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(352, 26, 134, 164); g.fillStyle = '#f6f1de'; g.font = '800 82px Arial, sans-serif'; g.fillText(target, 419, 112); } this.print.needsUpdate = true;
  }
  // Everybody who only watches. what: a wicket or a boundary makes them jump.
  // The corner by the stall: the seller, a dog and the three-wheeler. glad: their side has done well.
  scenePeople(on, glad) { const s = this.seller, [x, z, h] = this.keeper; if (!on) { if (!this.staged) return; this.staged = false; s.act = null; s.put(x, z, h); if (this.mutt) this.mutt.group.visible = false; return; } this.staged = true; s.put(-40.5, -33, PI + .1); s.face = PI + .1; s.play(glad ? 'joy' : 'head', glad ? { loop: true } : { hold: true }); if (!this.mutt) { this.mutt = new Beast('dog', 'brown'); this.scene.add(this.mutt.group); } const d = this.mutt; d.group.visible = true; d.pose = 'sit'; d.glad = glad ? 3 : 0; d.group.position.set(-39.5, .17, -33.8); d.group.rotation.y = PI - .25; }
  roar(v = 1) { for (const f of this.fans) if (Math.random() < .5 + v * .4) { f.play('joy', { loop: true }); f.calm = 1.6 + Math.random() * 1.4; } }
  watch(dt, ball) { for (const f of this.fans) { if (f.calm > 0 && (f.calm -= dt) <= 0) f.act = null; f.face = Math.atan2((ball?.x ?? PITCH.x) - f.x, (ball?.z ?? PITCH.z) - f.z); f.update(dt); } this.seller.update(dt); if (this.staged) this.mutt.tick(dt, { look: Math.sin(this.mutt.t) * .5 }); }
  // While nobody plays with the player: the village plays by itself, unless it rains or gets dark.
  idle(dt, who) {
    const d = Math.hypot(who.x - this.at.x, who.z - this.at.z), e = this.env(), on = d < 95, mode = e.wet > .3 ? 'rain' : e.hour < 6.4 || e.hour > 18.7 ? 'night' : 'play'; this.near = clamp(1 - (d - 16) / 34, 0, 1);
    if (mode !== this.mode) { if (mode === 'play') this.live.wake(d > 60); else this.rest(mode, d > 45 || !this.mode); this.mode = mode; this.cover.visible = mode === 'rain'; }
    this.field.tick(d); const here = mode !== 'night'; for (const a of this.all) a.shown = on && here; for (const a of [...this.fans, this.seller]) a.shown = on && here; if (!on || !here) { this.live.dim(false); return; } if (d > 62) { this.live.dim(false); return; }
    if (mode === 'play') this.live.tick(dt); else { this.live.dim(false); for (const a of this.all) a.update(dt); } this.watch(dt, mode === 'play' ? this.live.ball : null);
  }
  // Rain stops play: they wait by the stall and under the trees.
  rest(mode, now) { const S = [[-36.6, -32.6], [-37.6, -33], [-39.6, -32.9], [-40.6, -32.2], [-36.5, -31.2], [-47.3, -57.2], [-45.2, -57.4], [-46.8, -56], [-44.7, -56.4], [-65, -57], [-67.2, -56.6], [-66, -55.8]]; this.live.sleep(); this.all.forEach((a, i) => { const [x, z] = S[i % S.length]; a.act = null; a.steer = null; a.rest = i % 3 ? 'idle' : 'fold'; a.face = Math.atan2(PITCH.x - x, PITCH.z - z); a.take(false); now ? a.put(x, z, a.face) : a.go(x, z, 4.4 + (i % 4) * .3); }); }
  open() { this.live.sleep(); this.live.dim(false); this.cover.visible = false; for (const a of [...this.fans, this.seller]) a.shown = true; this.batters[1].shown = false; } // the player's match has one batter of its own, so the village's second one leaves
  reset() { this.mode = ''; for (const s of this.stumps) this.stand(s); }
  stand(s) { s.f = null; s.m.position.set(PITCH.x + s.s * E, PITCH.y, PITCH.z + s.k); s.m.rotation.set(0, 0, 0); }
  smash(side, vx) { for (const s of this.stumps) if (s.s === side) s.f = { vx: vx * (.12 + Math.random() * .16), vy: 1.6 + Math.random() * 2.2, vz: (Math.random() - .5) * 2.4, r: (Math.random() - .5) * 12, q: (Math.random() - .5) * 9 }; }
  wreck(dt) { for (const s of this.stumps) if (s.f) { const p = s.m.position, f = s.f; f.vy -= G * dt; p.x += f.vx * dt; p.y = Math.max(PITCH.y + .03, p.y + f.vy * dt); p.z += f.vz * dt; if (p.y > PITCH.y + .035) { s.m.rotation.z += f.r * dt; s.m.rotation.x += f.q * dt; } else { f.vx *= .9; f.vz *= .9; f.vy = 0; s.m.rotation.z += (Math.sign(s.m.rotation.z || 1) * PI / 2 - s.m.rotation.z) * .2; } } }
}

// The arrow on the ground: which way the ball will go. It fills up as the right moment comes near.
function aimArrow(scene) {
  const s = new THREE.Shape(); s.moveTo(-.17, .5); s.lineTo(-.17, 3.6); s.lineTo(-.46, 3.6); s.lineTo(0, 4.6); s.lineTo(.46, 3.6); s.lineTo(.17, 3.6); s.lineTo(.17, .5); const g = new THREE.ShapeGeometry(s).rotateX(PI / 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, uniforms: { k: { value: .2 }, bad: { value: 0 } }, vertexShader: 'varying float d; varying float w; void main(){ d=(position.z-.5)/4.1; w=position.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float d; varying float w; uniform float k,bad; void main(){ vec3 c=d<.45?mix(vec3(.25,.78,.35),vec3(1.,.82,.2),d/.45):mix(vec3(1.,.82,.2),vec3(.93,.2,.12),(d-.45)/.55); c=mix(c,vec3(.93,.13,.1),bad); float on=step(d,k); gl_FragColor=vec4(mix(vec3(1.),c,max(on,bad)),mix(.3,.95,on)); }' });
  const a = new THREE.Mesh(g, m); a.renderOrder = 3; a.visible = false; scene.add(a); return a;
}

// The flash where bat and ball meet.
function starburst(scene) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.translate(64, 64); for (let i = 0; i < 12; i++) { const a = i * PI / 6, r = i % 2 ? 40 : 62; g.fillStyle = i % 2 ? '#ffd257' : '#ffffff'; g.beginPath(); g.moveTo(Math.cos(a - .1) * 15, Math.sin(a - .1) * 15); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + .1) * 15, Math.sin(a + .1) * 15); g.fill(); } const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, toneMapped: false })); s.renderOrder = 5; s.visible = false; scene.add(s); return s; }

// ---- One match. auto: nobody plays, everybody is led by the computer.
function match({ scene, ground, hero, input, touch, say = () => {}, result, shake = () => {}, dust, wide = () => false, auto = false, near = () => 1, event = '' }) {
  const O = PITCH, ball = new Ball(scene, .042, (() => { const b = new Builder(M.plain); b.ball(0, 0, 0, .042, .042, .042, '#c3261c', { shade: 0 }).ring(0, 0, 0, .0415, .0022, '#f4e6cf'); return b.geometry(); })());
  const quiet = new Proxy({}, { get: () => () => {} }), ui = auto ? quiet : arena, big = auto ? () => {} : (t, k) => board.big(t, k), K = auto ? {} : kept('cricket');
  const loud = auto ? new Proxy({}, { get: (_, n) => v => { const q = near(); if (q < .06) return; if (n === 'bat') sfx.bat((v ?? 1) * q - (1 - q) * .7); else if (n === 'cheer') sfx.cheer((v ?? 1) * q * .8); else if (n === 'bounce') sfx.bounce((v ?? 1) * q * .6); else if (n === 'stumps' && q > .5) sfx.stumps(); } }) : sfx;
  const me = auto ? null : new Athlete(null, scene, hero), [mate, second] = auto ? ground.batters : [ground.batters[0], null], umpire = ground.umpire; let rivals = null, ours = null, dog = null;
  const needOthers = () => { if (ours) return; rivals = [new Athlete(them[0], scene), new Athlete(them[2], scene)]; ours = FIELD.map((f, i) => new Athlete(us[i % 3], scene)); for (const a of rivals) a.floor = O.y; for (const a of ours) a.floor = O.y + GRASS; };
  const everybody = () => [me, mate, second, ...rivals ?? [], ...ours ?? [], umpire, ground.bowlerMan, ...ground.men].filter(Boolean);
  const spot = mark(scene, '#ffd257', .34, .3), ring = mark(scene, '#ffd257', .5, 0), still = mark(scene, '#ffffff', .5, .1), arrow = aimArrow(scene), grab = mark(scene, '#ffd257', .7, .12); if (me) me.floor = O.y;
  // The rules and the size of the match.
  const cfg = { rules: 'village', overs: 2, target: 0, quick: true, side: 0, level: 1, kind: '' };
  let S = null, phase = auto ? 'sleep' : 'lobby', t = 0, b = null, d = null, swing = null, plan = null, chaser = null, run = null, hits = null, target = { x: -3.1, z: .1 }, last = null, rel = 0, alive = true, cut = true, view = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 44 }, line = {}, tail = 0, won = null, now = 0, hold = 0, aim = 0, warp = 0, freeHit = false, act = '', wiped = false, focal = 0, wideBall = false, noBall = false, field = FIELD.map(f => [...f]), dogs = 0, lesson = 0, ballKind = 'fast', first = true, stats = { runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0 };
  const pair = auto ? null : new THREE.PerspectiveCamera(40, 1, .1, 1000), burst = auto ? null : starburst(scene), vp = new THREE.Vector3(), vl = new THREE.Vector3(); let twin = false, pow = 0;
  const wx = x => O.x + x, wz = z => O.z + z, batting = () => !auto && S?.side === 0, bowlingMe = () => !auto && S?.side === 1, talk = (why, who) => { const l = CRICKET_TALK[why]; if (!l) return; line[why] = ((line[why] ?? Math.random() * l.length | 0) + 1) % l.length; say(l[line[why]], who); }, world = () => cfg.rules === 'world';
  const cast = () => auto ? { bat: mate, other: second, bowler: ground.bowlerMan, men: ground.men } : batting() ? { bat: me, other: mate, bowler: ground.bowlerMan, men: ground.men } : { bat: rivals[0], other: rivals[1], bowler: me, men: ours };
  const overs = n => `${Math.floor(n / 6)}.${n % 6}`;
  // The moments round the match. film: the one that is on now. meet: the players who are still to be introduced. hunt: the search for a lost ball.
  const mo = auto ? null : moments({ scene, me, mate, everybody, O, GRASS, posts: ground.posts, bat: () => K.bat, kit: () => world() }); let film = null, since = 0, meet = null, hunt = null, flown = null, losses = 0, place_ = '';
  const roll = m => { film = m; film.t = 0; cut = true; for (const o of [spot, ring, still, arrow, grab]) o.visible = false; return m; }, over_ = () => { if (hunt) { hunt.done(); hunt = null; } film = meet = flown = null; mo?.hold(false); ui.card?.(null); };
  // The players one by one, before the first ball. Any button goes on to the next.
  function introduce() {
    phase = 'intro'; const foes = S.side ? [...rivals] : [ground.bowlerMan, ground.men[0], ground.men[1]], b_ = cfg.rules === 'world' ? K.bestWorld : K.bestVillage; meet = mo.meet({ side: S.side, foes, friends: [mate, ...ours?.slice(1, 3) ?? []], T, name: save.name || A.you, line: b_ ? T.bestLine(b_) : T.firstLine, place: place_, rule: `${T.rule[cfg.rules]} · ${T.ofOvers(cfg.overs)}` }); spot.visible = arrow.visible = false; talk('intro'); sfx.cheer?.(.5); nextFace();
  }
  function nextFace() { const m = meet?.shift(); if (!m) { over_(); line_up(); big(S.side ? T.bowl : T.bat); teach(); return; } if (film) line_up(); phase = 'intro'; spot.visible = arrow.visible = ball.mesh.visible = false; m.set(); roll(m); ui.card(m.card); }
  // The ball is somewhere behind the houses.
  function search() {
    const side = flown; flown = null; losses++; phase = 'hunt'; t = 0; b = null; ui.card(null); hunt = mo.lose(side.west, wz(side.z), { input, ui, T: T.hunt, say: talk, sfx, dust, helpers: batting() ? [mate, ground.men[2], ground.men[3]] : [ours[1], ours[2], ours[3]] }); cut = true; talk('gone'); ui.coach('top', T.hunt.help[touch]);
  }
  function show() {
    if (!S) return; const s = S.side, f = i => `${S.runs[i]}/${S.out[i]}`; ground.post(f(s), overs(S.balls[s]), S.target ?? ''); if (auto) return;
    const chip = v => [String(v), v === 'W' ? 'w' : v === 4 || v === 6 ? 'b' : typeof v === 'string' ? 'x' : ''], log = S.log[s].slice(-6).map(chip); while (log.length < Math.min(6, S.balls_)) log.push(['', 'dim']);
    const other = S.chase ? [s ? T.us : T.them, S.target - 1, ''] : [s ? T.us : T.them, f(1 - s), S.innings ? '' : ' ']; ui.bar({ left: [s ? T.them : T.us, f(s), `(${overs(S.balls[s])})`], right: S.innings ? other : null, on: 0, mid: S.innings ? T.target(S.target) : T.ofOvers(cfg.overs), note: S.innings ? T.need(Math.max(0, S.target - S.runs[s]), S.left) : '', chips: log });
  }
  const seat = (a, x, z, h, speed = 3.1) => auto && !first ? a.go(x, z, speed) : a.put(x, z, h);
  function line_up() { // everybody to their places, and the picture cuts to the next ball
    const C = cast(), on = new Set([C.bat, C.other, C.bowler, umpire, ...C.men]); film = null; for (const a of everybody()) { if (!auto) { a.floor = O.y + (ground.men.includes(a) || ours?.includes(a) ? GRASS : 0); a.top = 5.4; } a.shown = on.has(a); a.act = null; a.to = null; a.face = null; a.steer = null; a.rest = 'idle'; if (!on.has(a) || a === C.bowler || a === umpire || C.men.includes(a)) a.take(false); }
    const fresh = C.bat.waits; C.bat.waits = false; if (auto && fresh) C.bat.put(wx(-9.5), wz(12.6), PI); seat(C.bat, wx(-7.1), wz(-.62), .08); C.bat.take(true, C.bat === me ? K.bat : '', world()); C.bat.rest = 'bat'; C.bat.face = .08; C.bat.grip = 'tap'; seat(C.other, wx(CREASE + .2), wz(1.5), -PI / 2); C.other.take(true, '', world()); C.other.face = -PI / 2; C.other.grip = 'run'; C.bowler.floor = O.y; seat(C.bowler, wx(14.6), wz(-.75), -PI / 2, 2.6); C.bowler.face = -PI / 2; seat(umpire, wx(E + 1.6), wz(2.6), -PI / 2);
    C.men.forEach((a, i) => { const [fx, fz] = auto ? FIELD[i] : field[i], h = Math.atan2(-6 - fx, -fz); seat(a, wx(fx), wz(fz), h, 3 + i % 3 * .3); a.face = h; a.rest = i ? 'ready' : 'keep'; }); for (const s of ground.stumps) ground.stand(s);
    act = ''; wiped = false; ground.scenePeople(false); b = d = swing = plan = chaser = run = hits = null; wideBall = noBall = false; phase = 'ready'; t = 0; cut = true; first = false; show(); ring.visible = still.visible = arrow.visible = grab.visible = false; spot.visible = bowlingMe(); if (auto) return;
    if (batting() && S.innings && S.left === 1 && S.target - S.runs[0] === 6) talk('last'); if (!cfg.lesson && S.balls[S.side] >= 2 && !dogs && !freeHit && Math.random() < (event === 'dog' ? 1 : .11)) dogComes();
  }

  // ---- the match begins
  function begin(o) {
    Object.assign(cfg, o); S = new Score(cfg.side, cfg.overs * 6, wicketsFor(cfg.overs), cfg.quick ? cfg.target : 0); if (cfg.side || !cfg.quick) needOthers(); stats = { runs: 0, balls: 0, fours: 0, sixes: 0, wickets: 0 }; ui.play(); ui.exit(T.leave, () => quit()); over_(); losses = 0; place_ = cfg.kind === 'cup' ? T.villages[K.cup ?? 0] : T.villages[Math.random() * T.villages.length | 0]; field = FIELD.map(f => [...f]); target = { x: -3.1, z: .1 }; last = null; dogs = 0; aim = 0; freeHit = false; lesson = 0; cfg.lesson = S.side ? !K.taughtBall : !K.taughtBat; line_up(); if (o.intro === false || cfg.kind === 'story') { talk('start'); big(S.side ? T.bowl : T.bat); teach(); } else introduce();
  }
  const quit = () => { over_(); ui.exit(T.leave, () => leave()); lobby(); };
  // The lesson. Batting: aim, swing, run. Bowling: aim, choose a ball, let go.
  function teach() {
    if (auto) return; if (!cfg.lesson) { ui.coach(null); return; } const L = batting() ? T.lessonBat[touch] : T.lessonBowl[touch], at = batting() ? ['pad', 'shots', 'shots'] : ['pad', 'shots', 'shots']; if (lesson >= L.length) { ui.coach(null); return; } ui.coach(at[lesson], L[lesson], lesson + 1, L.length);
  }
  const learned = n => { if (cfg.lesson && lesson === n) { lesson++; teach(); if (lesson >= 3) { cfg.lesson = false; K[batting() ? 'taughtBat' : 'taughtBall'] = true; store(); } } };

  // The bowler lets go. x, z: where it should land. s: speed.
  function release(x, z, s, turn) {
    const from = { x: CREASE - .1, y: 2.12, z: -.5 }, time = (from.x - x) / s, vy = (-from.y + .036 + G * time * time / 2) / time; b = { ...from, vx: -s, vz: (z - from.z) / time, vy, hop: 0, turn }; ball.put(wx(b.x), O.y + b.y, wz(b.z)); phase = 'flight'; t = 0; swing = null; loud.throw?.();
    const out = -s * .87; d = { x, z, s, land: time, meet: time + (x - BAT) / Math.abs(out), at: z + ((z - from.z) / time * .87 + turn) * (x - BAT) / Math.abs(out) }; if (!auto) { spot.position.set(wx(x), O.y + .015, wz(z)); spot.visible = true; ring.position.set(wx(BAT), O.y + .012, wz(d.at)); still.position.copy(ring.position); still.visible = ring.visible = batting(); }
    if (!batting()) judge();
  }
  // The computer's batter decides while the ball is on its way.
  function judge() {
    const same = last && Math.hypot(last.x - d.x, last.z - d.z) < .55 && Math.abs(last.s - d.s) < 1.5, change = last ? Math.min(.3, Math.abs(last.s - d.s) * .06) : 0, L = d.x, hard = (L < -5.5 ? .85 : L < -4.7 ? .3 : L < -1.8 ? .55 : L < -.6 ? .25 : .1) + (Math.abs(d.at - .05) < .2 ? .16 : d.at > .25 && d.at < .6 ? .24 : 0) + (rel > .9 ? .2 : 0) + (d.s - 15) * .045 + change + Math.abs(b.turn) * .12 - (same ? .32 : 0) - (auto ? .12 : (cfg.level - 1) * .1), need = S.innings ? (S.target - S.runs[S.side]) / Math.max(1, S.left) : 1.6; last = { x: d.x, z: d.z, s: d.s };
    if (d.at < -.5 || d.at > 1.0) return; const up = Math.random() < clamp(.14 + (need - 1.2) * .22, .08, .75); plan = { late: bell() * (.046 + .09 * Math.max(0, hard)) + .008, aim: clamp(bell() * .85, -1.7, 1.7), kind: up ? 'smash' : hard > .7 && Math.random() < .5 ? 'tap' : 'drive' }; if (up && !world() && plan.aim < -.55) plan.aim *= -.6; plan.when = d.meet + plan.late - SWING;
  }
  const BUTTON = { drive: 'drive', b: 'drive', smash: 'smash', a: 'smash', tap: 'tap', q: 'tap', scoop: 'scoop', r: 'scoop' }, BALL = { fast: 'fast', b: 'fast', slow: 'slow', a: 'slow', spin: 'spin', q: 'spin', r: 'spin' };
  function press(id) {
    if (auto || phase === 'lobby' || phase === 'over') return;
    if (phase === 'intro') { if (film?.t > .25) { sfx.tick(); nextFace(); } return; } if (phase === 'hunt') { if (hunt.search()) ui.flash('go'); return; }
    if (phase === 'dead') { if (['crowd', 'cheer', 'sad'].includes(act) && t - since > .3) t = Math.max(t, tail); return; }
    if (phase === 'dog') { dog.taps++; sfx.clack(900); ui.flash('go'); return; }
    if (batting()) {
      if (phase === 'flight' && !swing && !b.passed) { const kind = BUTTON[id] ?? 'drive'; swing = { at: t, aim, kind }; me.play(kind === 'scoop' ? 'scoop' : 'hit'); me.grip = kind === 'tap' ? 'block' : kind === 'scoop' ? 'scoop' : 'hit'; sfx.swish?.(); ui.flash(kind); learned(1); return; }
      if (phase === 'play' && run && !run.closed) { if (run.on) { run.boost = Math.min(2.6, run.boost + .55); ui.flash('go'); } else if (run.done < 3) { run.asked++; set_off(); learned(2); ui.flash('go'); } } return;
    }
    if (phase === 'ready' && t > .3) { ballKind = BALL[id] ?? 'fast'; phase = 'runup'; t = 0; const B = cast().bowler; B.go(wx(CREASE + .55), wz(-.62), 5.8); B.face = -PI / 2; learned(0); learned(1); } else if (phase === 'runup' && t > .3) { throwIt(t / 1.42); learned(2); } else if (phase === 'play' && chaser?.air && !chaser.tried && b && !b.held) { chaser.tried = true; const e = Math.abs(chaser.s - t); chaser.sure = e < .28 ? 1 : e < .55 ? .5 : .1; ui.flash('go'); }
  }
  function set_off() { run.on = true; run.t = 0; run.boost = 0; const C = cast(), k = run.done % 2 ? 1 : -1; C.bat.act = null; C.bat.grip = 'run'; C.bat.go(wx(-k * CREASE), wz(-1.0), PACE); C.other.go(wx(k * CREASE), wz(1.35), PACE); C.bat.face = C.other.face = null; }
  // The bat has met the ball: where will it go, and who gets there first?
  function strike(o) {
    Object.assign(b, { x: BAT, vx: o.vx, vy: o.vy, vz: o.vz, hop: 0, roll: false }); b.y = Math.max(.25, b.y); phase = 'play'; t = 0; hits = o; spot.visible = ring.visible = still.visible = arrow.visible = false; loud.bat?.(o.q); if (!auto) shake(o.q * .06); if (burst) { burst.position.set(wx(BAT), O.y + b.y, wz(b.z)); burst.material.rotation = Math.random() * 3; pow = .16; } if (batting() && o.perfect) warp = .3; run = { done: 0, asked: 0, on: false, t: 0, boost: 0, closed: false };
    const C = cast(), c = { ...b }, path = [{ ...c }]; let edge = null; for (let s = 0; s < 9; s += .05) { fly(c, .05); path.push({ x: c.x, y: c.y, z: c.z, hop: c.hop }); if (!inside(c.x, c.z)) { edge = path.length * .05; break; } if (Math.hypot(c.vx, c.vz) < .2 && c.roll) break; } if (C.men[0]) C.men[0].shown = true;
    const oneHop = !world() && o.q < .85; let bestOne = null; [...C.men, C.bowler].forEach((a, i) => { const bowls = i === C.men.length, slow = bowls ? .6 : i ? .5 : .35, fx = a.x - O.x, fz = a.z - O.z; for (let k = 1; k < path.length; k++) { const p = path[k], s = k * .05; if (p.y > 2.25) continue; if (Math.hypot(p.x - fx, p.z - fz) < Math.max(0, s - slow) * 4.7 + (bowls ? .4 : .6)) { if (!bestOne || s < bestOne.s) bestOne = { a, s, p, air: !p.hop && p.y > .12, tip: oneHop && p.hop === 1 && p.y > .3 }; break; } } }); if (!bestOne) { const p = path.at(-1); let a = C.men[1], close = 1e9; for (const m of C.men) { const q = Math.hypot(m.x - wx(p.x), m.z - wz(p.z)); if (q < close) { close = q; a = m; } } bestOne = { a, s: edge ? 99 : path.length * .05 + close / 4.7, p, air: false }; }
    chaser = bestOne; chaser.a.go(wx(bestOne.p.x), wz(bestOne.p.z), 5); chaser.edge = edge; for (const m of C.men) if (m !== chaser.a) { m.rest = 'ready'; m.face = null; } C.men[0].go(wx(-E - .5), wz(.2)); if (C.bowler !== chaser.a) C.bowler.go(wx(E + .5), wz(-.2)); { const back = C.men.slice(1).filter(m => m !== chaser.a).sort((p, q) => Math.hypot(p.x - wx(bestOne.p.x), p.z - wz(bestOne.p.z)) - Math.hypot(q.x - wx(bestOne.p.x), q.z - wz(bestOne.p.z)))[0]; back?.go(mix(back.x, wx(bestOne.p.x), .45), mix(back.z, wz(bestOne.p.z), .45), 4); }
    // How many runs are safe?
    const end = nearEnd(bestOne.p), home = bestOne.s + .72 + Math.hypot(bestOne.p.x - end * E, bestOne.p.z) / 15; chaser.home = home; run.safe = edge && bestOne.s > edge ? 4 : Math.floor((home - .1) / (RUN / PACE + .16)); if (bestOne.air) run.safe = 0; if (batting() && run.safe > 0 && run.safe < 4) { setTimeout(() => { if (alive && phase === 'play') talk('run'); }, 350); if (cfg.lesson && lesson === 1) lesson = 2; if (lesson === 2) teach(); } if (batting()) { if (o.perfect) ui.toast(T.perfect, 900); stats.balls++; } if (bowlingMe() && chaser.air) { grab.position.set(wx(bestOne.p.x), O.y + GRASS + .02, wz(bestOne.p.z)); grab.visible = true; }
  }
  const nearEnd = p => p.x > 0 ? 1 : -1;
  // The ball is over. runs, why: how somebody got out, extra: a wide or a no-ball.
  function dead(runs, why, words, kind, extra = '') {
    if (phase === 'dead') return; act = ''; if (freeHit && why && why !== 'runout') { why = null; words = T.saved; kind = 'good'; } if (noBall && !extra) { runs++; extra = `N${runs > 1 ? runs : ''}`; } phase = 'dead'; t = 0; tail = auto ? why ? 2.8 : 2 : why ? 5.6 : runs === 6 && !extra ? 4.4 : runs === 4 && !extra ? 2.6 : 1.5; const wicket = !!why, mine = batting(); lastOut = why ?? ''; if (wicket && !auto) tail = 12; since = 0; flown = null; if (run) run.closed = true; grab.visible = arrow.visible = false; S.add(runs, wicket, extra); if (mine) { stats.runs += extra ? 0 : runs; if (!extra && runs === 4) stats.fours++; if (!extra && runs === 6) stats.sixes++; mark_ = extra ? 0 : [100, 50, 25].find(n => stats.runs >= n && stats.runs - runs < n) ?? 0; } else if (wicket) stats.wickets++; freeHit = !!noBall; show(); if (!auto && runs === 6 && !extra && !S.done && !cfg.lesson && cfg.kind !== 'story' && losses < (cfg.overs >= 5 ? 2 : 1) && Math.abs(b.x) > 14) { const c = { ...b, hop: 0 }; for (let i = 0; i < 160 && !c.hop; i++) fly(c, .03); if (Math.hypot(c.x - BAT, c.z) > 36.5 || Math.random() < .3) { flown = { west: b.x < 0, z: c.z }; tail = 2.7; } } if (auto || !(wicket || runs >= 4 && !extra)) big(words ?? (wicket ? T[why] : T.runs(runs)), kind ?? (wicket ? mine ? 'bad' : 'good' : runs >= 4 ? mine ? 'good' : 'bad' : '')); if (freeHit) setTimeout(() => alive && ui.toast(T.freeHit), 900); const C = cast();
    if (wicket) { umpire.play('out', { hold: true }); loud.cheer?.(mine ? .5 : 1); ground.roar(1); for (const m of C.men) { m.play('joy', { loop: true }); if (auto && Math.random() < .6) m.go(wx(4 + bell() * 1.5), wz(bell() * 1.5), 4.5); } C.bowler.play('joy', { loop: true }); C.bat.stop(); C.bat.grip = 'tap'; if (auto) C.bat.waits = true; talk(why); shake(.06); if (!auto && why === 'bowled') warp = .5; }
    else if (runs >= 4 && !extra) { umpire.play(runs === 6 ? 'six' : 'hands', { hold: true }); loud.cheer?.(mine || auto ? 1 : .5); ground.roar(runs / 6); if (mine) { talk(runs === 6 ? 'six' : 'four'); spread(); } } else if (extra) umpire.play(extra === 'WD' ? 'wide' : 'out', { hold: true }); else if (!runs && bowlingMe() && Math.random() < .6) talk('dot');
  }
  // What follows a wicket or a six: the word, the people who watched, and whoever made it happen.
  function acts() {
    if (act === 'end') return; const W = lastOut, six = !W && S.log[S.side].at(-1) === 6, four = !W && S.log[S.side].at(-1) === 4, mine = batting(), at = n => { act = n; since = t; cut = true; film = null; };
    if (!act && (W ? t > .95 : (six || four) && t > .1)) { act = 'word'; ui.splash(W ? T.out : six ? T.six : T.four, W ? T[W] : '', W ? mine ? 'bad' : 'good' : mine ? 'good' : 'bad'); }
    else if (act === 'word' && !flown && t > (W ? 2.1 : 1.25)) {
      if (W && mine && Math.random() < .55) { at('sad'); roll(mo.sad([cast().bowler, ...cast().men.slice(1, 4)])); if (Math.random() < .5) talk('sorry'); }
      else if (W || six && !mine) { at('crowd'); ground.scenePeople(true, W ? !mine : false); if (mine && W) ui.toast(T.head, 1300); if (six) tail = t + 1.8; }
      else if (mine && (six || mark_ || Math.random() < .4)) { at('cheer'); const m = roll(mark_ ? mo.CHEER.raise([me, mate]) : mo.cheer('six', [me, mate], true)); tail = t + m.time; if (mark_) ui.toast(T.mark(mark_), 2200); if (mark_ || six && Math.random() < .5) talk('cheer'); } else act = 'end';
    }
    else if ((act === 'crowd' || act === 'sad') && W && t - since > (act === 'sad' ? film?.time ?? 0 : 1.45)) { const C = cast(), hero = W === 'caught' || W === 'onetip' ? chaser?.a ?? C.bowler : C.bowler, m = (at('cheer'), roll(mo.cheer('out', [hero, ...[C.bowler, ...C.men.slice(1)].filter(a => a !== hero).slice(0, 4)]))); tail = t + m.time; }
  }
  let lastOut = '', mark_ = 0;
  // After a boundary the captain moves somebody to where the ball went.
  function spread() { if (!b) return; const k = .84, x = clamp(b.x * k, -26, 26), z = clamp(b.z * k, -10.6, 10.6); let who = 1, far = 1e9; for (let i = 1; i < field.length; i++) { const q = Math.hypot(field[i][0] - x, field[i][1] - z); if (q < 3.4) return; if (q < far) { far = q; who = i; } } field[who] = [x, z]; setTimeout(() => alive && phase !== 'over' && ui.toast(T.moved), 1500); }
  let leave = () => {};
  function finish() {
    phase = 'over'; const w = S.winner; won = w === 0; const mineFirst = S.runs[0], prize = result?.(won, S, cfg), allOut = S.out[S.side] >= S.wickets, rec = cfg.side === 0 || !cfg.quick ? best('cricket', cfg.rules === 'world' ? 'bestWorld' : 'bestVillage', stats.runs) : null; if (!rec) best('cricket', 'bestBall', stats.wickets);
    const batted = cfg.side === 0 || !cfg.quick, line2 = cfg.quick && cfg.side === 0 ? T.made(S.runs[0], S.target) : cfg.quick ? T.kept(S.runs[1], S.target) : T.madeBoth(S.runs[0], S.runs[1]); let title = w < 0 ? T.tie : won ? allOut && S.side ? T.allOutThem : T.win : allOut && !S.side ? T.allOut : T.lose, extra = prize;
    if (cfg.kind === 'cup') { if (won) { K.cup = (K.cup ?? 0) + 1; if (K.cup >= 3) { K.cup = 0; K.cups = (K.cups ?? 0) + 1; title = T.cupWon; extra = result?.(true, S, { ...cfg, bonus: 1500 }); } else extra = [extra, T.cupNext(T.villages[K.cup])].filter(Boolean).join('. '); } else { K.cup = 0; extra = T.cupLost; } store(); }
    if (cfg.kind === 'day' && won && K.day !== today()) { K.day = today(); store(); extra = result?.(true, S, { ...cfg, bonus: 300 }); }
    if (w >= 0 && !(cfg.kind === 'cup' && won && !K.cup)) talk(won ? 'won' : 'lost'); won ? sfx.pay() : sfx.sad(); if (won) sfx.cheer?.(1);
    // The winner in front with friends, or the long faces.
    needOthers(); for (const a of everybody()) { a.stop(); a.act = null; a.steer = null; a.take(false); } const foes = cfg.side || S.first ? [...rivals, ...ground.men.slice(1, 3)] : [ground.bowlerMan, ...ground.men.slice(1, 4)]; roll(mo.end(w < 0 ? 'tie' : won ? 'won' : 'lost', [mate, ...ours.slice(1, 5)], foes, title === T.cupWon)); if (title === T.cupWon) talk('cup'); ball.mesh.visible = false; for (const m of [spot, ring, still, arrow, grab]) m.visible = false; cut = true;
    const next = cfg.kind === 'cup' && won && K.cup ? [T.nextMatch, () => cup()] : [A.again, () => begin({ ...cfg, intro: false })];
    ui.final({ title, kind: won ? 'good' : 'bad', line: line2, stats: batted ? [[T.runsWord, stats.runs], [T.ballsWord, stats.balls], ['4', stats.fours], ['6', stats.sixes]] : [[T.wicketsWord, stats.wickets], [T.gave, S.runs[1]]], prize: extra, best: rec ? [T.bestRuns(T.rule[cfg.rules]), rec.value, rec.fresh] : [T.bestBalls, K.bestBall ?? 0, false], again: next, share: batted ? T.shareBat(stats.runs, stats.balls, won) : T.shareBowl(stats.wickets, S.runs[1]), menu: [A.menu, () => lobby()], leave: [T.leave, () => leave()] });
  }

  // ---- the start screen
  const need = (o, side, rules) => Math.round(({ 1: 11, 2: 19, 5: 31 }[o]) * (side ? 1.05 : .95) * (rules === 'world' ? 1.08 : 1));
  const TILE = { day() { const n = today(), rules = n % 2 ? 'world' : 'village', o = n % 3 ? 1 : 2, side = n % 4 === 3 ? 1 : 0; return { intro: true, kind: 'day', rules, overs: o, side, quick: true, level: 1, target: need(o, side, rules) + n % 5 - 1 }; } };
  const cup = () => { const n = K.cup ?? 0; begin({ intro: true, kind: 'cup', rules: cfg.rules, overs: 2, side: n % 2, quick: true, level: 1 + n * .9, target: need(2, n % 2, cfg.rules) + (n % 2 ? -n : n * 2) }); };
  function lobby() {
    S = null; phase = 'lobby'; cfg.rules = K.rules ?? 'village'; cfg.overs = [1, 2, 5].includes(K.overs) ? K.overs : 1; cfg.quick = K.quick ?? true; cfg.level = 1; cfg.kind = ''; pose_(); menu();
  }
  function menu() {
    const mid = need(cfg.overs, 0, cfg.rules); K.goal = clamp(K.goal ?? mid, Math.ceil(mid * .4), Math.ceil(mid * 2)); const goal = K.goal, D = TILE.day(), done = K.day === today(), ranks = [[T.names[0], 46], [T.names[1], 38], [T.names[2], 31], [T.names[3], 24], [T.names[4], 15]], mineBest = Math.max(K.bestVillage ?? 0, K.bestWorld ?? 0); if (mineBest) ranks.push([save.name || A.you, mineBest, true]); ranks.sort((a, z) => z[1] - a[1]); const start = side => begin({ intro: true, side, kind: '', quick: cfg.quick, target: goal + side * 2, level: 1 });
    arena.lobby({
      title: T.title, lead: T.lead, setup: T.setup, leave: [T.leave, () => leave()], switches: [{ key: 'rules', label: T.rulesWord, value: cfg.rules, items: [['village', T.rule.village], ['world', T.rule.world]] }, { key: 'quick', label: T.sizeWord, value: cfg.quick, items: [[true, T.quick], [false, T.full]] }, { key: 'overs', label: T.oversWord, value: cfg.overs, items: [1, 2, 5].map(n => [n, String(n)]) }],
      step: cfg.quick ? { key: 'goal', label: T.targetWord, value: goal, min: Math.ceil(mid * .4), max: Math.ceil(mid * 2), by: 1, text: T.runs(goal) } : null, cards: T.cards[cfg.rules], keys: T.keys[touch],
      go: cfg.quick ? [[T.bat, T.chaseWord(goal), () => start(0)], [T.bowl, T.defendWord(goal + 2), () => start(1)]] : [[T.bat, T.batFirst, () => start(0)], [T.bowl, T.bowlFirst, () => start(1)]],
      tiles: [['cup', T.cup, T.cupStep((K.cup ?? 0) + 1, T.villages[K.cup ?? 0]), () => cup()], ['day', A.daily, done ? A.done : T.dayText(D, T.rule[D.rules]), () => begin(D), done], ['book', A.how, A.howText, () => { K.taughtBat = K.taughtBall = false; begin({ intro: false, side: 0, kind: '', quick: true, overs: 1, target: 6, level: 0 }); }]],
      goods: { icon: 'bat', title: T.bats, rows: BATS.map(B => { const have = !B.cost || K[`bat_${B.id}`], on = (K.bat || BATS[0].id) === B.id; return { name: T.batNames[B.id], note: on ? A.inHand : have ? A.take : `${T.rs} ${B.cost}`, color: B.color, grip: B.grip, on, run: () => { if (!have) { if (save.bank < B.cost) return arena.toast(A.poor); save.bank -= B.cost; K[`bat_${B.id}`] = true; sfx.pay(); } K.bat = B.id; store(); me.take(false); me.take(true, B.id, world()); menu(); } }; }) },
      ranks: { title: T.ranks, rows: ranks.slice(0, 6) }, pick(k, v) { if (k === 'goal') K.goal = v; else { cfg[k] = K[k] = v; if (k !== 'quick') K.goal = need(cfg.overs, 0, cfg.rules); } if (k === 'rules') { me.take(true, K.bat, world()); mate.take(true, '', world()); } store(); menu(); },
    });
  }
  // Both teams by the stumps, waiting.
  function pose_() {
    const on = [me, mate, ground.bowlerMan, umpire, ...ground.men.slice(1, 4)]; for (const a of everybody()) { a.shown = on.includes(a); a.act = null; a.to = null; a.steer = null; a.rest = 'idle'; a.grip = null; if (a !== me && a !== mate) a.take(false); } for (const s of ground.stumps) ground.stand(s); b = null; ball.mesh.visible = false; for (const m of [spot, ring, still, arrow, grab]) m.visible = false;
    const put = (a, x, z, h, rest, grip) => { a.floor = O.y; a.put(wx(x), wz(z), h); a.face = h; a.rest = rest; a.grip = grip; }; put(me, -5.6, .1, -PI / 2 - .12, 'idle', 'rest'); me.take(true, K.bat, world()); put(mate, -4.7, -1.25, -PI / 2 + .1, 'idle', 'lean'); mate.take(true, '', world()); put(ground.bowlerMan, -4.6, 1.35, -PI / 2 - .25, 'fold'); put(ground.men[1], -3.4, 2.5, -PI / 2 - .3, 'hips'); put(ground.men[2], -3.3, -2.4, -PI / 2 + .3, 'fold'); put(ground.men[3], -2.6, .75, -PI / 2, 'hips'); put(umpire, 2.5, 3.4, -PI / 2, 'idle'); cut = true;
  }

  // ---- a dog runs on
  function dogComes() { dogs++; phase = 'dog'; t = 0; if (!dog) { const B = new Beast('dog', 'brown'); scene.add(B.group); dog = { B }; } Object.assign(dog, { x: wx(-15), z: wz(12.6), h: 2, taps: 0, off: 0, turn: 0 }); dog.B.group.visible = true; arrow.visible = false; big(T.dog, 'dog'); sfx.bark?.(true); talk('dog'); ui.coach(null); setTimeout(() => { if (alive && phase === 'dog' && !dog.off) ui.coach('top', T.dogHelp); }, 1500); const C = cast(); C.men.slice(1, 5).forEach((m, i) => { m.rest = 'idle'; if (i < 2) m.chase = true; }); spot.visible = false; }
  // Nobody runs through anybody else, or through the dog. Those who chase give way, the others keep their places.
  function apart(chasers) {
    const all = everybody().filter(a => a.shown); for (const m of chasers) { const push = (x, z, gap, part, q) => { const dx = m.x - x, dz = m.z - z, l = Math.hypot(dx, dz); if (l >= gap) return; const k = (gap - l) * part, ux = l > .01 ? dx / l : 1, uz = l > .01 ? dz / l : 0; m.x += ux * k; m.z += uz * k; if (q) { q.x -= ux * k; q.z -= uz * k; } }; for (const a of all) if (a !== m) chasers.includes(a) ? push(a.x, a.z, .95, .5, a) : push(a.x, a.z, .95, 1); push(dog.x, dog.z, .9, 1); for (const s of [-1, 1]) push(wx(s * E), wz(0), .55, 1); }
  }
  function dogRuns(dt) {
    const D = dog, C = cast(), lap = t * .95, away = D.off > 0 || D.taps >= 7 || t > 11, goal = away ? [wx(29), wz(9.5)] : [wx(-1 + Math.cos(lap) * 7.5), wz(Math.sin(lap * 2) * 3.6)]; if (away && !D.off) { D.off = t; sfx.bark?.(true); ui.coach(null); } const dx = goal[0] - D.x, dz = goal[1] - D.z, far = Math.hypot(dx, dz), v = Math.min(away ? 7.2 : 5.4, far * 3 + 1.5); D.h += turnTo(D.h, Math.atan2(dx, dz)) * ease(6, dt); D.x += Math.sin(D.h) * v * dt; D.z += Math.cos(D.h) * v * dt; D.B.glad = 1; D.B.pose = 'stand'; D.B.tick(dt, { speed: v }); D.B.group.position.set(D.x, O.y + (Math.abs(D.z - O.z) > 1.2 ? GRASS : 0), D.z); D.B.group.rotation.y = D.h;
    const hunt = C.men.filter(m => m.chase), sh = Math.sin(D.h), ch = Math.cos(D.h); hunt.forEach((m, i) => { const s = i ? 1.2 : -1.2; m.go(D.x - sh * .7 + ch * s, D.z - ch * .7 - sh * s, 4.9); m.face = null; }); apart(hunt); // one on each side of it
    if (Math.floor(t * 1.1) !== D.beat) { D.beat = Math.floor(t * 1.1); if (D.beat % 2) sfx.bark?.(); } if (away && (far < 1.2 || t - D.off > 5)) { D.B.group.visible = false; for (const m of C.men) m.chase = false; sfx.cheer?.(.6); ui.coach(null); line_up(); teach(); }
  }

  function bowling(dt) {
    const B = cast().bowler, ai = !bowlingMe(); if (ai) { const ready = auto ? t > 1.6 && !B.to && !cast().bat.to : t > 1.05 && !(cfg.lesson && lesson === 0 && t < 9); if (phase === 'ready' && ready) { phase = 'runup'; t = 0; B.go(wx(CREASE + .55), wz(-.62), 5.8); B.face = -PI / 2; if (cfg.lesson && lesson === 0) { lesson = 1; teach(); } } }
    else if (phase === 'ready' || phase === 'runup') { if (Math.hypot(input.x, input.y) > .3 && cfg.lesson && lesson === 0 && (cfg.moved = (cfg.moved ?? 0) + dt) > .5) learned(0); target.x = clamp(target.x - input.y * 3.6 * dt, -6.5, .8); target.z = clamp(target.z - input.x * 1.7 * dt, -.75, 1.0); spot.position.set(wx(target.x), O.y + .015, wz(target.z)); spot.visible = true; }
    if (phase !== 'runup') return; const go = 1.42, k = t / go; if (!ai) board.meter(Math.min(1, k), .8, .92); if (!B.bowled && k > (ai ? .78 : .67)) { B.bowled = true; B.play('bowl'); } if (B.act?.name === 'bowl') B.act.t = Math.min(B.act.t, .29); // the arm is at its highest when the ball goes
    if (ai ? k >= .97 : k >= 1) { if (!ai) return throwIt(1); B.bowled = false; const n = S.balls[S.side], r = Math.random(), slow = Math.random() < .2 && n > 2 && !cfg.lesson, fast = cfg.lesson && !auto ? 11.6 : slow ? 11.8 : 13.9 + cfg.level * .7 + Math.min(2.2, n * .14) + Math.random() * 1.7, L = r < .16 ? -5.9 : r < .74 ? -3.4 + bell() * 1.0 : -1 + bell() * .7, stray = !cfg.lesson && Math.random() < (auto ? .05 : .08); noBall = world() && !cfg.lesson && Math.random() < .04; if (noBall && !auto) { ui.toast(T.noBall); umpire.play('out', { hold: true }); } release(clamp(cfg.lesson ? -3 : L, -6.3, .6), clamp(stray ? Math.random() < .5 ? 1.5 : -1 : .12 + bell() * (cfg.lesson ? .1 : .3), stray ? -1.2 : -.42, stray ? 1.6 : .72), fast, stray ? 0 : slow ? bell() * 1.1 : n > 3 ? bell() * .7 : bell() * .25); }
  }
  function throwIt(k) { const B = cast().bowler, good = k >= .8 && k <= .92, miss = good ? 0 : k < .8 ? (.8 - k) / .8 : (k - .92) / .08 * .5, speed = { fast: 17.6, slow: 11.9, spin: 13.4 }[ballKind], turn = ballKind === 'spin' ? (good ? 1.5 : .8) * (target.z > .1 ? -1 : 1) : bell() * (good ? .4 : .2); rel = good ? 1 - Math.abs(k - .86) / .06 * .3 : Math.max(0, .55 - miss); board.meter(null); B.bowled = false; if (B.act?.name !== 'bowl') B.play('bowl'); B.act.t = Math.max(B.act.t, .25); noBall = world() && k > .985; ui.toast(noBall ? T.noBall : good ? T.great : T.loose, 1100); release(clamp(target.x + bell() * (good ? .12 : .5 + miss * 1.4), -6.6, 2.4), clamp(target.z + bell() * (good ? .05 : .16 + miss * .5) - turn * .12, -1.1, 1.35), speed - miss * 1.6, turn); }

  function flying(dt) {
    const x0 = b.x; if (fly(b, dt)) { if (b.hop === 1) { b.vx *= .87 / .84; b.vz = b.vz * .87 / .84 + b.turn; b.vy = Math.abs(b.vy) * (.54 / .46); loud.bounce?.(.5); } }
    const C = cast(), s = Math.max(0, d.meet - t); if (batting()) { ring.scale.setScalar(1 + s * 2.6); ring.children[0].material.opacity = clamp(1.2 - s, .15, .95); arrow.visible = !swing; arrow.material.uniforms.k.value = clamp(1 - s / .75, .06, 1); } if (!swing) C.bat.grip = t > d.meet - .75 ? 'lift' : 'tap';
    // Feet to the line of the ball, the easy part of batting.
    if (!swing) C.bat.z += (wz(clamp(d.at, -.45, .85) - .6) - C.bat.z) * ease(5, dt);
    if (plan && !swing && t >= plan.when) { swing = { at: plan.when, aim: plan.aim, kind: plan.kind }; C.bat.play('hit'); C.bat.grip = plan.kind === 'tap' ? 'block' : 'hit'; }
    if (swing && !swing.done) { const contact = swing.at + SWING, late = contact - d.meet; if (t >= Math.max(d.meet, contact)) { swing.done = true; const reach = d.at > 1.15 || d.at < -.68 ? 0 : 1 - clamp(Math.abs(d.at - .15) - .5, 0, .5), o = shot(swing.kind, late, swing.aim, reach, batting() ? BATS.find(B => B.id === K.bat)?.power ?? 0 : 0); if (o) { C.bat.h = .08 - clamp(swing.aim, -1.4, 1.4) * .25; return strike(o); } if (batting()) ui.toast(late < 0 ? T.early : T.late, 1100); } }
    // It hits the pads: out with the international rules, if it was going to hit the stumps.
    if (world() && !b.padded && b.x < -7.0 && x0 >= -7.0 && Math.abs(d.at) < .13 && b.y < .62 && (!swing || swing.done) && Math.random() < .45) { b.padded = true; loud.bounce?.(.8); b.vx = -.6; b.vz = .8; b.vy = 0; talk('appeal'); return dead(0, 'lbw'); }
    if (b.x < -E && x0 >= -E && !b.gone) { b.gone = true; if (Math.abs(b.z) < .165 && b.y < .75) { ground.smash(-1, b.vx); loud.stumps?.(); b.vx *= .25; b.vy = 1; return dead(0, 'bowled'); } b.passed = true; wideBall = world() && (b.z > .95 || b.z < -.8) && !(swing?.done && Math.abs(b.z) < .9); }
    const k = C.men[0]; if (b.x < -E - 2.5) { k.play('catch', { hold: true }); b = null; ball.mesh.visible = false; if (wideBall) return dead(1, null, T.wide, batting() ? 'good' : 'bad', 'WD'); if (batting() && !swing) ui.toast(T.missed, 1100); else if (bowlingMe() && Math.random() < .5) talk('appeal'); if (batting()) stats.balls++; return dead(0); } if (t > d.land) k.z += (wz(b.z) - k.z) * ease(6, dt);
  }
  function playing(dt) {
    const C = cast(), c = chaser; if (b && !b.held) { if (fly(b, dt) && b.hop === 1) loud.bounce?.(.35); if (!b.thrown && !inside(b.x, b.z)) { const flown = !b.hop, six = flown && (world() || Math.abs(b.x) > 17); if (flown && !world() && b.z < 0 && b.x > GARDEN.x0 && b.x < GARDEN.x1) { b.over = true; return dead(0, 'garden'); } b.over = true; return dead(six ? 6 : 4, null, six ? T.six : T.four); } }
    if (run.on) { run.t += dt; run.boost = Math.max(0, run.boost - 1.5 * dt); const v = batting() ? 5.3 + run.boost : PACE; C.bat.top = v; C.other.top = v; if (Math.abs(C.bat.x - wx((run.done % 2 ? -1 : 1) * CREASE)) < .3) { run.done++; run.on = false; if (!auto) { sfx.tick(); ui.toast(T.runs(run.done), 900); } const k = run.done % 2 ? -1 : 1; C.bat.face = k * PI / 2; C.other.face = -k * PI / 2; if (batting() && b.thrown) run.closed = true; } }
    if (!batting() && !run.on && !run.closed && t > .45 && run.done < run.safe && run.done < 3 && !c.air) { run.asked++; set_off(); }
    if (b.held) { // in hand, then thrown to the nearer end
      hold += dt; const h = c.a.hand(0); b.x = h.x - O.x; b.y = h.y - O.y; b.z = h.z - O.z; if (hold > .34 && c.a.act?.name !== 'throw') { c.a.face = Math.atan2(wx(c.end * E) - c.a.x, wz(0) - c.a.z); c.a.play('throw'); } if (hold > .7) { const far = Math.hypot(c.end * E - b.x, b.z), time = Math.max(.18, far / 15); b = { x: b.x, y: b.y, z: b.z, vx: (c.end * E - b.x) / time, vz: -b.z / time, vy: (.55 - b.y + G * time * time / 2) / time, thrown: true, left: time }; }
    } else if (b.thrown) { b.left -= dt; if (b.left <= 0) { run.closed = true; if (run.on) { ground.smash(c.end, b.vx); loud.stumps?.(); return dead(run.done, 'runout'); } b.vx = b.vz = 0; ball.mesh.visible = false; return dead(run.done); } }
    else if (t >= c.s - .02 && (Math.hypot(b.x - c.a.x + O.x, b.z - c.a.z + O.z) < 1.15 || t > c.s + .5)) {
      if (c.air && !b.hop) { const safe = Math.random() < (bowlingMe() ? c.tried ? c.sure : .55 : batting() ? .8 - (hits.q > .8 ? .12 : 0) : .82); c.a.play('catch', { hold: true }); if (safe) { b.held = true; ball.mesh.visible = false; run.closed = true; return dead(0, 'caught'); } big(T.dropped, batting() ? 'good' : 'bad'); b.vx *= .15; b.vz *= .15; b.vy = 1.2; b.hop = 1; c.air = c.tip = false; c.s = t + .55; grab.visible = false; return; }
      if (c.tip && b.hop === 1 && b.y > .22 && Math.random() < .55) { c.a.play('catch', { hold: true }); b.held = true; ball.mesh.visible = false; run.closed = true; return dead(0, 'onetip'); }
      b.held = true; hold = 0; c.end = nearEnd(b); c.a.stop(); c.a.play('pick'); grab.visible = false; }
    else if (t > c.s - .3 && c.air && c.a.act?.name !== 'catch' && !b.hop) c.a.play('catch', { hold: true });
    if (t > 12) dead(run.done);
  }
  function tick(dt0) {
    if (!alive || phase === 'sleep') return; const slow = !auto && phase === 'flight' && cfg.lesson && batting() && !swing && t > d.meet - .62 ? .34 : warp > 0 ? .32 : 1; warp = Math.max(0, warp - dt0); const dt = dt0 * slow; now += dt0; t += dt;
    if (batting() && ['ready', 'runup', 'flight'].includes(phase) && !swing) { if (Math.hypot(input.x, input.y) > .3) { aim += turnTo(aim, clamp(Math.atan2(input.x, input.y), -2.75, 2.75)) * ease(16, dt0); if (cfg.lesson && lesson === 0 && (cfg.moved = (cfg.moved ?? 0) + dt0) > .5) learned(0); } arrow.visible = true; arrow.position.set(wx(BAT + .1), O.y + .02, wz(-.1)); arrow.rotation.y = PI / 2 - aim; const u = arrow.material.uniforms; if (phase !== 'flight') u.k.value = .16 + Math.sin(now * 4) * .05; u.bad.value = !world() && gardenward() ? 1 : 0; }
    if (film) { film.t += dt0; film.step?.(dt0, film.t); }
    if (phase === 'intro') { if (film && film.t > film.time) nextFace(); } else if (phase === 'hunt') { hunt.step(dt0); if (hunt.finished) { if (!hunt.last) { hunt.last = now + .29; ui.wipe(); } else if (now > hunt.last) { const got = hunt.end === 'found'; over_(); if (got) { save.bank += 20; store(); sfx.pay(); } line_up(); teach(); ui.toast(got ? T.hunt.found(20) : T.hunt.given); } } }
    else if (phase === 'dog') dogRuns(dt); else if (phase !== 'lobby' && phase !== 'over') { bowling(dt); if (phase === 'flight') flying(dt); else if (phase === 'play') playing(dt); else if (phase === 'dead') { if (b && !b.held && b.vx !== undefined && !b.thrown) fly(b, dt); if (!auto) acts(); if (t > tail && !auto && !wiped) { wiped = true; ui.wipe(); tail = t + .29; } else if (t > tail) { if (flown) search(); else if (S.done) { if (S.next()) { last = null; field = FIELD.map(f => [...f]); if (!auto) { needOthers(); cfg.lesson = S.side ? !K.taughtBall : !K.taughtBat; lesson = 0; cfg.moved = 0; } line_up(); teach(); big(`${T.turn}\n${batting() ? T.chase(S.target) : T.defend(S.target)}`); t = -1.4; } else if (auto) { S = new Score(0, 30, 6); line_up(); } else finish(); } else line_up(); } } }
    for (const a of everybody()) if (a.shown) a.update(dt); if (!auto) ground.watch(dt, b ? ball.p : null); ground.wreck(dt); if (b) { ball.mesh.visible = !(phase === 'dead' && b.held); ball.p.set(wx(b.x), O.y + (Math.abs(b.x) > 9.7 || Math.abs(b.z) > 1.2 ? GRASS : 0) + b.y, wz(b.z)); } else if (hunt) { ball.mesh.visible = !!hunt.hand(ball.p); ball.fresh = true; } else if (phase === 'ready' || phase === 'runup') { ball.mesh.visible = true; cast().bowler.hand(0, ball.p); ball.fresh = true; }
    if (burst) { pow = Math.max(0, pow - dt0); burst.visible = pow > 0; burst.scale.setScalar(.5 + (1 - pow / .16) * .9); }
    if (auto) { ball.mesh.position.copy(ball.p); ball.streak.visible = false; return; } buttons();
  }
  // While they run: the ball on the left, the runner on the right.
  function twins(dt) {
    const on = !auto && batting() && wide() && run && (run.on || run.done > 0) && (phase === 'play' || phase === 'dead' && t < .9 && !act); if (!on) { if (twin) { twin = false; ui.split(null); cut = true; } return false; }
    const fresh = !twin; twin = true; const k = run.done % 2 ? 1 : -1, gone = clamp((me.x - wx(k * CREASE)) / (-k * 2 * CREASE), 0, 1), you = run.on ? gone : 1, home = chaser?.home ?? 9, back = b?.thrown ? 1 - Math.max(0, b.left) / (home || 1) : clamp(t / home, 0, 1); ui.split([[A.you, you], [T.ball, phase === 'dead' ? 1 : back, back > .8]], phase === 'dead' ? '' : run.on ? T.sprint : run.safe > run.done ? T.run : T.risky);
    const h = Math.sin(me.h), q = Math.cos(me.h), p = new THREE.Vector3(me.x - h * 3.3 + q * .9, O.y + 1.75, me.z - q * 3.3 - h * .9), l = new THREE.Vector3(me.x + h * 2, O.y + .95, me.z + q * 2), e = fresh ? 1 : ease(7, dt); vp.lerp(p, e); vl.lerp(l, e); pair.fov = 46; pair.aspect = innerWidth / 2 / innerHeight; pair.position.copy(vp); pair.lookAt(vl); pair.updateProjectionMatrix(); pair.updateMatrixWorld(); if (fresh) cut = true; return true;
  }
  const gardenward = () => { const s = 30, x = BAT + Math.cos(aim) * s, z = Math.sin(aim) * s; if (z >= -1) return false; const k = -13.2 / z, at = BAT + (x - BAT) * k; return at > GARDEN.x0 && at < GARDEN.x1; };
  function buttons() {
    if (phase === 'lobby' || phase === 'over') return; const key = (id, text, k, ic, o = {}) => ({ id, text, key: k, icon: ic, ...o });
    if (phase === 'intro') return ui.shots([key('go', T.next, 'Space')]); if (phase === 'hunt') return ui.shots(hunt.end ? [] : [key('go', T.look, 'Space', null, { wide: true, hot: hunt.prompt })]);
    if (phase === 'dog') return ui.shots([key('go', T.shoo, 'Space', null, { wide: true, hot: true })]);
    if (batting()) { if (phase === 'play') { if (run.closed || chaser.edge && chaser.s > chaser.edge) return ui.shots([]); return ui.shots([key('go', run.on ? T.sprint : T.run, 'Space', 'run', { wide: true, hot: run.on || run.safe > run.done && run.safe < 4 })]); } if (phase === 'dead') return ui.shots([]); const hot = phase === 'flight' && !swing && Math.abs(t + SWING - d.meet) < .11; return ui.shots([key('smash', T.smash, 'E', null, { hot }), key('scoop', T.scoop, 'R', null, { hot }), key('drive', T.drive, 'Space', null, { hot }), key('tap', T.tap, 'Q', null, { hot })]); }
    if (phase === 'ready') return ui.shots([key('fast', T.fast, 'Space'), key('slow', T.slow, 'E'), key('spin', T.spin, 'Q')]); if (phase === 'runup') { const k = t / 1.42; return ui.shots([key('go', T.now, 'Space', 'ball', { wide: true, hot: k > .77 && k < .93 })]); } if (phase === 'play' && chaser?.air && !chaser.tried && b && !b.held) return ui.shots([key('go', T.catchIt, 'Space', null, { wide: true, hot: Math.abs(chaser.s - t) < .28 })]); ui.shots([]);
  }
  // The camera: low behind the batter, behind the bowler, then after the ball.
  function place(camera, dt, portrait) {
    const P = new THREE.Vector3(), L = new THREE.Vector3(); let f = portrait ? 60 : 40, k = 5; focal = 0; const two = twins(dt), bat = batting(), pre = ['ready', 'runup', 'flight'].includes(phase) || phase === 'dead' && !run && (!act || act === 'word'); if (bat) ground.men[0].shown = !pre;
    const v = phase === 'hunt' ? hunt.cam() : film && (phase === 'intro' || phase === 'over' || phase === 'dead') ? film.cam(film.t) : null; if (hunt?.cut) cut = true;
    if (v) { P.set(wx(v.p[0]), O.y + v.p[1], wz(v.p[2])); L.set(wx(v.l[0]), O.y + v.l[1], wz(v.l[2])); f = portrait ? v.fp : v.f; k = phase === 'hunt' ? 7 : 20; focal = v.focal; if (phase === 'over') { if (!portrait) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * .19, 0, innerWidth, innerHeight); else camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .12, innerWidth, innerHeight); } }
    else if (phase === 'dead' && act === 'crowd') { P.set(-42.2 + (t - since) * .22, 1.4, -37.6); L.set(-40.7, 1.2, -31.6); if (portrait) P.z -= 1; f = portrait ? 62 : 41; k = 20; focal = 13; }
    else if (two) { const q = ball.p, u = Math.atan2(q.z - wz(0), q.x - wx(-6)); P.set(q.x - Math.cos(u) * 7.5, O.y + 3.1, q.z - Math.sin(u) * 7.5); L.copy(q); L.y = Math.max(O.y + .5, q.y); f = 46; k = 5; }
    else if (phase === 'lobby') { const s = Math.sin(now * .22); P.set(wx(portrait ? -11.4 : -9.9), O.y + 1.35, wz(.5 + s * .7)); L.set(wx(-4.6), O.y + 1.02, wz(.05)); f = portrait ? 50 : 42; if (portrait) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * .29, innerWidth, innerHeight); else camera.setViewOffset(innerWidth, innerHeight, innerWidth * .2, 0, innerWidth, innerHeight); focal = 9; }
    else if (phase === 'dog') { P.set(wx(-13.5), O.y + 3.4, wz(6.5)); L.set(dog.x, O.y + .4, dog.z); L.lerp(new THREE.Vector3(wx(0), O.y, wz(0)), .35); f = portrait ? 62 : 44; }
    else if (!pre && (phase === 'play' || phase === 'dead')) { const q = ball.p; if (bat) P.set(wx(-E - 5.2), O.y + 3.7, wz(.9)); else P.set(wx(E + 7.5), O.y + 3.1, wz(.8)); L.copy(q); L.y = Math.max(O.y + .5, Math.min(q.y, O.y + 14)); const far = P.distanceTo(q); f = clamp(mix(portrait ? 60 : 44, portrait ? 34 : 21, clamp((far - 12) / 34, 0, 1)), 20, 62); if (run?.on && batting() && far > 14) { f = Math.max(f, portrait ? 52 : 36); L.lerp(new THREE.Vector3(wx(0), O.y + .6, wz(0)), .35); } if (phase === 'dead' && (t > .5 || !b)) k = 3; if (q.distanceTo(P) < 2 || bat && q.x < P.x + 1) { L.set(wx(0), O.y + 1, wz(0)); if (bat && q.x < P.x + 1) { P.set(wx(3), O.y + 4.2, wz(1)); L.copy(q); L.y = Math.max(O.y + .5, q.y); } } k = 9; }
    else if (bat) { P.set(wx(-E - (portrait ? 3.9 : 3.15)), O.y + (portrait ? 1.7 : 1.42), wz(.34)); L.set(wx(4.5), O.y + (portrait ? .42 : .74), wz(-.1)); f = portrait ? 62 : 45; } else { P.set(wx(E + (portrait ? 11.5 : 9.6)), O.y + 2.9, wz(.95)); L.set(wx(-6), O.y + .5, wz(-.05)); f = portrait ? 46 : 31; }
    const e = cut ? 1 : ease(k, dt); cut = false; view.p.lerp(P, e); view.l.lerp(L, e); view.f += (f - view.f) * (e === 1 ? 1 : ease(4, dt)); camera.position.copy(view.p); camera.lookAt(view.l); camera.fov = view.f; camera.aspect = innerWidth / innerHeight * (two ? .5 : 1); camera.updateProjectionMatrix(); ball.draw(camera, dt, phase === 'flight' || phase === 'play');
  }
  if (auto) return {
    tick, get ball() { return phase === 'sleep' ? null : ball.p; }, get score() { return S; }, get phase() { return phase; }, cfg,
    wake(now) { S ??= new Score(0, 30, 6); cfg.rules = 'village'; first = now; for (const a of everybody()) a.act = null; line_up(); }, sleep() { phase = 'sleep'; }, dim(on) { ball.mesh.visible = ball.streak.visible = on; },
  };
  return {
    tick, place, press, begin, lobby, back() { if (phase === 'lobby' || phase === 'over') return false; quit(); return true; }, get pair() { return twin ? pair : null; }, get focal() { return focal; }, get act() { return act; }, key: c => ({ KeyQ: 'q', KeyR: 'r', Digit1: 'smash', Digit2: 'scoop', Digit3: 'drive', Digit4: 'tap' })[c], start: (side, intro = false) => begin({ side, quick: true, target: need(cfg.overs, side, cfg.rules), intro }), lostBall: west => { flown = { west, z: -2 }; search(); }, get hunt() { return hunt; }, get film() { return film; }, moments: mo, finish, get me() { return me; }, get bowler() { return cast().bowler; }, people(all) { if (all) needOthers(); const C = cast(); return { us: batting() ? [me, mate] : [C.bowler, ...C.men.slice(1, 5)], held: batting(), foes: batting() ? [C.bowler, ...C.men.slice(1, 4)] : [...rivals], pals: [mate, ...ours?.slice(1, 5) ?? []] }; }, roll: m => { phase = 'dead'; act = 'cheer'; t = 0; tail = 99; roll(m); }, cfg, target,
    get focus() { return phase === 'play' ? { x: clamp(ball.p.x, O.x - 20, O.x + 22), z: O.z } : { x: O.x + (batting() || !S ? -3 : 1), z: O.z }; }, get phase() { return phase; }, get score() { return S; }, get delivery() { return d; }, get live() { return b; }, get time() { return t; }, get run() { return run; }, get chaser() { return chaser; }, get hits() { return hits; }, set aim(v) { aim = v; }, get aim() { return aim; }, get lesson() { return cfg.lesson ? lesson : -1; }, set onLeave(f) { leave = f; }, get won() { return won; }, me, dogComes,
    close() { alive = false; over_(); mo.gone(); ui.close(); for (const a of [...rivals ?? [], ...ours ?? []]) a.gone(); me.take(false); ball.gone(); burst.removeFromParent(); ground.scenePeople(false); if (dog) dog.B.group.removeFromParent(); for (const m of [spot, ring, still, arrow, grab]) m.removeFromParent(); for (const a of ground.all) a.floor = O.y + (ground.men.includes(a) ? GRASS : 0); ground.reset(); board.meter(null); return { x: wx(-7), z: wz(11.4), h: PI }; },
  };
}
// event: 'story' goes straight to a full match of two overs.
export function openCricket(o) { o.ground.open(); const g = match(o); arena.open(id => g.press(id)); board.open({ us: '', them: '', leave: '' }); arena.exit(T.leave, () => {}); g.lobby(); if (o.event === 'story') g.begin({ side: 0, kind: 'story', rules: 'village', overs: 2, quick: false, level: .8 }); return g; }
