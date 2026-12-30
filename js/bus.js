// Buses: stops with painted bays, a ride as a passenger, and a shift at the wheel for the timekeeper at the bus stand.
import * as THREE from 'three';
import { Builder, M, gloss, shared, pick } from './builder.js';
import { person, pose, settle, reach, CROWD } from './models.js';
import { Cabin, conductor } from './crew.js';
import { BUS as INSIDE } from './machines.js';
import { STOPS, STAND, haltOf } from './traffic.js';
import { PLACES, route } from './town.js';
import { board } from './sport.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';
import { say, ready, lasts } from './voice.js';
import { shown } from './lang.js';
import { BUS, BUS_TALK, SHOP, rupees } from './text.js';
import { MEAL, portion, eat } from './meals.js';

const F = INSIDE.floor, hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (k, dt) => 1 - Math.exp(-k * dt), at = new THREE.Vector3(), nameAt = i => PLACES.find(p => p.key === STOPS[i].place).name;
const VADAI = MEAL.tray[0], KEEPER = { x: STAND.x, z: STAND.z + 2.1 }, GRANNY = { skin: 0, top: '#c9b8d8', bottom: '#8a5a77', sash: '#c9b8d8', skirt: true, female: true, hair: '#b9b4ac', style: 'bun' }, SELLER = { skin: 2, top: '#e9e6dc', bottom: '#35617c', skirt: true, hair: '#151210', moustache: true };
// Shifts: where to stop and in which order, and the pay for the day. need: how many shifts somebody must have driven before.
export const SHIFTS = { town: { halts: [7, 6, 9, 5, 1], base: 450, need: 0 }, coast: { halts: [4, 3, 8, 0, 7, 1], base: 800, need: 1 }, night: { halts: [9, 10, 0, 3, 4, 1], base: 1100, need: 3, night: true } };

