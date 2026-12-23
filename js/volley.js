// Beach volleyball, two against two, first to seven. The player and Kasun against two fishermen.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { COURT } from './town.js';
import { Athlete, Ball, mark, board, clamp, ease, bell } from './sport.js';
import { VOLLEY as T, VOLLEY_TALK } from './text.js';
import { sfx } from './audio.js';

const C = COURT, G = 8.4, R = .125, TO = 7, NET = C.net;
const LOOKS = [{ skin: 1, top: '#e2b13c', bottom: '#2b3542', hair: '#151210' }, { skin: 2, top: '#b3392b', bottom: '#35404f', hair: '#1d1512', moustache: true }, { skin: 0, top: '#b3392b', bottom: '#2b2b2f', hair: '#151210', cap: '#23262b' }];
const HOME = [[[-4.4, -1.7], [-3.4, 1.9]], [[4.2, 1.7], [3.4, -1.9]]];
const wx = x => C.x + x, wz = z => C.z + z, shape = () => { const b = new Builder(M.plain); b.ball(0, 0, 0, R, R, R, '#f3ead6', { shade: .08 }); for (const [rx, rz, c] of [[0, 0, '#2f6fb3'], [1.2, .5, '#e2b13c'], [2.3, 1.1, '#2f6fb3']]) b.ring(0, 0, 0, R * .985, R * .1, c, { rx, rz }); return b.geometry(); };

export class VolleyCourt { // the three of them wait on the sand until somebody comes to play
  constructor(scene) { this.scene = scene; this.men = LOOKS.map(l => { const a = new Athlete(l, scene); a.floor = C.y; return a; }); this.ball = new THREE.Mesh(shape(), gloss); this.ball.castShadow = true; scene.add(this.ball); this.reset(); for (const a of this.men) a.update(.1); }
  idle(dt, who) { const d = Math.hypot(who.x - C.x, who.z - C.z), on = d < 90; this.ball.visible = on; for (const a of this.men) { a.shown = on; if (on && d < 55) a.update(dt); } }
  reset() { this.men[0].put(wx(-.9), wz(-5.4), 2.2); this.men[1].put(wx(1.4), wz(-4.9), -1.3); this.men[2].put(wx(.6), wz(-3.9), 3.0); for (const a of this.men) { a.rest = 'idle'; a.face = null; a.top = 5; a.steer = null; } this.men[0].rest = 'talk'; this.ball.position.set(wx(-.3), C.y + R, wz(-4.5)); this.ball.visible = true; }
}

