// The paint shop at work: choosing a colour while the vehicle turns in the booth, the painter with his spray gun, and the table with the papers.
import * as THREE from 'three';
import { Athlete, clamp, ease, smooth, turnTo } from './sport.js';
import { liveFace } from './people.js';
import { reach } from './models.js';
import { Builder, M, gloss, shared } from './builder.js';
import { COATS, HOODS, wearing } from './coat.js';
import { KINDS } from './vehicles.js';
import { AT, BOOTH, X, Z, F, FRONT, inBooth, near, sprayGun, mask } from './workshop.js';
import { MAX } from './papers.js';
import { words, line, LINES, colourOf, nameOf } from './paintwords.js';
import { plateText } from './labels.js';
import { el, press } from './bankui.js';
import { save } from './save.js';
import { funds } from './ledger.js';
import { rupees, T } from './text.js';
import { tell } from './talk.js';
import { say } from './voice.js';
import { sfx, sharedAudio } from './audio.js';
import { onLang } from './lang.js';

const $ = id => document.getElementById(id), hyp = Math.hypot, rnd = (a, b) => a + Math.random() * (b - a), v3 = new THREE.Vector3(), q3 = new THREE.Vector3(), BIG = ['bus', 'lorry'];
const PAINTER = { skin: 2, top: '#8b9aa3', bottom: '#3d4650', hair: '#1b1613', cap: '#c9472f', moustache: true, fine: true }, BOY = { skin: 1, top: '#c8a13a', bottom: '#4a4038', hair: '#120f0d', fine: true };
const halfOf = v => Math.max(...v.circles) + v.r;

// Drops of paint in the air: small and dense at the nozzle, wide and thin further on. Glints on the finished vehicle use the same points.
class Mist {
  constructor(scene, n, image, blending) {
    this.n = n; this.next = 0; const g = this.g = new THREE.BufferGeometry(), at = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a.array; }; this.p = at('position', 3); this.c = at('color', 4); this.s = at('grow', 1); this.l = Array.from({ length: n }, () => ({ t: 1, life: 1, vx: 0, vy: 0, vz: 0, a: 0, s0: 0, s1: 0 }));
    const m = new THREE.PointsMaterial({ map: image, vertexColors: true, transparent: true, depthWrite: false, size: 2.6, blending }); // a point of size 1 covers less than a metre
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('uniform float size;', 'uniform float size; attribute float grow;').replace('gl_PointSize = size;', 'gl_PointSize = size * grow;'); };
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; this.o.visible = false; this.o.renderOrder = 4; scene.add(this.o);
  }
  add(x, y, z, vx, vy, vz, color, a, s0, s1, life) { const i = this.next = (this.next + 1) % this.n, l = this.l[i]; Object.assign(l, { t: 0, life, vx, vy, vz, a, s0, s1 }); this.p.set([x, y, z], i * 3); this.c.set([color.r, color.g, color.b, 0], i * 4); this.o.visible = true; }
  tick(dt, drag = 2.2, twinkle = false) {
    if (!this.o.visible) return; let any = false; const f = Math.exp(-drag * dt); for (let i = 0; i < this.n; i++) { const l = this.l[i]; if (l.t >= l.life) { this.c[i * 4 + 3] = 0; this.s[i] = 0; continue; } any = true; l.t += dt; const k = Math.min(1, l.t / l.life); l.vx *= f; l.vy *= f; l.vz *= f; this.p[i * 3] += l.vx * dt; this.p[i * 3 + 1] += l.vy * dt; this.p[i * 3 + 2] += l.vz * dt; this.s[i] = twinkle ? l.s1 * Math.sin(Math.PI * k) : l.s0 + (l.s1 - l.s0) * Math.sqrt(k); this.c[i * 4 + 3] = l.a * (twinkle ? 1 : Math.min(1, k * 14) * (1 - k)); }
    for (const k of ['position', 'color', 'grow']) this.g.attributes[k].needsUpdate = true; this.o.visible = any;
  }
  clear() { for (const l of this.l) l.t = l.life; this.o.visible = false; }
}
const picture = draw => { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const soft = g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.4, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); };
const star = g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 14); q.addColorStop(0, '#fff'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); for (const [w, h] of [[31, 2.2], [2.2, 31]]) { const r = g.createRadialGradient(32, 32, 0, 32, 32, 31); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.beginPath(); g.ellipse(32, 32, w, h, 0, 0, 7); g.fill(); } };

