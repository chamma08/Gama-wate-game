// The shops of the village: who stands behind the counter, when the shutters go up, and what can be bought or done there.
import * as THREE from 'three';
import { Builder, M, gloss, paint, shared, random } from './builder.js';
import { Athlete } from './sport.js';
import { liveFace } from './people.js';
import { anybody, SKINS, CLOTH } from './looks.js';
import { tell } from './talk.js';
import { say, lasts, ready } from './voice.js';
import { BONDS } from './script.js';
import { SHOP as S, BAG, PALS, LAW, HURT, rupees } from './text.js';
import { save, store } from './save.js';
import { CROPS, stash, worth, empty } from './farm.js';
import { PLACES, WADIYA } from './town.js';
import { sfx } from './audio.js';
import { ITEM, GEAR, keeps } from './bag.js';

const $ = id => document.getElementById(id), HOURS = { kottu: [9, 26], post: [8, 17], garage: [0, 24], pharmacy: [7, 23], bakery: [5, 21] }, HALF = [6, 22];
// Presents for the friends, for the bag. Dearer when bought in a hurry while talking to them.
const GIVE = { sweets: 120, flowers: 90, book: 200, bracelet: 600, cloth: 300 }, OTHER = { massage: 100, call: 50, compost: 150, paper: 40, donate: 500 };
const SELLS = { grocery: ['biscuit', 'soda', 'water', '+sweets', 'light', 'work'], bakery: ['bun', 'cake', 'work'], post: ['parcel'], tailor: ['try', '+cloth'], rice: ['packet', 'juice', 'work'], phone: ['call', 'work'], salon: ['hair', 'massage'], kottu: ['kottu', 'cheese', 'water'], pharmacy: ['syrup', 'balm'], hardware: ['light', 'compost'], veg: ['sell', 'fruit', 'work'], books: ['paper', '+book', 'donate'], gifts: ['+flowers', '+bracelet'], garage: ['fix'] };
const VOICE = { grocery: 'silva', bakery: 'aunty', post: 'office', tailor: 'street2', rice: 'lady2', phone: 'kavindu', salon: 'chaminda', kottu: 'bandu', pharmacy: 'nurse', hardware: 'baas', veg: 'lady1', books: 'street1', gifts: 'bride', garage: 'baas' }, WOMEN = ['bakery', 'rice', 'pharmacy', 'veg', 'gifts'];
const voice = who => ['lady1', 'lady2'].includes(who) ? { female: true, key: who } : ['street1', 'street2'].includes(who) ? { female: false, key: who } : who;
const TOP = { grocery: '#e9e2d0', bakery: '#f3f1ea', post: '#a9b8c4', tailor: '#7a3a5a', rice: '#b3541e', phone: '#23262b', salon: '#10766c', kottu: '#f3f1ea', pharmacy: '#f6f8f8', hardware: '#7a6a3a', veg: '#4f8a55', books: '#5a6a8a', gifts: '#c2568a', garage: '#2f4a6f' }, WAGE = 30, TIP = 15, SERVED = 5, TIRES = 12;

// Somebody behind the counter. The same shop always has the same person.
function keeper(f) {
  const r = random(900 + f.i * 37), w = WOMEN.includes(f.type), old = r() < .35, any = l => l[Math.floor(r() * l.length)], l = { skin: SKINS[1 + Math.floor(r() * 4)], top: f.i % 3 && !['pharmacy', 'garage', 'post'].includes(f.type) ? CLOTH[(f.i * 5 + 2) % 11] : TOP[f.type], bottom: any(['#2f3a4b', '#23262b', '#5a4a3a', '#35403a', '#6b2a2a']), hair: old ? any(['#77736e', '#a9a49a']) : any(['#13100e', '#1c1410', '#2e1d14']), fine: true, shoes: '#2a2420' };
  if (w) { l.female = true; l.style = any(['bun', 'plait', 'pony', 'loose']); if (f.type !== 'pharmacy' && r() < .7) { l.skirt = true; l.sash = l.bottom; } } else { l.style = any(['short', 'crop', 'curly', 'short']); const k = r(); if (k < .45) l.moustache = true; else if (k < .6) { l.beard = 'full'; l.moustache = true; } else if (k < .75) l.beard = 'stubble'; if (f.type === 'kottu' || f.type === 'garage') l.cap = any(CLOTH); }
  if (['post', 'pharmacy', 'books'].includes(f.type) || r() < .15) l.glasses = 'clear'; return l;
}

