// Village cricket: twelve balls a side, three wickets. The player bats and bowls; the others field, run and call.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { PITCH } from './town.js';
import { Athlete, Ball, mark, board, clamp, mix, ease, bell, turnTo } from './sport.js';
import { CRICKET as T, CRICKET_TALK } from './text.js';
import { sfx } from './audio.js';

const E = PITCH.end, CREASE = 6.95, BAT = -6.45, G = 9.8, BALLS = 12, WICKETS = 3, SWING = .14, RUN = 14, PACE = 6.3, GRASS = -.04;
const us = [{ skin: 1, top: '#2f6fb3', bottom: '#f1eee4', cap: '#1f4585' }, { skin: 0, top: '#2f6fb3', bottom: '#35404f', cap: '#1f4585' }, { skin: 2, top: '#3d80c4', bottom: '#f1eee4' }].map(l => ({ hair: '#151210', ...l })), them = [{ skin: 2, top: '#2e7d5b', bottom: '#f1eee4', cap: '#24573f' }, { skin: 1, top: '#c79a2e', bottom: '#2b3542', cap: '#24573f' }, { skin: 0, top: '#2e7d5b', bottom: '#3a302b' }].map(l => ({ hair: '#151210', ...l }));
// Where the fielders wait, from the middle of the pitch: keeper first.
const FIELD = [[-E - 3.2, .1], [-1, 8.2], [-9.5, 9.6], [10, 6.6], [24, -5], [23, 6.5], [0, -8.6], [-9.5, -9.4]];