// Air and paint rushing out of the gun, with the compressor humming behind it.
class Hiss {
  start() { const A = sharedAudio(); if (!A || this.on) return; const { ctx, out } = A, n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(), hi = ctx.createBiquadFilter(), g = ctx.createGain(), hum = ctx.createOscillator(), hl = ctx.createBiquadFilter(), hg = ctx.createGain(), beat = ctx.createOscillator(), bg = ctx.createGain();
    s.buffer = buf; s.loop = true; hi.type = 'bandpass'; hi.frequency.value = 5200; hi.Q.value = .55; g.gain.value = 0; s.connect(hi); hi.connect(g); g.connect(out); hum.type = 'sawtooth'; hum.frequency.value = 58; hl.type = 'lowpass'; hl.frequency.value = 210; hg.gain.value = 0; hum.connect(hl); hl.connect(hg); hg.connect(out); beat.frequency.value = 11; bg.gain.value = .02; beat.connect(bg); bg.connect(hg.gain); for (const o of [s, hum, beat]) o.start(); hg.gain.setTargetAtTime(.055, ctx.currentTime, .25); this.on = { ctx, g, hi, hg, bg, all: [s, hum, beat] }; }
  set(k, near) { const o = this.on; if (!o) return; o.g.gain.setTargetAtTime(k * .13, o.ctx.currentTime, k ? .02 : .05); o.hi.frequency.setTargetAtTime(4300 + near * 1700, o.ctx.currentTime, .1); }
  stop() { const o = this.on; if (!o) return; this.on = null; const t = o.ctx.currentTime; o.g.gain.setTargetAtTime(0, t, .06); o.hg.gain.setTargetAtTime(0, t, .3); o.bg.gain.setTargetAtTime(0, t, .2); for (const s of o.all) s.stop(t + 1.6); }
}

export class Respray {
  // o: scene, camera, town, me, walker, fleet, law, life, papers, popup, bubble, meet, part, enter(on), fade(on), seat(v), alight, open(), calm, coarse
  constructor(o) {
    Object.assign(this, o); this.t = 0; this.mode = ''; this.turn = this.spin = 0; this.body = this.hood = ''; this.ask = -1; this.later = null; this.from = null; this.mist = new Mist(this.scene, 230, picture(soft), THREE.NormalBlending); this.glint = new Mist(this.scene, 26, picture(star), THREE.AdditiveBlending); this.hiss = new Hiss(); this.hue = new THREE.Color();
    this.town.spots.push({ kind: 'paint', x: AT.guest[0], z: AT.guest[1], r: 1.6, label: () => words().talk, use: () => { this.crew(); this.meet(this.staff.baas); } }); $('paintBox').addEventListener('keydown', e => this.keys(e)); onLang(() => { if (this.mode) this.draw(); });
  }

