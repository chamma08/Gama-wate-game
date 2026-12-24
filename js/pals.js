// Friends in the village: talking to them, giving them things, going out together, and one day a wedding.
import * as THREE from 'three';
import { Athlete } from './sport.js';
import { liveFace } from './people.js';
import { person, seatedLook, savour } from './models.js';
import { shelter } from './sky.js';
import { Builder, M, gloss } from './builder.js';
import { LINES, BONDS, NAMES, voiceOf } from './script.js';
import { PALS as P, FARM, FISHING, SAID, rupees } from './text.js';
import { tell } from './talk.js';
import { say, lasts, ready } from './voice.js';
import { save, store } from './save.js';
import { worth, empty, JETTY } from './farm.js';
import { WADIYA } from './town.js';
import { DOOR } from './estate.js';
import { sfx } from './audio.js';

const E = Math.PI / 2, WOMEN = new Set(['nethmi', 'tharushi', 'achchi']), $ = id => document.getElementById(id);
// Where they stand, which way they look and what they like best. dear: a grown-up who may fall in love.
export const FRIENDS = {
  nethmi: { at: [59.8, 13.2, .1], likes: ['flowers'], dear: true }, tharushi: { at: [62, 103.7, .15], likes: ['bracelet'], dear: true }, ruwan: { at: [31.3, 124.6, -.7], likes: ['okra', 'chilli', 'tomato', 'brinjal', 'pumpkin'], dear: true }, kavindu: { at: [-25, 120.4, Math.PI - .3], likes: ['book'], dear: true },
  siri: { at: [4.4, 15.7, .1], likes: ['sweets', 'cloth'], gives: 1000 }, bandu: { at: [-77.6, 101.9, .2], likes: ['pumpkin', 'tomato'], gives: 1200 }, achchi: { at: [-43.6, 57.9, .2], likes: ['flowers', 'cloth', 'parawa', 'thora'], gives: 0 }, chaminda: { at: [26.4, 118.2, Math.PI], likes: ['balaya', 'sweets'], gives: 1500 }, mudalali: { at: [WADIYA.x - .2, WADIYA.z - 6.6, Math.PI], likes: ['okra', 'brinjal', 'salaya'], gives: 1000 },
};
export const GIFTS = { flowers: 120, sweets: 150, book: 250, bracelet: 700 }, NEED = { out: 40, love: 65, wed: 100 }, RING = 5000;
export const bond = k => save.bonds[k] ??= { p: 0, talk: 0, gift: 0, out: 0, n: 0, met: false, thanked: false };
export const hearts = k => { const n = Math.floor(bond(k).p / 20); return '♥'.repeat(n) + '♡'.repeat(5 - n); };
const guitar = () => { const b = new Builder(M.paint); b.ball(0, -.17, 0, .15, .16, .045, '#b9743a').ball(0, .02, 0, .115, .12, .043, '#b9743a').box(0, .06, 0, .035, .5, .025, '#3a2618').box(0, .56, 0, .06, .12, .022, '#2a1a10').cyl(0, -.05, -.046, .042, .004, '#1c120c', { rx: E }); const m = b.mesh({ material: gloss }); m.castShadow = true; return m; };
const strap = p => { const g = guitar(); g.position.set(0, .3, -.19); g.rotation.set(.06, 0, 2.5); p.userData.torso.add(g); };

