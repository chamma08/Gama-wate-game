// A game of carrom at a real table: aiming, turns and looking around. The board itself is in board.js, the rules in carrom-rules.js.
import { Carrom, LEFT, RIGHT } from './carrom-rules.js';
import { Seat } from './board.js';
import { CARROM as T, CARROM_TALK } from './text.js';
import { sfx } from './audio.js';
const $ = id => document.getElementById(id), PULL = 300; // how far back a full-power shot is drawn, in board units

// board: which table. camera: the one the scene is drawn with. say(text): Chaminda speaks. result(won): the game is over.
export function openCarrom({ board, camera, say: speak, result }) {
  const cv = $('board'), slide = $('slide'), game = new Carrom(), seat = new Seat(board), touches = new Map(); let alive = true, aim = null, grab = null, busy = false, over = false, falling = [], keyAim = { a: -Math.PI / 2, p: .5 }, reach = 0, spread = 0, told = '', lines = {};
  const say = t => { $('carromSay').textContent = t; }, talk = why => { const l = CARROM_TALK[why]; if (l) speak(l[lines[why] = ((lines[why] ?? Math.random() * l.length | 0) + 1) % l.length]); }, count = () => { const now = `${game.left(0)} ${game.left(1)} ${game.turn} ${over}`; if (now === told) return; told = now; $('mine').textContent = T.left(game.left(0)); $('theirs').textContent = T.left(game.left(1)); $('youRow').classList.toggle('on', !game.turn && !over); $('themRow').classList.toggle('on', !!game.turn && !over); };
  const myTurn = () => { busy = false; slide.disabled = false; slide.value = 500; game.place(500); }, wait = ms => new Promise(r => setTimeout(r, ms));
  async function shoot(angle, power) {
    busy = true; aim = null; if (grab?.aim) grab = null; slide.disabled = true; game.shoot(angle, power); while (alive && game.moving) await wait(30); if (!alive) return; reach = 0;
    const who = game.turn, e = game.settle(); if (game.winner >= 0) { over = true; const won = game.winner === 0; say(won ? T.win : T.lose); talk(won ? 'lost' : 'won'); won ? sfx.pay() : sfx.sad(); $('carromAgain').hidden = false; result(won); return; }
    say(e === 'pocket' ? who ? T.theirPocket : T.pocket : T[e]); talk(who ? { pocket: 'mine', queen: 'queen', covered: 'mine', foul: 'oops', miss: 'miss' }[e] : { pocket: 'yours', covered: 'yours', foul: 'foul' }[e]); await wait(e === 'miss' ? 500 : 1300); if (!alive) return; if (!game.turn) { myTurn(); if (e === 'miss' || who) say(T.yourTurn); return; }
    say(T.theirTurn); const plan = game.think(); game.place(500); reach = 1; for (let i = 1; i <= 16 && alive; i++) { game.place(500 + (plan.x - 500) * i / 16); await wait(28); } await wait(480); if (alive) shoot(plan.angle, plan.power);
  }
  const under = e => board.under(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, camera), on = p => p && Math.abs(p.x - 500) < 560 && Math.abs(p.y - 500) < 560;
  const apart = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  // Press on the board to draw the striker back. Press anywhere else, or while the other side plays, to look around.
  cv.onpointerdown = e => { e.preventDefault(); cv.focus({ preventScroll: true }); try { cv.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 2) { aim = grab = null; spread = apart(); return; } if (touches.size > 2) return; const p = under(e); grab = { id: e.pointerId, aim: !busy && !over && e.button === 0 && on(p), p, x: e.clientX, y: e.clientY }; cv.dataset.grab = grab.aim ? 'aim' : 'look'; };
  cv.onpointermove = e => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 2) { const d = apart(); seat.lean(spread / d); spread = d; return; }
    if (!grab) { cv.dataset.over = !busy && !over && on(under(e)) ? 'board' : ''; return; } if (grab.id !== e.pointerId) return;
    if (grab.aim) { const p = under(e); if (!p) return; const dx = grab.p.x - p.x, dy = grab.p.y - p.y; aim = { angle: Math.atan2(dy, dx), power: Math.min(1, Math.hypot(dx, dy) / PULL) }; } else { seat.turn(e.clientX - grab.x, e.clientY - grab.y); grab.x = e.clientX; grab.y = e.clientY; }
  };
  const drop = e => { touches.delete(e.pointerId); if (grab?.id !== e.pointerId) return; grab = null; cv.dataset.grab = ''; }; cv.onpointercancel = e => { drop(e); aim = null; };
  cv.onpointerup = e => { const a = grab?.id === e.pointerId ? aim : null; drop(e); aim = null; if (a && a.power > .07 && !busy) shoot(a.angle, a.power); };
  cv.onwheel = e => { e.preventDefault(); seat.lean(Math.exp(e.deltaY * .0009)); };
  cv.onkeydown = e => {
    const turn = { a: [-60, 0], d: [60, 0], w: [0, -45], s: [0, 45] }[e.key.toLowerCase()]; if (turn) { seat.turn(...turn); return e.preventDefault(); } if (busy || over) return; const k = e.key;
    if (k === 'ArrowLeft') keyAim.a -= .03; else if (k === 'ArrowRight') keyAim.a += .03; else if (k === 'ArrowUp') keyAim.p = Math.min(1, keyAim.p + .04); else if (k === 'ArrowDown') keyAim.p = Math.max(.08, keyAim.p - .04); else if (k === 'Enter' || k === ' ') shoot(keyAim.a, keyAim.p); else return; keyAim.on = true; e.preventDefault();
  };
  slide.oninput = () => { if (!busy) game.place(+slide.value); }; slide.min = LEFT; slide.max = RIGHT; $('faceBoard').onclick = () => { seat.back(); cv.focus({ preventScroll: true }); }; $('topView').onclick = () => { seat.toAbove = seat.toAbove ? 0 : 1; if (seat.toAbove) seat.back(); $('topView').setAttribute('aria-pressed', !!seat.toAbove); };
  $('carromAgain').hidden = true; $('faceBoard').hidden = true; $('topView').setAttribute('aria-pressed', false); say(T.yourTurn); myTurn(); board.busy = true; board.guest.visible = true;
  return {
    game, shoot, seat, board,
    // Once a frame, before the scene is drawn.
    tick(dt, night) {
      const before = game.fell.length; game.step(dt); let loud = 0; for (const h of game.hits) h.kind === 'pocket' ? sfx.drop() : loud = Math.max(loud, h.v); if (loud > 60) sfx.clack(loud); game.hits.length = 0; for (const k of game.fell.slice(before)) falling.push({ x: k.x, y: k.y, r: k.r, c: k.c, t: 0 });
      falling = falling.filter(f => (f.t += dt * 4.5) < 1); board.sync(game, falling); const a = aim ?? ((keyAim.on || cv.matches(':focus-visible')) && document.activeElement === cv && !busy && !over && !grab ? { angle: keyAim.a, power: keyAim.p } : null); board.aim(game, a); $('power').style.transform = `scaleX(${a ? a.power : 0})`; board.sit(dt, reach, game.striker); board.glow(night); board.lamp.visible = !seat.toAbove && seat.above < .05; $('faceBoard').hidden = !seat.away; count();
    },
    close() { alive = false; board.busy = false; board.lamp.visible = true; board.aim(game, null); if (!board.stays) board.guest.visible = false; for (const k of ['down', 'move', 'up', 'cancel']) cv[`onpointer${k}`] = null; cv.onwheel = cv.onkeydown = null; cv.dataset.grab = cv.dataset.over = ''; },
  };
}
