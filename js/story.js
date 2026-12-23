// The story: people with something to ask, scenes filmed inside the village, and tasks between them.
import * as THREE from 'three';
import { Athlete, turnTo, clamp, ease, smooth, mark } from './sport.js';
import { person, pose, settle, seatedLook } from './models.js';
import { liveFace } from './people.js';
import { Builder, M, gloss } from './builder.js';
import { sfx, hush } from './audio.js';
import { say, ready, lasts } from './voice.js';
import { save, store } from './save.js';
import { PITCH, COURT, WADIYA } from './town.js';
import { rupees } from './text.js';
import { LINES, SAY, TITLES, NAMES, VOICE, FUND, GAIN, CREDITS } from './script.js';

const $ = id => document.getElementById(id), STOP = Symbol('stopped'), v3 = (...a) => new THREE.Vector3(...a), WOMEN = ['cook', 'achchi'];
const LOOKS = {
  siri: { skin: 2, top: '#e9e2d0', bottom: '#4a5a3c', hair: '#a9a49a', moustache: true, skirt: true, fine: true }, mudalali: { skin: 0, top: '#efe7d4', bottom: '#6b2a2a', hair: '#5a5650', moustache: true, skirt: true, fine: true },
  wickrama: { skin: 1, top: '#dfe6ee', bottom: '#1f232b', hair: '#17130f', prop: 'office', fine: true }, bandu: { skin: 0, top: '#a8432c', bottom: '#2b3542', hair: '#151210', moustache: true, fine: true },
  cook: { skin: 1, top: '#c79a2e', bottom: '#5b2a68', hair: '#151210', skirt: true, female: true, sash: '#5b2a68', fine: true }, sandun: { skin: 1, top: '#2f7d4a', bottom: '#23303f', hair: '#120f0d', fine: true },
  achchi: { skin: 2, top: '#e6e1d6', bottom: '#4f6f8f', hair: '#b9b4aa', skirt: true, female: true, sash: '#4f6f8f', fine: true }, mahout: { skin: 0, top: '#7a5a3a', bottom: '#8a3a2a', hair: '#151210', skirt: true, fine: true },
  chaminda: { skin: 1, top: '#2f7f86', bottom: '#4a3a2c', hair: '#151210', fine: true },
}, SIZE = { sandun: .84, achchi: .94 };
// Where each person waits when they have something to say: x, z and which way they look.
const POST = { siri: [-6, -114.2, 1.2], bandu: [-81.5, 103.6, .2], sandun: [PITCH.x - 12, PITCH.z + 15.6, .5], achchi: [-39.6, 61.2, 2.6], mahout: [180.6, -9.4, 5.6], chaminda: [COURT.x + 11, COURT.z - 5.4, 5.4], mudalali: [WADIYA.x - .2, WADIYA.z - 6.6, Math.PI] };
const GIVER = ['siri', 'bandu', 'sandun', 'sandun', 'mahout', 'chaminda', 'mudalali'], HOURS = [7.2, 8.6, 15.2, 15.8, 9.4, 16.4, 16.9];
const CANE = [[146, 10], [131, 34], [203, 14], [212, 46]], FOLKS = [[-44, 63.4, 'achchi'], [-88, -24.6, 'sandun'], [0, 19.4, 'mahout']];

