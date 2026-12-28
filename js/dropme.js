// DropMe for the driver: the player goes online on the telephone, somebody calls, and one hire is one passenger, one trip and one bill.
import { PASSENGERS } from './passengers.js';
import { PICKUPS } from './rides.js';
import { PLACES, route } from './town.js';
import { save, store } from './save.js';
import { seldom } from './stats.js';
import { shown, onLang } from './lang.js';
import { T, rupees } from './text.js';
import { W, DRIVERS, metres } from './phonetext.js';
import { el, press } from './bankui.js';
import { sfx } from './audio.js';

export const TARGET = 5, BONUS = 500, CUT = .1;
const RING = 15, PATIENCE = 150, SHARE = { tuk: 1, bike: .85, car: 1.15, van: 1.2 }, KEPT = 20;
const $ = id => document.getElementById(id), hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = l => l[Math.floor(Math.random() * l.length)], walk = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
export const byRoad = (a, b) => { let d = 0, q = a; for (const p of route(a, b).slice(0, -1)) { d += hyp(p.x - q.x, p.z - q.z); q = p; } return d; };
export const placeAt = p => p.name ? p : PLACES.reduce((a, b) => hyp(b.x - p.x, b.z - p.z) < hyp(a.x - p.x, a.z - p.z) ? b : a);

// What was kept from last time, made safe.
export function mend(s) {
  const d = { on: false, told: false, day: 0, got: 0, n: 0, bonus: false, r: [], a: [], log: [], all: 0, sum: 0, rated: {} }, num = (v, top = 1e9) => Number.isFinite(v) ? clamp(Math.floor(v), 0, top) : 0; if (!s || typeof s !== 'object') return d;
  for (const k of ['on', 'told', 'bonus']) d[k] = s[k] === true; for (const k of ['day', 'got', 'n', 'all', 'sum']) d[k] = num(s[k]);
  if (Array.isArray(s.r)) d.r = s.r.slice(-KEPT).map(n => num(n, 5)); if (Array.isArray(s.a)) d.a = s.a.slice(-KEPT).map(n => num(n, 1));
  if (Array.isArray(s.log)) d.log = s.log.filter(l => Array.isArray(l) && l.length === 5 && PASSENGERS.some(p => p.id === l[1]) && PLACES.some(p => p.key === l[2])).slice(-12).map(l => [num(l[0]), l[1], l[2], num(l[3]), num(l[4], 5)]);
  if (s.rated && typeof s.rated === 'object') for (const q of DRIVERS) if (num(s.rated[q.id], 5)) d.rated[q.id] = num(s.rated[q.id], 5); return d;
}
save.drop = mend(save.drop);
export const drops = () => save.drop;
// Average of the last trips; every hire that was cancelled takes a little away. 0: no trips yet.
export const rating = () => { const l = drops().r, n = l.filter(Boolean); return n.length ? clamp(n.reduce((a, b) => a + b, 0) / n.length - .1 * (l.length - n.length), 1, 5) : 0; };
export const taken = () => { const a = drops().a; return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 1; };
export const stars = n => n ? n.toFixed(1) : W.fresh;
const push = (l, v) => { l.push(v); if (l.length > KEPT) l.shift(); };

export class DropMe {
  // o: me, rides, law, life, story, damage, fleet, popup, coarse, hour(), night(), wet(), open() (the village, not the challenge), busy() (the bus job), aim() (forget the marked place)
  constructor(o) {
    Object.assign(this, o); this.q = null; this.job = null; this.note = null; this.wait = 6; this.recent = []; this.sat = 0; this.t = 0;
    const box = this.box = el('div', ''); box.id = 'req'; box.hidden = true; box.setAttribute('role', 'status'); $('hud').append(box); onLang(() => { if (this.q) this.offer(); else if (this.note) this.show(this.note.make); });
  }
  own(v) { return !!v?.taxi && !v.npc && !this.law.hot.has(v) && this.life.free(v) && (!v.loot || this.life.mine(this.fleet.indexOf(v))); }
  // Why no hire comes now, or nothing when one may come.
  why() { const v = this.me.vehicle; return this.law.stars ? 'law' : this.story.busy || this.busy() ? 'busy' : !v ? 'none' : !v.taxi ? 'kind' : this.law.hot.has(v) ? 'hot' : !this.own(v) ? 'other' : this.damage.dead(v) ? 'broken' : ''; }
  // Is the player at the wheel, with somebody waiting for them?
  get live() { return !!this.job && this.own(this.me.vehicle); }
  get pickup() { return this.live && !this.rides.current ? this.job.from : null; }
  get online() { return drops().on; }
  set online(on) { const D = drops(); D.on = on; D.told = true; this.wait = 6 + Math.random() * 6; if (!on) { this.q = null; this.hide(); } store(); }
  day() { const D = drops(); if (D.day !== save.day) Object.assign(D, { day: save.day, got: 0, n: 0, bonus: false }); return D; }
  // Offline, or away to the title page: everything is forgotten, only the numbers stay.
  clear() { this.q = this.job = this.note = null; this.sat = 0; this.wait = 8; this.hide(); }

