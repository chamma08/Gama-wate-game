// After an accident: the other driver does not simply look on. They shout, want money, bargain, push, call the police or their friends, and people come and take sides.
// The big moments are short scenes. Nobody is hurt for good, and children are never part of it.
import { learn, gesture } from './sport.js';
import { LOOKS } from './story.js';
import { LINES } from './script.js';
import { LAW as L, HURT, rupees } from './text.js';
import { Patrol, roadSpot } from './patrol.js';
import { save, store } from './save.js';
import { ready } from './voice.js';
import { sfx } from './audio.js';

const hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), some = l => l[Math.floor(Math.random() * l.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = n => Math.round(n / 50) * 50, Q = HURT.quarrel;
learn({
  shove: [[0, .02, -.1, -.1, .3, -.2, .3, -.9, -.1, -1.7, -.9, .1, -1.7, .12, -.04], [.14, .22, 0, -.55, .5, .25, .3, -1.5, -.06, -.1, -1.5, .06, -.1, .14, .16], [.34, .2, 0, -.5, .5, .22, .3, -1.45, -.08, -.2, -1.45, .08, -.2, .14, .14], [.62, .04, 0, -.12, .2, .05, .15, -.4, -.2, -.6, -.4, .2, -.6, .1, .04]],
  // both arms thrown up at the damage, then at the other one
  rage: [[0, .02, -.12, -.06, .15, .04, .1, -.5, -.3, -1.0, -.5, .3, -1.0, .1, 0], [.2, -.06, 0, -.06, .15, .04, .1, -1.5, -.95, -.7, -1.5, .95, -.7, .12, -.1], [.45, .14, .12, -.16, .2, .06, .1, -1.0, -.6, -.35, -1.0, .6, -.35, .12, .14], [.7, -.04, -.1, -.06, .15, .04, .1, -1.6, -.9, -.8, -1.5, .9, -.8, .12, -.06], [1.0, .1, 0, -.12, .18, .05, .1, -1.35, -.1, -.2, -.3, .3, -.9, .12, .12], [1.35, .02, -.05, -.06, .15, .04, .1, -.6, -.2, -1.0, -.4, .25, -1.0, .1, .02]],
  // an open hand held out: pay
  pay: [[0, .06, .1, -.06, .12, .04, .1, -.95, -.05, -.75, .5, .6, -1.5, .1, .04], [.25, .09, .14, -.06, .12, .04, .1, -1.1, -.02, -.5, .5, .6, -1.5, .1, .07], [.5, .06, .1, -.06, .12, .04, .1, -.95, -.05, -.75, .5, .6, -1.5, .1, .04]],
});
const CROWD = [{ skin: 2, top: '#d8d2c4', bottom: '#4a3b30', hair: '#151210', moustache: true, skirt: true, fine: true }, { skin: 1, female: true, skirt: true, top: '#a84a63', bottom: '#3a2b3d', hair: '#120f0d', fine: true }, { skin: 2, top: '#3d7a6d', bottom: '#2f3a4b', hair: '#151210', fine: true }], FRIENDS = [{ skin: 2, top: '#23262b', bottom: '#3a3f46', hair: '#0f0d0c', beard: 'stubble', fine: true }, { skin: 1, top: '#8a5a1f', bottom: '#2b3542', hair: '#151210', moustache: true, fine: true }];

export class Quarrel {
  // S: the street. loose(): may the player be taken out of the vehicle now. S.meetWith: opens the talk box.
  constructor(S) { this.S = S; this.seen = -1e3; this.turn = Math.floor(Math.random() * 3); }
  // 0 can be talked to, 1 wants money, 2 looks for trouble
  begin(b) {
    const k = b.car?.id ?? Math.floor(Math.random() * 8); b.mood = b.mood ?? [1, 2, 1, 0][k % 4]; if (b.power > 11 && b.mood < 2) b.mood++; b.anger = b.mood * .8; b.ask = round(clamp(b.cost * (1 + b.mood * .3), 150, 1500)); b.next = 0; ready([...Q.open, ...Q.pay, Q.noSorry, Q.half, Q.follow], b.female ? 'f' : 'm'); this.crowd(b); return b;
  }
  // Those who walk by come and stand round. Some are on the side of the driver, some want peace.
  crowd(b) { const S = this.S; let i = 0; for (const c of S.near(b.a.x, b.a.z, 26, c => c.p.scale.x >= .9)) { if (i > 3) break; const q = S.take(c, 'come'); q.at = b; q.ring = i * 1.55 + rnd(0, .5); q.for = rnd(34, 48); q.wide = 2.9; q.sides = i; q.word = i === 0 ? Q.look : null; i++; } }
  heckle(b, l) { const q = this.S.list.filter(q => q.at === b && q.state === 'come' && !q.gone); if (q.length) this.S.say(some(q), some(l)); }

  // ---- every step, while the matter is open
  tick(b, dt, pb, d) {
    const S = this.S, a = b.a, w = S.walker, talking = S.talking === b, foot = !S.me.vehicle, talk = (b.until ?? 0) > S.t; if (d < 16) a.face = Math.atan2(pb.x - a.x, pb.z - a.z);
    if (b.kin && (b.kin.helped || b.kin.settled || b.kin.wait) && !talking) { S.say(b, Q.kinThanks); b.done = true; S.law.forgive(b); S.leave(b); return; } // the one who is hurt is being looked after
    if (talking) { a.stop(); a.rest = talk ? 'talk' : 'hips'; b.t = Math.min(b.t, 9); if (talk && !a.act && b.mood) a.play(b.anger > 2 ? 'rage' : 'scold'); return; }
    if (d > 34) { S.say(b, HURT.dontRun); S.fled(b); S.leave(b); return; }
    if (d > 2 && d < 30 && (foot || Math.abs(pb.speed ?? 0) > 1)) S.walk(b, pb.x, pb.z, d > 7 ? 4.4 : 2.7, dt); else if (!foot && d > 3.2) S.walk(b, pb.x, pb.z, 2.4, dt); else a.stop();
    if (a.speed < .6 && !a.act) { a.rest = 'hips'; if (b.t > b.next) { b.next = b.t + rnd(3.2, 5); a.play(b.mood > 1 || b.t < 2 ? 'rage' : Math.random() < .5 ? 'scold' : 'pay'); S.say(b, !b.spoke ? this.first(b) : d > 7 ? Q.follow : b.kin ? some(Q.kinPay) : some(Q.pay)); b.spoke = true; if (Math.random() < .6) setTimeout(() => { if (!b.gone && !b.done && b.state === 'argue') this.heckle(b, Q.crowd); }, 2300); if (S.me.vehicle) S.popup(L.getDown); } }
    if (b.mood > 1 && foot && !b.pushed && b.spoke && d < 2.1 && b.t > 3.5 && !S.low && !S.swing) { b.pushed = true; this.push(b); }
    if (b.t > 19 && d < 20) this.blow(b);
  }
  first(b) { return b.kin ? Q.kin : b.owns ? Q.owner : some(Q.open); }
  // Two hands against the chest.
  push(b) { const S = this.S, w = S.walker, a = b.a, dx = w.x - a.x, dz = w.z - a.z, l = hyp(dx, dz) || 1; a.play('shove'); S.say(b, Q.push); setTimeout(() => { if (b.gone || S.me.vehicle || S.low || hyp(w.x - a.x, w.z - a.z) > 2.4) return; w.vx = dx / l * 4.2; w.vz = dz / l * 4.2; S.reel = .5; S.shake(.07); sfx.thud(.4); }, 140); }

  // ---- what the player can say
  greet(b) { return !b.mood ? HURT.see : b.kin ? some(Q.kinPay) : b.spoke ? some(Q.pay) : this.first(b); }
  menu(b) { const A = L.act, half = round(b.ask / 2); return [['sorry', A.sorry, b.asked], ['pay', b.kin ? A.money(rupees(b.ask)) : A.pay(rupees(b.ask)), save.bank < b.ask], ['half', A.half(rupees(half)), b.halved || save.bank < half], ['argue', A.argue, b.argued], ['cops', A.cops, b.called], ['bye', A.bye]]; }
  paid(b, n, t) { const S = this.S; save.bank -= n; store(); sfx.pay(); S.law.karma(3); this.settle(b); return t; }
  settle(b) { const S = this.S; S.law.forgive(b); if (b.kin) { S.law.forgive(b.kin); b.kin.helped = true; } if (b.called && S.law.stars === 1) { S.law.drop('crash'); S.law.cool(); } S.leave(b); }
  // Returns [what they answer, whether the talk is over].
  answer(b, id) {
    const S = this.S; b.spoke = true;
    if (id === 'pay') return [this.paid(b, b.ask, b.kin ? Q.kinThanks : HURT.enough), true];
    if (id === 'sorry') { b.asked = true; if (!b.mood && Math.random() < .75 + save.law.k / 300) { S.law.karma(1); this.settle(b); return [HURT.forgiven, true]; } return this.worse(b, .6, b.mood > 1 ? Q.noSorry : HURT.notEnough); }
    if (id === 'half') { b.halved = true; if (Math.random() < [.9, .5, .2][b.mood]) return [this.paid(b, round(b.ask / 2), Q.takeHalf), true]; return this.worse(b, .8, Q.half); }
    if (id === 'argue') { b.argued = true; S.law.karma(-1); if (!b.mood && Math.random() < .5) { this.settle(b); return [HURT.both, true]; } setTimeout(() => this.heckle(b, [Q.saw]), 2600); return this.worse(b, 1.5, Q.notMe); }
    if (id === 'cops') { if (b.mood === 1 && !b.backed || !b.mood) { b.backed = true; b.ask = round(b.ask * .6); return [Q.noCops, false]; } this.blow(b, 'cops'); return [HURT.callPolice, true]; }
  }
  worse(b, n, t) { b.anger += n; if (b.anger >= 3) { this.blow(b); return [b.mood > 1 ? HURT.dare : HURT.callPolice, true]; } return [t, false]; }
  // Enough talked: friends or the police.
  blow(b, how = b.mood > 1 && !b.kin && b.brave !== false ? 'brawl' : 'cops') { if (b.blown) return; b.blown = true; b.t = Math.min(b.t, 12); setTimeout(() => this.act(b, how), S_WAIT); }
  act(b, how, tries = 0) {
    const S = this.S; if (b.gone || b.done) return; if (!S.open() || S.talking) { if (tries < 12) setTimeout(() => this.act(b, how, tries + 1), 400); return; } const pb = S.me.body, d = hyp(pb.x - b.a.x, pb.z - b.a.z);
    if (d < 18 && !b.kin && this.can()) return this.film(b, how); if (how === 'cops') { S.say(b, HURT.callPolice); b.called = true; S.law.report(b.kin ? 'hit' : 'crash', b.a, b, 2.5, true); } else this.fight(b);
  }
  can() { const S = this.S, v = S.me.vehicle; return S.free && !S.law.stars && !S.amb && !S.low && !S.arrest.on && !S.pick?.on && this.loose() && (!v || Math.abs(v.speed) < 1.4); }
  fight(b) { const S = this.S; b.brave = b.done = true; S.set(b, 'fight'); S.say(b, HURT.dare); S.mad = S.t + 6; for (const q of b.friends ?? []) if (!q.gone) S.set(q, 'fight'); this.heckle(b, [HURT.noFight]); }

  // ---- an accident with people who were not at the wheel
  // Somebody from the crowd speaks up for the one who was knocked down.
  speakUp(victim) {
    const S = this.S; if (victim.gone || victim.settled || victim.paid || S.story.busy || S.law.stars || S.list.some(q => q.role === 'driver' && !q.done)) return; const q = S.list.find(q => q.at === victim && q.state === 'come' && q.c && !q.c.pal && q.c.p.scale.x >= .9); if (!q) return;
    Object.assign(q, { role: 'driver', kin: victim, power: victim.power ?? 7, cost: clamp(round((victim.power ?? 7) * 55), 200, 800), mood: 1 }); q.a.key = 'kin'; S.set(q, 'argue'); q.look = q.c.p.userData.look; const near = S.list.filter(p => p.at === victim && p !== q); this.begin(q); for (const p of near) p.at = q; return q;
  }
  // The owner of a parked vehicle comes running.
  owner(v, power) {
    const S = this.S; if (S.story.busy || S.law.stars || S.list.some(q => q.role === 'driver' && !q.done)) return false; let at = null; for (let i = 0; i < 26 && !at; i++) { const h = rnd(0, 6.28), r = rnd(9, 19), x = v.x + Math.sin(h) * r, z = v.z + Math.cos(h) * r; if (!S.seen(x, z) && S.sees(x, z, v.x, v.z) && S.town.surface(x, z) && !S.town.near(x, z).boxes.some(o => x > o.x0 - .6 && x < o.x1 + .6 && z > o.z0 - .6 && z < o.z1 + .6)) at = [x, z]; } if (!at) return false;
    const look = S.traffic.cars[(S.fleet.indexOf(v) * 5 + 3) % S.traffic.cars.length].look, b = S.add(look, ...at, Math.atan2(v.x - at[0], v.z - at[1]), 'driver', 'argue', { look, owns: v, power, cost: clamp(round(power * 45), 150, 900), mood: Math.random() < .3 ? 2 : 1 }); b.a.key = 'owner'; this.begin(b); return true;
  }

  // ---- the scenes
  // Called while the driver looks at the damage: the first words are filmed after a hard blow, now and then.
  open(b, d) { const S = this.S; if (b.filmed || !b.mood || b.power < 5 || d > 17 || S.t - this.seen < 75 || !this.can()) return false; this.film(b, 'crash'); return true; }
  // A free place to stand near (x, z), as near as possible to the direction h.
  spot(x, z, h, r) { const S = this.S; for (let i = 0; i < 24; i++) { const g = h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .27, X = x + Math.sin(g) * r, Z = z + Math.cos(g) * r; if (S.sees(x, z, X, Z) && !S.world.hulls(X, Z).some(o => hyp(o.x - X, o.z - Z) < o.r + .42) && !S.town.near(X, Z).boxes.some(o => X > o.x0 - .4 && X < o.x1 + .4 && Z > o.z0 - .4 && Z < o.z1 + .4)) return [X, Z, g]; } return [x + Math.sin(h) * r, z + Math.cos(h) * r, h]; }
  // The way to look, near h, with no vehicle between the camera and the player.
  view(x, z, h) { let best = h, top = -9; for (const o of [0, .5, -.5, .9, -.9, 1.3, -1.3, 1.7, -1.7, 2.1, -2.1]) { const s = Math.sin(h + o), c = Math.cos(h + o); let room = 1.2; for (const r of [1.4, 2.3, 3.2, 4.1, 5]) for (const q of this.S.world.hulls(x - s * r, z - c * r)) room = Math.min(room, hyp(q.x - x + s * r, q.z - z + c * r) - q.r); room -= Math.abs(o) * .15; if (room > top) { top = room; best = h + o; } } return best; }
  async film(b, how) {
    const S = this.S, st = S.story, a = b.a, v = b.car, keep = { look: b.look, power: b.power, cost: b.cost, mood: b.mood, anger: b.anger, ask: b.ask, asked: b.asked, argued: b.argued, halved: b.halved, backed: b.backed, brave: b.brave, owns: b.owns, kin: b.kin, pushed: true, spoke: true, filmed: true, blown: how !== 'crash', next: 2, female: b.female }, key = a.key; if (!keep.look || st.busy) return; b.filmed = true;
    const D = b.state === 'inspect' ? b.spot : [a.x, a.z], pb = S.me.body, to = Math.atan2(pb.x - D[0], pb.z - D[1]), hurt = S.list.filter(q => q.mine && ['floored', 'sit'].includes(q.state)); if (hurt.length) { b.filmed = true; return how === 'crash' ? null : how === 'cops' ? (b.called = true, S.law.report(b.kin ? 'hit' : 'crash', b.a, b, 2, true)) : this.fight(b); } // nobody films while somebody lies there
    this.seen = S.t; let wheel = null, van = null, end = null; const names = ['kin1', 'kin2', 'kin3'];
    await st.playScene(async s => {
      s.quick = false; await s.fade(true); s.toFilm(); if (v) { v.out = true; v.stun = 1e3; v.hush = 0; if (v.man) v.man.visible = false; } s.focus = { x: D[0], z: D[1] }; s.avoid = s.axisOf = null; LOOKS.wheelman = keep.look; CROWD.forEach((l, i) => { LOOKS[names[i]] = l; }); FRIENDS.forEach((l, i) => { LOOKS[i ? 'friend2' : 'friend'] = l; });
      const [hx, hz, h] = this.spot(D[0], D[1], to, 1.35), sn = Math.sin(h), cs = Math.cos(h); s.dismissAll(); wheel = s.place('wheelman', D[0], D[1], h); const hero = s.place('hero', hx, hz, h + Math.PI), set = [2.3, -2.2, 3.4].map((g, i) => { const [x, z] = this.spot(D[0] + sn * .7, D[1] + cs * .7, h + g, 2.7 + i * .25), q = s.place(names[i], x, z, Math.atan2(D[0] - x, D[1] - z)); q.rest = ['fold', 'head', 'hips'][i]; return q; }), crowd = () => set.forEach((q, i) => { if (!q.act) q.rest = ['fold', 'head', 'hips'][i]; });
      const X = v?.x ?? keep.owns?.x ?? D[0], Z = v?.z ?? keep.owns?.z ?? D[1], line = async (k, i, move, who) => { if (s.quick) return; const p = who ?? s.person(L_[i][0]); if (move) p.play(move, { loop: move === 'pay' }); await s.talk(k, { from: i, to: i + 1, wide: i === 0 ? 1 : 0 }); if (p.act) p.act = null; crowd(); }; let L_;
      const across = (d, up, side) => [D[0] + sn * d + cs * side, up, D[1] + cs * d - sn * side]; s.fade(false);
      if (how === 'crash') {
        const n = this.turn++ % 3, k = ['wreckA', 'wreckB', 'wreckC'][n]; L_ = LINES[k]; s.preload(k); const [wx, wz] = this.spot(D[0], D[1], Math.atan2(X - D[0], Z - D[1]) + 1.2, 1.6); wheel.put(wx, wz, Math.atan2(X - wx, Z - wz)); wheel.play('rage'); sfx.door?.();
        s.shot([wx + sn * 2.6 + cs * 1.9, .75, wz + cs * 2.6 - sn * 1.9], [wx, .95, wz], { to: [wx + sn * 2.3 + cs * 1.5, 1.15, wz + cs * 2.3 - sn * 1.5], look: [wx, 1.2, wz], fov: 48, time: 1.5 }); await s.hold(1.1); wheel.go(D[0], D[1], 2.6); wheel.face = h; await s.hold(.75); wheel.stop(); wheel.put(D[0], D[1], h);
        for (let i = 0; i < L_.length; i++) await line(k, i, L_[i][0] === 'wheelman' ? i > 1 ? 'pay' : 'scold' : null);
      }
      if (how === 'cops') {
        L_ = LINES.callcops; s.preload('callcops'); wheel.play('phone', { hold: true }); wheel.face = h + .9; s.shot(across(1.9, 1.62, .9), [D[0], 1.5, D[1]], { to: across(1.6, 1.6, .75), fov: 36, time: 4 }); await s.line(wheel, 'wheelman', L_[0][1]); wheel.act = null; wheel.face = h; await line('callcops', 1, 'scold'); await line('callcops', 2);
        // the van comes round the corner with its siren
        if (!s.quick) { const p = van = new Patrol(S.scene, S.world, 'police', 2), at = roadSpot({ x: D[0], z: D[1] }, 24, 44, () => false); p.put(...at); p.siren = true; s.cop = { v: p.v, tick: dt => { p.tick(dt, { x: D[0], z: D[1] }, { top: 12, near: 7 }); p.wail({ x: D[0], z: D[1] }); }, gone() {} }; const g = Math.atan2(at[0] - D[0], at[1] - D[1]); for (const q of [wheel, hero, ...set]) q.face = g; s.shot([D[0] - Math.sin(g) * 5.4 + Math.cos(g) * 1.6, 2.5, D[1] - Math.cos(g) * 5.4 - Math.sin(g) * 1.6], [D[0] + Math.sin(g) * 6, 1.2, D[1] + Math.cos(g) * 6], { to: [D[0] - Math.sin(g) * 4.6 + Math.cos(g) * 1.2, 2.2, D[1] - Math.cos(g) * 4.6 - Math.sin(g) * 1.2], fov: 46, time: 4.6 }); await s.hold(4.4); }
        s.cop = null;
      }
      if (how === 'brawl') {
        L_ = LINES.brawl; s.preload('brawl'); await line('brawl', 0, 'rage'); const [fx, fz, g] = this.spot(D[0], D[1], h + Math.PI, 9.5), F = ['friend', 'friend2'].map((k, i) => { const q = s.place(k, fx + Math.cos(g) * i * 1.1, fz - Math.sin(g) * i * 1.1, g + Math.PI); q.go(D[0] + Math.sin(g + (i ? -1 : 1) * .9) * 1.15, D[1] + Math.cos(g + (i ? -1 : 1) * .9) * 1.15, 4.9); return q; }); end = F;
        hero.face = wheel.face = g; s.shot([hx + sn * 1.5 + cs * .9, 1.75, hz + cs * 1.5 - sn * .9], [fx, 1.0, fz], { to: [hx + sn * 1.2 + cs * .7, 1.6, hz + cs * 1.2 - sn * .7], look: [D[0], 1.25, D[1]], fov: 44, time: 1.9 }); await s.hold(1.8); for (const q of F) { q.stop(); q.face = h; } await line('brawl', 1, 'chest'); hero.play('yield'); await line('brawl', 2); await line('brawl', 3, 'scold');
        if (!s.quick) { s.shot([(D[0] + hx) / 2 + cs * 3.1, 1.35, (D[1] + hz) / 2 - sn * 3.1], [(D[0] + hx) / 2, 1.1, (D[1] + hz) / 2], { to: [(D[0] + hx) / 2 + cs * 2.6, 1.3, (D[1] + hz) / 2 - sn * 2.6], fov: 48, time: .9 }); wheel.play('shove'); await s.hold(.14); sfx.thud(.5); hero.play('reel'); await s.hold(.6); }
      }
      const F0 = end?.map(q => [q.x, q.z, q.p.userData.look]); await s.fade(true); const back = how === 'brawl' ? this.spot(D[0], D[1], h, 2.4) : [hx, hz]; s.dismissAll(); s.toPlay(back[0], back[1], h + Math.PI, this.view(back[0], back[1], h + Math.PI)); if (v) { v.out = true; v.stun = 1e3; if (v.man) v.man.visible = true; }
      const n = S.add(keep.look, D[0], D[1], h, 'driver', 'argue', { car: v, ...keep }); n.a.key = key; if (F0) n.friends = F0.map((f, i) => { const q = S.add(FRIENDS[i], f[0], f[1], h, 'folk', 'idle', { brave: true }); S.fight.ready(q); q.hp = q.max = Math.round(q.max * .7); q.skill *= .7; return q; }); this.crowd(n); this.now = n; await s.fade(false);
    });
    const n = this.now; this.now = null; if (!n || n.gone) { van?.gone(); return; } if (how === 'crash') { setTimeout(() => { if (!n.gone && !n.done && S.open() && !S.me.vehicle && hyp(S.walker.x - n.a.x, S.walker.z - n.a.z) < 3) S.meetWith?.(n.a); }, 260); return; }
    if (how === 'brawl') return this.fight(n); n.called = true; S.law.karma(-1); S.law.note('crash'); S.law.raise(1, n.a); if (van) { van.siren = true; S.law.vans.push(van); }
  }
}
const S_WAIT = 900; // time to hear the last word
