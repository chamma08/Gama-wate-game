// Right and wrong: what the village thinks of the player, who saw what, and the police who come, look, run after and arrest.
import * as THREE from 'three';
import { Athlete } from './sport.js';
import { liveFace } from './people.js';
import { Vehicle } from './vehicles.js';
import { Patrol, OFFICER, roadSpot } from './patrol.js';
import { AT, inStation } from './station.js';
import { save, store } from './save.js';
import { count } from './stats.js';
import { CHARGES } from './script.js';
import { LAW as L, HURT, T, rupees } from './text.js';
import { tell } from './talk.js';
import { say, lasts, ready } from './voice.js';
import { gloss } from './builder.js';
import { sfx } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), $ = id => document.getElementById(id);
// What it costs in good name, how many stars, and the fine.
const CRIMES = { punch: [4, 1, 200], cop: [9, 2, 800], steal: [8, 1, 500], jack: [12, 2, 900], rob: [11, 2, 700], shop: [15, 2, 1200], crash: [3, 1, 250], hit: [12, 2, 1000], bank: [20, 3, 3000] }, SUB = { crash: 1, punch: 1 };
export const LEVELS = [-60, -25, 25, 60]; // the borders between the five names the village has for the player
export const level = (k = save.law.k) => LEVELS.filter(n => k >= n).length;

export class Law {
  // o: scene, world, town, people, traffic, me, walker, fleet, damage, story, life, street, popup, deal, voice, seen, open, hour, setHour, alight, leaveCar (get out in a hurry), part, goTo
  constructor(o) { Object.assign(this, o); this.t = 0; this.stars = save.law.stars; this.calls = []; this.men = []; this.vans = []; this.hot = new Set(); this.hide = 0; this.last = { x: 0, z: 0 }; this.spot = 0; this.hold = 0; this.wait = 0; this.word = 0; this.respect = save.respect; this.stage = ''; this.night = 0; this.box = $('wanted'); this.box.replaceChildren(...[0, 1, 2].map(() => { const s = document.createElement('i'); s.textContent = '★'; return s; })); }
  reset() { this.street.clear(); for (const p of this.vans) p.gone(); this.vans = []; this.men = []; this.calls = []; this.hot.clear(); for (const v of [...this.fleet]) if (v.loot) this.scrap(v); this.damage.mendAll(); this.stars = save.law.stars; this.hide = 0; this.last = { x: this.walker.x, z: this.walker.z }; this.respect = save.respect; this.owe = null; if (this.desk) { this.desk.face_.gone(); this.desk.gone(); this.desk = null; } this.show(); this.papers?.fresh(); }

  // ---- a good name and a bad one
  karma(n, quiet) {
    if (!n) return; const was = level(); save.law.k = clamp(Math.round((save.law.k + n) * 10) / 10, -100, 100); const now = level(); this.shift = (this.shift ?? 0) + n; clearTimeout(this.told); if (!quiet) this.told = setTimeout(() => { const s = this.shift; this.shift = 0; if (Math.abs(s) >= 2) this.toast(s); }, 900);
    if (now !== was) setTimeout(() => this.popup(L.now(L.levels[now])), 2600); store();
  }
  toast(n) { const e = $('karma'); e.textContent = `${n > 0 ? '▲' : '▼'} ${n > 0 ? L.good : L.bad}`; e.className = n > 0 ? 'good' : 'bad'; void e.offsetWidth; e.classList.add('on'); }
  // Which side the last chapter would take.
  get side() { return save.law.k < 0 ? 'bad' : 'good'; }
  helped(b, n) { this.forgive(b); this.karma(n === 2 ? 5 : 3); }
  forgive(b) { b.settled = true; for (const c of this.calls) if (c.why === b) this.drop(c.kind); this.calls = this.calls.filter(c => c.why !== b); }
  // Somebody was knocked down. Whoever stops and helps is forgiven. Whoever drives on is not.
  accident(b) { this.karma(-3); if (this.stars) return this.crime('hit', b.a, { who: b }); b.watch = true; }
  ignored(b) { if (b.settled) return; b.settled = true; this.crime('hit', b.a, { who: b, sure: true }); }

