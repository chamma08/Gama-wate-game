// The people of the village hospital, and what happens to a patient. The rooms are in clinic.js.
import * as THREE from 'three';
import { Builder, M, gloss, bake, shared } from './builder.js';
import { X, Z, F, v3, BED, BEDTOP, DESK, SEAT, DOOR, steel, dark, white, pane, indoors } from './clinic.js';
import { reach, statue, seatedLook } from './models.js';
import { Athlete, clamp, ease, smooth } from './sport.js';
import { liveFace } from './people.js';
import { anybody } from './looks.js';
import { say, lasts, ready } from './voice.js';
import { tell } from './talk.js';
import { WARD } from './script.js';
import { CLINIC as C, rupees } from './text.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';

const FRONT = { x: X, z: -91.75 }, FEE = 300, LOOK = 100;
// ---- the people and what they do
const thing = (draw, cast = true) => { const b = new Builder(M.plain); draw(b); return b.mesh({ material: gloss, cast }); };
const world = new THREE.Vector3();
// Put a hand at a point in the world.
function touch(a, i, x, y, z, tip = .3) { a.p.updateMatrixWorld(true); reach(a.p, i, a.p.userData.hips.worldToLocal(world.set(x, y, z)).clone(), tip); }

export class Hospital {
  // o: scene, town, me, walker, story, popup, open, meet, part, again, pay, pass, bubble, setHour, hour, small
  constructor(o) {
    Object.assign(this, o); this.t = 0; this.queue = []; this.staff = null; this.slide = 0; this.busy = false; const { inside, panes } = this.town.clinic; this.inside = inside; this.panes = panes;
    // Two glass doors that run in a rail
    const leaf = s => { const m = new THREE.Group(), frame = thing(b => { b.box(0, 0, 0, 1.5, .1, .05, steel).box(0, 2.5, 0, 1.5, .08, .05, steel); for (const q of [-1, 1]) b.box(q * .72, 0, 0, .06, 2.56, .05, steel); b.rod([-s * .6, .85, .05], [-s * .6, 1.35, .05], .014, dark); }, false), g = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.4, .012).translate(0, 1.3, 0), pane); g.renderOrder = 1; m.add(frame, g); m.position.set(X + s * .76, F, DOOR.z + .02); this.scene.add(m); return m; }; this.leaves = [-1, 1].map(leaf);
    // The drip by the player's bed: a stand, a bag that empties, drops, and a tube down to the arm
    this.drip = new THREE.Group(); this.drip.add(thing(b => { b.cyl(0, 0, 0, .17, .03, dark, { seg: 9 }).cyl(0, .03, 0, .012, 1.88, steel, { seg: 7 }).rod([-.15, 1.9, 0], [.15, 1.9, 0], .008, steel); })); this.bag = new THREE.Group(); const sac = new THREE.Mesh(new THREE.CapsuleGeometry(.06, .13, 4, 10).scale(1, 1, .45), new THREE.MeshStandardMaterial({ color: '#dff1f2', transparent: true, opacity: .55, roughness: .1 })); this.liquid = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .1, 4, 10).scale(1, 1, .4), new THREE.MeshStandardMaterial({ color: '#f2dfa0', transparent: true, opacity: .8 })); this.bag.add(sac, this.liquid, thing(b => b.box(0, .02, .029, .07, .07, .002, white).cyl(0, -.2, 0, .012, .07, '#cfe3e6', { seg: 8 }))); this.bag.position.set(.13, 1.76, 0); this.drop = new THREE.Mesh(new THREE.SphereGeometry(.006, 7, 6), this.liquid.material); this.drip.add(this.bag, this.drop); this.drip.position.set(76.72, F, BED[1] + .74); this.scene.add(this.drip);
    this.tube = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#e6efe9', roughness: .3 })); this.tube.visible = false; this.scene.add(this.tube);
    this.quilt = thing(b => b.round(.06, -.12, 0, 1.05, .39, 1.0, .1, '#a9cbd6').round(.4, .1, 0, .34, .29, .5, .13, '#a9cbd6').round(.05, .17, .1, .8, .12, .2, .055, '#a9cbd6').round(.05, .17, -.1, .8, .12, .2, .055, '#a9cbd6').round(-.4, .235, 0, .2, .055, 1.0, .025, '#f6f8f7')); this.quilt.position.set(78.13, BEDTOP - .03, BED[1]); this.scene.add(this.quilt);
    this.wrap = thing(b => { for (let i = 0; i < 5; i++) b.cyl(0, -.2 + i * .027, 0, .047 - i * .0004, .03, i % 2 ? '#f7f5ee' : '#ebe7db', { seg: 14 }); b.box(.02, -.13, .045, .03, .02, .006, '#e8c9a0'); }); this.pad = thing(b => b.ball(0, 0, 0, .022, .018, .022, '#fdfdfb')); this.roll = thing(b => b.cyl(0, -.025, 0, .028, .05, '#f7f5ee', { seg: 12 }).cyl(0, -.0255, 0, .01, .051, '#cfc9ba', { seg: 8 }));
    this.needle = new THREE.Group(); this.needle.add(thing(b => b.cyl(0, 0, 0, .009, .075, '#dfeef0', { seg: 9 }).cyl(0, .004, 0, .0075, .05, '#f0dd9a', { seg: 8 }).cyl(0, .073, 0, .014, .004, white, { seg: 9 }).cyl(0, -.035, 0, .0012, .036, steel, { seg: 5 }))); this.plunger = thing(b => b.cyl(0, 0, 0, .003, .06, white, { seg: 6 }).cyl(0, .06, 0, .01, .004, white, { seg: 9 })); this.needle.add(this.plunger);
    this.packet = thing(b => b.round(0, -.07, 0, .12, .15, .04, .01, '#fbfaf4').box(0, -.01, .0215, .09, .05, .002, '#2f7fb8').box(0, -.05, .0215, .07, .012, .002, dark).box(0, .078, 0, .12, .02, .012, '#e8e4d6')); this.scope = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#23394a', roughness: .5 })); this.bell = thing(b => b.cyl(0, -.008, 0, .021, .014, steel, { seg: 14 })); for (const m of [this.pad, this.roll, this.needle, this.packet, this.scope, this.bell]) { m.visible = false; this.scene.add(m); }
    // The screen that follows the heart
    const c = document.createElement('canvas'); c.width = 128; c.height = 80; this.ecg = c.getContext('2d'); this.ecgMap = new THREE.CanvasTexture(c); this.ecgMap.colorSpace = THREE.SRGBColorSpace; this.ecgAt = 0; const s = new THREE.Mesh(new THREE.PlaneGeometry(.34, .21), new THREE.MeshBasicMaterial({ map: this.ecgMap, toneMapped: false })), box = thing(b => b.round(0, -.13, -.05, .42, .29, .09, .02, '#e4e8e6').box(0, -.17, -.05, .06, .05, .06, steel).rod([0, -.15, -.05], [0, -.15, -.24], .02, steel)); s.position.z = .001; this.monitor = new THREE.Group(); this.monitor.add(box, s); this.monitor.position.set(76.62, F + 1.38, BED[1] - .62); this.monitor.rotation.y = Math.PI / 2 - .35; this.scene.add(this.monitor); this.ecg.fillStyle = '#07130f'; this.ecg.fillRect(0, 0, 128, 80);
    this.lamp = new THREE.PointLight('#fff4e0', 0, 11, 1.2); this.lamp.position.set(X, 2.8, -90); if (!this.small) this.scene.add(this.lamp);
    for (const [x, z, k] of [[FRONT.x, FRONT.z, 'nurse'], [DESK.x - .1, DESK.z + 1.95, 'doctor']]) this.town.spots.push({ kind: 'clinic', x, z, r: k === 'nurse' ? 1.7 : 1.1, quiet: k === 'doctor', label: () => k === 'nurse' ? C.nurse : C.doctor, use: () => { this.people(); this.meet(this.staff[k]); } });
  }
  get inRoom() { const b = this.me.body; return indoors(b.x, b.z); }
  people() {
    if (this.staff) return; const make = (key, look, x, z, h, sit) => { const a = new Athlete(look, this.scene); a.face_ = liveFace(a.p, gloss); a.key = key; a.host = this; a.at = [x, z, h, sit]; this.home(a); return a; };
    this.staff = { nurse: make('nurse', this.looks.nurse, X, -93.75, 0), doctor: make('doctor', this.looks.doctor, DESK.x, DESK.z - .84, 0, true) }; this.staff.nurse.gap = 1.95; this.staff.doctor.gap = 2.0;
    // Patients who wait, and one who has to stay in bed
    const g = new THREE.Group(), l = [[83.6, -87.02, Math.PI / 2], [83.6, -94.2, Math.PI / 2], [92.4, -87.6, -Math.PI / 2], [92.4, -92.6, -Math.PI / 2], [92.4, -86.5, -Math.PI / 2]].filter(() => Math.random() < .72); for (const [x, z, h] of l) { const p = statue(anybody(), 'sit', Math.random() * 9); p.position.set(x, SEAT, z); p.rotation.y = h + (Math.random() - .5) * .3; g.add(p); }
    const ill = statue({ ...anybody(), skirt: false, cap: undefined, glasses: undefined }, 'idle', 1); ill.rotation.set(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'); ill.position.set(78.45, BEDTOP + .12, BED[0]); g.add(ill, (() => { const q = thing(b => b.round(78.12, BEDTOP - .02, BED[0], 1.1, .22, .9, .08, '#a9c7b4').cyl(77.95, BEDTOP + .2, BED[0] + .12, .07, .52, '#f3f0e6', { seg: 11, rz: -Math.PI / 2 })); return q; })()); this.others = bake(g); this.others.castShadow = false; this.scene.add(this.others);
  }
  home(a) { const [x, z, h, sit] = a.at; a.floor = sit ? SEAT : F; a.put(x, z, h); a.face = h; a.base = a.rest = sit ? 'sit' : 'idle'; a.shown = true; }
  leave() { if (!this.staff) return; for (const a of Object.values(this.staff)) { a.face_.gone(); a.gone(); } this.staff = null; this.others.removeFromParent(); this.others.geometry.dispose(); }

  tick(dt, playing) {
    this.t += dt; while (this.queue.length && this.t > this.queue[0].at) this.queue.shift().run(); const b = this.me.body, d = Math.hypot(b.x - X, b.z + 86), near = d < 42 || this.busy; this.inside.visible = d < (this.small ? 70 : 110) || this.busy; for (const m of [this.drip, this.quilt, this.monitor]) m.visible = near; if (this.quiltOff) this.quilt.visible = false;
    if (near) this.people(); else if (d > 55 && this.staff) this.leave(); const L = this.lamp, dim = shared.night.value; L.intensity = near ? 2.2 + dim * 5 : 0; if (this.busy) L.position.set(this.spot, 2.75, -90.8); else L.position.set(clamp(b.x, 77.5, 98.5), 2.75, clamp(b.z - .6, -94.5, -83.4));
    // The doors open for whoever comes near
    const o = this.busy || !!this.me.vehicle ? 0 : Math.hypot(b.x - DOOR.x, b.z - DOOR.z) < 2.9 ? 1 : 0; if (o !== this.wants) { this.wants = o; if (d < 25 && this.t > 1) sfx.slide?.(); } this.slide += (o - this.slide) * ease(6, dt); this.leaves.forEach((m, i) => { m.position.x = X + (i ? 1 : -1) * (.76 + 1.32 * this.slide); }); if (!this.staff || !near) return;
    // The nurse of the story is this nurse: she is never there twice.
    const { nurse, doctor } = this.staff, twin = this.story.cast.nurse; if (!this.busy) nurse.shown = !twin; for (const a of [nurse, doctor]) { if (!this.busy) { const D = Math.hypot(a.x - b.x, a.z - b.z); if (a === nurse) a.face = D < 6 && b.z > -92.6 ? Math.atan2(b.x - a.x, b.z - a.z) : 0; a.rest = a === doctor ? 'sit' : a.until > this.t ? 'talk' : this.talking === a ? 'idle' : D < 5 && this.t < (a.waved ?? 0) ? 'wave' : 'idle'; if (a === nurse && playing && D < 5 && b.z > -92.6 && this.t > (a.again ?? 0)) { a.again = this.t + 60; a.waved = this.t + 1.6; } } this.story.live_.call({ t: this.busy ? this.story.t : this.t }, a, dt); if (d < 30 || this.busy) a.update(dt); }
    // The heart on the screen
    if (d < 24 || this.busy) { const g = this.ecg, P = 26, x0 = this.ecgAt, x1 = x0 + dt * 38, y = x => { const k = (x % P + P) % P / P, w = this.weak ? .7 : 1; return 42 - w * (k > .3 && k < .36 ? -7 : k >= .36 && k < .44 ? 30 : k >= .44 && k < .5 ? -12 : k > .62 && k < .78 ? 6 * Math.sin((k - .62) / .16 * 3.14) : 0); }; g.fillStyle = '#07130f'; g.fillRect(x1 % 128, 0, 9, 80); g.strokeStyle = '#5dffa0'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x0 % 128, y(x0)); if (x1 % 128 > x0 % 128) g.lineTo(x1 % 128, y(x1)); g.stroke(); if (this.busy && this.spot < 84 && Math.floor((x1 - P * .4) / P) !== Math.floor((x0 - P * .4) / P)) sfx.beep?.(); this.ecgAt = x1; this.ecgMap.needsUpdate = true; }
    if (this.dripping) { this.fall = ((this.fall ?? 0) + dt * 1.5) % 1; this.drop.visible = true; this.drop.position.set(.13, 1.555 - this.fall ** 2 * .05, 0); } else this.drop.visible = false; if (this.worn > 0 && !this.busy && (this.worn -= dt) <= 0) this.wrap.removeFromParent();
  }
  later(s, run) { this.queue.push({ at: this.t + s, run }); }

  // ---- the talk box
  title(k) { return k === 'doctor' ? C.doctorName : C.nurseName; }
  speak(a, l) { ready([l[0]], a.key === 'nurse' ? 'f' : 'm'); $('askName').textContent = this.title(a.key); tell(l[0]); say(l[0], a.key, 1); const s = Math.max(1.5, lasts(l[0]) + .2); a.until = this.t + s; return s; }
  greet(a) { this.talking = a; this.queue = []; this.speak(a, a.key === 'nurse' ? WARD.hello : WARD.sit); ready([WARD.come[0]], 'f'); }
  gone() { this.talking = null; this.queue = []; }
  menu() { const ill = save.health < 97, list = []; if (ill) list.push(['treat', C.treat(rupees(FEE)), save.bank < FEE]); else list.push(['look', C.check(rupees(LOOK)), save.bank < LOOK]); list.push(['state', C.state(Math.round(save.health))], ['bye', C.bye]); return list; }
  answer(a, id) {
    if (id === 'bye') return 'bye'; if (id === 'state') { this.popup(C.how(Math.round(save.health))); return; } const cost = id === 'treat' ? FEE : LOOK; if (!this.pay(cost)) return; this.pass(a, 'note100'); const s = a.key === 'nurse' ? this.speak(a, WARD.come) : .9; this.later(s, () => { this.part(); this.visit(); }); return 'wait';
  }

  // ---- in front of the camera
  // One line, spoken by somebody of the hospital or by the player.
  async line(s, k, l) { const a = k === 'hero' ? s.person('hero') : this.staff[k]; await s.line(a, k, l[0]); }
  hide() { for (const m of [this.pad, this.roll, this.needle, this.packet, this.scope, this.bell, this.tube]) m.visible = false; this.dripping = false; this.quiltOff = false; }
  begin(s, x) { this.people(); this.busy = true; this.spot = x; this.others.visible = true; s.focus = { x, z: -90.5 }; }
  end(s) { this.busy = false; this.weak = false; this.hide(); this.restore(s); const h = s.person('hero'); h.lie = 0; h.tweak = null; h.floor = F; h.rest = 'idle'; for (const a of Object.values(this.staff)) { a.tweak = null; this.home(a); } }
  bandage() { const a = this.walker.up.userData.arms[1].k; a.add(this.wrap); this.wrap.visible = true; this.worn = 420; }
  // The whole visit: talk, listen to the chest, treat, and a packet of medicine for the way home.
  visit() {
    const had = save.health, ill = had < 97, bad = had < 60; if (this.story.busy) { save.health = 100; store(); this.popup(C.better(Math.round(100 - had))); return; }
    return this.story.playScene(async s => {
      try {
        const lines = [WARD.sit, WARD.breathe, ill ? bad ? WARD.big : WARD.small : WARD.fine, WARD.pills]; ready(lines.map(l => l[0]), 'm'); ready([WARD.sting[0], WARD.loose[0], WARD.done[0]], 'f'); ready([WARD.hurt[0], WARD.thanks[0], WARD.check[0]], save.look?.f ? 'f' : 'm');
        await s.fade(true); s.toFilm(); s.quick = false; s.dismissAll(); this.begin(s, 96.6); await this.consult(s, ill, bad); if (ill) { await s.fade(true); this.spot = 78.6; s.focus = { x: 79, z: -90.5 }; if (bad) await this.rest(s); else await this.dress(s); await s.fade(true); await this.goodbye(s); }
        save.health = 100; if (ill) save.energy = Math.max(save.energy, bad ? 80 : save.energy); if (ill) save.water = Math.max(save.water, 80); store(); s.clearSay(); await s.fade(true); s.quick = false; this.end(s); ill ? s.toPlay(81.6, -89.6, Math.PI / 2) : s.toPlay(94.6, -89.7, -Math.PI / 2); await s.fade(false);
      } finally { if (this.busy) this.end(s); }
    }).then(() => { if (ill) { this.popup(C.better(Math.round(100 - had))); sfx.pay(); } else this.popup(C.fine); });
  }
  // Somebody who looks like the player and can sit and lie down in any clothes. In bed the cap comes off.
  patient(s, bed) { this.restore(s); this.real = s.person('hero'); this.real.shown = false; const l = seatedLook(this.walker.look ?? {}), a = new Athlete(bed ? { ...l, cap: undefined, brim: undefined, santa: undefined, glasses: undefined } : l, this.scene); a.face_ = liveFace(a.p, gloss); a.name = 'hero'; s.hero = this.sick = a; }
  restore(s) { if (!this.sick) return; if (this.wrap.parent) this.wrap.removeFromParent(); this.sick.face_.gone(); this.sick.gone(); this.sick = null; s.hero = this.real; this.real = null; s.hero.shown = true; if (this.worn > 0) this.bandage(); }
  sitDown(s, x, z, h, y) { const a = s.place('hero', x, z, h); a.floor = a.y = y; a.rest = 'sit'; a.face = h; a.lie = 0; a.tweak = null; return a; }
  async consult(s, ill, bad) {
    this.patient(s); const { doctor: D, nurse: N } = this.staff, { x, z } = DESK, H = this.sitDown(s, x, z + 1.05, Math.PI, SEAT); this.home(N); this.home(D); if (bad) H.tweak = p => { p.userData.torso.rotation.x += .2; }; s.fade(false);
    await s.shot([94.1, 2.05, -88.4], [97.3, 1.0, -92.2], { to: [94.7, 1.75, -89.4], look: [97.3, 1.1, -92.1], fov: 50, time: 2.4 }); s.shot([96.62, 1.52, -90.7], [97.36, 1.24, -93.2], { to: [96.7, 1.48, -91.0], fov: 38, end: 34, time: 4 }); await this.line(s, 'doctor', WARD.sit); s.shot([96.62, 1.5, -93.3], [97.3, 1.2, -91.4], { to: [96.7, 1.46, -93.05], fov: 36, end: 32, time: 4 }); await this.line(s, 'hero', ill ? WARD.hurt : WARD.check); if (s.quick) return;
    // The cold end of the stethoscope on the chest, and two deep breaths
    D.floor = F; D.put(96.66, -91.62, .95); D.face = .95; D.rest = 'tend'; const t0 = s.t, spots = [[97.24, 1.02, -91.53], [97.36, 1.0, -91.53], [97.3, .94, -91.54]], at = v3(...spots[0]), ears = v3(), hand = v3(); H.tweak = p => { const k = Math.sin((s.t - t0) * 1.55); p.userData.torso.scale.set(1 + .02 * k, 1 + .012 * k, 1 + .055 * k); }; D.tweak = p => { const i = Math.floor((s.t - t0) / 1.5) % 3, lift = Math.sin(clamp(((s.t - t0) % 1.5) / .3, 0, 1) * Math.PI) * .05; at.lerp(v3(...spots[i]), .12); at.z = -91.53 - lift; touch(D, 1, at.x, at.y, at.z - .02); touch(D, 0, 97.16, 1.2, -91.2); this.bell.visible = this.scope.visible = true; this.bell.position.copy(at); this.bell.rotation.set(-Math.PI / 2, 0, 0); p.userData.torso.localToWorld(ears.set(0, .5, .1)); hand.copy(at); this.hose(this.scope, [ears, v3((ears.x + at.x) / 2, Math.min(ears.y, at.y) - .13, (ears.z + at.z) / 2 - .06), hand], .0055); };
    const thump = setInterval(() => { if (!s.quick && this.busy) sfx.heart?.(); }, 900); try { s.shot([98.5, 1.55, -92.0], [97.05, 1.18, -91.5], { to: [98.3, 1.45, -91.98], look: [97.1, 1.14, -91.5], fov: 44, end: 38, time: 6 }); await this.line(s, 'doctor', WARD.breathe); s.shot([97.75, 1.12, -92.25], [97.28, 1.0, -91.5], { to: [97.68, 1.1, -92.15], fov: 34, time: 3 }); await s.hold(2.4); } finally { clearInterval(thump); }
    D.tweak = null; this.bell.visible = this.scope.visible = false; D.rest = 'idle'; D.put(96.5, -91.75, 1.1); D.face = 1.1; H.tweak = bad ? H.tweak : null; s.shot([98.0, 1.62, -92.35], [96.5, 1.6, -91.72], { to: [97.85, 1.62, -92.3], fov: 38, end: 34, time: 5 }); D.rest = 'talk'; await this.line(s, 'doctor', ill ? bad ? WARD.big : WARD.small : WARD.fine); D.rest = 'idle';
  }
  hose(m, pts, r) { m.geometry.dispose(); m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, r, 6); m.frustumCulled = false; }
  // A clean wound and a fresh bandage, on the edge of the bed.
  async dress(s) {
    this.patient(s); const { nurse: N, doctor: D } = this.staff, z = BED[1], H = this.sitDown(s, 78.15, z + .3, 0, BEDTOP + .02); this.quiltOff = true; this.wrap.removeFromParent(); const E = v3(78.5, BEDTOP + .36, z + .62); N.floor = F; N.put(78.84, z + .98, -2.55); N.face = -2.55; N.rest = 'aid'; this.home(D); let step = 0, t1 = s.t;
    const wince = () => step === 1 ? Math.max(0, Math.sin((s.t - t1) * 3.4)) * .05 : 0; H.tweak = p => { touch(H, 1, E.x, E.y + wince() * .5, E.z, .3); p.userData.torso.rotation.y += .12; p.userData.torso.rotation.x -= wince(); };
    const mid = v3(), k0 = v3(), k1 = v3(), axis = () => { const k = H.p.userData.arms[1].k; k.updateWorldMatrix(true, false); k.localToWorld(k0.set(0, 0, 0)); k.localToWorld(k1.set(0, -.27, 0)); return mid.lerpVectors(k0, k1, .5); };
    N.tweak = () => { axis(); const T = s.t - t1; touch(N, 0, k1.x, k1.y - .04, k1.z - .05); if (step === 1) { const q = [mid.x + Math.sin(T * 7) * .025, mid.y + .05, mid.z + Math.cos(T * 7) * .025]; touch(N, 1, q[0] - .01, q[1] + .02, q[2] - .03); this.pad.visible = true; this.pad.position.set(...q); } else if (step === 2) { const a = T * 5.2, n = clamp(T / 3.1, 0, 1), c = v3().lerpVectors(k0, k1, .72 - .4 * n), q = [c.x + Math.cos(a) * .06, c.y + Math.sin(a) * .07, c.z + Math.cos(a) * .04]; touch(N, 1, q[0] - .01, q[1] + .01, q[2] - .03); this.roll.visible = true; this.roll.position.set(...q); this.roll.rotation.set(a, 0, 1.2); this.wrap.visible = true; this.wrap.scale.set(1, Math.max(.05, n), 1); this.wrap.position.y = -.2 * (1 - n); } else touch(N, 1, N.x - .15, 1.15, N.z - .2); };
    s.fade(false); await s.shot([77.75, 1.8, -88.5], [78.5, 1.05, -90.5], { to: [77.9, 1.65, -88.75], look: [78.5, 1.12, -90.45], fov: 48, time: 2 }); step = 1; t1 = s.t; s.shot([77.75, 1.62, -89.45], [78.5, 1.14, -90.38], { to: [77.85, 1.5, -89.6], look: [78.44, 1.15, -90.42], fov: 40, end: 33, time: 4 }); await this.line(s, 'nurse', WARD.sting); await s.hold(1); this.pad.visible = false;
    step = 2; t1 = s.t; H.p.userData.arms[1].k.add(this.wrap); s.shot([78.05, 1.45, -89.55], [78.42, 1.15, -90.4], { to: [78.1, 1.4, -89.7], fov: 30, end: 27, time: 3.6 }); await s.hold(3.3); step = 3; this.roll.visible = false; this.wrap.scale.set(1, 1, 1); this.wrap.position.y = 0; this.worn = 420; s.shot([77.6, 1.6, -90.0], [78.98, 1.55, -90.02], { to: [77.75, 1.58, -90.0], fov: 38, end: 35, time: 4 }); N.rest = 'idle'; N.tweak = null; await this.line(s, 'nurse', WARD.done);
  }
  layDown(s) { this.patient(s, true); const H = s.place('hero', 78.5, BED[1], Math.PI / 2); H.floor = H.y = BEDTOP + .11; H.rest = 'lie'; H.lie = 1; H.tweak = null; this.quiltOff = false; return H; }
  line2arm(H) { const e = v3(), k = H.p.userData.arms[0].k; k.updateWorldMatrix(true, false); k.localToWorld(e.set(0, -.12, .035)); const a = v3(76.85, F + 1.55, BED[1] + .74); this.tube.visible = true; this.hose(this.tube, [a, v3(76.88, F + 1.15, BED[1] + .72), v3(77.1, BEDTOP + .12, BED[1] + .56), v3((e.x + 77.1) / 2, e.y + .05, e.z + .06), e], .0035); }
  // An injection, and rest while the drip runs.
  async rest(s) {
    const { nurse: N, doctor: D } = this.staff, z = BED[1], H = this.layDown(s); this.weak = true; N.floor = F; N.put(77.25, z + .9, Math.PI); N.face = Math.PI; N.rest = 'aid'; D.floor = F; D.put(79.6, z + .5, -1.75); D.face = -1.75; D.rest = 'idle'; this.liquid.scale.y = 1; this.liquid.position.y = 0; let t1 = s.t, step = 0; const P = v3(77.38, BEDTOP + .24, z + .32);
    H.tweak = () => touch(H, 0, 77.66, BEDTOP + .27, z + .14); N.tweak = () => { const T = s.t - t1, n = step === 1 ? smooth(clamp(T / 1.1, 0, 1)) - smooth(clamp((T - 3) / .7, 0, 1)) : 0, x = P.x + .03 * (1 - n), y = P.y + .16 * (1 - n), q = z + .27 + .2 * (1 - n); if (step === 1) { this.needle.visible = T < 3.9; this.needle.position.set(x, y + .034, q + .03); this.needle.rotation.set(.95, 0, -.1); this.plunger.position.y = .062 - .045 * clamp((T - 1.2) / 1.5, 0, 1); touch(N, 0, x + .015, y + .1, q + .13); touch(N, 1, 77.2, BEDTOP + .25, z + .33); } else if (step === 2) { touch(N, 0, 77.45, BEDTOP + .4, z + .5); touch(N, 1, 76.92, F + 1.47, z + .76); } else { touch(N, 0, 77.75, BEDTOP + .26, z + .48); touch(N, 1, 77.55, BEDTOP + .24, z + .48); } };
    s.fade(false); await s.shot([80.9, 2.0, -88.6], [77.9, .95, -90.9], { to: [80.2, 1.75, -88.9], fov: 48, time: 2 }); step = 1; t1 = s.t; s.shot([78.3, 1.5, -90.1], [77.36, 1.04, -90.66], { to: [78.15, 1.4, -90.15], fov: 38, end: 29, time: 4 }); await this.line(s, 'nurse', WARD.loose); await s.wait(() => s.quick || s.t - t1 > 3.9); this.needle.visible = false; if (s.quick) return this.setHour((this.hour() + 2) % 24); step = 2; t1 = s.t; this.line2arm(H); this.dripping = true; s.shot([77.75, 1.6, -91.7], [77.02, 1.6, -90.2], { to: [77.6, 1.62, -91.5], look: [76.95, 1.66, -90.24], fov: 40, end: 32, time: 3.4 }); await s.hold(3.2);
    N.tweak = null; if (!s.quick) { s.shot([79.3, 1.9, -89.6], [77.3, .95, -90.95], { to: [79.0, 1.75, -89.8], look: [77.2, .95, -90.95], fov: 40, end: 34, time: 3 }); N.rest = 'idle'; N.put(79.2, z + 1.4, -2.4); N.face = -2.4; await s.hold(1.8); await s.fade(true); await s.card(C.later, 1.6); } this.setHour((this.hour() + 2) % 24); this.liquid.scale.y = .35; this.liquid.position.y = -.045; this.weak = false; if (s.quick) return; H.tweak = () => touch(H, 0, 77.66, BEDTOP + .27, z + .14); N.put(77.9, z + .95, Math.PI); N.face = Math.PI; await s.fade(false); s.shot([78.9, 1.55, -89.7], [77.6, 1.3, -90.6], { to: [78.7, 1.5, -89.8], fov: 44, end: 40, time: 4 }); await this.line(s, 'nurse', WARD.done);
  }
  // On their feet again: the doctor hands over the medicine.
  async goodbye(s) {
    this.restore(s);
    const { nurse: N, doctor: D } = this.staff, z = -89.7, H = s.place('hero', 80.1, z, Math.PI / 2); H.floor = H.y = F; H.lie = 0; H.tweak = null; H.rest = 'idle'; this.hide(); D.floor = F; D.put(81.22, z, -Math.PI / 2); D.face = -Math.PI / 2; D.rest = 'talk'; N.tweak = null; N.floor = F; N.put(80.0, z - 1.25, .9); N.face = .9; N.rest = 'idle'; let t1 = 1e9; const a = v3(), c = v3();
    const T = () => s.t - t1, give = () => smooth(clamp(T() / .6, 0, 1)) * (1 - smooth(clamp((T() - 1.5) / .5, 0, 1))), take = () => smooth(clamp((T() - .35) / .6, 0, 1)); D.tweak = () => { const k = give(); if (T() < 2.2) { touch(D, 0, 81.0 - .3 * k, 1.05 + .14 * k, z + .16 - .06 * k); D.hand(0, a); this.packet.visible = true; if (T() < 1.25) this.packet.position.copy(a); } this.packet.rotation.y = Math.PI / 2; }; H.tweak = () => { const k = take(); if (k <= 0) return; touch(H, 0, 80.32 + .28 * k * (1 - .6 * smooth(clamp((T() - 1.4) / .6, 0, 1))), 1.02 + .14 * k, z + .1); if (T() >= 1.25) this.packet.position.copy(H.hand(0, c)); };
    s.fade(false); const back = s.portrait ? 1.35 : 0; s.shot([80.3, 1.72, -88.15 + back], [80.66, 1.28, -89.7], { to: [80.45, 1.62, -88.2 + back], fov: 48, end: 44, time: 5 }); t1 = s.t + .5; await this.line(s, 'doctor', WARD.pills); D.rest = 'idle'; s.shot([81.35, 1.66, -88.95], [80.1, 1.54, -89.7], { to: [81.25, 1.64, -89.05], fov: 38, end: 35, time: 4 }); await this.line(s, 'hero', WARD.thanks); this.packet.visible = false;
  }
  // Out cold on the road, awake in bed.
  wake(done) {
    return this.story.playScene(async s => {
      try {
        ready([WARD.wake[0]], 'm'); ready([WARD.calm[0]], 'f'); ready([WARD.thanks[0]], save.look?.f ? 'f' : 'm'); $('filmFade').className = 'on'; s.toFilm(); s.quick = false; this.begin(s, 78.4); const { nurse: N, doctor: D } = this.staff, z = BED[1], H = this.layDown(s); this.weak = true; this.dripping = true; H.tweak = () => touch(H, 0, 77.66, BEDTOP + .27, z + .14); H.update(0); this.line2arm(H); this.liquid.scale.y = .5; this.liquid.position.y = -.03; this.wrap.scale.set(1, 1, 1); this.wrap.position.y = 0; this.worn = 420; H.p.userData.arms[1].k.add(this.wrap); this.wrap.visible = true;
        D.floor = F; D.put(78.0, z + .98, -2.85); D.face = -2.85; D.rest = 'talk'; N.floor = F; N.put(79.35, z + .35, -1.7); N.face = -1.7; N.rest = 'idle'; await s.pause(.5); $('filmCard').className = ''; H.shown = false; s.fade(false); // through the patient's own eyes
        await s.shot([76.95, BEDTOP + .3, z], [77.9, 3.0, z + .3], { to: [76.95, BEDTOP + .34, z], look: [78.1, 1.7, z + .9], fov: 66, end: 56, time: 2.8 }); s.shot([76.95, BEDTOP + .34, z], [78.1, 1.62, z + .95], { to: [76.97, BEDTOP + .36, z], fov: 54, end: 46, time: 5 }); await this.line(s, 'doctor', WARD.wake); H.shown = true; D.rest = 'idle'; s.shot([80.2, 1.75, -89.2], [77.9, 1.05, -90.8], { to: [79.8, 1.65, -89.3], fov: 44, end: 40, time: 5 }); await this.line(s, 'nurse', WARD.calm); s.shot([78.0, 1.5, -90.05], [77.05, .98, -90.95], { to: [77.9, 1.45, -90.1], fov: 36, end: 32, time: 4 }); await this.line(s, 'hero', WARD.thanks);
        s.clearSay(); await s.fade(true); s.quick = false; this.end(s); s.toPlay(80.4, -89.7, Math.PI / 2); await s.fade(false);
      } finally { if (this.busy) this.end(s); }
    }).then(done);
  }
}
const $ = id => document.getElementById(id);