// Two innings and nothing drawn: runs, wickets and balls.
export class Score {
  constructor(first) { this.first = first; this.side = first; this.innings = 0; this.runs = [0, 0]; this.out = [0, 0]; this.balls = [0, 0]; this.log = [[], []]; }
  get target() { return this.innings ? this.runs[1 - this.side] + 1 : null; }
  add(runs, wicket) { const s = this.side; this.runs[s] += runs; if (wicket) this.out[s]++; this.balls[s]++; this.log[s].push(wicket ? 'W' : runs); }
  get done() { const s = this.side; return this.balls[s] >= BALLS || this.out[s] >= WICKETS || this.innings > 0 && this.runs[s] >= this.target; }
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

// What the bat makes of the ball. late: seconds after the right moment, negative for early. aim: -1 leg side to 1 off side.
export function shot(late, aim, loft, reach = 1) {
  const near = Math.abs(late) / (late < 0 ? .17 : .115); if (near > 1 || reach < .12) return null; const q = clamp((1 - near) * 1.25, 0, 1) * reach, a = clamp(aim * 1.2 + late * (late < 0 ? 3.6 : 4.2) + bell() * .1 * (1.3 - q), -2.1, 2.1), edge = q < .3;
  const v = edge ? 7 + q * 14 : loft ? 12.5 + 9.8 * q : 9 + 13 * q, up = loft ? edge ? 1.02 : .62 + (1 - q) * .22 : edge ? Math.random() * .75 : .07 + Math.random() * .1; return { q, vx: Math.cos(a) * Math.cos(up) * v, vz: Math.sin(a) * Math.cos(up) * v, vy: Math.sin(up) * v, perfect: Math.abs(late) < .04 };
}

// scene: where to draw. hero: the player's own figure. say(text): the captain calls out. result(won, score). shake(k).
export class CricketGround {
  constructor(scene) { // before a match the home side just stands about
    this.scene = scene; this.at = { x: PITCH.x, z: PITCH.z }; this.men = FIELD.map((f, i) => { const a = new Athlete(them[i % 3], scene); a.floor = PITCH.y + GRASS; a.put(PITCH.x + f[0], PITCH.z + f[1], Math.atan2(-f[0], -f[1])); a.rest = i ? 'idle' : 'keep'; return a; }); this.bowlerMan = new Athlete(them[1], scene); this.bowlerMan.floor = PITCH.y; this.bowlerMan.put(PITCH.x + 9, PITCH.z - 1, -Math.PI / 2); for (const a of [...this.men, this.bowlerMan]) a.update(.1);
    this.stumps = []; for (const s of [-1, 1]) for (const k of [-.11, 0, .11]) { const b = new Builder(M.plain); b.cyl(0, 0, 0, .019, .72, '#e8cf98', { seg: 9, shade: 0 }).cyl(0, .5, 0, .0195, .05, '#a3241c', { seg: 9, shade: 0 }); if (k < .1) b.rod([0, .728, .02], [0, .728, .1], .009, '#a3241c'); const m = b.mesh({ material: gloss }); m.position.set(PITCH.x + s * E, PITCH.y, PITCH.z + k); scene.add(m); this.stumps.push({ m, s, k, f: null }); }
  }
  idle(dt, who) { const d = Math.hypot(who.x - this.at.x, who.z - this.at.z), on = d < 95; for (const a of [...this.men, this.bowlerMan]) { a.shown = on; if (on && d < 60) a.update(dt); } }
  reset() { FIELD.forEach((f, i) => { this.men[i].put(PITCH.x + f[0], PITCH.z + f[1], Math.atan2(-f[0], -f[1])); this.men[i].rest = i ? 'idle' : 'keep'; this.men[i].face = null; }); this.bowlerMan.put(PITCH.x + 9, PITCH.z - 1, -Math.PI / 2); this.bowlerMan.rest = 'idle'; for (const s of this.stumps) this.stand(s); }
  stand(s) { s.f = null; s.m.position.set(PITCH.x + s.s * E, PITCH.y, PITCH.z + s.k); s.m.rotation.set(0, 0, 0); }
  smash(side, vx) { for (const s of this.stumps) if (s.s === side) s.f = { vx: vx * (.12 + Math.random() * .16), vy: 1.6 + Math.random() * 2.2, vz: (Math.random() - .5) * 2.4, r: (Math.random() - .5) * 12, q: (Math.random() - .5) * 9 }; }
  wreck(dt) { for (const s of this.stumps) if (s.f) { const p = s.m.position, f = s.f; f.vy -= G * dt; p.x += f.vx * dt; p.y = Math.max(PITCH.y + .03, p.y + f.vy * dt); p.z += f.vz * dt; if (p.y > PITCH.y + .035) { s.m.rotation.z += f.r * dt; s.m.rotation.x += f.q * dt; } else { f.vx *= .9; f.vz *= .9; f.vy = 0; s.m.rotation.z += (Math.sign(s.m.rotation.z || 1) * Math.PI / 2 - s.m.rotation.z) * .2; } } }
}

export function openCricket({ scene, ground, hero, input, touch, say, result, shake }) {
  const O = PITCH, ball = new Ball(scene, .042, (() => { const b = new Builder(M.plain); b.ball(0, 0, 0, .042, .042, .042, '#c3261c', { shade: 0 }).ring(0, 0, 0, .0415, .0022, '#f4e6cf'); return b.geometry(); })());
  const me = new Athlete(null, scene, hero), mate = new Athlete(us[1], scene), rivals = [new Athlete(them[0], scene), new Athlete(them[2], scene)], ours = FIELD.map((f, i) => new Athlete(us[i % 3], scene)), umpire = new Athlete({ skin: 0, top: '#fbf8f0', bottom: '#2b2b2f', hair: '#77736e', cap: '#f1eee4' }, scene), spot = mark(scene, '#ffd257', .34, .3), ring = mark(scene, '#ffffff', .5, 0), still = mark(scene, '#ffd257', .5, .12);
  const everybody = [me, mate, ...rivals, ...ours, umpire, ground.bowlerMan, ...ground.men]; for (const a of [me, mate, ...rivals, umpire]) a.floor = O.y; for (const a of ours) a.floor = O.y + GRASS;
  let S = null, phase = 'choose', t = 0, b = null, d = null, swing = null, plan = null, chaser = null, run = null, hits = null, target = { x: -3.1, z: .1 }, last = null, rel = 0, alive = true, cut = true, view = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 44 }, line = {}, tail = 0, won = null, now = 0, hold = 0;
  const wx = x => O.x + x, wz = z => O.z + z, mine = () => S?.side === 0, talk = why => { const l = CRICKET_TALK[why]; line[why] = ((line[why] ?? Math.random() * l.length | 0) + 1) % l.length; say(l[line[why]]); };
  const cast = () => mine() ? { bat: me, other: mate, bowler: ground.bowlerMan, men: ground.men } : { bat: rivals[0], other: rivals[1], bowler: me, men: ours };
  const show = () => { if (!S) return board.score('0/0', '0/0', -1); const f = i => `${S.runs[i]}/${S.out[i]}`; board.score(f(0), f(1), S.side); board.note(phase === 'over' ? '' : S.innings ? `${T.overs(S.balls[S.side])}  ${T.need(Math.max(0, S.target - S.runs[S.side]), BALLS - S.balls[S.side])}` : T.overs(S.balls[S.side])); board.balls(S.log[S.side].slice(-6)); };
  function line_up() { // everybody to their places, and the picture cuts to the next ball
    const C = cast(), on = new Set([C.bat, C.other, C.bowler, umpire, ...C.men]); for (const a of everybody) { a.shown = on.has(a); a.act = null; a.to = null; a.face = null; a.steer = null; a.rest = 'idle'; if (!on.has(a) || a === C.bowler) a.take(false); }
    C.bat.put(wx(-7.1), wz(-.62), .08).take(true); C.bat.rest = 'bat'; C.bat.face = .08; C.bat.grip = 'tap'; C.other.put(wx(CREASE + .2), wz(1.5), -Math.PI / 2).take(true); C.other.face = -Math.PI / 2; C.bowler.floor = O.y; C.bowler.put(wx(14.6), wz(-.75), -Math.PI / 2); C.bowler.face = -Math.PI / 2; umpire.put(wx(E + 1.6), wz(2.6), -Math.PI / 2);
    C.men.forEach((a, i) => { a.put(wx(FIELD[i][0]), wz(FIELD[i][1]), Math.atan2(-6 - FIELD[i][0], -FIELD[i][1])); a.face = a.h; a.rest = i ? 'ready' : 'keep'; }); for (const s of ground.stumps) ground.stand(s);
    b = d = swing = plan = chaser = run = hits = null; phase = 'ready'; t = 0; cut = true; show(); ring.visible = still.visible = false; if (!mine()) { spot.visible = true; board.say(T.bowlHelp[touch]); } else { spot.visible = false; board.say(S.balls[0] < 2 ? T.batHelp[touch] : ''); }
    if (S.innings && S.balls[S.side] === BALLS - 1 && mine() && S.target - S.runs[0] === 6) talk('last');
  }
  function start(first) { S = new Score(first); talk('start'); target = { x: -3.1, z: .1 }; last = null; line_up(); board.big(first ? T.bowl : T.bat); }
  // The bowler lets go. x, z: where it should land. s: speed.
  function release(x, z, s, turn) {
    const from = { x: CREASE - .1, y: 2.12, z: -.5 }, time = (from.x - x) / s, vy = (-from.y + .036 + G * time * time / 2) / time; b = { ...from, vx: -s, vz: (z - from.z) / time, vy, hop: 0, turn }; ball.put(wx(b.x), O.y + b.y, wz(b.z)); phase = 'flight'; t = 0; swing = null; sfx.throw?.();
    const out = -s * .87; d = { x, z, s, land: time, meet: time + (x - BAT) / Math.abs(out), at: z + ((z - from.z) / time * .87 + turn) * (x - BAT) / Math.abs(out) }; spot.position.set(wx(x), O.y + .015, wz(z)); spot.visible = true; ring.position.set(wx(BAT), O.y + .012, wz(d.at)); still.position.copy(ring.position); still.visible = ring.visible = mine();
    if (!mine()) judge();
  }
  // The rival batter decides while the ball is on its way.
  function judge() {
    const same = last && Math.hypot(last.x - d.x, last.z - d.z) < .55, L = d.x, hard = (L < -5.5 ? .85 : L < -4.7 ? .3 : L < -1.8 ? .55 : L < -.6 ? .25 : .1) + (Math.abs(d.at - .05) < .2 ? .16 : d.at > .25 && d.at < .6 ? .24 : 0) + (rel > .9 ? .2 : 0) + (d.s - 15) * .045 - (same ? .32 : 0), left = BALLS - S.balls[1], need = S.innings ? (S.target - S.runs[1]) / Math.max(1, left) : 1.6; last = { x: d.x, z: d.z };
    if (d.at < -.5 || d.at > 1.0) return; plan = { late: bell() * (.046 + .09 * Math.max(0, hard)) + .008, aim: clamp(bell() * .75, -1, 1), loft: Math.random() < clamp(.14 + (need - 1.2) * .22, .08, .75) }; plan.when = d.meet + plan.late - SWING;
  }
  function hit() { // press while batting: first the stroke, then runs
    if (phase === 'flight' && !swing && !b.passed) { swing = { at: t, aim: clamp(input.x, -1, 1), loft: input.y > .35 }; me.play('hit'); me.grip = 'hit'; sfx.swish?.(); return; } if (phase === 'play' && run && !run.closed) askRun();
  }
  function askRun() { if (run.on || run.asked >= 3) { if (run.on && run.asked - run.done < 2) run.asked++; return; } run.asked++; set_off(); }
  function set_off() { run.on = true; run.t = 0; const C = cast(), k = run.done % 2 ? 1 : -1; C.bat.act = null; C.bat.grip = 'run'; C.bat.go(wx(-k * CREASE), wz(-1.0), PACE); C.other.go(wx(k * CREASE), wz(1.35), PACE); C.bat.face = C.other.face = null; }
  // The bat has met the ball: where will it go, and who gets there first?
  function strike(o) {
    Object.assign(b, { x: BAT, vx: o.vx, vy: o.vy, vz: o.vz, hop: 0, roll: false, hitAt: 0 }); b.y = Math.max(.25, b.y); phase = 'play'; t = 0; hits = o; spot.visible = ring.visible = still.visible = false; sfx.bat?.(o.q); shake(o.q * .05); run = { done: 0, asked: 0, on: false, t: 0, closed: false };
    const C = cast(), c = { ...b }, path = [{ ...c }]; let edge = null; for (let s = 0; s < 9; s += .05) { fly(c, .05); path.push({ x: c.x, y: c.y, z: c.z, hop: c.hop }); if (!inside(c.x, c.z)) { edge = path.length * .05; break; } if (Math.hypot(c.vx, c.vz) < .2 && c.roll) break; }
    let best = null; [...C.men, C.bowler].forEach((a, i) => { const bowls = i === C.men.length, slow = bowls ? .6 : i ? .5 : .35, fx = a.x - O.x, fz = a.z - O.z; for (let k = 1; k < path.length; k++) { const p = path[k], s = k * .05; if (p.y > 2.25) continue; if (Math.hypot(p.x - fx, p.z - fz) < Math.max(0, s - slow) * 4.7 + (bowls ? .4 : .6)) { if (!best || s < best.s) best = { a, s, p, air: !p.hop && p.y > .12 }; break; } } }); if (!best) { const p = path.at(-1); let a = C.men[1], near = 1e9; for (const m of C.men) { const q = Math.hypot(m.x - wx(p.x), m.z - wz(p.z)); if (q < near) { near = q; a = m; } } best = { a, s: edge ? 99 : path.length * .05 + near / 4.7, p, air: false }; }
    chaser = best; chaser.a.go(wx(best.p.x), wz(best.p.z), 5); chaser.edge = edge; for (const m of C.men) if (m !== chaser.a) m.rest = 'ready'; C.men[0].go(wx(-E - .5), wz(.2)); if (C.bowler !== chaser.a) C.bowler.go(wx(E + .5), wz(-.2)); if (C.bat.act === null) C.bat.grip = 'hit';
    // How many runs are safe?
    const end = nearEnd(best.p), home = best.s + .72 + Math.hypot(best.p.x - end * E, best.p.z) / 15; chaser.home = home; run.safe = edge && best.s > edge ? 4 : Math.floor((home - .1) / (RUN / PACE + .16)); if (best.air) run.safe = 0; if (mine() && run.safe > 0 && run.safe < 4) setTimeout(() => { if (alive && phase === 'play') talk('run'); }, 350); if (mine() && o.perfect) board.say(T.perfect);
  }
  const nearEnd = p => p.x > 0 ? 1 : -1;
  function dead(runs, why, big, kind) { if (phase === 'dead') return; phase = 'dead'; t = 0; tail = why ? 2.7 : runs >= 4 ? 2.6 : 1.7; const wicket = !!why; if (run) run.closed = true; S.add(runs, wicket); show(); board.big(big ?? (wicket ? T[why] : T.runs(runs)), kind ?? (wicket ? mine() ? 'bad' : 'good' : runs >= 4 ? mine() ? 'good' : 'bad' : '')); if (wicket) { umpire.play('out', { hold: true }); sfx.cheer?.(mine() ? .5 : 1); const C = cast(); for (const m of C.men) m.play('joy', { loop: true }); C.bowler.play('joy', { loop: true }); C.bat.stop(); C.bat.grip = 'tap'; if (why === 'bowled') talk('bowled'); else talk(why); shake(.06); } else if (runs >= 4) { umpire.play(runs === 6 ? 'six' : 'hands', { hold: true }); sfx.cheer?.(mine() ? 1 : .5); if (mine()) talk(runs === 6 ? 'six' : 'four'); } else if (!runs && !mine() && Math.random() < .6) talk('dot'); }
  function finish() { phase = 'over'; const w = S.winner; won = w === 0; board.say(''); board.balls(null); const by = w < 0 ? '' : S.side === w ? T.winBy(WICKETS - S.out[w], true) : T.winBy(Math.abs(S.runs[0] - S.runs[1]), false), prize = result(won, S); show(); board.pick(w < 0 ? T.tie : won ? T.win : T.lose, [by, prize && T.prize(prize)].filter(Boolean).join('. '), [[T.again, () => { choose(); }], [T.leave, () => leave()]]); if (w >= 0) talk(won ? 'won' : 'lost'); won ? sfx.pay() : sfx.sad(); for (const a of everybody) if (a.shown) { const ok = (a === me || a === mate || ours.includes(a)) === won; a.stop(); a.take(false); a.play(ok ? 'joy' : 'sad', ok ? { loop: true } : { hold: true }); } me.put(wx(-4.4), wz(.2), -1.9); me.face = -1.9; me.play(won ? 'joy' : 'sad', won ? { loop: true } : { hold: true }); cut = true; }
  let leave = () => {};
  function choose() { S = new Score(0); phase = 'choose'; line_up(); S = null; phase = 'choose'; show(); board.balls(null); board.note(''); board.say(''); spot.visible = false; board.pick(T.choose, T.rules, [[T.bat, () => start(0)], [T.bowl, () => start(1)]]); }