  // ---- somebody calls
  get surge() { return this.wet() > .3 ? 'rain' : this.night() > .7 ? 'night' : ''; }
  find() {
    const v = this.me.vehicle, out = [...this.recent, ...this.rides.leaving.map(l => l.id)], list = PASSENGERS.filter(p => !out.includes(p.id) && !(v.kind === 'bike' && (p.goat || p.id === 'fish'))); if (!list.length) return null;
    for (let n = 0; n < 160; n++) {
      const type = pick(list), key = pick(type.to), to = PLACES.find(p => p.key === key), from = pick(PICKUPS), dist = walk(from, to), wide = n > 90 ? 130 : 0; if (from === to || from === this.last || dist < 80 || dist > 380 + wide || hyp(from.x - v.x, from.z - v.z) < 32) continue; const away = byRoad(v, from); if (away < 40 || away > 220 + wide) continue;
      const surge = this.surge, fare = Math.round((90 + dist * 1.7) * type.fare * SHARE[v.kind] * (surge ? 1.2 : 1) / 10) * 10; return { type, from, to, dist, away, fare, surge, left: RING, stars: (4 + (type.id.charCodeAt(0) + type.id.length * 3) % 10 / 10).toFixed(1) };
    } return null;
  }
  call() { const q = this.q = this.find(); if (!q) { this.wait = 5; return; } this.recent.push(q.type.id); if (this.recent.length > 2) this.recent.shift(); this.note = null; this.rang = 0; this.offer(); }
  offer() {
    const q = this.q, say = (cls, a, b, c) => el('p', cls, el('span', '', a), el('b', '', b), el('em', '', c)), key = (k, t) => this.coarse ? t : [el('kbd', '', k), el('span', '', t)], ring = el('i', 'ring'); this.count = el('b', ''); this.ring = ring; ring.append(this.count);
    const who = el('div', 'who', ring, el('div', '', el('small', '', W.request), el('strong', '', shown(q.type.name)), el('span', 'star', `★ ${q.stars}`)), el('div', 'sum', el('strong', '', rupees(q.fare)), q.surge ? el('small', '', W.surge[q.surge]) : null));
    this.put('call', who, el('div', 'way', say('a', W.from, W.by(placeAt(q.from).name), metres(q.away)), say('b', W.to, q.to.name, W.trip(metres(q.dist)))), el('div', 'two', press('yes', key('Y', W.accept), () => this.take()), press('no', key('N', W.decline), () => this.refuse()))); this.turn();
  }
  turn() { const q = this.q, n = Math.max(0, Math.ceil(q.left)); if (this.count.textContent !== String(n)) this.count.textContent = n; this.ring.style.setProperty('--k', (q.left / RING).toFixed(3)); }
  take() { const q = this.q; if (!q) return; this.q = null; seldom('DropMe hire taken'); push(drops().a, 1); this.job = { ...q, t: 0 }; this.rides.book(q); this.last = q.from; this.aim(); sfx.taken(); this.hide(); if (!this.coarse) this.popup(W.booked); store(); }
  refuse(late) { const q = this.q; if (!q) return; this.q = null; push(drops().a, 0); this.next(); this.hide(); store(); if (!late) sfx.refused(); this.popup(late ? W.missed : W.declined); }
  // The next one is slower to come to whoever refuses many, or drives badly.
  next() { const r = rating(), a = taken(); this.wait = (14 + Math.random() * 12) * (a < .5 ? 1.7 : a < .75 ? 1.3 : 1) * (r && r < 3.5 ? 1.4 : 1); }
  key(c) { if (!this.q || c !== 'KeyY' && c !== 'KeyN') return false; c === 'KeyY' ? this.take() : this.refuse(); return true; }
  // The player gives a hire back before the passenger is in.
  cancel(text = W.cancelled) { const j = this.job; if (!j || this.rides.current) return false; this.job = null; this.rides.unbook(); push(drops().r, 0); this.line(j, 0, 0); this.next(); store(); sfx.refused(); this.popup(text); return true; }