  // ---- the people
  make(key, look, [x, z, h], gap) { const a = new Athlete(look, this.scene); a.face_ = liveFace(a.p, gloss); a.key = key; a.host = this; a.gap = gap; a.floor = F; a.put(x, z, h); a.home = a.face = h; return a; }
  crew() {
    if (this.staff) return; const baas = this.make('baas', PAINTER, AT.baas, 2.1), boy = this.make('boy', BOY, AT.boy, 1.4), head = baas.p.userData.torso; this.staff = { baas, boy };
    // Years of paint on the shirt, a mask, and the gun for later
    const b = new Builder(M.plain), l = Object.values(COATS); b.low = true; for (let i = 0; i < 22; i++) { const a = -1.25 + (i * 7 % 11) * .25, y = .05 + (i * 5 % 13) * .028, w = 1.02 + (y > .3 ? .1 : 0); b.ball(Math.sin(a) * .158 * w, y, Math.cos(a) * .118 * w, .011 + i % 4 * .007, .009 + i % 3 * .008, .008, l[i % 11], { ry: a, shade: 0 }); } head.add(b.mesh({ material: gloss })); this.mask = mask(); this.mask.visible = false; head.add(this.mask);
    this.gun = sprayGun(undefined, '#c4201a').mesh({ material: gloss }); this.gun.position.set(0, -.3, .035); this.gun.rotation.x = Math.PI / 2; this.gun.visible = false; baas.p.userData.arms[0].k.add(this.gun);
    // The boy rubs the shell of the three-wheeler down
    boy.tweak = p => { if (this.mode === 'spray') return; const k = this.t * 5.5, s = Math.sin(k); reach(p, 0, v3.set(-.1 + s * .09, .05 + Math.sin(k * .31) * .1, .43)); reach(p, 1, q3.set(.12 + s * .09, .0 + Math.sin(k * .31) * .1, .43)); p.userData.torso.rotation.x += .16; };
  }
  leaveAll() { if (!this.staff) return; for (const a of Object.values(this.staff)) { a.face_.gone(); a.gone(); } this.staff = null; }
  // What the painter says: on the panel, over his head or in the talk window.
  speak(k) { say(LINES[k][0], { pitch: .92, key: 'painter' }, 1); if (this.mode) { this.said = k; const e = $('paintBox').querySelector('.ptSaid'); if (e) e.textContent = line(k); } }
  title() { return words().baas; }
  greet() { this.talking = true; tell(line('hello')); say(LINES.hello[0], { pitch: .92 }, 1); }
  gone() { this.talking = false; }
  menu() { const W = words(), l = [['how', W.ask1], ['book', W.ask2]]; if (this.papers.owned().length) l.push(['sell', W.ask3]); return [...l, ['bye', W.leave]]; }
  answer(a, id) { if (id === 'bye') { tell(line('bye')); say(LINES.bye[0], { pitch: .92 }, 1); return 'bye'; } if (id === 'how') { tell(line('how')); say(LINES.how[0], { pitch: .92 }, 1); return; } this.part(); this.desk(); }

  // ---- driving in
  option() {
    const v = this.me.vehicle; if (!v || !this.open()) return null; const big = BIG.includes(v.kind), here = inBooth(v.x, v.z) || big && Math.abs(v.x - BOOTH.x) < 2.9 && v.z > Z && v.z < Z + 17.5; if (!here) { this.passed = null; return null; }
    return this.passed === v || Math.abs(v.speed) > 1.3 ? null : { text: words().paintIt, run: () => this.drive(v) };
  }
  // The police must not see where the vehicle goes.
  watched(v) { const b = this.me.body; return (this.law.stars > 0 || this.law.hot.has(v)) && this.law.eyes(b, 46); }
  refuse(k) { this.crew(); const a = this.staff.baas; say(LINES[k][0], { pitch: .92 }, 1); this.bubble(a, line(k)); this.popup(line(k)); }
  drive(v) {
    this.passed = v; const why = this.papers.hitch(v) || (this.watched(v) ? 'seen' : ''); if (why) return this.refuse(why);
    this.crew(); this.v = v; this.body = this.hood = ''; this.fresh = false; this.turn = -.62; this.spin = 0; this.enter(true); this.mode = 'wait'; $('paintBox').replaceChildren(); this.cut(() => {
      this.alight(); v.reset(BOOTH.x, BOOTH.z, 0); v.y = F; this.walker.reset(...AT.out); this.walker.y = .17; const a = this.staff.baas; a.put(X - 8.05, Z + 10.9, .7); a.face = .7; this.mode = 'pick'; this.look(); this.draw(); this.speak(this.law.hot.has(v) ? 'secret' : 'which'); if (!this.coarse) $('paintBox').querySelector('.ptHues button')?.focus({ preventScroll: true }); });
  }
  // Everything changes places while the screen is dark for a moment.
  cut(run) { this.fade(true); this.later = { at: this.t + .37, run: () => { run(); this.fade(false); } }; }
  look() { this.eye = null; }