  // ---- who saw it
  // at: where. who: the person it was done to, who tells it as well unless they are out cold.
  crime(kind, at, { who = null, sure = false } = {}) {
    const [bad, stars, fine] = CRIMES[kind]; this.karma(-bad); save.law.n++; save.law.fine = Math.min(9000, save.law.fine + fine); if (stars > 1) save.respect = Math.max(0, save.respect - 1); this.respect = save.respect; store(); this.report(kind, at, who, undefined, sure);
  }
  // What was done since the last fine, so that the officer can say it.
  note(kind) { const d = save.law.did; d[kind] = Math.min(99, (d[kind] ?? 0) + 1); }
  drop(kind) { const d = save.law.did; if (d[kind] > 1) d[kind]--; else delete d[kind]; }
  get charges() { return CHARGES.filter(k => save.law.did[k]); }
  report(kind, at, who, wait, sure) {
    this.note(kind); const stars = CRIMES[kind][1], x = at.x, z = at.z; if (kind === 'cop' || [...this.men, ...(this.rounds?.() ?? [])].some(b => hyp(b.a.x - x, b.a.z - z) < 30 && !['fall', 'floored'].includes(b.state))) return this.raise(stars, at);
    const eyes = this.street.near(x, z, 22, c => this.street.sees(c.x, c.z, x, z)); let by = eyes.find(c => c.p.scale.x > .9) ?? null; const able = who && !who.beaten && who.state !== 'floored'; if (!by && !able && !sure) { if (!SUB[kind]) this.popup(L.unseen); return; }
    let caller = null; if (by) { caller = this.street.take(by, 'phone'); caller.for = 5; } this.calls.push({ stars, x, z, why: who, caller, at: this.t + (wait ?? rnd(3.4, 5.6)), kind }); if (caller) setTimeout(() => { if (!caller.gone && caller.state === 'phone') this.street.say(caller, HURT.police); }, 700);
  }
  raise(n, at) { const was = this.stars; this.stars = Math.min(3, was ? n === was ? was + 1 : Math.max(was, n) : n); save.law.stars = this.stars; store(); this.hide = 0; this.last = { x: at.x, z: at.z }; if (this.stars !== was) { this.popup(L.wanted[this.stars - 1]); sfx.siren(.5, true, true); this.wait = was ? .5 : rnd(2, 4); } this.show(); }
  // A new face: another shirt and hat where nobody is looking.
  disguise() { if (this.stars && !this.spotted) { this.cool(L.disguise); } }
  cool(text) { this.stars--; save.law.stars = this.stars; this.hide = 0; store(); this.popup(text ?? (this.stars ? L.cooler : L.lost)); if (!this.stars) { save.law.fine = Math.round(save.law.fine / 2); store(); this.off(); } this.show(); }
  off() { for (const b of this.men) if (!b.gone) { this.street.set(b, 'leave'); } for (const p of this.vans) p.leaving = true; }
  show() { const e = this.box, on = !!this.stars; if (e.hidden === on) e.hidden = !on; e.classList.toggle('cool', on && !this.spotted && this.hide > 1.5); [...e.children].forEach((s, i) => s.classList.toggle('on', i < this.stars)); e.setAttribute('aria-label', L.stars(this.stars)); }