  function bowling(dt) {
    const B = cast().bowler; if (mine()) { if (phase === 'ready' && t > 1.15) { phase = 'runup'; t = 0; B.go(wx(CREASE + .55), wz(-.62), 5.8); B.face = -Math.PI / 2; } }
    else if (phase === 'ready' || phase === 'runup') { target.x = clamp(target.x - input.y * 3.6 * dt, -6.5, .8); target.z = clamp(target.z - input.x * 1.7 * dt, -.75, 1.0); spot.position.set(wx(target.x), O.y + .015, wz(target.z)); spot.visible = true; }
    if (phase !== 'runup') return; const go = 1.42, k = t / go; if (!mine()) board.meter(Math.min(1, k), .8, .92); if (!B.bowled && k > .8) { B.bowled = true; B.play('bowl'); }
    if (mine() ? k >= .97 : k >= 1 && !B.let) { if (mine()) { const fast = 14.6 + Math.min(2.4, S.balls[0] * .16) + Math.random() * 1.8, r = Math.random(), L = r < .16 ? -5.9 : r < .74 ? -3.4 + bell() * 1.0 : -1 + bell() * .7; B.bowled = false; release(clamp(L, -6.3, .6), clamp(.12 + bell() * .3, -.42, .72), fast, S.balls[0] > 3 ? bell() * .7 : bell() * .25); } else throwIt(1); }
  }
  function throwIt(k) { const B = cast().bowler, good = k >= .8 && k <= .92, miss = good ? 0 : k < .8 ? (.8 - k) / .8 : (k - .92) / .08 * .5; rel = good ? 1 - Math.abs(k - .86) / .06 * .3 : Math.max(0, .55 - miss); board.meter(null); B.bowled = false; if (B.act?.name !== 'bowl') { B.play('bowl'); B.act.t = .2; } board.say(good ? T.great : T.loose); release(clamp(target.x + bell() * (good ? .12 : .5 + miss * 1.4), -6.6, 2.4), clamp(target.z + bell() * (good ? .05 : .16 + miss * .5), -1.1, 1.25), good ? 17.6 : 15.4 - miss, bell() * (good ? .5 : .2)); }