export class Story {
  // o: scene, camera, me, walker, town, pets, fleet, crowd and a few actions of the game itself.
  constructor(o) {
    Object.assign(this, o); this.on = false; this.busy = false; this.goal = null; this.task = ''; this.timer = null; this.waits = []; this.cast = {}; this.t = 0; this.cam = null; this.offer = null; this.hintSay = ''; this.portrait = false; this.quick = false; this.riders = []; this.chat = [];
    this.ring = mark(this.scene, '#ffb52e', 1.5, .16); this.pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: .34, depthWrite: false, fog: false, toneMapped: false })); this.pole.position.y = 14; this.ring.add(this.pole);
    this.signs = chevrons(this.scene); this.sparks = new Sparks(this.scene); this.lights = null; this.reset(); $('filmSkip').onclick = e => { e.stopPropagation(); this.skip(); }; $('film').onclick = () => this.next(); $('filmSkip').textContent = SAY.skip; addEventListener('keydown', e => { if (this.state() === 'film' && !e.repeat && ['Space', 'Enter', 'KeyE'].includes(e.code) && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.next(); } });
  }
  get chapter() { return Math.min(save.story, TITLES.length); }
  get over() { return save.story >= TITLES.length; }

  // ---- running a chapter: plain async steps, stopped all at once by throwing STOP into whatever they wait for
  wait(test) { const p = new Promise((ok, no) => this.waits.push({ test, ok, no })); p.catch(() => {}); return p; }
  pause(s) { const end = this.t + s; return this.wait(() => this.t >= end); }
  begin() { this.on = true; this.loop(this.run = {}); }
  reset() { // forget everything that is going on
    this.on = this.busy = false; this.run = null; for (const w of this.waits.splice(0)) w.no(STOP); this.goal = this.offer = this.timer = this.cam = null; this.task = this.hintSay = ''; this.quick = false; this.chat = []; for (const k in this.cast) this.dismiss(k); this.live = null; this.unload(); this.canes?.removeFromParent(); this.canes = null; if (this.lights) this.lights.visible = false; this.town.rail(null); this.sparks.stop(); const d = this.dog; if (d) { d.loyal = false; } document.body.classList.remove('filming'); $('filmWin').hidden = $('credits').hidden = true; $('filmFade').className = $('filmCard').className = ''; $('filmSay').hidden = true; this.panel();
  }
  async loop(run) {
    try {
      while (this.run === run && !this.over) {
        const n = this.chapter; let again = false;
        for (;;) {
          this.busy = false; if (!again && n) await this.meet(GIVER[n], n === 6 ? SAY.wadiya : SAY.talk(NAMES[GIVER[n]])); this.busy = true; const r = await this[`part${n + 1}`](again); if (r !== 'failed') break;
          const go = await this.choice(SAY.failed); again = go; if (!go) this.dismissAll();
        }
        await this.passed(n); if (this.over) { await this.credits(); break; }
        await this.fade(true); this.dismissAll(); const h = HOURS[n + 1]; if (Math.abs(h - this.hour()) > .8) { this.setHour(h); await this.card(SAY.home, 1.7); } this.toPlay(...this.lastAt); await this.fade(false);
      }
      this.on = this.busy = false; this.task = ''; this.goal = null; this.panel();
    } catch (e) { if (e !== STOP) throw e; }
  }
  // Give up this chapter and go back to meeting the person who asked.
  abandon() { this.reset(); if (this.chapter) this.begin(); }

  // ---- people
  person(k) {
    if (k === 'hero') { const a = this.hero ??= new Athlete(null, this.scene, this.walker.up); a.face_ ??= liveFace(a.p, gloss); a.name = k; return a; }
    let a = this.cast[k]; if (!a) { a = this.cast[k] = new Athlete(LOOKS[k], this.scene); a.p.scale.setScalar(SIZE[k] ?? 1); a.face_ = liveFace(a.p, gloss); a.name = k; } a.shown = true; return a;
  }
  place(k, x, z, h, face = h) { const a = this.person(k); a.floor = this.town.height(x, z); a.put(x, z, h); a.face = face; a.rest = 'idle'; a.y = a.floor; a.update(0); return a; }
  dismiss(k) { const a = this.cast[k]; if (a) { a.face_.gone(); a.gone(); delete this.cast[k]; } }
  dismissAll() { for (const k in this.cast) this.dismiss(k); }
  // Someone stands waiting, and walking up to them starts the talk.
  async meet(k, text) {
    const [x, z, h] = POST[k], a = this.place(k, x, z, h); a.greets = true; this.task = text; this.goal = { x, z, r: 2.6, near: true }; this.hintSay = ''; let said = false; this.panel();
    this.offer = { x, z, r: 2.5, text: SAY.talk(NAMES[k]), run: () => { said = true; } }; await this.wait(() => said); a.greets = false; this.offer = this.goal = null; this.task = ''; this.panel(); return a;
  }
  // Go somewhere, on foot or in the vehicle that is asked for.
  async reach(text, x, z, { r = 4.4, v = null, ride = '', slow = true } = {}) {
    const at = { x, z, r }; await this.wait(() => {
      const b = this.me.body; if (v && this.me.vehicle !== v) { this.aim(ride, { x: v.x, z: v.z, r: 2.6, live: v }); return false; }
      this.aim(text, at); const d = Math.hypot(b.x - x, b.z - z); this.hintSay = this.me.vehicle && d < 16 ? SAY.stop : ''; return d < r && (!slow || Math.abs(b.speed) < 2.4);
    }); this.aim('', null); this.hintSay = '';
  }
  async mount(text, v) { this.aim(text, { x: v.x, z: v.z, r: 2.6, live: v }); await this.wait(() => this.me.vehicle === v); this.aim('', null); }
  aim(text, goal) { if (this.task !== text || !this.goal !== !goal || goal && (goal.x !== this.goal.x || goal.z !== this.goal.z)) { this.task = text; this.goal = goal; this.panel(); } }
  async play(kind, text) { // win a match, however many tries it takes
    const s = this.town.spots.find(s => s.kind === kind); this.won = null; this.toPlay(); this.aim(text, { x: s.x, z: s.z, r: 1.6 }); this.playSport(kind); await this.wait(() => this.won === kind); await this.wait(() => this.state() === 'play'); this.aim('', null);
  }

  // ---- filming
  // Lines while driving: they appear at the bottom and are spoken, and nobody has to stop.
  talkOver(key, after = 2) { const L = LINES[key]; this.preload(key); this.chat = L.map(([k, t]) => ({ k, t })); this.chatAt = this.t + after; }
  preload(key) { for (const [k, t] of LINES[key]) ready([t], WOMEN.includes(k) ? 'f' : 'm'); }
  async open(key, x, z) { // clear the set and turn the cameras on
    this.preload(key); await this.fade(true); $('filmTitle').className = ''; this.toFilm(); for (const c of this.town.crowd) if (Math.hypot(c.p.position.x - x, c.p.position.z - z) < 7) { c.x += c.x > x ? 9 : -9; c.p.position.x = c.x; } this.quick = false; this.focus = { x, z };
  }
  async close(x, z, h) { const hero = this.person('hero'); hero.act = null; this.clearSay(); await this.fade(true); this.quick = false; this.toPlay(x, z, h); for (const k in this.cast) { this.cast[k].act = null; this.cast[k].rest = 'idle'; } await this.fade(false); }
  // One shot: the camera goes from one place to another while looking from one point to another.
  shot(from, at, { to = from, look = at, fov = 40, end = fov, time = 4, soft = true, own = false } = {}) { if (this.portrait && !own) { fov = Math.min(76, fov * 1.4); end = Math.min(76, end * 1.4); } this.cam = { a: v3(...from), b: v3(...to), p: v3(...at), q: v3(...look), f: fov, g: end, t: 0, time, soft }; return this.hold(time); }
  hold(time) { if (this.quick) return Promise.resolve(); const end = this.t + time; return this.wait(() => this.t >= end || this.quick); }
  async talk(key, { from = 0, to = 99, wide = 0 } = {}) {
    const L = LINES[key].slice(from, to), P = Object.fromEntries(L.map(([k]) => [k, this.person(k)])); let last = L.find(([k]) => k !== L[0][0])?.[0] ?? (L[0][0] === 'hero' ? Object.keys(this.cast)[0] ?? 'hero' : 'hero');
    for (const [i, [k, t]] of L.entries()) {
      if (this.quick) break; const a = P[k] ?? this.person(k), o = this.person(last !== k ? last : L.slice(i).find(l => l[0] !== k)?.[0] ?? L.slice(0, i).reverse().find(l => l[0] !== k)?.[0] ?? 'hero'); if (L[i + 1]?.[0] !== k) last = k;
      a.face = Math.atan2(o.x - a.x, o.z - a.z); for (const n in P) if (n !== k && !P[n].to) P[n].face = Math.atan2(a.x - P[n].x, a.z - P[n].z); a.rest = 'talk';
      const time = Math.max(lasts(t) + .4, 1.1 + t.length * .055); if (i || wide !== 'keep') this.frame(a, o, i === 0 && !wide || i % 4 === 3 ? 'two' : 'close', time); $('filmSay').hidden = false; $('filmSay').children[0].textContent = NAMES[k]; $('filmSay').children[1].textContent = t; this.speaker = a; a.until = this.t + (lasts(t) || time - .4); say(t, VOICE[k], 1); this.skipLine = false;
      const end = this.t + time; await this.wait(() => this.t >= end || this.quick || this.skipLine); a.rest = 'idle'; a.until = 0; if (this.quick || this.skipLine) hush(); this.skipLine = false;
    }
    this.speaker = null; this.clearSay();
  }
  clearSay() { $('filmSay').hidden = true; }
  // Over the shoulder and close, or both people from the side.
  frame(a, o, kind, time) {
    const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, H = (a.p.scale.y || 1) * 1.56 + a.y, both = (H + (o.p.scale.y || 1) * 1.56 + o.y) / 2, P = this.portrait;
    if (this.sideKey !== `${a.name}${o.name}`) { this.sideKey = `${a.name}${o.name}`; } const free = s => { let n = 0; for (const q of [.5, 1, 1.6, 2.4, 3.2]) { const x = (a.x + o.x) / 2 - fz * s * q, z = (a.z + o.z) / 2 + fx * s * q; if (this.town.near(x, z).boxes.some(b => b.h > .9 && x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3)) n++; } for (const c of Object.values(this.cast)) if (c !== a && c !== o && ((c.x - a.x) * -fz + (c.z - a.z) * fx) * s > .1) n += .5; return n; };
    // Stay on one side of the line between them, so left stays left.
    const s = this.axis && this.axisOf === [a.name, o.name].sort().join() ? this.axis * (this.axisFirst === a.name ? 1 : -1) : free(1) <= free(-1) ? 1 : -1; this.axisOf = [a.name, o.name].sort().join(); this.axis = s; this.axisFirst = a.name;
    if (kind === 'two') { const X = (a.x + o.x) / 2, Z = (a.z + o.z) / 2, D = (P ? 2.9 : 2.5) + d * .75, from = [X - fz * s * D - fx * .5, both + .12, Z + fx * s * D - fz * .5], to = [X - fz * s * D * .88 + fx * .3, both + .04, Z + fx * s * D * .88 + fz * .3]; this.shot(from, [X, both - .16, Z], { to, fov: P ? 52 : 36, own: true, time: time + 1 }); return; }
    const D = P ? 1.35 : 1.28, near = Math.min(D, d - .15), x = a.x + fx * near - fz * s * .62, z = a.z + fz * near + fx * s * .62; this.shot([x, H + .03, z], [a.x + fz * s * .07, H - (P ? .1 : .06), a.z - fx * s * .07], { to: [x - fx * .12, H, z - fz * .12], fov: P ? 40 : 33, end: P ? 37 : 30, own: true, time: time + 1 });
  }
  skip() { if (!this.quick) { this.quick = true; hush(); } }
  next() { this.skipLine = true; if ($('filmWin').hidden === false) this.winDone = true; }
  async fade(on) { $('filmFade').className = on ? 'on' : ''; const end = this.t + .38; await this.wait(() => this.t >= end); }
  async card(text, time) { $('filmCard').textContent = text; $('filmCard').className = 'on'; await this.pause(time); $('filmCard').className = ''; }
  title(text) { const c = $('filmTitle'); c.children[0].textContent = text[0]; c.children[1].textContent = text[1] ?? ''; c.className = ''; void c.offsetWidth; c.className = 'on'; }

  // The hero cheers, and the money goes into the tin.
  async passed(n) {
    save.story = Math.max(save.story, n + 1); save.bank += 500; store(); await this.fade(true); const hero = this.person('hero'); this.toFilm(); const x = this.hero.x, z = this.hero.z; this.focus = { x, z }; hero.act = null; hero.play('joy', { loop: true }); hero.face = hero.h; const s = Math.sin(hero.h), c = Math.cos(hero.h), y = hero.y;
    const D = this.portrait ? 3.1 : 2.6; this.cam = { a: v3(x + s * D + c * 1.1, y + 1.2, z + c * D - s * 1.1), b: v3(x + s * D * .82 - c * .9, y + 1.35, z + c * D * .82 + s * .9), p: v3(x - c * (this.portrait ? 0 : .5), y + 1.32, z + s * (this.portrait ? 0 : .5)), q: v3(x - c * (this.portrait ? 0 : .5), y + 1.36, z + s * (this.portrait ? 0 : .5)), f: this.portrait ? 50 : 42, g: 38, t: 0, time: 5, soft: false };
    const before = GAIN.slice(0, n).reduce((a, b) => a + b, 0), now = before + GAIN[n], w = $('filmWin'); w.children[0].textContent = SAY.passed; w.children[1].textContent = SAY.sum(rupees(GAIN[n])); w.children[2].textContent = SAY.fund(rupees(now), rupees(FUND)); const bar = w.children[3].firstElementChild; bar.style.transition = 'none'; bar.style.transform = `scaleX(${before / FUND})`; w.children[4].textContent = SAY.yours(rupees(500)); w.hidden = false; void bar.offsetWidth; bar.style.transition = ''; setTimeout(() => { bar.style.transform = `scaleX(${now / FUND})`; }, 600);
    this.winDone = false; sfx.cheer(.7); sfx.pay(); await this.fade(false); const end = this.t + 4.6; await this.wait(() => this.t > end || this.winDone && this.t > end - 3.4); w.hidden = true; hero.act = null; this.lastAt = [x, z, hero.h];
  }
  async choice(text) { this.toFilm(); const h = this.person('hero'); h.play('sad', { hold: true }); const s = Math.sin(h.h), c = Math.cos(h.h); this.cam = { a: v3(h.x + s * 3.2, h.y + 1.5, h.z + c * 3.2), b: v3(h.x + s * 2.5, h.y + 1.45, h.z + c * 2.5), p: v3(h.x, h.y + 1.25, h.z), q: v3(h.x, h.y + 1.25, h.z), f: 44, g: 40, t: 0, time: 5, soft: true }; sfx.sad(); let pick = null; const w = $('filmLost'); w.hidden = false; w.children[0].textContent = text; const [a, b] = w.querySelectorAll('button'); a.textContent = SAY.retry; b.textContent = SAY.later; a.onclick = e => { e.stopPropagation(); pick = 'yes'; }; b.onclick = e => { e.stopPropagation(); pick = 'no'; }; a.focus({ preventScroll: true }); try { await this.wait(() => pick); } finally { w.hidden = true; } h.act = null; this.toPlay(); return pick === 'yes'; }

  // ---- the chapters
  async part1() {
    const t = this.fleet[6], car = this.fleet[3], px = -8, pz = -114.1; this.setHour(7.2); t.reset(3, -112.4, Math.PI / 2); car.reset(-51, 107.2, Math.PI / 2); await this.open('arrive', px, pz); this.unride(); this.person('hero').shown = false; this.town.rail(-250);
    this.fade(false); this.title([TITLES[0], SAY.morning]); await this.shot([-70, 26, 74], [-20, 4, 122], { to: [-46, 15, 88], look: [-40, 3, 130], fov: 46, time: 5 });
    this.railTo = { from: -190, to: 36, t: 0, time: 6.5 }; await this.shot([-46, 3.1, -119], [-90, 2, -128], { to: [-40, 2.6, -119.4], look: [-20, 1.8, -128], fov: 48, time: 6 });
    this.railTo = null; this.town.rail(36); const hero = this.place('hero', px - 6.2, pz + .1, Math.PI / 2), siri = this.place('siri', px + 1.6, pz + .2, -Math.PI / 2); hero.shown = true; hero.go(px, pz + .1, 1.7); siri.play('six', { rate: 1 }); this.shot([px + 3.6, 1.75, pz + 3.8], [px - 2.6, 1.15, pz], { to: [px + 2.2, 1.7, pz + 4.2], look: [px - .2, 1.25, pz], fov: 40, time: 3.6 }); await this.hold(3.4);
    hero.put(px, pz + .1, Math.PI / 2); await this.talk('arrive', { wide: 1 }); await this.close(px, pz + .6, 1.2); this.town.rail(null); siri.go(t.x - 1.7, t.z + 1.2, 2.2);
    await this.mount(SAY.tuk, t); this.dismiss('siri'); this.load('siri', t); this.talkOver('ride1', 5);
    await this.reach(SAY.wadiya, -44, 112.4, { v: t, ride: SAY.tuk }); this.chat = []; const X = WADIYA.x, Z = 116.6; await this.open('threat', X, Z); this.unride(); this.unload(); t.reset(-33, 107.4, Math.PI / 2);
    this.place('mudalali', X - .5, Z + 1.7, Math.PI); this.place('wickrama', X - .2, Z, 0); this.place('hero', X - 3.4, Z - 2.6, .9); this.place('siri', X - 4.3, Z - 1.7, 1.2); this.fade(false); this.shot([X + 5.5, 2.3, Z - 6.2], [X, 1.2, Z + 1.5], { to: [X + 3.4, 1.75, Z - 4], fov: 42, time: 4 }); await this.hold(2.4);
    await this.talk('threat', { to: 3, wide: 1 }); this.person('hero').go(X - 1.6, Z + .7, 2.4); this.person('siri').go(X - 2.5, Z + 1.2, 2); await this.talk('threat', { from: 3 }); await this.close(X - 2.2, Z - 1.4, 0);
  }
  async part2(again) {
    const L = this.fleet[10], x = -81, z = 103.4; if (!again) { await this.open('fish', x, z); this.unride(); this.place('bandu', x, z, -1.4); this.place('hero', x - 1.6, z + .2, 1.4); this.fade(false); await this.talk('fish'); await this.close(x - 1.8, z + 1.2, .6); }
    L.reset(-74, 107.3, Math.PI / 2); this.busy = true; await this.mount(SAY.lorry, L); this.timer = 80; const arrived = this.reach(SAY.wedding, 44, 63.6, { v: L, ride: SAY.lorry, r: 5 }).then(() => 'there'), late = this.wait(() => this.timer != null && this.timer <= 0).then(() => 'late'); arrived.catch(() => {}); late.catch(() => {});
    const r = await Promise.race([arrived, late]); this.clearWaits(); this.timer = null; this.aim('', null); if (r === 'late') { this.unride(); L.reset(...L.home); this.place('hero', this.me.body.x, this.me.body.z, this.me.body.h); return 'failed'; }
    await this.open('fishEnd', 40, 60); this.unride(); L.reset(47, 63.4, Math.PI / 2); this.place('cook', 39.4, 59.6, 1.2); this.place('hero', 41, 60.1, -1.9); this.fade(false); await this.talk('fishEnd'); this.clearSay();
  }
  async part3() {
    const [x, z] = POST.sandun; await this.open('lost', x, z); this.unride(); this.place('sandun', x, z, .6); this.place('hero', x + 1.2, z + 1.1, -2.3); this.fade(false); await this.talk('lost'); await this.close(x + 1.6, z + 1.6, .4);
    const d = this.dog = this.pets.list.find(b => b.kind === 'dog' && b.coat === 'black'), dx = -20.5, dz = -114.6; Object.assign(d, { mode: 'stay', x: dx, z: dz, h: 1.2, busy: 0, dash: 0, story: true }); d.group.position.set(dx, 0, dz);
    await this.meet('achchi', SAY.achchi); this.busy = true; { const [ax, az] = POST.achchi; await this.open('clue', ax, az); this.unride(); this.place('achchi', ax, az, 0); this.place('hero', ax + .5, az + 1.5, 3); this.fade(false); await this.talk('clue'); await this.close(ax + .9, az + 2, .3); }
    let seen = false; this.aim(SAY.dog, { x: dx, z: dz, r: 2 }); this.bark = 0; await this.wait(() => { const b = this.me.body, D = Math.hypot(d.x - b.x, d.z - b.z); this.aim(SAY.dog, { x: d.x, z: d.z, r: 1.6 }); if (D < 34 && this.t > this.bark) { this.bark = this.t + 3.2; sfx.bark(D < 10); } if (D < 4 && !this.me.vehicle) seen = true; this.hintSay = this.me.vehicle && D < 14 ? SAY.out : ''; return seen; }); this.hintSay = '';
    { const hx = d.x + 1.3, hz = d.z + .5; await this.open('found', d.x, d.z); this.unride(); this.place('hero', hx, hz, Math.atan2(d.x - hx, d.z - hz)); d.busy = 30; d.glad = 6; this.fade(false); this.shot([d.x - 1.6, .75, d.z + 2], [d.x + .4, .7, d.z + .1], { to: [d.x - 1.1, .62, d.z + 1.8], fov: 46, time: 6 }); await this.talk('found', { wide: 'keep' }); d.busy = 0; Object.assign(d, { mode: 'follow', loyal: true }); await this.close(hx, hz, 1); }
    const S = POST.sandun; this.place('sandun', S[0], S[1], S[2]); await this.wait(() => { const b = this.me.body, D = Math.hypot(b.x - S[0], b.z - S[1]); this.aim(SAY.back, { x: S[0], z: S[1], r: 3 }); this.hintSay = Math.hypot(d.x - b.x, d.z - b.z) > 22 ? SAY.far : this.me.vehicle && D < 12 ? SAY.out : ''; return D < 3.4 && !this.me.vehicle && Math.hypot(d.x - S[0], d.z - S[1]) < 9; }); this.hintSay = ''; this.aim('', null);
    await this.open('lostEnd', x, z); this.place('sandun', x, z, .6); this.place('hero', x + 1.5, z + 1.2, -2.3); Object.assign(d, { x: x + .2, z: z + .95, h: 3.3, busy: 12, glad: 8, loyal: false, mode: 'stay' }); this.fade(false); sfx.bark(true); await this.talk('lostEnd'); d.busy = 0; d.mode = 'back'; this.clearSay();
  }
  async part4() {
    const [x, z] = POST.sandun; await this.open('match', x, z); this.unride(); this.place('sandun', x, z, .6); this.place('hero', x + 1.2, z + 1.1, -2.3); this.fade(false); await this.shot([x - 2, 5.5, z + 9], [PITCH.x, 0, PITCH.z], { to: [x + 1, 3.6, z + 6.5], look: [PITCH.x - 6, .6, PITCH.z + 4], fov: 46, time: 2.6 }); await this.talk('match'); await this.fade(true); await this.play('cricket', SAY.win);
    const h = this.walker; await this.open('matchEnd', h.x, h.z); this.place('hero', h.x, h.z, 0); this.place('sandun', h.x + 1.1, h.z + .9, -2.4).play('joy', { loop: true }); this.fade(false); await this.hold(1); this.person('sandun').act = null; await this.talk('matchEnd'); this.clearSay();
  }
  async part5() {
    const e = this.pets.list.find(b => b.kind === 'elephant'), [x, z] = POST.mahout; await this.open('hungry', x, z); this.unride(); this.place('mahout', x, z, -2); this.place('hero', x - 1.6, z - .5, 1.2); this.fade(false); await this.shot([x - 6, 2.2, z - 5.5], [e.x, 1.5, e.z], { to: [x - 4.2, 1.8, z - 4.6], look: [e.x - 1.5, 1.4, e.z - 1.5], fov: 46, time: 2.6 }); await this.talk('hungry'); await this.close(x - 2.2, z - .4, -1);
    const G = this.canes = new THREE.Group(), left = CANE.map(([x, z]) => { const c = bundle(); c.position.set(x, this.town.height(x, z), z); G.add(c); return { x, z, r: 1.6, c }; }); this.scene.add(G); const all = left.length;
    while (left.length) { await this.wait(() => { const b = this.me.body; let best = left[0], n = 1e9; for (const c of left) { const D = Math.hypot(c.x - b.x, c.z - b.z); if (D < n) { n = D; best = c; } c.c.children[0].rotation.y = this.t; } this.aim(SAY.cane(all - left.length, all), best); this.hintSay = this.me.vehicle && n < 10 ? SAY.out : ''; if (n > (this.me.vehicle ? 0 : 1.7)) return false; best.c.removeFromParent(); left.splice(left.indexOf(best), 1); sfx.board(); return true; }); }
    this.hintSay = ''; let give = false; this.canes = null; G.removeFromParent(); this.aim(SAY.feed, { x: e.x, z: e.z, r: 3 }); this.offer = { live: e, r: 4.4, text: SAY.give, run: () => { give = true; } }; await this.wait(() => give); this.offer = null; this.aim('', null);
    await this.open('hungryEnd', e.x, e.z); this.unride(); const s = Math.sin(e.h), c = Math.cos(e.h); e.busy = 20; this.place('hero', e.x + s * 3 + c * .5, e.z + c * 3 - s * .5, e.h + Math.PI); this.place('mahout', e.x + s * 2.6 + c * 2, e.z + c * 2.6 - s * 2, e.h - 2.4); e.eat = 3; sfx.munch(); this.fade(false); await this.shot([e.x + s * 6 - c * 3.6, 2.3, e.z + c * 6 + s * 3.6], [e.x + s * 1.4, 1.6, e.z + c * 1.4], { to: [e.x + s * 5.2 - c * 2.6, 1.9, e.z + c * 5.2 + s * 2.6], fov: 48, time: 2.8 }); e.glad = 4; sfx.animal('elephant'); await this.hold(1.6); await this.talk('hungryEnd'); e.busy = 0; this.clearSay();
  }
  async part6() {
    const [x, z] = POST.chaminda; await this.open('bet', x, z); this.unride(); this.place('chaminda', x, z, -1.4); this.place('hero', x - 1.6, z + .1, 1.5); this.fade(false); await this.talk('bet'); await this.fade(true); this.dismiss('chaminda'); await this.play('volley', SAY.beat);
    const h = this.walker; await this.open('betEnd', h.x, h.z); this.place('hero', h.x, h.z, 1.4); this.place('chaminda', h.x + 1.6, h.z + .1, -1.5).play('sad', { hold: true }); this.fade(false); await this.hold(1.2); this.person('chaminda').act = null; await this.talk('betEnd'); this.clearSay();
  }
  async part7() {
    const X = WADIYA.x, Z = 116.8, bus = this.fleet[4]; this.setHour(16.9); await this.open('poya', X, Z); this.unride(); this.place('mudalali', X - .3, Z + 1.6, 3.1); this.place('siri', X + 1, Z + 1.1, -2.6); this.place('hero', X - .2, Z - .2, 0); this.fade(false); await this.talk('poya'); await this.close(X + 1.2, Z - 2, 1); bus.reset(-26, 107.2, -Math.PI / 2);
    await this.mount(SAY.bus, bus); const all = FOLKS.length, folk = FOLKS.map(([x, z, k], i) => { const A = [k, `a${i}`, `b${i}`].map((n, j) => { LOOKS[n] ??= { ...this.looks[(i * 2 + j) % 6], fine: false }; const a = this.place(n, x - 1.6 + j * 1.5, z - 3.6 - (j % 2) * .5, 0); a.greets = true; return a; }); return { x, z, k, A }; }); this.preload('ride7');
    for (const [i, f] of folk.entries()) { await this.reach(SAY.folk(i, all), f.x, f.z, { v: bus, ride: SAY.bus, r: 5.2 }); for (const a of f.A) { a.greets = false; const s = Math.sin(bus.h), c = Math.cos(bus.h), side = (a.x - bus.x) * c - (a.z - bus.z) * s > 0 ? 1 : -1; a.go(bus.x + c * side * 1.2 + s * 2.4, bus.z - s * side * 1.2 + c * 2.4, 3); a.boards = true; } sfx.board(); this.chat = [{ k: f.k, t: LINES.ride7[i][1] }]; this.chatAt = this.t + .6; await this.pause(1.9); for (const a of f.A) a.shown = false; sfx.door(); }
    await this.reach(SAY.home7, X, 112.2, { v: bus, ride: SAY.bus, r: 6 }); this.chat = []; this.preload('night'); await this.fade(true); await this.pause(.3); this.lights ??= lanterns(this.scene); this.lights.visible = true;
    await this.open('night', X, Z); this.unride(); bus.reset(X + 17, 107.2, -Math.PI / 2); this.fleet[3].reset(X - 12, 107.2, Math.PI / 2); this.setHour(19.7);
    this.place('wickrama', X, Z - .5, 0); this.place('mudalali', X + .7, Z + 1.4, Math.PI); this.place('hero', X - .9, Z + 1.5, Math.PI - .4); this.place('siri', X - 2.2, Z + 1.7, 2.6);
    const rows = ['achchi', 'sandun', 'mahout', 'cook', 'bandu', 'chaminda', 'a0', 'b0', 'a1', 'b1', 'a2', 'b2']; rows.forEach((k, i) => { const a = i / (rows.length - 1) * Math.PI - Math.PI / 2, r = 5.2 + (i % 2) * .8; this.place(k, X + Math.sin(a) * r, Z + 1.2 + Math.cos(a) * r * .55, Math.atan2(-Math.sin(a), -.6)); });
    this.fade(false); this.title([TITLES[6], '']); await this.shot([X - 13, 5.2, Z - 11], [X, 1.4, Z + 1], { to: [X - 5, 2.6, Z - 7], fov: 48, time: 5.5 }); await this.talk('night', { wide: 1 });
    for (const k of [...rows, 'siri', 'hero', 'mudalali', 'wickrama']) { const a = this.person(k); a.face = Math.PI; a.act = null; if (k !== 'wickrama') { a.play('joy', { loop: true }); a.act.t = Math.random() * .3; a.act.rate = .8 + Math.random() * .4; } } sfx.cheer(1); this.sparks.start(X, Z + 26); await this.shot([X + 1, 1.7, Z - 9], [X, 2.2, Z + 2], { to: [X, 3.6, Z - 19], look: [X, 9.5, Z + 14], fov: 54, time: 7 });
  }
  async credits() {
    this.toFilm(); const X = WADIYA.x, Z = 116.8; this.sparks.start(X, Z + 26); this.clearSay(); await this.fade(true); const c = $('credits'); c.replaceChildren(...[[SAY.end, ''], ...CREDITS, [SAY.after, ''], [SAY.thanks, '']].map(([a, b]) => { const p = document.createElement('p'), s = document.createElement('b'), i = document.createElement('span'); s.textContent = a; i.textContent = b; p.append(s, i); return p; })); c.hidden = false; this.quick = false; this.fade(false);
    await this.shot([X + 15, 2.4, Z - 13], [X, 3.4, Z + 8], { to: [X - 12, 4.6, Z - 15], look: [X, 6, Z + 10], fov: 52, time: 24, soft: false }); c.hidden = true; this.sparks.stop(); await this.fade(true); this.dismissAll(); this.quick = false; this.toPlay(X, Z - 3, 0); await this.fade(false);
  }
  clearWaits() { for (const w of this.waits.splice(0)) w.no(STOP); }

  // Someone in the passenger seat.
  load(k, v) { const p = person(seatedLook(LOOKS[k])); v.seat.add(p); pose(p, 'sit'); this.riders.push(p); }
  unload() { for (const p of this.riders.splice(0)) p.removeFromParent(); }

  // ---- every step of the game
  tick(dt) {
    if (!this.on) return; this.t += dt; const film = this.state() === 'film', b = this.me.body; if (this.timer != null && !film) this.timer -= dt;
    if (this.railTo) { const R = this.railTo, k = Math.min(1, (R.t += dt) / R.time); this.town.rail(R.from + (R.to - R.from) * (1 - (1 - k) ** 2.2)); }
    for (const k in this.cast) { const a = this.cast[k], d = Math.hypot(a.x - b.x, a.z - b.z); if (!film && d > 110) { a.p.visible = false; continue; } if (!a.boards) a.p.visible = true; if (a.greets && !film) { if (d < 14) a.face = Math.atan2(b.x - a.x, b.z - a.z); if (d < 14 && d > 3 && !a.act && this.t > (a.waved ?? 0)) { a.waved = this.t + 5; a.rest = 'wave'; a.waveEnd = this.t + 2; } if (a.rest === 'wave' && this.t > a.waveEnd) a.rest = 'idle'; } this.live_(a, dt); a.update(dt); }
    if (film && this.hero) { this.live_(this.hero, dt); this.hero.update(dt); } else this.hero?.face_.set(0, false);
    if (this.chat.length && !film && this.t > this.chatAt) { const { k, t } = this.chat.shift(); this.caption(NAMES[k], t); say(t, VOICE[k], 1); this.chatAt = this.t + Math.max(lasts(t) + .7, 1.5 + t.length * .05); }
    if (this.cam) this.cam.t += dt; this.sparks.update(dt); if (this.lights?.visible) this.lights.userData.sway(this.t);
    for (const w of [...this.waits]) { if (!this.waits.includes(w)) continue; if (w.test()) { const i = this.waits.indexOf(w); if (i >= 0) this.waits.splice(i, 1); w.ok(); } }
  }
  live_(a, dt) { a.blinkIn = (a.blinkIn ?? Math.random() * 4) - dt; if (a.blinkIn < -.13) a.blinkIn = 1.6 + Math.random() * 3.4; const on = (a.until ?? 0) > this.t; a.mouth = (a.mouth ?? 0) + ((on ? Math.max(0, Math.sin(this.t * 19) * .5 + Math.sin(this.t * 31 + 1) * .4 + .25) : 0) - (a.mouth ?? 0)) * ease(26, dt); a.face_.set(a.mouth, a.blinkIn < 0); }
  // Where the camera is while a scene is filmed.
  view(camera, dt, portrait) {
    this.portrait = portrait; const c = this.cam; if (!c) return; let k = clamp(c.t / c.time, 0, 1); if (c.soft) k = smooth(k); camera.position.lerpVectors(c.a, c.b, k); const p = c.p.clone().lerp(c.q, k); camera.lookAt(p); const hand = .0016; camera.rotateX(Math.sin(this.t * .9) * hand); camera.rotateY(Math.sin(this.t * .7 + 1) * hand); const f = c.f + (c.g - c.f) * k; if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
  // Arrows on the ground and the ring at the goal.
  guide(path, now, show) {
    const g = show && this.goal, b = this.me.body; this.ring.visible = !!g; if (g) { const p = g.live ?? g; this.ring.position.set(p.x, this.town.height(p.x, p.z) + .05, p.z); const s = (g.r > 3 ? 2.6 : 1) * (1 + Math.sin(now * 3) * .04); this.ring.scale.set(s, 1, s); }
    this.signs.lay(g ? path : null, b, g, now, (x, z) => this.town.height(x, z));
  }
  panel() { const t = $('task'); t.hidden = !this.on || !this.task; if (t.hidden) return; t.children[0].textContent = this.over ? '' : SAY.chapter(this.chapter + 1) + ': ' + TITLES[this.chapter]; t.children[1].textContent = this.task; }
  measure(dist) { if ($('task').hidden) return; const a = this.goal ? `${Math.round(dist)} m` : '', s = this.timer != null ? Math.max(0, Math.ceil(this.timer)) : null, b = s == null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, t = $('task').children[2]; if (t.dataset.v !== a + b) { t.dataset.v = a + b; t.children[0].textContent = a; t.children[1].textContent = b; t.children[1].className = s != null && s < 15 ? 'low' : ''; } }
}