export class Pals {
  // o: scene, town, story, looks, me, walker, popup, hour, setHour, part (stop talking), hearts (a puff of them), toHome
  constructor(o) { Object.assign(this, o); this.here = {}; this.t = 0; this.sub = ''; this.seats = []; this.queue = []; }
  // They go home at night. Married, one waits at the house.
  spot(k) { if (save.wed && save.partner === k && save.house === 5) return [DOOR.x + 2.2, DOOR.z - 1.2, Math.PI]; return FRIENDS[k].at; }
  out(k) { const h = this.hour(); return h > 5.8 && h < 22.3 || save.wed && save.partner === k && save.house === 5; }
  tick(dt) {
    this.t += dt; const b = this.me.body, S = this.story, film = S.busy; for (const k in FRIENDS) { const [x, z, h] = this.spot(k), d = Math.hypot(x - b.x, z - b.z), want = d < 74 && this.open() && !film && !S.cast[k] && this.out(k); let a = this.here[k];
      if (want && !a) { a = this.here[k] = new Athlete(this.looks[k], this.scene); a.face_ = liveFace(a.p, gloss); a.key = k; a.next = Math.random() * 4; if (k === 'kavindu') strap(a.p); a.floor = this.town.height(x, z); a.put(x, z, h); a.p.scale.setScalar(k === 'achchi' ? .94 : 1); a.home = h; } if (!want && a) { a.face_.gone(); a.gone(); delete this.here[k]; continue; }
      if (!a) continue; a.face = d < 9 ? Math.atan2(b.x - a.x, b.z - a.z) : a.home; if (d < 13 && d > 3.4 && this.t > (a.waved ?? 0) && bond(k).met) { a.waved = this.t + 14; a.rest = 'wave'; a.stop_ = this.t + 1.8; } if (a.rest === 'wave' && this.t > a.stop_) a.rest = 'idle'; if (this.talking === k) a.rest = a.until > this.t ? 'talk' : 'idle'; if (d < 45) { S.live_.call({ t: this.t }, a, dt); a.update(dt); shelter(a.p, S.wet > .3 && k !== 'mudalali' && a.rest !== 'wave' && this.talking !== k, k.length); } }
    for (const s of this.seats) { savour(s.p, 'tea', this.t % 22 + s.off); if (s.face) { const c = this.story.cast[s.k]; s.face.set(c?.mouth ?? 0, Math.sin(this.t * 1.1) > .985); } } if (this.queue.length && this.t > this.queue[0].at) this.queue.shift().run();
  }
  bond(k) { return bond(k); }
  // Those who are near the hut have no double sitting in it.
  names() { return Object.keys(this.here); }
  near(w, score = 2.4) { let best = null; for (const k in this.here) { const a = this.here[k], d = Math.hypot(a.x - w.x, a.z - w.z); if (d < score) { score = d; best = a; } } return best; }
  title(k) { return `${NAMES[k]}  ${hearts(k)}`; }
  later(s, run) { this.queue.push({ at: this.t + s, run }); }
  speak(who, l) { const [t] = l, a = this.here[who]; $('askName').textContent = who === 'hero' ? NAMES.hero : this.title(who); tell(t); say(t, voiceOf(who), 1); if (a) a.until = this.t + Math.max(1.4, lasts(t)); return Math.max(1.6, lasts(t) + .3); }
  greet(a) { const k = a.key, b = bond(k), B = BONDS[k]; this.talking = k; this.sub = ''; this.queue = []; ready(Object.values(B).map(l => l[0]), WOMEN.has(k) ? 'f' : 'm'); this.speak(k, save.partner === k ? B.honey : b.met && B.again ? B.again : B.hello); b.met = true; store(); }
  gone() { this.talking = null; this.sub = ''; this.queue = []; }