  // ---- choosing
  next() { const c = { ...(this.v.coat ?? {}) }; if (this.body) c.body = COATS[this.body]; if (this.hood) c.hood = HOODS[this.hood]; return c; }
  price() { return this.body || !this.hood ? this.papers.cost(this.v) : Math.round(this.papers.cost(this.v) * .4 / 50) * 50; }
  choose(kind, k) { if (this[kind] === k) return; this[kind] = k; this.papers.try(this.v, this.next()); sfx.tick(); this.draw(); }
  // New paint has to go on the body before the police are fooled.
  ready() { return !!this.body || !!this.hood && !this.law.hot.has(this.v) && !this.law.stars; }
  pay() {
    const v = this.v; if (this.mode !== 'pick' || !this.ready()) return; if (this.watched(v)) return this.speak('seen'); const harm = v.under?.marks?.harm ?? 0; if (!this.life.pay(this.price())) return; const old = wearing(v.coat, () => KINDS[v.kind].make(...v.made)).lean.children.filter(o => o.isMesh && !o.isInstancedMesh).map(o => o.geometry), body = !!this.body;
    this.freed = body && (this.law.stars > 0 || this.law.hot.has(v)); if (body) this.papers.painted(v); else { this.papers.keep(v); this.papers.note(v); } this.hue.set(body ? COATS[this.body] : HOODS[this.hood]);
    // The new skin starts with the old colours, and takes on its own where the paint has been.
    this.wet = []; const skin = v.lean.children.filter(o => o.isMesh && !o.isInstancedMesh); old.forEach((g, i) => { const a = skin[i]?.geometry.attributes.color, b = g.attributes.color; if (a && b && a.count === b.count) { const to = a.array.slice(), from = b.array.slice(), z = skin[i].geometry.attributes.position, n = []; for (let k = 0; k < a.count; k++) if (Math.abs(to[k * 3] - from[k * 3]) + Math.abs(to[k * 3 + 1] - from[k * 3 + 1]) + Math.abs(to[k * 3 + 2] - from[k * 3 + 2]) > .004) n.push(k); a.array.set(from); a.needsUpdate = true; this.wet.push({ a, to, from, z, n: Uint32Array.from(n) }); } g.dispose(); });
    this.mode = 'spray'; this.s = { t: 0, harm, k: 0, sound: false }; this.gun.visible = this.mask.visible = true; this.staff.baas.back = true; this.draw(); this.speak('start'); if (harm > 4) for (const d of [.1, .5, .85]) setTimeout(() => { if (this.mode === 'spray') sfx.clack(900 + d * 700); }, d * 1000); this.hiss.start();
  }
  // How far the paint has come, from the back of the vehicle to its nose.
  spread(z) { for (const { a, to, from, z: P, n } of this.wet) { const c = a.array; for (let i = 0; i < n.length; i++) { const k = n[i], w = clamp((z - P.getZ(k)) / .55 + .5, 0, 1), e = w * w * (3 - 2 * w), j = k * 3; c[j] = from[j] + (to[j] - from[j]) * e; c[j + 1] = from[j + 1] + (to[j + 1] - from[j + 1]) * e; c[j + 2] = from[j + 2] + (to[j + 2] - from[j + 2]) * e; } a.needsUpdate = true; } }
  finish() {
    if (this.mode !== 'spray') return; for (const { a, to } of this.wet) { a.array.set(to); a.needsUpdate = true; } this.wet = []; this.hiss.stop(); this.gun.visible = this.mask.visible = false; const a = this.staff.baas, v = this.v; a.tweak = null; a.back = false; a.put(X - 8.05, Z + 10.9, .55); a.face = .55; a.play('clap', { loop: true }); this.clapped = this.t + 1.6; this.mode = 'done'; this.fresh = true; this.turn = 0; this.look(); this.draw(); this.speak('shine'); sfx.near?.(); this.shine = this.t + 2.6;
    if (!this.coarse) $('paintBox').querySelector('.main:not(:disabled), .plain')?.focus({ preventScroll: true });
  }
  spray(dt) {
    const s = this.s, v = this.v, a = this.staff.baas, L = halfOf(v), side = v.r + .78, T0 = this.calm ? .3 : .8, T1 = this.calm ? 2.6 : 6.6; s.t += dt; const k = clamp((s.t - T0) / (T1 - T0), 0, 1);
    v.h += turnTo(v.h, 0) * ease(4, dt); v.place(0, F);
    // Along the far side, then round the nose
    const p1 = L * 2 + .1, p2 = side + .2, all = p1 + p2, d = k * all, on = s.t > T0 && s.t < T1, x = d < p1 ? side : side - (d - p1), z = d < p1 ? -L + d : L + .82 * smooth(clamp((d - p1) / .6, 0, 1)); if (s.t <= T0 + .02) { a.put(BOOTH.x + side, BOOTH.z - L, -Math.PI / 2); } else a.go(BOOTH.x + x, BOOTH.z + z, 1.7); a.face = d < p1 ? -Math.PI / 2 : -Math.PI / 2 - Math.PI / 2 * smooth(clamp((d - p1) / .9, 0, 1));
    this.spread(this.calm ? (k * 2 - 1) * (L + .6) : d < p1 ? -L - .3 + d * (L + .5) / L * .98 : L + .5 + (d - p1));
    const swing = Math.sin(s.t * 3.6), pull = on && s.t % 1.25 < 1.1; a.tweak = p => { reach(p, 0, v3.set(-.12 + Math.cos(s.t * 1.8) * .03, (v.kind === 'bike' || v.kind === 'cycle' ? -.02 : .16) + swing * .17, .47)); p.userData.torso.rotation.y += swing * .05; }; if (pull !== s.sound) { s.sound = pull; this.hiss.set(pull ? 1 : 0, Math.random()); }
    if (pull) {
      this.gun.updateWorldMatrix(true, false); this.gun.localToWorld(v3.set(0, .06, .12)); const lit = 1.25 - .45 * shared.night.value, c = this.c_ ??= new THREE.Color(); c.copy(this.hue).lerp(WHITE, .2).multiplyScalar(lit); const sn = Math.sin(a.h), cs = Math.cos(a.h); s.n = (s.n ?? 0) + dt * (this.calm ? 26 : 74); for (; s.n > 1; s.n--) { const e = rnd(-.16, .16), u = rnd(2.2, 3.4), up = -swing * .5 + rnd(-.3, .3); if (Math.random() < .62) this.mist.add(v3.x, v3.y, v3.z, (sn + cs * e) * u, up, (cs - sn * e) * u, c, rnd(.5, .85), .1, rnd(.6, 1.1), rnd(.5, 1.1)); else { // the cloud that hangs round the place being painted
        const w = d < p1 ? clamp(z, -L, L) : L * .8; this.mist.add(BOOTH.x + rnd(-1, 1) * (v.r + .35), F + rnd(.5, 1.9), BOOTH.z + w + rnd(-.3, 1.1), rnd(-.3, .3), rnd(-.05, .25), rnd(-.1, .5), c, rnd(.26, .46), .5, rnd(1.3, 2.3), rnd(1, 2.1)); } }
    }
    if (s.t > T1 + (this.calm ? .3 : .9)) this.finish();
  }
  glints(dt) { if (this.t > this.shine || this.calm) return; const v = this.v; if (Math.random() < dt * 11) { const s = Math.sin(v.h), c = Math.cos(v.h), L = halfOf(v), a = rnd(-1, 1) * v.r * .95, b = rnd(-1, 1) * L * .92; this.glint.add(v.x + c * a + s * b, F + rnd(.55, v.kind === 'van' ? 1.9 : 1.35), v.z - s * a + c * b, 0, .05, 0, WHITE, .95, 0, rnd(.35, .7), rnd(.35, .6)); } }