// A bundle of sugar cane.
function bundle() { const g = new THREE.Group(), b = new Builder(M.plain); for (let i = 0; i < 9; i++) { const a = i * .7, r = .03 + (i % 3) * .05, x = Math.sin(a) * r, z = Math.cos(a) * r; b.rod([x, 0, z], [x * 1.3, 1.25, z * 1.3], .021, i % 2 ? '#8a6a8f' : '#9aa35a', { m: M.matte }); for (let q = 1; q < 6; q++) b.cyl(x * (1 + .05 * q), q * .21, z * (1 + .05 * q), .0235, .012, '#5d4a3a'); b.tri([x, 1.2, z], [x + .03, 1.22, z], [x * 5, 1.75 + (i % 3) * .1, z * 5], '#6f9a42').tri([x + .03, 1.22, z], [x, 1.2, z], [x * 5, 1.75 + (i % 3) * .1, z * 5], '#6f9a42'); } b.cyl(0, .45, 0, .16, .05, '#c9b27a').cyl(0, .85, 0, .17, .05, '#c9b27a'); const m = new THREE.Mesh(b.geometry(), gloss); m.castShadow = true; g.add(m); return g; }

// Arrows painted by light on the road ahead, moving the way you should go.
function chevrons(scene) {
  const N = 13, GAP = 2.3, s = new THREE.Shape([[0, .62], [.72, -.1], [.72, -.5], [0, .2], [-.72, -.5], [-.72, -.1]].map(p => new THREE.Vector2(...p))), m = new THREE.InstancedMesh(new THREE.ShapeGeometry(s).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: .82, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), N), o = new THREE.Object3D(); m.frustumCulled = false; m.visible = false; m.renderOrder = 2; scene.add(m);
  return { mesh: m, lay(path, b, goal, now, floor) {
    m.visible = !!path; if (!path) return; const g = goal.live ?? goal, line = [{ x: b.x, z: b.z }]; const direct = Math.hypot(g.x - b.x, g.z - b.z) < 26; if (direct) line.push(g); else { let i = 1; while (i < path.length - 1 && Math.hypot(path[i].x - b.x, path[i].z - b.z) < 7) i++; line.push(...path.slice(i)); }
    let n = 0, at = 2.4 + (now * 2.6) % GAP, gone = 0; for (let i = 1; i < line.length && n < N; i++) { const p = line[i - 1], q = line[i], l = Math.hypot(q.x - p.x, q.z - p.z); if (l < .01) continue; while (at < gone + l && n < N) { const k = (at - gone) / l, x = p.x + (q.x - p.x) * k, z = p.z + (q.z - p.z) * k, left = Math.hypot(g.x - x, g.z - z); if (left < goal.r * .8) { at = 1e9; break; } const s = Math.min(1, (at - 1.6) / 2, (2.4 + N * GAP - at) / 6); o.position.set(x, floor(x, z) + .07, z); o.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); o.scale.setScalar(Math.max(.001, s)); o.updateMatrix(); m.setMatrixAt(n++, o.matrix); at += GAP; } gone += l; }
    m.count = n; m.instanceMatrix.needsUpdate = true;
  } };
}