export class Shops {
  // o: scene, town, me, story, life, weather, popup, hour, open, meet, again (show the answers once more), part, look, fix, goTo, bubble
  constructor(o) {
    Object.assign(this, o); this.t = 0; this.here = {}; this.queue = []; this.sub = ''; this.job = null; this.made = 0; const F = this.fronts = o.town.fronts;
    // One shutter for every shop, drawn together.
    const b = new Builder(M.plain); for (let k = 0; k < 24; k++) b.box(0, -(k + 1) / 24, k % 2 ? .012 : 0, 5.44, 1 / 24, .03, k % 2 ? '#a9b1b5' : '#98a1a6', { shade: .25 }); b.box(0, -1, .02, 5.44, .035, .05, '#6f777b'); this.blinds = new THREE.InstancedMesh(b.geometry(), paint, F.length); this.blinds.receiveShadow = true; this.blinds.frustumCulled = false; const tint = ['#ffffff', '#c9d8e2', '#cfe0c8', '#e8d8b8', '#dcc4bc']; F.forEach((f, i) => { this.blinds.setColorAt(i, new THREE.Color(tint[f.i * 7 % 5])); f.down = -1; }); o.scene.add(this.blinds);
    this.lamp = new THREE.PointLight('#ffd9a0', 0, 9, 1.4); this.lamp.position.set(0, -20, 0); this.far = matchMedia('(pointer: coarse)').matches ? 62 : 95; if (this.far > 62) o.scene.add(this.lamp); // one light less to work out on a phone
    for (const f of F) if (!f.shut && f.type !== 'garage') o.town.spots.push({ kind: 'store', x: f.x, z: f.z, r: 1.9, label: () => this.isOpen(f) ? S.enter(S.types[f.type]) : S.until(this.hours(f)[0]), use: () => this.visit(f), name: () => S.types[f.type], eats: () => ['grocery', 'bakery', 'rice', 'kottu', 'veg'].includes(f.type) && this.isOpen(f) }); this.roll(true);
  }
  hours(f) { return HOURS[f.type] ?? HALF; }
  isOpen(f, h = this.hour()) { if (f.shut) return false; const [a, b] = this.hours(f); return h >= a && h < b || h + 24 < b; }
  // Shutters glide to where they belong. Only those that move are written again.
  roll(now, dt = 0) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(); let any = false; for (const f of this.fronts) { const to = this.isOpen(f) ? .02 : 1; if (f.down === to) continue; f.down = now || f.down < 0 ? to : to > f.down ? Math.min(to, f.down + dt * .4) : Math.max(to, f.down - dt * .4); any = true; this.blinds.setMatrixAt(f.i, m.compose(p.set(f.cx + 3.97 * f.sn, .16 + 2.47, f.cz + 3.97 * f.cs), q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, f.turn), s.set(1, 2.44 * f.down, 1))); } if (any) this.blinds.instanceMatrix.needsUpdate = true; }
  person(f) { const a = this.here[f.i] = new Athlete(keeper(f), this.scene); a.face_ = liveFace(a.p, gloss); a.key = f.i; a.host = this; a.front = f; a.gap = 2.25; a.floor = .19; const x = f.type === 'salon' ? 0 : ['tailor', 'garage'].includes(f.type) ? .55 : 0, z = f.type === 'salon' ? 3 : 2.5; a.put(f.cx + x * f.cs + z * f.sn, f.cz - x * f.sn + z * f.cs, f.turn); a.home = f.turn; return a; }
  say(who, l) { const t = l[0]; tell(t); say(t, voice(who), 1); return Math.max(1.5, lasts(t) + .25); }
  later(s, run) { this.queue.push({ at: this.t + s, run }); }

  tick(dt, playing) {
    this.t += dt; const b = this.me.body, film = this.story.busy && this.playingFilm(), free = this.open(); this.roll(false, dt); while (this.queue.length && this.t > this.queue[0].at) this.queue.shift().run(); let near = null, best = 26;
    for (const f of this.fronts) {
      const d = Math.hypot(f.cx - b.x, f.cz - b.z); f.inside.visible = f.i % 5 ? f.inside.visible || d < this.far : d < this.far; if (f.shut) continue; const on = this.isOpen(f), want = on && d < 40 && !(film && f.type === 'garage'); let a = this.here[f.i]; if (on && d < best) { best = d; near = f; }
      if (want && !a && this.t > this.made) { this.made = this.t + .3; a = this.person(f); } if (a && (d > 48 || !want && d > 14 || !on && this.talking !== a)) { a.face_.gone(); a.gone(); delete this.here[f.i]; continue; } if (!a) continue;
      const D = Math.hypot(a.x - b.x, a.z - b.z), front = (b.x - f.cx) * f.sn + (b.z - f.cz) * f.cs > 3.9; a.face = D < 8 && front && !a.busy ? Math.atan2(b.x - a.x, b.z - a.z) : a.home; if (this.talking === a) a.rest = a.until > this.t ? 'talk' : 'idle'; else a.rest = a.stop_ > this.t ? 'wave' : 'idle'; if (a.scared > this.t) a.rest = 'yield';
      // A call to those who walk by, and the ring of the kottu blades.
      if (playing && free && !film && !this.me.vehicle && front && D < 6.5 && D > 3 && !this.law.stars && !this.law.owes(f.i) && this.t > (a.called ?? 0) && this.t > (this.quiet ?? 0)) { a.called = this.t + 80; this.quiet = this.t + 14; a.stop_ = this.t + 1.7; const l = BONDS[`shop_${f.type}`].hello; ready([l[0]], WOMEN.includes(f.type) ? 'f' : 'm'); a.until = this.t + lasts(l[0]); say(l[0], voice(VOICE[f.type]), .6); this.bubble(a, l[0]); }
      if (f.type === 'kottu') { if (!a.act && D < 22 && this.talking !== a && this.t % 13 < 5) a.play('chop', { rate: 2.2 }); if (a.act && D < 20) { const n = Math.floor(this.t * 5.5); if (n !== a.beat && n % 8 < 6) { a.beat = n; sfx.clack(1500 * Math.max(.1, 1 - D / 20)); } } }
      if (D < 32) { this.story.live_.call({ t: this.t }, a, dt); a.update(dt); }
    }
    const L = this.lamp, k = shared.night.value; if (near) L.position.set(near.cx + 3.2 * near.sn, 2.35, near.cz + 3.2 * near.cs); L.intensity = near ? k * 3.6 * Math.min(1, (26 - best) / 6) : 0;
    if (this.guest) this.guest.update(dt); if (this.job && playing) this.carry(dt, b);
  }
  playingFilm() { return document.body.dataset.screen === 'film'; }

  visit(f) { if (!this.isOpen(f)) { sfx.clack(900); return this.popup(S.shut(S.types[f.type], this.hours(f)[0])); } this.meet(this.here[f.i] ?? this.person(f)); }

  // ---- the talk box
  title(k) { return S.types[this.fronts[k].type]; }
  greet(a) { const k = a.front.type, B = BONDS[`shop_${k}`]; this.talking = a; this.sub = ''; this.work = null; this.queue = []; ready(Object.values(B).map(l => l[0]), WOMEN.includes(k) ? 'f' : 'm'); this.speak(a, this.law.owes(a.front.i) ? [HURT.banned] : k === 'post' && this.sent() >= 3 && !this.job ? B.over : B.hello); }
  speak(a, l) { $('askName').textContent = this.title(a.key); const s = this.say(VOICE[a.front.type], l); a.until = this.t + s; return s; }
  gone() { if (this.work?.got) { save.bank += this.work.got; store(); this.popup(S.earned(rupees(this.work.got))); } this.talking = null; this.work = null; this.queue = []; this.leave(); }
  leave() { if (this.guest) { this.guest.gone(); this.guest = null; } }
  day() { const m = save.mart; if (m.day !== save.day) Object.assign(m, { day: save.day, sent: 0, gave: 0 }); return m; }
  sent() { return this.day().sent; }
  menu(a) {
    const i = a.front.i, owes = this.law.owes(i); if (owes) return [['amends', LAW.amends(rupees(owes)), save.bank < owes], ['bye', S.bye]];
    const type = a.front.type; if (this.work) return this.work.list.map(k => [`pick:${k}`, S.goods[k]]); const poor = n => save.bank < n, l = []; if (this.sub) { const k = this.sub, c = ITEM[k][0]; return [[`now:${k}`, PALS.give(BAG.now[['water', 'soda', 'juice', 'syrup'].includes(k) ? 'sip' : k === 'balm' ? 'rub' : 'eat'], rupees(c)), poor(c)], [`keep:${k}`, PALS.give(BAG.keep, rupees(c)), poor(c) || !this.bag.room()], [`more:${k}`, BAG.three(rupees(c * 3)), poor(c * 3) || !this.bag.room(3)], ['back', BAG.back]]; }
    for (const k of SELLS[type]) {
      if (ITEM[k]) l.push([k, PALS.give(S.goods[k], rupees(ITEM[k][0])), poor(ITEM[k][0])]); else if (k[0] === '+') { const g = k.slice(1); l.push([k, PALS.give(S.present(PALS.gifts[g]), rupees(GIVE[g])), poor(GIVE[g])]); }
      else if (k === 'light') { const g = this.bag.n('torch') ? 'cells' : 'torch'; l.push([g, PALS.give(BAG.names[g], rupees(GEAR[g])), poor(GEAR[g]) || !this.bag.room()]); }
      else if (k === 'work') l.push([k, type === 'phone' ? S.mend : S.work, save.energy < TIRES]); else if (k === 'sell') l.push([k, worth() ? PALS.sell(rupees(worth())) : S.nothing, !worth()]); else if (k === 'parcel') l.push(this.job ? ['where', S.where(this.job.name)] : [k, S.parcel(this.sent()), this.sent() >= 3]);
      else if (k === 'compost') l.push([k, PALS.give(S.compost, rupees(150)), poor(150) || !save.beds.some(s => s && s.g < CROPS[s.k].h)]); else if (k === 'donate') l.push([k, this.day().gave ? S.donated : PALS.give(S.donate, rupees(500)), poor(500) || !!this.day().gave]); else l.push([k, OTHER[k] ? PALS.give(S[k], rupees(OTHER[k])) : S[k], OTHER[k] ? poor(OTHER[k]) : false]);
    }
    if (!this.story.busy && !this.law.stars) l.push(['rob', LAW.rob]); l.push(['bye', S.bye]); return l;
  }
  pay(n) { if (save.bank < n) { this.popup(S.poor); return false; } save.bank -= n; store(); sfx.pay(); return true; }
  feed(e = 0, h = 0, w = 0) { save.water = Math.min(100, save.water + w); save.energy = Math.min(100, save.energy + e); save.health = Math.min(100, save.health + h); store(); return [e && S.energy(e), w && S.water(w), h && S.health(h)].filter(Boolean).join(' · '); }
  answer(a, id) {
    if (id === 'rob') { this.speak(a, [HURT.till]); a.rest = 'yield'; a.scared = this.t + 6; this.later(1.5, () => { this.law.robShop(a.front.i, ['grocery', 'pharmacy', 'garage', 'hardware'].includes(a.front.type)); this.part(); }); return 'wait'; } if (id === 'amends') { if (this.law.repay(a.front.i)) this.speak(a, [HURT.square]); return 'give'; }
    const type = a.front.type, B = BONDS[`shop_${type}`]; if (id.startsWith('pick:')) return this.hand(a, id.slice(5));
    if (id === 'back') { this.sub = ''; return; } if (GEAR[id]) { if (!this.bag.room()) return this.popup(BAG.full); if (!this.pay(GEAR[id])) return; this.bag.put(id); this.speak(a, B.sold); this.popup(BAG.put(BAG.names[id])); return 'give'; }
    if (ITEM[id] && keeps(id)) { this.sub = id; return; } if (/^(keep|more):/.test(id)) { const k = id.slice(5), n = id[0] === 'm' ? 3 : 1; if (!this.bag.room(n)) return this.popup(BAG.full); if (!this.pay(ITEM[k][0] * n)) return; this.sub = ''; this.bag.put(k, n); this.speak(a, B.sold); this.popup(BAG.put(n > 1 ? `${S.goods[k]} ×${n}` : S.goods[k])); return 'give'; }
    if (id.startsWith('now:')) { id = id.slice(4); this.sub = ''; } if (ITEM[id]) { const [c, e, h, w] = ITEM[id]; if (!this.pay(c)) return; const eat = () => { sfx.munch(); this.popup(`${S.goods[id]}\n${this.feed(e, h, w)}`); }; const s = this.speak(a, B.sold); if (type === 'kottu' && !keeps(id)) { a.busy = true; for (let k = 0; k < 3; k++) this.later(.2 + k * .75, () => { a.play('chop', { rate: 2.4 }); }); this.later(Math.max(2.6, s), () => { a.busy = false; eat(); this.again(); }); return 'wait'; } this.later(.9, eat); return 'give'; }
    if (id[0] === '+') { const g = id.slice(1); if (!this.pay(GIVE[g])) return; stash(g, 1, 0); store(); this.speak(a, B.sold); this.popup(`${PALS.gifts[g]}\n${S.bag}`); return 'give'; }
    if (id === 'sell') { const v = worth(); empty(); save.bank += v; store(); sfx.pay(); this.speak(a, B.takes); this.popup(`+${rupees(v)}`); return 'give'; }
    if (id === 'work') { save.energy = Math.max(0, save.energy - TIRES); store(); this.work = { type, n: 0, got: 0, list: [], all: Object.keys(BONDS[`ask_${type}`]) }; this.next(a); return; }
    if (id === 'try' || id === 'hair') { this.look(id === 'try' ? 'clothes' : 'face'); return 'wait'; } if (id === 'fix') { this.fix(); return 'wait'; }
    if (id === 'massage') { if (!this.pay(100)) return; const s = this.speak(a, B.rub); this.later(s, () => { this.popup(this.feed(0, 30)); this.speak(a, B.sold); this.again(); }); return 'wait'; }
    if (id === 'call') { if (!this.pay(50)) return; const s = this.speak(a, B.sold); this.later(s, () => { this.part(); this.life.bring(this.last?.() ?? 6); }); return 'wait'; }
    if (id === 'compost') { if (!this.pay(150)) return; for (const s of save.beds) if (s) s.g = Math.min(CROPS[s.k].h, s.g + 6); store(); this.speak(a, B.sold); this.popup(S.grown); return 'give'; }
    if (id === 'paper') { if (!this.pay(40)) return; this.speak(a, B.sold); this.popup(`${S.news}\n${S.sky[this.weather.forecast(this.hour())]}`); return 'give'; }
    if (id === 'donate') { if (!this.pay(500)) return; this.day().gave = 1; save.respect += 2; store(); this.speak(a, B.kind); this.popup(S.thanked); return 'give'; }
    if (id === 'parcel') { const j = this.send(a.front); this.speak(a, B.job); this.popup(S.take(j.name, rupees(j.pay), Math.round(j.left))); return 'give'; }
    if (id === 'where') { this.point(); this.popup(this.job.name); return 'bye'; } if (id === 'bye') return 'bye';
  }

  // ---- behind the counter: listen to the customer and hand over the right thing. The quicker, the better the tip.
  next(a) {
    const w = this.work, O = BONDS[`ask_${w.type}`]; w.want = w.all.filter(k => k !== w.want)[Math.floor(Math.random() * (w.all.length - (w.want ? 1 : 0)))]; w.list = w.all.map(k => [Math.random(), k]).sort((p, q) => p[0] - q[0]).map(p => p[1]); const l = O[w.want], who = l[2], f = who.startsWith('lady'); this.leave(); let look; do look = anybody(); while (!!look.female !== f); const F = a.front, g = this.guest = new Athlete(look, this.scene), at = (x, z) => [F.cx + x * F.cs + z * F.sn, F.cz - x * F.sn + z * F.cs]; g.floor = .17; const [x, z] = at(-1.15, 5.6), to = at(-1.0, 4.62); g.put(x, z, F.turn + Math.PI); g.go(...to, 1.3); g.face = Math.atan2(a.x - to[0], a.z - to[1]); g.rest = 'talk'; this.later(1.6, () => { if (this.guest === g) g.rest = 'idle'; });
    $('askName').textContent = `${S.guest} ${w.n + 1}/${SERVED}`; this.say(who, l); w.since = this.t + 1.6;
  }
  hand(a, k) {
    const w = this.work, B = BONDS[`shop_${w.type}`], ok = k === w.want, tip = ok ? Math.max(0, Math.round(TIP - Math.max(0, this.t - w.since) * 3)) : 0; if (ok) { w.got += WAGE + tip; sfx.pay(); this.popup(tip ? S.tip(rupees(WAGE), rupees(tip)) : `+${rupees(WAGE)}`); } else sfx.clack(700); w.n++; const s = this.speak(a, ok ? B.right : B.wrong); if (this.guest) this.guest.rest = ok ? 'wave' : 'idle';
    this.later(Math.min(s, 2.2), () => { if (w.n < SERVED) { this.next(a); return this.again(true); } save.bank += w.got; this.work = null; this.leave(); if (w.got >= WAGE * 4) save.respect += 1; store(); this.speak(a, B.paid); sfx.pay(); this.popup(S.earned(rupees(w.got))); this.again(); }); return 'wait';
  }

  // ---- parcels from the post office
  send(f) { const P = PLACES.filter(p => { const d = Math.hypot(p.x - f.x, p.z - f.z); return d > 75 && d < 210; }), p = P[Math.floor(Math.random() * P.length)], q = p.key === 'wadiya' ? { x: WADIYA.x, z: 114 } : p, d = Math.abs(q.x - f.x) + Math.abs(q.z - f.z); this.day().sent++; store(); this.job = { x: q.x, z: q.z, key: p.key, get name() { return p.name; }, pay: Math.round((120 + d) / 10) * 10, left: 50 + d * .45 }; this.point(); return this.job; }
  point() { const j = this.job; this.goTo({ x: j.x, z: j.z, name: j.name, quiet: true }); }
  carry(dt, b) { const j = this.job, was = j.left; j.left -= dt; if (was > 30 && j.left <= 30) this.popup(S.hurry); if (Math.hypot(b.x - j.x, b.z - j.z) > 6.5) return; const late = j.left < 0, n = late ? Math.round(j.pay / 20) * 10 : j.pay; this.job = null; save.bank += n; if (!late) save.respect += 1; store(); sfx.pay(); this.popup(`${late ? S.late : S.arrived}\n+${rupees(n)}`); this.done?.(); }
}