  // ---- vehicles that belong to somebody
  // Do people trust the player with their things?
  trusted(v) { return v.kind !== 'bus' && !this.stars && save.law.k >= 10 && save.respect >= 6; }
  // Take a vehicle from the kerb. With a good name it is lent, otherwise it is theft.
  taking(v) {
    const i = this.fleet.indexOf(v), n = T.vehicle[v.kind]; if (this.trusted(v)) { save.rent.push(i); store(); this.popup(`${L.lent(n)}`); this.voice({ pitch: 1 }, false, HURT.lend, () => new THREE.Vector3(v.x, 2, v.z), false); return; }
    this.hot.add(v); const near = this.street.near(v.x, v.z, 30).length || Math.random() < .55, w = this.walker; this.stealing = { v, near, t: 0 };
  }
  // Pull the driver out of a vehicle that stands in the road, and drive off in it.
  jack(o) {
    const at = this.street.beside(o), look = o.look, args = o.paint, kind = o.kind, x = o.x, z = o.z, h = o.h; for (const v of this.fleet.filter(v => v.loot && v !== this.me.vehicle && !this.papers?.clean.has(v)).slice(0, -1)) this.scrap(v);
    this.traffic.clear(x, z, 1.5); const v = new Vehicle(this.scene, kind, x, z, h, ...args); v.loot = true; this.fleet.push(v); this.hot.add(v); const b = this.street.add(look, at[0], at[1], h - Math.PI / 2, 'owner', 'idle', { brave: o.id % 3 === 0 }); this.street.fall(b, -Math.cos(h), Math.sin(h), 3.6); b.then_ = 1; this.street.say(b, HURT.mine2); this.crime('jack', at, { who: b, sure: true }); this.street.upset(x, z, b); return v;
  }
  scrap(v) { const i = this.fleet.indexOf(v); if (i >= 0) this.fleet.splice(i, 1); v.group.removeFromParent(); this.hot.delete(v); this.damage.mend(v); }
  // Everything that was taken goes back to where it belongs.
  giveBack() { for (const v of [...this.hot]) { if (v.loot) this.scrap(v); else { v.reset(...v.home); this.damage.mend(v); } } this.hot.clear(); }

  // ---- shops
  // The keeper hands over what is in the drawer. Afterwards the shop is closed to the player until it is paid back.
  robShop(i, rich) { const n = Math.round(rnd(26, 70) * (rich ? 1.6 : 1)) * 10; save.bank += n; save.law.shops[i] = n; store(); sfx.pay(); this.popup(L.got(rupees(n))); const b = this.me.body; this.crime('shop', { x: b.x, z: b.z }, { sure: true }); this.street.upset(b.x, b.z, null); }
  // The bank keeps its notes ready in the drawers. Shop number 99 is the bank.
  robBank() { const n = Math.round(rnd(250, 600)) * 10; save.bank += n; save.law.shops[99] = n; store(); sfx.pay(); this.popup(L.got(rupees(n))); const b = this.me.body; this.crime('bank', { x: b.x, z: b.z }, { sure: true }); for (const c of this.calls) if (c.kind === 'bank') c.at = this.t + 1.4; this.street.upset(b.x, b.z, null); }
  owes(i) { return Math.round((save.law.shops[i] ?? 0) * 1.5 / 10) * 10; }
  repay(i) { const n = this.owes(i); if (save.bank < n) return false; save.bank -= n; delete save.law.shops[i]; store(); sfx.pay(); this.karma(9); return true; }