export function openVolley({ scene, court, hero, input, touch, say, result, shake }) {
  const me = new Athlete(null, scene, hero), [mate, r0, r1] = court.men, sides = [[me, mate], [r0, r1]], all = [me, mate, r0, r1], ball = new Ball(scene, R, shape()), yours = mark(scene, '#ffc531', .55, .3), other = mark(scene, '#ffffff', .4, .15); court.ball.visible = false; me.floor = C.y;
  let phase = 'choose', t = 0, now = 0, pts = [0, 0], server = 0, turn = [0, 0], play = null, press = null, alive = true, won = null, cut = true, leave = () => {}, line = {}, rallies = 0; const view = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 46 }, B = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0 };
  const talk = (why, who = why === 'theirs' || why === 'ours' || why === 'beaten' ? 1 : 0) => { const l = VOLLEY_TALK[why]; line[why] = ((line[why] ?? Math.random() * l.length | 0) + 1) % l.length; say(l[line[why]], who ? r0 : mate, who); }, sideOf = a => sides[0].includes(a) ? 0 : 1, local = a => ({ x: a.x - C.x, z: a.z - C.z });
  const show = () => { board.score(pts[0], pts[1], phase === 'over' ? -1 : server); };
  // Seconds until the ball comes down to a height.
  const fall = h => { const q = B.vy * B.vy + 2 * G * (B.y - h); return q < 0 ? null : (B.vy + Math.sqrt(q)) / G; }, landing = h => { const s = fall(h); return s == null ? null : { s, x: B.x + B.vx * s, z: B.z + B.vz * s }; };
  // Over to a point, as fast as asked but always clear of the net. top: how high it goes, or nothing for a hard hit.
  function send(to, { top, time, low = false } = {}) {
    let s = time; if (top) { const u = Math.max(.3, top - B.y); s = Math.sqrt(2 * u / G) + Math.sqrt(2 * (top - R) / G); } if (B.x * to.x < 0 && !low) for (let k = 0; k < 60; k++) { const f = -B.x / (to.x - B.x), q = f * s, vy = (R - B.y + G * s * s / 2) / s; if (B.y + vy * q - G * q * q / 2 > NET + R + .1) break; s += .03; }
    B.vx = (to.x - B.x) / s; B.vz = (to.z - B.z) / s; B.vy = (R - B.y + G * s * s / 2) / s;
  }
  function ready(serve) { // to their places for the next serve
    phase = 'serve'; t = 0; play = null; press = null; yours.visible = other.visible = false; for (const [s, two] of sides.entries()) two.forEach((a, i) => { const serving = s === server && i === turn[s], [x, z] = HOME[s][i]; a.act = null; a.steer = null; a.rest = 'ready'; a.top = 5; if (serve) a.put(wx(x), wz(z)); serving ? a.go(wx(s ? 7.9 : -7.9), wz(z * .8), 4.4) : a.go(wx(x), wz(z), 4); a.face = s ? -Math.PI / 2 : Math.PI / 2; }); show(); const mine = !server && !turn[0]; board.say(mine ? T.yourServe : rallies < 2 ? T.help[touch] : ''); if (Math.max(...pts) === TO - 1) board.note(T.to(TO));
  }
  const holder = () => sides[server][turn[server]];
  function serve(x, z) { const a = holder(), s = server ? -1 : 1; a.stop(); a.rest = 'ready'; a.play('serve'); a.act.t = .18; phase = 'toss'; t = 0; play = { aim: { x: x * s, z }, side: server, touches: 1, by: a, next: null }; }
  // Who takes it now, and where?
  function decide() {
    const p = landing(R); if (!p) return; const s = p.x < 0 ? 0 : 1, crossing = s !== play.side; play.out = Math.abs(p.x) > C.long + .1 || Math.abs(p.z) > C.wide + .1; play.at = p; play.crossed = !crossing; let a; if (crossing) { a = sides[s].map(q => { const l = local(q); return [Math.hypot(l.x - p.x, l.z - p.z) - (q === me ? .5 : 0), q]; }).sort((u, v) => u[0] - v[0])[0][1]; } else a = sides[s].find(q => q !== play.by); play.next = a; play.side2 = s;
    const spot = a === me ? yours : other; yours.visible = other.visible = false; spot.visible = true; spot.position.set(wx(p.x), C.y + .015, wz(p.z)); spot.children.forEach(c => c.material.color.set(play.out && crossing ? '#ff5a3c' : a === me ? '#ffc531' : '#ffffff'));
    if (a === me) { board.say(crossing && play.out ? T.out : T.yours); if (!crossing && Math.random() < .7) talk('hit'); else if (crossing && Math.random() < .45) talk('yours'); } else { board.say(''); if (a === mate && crossing && Math.random() < .5) talk('mine'); }
    // The computer's players read the ball a little late, and not always rightly.
    play.wake = a === me ? 0 : crossing ? .16 + Math.random() * .16 + (s ? .05 : 0) : .1; const hard = Math.hypot(B.vx, B.vz) > 9; play.slip = a !== me && crossing && Math.random() < (hard ? s ? .46 : .2 : s ? .15 : .05); play.leave = a !== me && play.out && crossing && Math.random() < .75; play.high = !crossing && play.touches === 2 || !crossing && a !== me && Math.abs(p.x) < 3.2 && play.touches >= 1 && play.kind === 'set';
    for (const q of sides[s]) if (q !== a && q !== me) { const f = s ? 1 : -1; q.go(wx(f * (crossing ? 2.2 : 3.6)), wz(clamp(-p.z * .5, -2.6, 2.6)), 4.2); } for (const q of sides[1 - s]) if (q !== me && !crossing) { const i = sides[1 - s].indexOf(q); q.go(wx(HOME[1 - s][i][0]), wz(HOME[1 - s][i][1]), 3.6); }
  }
  // Somebody touches the ball. kind: pass, set, smash, over.
  function touchBall(a, kind, aim, q) {
    const s = sideOf(a), f = s ? -1 : 1, first = play.by && sideOf(play.by) !== s, n = first ? 1 : play.touches + 1; play = { side: s, touches: n, by: a, kind }; const err = (1 - q) * 1.5 + .12, mates = sides[s].find(o => o !== a), l = local(mates); sfx.pop?.(kind === 'smash' ? 1 : .45);
    if (kind === 'smash') { const to = { x: f * clamp(5 + aim.x * 2.1 + bell() * err * .8, 1.6, 9.2), z: clamp(aim.z * 3.5 + bell() * err * .7, -5.2, 5.2) }; if (a.act?.name !== 'spike') a.play('spike'); a.act.t = Math.max(a.act.t, .13); send(to, { time: a === me ? .42 + (1 - q) * .2 : s ? .72 + Math.random() * .22 : .55 }); if (a === me) shake(.05); wall(s, to); }
    else if (kind === 'over') { a.play(B.y > 1.55 ? 'set' : 'bump'); a.act.t = .1; send({ x: f * clamp(5.2 + aim.x * 2 + bell() * err, 1.4, 9), z: clamp(aim.z * 3.3 + bell() * err, -5, 5) }, { top: 4.2 }); }
    else { a.play(B.y > 1.55 ? 'set' : 'bump'); a.act.t = .1; const near = n === 1 ? 1.9 : 1.35; play.kind = n === 1 ? 'pass' : 'set'; send({ x: -f * clamp(near + bell() * err * .8, .7, 6), z: clamp(l.z * .55 + bell() * err, -3.8, 3.8) }, { top: n === 1 ? 4.5 : 4.9, low: true }); }
    decide();
  }
  function wall(s, to) { const o = sides[1 - s].filter(q => q !== me).map(q => [Math.abs(local(q).z - B.z) + Math.abs(local(q).x) * .5, q]).sort((a, b) => a[0] - b[0])[0]; if (!o || o[0] > 3.4 || Math.random() < .45) return; const q = o[1]; q.stop(); q.play('block', { hold: true }); setTimeout(() => { if (q.act?.name === 'block') q.act = null; }, 620); q.jump(3.3); play.wall = Math.random() < .16 && o[0] < 1.6 ? q : null; }
  function mineToHit() { // the player's own touch
    if (!press) return; if (press.until < now) { press = null; return; } if (play.by === me || play.at && B.x > .35) return; const l = local(me), d = Math.hypot(l.x - B.x, l.z - B.z), forced = sideOf(play.by) === 0 && play.touches >= 2, smash = press.kind === 'smash', tall = smash && B.y > 1.95 && l.x > -4.6;
    if (smash && B.vy < 1.5 && l.x > -4.4 && d < 1.7 && B.y > 2.2 && B.y < 3.9 && me.y <= me.floor + .02) { me.jump(3.7); me.play('spike'); press.until = now + .6; }
    if (B.y > (tall ? 3.05 : 2.15) || B.y < .16 || d > (B.y < 1.3 ? 1.75 : 1.35)) return; const q = clamp(1.15 - d * .5, .25, 1), aim = { x: input.y, z: input.x }; press = null; if (tall) { if (me.act?.name !== 'spike') { me.play('spike'); me.jump(2.6); } touchBall(me, 'smash', aim, q); } else touchBall(me, smash || forced ? 'over' : 'pass', aim, q);
  }
  function theirs(dt) { // everybody the computer plays
    const a = play.next; if (!a || a === me || play.leave) return; play.wake -= dt; if (play.wake > 0) return; const s = sideOf(a), f = s ? -1 : 1, l = local(a), crossing = sideOf(play.by) !== s, n = crossing ? 1 : play.touches + 1, last = n >= 3, spike = last && play.kind !== 'pass' && Math.abs(play.at.x) < 3.4, h = spike ? 2.75 : n === 1 ? .95 : 1.9, p = landing(h) ?? landing(.6) ?? play.at, slip = play.slip ? .85 : 0; if (B.x * f > .2) { a.go(wx(clamp(p.x, -9, 9)), wz(p.z + slip), 4.6); return; }
    a.go(wx(p.x - f * (spike ? .35 : .1)), wz(p.z + slip), s ? 4.4 : 5.3); a.face = Math.atan2(B.x * -1 + f * 3, B.z * -.4); const d = Math.hypot(l.x - B.x, l.z - B.z); if (spike && p.s < .34 && p.s > .05 && a.y <= a.floor + .02 && d < 1.8) { a.jump(3.5); a.play('spike'); }
    if (B.y <= h + .12 && B.vy < 1 && d < (play.slip ? .62 : 1.02)) { const foe = sides[1 - s].map(local), aim = { x: bell() * .55, z: Math.random() < .62 ? -Math.sign(foe[0].z + foe[1].z + bell() * .8 || 1) * (.35 + Math.random() * .55) : bell() * .6 }; if (last) touchBall(a, spike && Math.random() < .82 ? 'smash' : 'over', aim, s ? .74 : .86); else touchBall(a, 'pass', aim, s ? .8 : .92); }
  }
  function step(dt) {
    const x0 = B.x; B.vy -= G * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; if (x0 * B.x <= 0 && x0 !== B.x && !B.dead) { // at the net
      const l = local(me), up = me.y > me.floor + .16, far = Math.abs(l.z - B.z); if (B.vx < 0 && up && l.x > -1.7 && far < .85 && B.y < 3.15 && B.y > NET - .1) { B.x = .15; play = { side: 0, touches: 1, by: me, kind: 'block' }; send({ x: 1.6 + Math.random() * 2.6, z: clamp(B.z + bell() * 1.6, -3.8, 3.8) }, { time: .62 }); sfx.pop?.(.8); talk('good'); return decide(); }
      if (play?.wall && B.vx > 0) { B.x = -.15; const w = play.wall; play = { side: 1, touches: 1, by: w, kind: 'block' }; send({ x: -1.4 - Math.random() * 2, z: clamp(B.z + bell(), -3.6, 3.6) }, { time: .7 }); sfx.pop?.(.7); return decide(); }
      if (B.y < NET + R * .6 && Math.abs(B.z) < C.wide + .5) { if (B.y > NET - .02) { B.vx *= .45; B.vy = Math.max(1.6, B.vy * -.3); B.vz *= .6; } else { B.x = x0 > 0 ? .16 : -.16; B.vx *= -.1; B.vz *= .3; B.vy = Math.min(0, B.vy) * .4; B.net = true; } sfx.net?.(); decide(); } }
    if (B.y <= R) { B.y = R; const inn = Math.abs(B.x) <= C.long + .1 && Math.abs(B.z) <= C.wide + .1, by = sideOf(play.by), loser = inn && !(B.net && B.x < 0 === (by === 0)) ? B.x < 0 ? 0 : 1 : by; sfx.sand?.(); B.vy = Math.abs(B.vy) * .32; B.vx *= .35; B.vz *= .35; point(1 - loser, B.net ? T.net : inn ? T.ace : T.out); }
  }
  function point(s, why) { phase = 'point'; t = 0; rallies++; pts[s]++; if (s !== server) { turn[s] = 1 - turn[s]; server = s; } show(); yours.visible = other.visible = false; board.big(`${s ? T.lost : T.point}`, s ? 'bad' : 'good'); board.say(why); sfx.cheer?.(s ? .35 : .8); for (const a of all) { a.stop(); a.steer = null; const ok = sideOf(a) === s; if (Math.random() < .75 || a === me) a.play(ok ? 'joy' : 'sad', ok ? { loop: true } : { hold: true }); } if (pts[s] < TO) { if (Math.max(...pts) === TO - 1 && Math.random() < .8) talk('last'); else if (Math.random() < .7) talk(s ? why === T.net ? 'oops' : 'theirs' : 'good'); } }
  function finish() { phase = 'over'; t = 0; won = pts[0] > pts[1]; const prize = result(won, pts); show(); talk(won ? 'won' : 'ours'); won ? sfx.pay() : sfx.sad(); board.say(''); board.note(''); all.forEach((a, i) => { const ok = sideOf(a) === 0 === won; a.act = null; a.put(wx(sideOf(a) ? 2.2 : -2.2), wz(i % 2 ? 1 : -.5), sideOf(a) ? -Math.PI / 2 : -Math.PI / 2); a.face = -Math.PI / 2; a.play(ok ? 'joy' : 'sad', ok ? { loop: true } : { hold: true }); }); cut = true; board.pick(won ? T.win : T.lose, `${pts[0]} - ${pts[1]}${prize ? `. ${T.prize(prize)}` : ''}`, [[T.again, begin], [T.leave, () => leave()]]); }
  function begin() { pts = [0, 0]; server = 0; turn = [0, 0]; rallies = 0; won = null; cut = true; board.note(T.to(TO)); ready(true); talk('start'); }
  function tick(dt) {
    if (!alive) return; now += dt; t += dt; const a = holder();
    if (phase === 'serve' || phase === 'toss' && t < .16) { a.hand(phase === 'toss' ? 0 : 1, ball.p); B.x = ball.p.x - C.x; B.y = Math.max(.7, ball.p.y - C.y + .1); B.z = ball.p.z - C.z; B.net = false; B.vx = B.vy = B.vz = 0; if (phase === 'serve') { if (a !== me && t > (rallies ? 1.7 : 2.4)) serve(4.6 + bell() * 1.5, bell() * 1.9); else if (a === me && !a.to) { a.rest = 'ready'; } } }
    else if (phase === 'toss') { phase = 'rally'; t = 0; sfx.pop?.(.6); send(play.aim, { time: 1.3 }); decide(); }
    if (phase === 'rally') { step(dt); if (phase === 'rally') { theirs(dt); if (phase === 'rally') mineToHit(); } } else if (phase === 'point') { B.vy -= G * dt; B.x += B.vx * dt; B.z += B.vz * dt; B.y = Math.max(R, B.y + B.vy * dt); if (B.y === R) { B.vy *= -.3; B.vx *= .9; B.vz *= .9; } if (t > 2.1) Math.max(...pts) >= TO ? finish() : ready(); }
    // The player runs with the keys. Left alone, they drift towards a ball that is theirs.
    if (phase === 'rally' || phase === 'point' && t > 9) { const m = Math.hypot(input.x, input.y); me.top = 5.6; if (m > .12) { me.to = null; me.steer = { x: input.y / Math.max(1, m), z: input.x / Math.max(1, m) }; } else { me.steer = null; if (play?.next === me && play.at && !(play.out && play.side2 !== sideOf(play.by))) { const p = landing(1.4) ?? play.at; me.go(wx(clamp(p.x, -9, -.6)), wz(p.z), 3.3); } else me.to = null; } me.face = Math.PI / 2; } else me.steer = null;
    const L = local(me); if (phase !== 'over') { if (L.x > -.45) me.x = wx(-.45); if (L.x < -10.5) me.x = wx(-10.5); me.z = clamp(me.z, wz(-6), wz(6.2)); } for (const q of [r0, r1]) if (local(q).x < .45 && phase !== 'over') q.x = wx(.45); if (local(mate).x > -.45 && phase !== 'over') mate.x = wx(-.45);
    for (const two of sides) { const [a, b] = two, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d < 1.1 && phase === 'rally') { const k = (1.1 - d) * Math.min(1, dt * 6), who = play?.next === a ? b : a; if (who !== me) { const s = who === b ? 1 : -1; who.x += dx / (d || 1) * k * s; who.z += (dz || .1) / (d || 1) * k * s; } } } for (const q of all) q.update(dt); if (phase !== 'serve' || a !== holder()) ball.p.set(wx(B.x), C.y + B.y, wz(B.z)); ball.mesh.visible = phase !== 'over'; if (yours.visible) yours.scale.setScalar(1 + Math.sin(now * 9) * .07);
    const near = phase === 'rally' && play?.next === me; board.keys(phase === 'over' || phase === 'choose' ? '' : phase === 'serve' && a === me ? T.serve : T.pass, phase === 'over' || phase === 'serve' && a === me ? '' : T.smash, near && B.y < 3 && B.vy < 0);
  }
  function place(camera, dt, portrait) {
    const P = new THREE.Vector3(), L = new THREE.Vector3(); let f = portrait ? 62 : 46; if (phase === 'over') { P.set(wx(-7.4), C.y + 1.6, wz(.3)); L.set(wx(-1.4), C.y + 1.1, wz(.2)); f = portrait ? 66 : 48; } else { const z = clamp(B.z, -4, 4), m = me.x - C.x; P.set(wx((portrait ? -15.6 : -14.4) + clamp(m + 5, 0, 3) * .4), C.y + (portrait ? 6.6 : 5.3), wz(z * .22)); L.set(wx(portrait ? -1.2 : -.6), C.y + (portrait ? .6 : .9) + clamp(B.y - 3, 0, 3) * .28, wz(z * .3)); }
    const e = cut ? 1 : ease(4, dt); cut = false; view.p.lerp(P, e); view.l.lerp(L, e); view.f += (f - view.f) * e; camera.position.copy(view.p); camera.lookAt(view.l); if (Math.abs(camera.fov - view.f) > .01) { camera.fov = view.f; camera.updateProjectionMatrix(); } ball.draw(camera, dt, phase === 'rally');
  }
  board.open({ us: T.us, them: T.them, leave: T.leave }); begin();
  return {
    tick, place, press(k) { if (phase === 'serve' && holder() === me && t > .4) return serve(4.8 + input.y * 2.3 + bell() * .3, input.x * 3.3 + bell() * .3); if (phase !== 'rally') return; const kind = k === 'b' ? 'smash' : 'pass'; press = { kind, until: now + .4 }; if (kind === 'smash' && B.x > .4 && me.x - C.x > -2.4 && me.y <= me.floor + .02) { me.jump(3.8); me.play('block', { hold: true }); setTimeout(() => { if (me.act?.name === 'block') me.act = null; }, 640); press = null; } mineToHit(); },
    get focus() { return { x: C.x, z: C.z }; }, get phase() { return phase; }, get points() { return pts; }, get next() { return play?.next === me; }, get at() { return play?.at; }, get ball() { return B; }, get touches() { return play?.touches; }, get mineServe() { return phase === 'serve' && holder() === me; }, get won() { return won; }, me, all, set onLeave(f) { leave = f; }, begin,
    close() { alive = false; ball.gone(); yours.removeFromParent(); other.removeFromParent(); court.reset(); board.keys('', ''); return { x: wx(-3), z: wz(-7), h: 0 }; },
  };
}