  // ---- leaving
  // One step back: a question first, then the panel. While he sprays it means: be quick.
  back() { if (this.later) return; if (this.mode === 'spray') return this.finish(); if (this.ask >= 0) { this.ask = -1; return this.draw(); } if (this.mode === 'cert' && !this.v) { this.mode = 'papers'; return this.draw(); } this.leave(); }
  leave() {
    if (this.later || !this.mode) return; const v = this.v; this.hiss.stop(); if (!v) { this.close(); return; } this.mode = 'wait'; $('paintBox').replaceChildren(); this.cut(() => { this.papers.undo(v); v.reset(BOOTH.x, Z + 13.1, 0); this.close(); this.seat(v); });
  }
  close() { const a = this.staff?.baas; if (a) { a.tweak = null; a.act = null; a.back = false; a.put(...AT.baas); a.face = a.home; this.gun.visible = this.mask.visible = false; } this.hiss.stop(); this.mist.clear(); this.glint.clear(); this.mode = ''; this.v = null; this.ask = -1; this.wet = []; this.enter(false); }
  // Thrown out of it all: back to the first page, or fainted.
  reset() { this.later = null; if (this.v) this.papers.undo(this.v); const a = this.staff?.baas; this.hiss.stop(); this.mist.clear(); this.glint.clear(); this.mode = ''; this.v = null; this.passed = null; if (a) { a.tweak = null; a.act = null; a.put(...AT.baas); a.face = a.home; this.gun.visible = this.mask.visible = false; } }