// Fireworks over the sea.
class Sparks {
  constructor(scene) { this.scene = scene; this.live = false; }
  build() { const n = this.n = 1100, g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.tint = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.m = new THREE.Points(g, new THREE.PointsMaterial({ size: .42, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.m.frustumCulled = false; this.scene.add(this.m); this.at = 0; }
  start(x, z) { if (!this.m) this.build(); this.x = x; this.z = z; this.live = true; this.m.visible = true; this.wait = .2; }
  stop() { this.live = false; if (this.m) { this.m.visible = false; this.life.fill(0); this.c.fill(0); } }
  update(dt) {
    if (!this.live) return; if ((this.wait -= dt) < 0) { this.wait = .35 + Math.random() * .8; const X = this.x + (Math.random() - .5) * 46, Y = 17 + Math.random() * 13, Z = this.z + Math.random() * 14, col = new THREE.Color().setHSL(Math.random(), .85, .6), n = 120, sp = 6 + Math.random() * 4; sfx.pop(.25); for (let i = 0; i < n; i++) { const k = this.at = (this.at + 1) % this.n, u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = sp * (.82 + Math.random() * .2); this.p.set([X, Y, Z], k * 3); this.v.set([Math.cos(a) * r * s, u * s, Math.sin(a) * r * s], k * 3); this.life[k] = 1.5 + Math.random() * .8; this.tint.set([col.r * 2.4, col.g * 2.4, col.b * 2.4], k * 3); } }
    const drag = Math.exp(-1.5 * dt); for (let k = 0; k < this.n; k++) { if (this.life[k] <= 0) continue; const l = this.life[k] -= dt, i = k * 3; for (let q = 0; q < 3; q++) this.v[i + q] *= drag; this.v[i + 1] -= 2.6 * dt; for (let q = 0; q < 3; q++) this.p[i + q] += this.v[i + q] * dt; const f = Math.max(0, Math.min(1, l * .9)) * (l < .7 ? .55 + Math.random() * .45 : 1); for (let q = 0; q < 3; q++) this.c[i + q] = this.tint[i + q] * f; } this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.color.needsUpdate = true;
  }
}

// Poya lanterns on strings in front of the wadiya.
function lanterns(scene) {
  const g = new THREE.Group(), X = WADIYA.x, Z = WADIYA.z, cols = ['#ff5a4a', '#ffd23f', '#5ad17a', '#4aa8ff', '#ff7ac2', '#fff2d0'], list = [], wire = new Builder(M.plain), ends = [[X - 6.6, 3.1, Z - 4.6], [X - 9.5, 3.5, Z - 13.5], [X + 6.6, 3.1, Z - 4.6], [X + 9.5, 3.5, Z - 13.5]], strings = [[ends[0], ends[1]], [ends[2], ends[3]], [ends[1], ends[3]], [ends[0], ends[2]]];
  const body = new THREE.OctahedronGeometry(.24).toNonIndexed(), tail = new THREE.ConeGeometry(.05, .34, 5, 1, true);
  for (const [a, b] of strings) { const n = Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 1.9); let last = a; for (let i = 1; i <= n; i++) { const k = i / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * .55, a[2] + (b[2] - a[2]) * k]; wire.rod(last, p, .009, '#1c1a18', { m: M.matte }); last = p; if (i === n) continue; const c = cols[(list.length * 5 + i) % 6], q = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5), fog: false }); q.add(new THREE.Mesh(body, m)); for (const [x, z] of [[.17, 0], [-.17, 0], [0, .17], [0, -.17]]) { const t = new THREE.Mesh(tail, m); t.position.set(x, -.2, z); t.rotation.x = Math.PI; q.add(t); } q.position.set(p[0], p[1] - .34, p[2]); g.add(q); list.push(q); } }
  for (const e of [ends[1], ends[3]]) wire.rod([e[0], -.1, e[2]], e, .045, '#6a4a30', { m: M.matte }); const w = new THREE.Mesh(wire.geometry(), gloss); w.castShadow = true; g.add(w); const lamp = new THREE.PointLight('#ffb070', 26, 19, 1.5); lamp.position.set(X, 3.2, Z - 9); g.add(lamp); scene.add(g); g.userData.sway = t => { for (const [i, q] of list.entries()) { q.rotation.z = Math.sin(t * 1.1 + i) * .09; q.rotation.y = t * .3 + i; } }; return g;
}