export class Buses {
  // o: what the game offers: scene, camera, town, traffic, people, walker, me, fleet, input, touch, deal, popup, ask, screen, bubble, now, hour, light, begin, lend, home.
  constructor(o) {
    Object.assign(this, o); this.clock = 0; this.cabins = []; this.job = null; this.asked = null; this.small = matchMedia('(pointer: coarse)').matches; this.people.reach = this.reach = this.small ? 52 : 76; this.build(); const { spots } = this.town;
    STOPS.forEach((s, i) => spots.push({ kind: 'halt', x: s.x + s.dz * .2, z: s.z - s.dx * .2, r: 2.6, hide: () => !this.open() || !!this.job, label: () => this.at(i) ? BUS.getIn : this.asked?.i === i ? BUS.coming : BUS.hail, use: () => this.wave(i) })); spots.push({ kind: 'keeper', x: KEEPER.x, z: KEEPER.z - 2.1, r: 1.9, hide: () => !this.open(), label: () => BUS.keeper, use: () => this.offer() });
  }
  // ---- what stands in the village
  build() {
    const b = new Builder(M.plain), names = document.createElement('canvas'), g = names.getContext('2d'), N = STOPS.length + 1; names.width = 512; names.height = 96 * N; this.names = names; const faces = [];
    STOPS.forEach((s, i) => { // a post with the name of the stop, clear of whatever stands on the pavement
      let k = -4.6, X, Z; for (; k > -9; k -= .7) { X = s.x + s.dx * k - s.dz * .35; Z = s.z + s.dz * k + s.dx * .35; const n = this.town.near(X, Z); if (X > 2 && X < 22 && Z > 2.4 && Z < 8) continue; /* the way out of the bus stand */ if (!n.posts.some(p => hyp(p.x - X, p.z - Z) < p.r + .5) && !n.boxes.some(o => X > o.x0 - .4 && X < o.x1 + .4 && Z > o.z0 - .4 && Z < o.z1 + .4)) break; }
      const y = this.town.height(X, Z); b.rod([X, y, Z], [X, y + 2.75, Z], .035, '#e9e6dc', { m: M.paint }); for (let q = 0; q < 3; q++) b.cyl(X, y + .35 + q * .7, Z, .037, .32, '#1f4585', { m: M.paint, shade: 0 }); this.town.near(X, Z).posts.push({ x: X, z: Z, r: .12 }); faces.push([X, y, Z, Math.atan2(s.dx, s.dz), i]);
    });
    { const { x, z } = KEEPER, w = '#e8dcbd'; b.box(x, .16, z, 2.6, .95, 1.9, w).box(x, 1.11, z - .95, 2.7, .06, .42, '#6b4426', { m: M.matte }); for (const s of [-1, 1]) for (const q of [-1, 1]) b.box(x + s * 1.24, .16, z + q * .89, .12, 2.35, .12, '#8a5a2c'); b.box(x, 1.1, z + .9, 2.5, 1.4, .08, w).box(x, 2.5, z - .1, 3.1, .08, 2.6, '#a3241c', { rx: -.08 }).box(x, 2.1, z - .98, 2.5, .36, .05, '#1f4585', { m: M.paint }); // ledger, bell and a clock
      b.box(x - .5, 1.17, z - .93, .34, .03, .26, '#7a1d1d').box(x - .5, 1.2, z - .93, .3, .01, .23, '#f3eee0', { shade: 0 }).ball(x + .7, 1.2, z - .93, .07, .06, .07, '#c9a24a', { m: M.chrome }).cyl(x + .1, 1.78, z + .85, .22, .03, '#fffaf0', { rx: -Math.PI / 2, shade: 0 }).rod([x + .1, 1.78, z + .81], [x + .1, 1.92, z + .81], .008, '#17171a').rod([x + .1, 1.78, z + .81], [x + .2, 1.8, z + .81], .01, '#17171a');
      for (const [dx, dz] of [[-1, -.6], [1, -.6], [0, 0], [-1, .7], [1, .7]]) this.town.near(x + dx, z + dz).posts.push({ x: x + dx, z: z + dz, r: .55 }); this.keeper = person({ skin: 1, top: '#e9e6dc', bottom: '#2b3542', hair: '#8f8b84', moustache: true, glasses: 'clear', style: 'short' }); this.keeper.position.set(x, .16, z - .1); this.keeper.rotation.y = Math.PI; this.scene.add(this.keeper); faces.push([x, 2.1, z - 1.01, 0, N - 1]); }
    const m = b.mesh({ material: gloss }); this.scene.add(m);
    const tex = this.tex = new THREE.CanvasTexture(names); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const P = [], U = [], O = [], I = []; for (const [x, y, z, h, i] of faces) { const own = i === N - 1, w = own ? 1.15 : .52, l = own ? .16 : .1, lo = own ? y + .02 : y + 2.42, hi = own ? y + .34 : y + 2.62; for (const f of own ? [Math.PI] : [h, h + Math.PI]) { const n = P.length / 3, c = Math.cos(f), s = Math.sin(f), D = own ? 0 : .045; for (const [a, v, q] of [[-w, lo, 0], [w, lo, 0], [w, hi, 1], [-w, hi, 1]]) { P.push(x + c * a + s * D, v, z - s * a + c * D); O.push(s, 0, c); U.push(a < 0 ? .005 : .995, 1 - (i + (q ? .02 : .98)) / N); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(O, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); this.scene.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .5 }))); this.write();
    { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const q = c.getContext('2d'); q.strokeStyle = q.fillStyle = '#f2c230'; q.lineWidth = 15; q.setLineDash([58, 26]); q.strokeRect(12, 12, 1000, 232); q.setLineDash([]); q.font = '800 168px "Arial Narrow", Arial, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.save(); q.translate(512, 134); q.scale(1.7, 1); q.fillText('BUS', 0, 0); q.restore(); q.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) { q.globalAlpha = .1 + (i * .37 % 1) * .4; q.beginPath(); q.arc((i * 397.3) % 1024, (i * 211.7) % 256, 1 + (i * .73 % 1) * 5, 0, 7); q.fill(); } // worn by tyres
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const bays = new THREE.InstancedMesh(new THREE.PlaneGeometry(10.6, 2.7).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, opacity: .82, roughness: .9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), STOPS.length), o = new THREE.Object3D(); STOPS.forEach((s, i) => { o.position.set(s.bay[0], .022, s.bay[1]); o.rotation.y = s.bay[2]; o.updateMatrix(); bays.setMatrixAt(i, o.matrix); }); bays.receiveShadow = true; this.scene.add(bays); }
  }
  // The names on the signs stay in Sinhala, as in the village itself.
  write() { const c = this.names, g = c.getContext('2d'), N = STOPS.length + 1; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < N; i++) { g.fillStyle = i === N - 1 ? '#1f4585' : '#fffaf0'; g.fillRect(0, i * 96, 512, 96); if (i < N - 1) { g.fillStyle = '#1f4585'; g.fillRect(0, i * 96, 96, 96); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(20, i * 96 + 26, 56, 40, 7); g.fill(); g.fillStyle = '#1f4585'; g.fillRect(26, i * 96 + 33, 44, 14); g.fillStyle = '#fff'; for (const x of [34, 62]) { g.beginPath(); g.arc(x, i * 96 + 68, 7, 0, 7); g.fill(); } } g.fillStyle = i === N - 1 ? '#fff6da' : '#17233a'; g.font = '700 50px "Noto Sans Sinhala", sans-serif'; const t = i === N - 1 ? 'ටයිම් කීපර්' : this.si?.[i] ?? nameAt(i), w = i === N - 1 ? 480 : 392, k = Math.min(1, w / g.measureText(t).width); g.save(); g.translate(i === N - 1 ? 256 : 304, i * 96 + 50); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); } this.tex && (this.tex.needsUpdate = true); }

  // ---- catching a bus
  at(i) { return this.traffic.cars.find(v => v.kind === 'bus' && v.dwell > 0 && v.lane.key === STOPS[i].key); }
  wave(i) { const v = this.at(i); if (v) return this.ride(v); if (this.asked?.i === i) return this.popup(BUS.comes); const w = this.walker, s = STOPS[i]; this.asked = { i, t: 0 }; w.h = Math.atan2(-s.dz, s.dx); this.signal(() => { const d = this.dir ??= new THREE.Vector3(); this.camera.getWorldDirection(d); const c = this.camera.position, v = this.traffic.hail(i, w, (x, z) => hyp(x - c.x, z - c.z) < 120 && ((x - c.x) * d.x + (z - c.z) * d.z) / (hyp(x - c.x, z - c.z) * hyp(d.x, d.z) || 1) > .5); if (!v) { this.asked = null; return; } this.asked = { i, t: 0, v }; this.popup(BUS.comes); ready(BUS_TALK.conductor); }); }
  // The bus waits while the player walks to its door.
  near(v) { return hyp(v.x + v.fx * 1.53 + v.fz * 1.8 - this.walker.x, v.z + v.fz * 1.53 - v.fx * 1.8 - this.walker.z); }
  ride(v) { if (!this.open() || !(v.dwell > 0 || v.v < .5)) return; this.asked = null; const c = this.cabinOf(v); c.street = false; if (!c.full) { c.full = true; c.fixed = 0; if (v.crowd) v.crowd.visible = false; for (const s of v.taken) { const q = pick(this.people.list); c.put(q.p.userData.look, s, q.p.scale.x); } } this.begin(openRide(this, v, c)); }
  cabinOf(v) { let c = v.cabin; if (!c) { c = new Cabin(this.scene, v, v.mate, v.taken, (x, z) => this.town.height(x, z)); c.adopt = q => this.free(q); this.cabins.push(c); } return c; }
  // Off the bus and on with the day.
  free(q) { return !q.hero && q.look !== SELLER && q.look !== GRANNY && this.people.adopt(q.rig, q.x, q.z, q.h); }
  // Buses that come past: some of the people in them can get up and leave, and whoever waits at a stop climbs in, looks for a seat and stays to be seen there.
  street(dt) {
    const w = this.walker, me = this.me.body ?? w; for (const v of this.traffic.cars) {
      if (v.kind !== 'bus') continue; let c = v.cabin; const d = hyp(v.x - me.x, v.z - me.z); if (!c) { if (d > this.reach) continue; c = this.cabinOf(v); c.street = true; c.more = 2 + Math.floor(Math.random() * 2); } if (!c.street) continue;
      if (c.more > 0 && (c.pause = (c.pause ?? 0) - dt) < 0) { c.pause = .35; c.more--; const s = c.seat(), q = pick(this.people.list); if (s != null) c.put(q.p.userData.look, s, q.p.scale.x); } // one by one, since each takes a moment to make
      if (v.dwell > 0) {
        if (!c.at) { c.at = .01; c.shut = false; c.down(); const out = c.list.filter(q => q.state === 'seated'), n = out.length > (this.small ? 4 : 7) ? 2 : out.length > 1 ? Math.floor(Math.random() * 2.4) : 0; for (const q of out.sort(() => Math.random() - .5).slice(0, n)) c.leave(q); const s = STOPS.find(s => s.key === v.lane.key); if (s) for (const q of this.waiting(s)) this.board(c, q); }
        c.at += dt; if (!c.shut && c.at > 1.6 && c.settled()) { c.shut = true; c.back(); } if (c.at < 24 && (!c.shut || c.mate.state !== 'hang')) v.dwell = Math.max(v.dwell, .9);
      } else if (c.at) { c.at = 0; if (!c.shut) c.back(); }
    }
  }
  // People who wait at a stop, taken over from the street.
  waiting(s) { return this.people.list.filter(c => (c.state === 'wait' || c.state === 'board') && hyp(c.x - s.x, c.z - s.z) < 8).slice(0, 3); }
  board(cabin, c) { if (cabin.count > (cabin.street ? 21 : 30)) return; const look = c.p.userData.look, q = { look, rig: person(look), size: c.p.scale.x, world: true, x: c.x, z: c.z, y: c.y ?? .15, h: c.h, phase: 0, t: 0, path: [], stops: 0 }; q.rig.scale.setScalar(q.size); q.rig.position.copy(c.p.position); q.rig.rotation.y = c.h; const [, z] = cabin.local(c.x, c.z); c.state = 'away'; c.spot = null; c.gone = this.clock + 12; c.x = c.z = 999; c.p.visible = false; cabin.come(q, { door: z < -1.2 || Math.random() < .2 ? 'rear' : 'front', pace: 1.35 }); }
  // Every frame, whatever else goes on: bays, the timekeeper, and buses that still carry people after the player got off.
  tick(dt, t, playing) {
    const w = this.walker, k = this.keeper; this.clock = t; const d = hyp(w.x - KEEPER.x, w.z - KEEPER.z); k.visible = d < 70; if (d < 40) { pose(k, this.greet > t ? 'talk' : 'idle', t); k.rotation.y += wrap((d < 7 ? Math.atan2(w.x - KEEPER.x, w.z - KEEPER.z) : Math.PI) - k.rotation.y) * ease(4, dt); settle(k, ease(8, dt)); }
    if (this.asked) { this.asked.t += dt; const s = STOPS[this.asked.i], v = this.asked.v; if (this.asked.t > 60 || hyp(w.x - s.x, w.z - s.z) > 24) this.asked = null; else if (v?.dwell > 0 && v.lane.key === s.key && !this.asked.told) { this.asked.told = true; const C = BUS_TALK.conductor[0]; this.speak(v, () => at.set(v.x + v.fx * 1.5 + v.fz * 1.2, 2.7, v.z + v.fz * 1.5 - v.fx * 1.2), C, 'conductor'); } if (v?.dwell > 0 && this.near(v) < 9) v.dwell = Math.max(v.dwell, 1.6); }
    this.street(dt); for (const c of [...this.cabins]) { if (c === this.table?.cabin || c === this.job?.cabin) continue; const v = c.bus, D = hyp(v.x - this.me.body.x, v.z - this.me.body.z); c.idle = (c.idle ?? 0) + dt; if (v.cabin !== c || !this.traffic.cars.includes(v) && v.v != null || !c.street && c.idle > 40 && hyp(v.x - w.x, v.z - w.z) > 40 || D > 95) { c.close(); this.cabins = this.cabins.filter(o => o !== c); continue; } if (v.dwell > 0 && c.busy()) v.dwell = Math.max(v.dwell, .9); c.tick(dt); }
    if (this.job) this.job.tick(dt, t, playing); if (this.spare && !this.me.vehicle && hyp(this.spare.x - w.x, this.spare.z - w.z) > 60) { const v = this.spare; this.spare = null; if (!this.keeps(v)) v.reset(...v.home); }
  }
  speak(who, where, text, voice, near = 1) { this.bubble(who, text, where); say(text, voice, near); return Math.max(1.4, lasts(text)); }
  // ---- the job
  offer() {
    const t = BUS_TALK.keeper[0]; this.greet = this.clock + 3; if (this.job) return this.deal({ title: BUS.job.stop, tag: BUS.who.keeper, text: BUS.job.stopText, note: '', buttons: [[BUS.job.stopYes, () => this.job.end(true)], [BUS.job.goOn, null]] });
    ready(BUS_TALK.keeper); ready(BUS_TALK.conductor); say(t, 'keeper'); const n = save.bus?.n ?? 0, h = this.hour(), dark = h > 18.4 || h < 5, line = k => { const s = SHIFTS[k], off = n < s.need ? BUS.job.locked(s.need - n) : s.night && !dark ? BUS.job.dark : ''; return [`${BUS.job.names[k]}${off ? ` (${off})` : ''}`, () => this.start(k), !!off]; };
    this.deal({ title: BUS.job.title, tag: BUS.who.keeper, text: shown(t), note: `${BUS.job.note}${n ? ` ${BUS.job.done(n, rupees(save.bus.best))}` : ''}`, buttons: [...Object.keys(SHIFTS).map(line), [BUS.job.no, null]] });
  }
  start(k) { const v = this.fleet[4]; if (v.npc || !this.open()) return; this.lend(v, true); if (!this.keeps(v) || hyp(v.x - v.home[0], v.z - v.home[1]) > 60) v.reset(...v.home); this.spare = null; this.job = new Shift(this, v, k); }
  leaveBus(go) { const j = this.job; if (!j || this.me.vehicle !== j.v) return false; this.deal({ title: BUS.job.stop, tag: BUS.job.names[j.key], text: BUS.job.stopText, note: '', buttons: [[BUS.job.stopYes, () => { j.end(true); go(); }], [BUS.job.goOn, null]] }); return true; }
  drop() { this.job?.end(true, true); this.asked = null; for (const c of this.cabins) c.close(); this.cabins = []; }
}