  // ---- the table with the papers
  desk() { this.v = null; this.enter(true); this.mode = 'papers'; this.ask = -1; this.look(); const a = this.staff.baas; a.face = a.home; this.draw(); this.speak('book'); if (!this.coarse) $('paintBox').querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
  // Painted ones close by that nobody has papers for, and those that are still looked for.
  waiting() { return this.fleet.filter(v => hyp(v.x - X, v.z - Z - 10) < 45 && (this.papers.loose(v) || this.law.hot.has(v))); }
  register(v) { const fee = this.papers.fee(v); if (!this.papers.register(v)) return this.draw(); this.fee = fee; this.paper = v; this.mode = 'cert'; this.draw(); this.speak('stamp'); setTimeout(() => sfx.clack(420), 620); if (this.v) { this.turn = 0; } if (!this.coarse) $('paintBox').querySelector('button')?.focus({ preventScroll: true }); }
  sell(i) { const v = this.fleet[i], n = nameOf(v), mine = this.v === v, got = this.papers.sell(i); this.ask = -1; if (!got) return this.draw(); sfx.pay(); this.note = words().sold(n, rupees(got)); if (mine) this.v = null; this.draw(); this.speak('sold'); }

  // ---- what stands on the screen
  keys(e) {
    const g = e.target.closest?.('.ptHues'), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, KeyD: 1, KeyS: 1, KeyA: -1, KeyW: -1 }[e.code]; if (!g || !step) return; e.preventDefault(); const l = [...g.children], i = (l.indexOf(e.target) + step + l.length) % l.length; l[i].focus(); l[i].click();
  }
  hues(kind, list, names, now) {
    const at = this[kind], keys = Object.keys(list), cur = keys.find(k => list[k] === now), g = el('div', 'ptHues', ...keys.map((k, i) => { const b = press('', '', () => this.choose(kind, k)); b.style.setProperty('--c', list[k]); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', at === k); b.setAttribute('aria-label', names[k] + (k === cur ? `, ${words().now}` : '')); b.title = names[k]; b.dataset.k = `${kind}:${k}`; b.tabIndex = (at ? at === k : i === 0) ? 0 : -1; if (k === cur) b.classList.add('cur'); return b; })); g.setAttribute('role', 'radiogroup'); const h = el('h3', '', words()[kind], el('span', '', at ? names[at] : '')); h.id = `pt_${kind}`; g.setAttribute('aria-labelledby', h.id); return [h, g];
  }
  head(title, sub) { const said = el('p', 'ptSaid', this.said ? line(this.said) : ''); said.setAttribute('role', 'status'); return el('header', '', el('div', '', el('small', '', sub ?? words().name), el('h2', '', title)), el('b', 'ptCash', el('small', '', words().cash('').trim()), rupees(save.bank)), said); }
  draw() {
    const box = $('paintBox'), W = words(), at = document.activeElement?.dataset?.k, top = box.querySelector('.ptScroll')?.scrollTop ?? 0, v = this.v, P = this.papers, money = funds(); box.className = this.mode === 'spray' ? 'spray' : 'panel'; if (this.mode === 'wait' || !this.mode) return;
    if (this.mode === 'spray') { const b = press('plain', W.skip, () => this.finish()); box.replaceChildren(b); if (!this.coarse) b.focus({ preventScroll: true }); return; }
    if (this.mode === 'pick') {
      const n = this.price(), hot = this.law.hot.has(v), notes = [hot ? W.hot : '', hot || this.law.stars ? W.stars : '', P.damage.of(v) > 4 || v.under?.marks?.harm > 4 ? W.incl : ''].filter(Boolean);
      box.replaceChildren(this.head(nameOf(v)), el('div', 'ptScroll', ...this.hues('body', COATS, W.colours, v.coat?.body), ...(v.kind === 'tuk' ? this.hues('hood', HOODS, W.hoods, v.coat?.hood ?? HOODS.black) : []), ...notes.map(t => el('p', 'small', t))), el('footer', '', press('main', !this.ready() ? W.pick : money < n ? `${W.pay(rupees(n))}` : W.pay(rupees(n)), () => this.pay(), !this.ready() || money < n), money < n ? el('p', 'ptPoor', W.poor) : null, P.loose(v) ? this.regButton(v, W.reg) : null, press('plain', W.leave, () => this.leave())));
    } else if (this.mode === 'done') {
      const open = P.loose(v), free = !P.full(); box.replaceChildren(this.head(W.done, nameOf(v)), el('div', 'ptScroll', el('p', '', this.freed ? W.freed : W.yours), open ? el('p', '', W.noPaper) : null, open && !free ? el('p', 'ptPoor', `${W.full}. ${W.fullText}`) : null, open && !free ? this.list() : null), el('footer', '', open ? this.regButton(v, W.reg) : null, press(open ? 'plain' : 'main', W.out, () => this.leave()), press('plain', W.again, () => { this.mode = 'pick'; this.body = this.hood = ''; this.turn = -.62; this.draw(); this.speak('which'); })));
    } else if (this.mode === 'cert') {
      const p = this.paper, c = W.cert, plate = p.coat?.plate != null ? plateText(p.coat.plate) : c.noPlate, row = (a, b, k = '') => el('div', k, el('dt', '', a), el('dd', '', b)); const paper = el('div', 'ptCert', el('small', '', 'ගම වටේ · GAMA WATE'), el('h3', '', c.title), el('dl', '', row(c.owner, save.name || W.noName), row(c.kind, T.vehicle[p.kind]), row(c.colour, colourOf(p)), row(c.fee, rupees(this.fee)), row(c.plate, plate, 'plate')), el('i', 'stamp', c.stamp)); box.replaceChildren(this.head(W.registered(nameOf(p))), el('div', 'ptScroll', paper), el('footer', '', press('main', v ? W.out : W.back, () => this.back())));
    } else box.replaceChildren(this.head(W.tabs.papers), el('div', 'ptScroll', this.note ? el('p', 'ptNote', this.note) : null, this.list(), ...this.others(), el('p', 'small', W.rule), el('p', 'small', W.how)), el('footer', '', press('plain', W.leave, () => this.leave())));
    if (this.mode !== 'papers') this.note = ''; const s = box.querySelector('.ptScroll'); if (s) s.scrollTop = top; if (at) box.querySelector(`[data-k="${at}"]`)?.focus({ preventScroll: true });
  }
  regButton(v, text) { const n = this.papers.fee(v); return press('main', text(rupees(n)), () => this.register(v), this.papers.full() || funds() < n); }
  // The vehicles in the player's name, each with what it would bring. Selling asks once more.
  list() {
    const W = words(), l = this.papers.owned(), pips = el('span', 'ptPips', ...Array.from({ length: Math.max(MAX, l.length) }, (_, i) => el('i', i < l.length ? 'on' : ''))); return el('section', 'ptOwn', el('h3', '', W.mine, el('span', '', W.count(l.length, MAX)), pips), l.length ? el('ul', '', ...l.map(([i, v]) => {
      const n = rupees(this.papers.value(v)), dot = el('i', 'dot'); dot.style.setProperty('--c', v.coat?.body ?? (v.made[2] === 'new' ? '#12693a' : v.made[0])); if (this.ask === i) return el('li', 'ask', el('div', '', el('b', '', W.ask(nameOf(v))), el('span', '', W.askText(n) + (this.papers.damage.of(v) > 8 ? ` ${W.dented}` : ''))), el('div', 'row', press('main', W.yes, () => this.sell(i)), press('plain', W.no, () => { this.ask = -1; this.draw(); })));
      return el('li', '', dot, el('div', '', el('b', '', nameOf(v)), el('span', '', v.coat?.plate != null ? plateText(v.coat.plate) : `${v.top} km/h`)), press('plain', W.sell(n), () => { this.note = ''; this.ask = i; this.draw(); $('paintBox').querySelector('.ask .plain')?.focus({ preventScroll: true }); }, !this.papers.canSell(i))); })) : el('p', 'small', W.none));
  }
  others() {
    const W = words(), l = this.waiting(); if (!l.length) return []; return [el('section', 'ptOwn', el('h3', '', W.waiting), el('ul', '', ...l.map(v => { const dot = el('i', 'dot'), hot = !this.papers.loose(v); dot.style.setProperty('--c', v.coat?.body ?? v.made[0]); return el('li', '', dot, el('div', '', el('b', '', nameOf(v)), el('span', '', hot ? W.unpainted : this.papers.full() ? W.full : funds() < this.papers.fee(v) ? W.poor : '')), hot ? null : press('main', W.regShort(rupees(this.papers.fee(v))), () => this.register(v), this.papers.full() || funds() < this.papers.fee(v))); })))];
  }

  // ---- every frame
  tick(dt) {
    this.t += dt; if (this.later && this.t > this.later.at) { const l = this.later; this.later = null; l.run(); } const b = this.me.body, d = hyp(b.x - X, b.z - Z - 9); if (d < 46) this.crew(); else if (d > 58 && !this.mode) this.leaveAll(); if (!this.staff || !dt) return; const { baas, boy } = this.staff;
    if (!this.mode) { baas.face = d < 9 ? Math.atan2(b.x - baas.x, b.z - baas.z) : baas.home; baas.rest = this.talking ? 'talk' : d < 9 ? 'idle' : this.t % 24 < 12 ? 'fold' : 'hips'; } else if (this.mode === 'papers' || this.mode === 'cert') baas.rest = this.v ? 'hips' : 'idle'; else if (this.mode !== 'spray') { baas.rest = 'hips'; if (baas.act && this.t > this.clapped) baas.act = null; }
    if (this.mode === 'spray') this.spray(dt); const v = this.v; if (v && ['pick', 'done', 'cert'].includes(this.mode)) { if (!this.calm) this.turn += this.spin * dt; this.spin += ((this.mode === 'cert' ? 0 : .28) - this.spin) * ease(1.2, dt); if (this.mode === 'cert') this.turn += turnTo(this.turn, -.3) * ease(3, dt); v.h = this.turn; v.place(0, F); } if (this.mode === 'done') this.glints(dt);
    baas.update(dt); boy.update(dt); this.mist.tick(dt); this.glint.tick(dt, 2, true);
  }
  // The part of the screen the panel leaves free shows the vehicle, or the painter at his table.
  view(cam, dt, portrait, lx) {
    if (this.mode === 'wait' || !this.mode) return; const box = $('paintBox').getBoundingClientRect(), w = innerWidth, h = innerHeight, panel = this.mode !== 'spray', low = panel && box.width > w * .8, fw = !panel || low ? w : Math.max(80, box.left), fh = low ? Math.max(80, box.top) : h, v = this.v; if (Math.abs(lx) > .1 && v) { this.turn += lx * .009; this.spin = 0; }
    const f = portrait ? 58 : 42, T = this.want ??= { p: new THREE.Vector3(), l: new THREE.Vector3() }, fit = (tall, wide) => Math.max(tall / (fh / h), wide / (fw / h)) / 2 / Math.tan(f * Math.PI / 360);
    if (v && this.mode !== 'spray') { const L = halfOf(v), tall = ({ tuk: 2.1, van: 2.35, tractor: 2.3, cycle: 1.4, bike: 1.5 })[v.kind] ?? 1.9, D = Math.max(3.4, fit(tall * 1.15, L * 2.12)); T.l.set(BOOTH.x, F + tall * .43, BOOTH.z); T.p.set(BOOTH.x + D * .1, F + tall * .43 + D * .17, BOOTH.z + D * .98); }
    else if (v) { const k = this.calm ? .5 : smooth(clamp(this.s.t / 7.5, 0, 1)), L = halfOf(v), D = portrait ? 8.2 : 5.6 + L * .35; T.l.set(BOOTH.x + .25 - k * .3, F + .95, BOOTH.z + .1 + k * .35); T.p.set(BOOTH.x - 1.9 + k * 1.3, F + 1.95 - k * .3, BOOTH.z + D); }
    else { const D = Math.max(2.5, fit(1.35, 1.7)); T.l.set(X + 2.75, F + 1.2, Z + 8.4); T.p.set(X + 2.75 - D * .3, F + 1.55, Z + 8.4 + D * .95); }
    const E = this.eye ??= { p: T.p.clone(), l: T.l.clone(), ox: (w - fw) / 2, oy: (h - fh) / 2 }, k = ease(this.calm ? 60 : 3.4, dt); E.p.lerp(T.p, k); E.l.lerp(T.l, k); E.ox += ((w - fw) / 2 - E.ox) * k; E.oy += ((h - fh) / 2 - E.oy) * k; cam.position.copy(E.p); cam.lookAt(E.l); cam.fov = f; cam.setViewOffset(w, h, E.ox, E.oy, w, h); cam.updateProjectionMatrix();
  }
}
const WHITE = new THREE.Color('#ffffff');