  function flying(dt) {
    const x0 = b.x; if (fly(b, dt)) { if (b.hop === 1) { b.vx *= .87 / .84; b.vz = b.vz * .87 / .84 + b.turn; b.vy = Math.abs(b.vy) * (.54 / .46); sfx.bounce?.(.5); } }
    const C = cast(); if (mine()) { const s = Math.max(0, d.meet - t); ring.scale.setScalar(1 + s * 2.6); ring.children[0].material.opacity = clamp(1.2 - s, .15, .95); C.bat.grip = swing ? 'hit' : t > d.meet - .75 ? 'lift' : 'tap'; } else C.bat.grip = swing ? 'hit' : t > d.meet - .75 ? 'lift' : 'tap';
    // Feet to the line of the ball, the easy part of batting.
    if (!swing) { C.bat.z += (wz(clamp(d.at, -.45, .85) - .6) - C.bat.z) * ease(5, dt); }
    if (!mine() && plan && !swing && t >= plan.when) { swing = { at: plan.when, aim: plan.aim, loft: plan.loft }; C.bat.play('hit'); }
    if (swing && !swing.done) { const contact = swing.at + SWING, late = contact - d.meet; if (t >= Math.max(d.meet, contact)) { swing.done = true; const reach = d.at > 1.05 || d.at < -.62 ? 0 : 1 - clamp(Math.abs(d.at - .15) - .5, 0, .5), o = shot(late, swing.aim, swing.loft, reach); if (o) { C.bat.h = .08 - swing.aim * .25; return strike(o); } if (mine()) board.say(late < 0 ? T.early : T.late); } }
    if (b.x < -E && x0 >= -E && !b.gone) { b.gone = true; if (Math.abs(b.z) < .165 && b.y < .75) { ground.smash(-1, b.vx); sfx.stumps?.(); b.vx *= .25; b.vy = 1; return dead(0, 'bowled'); } b.passed = true; }
    if (b.x < -E - 2.5) { const K = C.men[0]; K.play('catch', { hold: true }); b = null; ball.mesh.visible = false; if (mine() && !swing) board.say(T.missed); else if (!mine() && Math.random() < .5) talk('appeal'); return dead(0); } const K = C.men[0]; if (t > d.land) { K.z += (wz(b.z) - K.z) * ease(6, dt); }
  }
  function playing(dt) {
    const C = cast(), c = chaser, x0 = b?.x; if (b && !b.held) { if (fly(b, dt) && b.hop === 1) sfx.bounce?.(.35); if (!b.thrown && !inside(b.x, b.z)) { const six = !b.hop && Math.abs(b.x) > 17; b.over = true; dead(six ? 6 : 4, null, six ? T.six : T.four); return; } }
    if (run.on) { run.t += dt; if (Math.abs(C.bat.x - wx((run.done % 2 ? -1 : 1) * CREASE)) < .3) { run.done++; run.on = false; sfx.tick(); board.say(T.runs(run.done)); if (run.asked > run.done && !run.closed) set_off(); else { const k = run.done % 2 ? -1 : 1; C.bat.face = k * Math.PI / 2; C.other.face = -k * Math.PI / 2; } } }
    if (!mine() && !run.on && !run.closed && t > .45 && run.done < run.safe && run.done < 3 && !c.air) { run.asked++; set_off(); }
    if (b.held) { // in hand, then thrown to the nearer end
      hold += dt; const h = c.a.hand(0); b.x = h.x - O.x; b.y = h.y - O.y; b.z = h.z - O.z; if (hold > .34 && c.a.act?.name !== 'throw') { c.a.face = Math.atan2(wx(c.end * E) - c.a.x, wz(0) - c.a.z); c.a.play('throw'); } if (hold > .7) { const far = Math.hypot(c.end * E - b.x, b.z), time = Math.max(.18, far / 15); b = { x: b.x, y: b.y, z: b.z, vx: (c.end * E - b.x) / time, vz: -b.z / time, vy: (.55 - b.y + G * time * time / 2) / time, thrown: true, left: time }; }
    } else if (b.thrown) { b.left -= dt; if (b.left <= 0) { run.closed = true; if (run.on) { ground.smash(c.end, b.vx); sfx.stumps?.(); return dead(run.done, 'runout'); } b.vx = b.vz = 0; ball.mesh.visible = false; return dead(run.done); } }
    else if (t >= c.s - .02 && (Math.hypot(b.x - c.a.x + O.x, b.z - c.a.z + O.z) < 1.15 || t > c.s + .5)) {
      if (c.air && !b.hop) { const safe = Math.random() < (mine() ? .8 : .88) - (hits.q > .8 ? .12 : 0); c.a.play('catch', { hold: true }); if (safe) { b.held = true; ball.mesh.visible = false; run.closed = true; return dead(0, 'caught'); } board.big(T.dropped, mine() ? 'good' : 'bad'); b.vx *= .15; b.vz *= .15; b.vy = 1.2; b.hop = 1; c.air = false; c.s = t + .55; return; }
      b.held = true; hold = 0; c.end = nearEnd(b); c.a.stop(); c.a.play('pick'); }
    else if (t > c.s - .3 && c.air && c.a.act?.name !== 'catch' && !b.hop) c.a.play('catch', { hold: true });
    if (t > 12) dead(run.done);
  }
  function tick(dt) {
    now += dt; t += dt; if (!alive) return; if (phase !== 'choose' && phase !== 'over') { bowling(dt); if (phase === 'flight') flying(dt); else if (phase === 'play') playing(dt); else if (phase === 'dead') { if (b && !b.held && b.vx !== undefined && !b.thrown) fly(b, dt); if (t > tail) { if (S.done) { if (S.next()) { last = null; line_up(); board.big(`${T.turn}\n${mine() ? T.chase(S.target) : T.defend(S.target)}`); t = -1.4; } else finish(); } else line_up(); } } }
    for (const a of everybody) if (a.shown) a.update(dt); ground.wreck(dt); if (b) { ball.mesh.visible = !(phase === 'dead' && b.held); ball.p.set(wx(b.x), O.y + (Math.abs(b.x) > 9.7 || Math.abs(b.z) > 1.2 ? GRASS : 0) + b.y, wz(b.z)); } else if (phase === 'ready' || phase === 'runup') { ball.mesh.visible = true; cast().bowler.hand(0, ball.p); ball.fresh = true; }
    const busy = phase === 'play' && run && !run.closed; board.keys(phase === 'choose' || phase === 'over' ? '' : mine() ? busy ? T.run : T.hit : phase === 'runup' ? T.now : phase === 'ready' ? T.ball : '', '', busy && !run.on && run.safe > run.done && run.safe < 4);
  }
  // The camera: behind the batter, behind the bowler, then after the ball.
  function place(camera, dt, portrait, fov0) {
    const P = new THREE.Vector3(), L = new THREE.Vector3(); let f = portrait ? 60 : 40, k = 5; const bat = mine() || phase === 'choose';
    if (phase === 'over') { P.set(wx(-8.4), O.y + 1.5, wz(1.7)); L.set(wx(-4.4), O.y + 1.15, wz(.1)); f = portrait ? 58 : 40; }
    else if (phase === 'choose') { const a = now * .06; P.set(wx(-15 + Math.sin(a) * 2), O.y + 3.4, wz(6)); L.set(wx(2), O.y + .6, wz(-.5)); f = portrait ? 66 : 46; }
    else if (phase === 'play' || phase === 'dead') { const q = ball.p; if (bat) { P.set(wx(-E - 5.6), O.y + 4.3, wz(.9)); } else P.set(wx(E + 7.5), O.y + 3.1, wz(.8)); L.copy(q); L.y = Math.max(O.y + .5, Math.min(q.y, O.y + 14)); const far = P.distanceTo(q); f = clamp(mix(portrait ? 60 : 44, portrait ? 34 : 21, clamp((far - 12) / 34, 0, 1)), 20, 62); if (phase === 'dead' && (t > .5 || !b)) { k = 3; } if (q.distanceTo(P) < 2) L.set(wx(0), O.y + 1, wz(0)); k = 9; }
    else if (bat) { P.set(wx(-E - (portrait ? 4.6 : 4.0)), O.y + 2.05, wz(.62)); L.set(wx(4.5), O.y + .85, wz(-.12)); } else { P.set(wx(E + (portrait ? 11.5 : 9.6)), O.y + 2.9, wz(.95)); L.set(wx(-6), O.y + .5, wz(-.05)); f = portrait ? 46 : 31; }
    const e = cut ? 1 : ease(k, dt); cut = false; view.p.lerp(P, e); view.l.lerp(L, e); view.f += (f - view.f) * (e === 1 ? 1 : ease(4, dt)); camera.position.copy(view.p); camera.lookAt(view.l); if (Math.abs(camera.fov - view.f) > .01) { camera.fov = view.f; camera.updateProjectionMatrix(); } ball.draw(camera, dt, phase === 'flight' || phase === 'play');
  }
  board.open({ us: T.us, them: T.them, leave: T.leave }); choose();
  return {
    tick, place, press() { if (phase === 'choose' || phase === 'over') return; if (mine()) hit(); else if (phase === 'ready' && t > .35) { phase = 'runup'; t = 0; const B = cast().bowler; B.go(wx(CREASE + .55), wz(-.62), 5.8); B.face = -Math.PI / 2; } else if (phase === 'runup' && t > .3) throwIt(t / 1.42); },
    get focus() { return phase === 'play' ? { x: clamp(ball.p.x, O.x - 20, O.x + 22), z: O.z } : { x: O.x + (mine() || !S ? -3 : 1), z: O.z }; }, get phase() { return phase; }, get score() { return S; }, get delivery() { return d; }, get time() { return t; }, get run() { return run; }, start, target, set onLeave(f) { leave = f; }, get won() { return won; }, me,
    close() { alive = false; for (const a of [mate, ...rivals, ...ours, umpire]) a.gone(); me.take(false); ball.gone(); for (const m of [spot, ring, still]) m.removeFromParent(); ground.reset(); board.keys('', ''); board.meter(null); return { x: wx(-6), z: wz(9), h: Math.PI }; },
  };
}