  // ---- every step
  tick(dt, playing) {
    this.t += dt; const b = this.me.body, free = this.open() && !this.story.busy; if (save.respect !== this.respect) { if (save.respect > this.respect) this.karma((save.respect - this.respect) * 1.4); this.respect = save.respect; }
    this.turn(); this.station(dt, b, free); if (this.story.busy) { if (this.men.length || this.vans.length) this.clear(); return; }
    if (this.owe && playing && !this.busy) return this.judge();
    if (this.stealing) { const s = this.stealing; s.t += dt; if (this.me.vehicle === s.v) { this.stealing = null; if (s.near) { const v = s.v, h = v.h + rnd(2, 4); let x = v.x, z = v.z; for (let k = 0; k < 8; k++) { const q = h + k, X = v.x + Math.sin(q) * 7, Z = v.z + Math.cos(q) * 7; if (this.town.surface(X, Z) && this.street.sees(X, Z, v.x, v.z)) { x = X; z = Z; break; } } const o = this.street.owner(this.traffic.cars[(this.fleet.indexOf(v) * 5 + 3) % this.traffic.cars.length].look, x, z, Math.atan2(v.x - x, v.z - z), HURT.mine, false); this.crime('steal', v, { who: o, sure: true }); } else { this.karma(-6); this.note('steal'); save.law.fine += 500; this.popup(L.unseen); } } else if (s.t > 9) { this.hot.delete(s.v); this.stealing = null; } }
    for (const q of this.street.list) if (q.watch && !q.settled && q.t > 1) { const d = hyp(q.a.x - b.x, q.a.z - b.z); if (q.helped) { q.watch = false; } else if (d > 32) { q.watch = false; this.ignored(q); } }
    this.calls = this.calls.filter(c => { if (c.caller && (c.caller.gone || !['phone', 'limpless'].includes(c.caller.state))) return !!(c.caller = null) || (c.why && !c.why.beaten && !c.why.gone); if (this.t < c.at) return true; if (c.caller && !c.caller.gone) this.street.set(c.caller, 'limpless'); this.raise(c.stars, c); return false; });
    // A stolen vehicle is recognised when the police see it.
    if (!this.stars) this.known(dt, b);
    if (!this.stars) { for (const p of this.vans) this.drive(p, dt, b); return; }
    this.spotted = this.watching(b); if (this.spotted) { this.hide = 0; this.last = { x: b.x, z: b.z }; } else { this.hide += dt; if (this.hide > 13 + 6 * this.stars) this.cool(); } this.show(); if (!this.stars) return;
    if ((this.wait -= dt) <= 0) { this.wait = 4; this.send(b); } for (const p of this.vans) this.drive(p, dt, b); if (this.spotted && this.t > this.word) { const m = this.men.filter(q => q.state === 'chase').sort((p, q) => hyp(p.a.x - b.x, p.a.z - b.z) - hyp(q.a.x - b.x, q.a.z - b.z))[0]; this.word = this.t + rnd(5, 8); if (m && hyp(m.a.x - b.x, m.a.z - b.z) < 26) this.street.say(m, this.me.vehicle ? HURT.pullOver : Math.random() < .5 ? HURT.halt : HURT.stay); }
  }
  // Officers on their way home and the one at the station look twice at a vehicle that is missing from somebody's yard. Now and then a van comes past for no other reason. New paint helps.
  known(dt, b) {
    const v = this.me.vehicle; if (!v || !this.hot.has(v) || this.stealing || this.calls.length) { this.look = 0; return; }
    if (Math.abs(v.speed) > 3 && (this.beat = (this.beat ?? 45) - dt) < 0 && !this.vans.length) { this.beat = rnd(60, 95); const p = new Patrol(this.scene, this.world, 'police', 2); p.put(...roadSpot(b, 62, 120, this.seen, this.taken)); p.leaving = true; p.t = 0; p.round = 26; p.home = { x: b.x, z: b.z }; p.bang = what => { if (hyp(v.x - p.v.x, v.z - p.v.z) < 5) sfx.crash(); }; this.vans.push(p); }
    for (const p of this.vans) if (p.round) { p.round -= dt; if (p.round > 0) p.home = { x: b.x, z: b.z }; else { p.round = 0; p.home = { x: -44, z: 22 }; } }
    this.look = this.eyes(b, 30) ? (this.look ?? 0) + dt : Math.max(0, (this.look ?? 0) - dt); if (this.look < 2) return; this.look = 0; for (const p of this.vans) { p.leaving = false; p.home = null; p.round = 0; } this.raise(1, b); this.popup(this.papers?.words().known ?? L.wanted[0]);
  }
  // Is anybody from the police near enough to see this place, whatever they are doing?
  eyes(b, r) { return [...[...this.men, ...(this.rounds?.() ?? [])].filter(m => !m.gone && !['fall', 'floored'].includes(m.state)).map(m => m.a), ...this.vans.map(p => p.v), ...(this.desk ? [this.desk] : [])].some(o => hyp(o.x - b.x, o.z - b.z) < r && this.street.sees(o.x, o.z, b.x, b.z)); }
  // Nobody looks for this vehicle or for the player any more.
  forget(v) { this.hot.delete(v); this.calls = []; this.stealing = null; this.look = 0; if (this.stars) { this.stars = 1; this.cool(this.papers?.words().free); } }
  clear() { for (const m of this.men) if (!m.gone) this.street.drop(m); this.men = []; for (const p of this.vans) p.gone(); this.vans = []; }
  watching(b) { const y = this.me.vehicle ? 58 : 44; return this.men.some(m => !m.gone && !['fall', 'floored'].includes(m.state) && hyp(m.a.x - b.x, m.a.z - b.z) < y && this.street.sees(m.a.x, m.a.z, b.x, b.z)) || this.vans.some(p => !p.leaving && hyp(p.v.x - b.x, p.v.z - b.z) < y && this.street.sees(p.v.x, p.v.z, b.x, b.z)); }
  taken = (x, z) => this.vans.some(p => hyp(p.v.x - x, p.v.z - z) < 16);
  // More stars, more of them. The first one often comes on foot.
  send(b) {
    this.men = this.men.filter(m => !m.gone); const want = [0, 0, 1, 2][this.stars], feet = [0, 2, 1, 1][this.stars], on = this.vans.filter(p => !p.leaving); if (on.length < want || this.stars === 1 && this.me.vehicle && !on.length) { const p = this.vans.find(p => p.leaving); if (p) p.leaving = false; else { const s = roadSpot(this.last, 48, 100, this.seen, this.taken), q = new Patrol(this.scene, this.world, 'police', 2); q.put(...s); q.bang = (power, what, i) => { if (what === 'parked' || what?.lane) sfx.crash(); if (this.me.vehicle && hyp(this.me.vehicle.x - q.v.x, this.me.vehicle.z - q.v.z) < 5) { this.damage.hit(this.me.vehicle, power, i.nx * -1, i.nz * -1); } }; this.vans.push(q); } }
    const walking = this.men.filter(m => !m.van); if (walking.length < feet && this.men.length < 4) { const s = roadSpot(this.last, 26, 62, this.seen); this.man(s[0], s[1], s[2]); }
  }
  man(x, z, h, van) { const m = this.street.add(OFFICER(this.men.length), x, z, h, 'police', 'chase', { hp: 46, van, brave: true }); this.belt(m.a.p); this.men.push(m); return m; }
  // An officer on foot who only comes to take a thief away.
  officer(x, z, h) { const m = this.street.add(OFFICER(Math.floor(Math.random() * 4)), x, z, h, 'guard', 'come', { hp: 46 }); this.belt(m.a.p); return m; }
  belt(p) { if (p.userData.belt) return; const g = this.beltShape ??= new THREE.CylinderGeometry(.165, .17, .055, 18, 1, true), m = new THREE.Mesh(g, this.leather ??= new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: .5, side: THREE.DoubleSide })); m.scale.set(1, 1, .74); m.position.y = .06; p.userData.hips.add(m); p.userData.belt = m; }
  // One van: come, follow, stop when the player stops, let the others out.
  drive(p, dt, b) {
    const v = p.v, car = this.me.vehicle, to = this.spotted ? b : this.last, d = hyp(to.x - v.x, to.z - v.z), out = this.men.filter(m => m.van === p && !m.gone); p.siren = !p.leaving; if (p.leaving) { p.tick(dt, p.home ??= { x: -44, z: 22 }, { top: 10, mates: this.vans, halt: out.length > 0 && p.t % 20 < 12 }); if (!(p.round > 0) && hyp(v.x - b.x, v.z - b.z) > 70 && !this.seen(v.x, v.z) || p.t > 400) { for (const m of out) this.street.drop(m); p.gone(); this.vans.splice(this.vans.indexOf(p), 1); } return; } p.wail(b);
    const slow = Math.abs(b.speed ?? 0) < 3.4, end = (p.queued || p.path && p.left < 8 && Math.abs(v.speed) < 1) && d < 34 && (!car || slow), close = d < (car ? 9 : 12) || end, halt = out.length > 0 || end /* no nearer by road: on foot from here */ || close && (!car || slow) && this.spotted || !this.spotted && d < 9; const ahead = car && d < 26 && (to.x - v.x) * Math.sin(v.h) + (to.z - v.z) * Math.cos(v.h) > 0 && this.street.sees(v.x, v.z, to.x, to.z);
    p.tick(dt, to, { top: car ? clamp(Math.abs(b.speed) + 3, 11, 23) : 15, direct: !!ahead, halt, traffic: this.traffic, mates: this.vans, near: car ? 3.5 : 6 });
    if (halt && Math.abs(v.speed) < 1.6 && p.crew > 0 && (close || !this.spotted)) { p.crew--; const s = Math.sin(v.h), c = Math.cos(v.h), q = p.crew ? -1 : 1; this.man(v.x + c * q * 1.6 + s * .6, v.z - s * q * 1.6 + c * .6, v.h, p); sfx.open?.(); }
  }
  // What the officers do. Returns true when they decided for themselves.
  think(b, dt, pb, d) {
    if (b.state === 'phone') { const a = b.a; a.stop(); a.rest = 'phone'; if (d < 16) a.face = Math.atan2(pb.x - a.x, pb.z - a.z); if (b.t > (b.for ?? 5) + 1) this.street.set(b, 'limpless'); return true; }
    if (b.role !== 'police') return false; const a = b.a, S = this.street;
    if (b.state === 'leave') { const p = b.van; if (p && !p.isGone) { S.walk(b, p.v.x, p.v.z, 2.4, dt); if (hyp(p.v.x - a.x, p.v.z - a.z) < 2.2) { p.crew++; S.drop(b); } } else { S.away(b, pb.x, pb.z, 1.6, dt); if (d > 50 && !this.seen(a.x, a.z)) S.drop(b); } if (b.t > 40) S.drop(b); return true; }
    if (b.state !== 'chase') return false; if (!this.stars) { S.set(b, 'leave'); return true; } const car = this.me.vehicle, w = this.walker;
    // The player drives away: back to the van.
    if (b.van && car && d > 20 && Math.abs(car.speed) > 3) { const v = b.van.v; S.walk(b, v.x, v.z, 5.2, dt); if (hyp(v.x - a.x, v.z - a.z) < 2.3) { b.van.crew++; S.drop(b); sfx.door(); } return true; } if (!b.van && d > 85) { S.drop(b); return true; }
    const to = this.spotted ? pb : b.look2 && b.t < b.look2.till ? b.look2 : this.last; if (!this.spotted && hyp(to.x - a.x, to.z - a.z) < 2.5) { a.stop(); a.rest = Math.floor(this.t) % 3 ? 'hips' : 'idle'; if (!b.said || this.t > b.said) { b.said = this.t + 14; S.say(b, HURT.where); } b.look2 = { x: this.last.x + rnd(-14, 14), z: this.last.z + rnd(-14, 14), till: b.t + 6 }; return true; }
    const reach = car ? car.r + 1.35 : 1.15; if (d > reach) S.walk(b, to.x, to.z, d > 3 ? 5.05 : 4.2, dt); else a.stop(); if (d < 5) a.face = Math.atan2(pb.x - a.x, pb.z - a.z);
    const got = d < reach + .15 && !S.low && !w.air && (car ? Math.abs(car.speed) < 1.6 : w.speed < 4.4) && !S.swing; if (got) { this.hold += dt; a.rest = 'yield'; if (this.hold > (car ? .7 : .4)) this.arrest(b); } else if (d < reach + .15 && S.low && S.low.t > .6) this.arrest(b); else this.hold = Math.max(0, this.hold - dt * .4); if (d >= reach + .15) a.rest = 'idle'; return true;
  }

  // ---- caught
  async arrest(b) {
    if (this.busy) return; count('arrested', { stars: this.stars }); this.busy = true; this.hold = 0; this.owe = { fine: Math.max(200, Math.round(save.law.fine / 50) * 50), stars: this.stars }; save.law.jailed++; const x = this.walker.x, z = this.walker.z, v = this.me.vehicle; if (v) this.alight(); S: { const w = this.walker, k = b.a; this.clear(); this.street.clear(); this.calls = []; this.stars = save.law.stars = 0; store(); this.show();
      await this.story.playScene(async s => {
        s.preload('caught'); s.preload('charge'); s.toFilm(); s.quick = false; s.focus = { x: w.x, z: w.z }; const h = Math.atan2(k.x - w.x, k.z - w.z), sn = Math.sin(h), cs = Math.cos(h); const hero = s.place('hero', w.x, w.z, h), p = s.place('police', w.x + sn * 1.35, w.z + cs * 1.35, h + Math.PI); hero.rest = 'yield'; s.person('police'); this.belt(p.p); hero.rest = 'yield'; await s.shot([w.x + cs * 3 + sn * .7, 1.7 + hero.y, w.z - sn * 3 + cs * .7], [w.x + sn * .6, 1.25 + hero.y, w.z + cs * .6], { to: [w.x + cs * 2.6 + sn * .7, 1.6 + hero.y, w.z - sn * 2.6 + cs * .7], fov: 44, time: 1 }); hero.rest = 'yield'; await s.talk('caught', { wide: 'keep' });
        this.giveBack(); await s.fade(true); s.dismissAll(); s.quick = false; const [gx, gz, gh] = AT.guest, [ox, oz, oh] = AT.officer; if (this.desk) this.desk.p.visible = false; s.place('hero', gx, gz, gh); this.belt(s.place('police', ox, oz, oh).p); s.focus = { x: gx, z: gz }; s.fade(false); await s.shot([-45.3, 2.1, 10.9], [-41.7, 1.2, 7.7], { to: [-44.6, 1.9, 10.4], fov: 46, time: 1.8 }); await s.talk('station', { wide: 1 }); for (const k of this.charges.slice(0, 3)) { const i = CHARGES.indexOf(k); await s.talk('charge', { from: i, to: i + 1, wide: 'keep' }); } s.dismissAll(); if (this.desk) this.desk.p.visible = true; s.toPlay(gx, gz, gh);
      }); } this.busy = false;
  }
  // Four ways out: pay, wait, offer money under the table, or have a friend speak for you.
  judge() {
    const o = this.owe, day = save.day, friend = save.law.k > 10 && save.respect >= 10 && save.law.vouch < day; const did = this.charges; this.deal({ title: L.court, tag: did.length ? '' : L.levels[level()], text: (did.length ? `${L.did}\n${did.map(k => `• ${L.charge[k]}${save.law.did[k] > 1 ? `, ${L.times(save.law.did[k])}` : ''}`).join('\n')}\n\n` : '') + L.courtText(rupees(o.fine)), note: L.cash(rupees(save.bank)), buttons: [
      [L.payFine(rupees(o.fine)), () => { save.bank -= o.fine; sfx.pay(); this.done(o); this.across('fined'); }, save.bank < o.fine], [L.stay, () => { this.done(o); this.cell(); }], [L.bribe(rupees(Math.round(o.fine / 2))), () => this.bribe(o), save.bank < o.fine / 2 || o.tried], ...(friend ? [[L.vouch, () => { save.law.vouch = day + 3; this.done(o); this.across('vouched'); }]] : [])] });
  }
  done() { this.owe = null; save.law.fine = 0; save.law.did = {}; store(); }
  bribe(o) { const n = Math.round(o.fine / 2); if (Math.random() < .45) { save.bank -= n; this.karma(-4); this.done(o); this.across('bribed'); } else { o.tried = true; o.fine = Math.round(o.fine * 1.5 / 50) * 50; this.karma(-3); this.across('refused', true); } }
  // The officer says one thing across the desk.
  async across(key, again) { await this.story.playScene(async s => { s.toFilm(); s.preload(key); s.quick = false; const [gx, gz, gh] = AT.guest, [ox, oz, oh] = AT.officer; if (this.desk) this.desk.p.visible = false; s.place('hero', gx, gz, gh); this.belt(s.place('police', ox, oz, oh).p); s.focus = { x: gx, z: gz }; s.cam = null; s.shot([-43.2, 1.7, 9.4], [-41.5, 1.45, 6.6], { fov: 40, time: 2 }); await s.talk(key, { wide: 'keep' }); await s.fade(true); s.dismissAll(); if (this.desk) this.desk.p.visible = true; again ? s.toPlay(gx, gz, gh) : s.toPlay(...AT.out); await s.fade(false); }); }
  async cell() {
    const R = this.room; await this.story.playScene(async s => { await s.open('cell', AT.cell[0], AT.cell[1]); s.unride(); s.dismissAll(); if (this.desk) this.desk.p.visible = false;
      try { await R.night(s, (x, z, h) => { const a = s.place('police', x, z, h); a.shown = true; this.belt(a.p); return a; }); await s.fade(true); s.quick = false; s.dismiss('police'); await s.card(L.morning, 1.9); this.setHour(6.4, true); save.energy = Math.max(35, save.energy - 20); save.water = Math.max(40, save.water - 20); store(); await R.morning(s); await s.fade(true); } finally { R.show(false); }
      s.place('hero', -44.2, 9.6, 0).shown = true; s.place('police', -42.9, 9.4, -.8).shown = true; s.fade(false); s.shot([-46.4, 1.7, 12.6], [-43.6, 1.35, 9.4], { to: [-46, 1.65, 12.2], fov: 42, time: 3 }); await s.talk('released', { wide: 'keep' }); await s.fade(true); s.dismissAll(); if (this.desk) this.desk.p.visible = true; s.toPlay(...AT.out); await s.fade(false); });
  }

  // ---- the officer at the desk, day and night
  station(dt, b, free) {
    const [x, z, h] = AT.officer, d = hyp(x - b.x, z - b.z); if (d < 46 && !this.desk) { const a = this.desk = new Athlete({ ...OFFICER(3), fine: true, cap: undefined }, this.scene); this.belt(a.p); a.face_ = liveFace(a.p, gloss); a.key = 'desk'; a.host = this; a.gap = 2.15; a.floor = .185; a.put(x, z, h); a.home = h; } const a = this.desk; if (!a) return; if (d > 58) { a.face_.gone(); a.gone(); this.desk = null; return; }
    a.face = d < 6 ? Math.atan2(b.x - a.x, b.z - a.z) : a.home; if (this.talking) a.rest = a.until > this.t ? 'talk' : 'idle'; this.story.live_.call({ t: this.t }, a, dt); a.update(dt);
    if (free && this.stars && inStation(b.x, b.z) && !this.me.vehicle && d < 5 && !this.busy) this.arrest({ a });
  }
  near(w) { const a = this.desk; return a && !this.stars && hyp(a.x - w.x, a.z - w.z) < 2.7 ? a : null; }
  title() { return L.who.police; }
  greet(a) { this.talking = a; ready([HURT.quiet, HURT.ask, HURT.well], 'm'); this.speak(a, level() > 2 ? HURT.quiet : HURT.ask); }
  speak(a, t) { tell(t); say(t, 'police', 1); a.until = this.t + lasts(t); }
  gone() { this.talking = null; }
  menu() { const l = []; if (this.street.carry) l.push(['purse', L.handIn]); if (save.law.fine > 0) l.push(['own', L.ownUp(rupees(this.debt())), save.bank < this.debt()]); l.push(['duty', L.duty, this.onDuty()], ['bye', L.act.bye]); return l; }
  debt() { return Math.max(100, Math.round(save.law.fine / 50) * 50); }
  onDuty() { return !!this.street.thief || !!this.street.amb || !!this.street.pick?.on; }
  answer(a, id) {
    if (id === 'bye') return 'bye'; if (id === 'purse') { this.street.carry = 0; save.respect += 1; save.bank += 100; store(); this.respect = save.respect; this.karma(8); sfx.pay(); this.popup(L.handed(rupees(100))); this.speak(a, HURT.well); return 'give'; }
    if (id === 'own') { const n = this.debt(); if (save.bank < n) return; save.bank -= n; save.law.fine = 0; save.law.did = {}; store(); sfx.pay(); this.karma(5); this.speak(a, HURT.payGo); return 'give'; } if (id === 'duty') { this.speak(a, HURT.well); this.street.next = 6; this.street.turn = false; this.popup(L.patrol); return 'bye'; }
  }
  // The last chapter opens again when the player has become somebody else since.
  turn() { const E = save.law; if (!E.end || this.story.busy || !this.story.over) return; if (E.end === 'bad' && E.k >= 25 || E.end === 'good' && E.k <= -35) { E.end = ''; save.story--; store(); this.popup(L.again); this.story.panel(); } }
}
