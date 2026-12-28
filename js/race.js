// Three-wheeler races through the village: the drivers, the turbo, the lesson, the cameras and the screens.
import * as THREE from 'three';
import { person, pose, seatedLook } from './models.js';
import { Vehicle } from './vehicles.js';
import { LOOKS } from './story.js';
import { Athlete, board, clamp, ease, turnTo, smooth } from './sport.js';
import { START, GRID, RIVALS, PAINTS, TENT, route } from './track.js';
import { arena, kept, today } from './arena.js';
import { RACE as T, RACE_TALK, ARENA as A } from './text.js';
import { save, store } from './save.js';
import { tilt } from './tilt.js';
import { sfx } from './audio.js';

const PI = Math.PI, W0 = -PI / 2, v3 = (...a) => new THREE.Vector3(...a), LOAD = { pull: 1, speed: 1 }, silent = { hit() {}, bump() {} };
const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
export const clock = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r < 10 ? '0' : ''}${(Math.floor(r * 10) / 10).toFixed(1)}`; };
// How the others drive, by level: on the straight, through a corner, and how often they use their turbo.
const SKILL = [{ top: 13.9, bend: 7.8, turbo: .03 }, { top: 15.7, bend: 9.3, turbo: .1 }, { top: 17.1, bend: 10.8, turbo: .2 }], ORDER = ['beach', 'market', 'long'];
export const PRIZE = { beach: 200, market: 300, long: 500 };

function flames() { const g = new THREE.Group(), cone = (r, l, c, o) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 10, 1, true).rotateX(-PI / 2).translate(0, 0, -l / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); return m; }; for (const s of [-1, 1]) { const f = new THREE.Group(); f.add(cone(.085, .75, '#ff7a1c', .75), cone(.045, .45, '#9fd8ff', .95)); f.position.set(s * .34, .36, -1.5); g.add(f); } g.visible = false; return g; }

export function openRace(env) {
  const { scene, track, world, fleet, walker, input, hero } = env, touch = env.touch === 'touch', K = kept('race'), ui = arena, cfg = { route: ORDER.includes(K.route) ? K.route : 'beach', laps: K.laps ?? 2, level: K.level ?? 0, kind: '' };
  let R = route(cfg.route), phase = 'lobby', t = 0, now = 0, clockAt = 0, cut = true, alive = true, cars = [], me = null, leave = () => {}, dr = null, focal = 0, said = {}, line = {}, away = [], place_ = 1, wrong = 0, lost = 0, stuck = 0, turboOn = 0, lapAt = [], shown = -1, gasWas = 0, early = 0, frame = 0, final_ = null, slow = 1;
  const winner = new Athlete(null, scene, hero), view = { p: v3(), l: v3(), f: 50, h: W0 }, P = v3(), L = v3();
  const talk = (who, why) => { const l = RACE_TALK[why]; if (!l || (said[why] ?? -9) > now - 6) return; said[why] = now; line[why] = ((line[why] ?? -1) + 1) % l.length; env.say(l[line[why]], who); };

  // ---- the three-wheelers. They are kept from one race to the next.
  function car(key, c, trim, look) { const old = track.cars[key]; if (old) return old; const v = new Vehicle(scene, 'tuk', START.x, START.z, W0, c, trim); v.npc = true; v.fire = flames(); v.lean.add(v.fire); v.beam = env.beam(); v.beam.position.set(0, .06, .95); v.beam.scale.setScalar(.85); v.group.add(v.beam); if (look) { const man = person({ ...seatedLook(look), fist: true, fine: false }); v.driver.add(man); pose(man, v.pose); } return track.cars[key] = v; }
  const add = (v, o) => { scene.add(v.group); if (!fleet.includes(v)) fleet.push(v); cars.push({ v, s: 0, lane: 0, want: 0, boost: 0, done: null, wait: 0, ...o }); return cars.at(-1); };
  function gather() {
    for (const c of cars) take(c); cars = []; const paint = PAINTS.find(p => p.id === K.paint) ?? PAINTS[0], v = car(`me-${paint.id}`, paint.c, paint.t); me = add(v, { key: 'me', mine: true }); walker.board(v); for (const r of RIVALS) add(car(r.key, r.c, r.t, LOOKS[r.key]), r); line_();
  }
  const take = c => { c.v.group.removeFromParent(); const i = fleet.indexOf(c.v); if (i >= 0) fleet.splice(i, 1); };
  // To their places. The player starts last, except in the lesson.
  function line_() { const order = [...RIVALS.map(r => cars.find(c => c.key === r.key)), me]; if (phase === 'lobby') [order[1], order[3]] = [order[3], order[1]]; order.forEach((c, i) => { const g = GRID[i]; c.v.reset(START.x - g.s, START.z + g.side, W0); Object.assign(c, { s: g.s, lane: g.side, want: g.side, boost: 0, done: null, wait: Math.random() * 3, hush: 0, stuck: 0, slip: 0 }); c.v.fire.visible = false; c.v.npc = true; }); me.turbo = 0; }
  const follow = c => { let best = c.s, n = 1e9; for (let d = -5; d < 26; d += 1) { const p = R.path.at(c.s + d), q = Math.hypot(p.x - c.v.x, p.z - c.v.z); if (q < n) { n = q; best = c.s + d; } } c.off = n; if (n < 13) c.s = best; };
  const total = () => cfg.laps * R.length, rank = () => [...cars].sort((a, b) => (a.done ?? 1e9) - (b.done ?? 1e9) || b.s - a.s), name = c => c.mine ? A.you : T.names[c.key];

  // ---- the others at the wheel
  function drive(c, dt) {
    const v = c.v, k = SKILL[cfg.level], q = Math.abs(v.speed), go = phase === 'race' || c.done != null, at = R.path.at(c.s + 3.4 + q * .4); follow(c);
    // Out wide before a corner, close to the inside through it, and round whoever is slower.
    const bend = turnTo(R.path.at(c.s + 5).h, R.path.at(c.s + 17).h); if ((c.wait -= dt) < 0) { c.wait = 2 + Math.random() * 3.5; c.want = (Math.random() - .5) * 5; if (phase === 'race' && Math.random() < k.turbo * 2 && Math.abs(bend) < .1 && c.done == null) { c.boost = 1.5; } } let side = Math.abs(bend) > .25 ? Math.sign(bend) * 2.5 : c.want;
    const fx = Math.sin(v.h), fz = Math.cos(v.h); let held = 99; for (const o of cars) { if (o === c) continue; const dx = o.v.x - v.x, dz = o.v.z - v.z, f = dx * fx + dz * fz, l = dx * fz - dz * fx; if (f > .5 && f < 9 && Math.abs(l) < 1.9) { side = clamp(c.lane + (l > 0 ? -2.6 : 2.6), -3.6, 3.6); if (f < 3.6 && Math.abs(l) < 1.25) held = Math.max(2, o.v.speed - .3); } else if (Math.abs(f) < 2.4 && Math.abs(l) < 2) side = clamp(c.lane - Math.sign(l) * 1.2, -3.8, 3.8); }
    c.lane += clamp(clamp(side, -3.6, 3.6) - c.lane, -dt * 2.6, dt * 2.6); const s = Math.sin(at.h), C = Math.cos(at.h), want = turnTo(v.h, Math.atan2(at.x + C * c.lane - v.x, at.z - s * c.lane - v.z));
    // Nobody runs away for good, and nobody gives up.
    const gap = c.s - me.s, band = clamp(1 - gap * (gap > 0 ? .0032 : .0022), .84, 1.1); let limit = Math.min(held, k.top * band * (c.boost > 0 ? 1.2 : 1)); for (let d = 1; d < 34; d += 4) { const b = Math.abs(turnTo(R.path.at(c.s + d).h, R.path.at(c.s + d + 5).h)); if (b > .12) limit = Math.min(limit, Math.sqrt((k.bend * band) ** 2 + 2 * 8.5 * Math.max(0, d - 2))); } if (c.done != null) limit = 6; if (!go) limit = 0; c.boost -= dt; v.fire.visible = c.boost > 0;
    v.max = 25; v.acc = 7.6; v.update(dt, { steer: clamp(-want * 2.6, -1, 1), throttle: clamp((limit - v.speed) * .7, -1, 1) }, LOAD, SKILLED, world, silent); if (c.v.speed > 5 && v.crashWait > .75) env.crash(v, 2);
    c.stuck = go && Math.abs(v.speed) < .9 && c.done == null ? c.stuck + dt : 0; if (c.stuck > 1.5) back(c);
  }
  const SKILLED = { engine: 0, tyres: 3, seats: 0, horn: 0 };
  // Caught on something: back on the road, facing the right way.
  function back(c) { let d = 1; const free = q => { const p = R.path.at(c.s + q); return cars.every(o => o === c || Math.hypot(o.v.x - p.x, o.v.z - p.z) > 3); }; while (d < 14 && !free(d)) d += 2; const p = R.path.at(c.s + d); c.v.reset(p.x, p.z, p.h); c.lane = 0; c.stuck = 0; if (c.mine) { cut = true; ui.wipe(); lost = stuck = 0; } }

  // ---- the player at the wheel
  const held = id => !!ui.part('arShots')?.querySelector(`[data-id="${id}"]`)?.classList.contains('down');
  function steerMe(dt) {
    const v = me.v, racing = phase === 'race' || phase === 'drill'; follow(me); let gas = touch ? held('stop') || input.throttle < 0 ? -1 : 1 : input.throttle, steer = input.steer; if (held('stop')) gas = -1; if (!racing) gas = steer = 0;
    // After the line it drives on by itself.
    if (phase === 'end') { const at = R.path.at(me.s + 3 + Math.abs(v.speed) * .4), w = turnTo(v.h, Math.atan2(at.x - v.x, at.z - v.z)); steer = clamp(-w * 2.4, -1, 1); gas = clamp((7 - v.speed) * .5, -1, 1); }
    const fx = Math.sin(v.h), fz = Math.cos(v.h); let draft = false; for (const o of cars) if (!o.mine) { const dx = o.v.x - v.x, dz = o.v.z - v.z, f = dx * fx + dz * fz, l = dx * fz - dz * fx; if (f > 2 && f < 11 && Math.abs(l) < 1.5 && v.speed > 9) draft = true; } me.draft = draft && racing;
    const boost = turboOn > 0; if (boost) turboOn -= dt; v.max = 17 * (boost ? 1.3 : 1) * (draft ? 1.06 : 1); v.acc = boost ? 15 : 9.4; v.grip = 7 * (1 - .3 * env.wet()); const up = { ...save.up, engine: Math.min(1, (save.up.engine ?? 0) * .3), tyres: save.up.tyres ?? 0 };
    v.update(dt, { steer, throttle: boost && gas > -1 ? 1 : gas }, LOAD, up, world, { hit: p => { env.crash(v, p); if (p > 6) turboOn = 0; }, bump: () => env.bump(v) }); me.gas = gas;
    const drift = v.slip > 2.1 && v.speed > 6; me.drift = drift ? (me.drift ?? 0) + dt : 0; if (racing) { me.turbo = clamp(me.turbo + dt * (.03 + (drift ? .42 : 0) + (draft ? .2 : 0)), 0, 1); if (dr && drift && me.drift > .25) dr.drift = true; } v.fire.visible = turboOn > 0; if (v.fire.visible) { v.fire.scale.set(1, 1, .7 + Math.random() * .6); if (Math.random() < dt * 30) env.dust(v.x - fx * 1.9, .4, v.z - fz * 1.9, 1, '#e8b27a', .5, .7); } env.trail(v, dt);
    // Lost or stuck
    if (!racing) return; const p = R.path.at(me.s), face = Math.cos(turnTo(p.h, v.h)); wrong = face < -.3 && v.speed > 2 ? wrong + dt : 0; if (wrong > .8) { ui.toast(T.wrongWay, 900); } lost = me.off > 9.5 ? lost + dt : 0; stuck = Math.abs(v.speed) < .8 && Math.abs(gas) > .1 && (phase === 'race' || dr?.i > 0) ? stuck + dt : 0; if (lost > 2.6 || stuck > 2.2 || wrong > 4) back(me);
  }
  function turbo() { if (phase === 'grid') { early = t; return; } if (!['race', 'drill'].includes(phase) || turboOn > 0) return; if (me.turbo < .28) { ui.toast(T.noTurbo, 1300); return; } turboOn = .5 + me.turbo * 2.1; me.turbo = 0; ui.flash('b'); sfx.near?.(); env.whoosh?.(); if (dr) dr.turbo = true; }

  // ---- the lesson: go, corner, slide, turbo. On the short route, with nobody else.
  function lesson() { dr = { i: 0, only: !!cfg.only, corner: 0 }; R = track.put('beach'); line_(); for (const c of cars) if (!c.mine) { c.v.group.visible = false; c.hide = true; take(c); } cars = [me]; me.v.reset(START.x + 4, START.z, W0); me.s = -4; phase = 'drill'; t = 0; cut = true; }
  function learn(dt) {
    const v = me.v, c = R.turns.filter(q => q.s < me.s % R.length - 6).length; dr.at = (dr.at ?? 0) + dt; const next = () => { dr.i++; dr.at = 0; sfx.near(); ui.toast(T.good, 900); };
    if (dr.i === 0 && v.speed > 9 && dr.at > 2.2) next(); else if (dr.i === 1 && c >= 1) { dr.drift = false; next(); } else if (dr.i === 2 && (dr.drift || dr.at > 14)) { next(); me.turbo = 1; } else if (dr.i === 3) { me.turbo = Math.max(me.turbo, dr.turbo ? 0 : 1); if (dr.turbo && turboOn <= 0) { K.taught = true; store(); const only = dr.only; dr = null; ui.coach(null); if (only) return lobby(); cut = true; ui.wipe(); board.big(T.ready, 'good'); gather(); grid(); } }
  }
  function guide() { if (!dr) return ui.coach(null); const l = T.lesson[touch ? tilt.on ? 'tilt' : 'touch' : 'keys'], n = ['go', 'bend', 'slide', 'turbo'][dr.i]; ui.coach(n === 'turbo' || n === 'slide' && touch ? 'shots' : n === 'go' ? 'pad' : 'top', l[n], dr.i + 1, 4); }

  // ---- from the grid to the line
  function begin(o = {}) { phase = 'intro'; place_ = 4; Object.assign(cfg, o); if (!cfg.kind && !cfg.only) { K.route = cfg.route; K.laps = cfg.laps; K.level = cfg.level; store(); } R = track.put(cfg.route); ui.play(); ui.exit(T.leave, () => quit()); final_ = null; winner.shown = false; camOff = true; gather(); if (tilt.on) tilt.level(); hud(); if (!K.taught || cfg.only) return lesson(); intro(); }
  let camOff = false;
  function intro() { phase = 'intro'; t = 0; cut = true; track.starter(); talk('boss', 'start'); }
  function grid() { track.starter(); phase = 'grid'; t = 0; cut = true; shown = -1; early = 0; clockAt = 0; lapAt = []; place_ = 4; turboOn = 0; said = {}; ui.toast(T.quick[touch], 2400); }
  function start() { phase = 'race'; t = 0; clockAt = 0; board.big(T.go, 'good'); sfx.board?.(); track.boss.play('throw'); env.cheer(1); const d = early ? early - GO : 9; if (d > -.32 && d < .3) perfect(); }
  const GO = 3.0; function perfect() { turboOn = 1; ui.toast(T.perfect, 1200); }
  function lap() { const n = Math.floor(me.s / R.length); if (n <= lapAt.length || n < 1) return; const from = lapAt.length ? lapAt.at(-1).at : 0; lapAt.push({ at: clockAt, time: clockAt - from }); const k = `best_${R.id}`, b = lapAt.at(-1).time, fresh = K[k] == null || b < K[k]; if (fresh) { K[k] = Math.round(b * 10) / 10; store(); } if (n < cfg.laps) { ui.toast(`${T.lap(n)}: ${clock(b)}${fresh ? `. ${T.bestLap}` : ''}`, 2000); if (n === cfg.laps - 1) { board.big(T.lastLap); talk('boss', 'last'); } else sfx.near(); } }
  function done() { phase = 'end'; t = 0; turboOn = 0; slow = .32; track.flag && track.boss.play('fist', { loop: true }); const n = rank().indexOf(me) + 1; final_ = { place: n }; for (const c of cars) if (c.done == null) c.guess = clockAt + (total() - c.s) / Math.max(7, SKILL[cfg.level].top * .74); board.big(T.placeBig[n - 1], n < 3 ? 'good' : ''); env.cheer(n === 1 ? 1 : .6); n < 3 ? sfx.pay() : sfx.sad(); }
  function finish() {
    phase = 'over'; t = 0; cut = true; slow = 1; ui.wipe(); const n = final_.place, won = n === 1, order = rank(), k = `best_${R.id}`; let title = T.placeTitle[n - 1], extra = env.result(n, cfg), again = [T.again, () => begin({ ...cfg })];
    if (cfg.kind === 'cup') { if (n < 3) { K.cup = (K.cup ?? 0) + 1; if (K.cup >= 3) { K.cup = 0; K.cups = (K.cups ?? 0) + 1; title = T.cupWon; extra = env.result(1, { ...cfg, bonus: 2000 }); } else { extra = [extra, T.cupNext(T.routes[ORDER[K.cup]])].filter(Boolean).join('. '); again = [T.nextRace, () => cup()]; } } else { K.cup = 0; extra = T.cupLost; } store(); } if (cfg.kind === 'day' && won && K.day !== today()) { K.day = today(); store(); extra = env.result(1, { ...cfg, bonus: 400 }); }
    talk('boss', n === 1 ? 'won' : n < 4 ? 'place' : 'lost'); if (won) { K.wins = (K.wins ?? 0) + 1; store(); }
    // Under the arch: the player in front of the three-wheeler, the others behind
    const X = START.x + 3.4; order.forEach((c, i) => { const g = c.mine ? [0, 1.5] : [4.6 + (i % 2) * .7, [-3, .8, 4][order.filter(o => !o.mine).indexOf(c)]]; c.v.reset(X + g[0], START.z + g[1], W0 + (c.mine ? .42 : 0)); c.v.fire.visible = false; }); walker.down.visible = false; winner.floor = 0; winner.shown = true; winner.put(START.x + .6, START.z - .1, W0); winner.face = W0; winner.play(won ? 'dance' : n < 4 ? 'fist' : 'sad', won || n < 4 ? { loop: true } : { hold: true }); const b = track.boss; b.floor = 0; b.put(START.x + 1.5, START.z - 1.15, W0 - .1); b.face = W0 - .1; b.rest = 'fold'; if (n < 3) b.play('joy', { loop: true });
    ui.final({ title, kind: n < 3 ? 'good' : 'bad', line: `${T.routes[R.id]}, ${T.laps(cfg.laps)}`, stats: order.map((c, i) => [`${i + 1}. ${name(c)}`, clock(c.done ?? c.guess ?? 0)]), prize: extra, best: [T.bestLapOf, clock(K[k] ?? 0), lapAt.some(l => Math.abs(l.time - K[k]) < .06)], again, share: T.share(n, clock(me.done ?? clockAt), T.routes[R.id]), menu: [A.menu, () => lobby()], leave: [T.leave, () => leave()] }); extras(false);
  }
  const quit = () => { dr = null; ui.coach(null); ui.exit(T.leave, () => leave()); lobby(); };
  const cup = () => { const n = K.cup ?? 0; begin({ kind: 'cup', route: ORDER[n], laps: n === 2 ? 1 : 2, level: n === 0 ? 0 : 1, only: false }); }, DAY = () => { const n = today(); return { kind: 'day', route: ORDER[n % 3], laps: [3, 2, 1][n % 3], level: 1 + (n >> 1) % 2, only: false }; };

  // ---- the screens
  function lobby() {
    phase = 'lobby'; t = 0; cut = true; dr = null; extras(false); winner.shown = false; if (cfg.kind) Object.assign(cfg, { kind: '', route: K.route ?? 'beach', laps: K.laps ?? 2, level: K.level ?? 0 }); cfg.only = false; R = track.put(cfg.route); gather(); track.boss.floor = track.ground(START.x - .5, START.z - 5.9); track.boss.put(START.x + 1.4, START.z - 4.2, W0); track.boss.floor = 0; track.boss.y = 0; track.boss.face = W0; track.boss.rest = 'hips'; track.boss.act = null; track.flag.removeFromParent();
    const D = DAY(), done = K.day === today(), n = K.cup ?? 0, mine = K[`best_${cfg.route}`], par = PAR[cfg.route], rows = [...RIVALS.map((r, i) => [T.names[r.key], par * [1.02, 1.07, 1.12][i]]), [T.names.kasun, par * .985], ...(mine ? [[A.you, mine, true]] : [])].sort((a, b) => a[1] - b[1]).map(([a, b, c]) => [a, clock(b), c]);
    ui.lobby({ title: T.title, lead: T.lead, setup: T.setup, switches: [{ key: 'route', label: T.routeWord, value: cfg.route, items: ORDER.map(r => [r, T.routes[r]]) }, { key: 'laps', label: T.lapsWord, value: cfg.laps, items: [1, 2, 3].map(q => [q, String(q)]) }, { key: 'level', label: T.levelWord, value: cfg.level, items: T.levels.map((q, i) => [i, q]) }, ...(tilt.can ? [{ key: 'tilt', label: T.steerWord, value: tilt.on, items: [[false, T.thumb], [true, T.tilted]] }] : [])],
      cards: T.cards, keys: T.keys[touch ? 'touch' : 'keys'], go: [[T.play, T.playText(T.routes[cfg.route], cfg.laps), () => begin({ kind: '', only: false }), 'flag'], [T.practise, T.practiseText, () => begin({ only: true, kind: '' }), 'cone']],
      tiles: [['cup', T.cup, T.cupStep(n + 1, T.routes[ORDER[n]]), () => cup(), false, [n, 3]], ['day', A.daily, done ? A.done : `${T.routes[D.route]}, ${T.levels[D.level]}`, () => begin(D), done]],
      ranks: { title: T.ranks, rows }, goods: { icon: 'tuk', title: T.paints, rows: PAINTS.map(p => { const own = !p.cost || K[`paint_${p.id}`], on = (K.paint ?? 'red') === p.id; return { name: T.paintNames[p.id], note: on ? A.inHand : own ? A.take : `${T.rs} ${p.cost}`, ball: [p.c, p.t, '#23262b'], on, run: () => { if (!own) { if (save.bank < p.cost) return ui.toast(A.poor); env.pay(p.cost); K[`paint_${p.id}`] = true; } K.paint = p.id; store(); lobby(); } }; }) },
      leave: [T.leave, () => leave()], pick: async (k, v) => { if (k === 'tilt') { if (v) { save.tilt = await tilt.start(); if (!save.tilt) ui.toast(T.noTilt); } else { tilt.stop(); save.tilt = false; } store(); if (phase === 'lobby') lobby(); return; } cfg[k] = v; lobby(); } });
  }
  const PAR = { beach: 26, market: 42, long: 66 };
  // The route on a small map, the speed with the turbo, the arrow before a corner, and lines at the edges at full speed.
  let parts = null; function extras(on) { if (!on) { for (const k of ['arMap', 'arGauge', 'arTurn', 'arFast']) ui.swap(k, null); parts = null; return; } if (parts?.map.isConnected) return;
    const map = el('canvas', 'arMap'); map.width = map.height = 264; map.setAttribute('aria-hidden', 'true'); const num = el('b', '', '0'), fill = el('u'), gauge = el('div', 'arGauge', el('p', '', num, el('small', '', T.kmh)), el('div', 'arTurbo', el('span', '', T.turbo), el('i', '', fill))), turn = el('div', 'arTurn'), fast = el('div', 'arFast'); turn.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 56V34c0-7 4-11 11-11h9V11l18 17-18 17V33h-8c-2 0-2 1-2 3v20z"/></svg><b></b>'; for (const [k, e] of [['arFast', fast], ['arMap', map], ['arGauge', gauge], ['arTurn', turn]]) ui.swap(k, e); parts = { map, num, fill, gauge, turn, fast }; }
  function hud() {
    extras(true); const n = Math.min(cfg.laps, Math.max(1, Math.floor(me.s / R.length) + 1)); if (!dr) ui.bar({ left: [T.place, `${place_}/4`], right: cfg.laps > 1 ? [T.lapWord, `${n}/${cfg.laps}`] : null, on: 0, note: clock(phase === 'race' ? clockAt : me.done ?? 0) }); else ui.bar({ left: [T.lessonWord, `${dr.i + 1}/4`], on: 0 }); ui.part('arUnder')?.classList.toggle('off', !!dr);
    const v = me.v, kmh = Math.round(Math.abs(v.speed) * 3.6), F = parts; if (F.num.textContent !== String(kmh)) F.num.textContent = kmh; const q = turboOn > 0 ? turboOn / 2.6 : me.turbo; F.fill.style.transform = `scaleX(${q.toFixed(3)})`; F.gauge.classList.toggle('full', me.turbo >= .28 && turboOn <= 0); F.gauge.classList.toggle('on', turboOn > 0); F.fast.style.opacity = clamp((v.speed - 17.5) / 5, 0, 1).toFixed(2);
    const c = R.turns.map(q => ({ q, d: ((q.s - me.s) % R.length + R.length) % R.length })).sort((a, b) => a.d - b.d)[0], on = c && c.d < 52 && c.d > 3 && ['race', 'drill'].includes(phase); F.turn.className = `arTurn${on ? ' on' : ''}${c?.q.left ? ' left' : ''}`; if (on) F.turn.lastChild.textContent = T.metres(Math.max(5, Math.round(c.d / 5) * 5));
    if (frame % 3 === 0) chart(F.map); ui.shots(['race', 'drill', 'grid'].includes(phase) ? [{ id: 'b', text: T.turbo, key: 'Space', icon: 'bolt', hot: me.turbo >= .28 && turboOn <= 0 || dr?.i === 3 && turboOn <= 0 }, { id: 'stop', text: T.brake, key: 'S', icon: 'brake', hot: dr?.i === 2 }, { id: 'a', text: T.horn, key: 'E', icon: 'horn' }] : []);
  }
  function chart(c) {
    const g = c.getContext('2d'), N = 264, S = R.chart ??= (() => { const p = []; for (let s = 0; s <= R.length; s += 3) p.push(R.path.at(s)); const xs = p.map(q => q.x), zs = p.map(q => q.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = (N - 62) / Math.max(x1 - x0, z1 - z0); return { p, at: q => [N / 2 + (q.x - (x0 + x1) / 2) * k, N / 2 + (q.z - (z0 + z1) / 2) * k] }; })();
    g.clearRect(0, 0, N, N); g.lineJoin = g.lineCap = 'round'; const path = () => { g.beginPath(); S.p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...S.at(q))); g.closePath(); g.stroke(); }; g.strokeStyle = 'rgba(8,14,16,.85)'; g.lineWidth = 24; path(); g.strokeStyle = '#efe8d6'; g.lineWidth = 11; path(); const [x, y] = S.at(START); g.fillStyle = '#c8281e'; g.fillRect(x - 3, y - 15, 6, 30);
    for (const o of [...cars].reverse()) { const [a, b] = S.at(o.v); g.beginPath(); g.arc(a, b, o.mine ? 14 : 10.5, 0, 7); g.fillStyle = o.mine ? '#ffc531' : o.c; g.fill(); g.lineWidth = 4; g.strokeStyle = o.mine ? '#1d1405' : '#fff'; g.stroke(); }
  }

  // ---- time
  function tick(dt0) {
    if (!alive) return; const dt = dt0 * slow; now += dt; t += dt; if (phase === 'lobby' || phase === 'over') { for (const c of cars) c.v.place(dt, 0, 0); if (phase === 'over') winner.update(dt); track.boss.update(dt); return; }
    if (phase === 'intro' && t > 4.4) { ui.wipe(); grid(); }
    if (phase === 'grid') { const n = t < 1.62 ? 0 : t < 2.08 ? 1 : t < 2.54 ? 2 : 3; if (n !== shown && t < GO) { shown = n; board.big(n ? String(n) : T.set); if (n) sfx.tick(); } if (t > 1.1) talk('boss', 'ready'); if (t >= GO) start(); }
    if (phase === 'race') clockAt += dt; steerMe(dt); for (const c of cars) if (!c.mine) drive(c, dt); track.boss.update(dt); track.roll(dt, cars.map(c => c.v), (c, v) => { if (v === me.v) { sfx.bump(); env.shake(.03); } });
    if (phase === 'drill') learn(dt0);
    if (phase === 'race') { for (const c of cars) if (c.done == null && c.s >= total()) { c.done = clockAt; } const p = rank().indexOf(me) + 1; if (p !== place_ && clockAt > 1.5) { if (p < place_) { me.turbo = clamp(me.turbo + .12, 0, 1); const o = rank()[p]; if (o && !o.mine && Math.abs(o.s - me.s) < 9) talk(o.key, 'passed'); sfx.near(); } else { const o = rank()[p - 2]; if (o && !o.mine) talk(o.key, 'passing'); } place_ = p; } lap(); if (me.done != null) done(); }
    // Whoever is close behind sounds the horn.
    if (phase === 'race') for (const c of cars) if (!c.mine && (c.hush -= dt) < 0 && c.v.speed > 6) { const d = Math.hypot(c.v.x - me.v.x, c.v.z - me.v.z); if (c.s < me.s && d < 6) { c.hush = 5 + Math.random() * 5; Math.random() < .5 ? env.horn(.5) : talk(c.key, 'behind'); } }
    if (phase === 'end') { if (t > .62) slow = Math.min(1, slow + dt0 * 1.6); if (t > 3.4) finish(); }
  }
  function place(camera, dt, portrait) {
    frame++; const W = innerWidth, V = innerHeight, off = (x, y) => camera.setViewOffset(W, V, W * x, V * y, W, V), v = me.v, b = v.group.position; let f = 54, k = 9; focal = 0; track.see(camera.position); for (const c of cars) { c.v.beam.visible = env.night() > .1; c.v.away = !c.mine && ['race', 'grid', 'drill'].includes(phase) && Math.hypot(c.v.x - camera.position.x, c.v.z - camera.position.z) < 2.7; } // never one right in front of the camera
    if (phase === 'lobby') { const s = Math.sin(now * .2); P.set(START.x - 4.6, 1.5 + (portrait ? .25 : 0), START.z - 2.5 - s * .9); L.set(START.x + 7.2, 1.15, START.z + (portrait ? -.7 : .4)); f = portrait ? 56 : 40; portrait ? off(0, .27) : off(.2, .02); focal = 13; }
    else if (phase === 'over') { P.set(START.x - 3.9, 1.5, START.z + (portrait ? .1 : -.2) + Math.sin(now * .5) * .25); L.set(START.x + 1, portrait ? 1.0 : 1.2, START.z + (portrait ? .1 : -.1)); f = portrait ? 58 : 44; portrait ? off(0, .12) : off(-.19, 0); focal = 5.2; }
    else if (phase === 'intro') { const a = t / 4.4; if (t < 2.1) { const q = smooth(t / 2.1); P.set(START.x + 15 - q * 9, .75 + q * .3, START.z + 5.2 - q * .6); L.set(START.x + 3 - q * 3, 1.2, START.z - .4); f = 46; } else { if (view.cut !== 2) cut = true; view.cut = 2; const q = smooth(clamp((t - 2.1) / 2.3, 0, 1)); P.set(START.x - 7 - q * 2, 1.2 + q * 6.6, START.z + 3.4 - q * 2.6); L.set(START.x + 4, 1.6 + q, START.z); f = portrait ? 62 : 48; } void a; k = 30; }
    else if (phase === 'end' && t < 1.5) { P.set(START.x - 8.5, .95, START.z - 5.6); L.set(b.x, 1.05, b.z); f = 40; k = 40; if (view.cut !== 3) cut = true; view.cut = 3; }
    else { // behind the three-wheeler
      if (view.cut === 3) { cut = true; view.cut = 0; } if (cut) view.h = v.h; view.h += turnTo(view.h, v.h - v.yaw * .1) * ease(4.8, dt); const q = clamp(v.speed / 18, 0, 1.4), d = (portrait ? 7.6 : 5.9) + q * .9 - (turboOn > 0 ? .5 : 0), up = (portrait ? 3.5 : 2.85) + q * .1, s = Math.sin(view.h), c = Math.cos(view.h); let free = 1; for (let z = .3; z <= 1; z += .1) if (env.blocked(b.x - s * d * z, b.y + 1.2 + (up - 1.2) * z, b.z - c * d * z)) { free = Math.max(.35, z - .12); break; }
      view.free = cut ? free : (view.free ?? 1) + (free - (view.free ?? 1)) * ease(free < (view.free ?? 1) ? 14 : 3, dt); P.set(b.x - s * d * view.free, b.y + 1.2 + (up - 1.2) * view.free, b.z - c * d * view.free); L.set(b.x + s * 4.2, b.y + 1.15, b.z + c * 4.2); f = (portrait ? 66 : 55) + q * 7 + (turboOn > 0 ? 11 : 0); k = 60; }
    if (!['lobby', 'over'].includes(phase) && camera.view?.enabled) camera.clearViewOffset(); const e = cut ? 1 : ease(k, dt); view.p.lerp(P, e); view.l.lerp(L, e); view.f += (f - view.f) * (cut ? 1 : ease(3.6, dt)); cut = false; camera.position.copy(view.p); camera.lookAt(view.l); if (['race', 'drill'].includes(phase)) { view.tip = (view.tip ?? 0) + (clamp(-v.yaw * v.speed * .0021, -.045, .045) - (view.tip ?? 0)) * ease(4, dt); camera.rotateZ(view.tip); if (turboOn > 0) env.shake(.012); } camera.fov = view.f; camera.updateProjectionMatrix();
    if (!['lobby', 'over'].includes(phase)) { hud(); guide(); }
  }
  // Whatever stands in the road is put aside until the race is over.
  function sweep() { for (const v of fleet) { if (v.npc || cars.some(c => c.v === v) || world.town.surface(v.x, v.z) !== 0) continue; away.push([v, v.x, v.z, v.away]); v.x = 9e3; v.away = true; } }
  sweep();
  return {
    tick, place, begin, lobby, press(id) { if (id === 'b') return turbo(); if (id === 'a') { env.horn(1); return; } if (id === 'r' && ['race', 'drill'].includes(phase)) back(me); }, key: c => ({ KeyR: 'r' })[c], back() { if (phase === 'lobby' || phase === 'over') return false; quit(); return true; },
    hulls: (x, z, out) => track.hulls(x, z, out), get focal() { return focal; }, get focus() { return phase === 'lobby' || phase === 'over' || phase === 'intro' ? { x: START.x, z: START.z } : { x: me.v.x + Math.sin(me.v.h) * 9, z: me.v.z + Math.cos(me.v.h) * 9 }; }, get car() { return me.v; }, get motor() { return ['race', 'drill', 'end', 'grid', 'intro'].includes(phase) ? { speed: Math.abs(me.v.speed) * (turboOn > 0 ? 1.25 : 1), throttle: me.gas ?? 0, base: 44 } : null; }, get wheel() { return phase === 'race' || phase === 'drill'; },
    get phase() { return phase; }, get cars() { return cars; }, get me() { return me; }, get route() { return R; }, get lesson() { return dr; }, get time() { return clockAt; }, get place_() { return place_; }, get laps() { return lapAt; }, get result() { return final_; }, cfg, set onLeave(f) { leave = f; },
    close() { alive = false; ui.close(); walker.down.removeFromParent(); walker.down.visible = true; for (const c of cars) take(c); for (const [v, x, z, was] of away) { v.x = x; v.z = z; v.away = was; } track.clear(); track.boss.floor = track.ground(TENT.x - 1, TENT.z - 2.1); track.home(); winner.shown = true; return { x: TENT.x + .7, z: 116.3, h: -.4 }; },
    ready() { gather(); arena.open(id => this.press(id)); board.open({ us: '', them: '', leave: '' }); arena.exit(T.leave, () => {}); lobby(); return this; },
  };
}