  line(r, net, n) { const D = drops(); D.log.push([save.day, r.type.id, r.to.key, net, n]); if (D.log.length > 12) D.log.shift(); }
  // The passenger has paid. True when it was a DropMe hire: then the bill is shown here.
  paid(e) {
    if (!this.open()) return false; const D = this.day(), r = e.ride, cut = Math.round(r.fare * CUT), net = e.pay - cut; let more = 0; D.n++; D.all++; if (D.n >= TARGET && !D.bonus) { D.bonus = true; more = BONUS; } D.got += net + more; D.sum += net + more; save.bank += net + more; push(D.r, e.stars); this.line(r, net, e.stars); store(); sfx.pay(); if (more) setTimeout(() => sfx.taken(), 500); this.job = null; this.next(); this.wait += 5;
    const row = (cls, a, b) => el('p', cls, el('span', '', a), el('b', '', b)); this.note = { t: 8, make: () => [el('div', 'who', el('div', '', el('small', '', W.bill), el('strong', '', shown(r.type.name)), el('span', 'star', '★'.repeat(e.stars), el('i', '', '★'.repeat(5 - e.stars)))), el('div', 'sum', el('small', '', W.net), el('strong', '', `+${rupees(net + more)}`))), el('div', 'rows', row('', W.fare, rupees(r.fare)), row('', W.tip, rupees(e.tip)), row('less', W.fee, `-${rupees(cut)}`), more ? row('more', W.bonus, `+${rupees(more)}`) : null, e.streak > 1 ? el('p', 'more', T.streak(e.streak)) : null)] }; this.show(this.note.make, 'bill'); return true;
  }

  // ---- the card at the top of the picture: a call, a bill or the one piece of advice
  put(cls, ...kids) { const b = this.box; b.className = cls; b.replaceChildren(...kids); b.hidden = false; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; }
  show(make, cls = this.box.className) { this.put(cls, ...make()); }
  hide() { if (!this.box.hidden) this.box.hidden = true; }

  get hint() { return this.job && drops().all < 4 ? W.fetch(shown(this.job.type.name), placeAt(this.job.from).name) : ''; }
  get card() { const j = this.job; return this.pickup && !this.rides.offer ? { who: shown(j.type.name), trait: W.waiting, where: `${W.by(placeAt(j.from).name)}, ${metres(j.away)}`, mood: 100 * (1 - j.t / PATIENCE) } : null; }
  // e: what the passenger on board has just done.
  tick(dt, e) {
    const D = drops(), v = this.me.vehicle, j = this.job; this.t += dt; if (!this.open()) { if (this.q || this.note || j) this.clear(); return; }
    if (e?.type === 'quit' && j) { push(D.r, 1); this.line(e.ride, 0, 1); D.n || this.day(); this.job = null; this.next(); store(); return; }
    if (j && !this.rides.current) {
      if (!this.rides.booked) { this.job = null; this.next(); } // fainted or arrested on the way: nobody is to blame
      else if (this.story.busy) { this.job = null; this.rides.unbook(); this.next(); } else if (this.law.stars) { this.job = null; this.rides.unbook(); this.next(); this.popup(W.lawCut); }
      else { j.t += dt; if ((j.look = (j.look ?? 0) - dt) <= 0) { j.look = .4; j.away = byRoad(v ?? this.me.body, j.from); } if (j.t > PATIENCE) this.cancel(W.tired(shown(j.type.name))); } return;
    }
    if (this.note) { if ((this.note.t -= dt) <= 0) { this.note = null; this.hide(); } return; }
    const why = this.why(); if (this.q) { const q = this.q; if (why || !D.on) { this.q = null; this.hide(); this.wait = 6; return; } q.left -= dt; if (q.left <= 0) return this.refuse(true); if (q.left < RING - this.rang * 2.9 && this.rang < 4) { this.rang++; sfx.ring(); if (this.coarse) try { navigator.vibrate?.([160, 90, 160]); } catch { /* not every phone may */ } } this.turn(); return; }
    // The first time in a vehicle of their own, the player hears where hires come from. Once, and never again.
    this.sat = why ? 0 : this.sat + dt; if (!D.told && this.sat > 2.5) { D.told = true; store(); if (!D.on) { sfx.ping(); this.note = { t: 11, make: () => [el('strong', '', W.hint.title), el('p', '', W.hint[this.coarse ? 'touch' : 'keys'])] }; this.show(this.note.make, 'tip'); return; } }
    if (D.on && !why && !this.rides.current && !this.rides.hold && (this.wait -= dt) <= 0) this.call();
  }
}