// ---------------------------------------------------------------- a ride
function openRide(B, v, cabin) {
  const { walker, input, touch, traffic, people } = B, mate = cabin.mate, SAY = BUS_TALK.conductor, look = walker.look, hero = { look, rig: walker.up, hero: walker.down, size: 1, world: true, x: walker.x, z: walker.z, y: walker.y, h: walker.h, phase: 0, t: 0, path: [], state: 'path' }, cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), yaw: 0, pitch: 0, view: 'door', was: '', fov: 60 };
  let t = 0, leave = () => {}, asking = null, dest = null, from = haltOf(v.lane.key), fare = 0, owed = 0, rung = false, off = false, over = false, decided = '', calls = 0, stops = 0, stopping = false, said = 0, eventAt = 0, script, until = null, hold = null, dozing = 0, seller = null, granny = null, told = false, trip = 0, arm = 0, bought = false, parked = v.lane.key, boarding = true, called = '', again = 0;
  const where = q => () => { const p = q.state === 'seated' && !q.rig?.visible ? q.hero ?? q.low ?? q.sat ?? q.rig : q.rig; p.getWorldPosition(at); at.y += q.state === 'seated' ? .92 : 1.85; return at; }, tellAll = (q, text, who) => { const l = B.speak(q, where(q), text, who); q.says = cabin.t + l; said = t + l; board.say(cam.view === 'eyes' || cam.view === 'out' ? shown(text) : ''); return l; };
  const conduct = i => tellAll(mate, SAY[i], 'conductor'), ding = (n = 1) => { for (let i = 0; i < n; i++) setTimeout(() => sfx.ding(), i * 230); }, inside = () => hero.aboard, pause = s => { let k = s; return () => (k -= step) <= 0; }; let step = 0;
  // A question with a few answers. Escape picks the last one.
  const choose = (who, text, options) => { asking = { pick: null }; const A = asking; B.screen('talk'); B.ask(who, options, k => { if (A.pick != null) return; A.pick = k; asking = null; B.screen('sport'); }); B.tell(text); return () => A.pick != null; };
  const fares = i => { const w = traffic.way(v, i); return 20 + 10 * Math.max(1, Math.round((w?.cost ?? 3) / 1.6)); };
  const targets = () => { const best = new Map(); STOPS.forEach((s, i) => { if (s.place === STOPS[from]?.place) return; const w = traffic.way(v, i); if (!w || w.cost < 1.5) return; const b = best.get(s.place); if (!b || w.cost < b.cost) best.set(s.place, { i, cost: w.cost }); }); return [...best.values()].sort((a, b) => a.cost - b.cost).slice(0, 6); };
  const near = i => { const l = STOPS[i]; return hyp(v.x - l.bay[0], v.z - l.bay[1]); };
  walker.vx = walker.vz = walker.speed = 0; hero.rig.visible = true; ready(SAY); ready([...BUS_TALK.uncle, ...BUS_TALK.seller, ...BUS_TALK.granny], 'm'); ready(BUS_TALK.granny, 'f');
  // A seat by the window if there is one. In the rush, or now and then, everybody has to stand for a while.
  const rush = [7, 8, 17, 18].includes(Math.floor(B.hour())), crowd = rush ? 14 : 5, looks = () => { const c = pick(people.list); return { look: c.p.userData.look, size: c.p.scale.x }; }; if (!cabin.rode) for (let i = 0; i < crowd; i++) { const s = cabin.seat(); if (s == null) break; const o = looks(); if (cabin.used.size < INSIDE.seats.length - (rush ? 0 : 6)) cabin.put(o.look, s, o.size); }
  const near2 = () => { const s = hero.seat; if (s == null) return null; const o = s ^ 1; return cabin.list.find(q => q.seat === o && q.state === 'seated' && !q.look.female) ?? null; };
  cabin.rode = true; board.open({ us: BUS.next, them: BUS.to, leave: BUS.doze }); document.getElementById('sport').classList.add('bus'); board.score('…', '…'); board.say('');

  function* life() {
    v.dwell = Math.max(v.dwell, 3); hero.state = 'queue'; const s = cabin.seat(true); cabin.come(hero, { seat: rush && Math.random() < .7 ? null : s ?? null, pace: 1.7 }); cabin.down(); conduct(0);
    yield inside; cam.view = 'me'; for (const c of waiting()) board_(c); yield () => cabin.settled() || t > 16; cabin.back(); yield pause(.5); ding(2); conduct(1); boarding = false; v.dwell = .2;
    if (hero.seat != null && !near2()) { const o = hero.seat ^ 1; if (!cabin.used.has(o)) for (let i = 0; i < 30; i++) { const l = looks(); if (!l.look.female) { cabin.put(l.look, o, l.size); break; } } }
    yield pause(3.2); cabin.serve(hero.z + .25, hero.x > 0 ? 1 : -1); yield () => mate.state === 'serve'; yield pause(.3);
    const T = targets(), L = conduct(2); yield pause(Math.min(1.1, L)); let c = choose(BUS.who.conductor, shown(SAY[2]), T.map(o => [String(o.i), BUS.fare(nameAt(o.i), rupees(fares(o.i)))])), A = asking; yield c; dest = +A.pick; fare = fares(dest); traffic.send(v, dest);
    yield pause(.2); const poor = save.bank < fare, big = save.bank >= 500 && fare < 500; c = choose(BUS.who.conductor, BUS.price(nameAt(dest), rupees(fare)), [['exact', BUS.exact(rupees(fare)), poor], ['big', BUS.big, !big], ['skip', BUS.skip]]); A = asking; yield c;
    if (A.pick === 'skip') { if (poor) { conduct(6); yield pause(2.4); } else { conduct(7); yield pause(2.2); pay(fare); conduct(3); } } else if (A.pick === 'big') { if (Math.random() < .55) { save.bank -= 500; owed = 500 - fare; store(); sfx.pay(); conduct(5); } else { pay(fare); conduct(4); } } else { pay(fare); conduct(3); }
    yield pause(2); cabin.back(); eventAt = t + 6; told = true;
    // The road: somebody talks, somebody sells, somebody needs the seat.
    const plan = ['chat', 'seller', 'granny', 'brake', 'chat2'].sort(() => Math.random() - .5); if (near2()) plan.sort((a, b) => (b === 'chat') - (a === 'chat'));
    while (true) {
      yield () => t > eventAt && t > said && !stopping && !asking && !off && v.v > 3 && dozing <= 0 && (dest == null || near(dest) > 48); const e = plan.shift(); eventAt = t + 9; if (!e) { yield pause(5); continue; }
      if ((e === 'chat' || e === 'chat2') && hero.state === 'seated') { const q = near2(); if (!q) continue; const [a, r] = e === 'chat' ? [0, 1] : Math.random() < .5 ? [2, 3] : [4, 5], U = BUS_TALK.uncle; live(q); q.look_ = q.x > hero.x ? -.9 : .9; const who = voiceOf(q); tellAll(q, U[a], who); yield pause(1); const c = choose(BUS.who.uncle, shown(U[a]), BUS.answers[a / 2].map((x, i) => [String(i), x])); yield c; yield pause(.7); yield pause(tellAll(q, U[r], who) + .8); q.look_ = 0; eventAt = t + 7; }
      else if (e === 'seller') { yield* sells(); } else if (e === 'brake' && hero.state === 'hold') { yield* brakes(); } else if (e === 'granny' && hero.state === 'seated' && !granny) { const w = traffic.coming(v)[0]; if (w == null || w === dest || near(w) < 24) { plan.push('granny'); eventAt = t + 4; if (plan.length < 2) return; continue; } wanted = w; }
    }
  }
  let wanted = null; const voiceOf = q => q.look.female ? { key: q, female: true, pitch: 1 } : 'street2';
  function live(q) { q.live = true; const p = cabin.low(q.rig ? q : (cabin.rigOf(q), q)); if (q.rig !== p) q.rig.visible = false; p.visible = true; p.position.set(q.x, q.y, q.z); p.rotation.set(0, 0, 0); if (p.parent !== cabin.body) cabin.body.add(p); if (q.sat) q.sat.visible = false; pose(p, 'sit', q.t); settle(p, 1); }
  const pay = n => { save.bank -= Math.min(save.bank, n); store(); sfx.pay(); };
  function* sells() {
    seller = { look: SELLER, rig: person(SELLER), size: 1, x: -.1, z: -3.3, y: F, h: 0, phase: 0, t: 0, aboard: true, state: 'path', path: [[-.1, hero.z - .6]], then: 'hold', loose: true, pace: 1 }; const basket = tray(); seller.rig.userData.hips.add(basket); seller.after = r => { for (const i of [0, 1]) reach(r, i, at.set((i ? 1 : -1) * .19, .15, .27), .3); }; cabin.body.add(seller.rig); cabin.list.push(seller); const S = BUS_TALK.seller; yield pause(tellAll(seller, S[0], 'fish')); yield () => seller.state === 'hold'; seller.face = hero.x > 0 ? 1.2 : -1.2; const c = choose(BUS.who.seller, shown(S[0]), [['yes', `${BUS.buy(rupees(VADAI))} (${SHOP.energy(portion('tray')[0])})`, save.bank < VADAI], ['no', BUS.noThanks]]), A = asking; yield c; if (A.pick === 'yes') { pay(VADAI); eat('tray'); sfx.bite(); tellAll(seller, S[1], 'fish'); bought = true; arm = 1.6; } else tellAll(seller, S[2], 'fish'); yield pause(1.6);
    seller.path = [[-.1, 1.2]]; seller.state = 'path'; yield () => seller.state === 'hold'; seller.face = 0; seller.leaving = true;
  }
  function* brakes() { const k = { t: 1.25 }; hold = k; v.stun = .55; sfx.traffic('bus', 1, true, 1); conduct(13); board.big(BUS.hold, 'bad'); yield () => (k.t -= step) <= 0 || k.done; hold = null; if (k.done) { board.big(BUS.held, 'good'); return; } hero.loose = true; hero.after = r => { r.userData.torso.rotation.x += .5; r.userData.hips.rotation.x += .2; }; sfx.bump(); B.shake(.1); board.big(BUS.stumble); yield pause(.8); hero.after = null; hero.loose = false; }
  // An old lady has got in, and there is no seat left near the door.
  function* old() {
    const q = granny; yield () => q.state === 'hold'; q.face = hero.x > 0 ? .9 : -.9; const G = BUS_TALK.granny; yield pause(tellAll(q, G[0], 'aunty')); const c = choose(BUS.who.granny, shown(G[0]), [['give', BUS.give], ['sleep', BUS.sleep]]), A = asking; yield c;
    if (A.pick === 'give') { const s = hero.seat; hero.t = 0; hero.state = 'rise'; hero.path = [[-.13, hero.z - .5]]; hero.then = 'hold'; hero.out = false; hero.slot = null; yield () => hero.state === 'hold'; hero.seat = null; q.seat = s; cabin.held.delete(q.slot?.[2]); q.slot = null; q.live = true; q.t = 0; q.x = .1; q.state = 'sit'; yield () => q.state === 'seated'; q.look_ = q.x > 0 ? -.7 : .7; yield pause(tellAll(q, G[1], 'aunty')); save.respect += 1; B.heal(6); store(); sfx.board(); board.big(BUS.blessed, 'good'); q.look_ = 0; }
    else { yield pause(conduct(14) + .4); const o = cabin.list.find(o => o.state === 'seated' && !o.live && Math.abs(o.x) < .6 && !o.hero); if (o) { const s = o.seat; cabin.rigOf(o); o.t = 0; o.state = 'rise'; o.path = [[-.13, o.z - .5]]; o.then = 'hold'; o.out = false; yield () => o.state === 'hold'; o.seat = null; q.seat = s; cabin.held.delete(q.slot?.[2]); q.slot = null; q.path = [[.1, INSIDE.seats[s][2] + .3]]; q.state = 'path'; q.then = 'sit'; } }
  }
  // People who wait at this stop, taken over from the street.
  function waiting() { const s = STOPS.find(s => s.key === v.lane.key); return s ? B.waiting(s) : []; }
  function board_(c) { B.board(cabin, c); }
  const others = () => cabin.list.filter(q => !q.hero && q !== granny && q !== seller && (q.state === 'seated' && !q.live || q.state === 'hold') && q.aboard);
  // Decide in time whether to stop: somebody rang, somebody waits, or the player wants to get off.
  function road() {
    const L = v.lane, i = haltOf(L.key); if (v.v > .6) parked = ''; if (v.dwell > 0 && !stopping && parked !== L.key) { parked = L.key; return arrive(i); }
    if (dest != null && called !== dest && traffic.coming(v)[0] === dest && near(dest) < 80) { called = dest; if (!rung) conduct(9); } if (v.turning || !L.halt || v.been === L.key) return; const d = L.halt + v.front - v.s; if (d < 1.5 || d > 34) return;
    if (decided !== L.key) { decided = L.key; const w = i === wanted; if (i !== dest || w) { const go = w || stops < 2 && waiting().length > 0 || stops < 2 && Math.random() < .5; if (go) { calls = 1; if (!w && !waiting().length) { ding(); if (t > said) conduct(10); } } else calls = 0; } else calls = 0; }
    const room = d > 3 + v.v * v.v / 5; if (rung && room) calls = 1; if (calls || room || !v.skip) v.skip = !calls; if (i === dest && !calls && d < 3.2 && !off) { conduct(12); const o = targets().filter(o => o.i !== dest)[0]; called = ''; if (o) { dest = o.i; setTimeout(() => traffic.send(v, o.i), 0); } board.big(BUS.missed(nameAt(dest))); decided = L.key + '!'; }
  }
  function arrive(i) {
    stopping = true; stops++; trip = 0; sfx.door(); cabin.down(); if (seller?.leaving) { cabin.leave(seller, 'front'); seller.leaving = false; } const out = others(); for (const q of out.sort(() => Math.random() - .5).slice(0, 1 + (Math.random() < .5))) cabin.leave(q); for (const c of waiting()) board_(c);
    if (i === wanted && !granny) { const s = STOPS[i]; granny = cabin.wait(GRANNY, s.x - s.dx * 2, s.z - s.dz * 2, s.h, .9); granny.slot = null; cabin.come(granny, { seat: null, pace: .85 }); granny.path.at(-1)[0] = .13; granny.path.at(-1)[1] = hero.z + .35; wanted = null; extra = old(); }
    if (rung) getOff();
  }
  let extra = null, extraUntil = null;
  function getOff() { if (off) return; off = true; rung = false; script = extra = null; endScript = (function* () { yield () => !asking; if (owed) { const c = choose(BUS.who.conductor, BUS.owed(rupees(owed)), [['ask', BUS.askChange], ['no', BUS.keepIt]]), A = asking; yield c; if (A.pick === 'ask') { conduct(8); save.bank += owed; store(); sfx.pay(); yield pause(1.4); } owed = 0; } cabin.leave(hero); hero.path.length = 5; hero.path[4] = [2.45, hero.path[3][1] + 1.5]; conduct(11); yield () => hero.x > 1 || hero.world; cam.view = 'exit'; yield () => hero.state === 'gone' || hero.world; yield pause(.25); over = true; })(); }
  let endScript = null, endUntil = null;
  script = life();
  const run = (g, u) => { let n = 0; while (g && n++ < 6 && (!u || u())) { const r = g.next(); if (r.done) return [null, null]; u = r.value; } return [g, u]; };
  const ring = () => { if (!inside() || off || asking) return; if (stopping) return getOff(); if (rung) return; rung = true; arm = .7; ding(); board.big(BUS.rang); };
  const views = ['me', 'eyes', 'out'];
  const api = {
    cabin, get focus() { return { x: v.x, z: v.z }; }, get motor() { return { speed: v.v, throttle: v.a > .1 ? .8 : .15, base: 22 }; }, get at() { const [x, z] = hero.world ? [hero.x, hero.z] : cabin.world(hero.x, hero.z); return { x, z, h: over ? v.h : hero.world ? hero.h : hero.h + v.h, y: 0 }; }, get hero() { return hero; }, get dest() { return dest; }, get asking() { return !!asking; }, get view() { return cam.view; }, set view(k) { cam.view = k; }, get stops() { return stops; }, get owed() { return owed; }, set onLeave(f) { leave = f; }, bus: v,
    press(k) { if (asking) { if (k === 'a') { const f = document.activeElement?.closest('#answers button'); (f ?? document.querySelector('#answers button:not(:disabled)'))?.click(); } return; } if (k === 'a') { if (hold) hold.done = true; else ring(); } else if (inside() && !off && hero.state !== 'path') { cam.view = views[(views.indexOf(cam.view) + 1) % 3]; cam.yaw = cam.pitch = 0; } },
    key(c) { return c === 'KeyC' ? 'b' : null; }, back() { if (asking) { document.getElementById('answers').querySelector('button:last-child')?.click(); } else ring(); return true; },
    // Close your eyes: the bus drives on, and somebody wakes you just before your stop.
    quit() { if (!told || dest == null || off || asking || dozing || stopping && near(dest) < 6) return; dozing = 1; wanted = null; B.fade(true); },
    tick(dt) {
      if (over) return leave(); step = dt; t += dt; cam.yaw -= input.lookX * .0052; cam.pitch = clamp(cam.pitch + input.lookY * .0035, -.6, .7); input.lookX = input.lookY = 0; traffic.hailed = 9; if (asking && v.dwell > 0) v.dwell = Math.max(v.dwell, .9);
      [script, until] = run(script, until); if (extra) [extra, extraUntil] = run(extra, extraUntil); if (endScript) [endScript, endUntil] = run(endScript, endUntil); if (over) return;
      if (inside()) road(); if (stopping) { trip += dt; if (!(v.dwell > 0) && v.v > .6) { stopping = false; } else if (trip > 1 && (cabin.busy() || !cabin.settled() || off || waitingOn()) && trip < 24) { v.dwell = Math.max(v.dwell, 1.2); api.held = true; } else if (api.held && told && !off) { api.held = false; cabin.back(); ding(2); conduct(1); v.dwell = Math.min(v.dwell, .8); } } else if (boarding) v.dwell = Math.max(v.dwell, 1.2);
      if (told && dest != null && (again -= dt) < 0 && (again = 1.5) && !v.course?.length && !v.turning && near(dest) > 70 && haltOf(v.lane.key) !== dest) traffic.send(v, dest);
      arm = Math.max(0, arm - dt); if (hero.state === 'hold' || hero.state === 'seated') hero.after = hero.after ?? null;
      if (dozing === 1 && B.faded()) { dozing = 2; } if (dozing === 2) { for (let i = 0; i < 260 && dozing === 2; i++) { walker.x = v.x; walker.z = v.z; traffic.update(1 / 30, walker, { traffic() {} }, B.fleet); step = 1 / 30; t += step; if (inside()) road(); if (stopping) { trip += step; if (!(v.dwell > 0) && v.v > .6) stopping = false; } cabin.tick(step); B.pass(step); if (near(dest) < 42 && haltOf(v.lane.key) === dest && !v.turning || (api.slept = (api.slept ?? 0) + step) > 150) { dozing = 0; api.slept = 0; rung = true; calls = 1; v.skip = false; B.fade(false); conduct(9); board.big(BUS.awake); } } }
      else cabin.tick(dt); if (arm > 0 && inside() && ['seated', 'hold'].includes(hero.state)) { const p = hero.state === 'seated' ? hero.hero : hero.rig; bought ? reach(p, 0, at.set(-.05, .5 + Math.min(1, arm) * .1, .24), .3) : reach(p, 0, at.set(-.32, .84, .14), .3); } else bought = false;
      const l = traffic.coming(v); board.score(l.length ? nameAt(l[0]) : '…', dest != null ? nameAt(dest) : '…'); const st = stopping || !hero.aboard; board.keys(!hero.aboard ? '' : hold ? BUS.hold : st ? BUS.off : BUS.ring, hero.aboard ? BUS.view : '', !!hold || st && rung); board.note([rung ? BUS.willStop : '', owed ? BUS.owedNote(rupees(owed)) : '', touch === 'touch' || !hero.aboard || rung ? '' : st ? BUS.keys.stop : BUS.keys.go].filter(Boolean).join('\n')); if (t > said) board.say(''); document.getElementById('spLeave').hidden = !told || off || stopping;
    },
    place(camera, dt, portrait) {
      const k = cam.view, root = cabin.root, inn = k === 'me' || k === 'eyes', cut = cam.was !== k, side = hero.x > .2 ? 1 : hero.x < -.2 ? -1 : 0, ahead = hero.z > 1.6 && side < 0 ? -.75 : 0, home = k === 'me' ? -(.5 - ahead) * (side || 1) : k === 'eyes' ? .85 * (side || 1) : -2.5; cam.was = k; if (cut) { cam.yaw = home; cam.pitch = 0; } if (cam.sat !== hero.state) { cam.sat = hero.state; if (inn && ['seated', 'hold'].includes(hero.state)) cam.turn = 1.4; } if (cam.turn > 0) { cam.turn -= dt; cam.yaw += wrap(home - cam.yaw) * ease(4, dt); } const head = hero.y + (hero.state === 'seated' ? .72 : 1.55), X = hero.x, Z = hero.z, p = cam.p, l = cam.l, snap = cut || dt === 0; let fov = portrait ? 76 : 60, want = at;
      const show = k !== 'eyes'; if (hero.state === 'seated') hero.hero.visible = show; else if (hero.state !== 'sit' && hero.state !== 'rise') hero.rig.visible = show;
      if (k === 'door' || k === 'exit') { if (hero.world) { const [x, z] = cabin.local(hero.x, hero.z); l.set(x, 1.35, z); } else l.set(X, hero.y + 1.15, Z); want.set(portrait ? 4.1 : 3.5, 1.95, k === 'exit' ? -2.2 : 5.6); if (cut) p.copy(want); p.lerp(want, ease(3, dt)); }
      else if (k === 'me') { const D = portrait ? 1.6 : 1.6, a = cam.yaw, f = Math.cos(cam.pitch * .8), dx = Math.sin(a) * D * f, dz = Math.cos(a) * D * f, dy = .42 + Math.sin(cam.pitch) * D * .8; let q = 1; for (const [v0, d, lo, hi] of [[X * .9, dx, -1.03, 1.03], [Z, dz, -3.55, 3.3], [head, dy, F + .4, 2.52]]) { if (d > 0) q = Math.min(q, (hi - v0) / d); else if (d < 0) q = Math.min(q, (lo - v0) / d); } want.set(X * .9 + dx * q, clamp(head + dy, F + .4, 2.52), Z + dz * q); snap ? p.copy(want) : p.lerp(want, ease(9, dt)); want.set(X, head - .12, Z); snap ? l.copy(want) : l.lerp(want, ease(9, dt)); fov = portrait ? 78 : 64; }
      else if (k === 'eyes') { const f = Math.cos(cam.pitch); p.set(X, head + .06, Z + .08); l.set(p.x + Math.sin(cam.yaw) * f, p.y - Math.sin(cam.pitch), p.z + Math.cos(cam.yaw) * f); fov = portrait ? 74 : 62; }
      else { const D = portrait ? 13 : 11, y = 3.9 + cam.pitch * 6; let q = 1; for (let s = .3; s <= 1; s += .1) { const [x, z] = cabin.world(Math.sin(cam.yaw) * D * s, Math.cos(cam.yaw) * D * s); if (B.blocked(x, 1.6 + (y - 1.6) * s, z)) { q = Math.max(.42, s - .1); break; } } want.set(Math.sin(cam.yaw) * D * q, Math.max(.6, 1.6 + (y - 1.6) * q), Math.cos(cam.yaw) * D * q); snap ? p.copy(want) : p.lerp(want, ease(6, dt)); l.set(0, 1.6, 0); }
      const o = inn ? cabin.body : root; root.updateMatrixWorld(true); camera.position.copy(p); o.localToWorld(camera.position); at.copy(l); o.localToWorld(at); camera.up.set(0, 1, 0); camera.lookAt(at); const near = inn ? .08 : .25; if (camera.fov !== fov || camera.near !== near) { camera.fov = fov; camera.near = near; camera.updateProjectionMatrix(); }
      if (shared.night.value > .15) { at.set(0, 2.5, -.4); root.localToWorld(at); B.light(at.x, at.y, at.z); }
    },
    close() {
      const a = api.at; camera_(); hero.rig.visible = true; hero.hero.removeFromParent(); hero.hero.visible = true; hero.hero.position.set(0, 0, 0); hero.hero.rotation.set(0, 0, 0); B.scene.add(hero.rig); cabin.list = cabin.list.filter(q => q !== hero); if (hero.seat != null) cabin.used.delete(hero.seat); if (hero.slot) cabin.held.delete(hero.slot[2]); if (seller && cabin.list.includes(seller)) cabin.remove(seller); if (granny) granny.live = granny.state === 'seated' && granny.live; for (const q of cabin.list) q.after = null; if (mate.state !== 'hang') cabin.back(); v.course = null; v.skip = false; v.dwell = Math.max(.6, Math.min(v.dwell, 2)); cabin.idle = 0; ding(2);
      document.getElementById('sport').classList.remove('bus'); document.getElementById('spLeave').hidden = false; B.fade(false); B.light(null); B.table = null; if (over && a) { B.home = null; } return { x: a.x, z: a.z, h: a.h };
    },
  };
  const waitingOn = () => cabin.list.some(q => q.state === 'path' && !q.out && !q.world && q.x > 1), camera_ = () => { B.camera.near = .25; B.camera.updateProjectionMatrix(); }; void trip;
  B.table = api; return api;
}
// A flat basket of vadai, each with a prawn on top, carried in front.
let basket = null;
function tray() { if (basket) return basket; const b = new Builder(M.matte); b.low = true; b.lathe(0, .14, .33, [[0, 0], [.17, 0], [.215, .07], [.2, .07], [.16, .02], [0, .02]], '#a9793f', { shade: .1 }); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = .045 * Math.sqrt(i); b.ball(Math.cos(a) * r, .185 + (i % 3) * .008, .33 + Math.sin(a) * r, .042, .017, .042, i % 2 ? '#a9621f' : '#b8702a').ball(Math.cos(a) * r, .202 + (i % 3) * .008, .33 + Math.sin(a) * r, .017, .008, .01, '#e0713a'); } return basket = b.mesh({ material: gloss }); }