  menu(a) {
    const k = a.key, F = FRIENDS[k], b = bond(k), day = save.day, h = this.hour();
    if (this.sub === 'gift') { const mine = Object.entries(save.bag).filter(([q, [n]]) => n > 0 && q !== 'shoe').slice(0, 4).map(([q]) => [`bag:${q}`, P.give(this.thing(q), P.mine)]); return [...Object.keys(GIFTS).map(g => [`buy:${g}`, P.give(P.gifts[g], rupees(GIFTS[g])), save.bank < GIFTS[g]]), ...mine, ['back', P.back]]; }
    if (this.sub === 'out') return [['tea', P.tea(rupees(200)), save.bank < 200 || h > 21], ['beach', P.beach, h > 21], ['sunset', P.sunset, h > 18.2 || h < 5], ['back', P.back]];
    const love = save.partner === k, l = [['chat', P.chat], ['gift', b.gift === day ? P.gaveToday : P.gift, b.gift === day]]; if (['nethmi', 'ruwan', 'bandu'].includes(k) && worth()) l.push(['sell', P.sell(rupees(this.offer(k)))]);
    if (F.dear) { l.push(['out', b.out === day ? P.wentToday : P.out, b.out === day]); if (!love && !save.partner && b.p >= NEED.love) l.push(['love', P.love]); if (love && !save.wed && b.p >= NEED.wed) l.push(['wed', P.wed(rupees(RING)), save.bank < RING]); if (love && !save.wed) l.push(['apart', P.apart]); }
    l.push(['bye', P.bye]); return l;
  }
  thing(q) { return FARM.crops[q] ?? FISHING.names[q] ?? P.gifts[q] ?? q; }
  offer(k) { return Math.round(worth() * (1 + bond(k).p / 100 * .25) / 5) * 5; } // a good friend pays a little more
  warm(k, n) { const b = bond(k), was = Math.floor(b.p / 20); b.p = Math.min(100, b.p + n); if (Math.floor(b.p / 20) > was) { const a = this.here[k]; if (a) this.hearts(a.x, a.y + 1.9, a.z); sfx.pay(); this.popup(P.closer(NAMES[k], hearts(k))); } store(); }
  // What comes of an answer. Returns 'bye' when the talk is over.
  answer(a, id) {
    const k = a.key, b = bond(k), B = BONDS[k], F = FRIENDS[k], day = save.day; if (id === 'back') { this.sub = ''; return; } if (id === 'gift' || id === 'out' && b.p >= NEED.out) { this.sub = id; return; }
    if (id === 'chat') { const l = [B.t1, B.t2, B.t3].filter(Boolean); this.speak(k, l[b.n++ % l.length]); if (b.talk !== day) { b.talk = day; this.warm(k, 6); } if (F.gives != null && b.p >= 40 && !b.thanked) this.reward(k); store(); return; }
    if (id.startsWith('buy:') || id.startsWith('bag:')) { const g = id.slice(4); if (id[1] === 'u') { if (save.bank < GIFTS[g]) return; save.bank -= GIFTS[g]; } else { const s = save.bag[g]; if (!s) return; const v = s[1] / s[0]; s[0]--; s[1] = Math.round(s[1] - v); if (s[0] < 1) delete save.bag[g]; } b.gift = day; this.sub = ''; const loved = F.likes.includes(g); this.speak(k, loved && B.love ? B.love : B.thanks); this.given = this.t + 1.4; this.warm(k, loved ? 18 : 9); if (loved) this.hearts(a.x, a.y + 1.9, a.z); if (F.gives != null && b.p >= 40 && !b.thanked) this.reward(k); return 'give'; }
    if (id === 'sell') { const v = this.offer(k); empty(); save.bank += v; store(); sfx.pay(); this.popup(`+${rupees(v)}\n${SAID.sold}`); this.speak(k, B.thanks); return; }
    if (id === 'out') { this.speak(k, B.early); return; }
    if (['tea', 'beach', 'sunset'].includes(id)) { const w = this.speak('hero', BONDS.hero[id]); this.later(w, () => { const u = this.speak(k, B.yes); this.later(u, () => { b.out = day; if (id === 'tea') save.bank -= 200; store(); this.part(); this.outing(k, id); }); }); return 'wait'; }
    if (id === 'love' || id === 'wed') { this.part(); this.promise(k, id); return 'wait'; }
    if (id === 'apart') { save.partner = ''; b.p = Math.min(b.p, 50); store(); this.speak(k, B.bye); this.popup(P.friends(NAMES[k])); return 'bye'; } if (id === 'bye') { if (B.bye) this.speak(k, B.bye); return 'bye'; }
  }
  reward(k) { const b = bond(k), g = FRIENDS[k].gives; b.thanked = true; this.later(2.4, () => { this.speak(k, BONDS[k].reward); if (g) { save.bank += g; this.popup(`+${rupees(g)}`); } else { save.energy = save.water = save.health = 100; this.popup(P.fed); } store(); sfx.pay(); }); }