// ---------------------------------------------------------------- a shift at the wheel
class Shift {
  constructor(B, v, key) {
    this.B = B; this.v = v; this.key = key; this.halts = SHIFTS[key].halts; this.i = 0; this.phase = 'fetch'; this.fares = 0; this.people = 0; this.punctual = 0; this.comfort = 100; this.good = 0; this.t = 0; this.moan = 0; this.still = 0; this.speed = 0; this.runner = null; this.tip = 0;
    this.cabin = v.cabin ?? new Cabin(B.scene, v, conductor(3), [], (x, z) => B.town.height(x, z)); if (!B.cabins.includes(this.cabin)) B.cabins.push(this.cabin); this.cabin.idle = 0; this.cabin.adopt = q => B.free(q); delete this.cabin.close; ready(BUS_TALK.conductor); B.popup(BUS.job.fetch); this.goal = { get x() { return v.x; }, get z() { return v.z; }, name: BUS.job.names[key] }; for (let n = 0; n < 5; n++) this.seat(1 + Math.floor(Math.random() * 3));
  }
  look() { const c = pick(this.B.people.list); return [c.p.userData.look, c.p.scale.x]; }
  seat(to) { const s = this.cabin.seat(); if (s == null) return; const [l, z] = this.look(); this.cabin.put(l, s, z, { to }); this.people++; this.fares += 40; }
  get stop() { return STOPS[this.halts[this.i]]; }
  speak(i) { const m = this.cabin.mate; this.moan = this.t + 3.4; m.says = this.cabin.t + 2; this.B.speak(m, () => { m.rig.getWorldPosition(at); at.y += 1.9; return at; }, BUS_TALK.conductor[i], 'conductor'); }
  // On to the next stop: people gather there, and the clock starts.
  next() { const s = this.stop, v = this.v, p = route(v, { x: s.bay[0], z: s.bay[1] }); let d = 0; for (let k = 1; k < p.length; k++) d += hyp(p[k].x - p[k - 1].x, p[k].z - p[k - 1].z); this.left = Math.round(d / 6.6 + 13); this.goal = { x: s.bay[0], z: s.bay[1], name: PLACES.find(p => p.key === s.place).name, quiet: true, r: 3 }; this.phase = 'drive'; this.told = false; this.late = false; this.wait = null; this.B.again(); }
  gather() { const s = this.stop, last = this.i === this.halts.length - 1, n = last ? 0 : 2 + Math.floor(Math.random() * 3); this.wait = Array.from({ length: n }, (_, k) => { const [l, z] = this.look(), q = this.cabin.wait(l, s.x + s.dx * (1.9 - k * .95), s.z + s.dz * (1.9 - k * .95), s.h, z); q.to = this.i + 1 + Math.floor(Math.random() * (this.halts.length - this.i - 1)); return q; }); }
  inBay() { const [x, z, h] = this.stop.bay, v = this.v, fx = Math.sin(h), fz = Math.cos(h), dx = v.x - x, dz = v.z - z, on = dx * fx + dz * fz, side = dx * fz - dz * fx; this.on = on; this.side = side; return Math.abs(on) < 3.4 && side > -1.5 && side < 1.5 && Math.cos(v.h - h) > .93; }
  bump(power) { if (this.phase === 'fetch') return; this.comfort -= clamp(power * 2.4, 3, 24); this.grumble(); }
  grumble() { if (this.t < this.moan) return; if (Math.random() < .55 || this.phase !== 'drive') this.speak(16); else { const q = pick(this.cabin.list.filter(q => q.state === 'seated')); if (!q) return; this.moan = this.t + 3.4; const v = this.v; this.B.speak(q, () => at.set(v.x, 3.3, v.z), BUS_TALK.lady[0], { key: q, female: true, pitch: 1 }); } }
  tick(dt, now, playing) {
    const { v, cabin, B } = this, me = B.me; if (playing) { this.t += dt; } if (playing || me.vehicle !== v) cabin.tick(dt); if (!playing) return; const sp = Math.abs(v.speed), a = (v.speed - this.speed) / Math.max(dt, .001); this.speed = v.speed; this.jerk = (this.jerk ?? 0) + (a - (this.jerk ?? 0)) * ease(8, dt);
    if (this.phase === 'fetch') { if (me.vehicle === v) { this.speak(15); this.next(); } else if (B.busy() || hyp(v.x - me.body.x, v.z - me.body.z) > 130) this.end(true); return; }
    if (me.vehicle !== v) { if ((this.away = (this.away ?? 0) + dt) > 3) this.end(true); return; } this.away = 0;
    // A gentle foot keeps everybody happy.
    const side = Math.abs(v.yaw * v.speed); if (this.jerk < -8.5 && sp > 1.5) { this.comfort -= dt * 26; this.grumble(); } else if (side > 6.2) { this.comfort -= dt * 9; if (side > 7.5) this.grumble(); } else this.comfort = Math.min(100, this.comfort + dt * .7); this.comfort = clamp(this.comfort, 0, 100);
    if (this.phase === 'drive') {
      const s = this.stop, d = hyp(v.x - s.bay[0], v.z - s.bay[1]); if (!this.wait && d < 85) this.gather(); this.left -= dt; if (this.left < 0 && !this.late) { this.late = true; this.speak(18); }
      const ok = this.inBay(); this.still = sp < .35 ? this.still + dt : 0; if (ok && this.still > .25) this.arrive(); else this.hint = d < 14 && this.still > .8 ? this.side < -1.5 ? BUS.job.closer : this.on < 0 ? BUS.job.ahead : BUS.job.behind : ''; return;
    }
    if (this.phase === 'stop') {
      this.since += dt; if (sp > 1.2 && !this.done) { if (cabin.busy() || !cabin.settled()) { if (!this.scold) { this.scold = true; this.comfort -= 12; this.speak(17); } } if (hyp(v.x - this.stop.bay[0], v.z - this.stop.bay[1]) > 9) return this.go(); }
      if (this.last) { if (!cabin.list.some(q => q.aboard || ['path', 'rise'].includes(q.state) && !q.world)) this.end(); return; }
      const r = this.runner; if (r && !r.over) { if (r.aboard) { r.over = true; this.tip += 50; B.popup(BUS.job.ran(rupees(50))); sfx.pay(); } else if (r.missed) { r.over = true; } else if (r.state === 'queue') { /* still running: see below */ r.x += (r.gx - r.x) * Math.min(1, dt * 4.6 / Math.max(.1, hyp(r.gx - r.x, r.gz - r.z))); r.z += (r.gz - r.z) * Math.min(1, dt * 4.6 / Math.max(.1, hyp(r.gx - r.x, r.gz - r.z))); r.phase += dt * 15; pose(r.rig, 'walk', r.phase, .9); r.rig.position.set(r.x, r.y, r.z); r.rig.rotation.y = Math.atan2(r.gx - r.x, r.gz - r.z); settle(r.rig, 1); if (hyp(r.gx - r.x, r.gz - r.z) < .5) cabin.come(r, { pace: 2 }); } return; }
      if (!this.ran && this.since > 2 && this.i > 0 && this.i < this.halts.length - 1 && (this.lot ??= {})[this.i] == null) { if (this.lot[this.i] = Math.random() < .5) { this.ran = true; const s = this.stop, [l, z] = this.look(), q = this.runner = cabin.wait(l, s.x - s.dx * 21, s.z - s.dz * 21, s.h, z); q.to = this.i + 1; q.gx = s.x + s.dx * 1.5; q.gz = s.z + s.dz * 1.5; q.run = true; q.missed = false; this.count(q); this.speak(19); return; } }
      if (this.since > 2.1 && cabin.settled()) this.go();
    }
  }
  count(q) { q.on = () => { this.people++; this.fares += 30 + 10 * (q.to - this.i); sfx.drop?.(); }; }
  arrive() {
    const { cabin } = this, last = this.last = this.i === this.halts.length - 1; this.phase = 'stop'; this.since = 0; this.scold = false; this.hint = ''; const early = this.left > -.5, half = this.left > -20; this.punctual += early ? 60 : half ? 25 : 0; if (early) this.good++; this.B.popup(early ? BUS.job.onTime : half ? BUS.job.little : BUS.job.lateBy); sfx.door(); cabin.down(); for (const q of [...cabin.list]) if ((q.state === 'seated' || q.state === 'hold') && (last || q.to <= this.i)) cabin.leave(q);
    for (const q of this.wait ?? []) if (q.state === 'queue') { this.count(q); cabin.come(q, { door: Math.random() < .25 ? 'rear' : 'front' }); } if (!last && this.wait?.length) this.speak(0); if (last) this.speak(11);
  }
  go() { for (let k = 0; k < 2; k++) setTimeout(() => sfx.ding(), k * 230); this.cabin.back(); this.speak(1); this.i++; this.runner = null; this.next(); }
  // quit: stopped half way, paid for the tickets only. silent: the game goes somewhere else.
  end(quit, silent) {
    const { B, v, cabin, key } = this; if (B.job !== this) return; B.job = null; this.cabin.idle = 0; if (silent) { cabin.close(); B.cabins = B.cabins.filter(c => c !== cabin); cabin.mate.rig.removeFromParent(); } else { const c = cabin, close = c.close; c.close = function () { close.call(c); c.mate.rig.removeFromParent(); }; for (const q of [...c.list]) if (q.state === 'queue') c.remove(q); }
    B.lend(v, false); B.spare = v; cabin.idle = 0; B.again(); if (silent) return; if (quit) { const n = Math.round(this.fares * .2 / 10) * 10; if (n && this.phase !== 'fetch') { save.bank += n; store(); B.popup(BUS.job.quit(rupees(n))); } else B.popup(BUS.job.quit(rupees(0))); return; }
    const S = SHIFTS[key], wage = S.base, share = Math.round(this.fares * .2 / 10) * 10, care = Math.round(this.comfort * 3 / 10) * 10, sum = wage + share + this.punctual + care + this.tip, stars = clamp(Math.round(this.comfort / 40 + this.good / this.halts.length * 2.5), 1, 5); save.bank += sum; const s = save.bus ??= { n: 0, best: 0 }; s.n++; s.best = Math.max(s.best, sum); if (stars >= 4) save.respect += 1; store(); sfx.cheer(.6); sfx.pay(); this.speak(20); say(BUS_TALK.keeper[stars > 2 ? 1 : 2], 'keeper');
    setTimeout(() => B.deal({ title: `+${rupees(sum)}`, tag: `${BUS.job.names[key]} ${'★'.repeat(stars)}`, text: [BUS.job.line.wage(rupees(wage)), BUS.job.line.share(this.people, rupees(share)), BUS.job.line.time(this.good, this.halts.length, rupees(this.punctual)), BUS.job.line.care(Math.round(this.comfort), rupees(care)), this.tip ? BUS.job.line.tip(rupees(this.tip)) : ''].filter(Boolean).join('\n'), note: shown(BUS_TALK.keeper[stars > 2 ? 1 : 2]), buttons: [[BUS.job.fine, () => B.alight?.(v)]] }), 1500);
  }
  // What the card at the top shows.
  get card() { if (this.phase === 'fetch') return null; const s = Math.ceil(Math.abs(this.left)), c = `${this.left < 0 ? '-' : ''}${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; return { who: `${this.i + 1}/${this.halts.length} ${this.goal.name}`, trait: this.phase === 'stop' ? BUS.job.boarding : c, where: BUS.job.card(this.cabin.count, rupees(this.fares)), mood: this.comfort }; }
  get say() { return this.phase === 'fetch' ? BUS.job.fetch : this.phase === 'stop' ? BUS.job.waitHere : this.hint || (this.i === 0 && this.t < 25 ? BUS.job.how : ''); }
}