  // ---- scenes
  back() { const w = this.walker; return [w.x, w.z, w.h]; }
  outing(k, kind) { const at = this.back(); return this.story.playScene(async s => { await this[kind](s, k); s.quick = false; await s.close(...at); }).then(() => { const n = bond(k).p; this.warm(k, 15); save.energy = Math.min(100, save.energy + 15); save.water = Math.min(100, save.water + 20); store(); if (n < NEED.love && bond(k).p >= NEED.love && !save.partner) this.popup(P.ready(NAMES[k])); }); }
  async tea(s, k) {
    const X = WADIYA.x, Z = WADIYA.z, g = this.walker.glass, G = this.town.boards.guests; await s.open(`${k}_tea`, X - 3.2, Z - 6.9); s.unride(); s.dismissAll(); s.place('hero', X + 60, Z - 14.2, 0); s.place(k, X + 61, Z - 14.2, 0); this.walker.up.visible = false; const away = [G.now, this.town.boards.keeper].filter(Boolean); if (G.now) G.now.visible = false;
    const p = person({ ...seatedLook(this.looks[k]), hold: true }), f = liveFace(p, gloss); p.position.set(X - 2.3, .54, Z - 6.9); p.rotation.y = -E; this.scene.add(p); const was = [g.position.clone(), g.rotation.y]; g.position.set(X - 4.1, .54, Z - 6.9); g.rotation.y = E; g.visible = true; this.seats = [{ p, k, face: f, off: 3 }, { p: g, off: 0 }]; s.alone = true;
    s.fade(false); s.shot([X - 3.2, 1.75, Z - 10.4], [X - 3.2, 1.0, Z - 6.9], { to: [X - 2.2, 1.55, Z - 9.7], fov: 40, time: 9 }); await s.hold(1.6); s.shot([X - 4.0, 1.42, Z - 7.9], [X - 2.35, 1.17, Z - 6.9], { to: [X - 3.8, 1.36, Z - 7.8], fov: 38, time: 7 }); await s.talk(`${k}_tea`, { to: 1, wide: 'keep' }); s.shot([X - 2.4, 1.42, Z - 7.9], [X - 4.05, 1.17, Z - 6.9], { to: [X - 2.6, 1.36, Z - 7.8], fov: 38, time: 7 }); await s.talk(`${k}_tea`, { from: 1, wide: 'keep' });
    s.shot([X - .6, 1.5, Z - 9.6], [X - 3.2, 1.05, Z - 6.8], { to: [X + .6, 2, Z - 11], fov: 42, time: 3 }); this.hearts(X - 3.2, 1.7, Z - 6.9); await s.hold(1.8); await s.fade(true); this.seats = []; f.gone(); p.removeFromParent(); g.visible = false; g.position.copy(was[0]); g.rotation.y = was[1]; s.alone = false; for (const o of away) o.visible = true; this.walker.up.visible = true;
  }
  async beach(s, k) {
    const X = 6, Z = 129.4; await s.open(`${k}_beach`, X, Z); s.unride(); s.dismissAll(); if (this.hour() < 16.5) this.setHour(16.6); const h = s.place('hero', X, Z, -E), a = s.place(k, X - .1, Z + .85, -E), go = () => { for (const [q, z] of [[h, Z], [a, Z + .85]]) { q.face = null; q.go(X - 17, z, 1.15); } }; s.fade(false); go();
    await s.shot([X - 5.5, 1.5, Z - 1.6], [X - .5, 1.15, Z + .4], { to: [X - 9.4, 1.4, Z - 1.4], look: [X - 4.6, 1.15, Z + .4], fov: 42, time: 3.8, soft: false }); await s.shot([X - 3, 1.2, Z - 4.6], [X - 5.2, 1.0, Z + .6], { to: [X - 7.6, 1.2, Z - 4.4], look: [X - 9.6, 1.0, Z + .6], fov: 46, time: 3.6, soft: false }); for (const q of [h, a]) q.stop(); await s.talk(`${k}_beach`); this.hearts((h.x + a.x) / 2, 1.9, (h.z + a.z) / 2); await s.hold(.8); await s.fade(true);
  }
  async sunset(s, k) {
    const X = JETTY.x, Z = JETTY.z1 - 1.3; await s.open(`${k}_sunset`, X, Z); s.unride(); s.dismissAll(); if (this.hour() < 17.7) this.setHour(17.75); const h = s.place('hero', X - .5, Z - .1, -1.0), a = s.place(k, X + .28, Z + .5, -1.0); s.fade(false); await s.shot([X + 3.6, 1.9, Z - 4.4], [X - 1.4, 1.75, Z + 1.4], { to: [X + 2.8, 1.8, Z - 3.4], look: [X - 1.8, 1.95, Z + 1.6], fov: 50, time: 3.4 }); await s.talk(`${k}_sunset`); h.face = a.face = -1.0; this.hearts(X - .1, 2.5, Z + .2); await s.shot([X + 2.6, 1.8, Z - 3.1], [X - 1.6, 1.95, Z + 1.5], { to: [X + 4.2, 2.6, Z - 5.6], fov: 48, time: 3 }); await s.fade(true);
  }
  // Saying it aloud, and asking the great question.
  promise(k, id) {
    const at = this.back(); return this.story.playScene(async s => {
      const key = `${k}_${id === 'love' ? 'love' : 'ask'}`, X = JETTY.x, Z = JETTY.z1 - 1.4; await s.open(key, X, Z); s.unride(); s.dismissAll(); if (this.hour() < 17.5 || this.hour() > 20) this.setHour(17.8); s.place('hero', X - .75, Z, E); const a = s.place(k, X + .55, Z, -E); s.fade(false); await s.shot([X + .4, 1.9, Z - 5], [X - .1, 1.7, Z], { to: [X - .3, 1.8, Z - 4], fov: 44, time: 1.8 });
      await s.talk(key, { to: 1 }); await s.talk(key, { from: 1 }); a.play('joy', { loop: true }); this.hearts(a.x, a.y + 1.9, a.z); sfx.cheer(.4); await s.shot([X + 2.6, 2.2, Z - 3.4], [X - .1, 1.9, Z + .2], { to: [X + 1.4, 2.2, Z - 4.2], fov: 44, time: 2.4 }); a.act = null; if (id === 'love') { save.partner = k; store(); await s.close(...at); } else { save.bank -= RING; save.partner = k; save.wed = true; save.respect += 6; store(); await this.wedding(s, k); await s.close(...at); }
    }).then(() => this.popup(id === 'love' ? P.together(NAMES[k]) : P.married(NAMES[k])));
  }
  async wedding(s, k) {
    const X = -88, Z = 128.5, W = this.walker, own = W.look, gown = l => l.female ? { ...l, top: '#f6efe2', bottom: '#f6efe2', sash: '#f6efe2', skirt: true, stripe: undefined, cap: undefined, santa: undefined, brim: undefined, glasses: undefined, style: 'bun', prop: 'bride' } : { ...l, top: '#f6efe2', bottom: '#f3e2b0', skirt: true, stripe: undefined, cap: undefined, santa: undefined, brim: undefined, glasses: undefined };
    await s.fade(true); s.dismissAll(); await s.card(P.wedDay, 1.8); this.setHour(17.3); W.dress(gown(own)); s.newLook(gown(own)); this.looks.bridal = gown(this.looks[k]); const stage = this.stage ??= poruwa(); stage.position.set(X, this.town.height(X, Z), Z); this.scene.add(stage); s.focus = { x: X, z: Z };
    const h = s.place('hero', X - .5, Z, Math.PI), a = s.place('bridal', X + .5, Z, Math.PI), lift = .42 + this.town.height(X, Z); for (const q of [h, a]) { q.floor = q.y = lift; } s.cast[k] = a; const row = ['siri', 'mudalali', 'achchi', 'bandu', 'chaminda', ...['nethmi', 'tharushi', 'ruwan', 'kavindu'].filter(n => n !== k)]; row.forEach((n, i) => { const o = i - (row.length - 1) / 2, q = s.place(n, X + o * 1.02 + (Math.abs(o) < .6 ? 1.7 * (o < 0 ? -1 : 1) : 0), Z - 3.5 - Math.abs(o) * -.18, 0); q.face = 0; });
    s.fade(false); await s.shot([X - 6.5, 2.6, Z - 8.4], [X, 1.4, Z - .5], { to: [X + 2.2, 2.2, Z - 7.4], fov: 46, time: 5 }); await s.talk(`${k}_vow`); for (const q of [h, a]) q.face = Math.PI; await s.talk('wedding', { to: 1 }); await s.talk('wedding', { from: 1 }); for (const n of row) { const q = s.person(n); q.face = 0; q.play('joy', { loop: true }); q.act.t = Math.random() * .3; } for (const q of [h, a]) q.play('joy', { loop: true }); sfx.cheer(1); s.sparks.start(X, Z + 30); this.setHour(18.9); this.hearts(X, 2.4, Z);
    await s.shot([X + 1.4, 1.8, Z - 9.4], [X, 2.0, Z], { to: [X, 3.2, Z - 13], look: [X, 7.5, Z + 8], fov: 56, time: 7.5 }); await s.fade(true); s.sparks.stop(); stage.removeFromParent(); delete s.cast[k]; s.dismissAll(); W.dress(own); s.newLook(own); h.act = null;
  }
}
// The decorated platform a couple stands on.
function poruwa() {
  const b = new Builder(), w = { m: M.wood }, gold = { m: M.paint }; b.box(0, 0, 0, 3.2, .4, 2.4, '#f6efe2').box(0, .06, -1.21, 3.24, .28, .04, '#d9b13a', gold).box(0, .4, 0, 3.0, .02, 2.2, '#a3241c').box(0, 0, -1.5, 1.4, .2, .6, '#f6efe2'); for (const x of [-1.45, 1.45]) for (const z of [-1.05, 1.05]) { b.cyl(x, .4, z, .065, 2.5, '#f6efe2', { seg: 12 }); for (let k = 0; k < 9; k++) b.ball(x + Math.sin(k * 1.9) * .08, .6 + k * .27, z + Math.cos(k * 1.9) * .08, .07, .06, .07, k % 3 ? '#fff8ea' : '#e2508a', { shade: 0 }); b.lathe(x * 1.32, 0, z, [[.12, 0], [.05, .08], [.05, .75], [.13, .85], [.15, 1.0], [.04, 1.04]], '#d9b13a', gold); }
  for (const z of [-1.05, 1.05]) b.box(0, 2.88, z, 3.2, .1, .12, '#d9b13a', gold); for (const x of [-1.45, 1.45]) b.box(x, 2.88, 0, .12, .1, 2.2, '#d9b13a', gold); for (let k = 0; k < 22; k++) { const x = -1.45 + k * .138, y = 2.85 - Math.sin(k / 21 * Math.PI) * .28; b.ball(x, y, -1.07, .062, .055, .062, k % 4 ? '#fff8ea' : '#e2508a', { shade: 0 }).ball(x, y, 1.07, .062, .055, .062, k % 4 ? '#fff8ea' : '#e2508a', { shade: 0 }); } for (let k = 0; k < 7; k++) b.box(-1.29 + k * .43, 2.92, 0, .06, .05, 2.2, '#8a6238', w); const m = b.mesh(); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); return g;
}
