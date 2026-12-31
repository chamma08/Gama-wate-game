// The story: people with something to ask, scenes filmed inside the village, and tasks between them.
import * as THREE from 'three';
import { Athlete, turnTo, clamp, ease, smooth, mark } from './sport.js';
import { person, pose, settle, seatedLook } from './models.js';
import { liveFace } from './people.js';
import { Builder, M, gloss } from './builder.js';
import { sfx, hush } from './audio.js';
import { say, ready, lasts } from './voice.js';
import { save, store } from './save.js';
import { count } from './stats.js';
import { shown, onLang } from './lang.js';
import { Runner, along } from './runner.js';
import { PITCH, COURT, WADIYA, COUNTER } from './town.js';
import { park, setDown } from './parking.js';
import { LAW, rupees } from './text.js';
import { Patrol, OFFICER } from './patrol.js';
import { AT } from './station.js';
import { Cabin, conductor } from './crew.js';
import { V } from './village-text.js';
import { GANG, GANGSTERS, GANG_SIZE, GANG_PARTS } from './gang.js';
import { LINES, SAY, TITLES, NAMES, voiceOf, FUND, GAIN, CREDITS, ABOUT, JOBS } from './script.js';

// A sheet of old paper with somebody's words on it.
function letter(text, from) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 720; c.height = 520; const r = (a, b) => a + Math.random() * (b - a); g.fillStyle = '#eaddb8'; g.fillRect(0, 0, 720, 520); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(120,84,36,${r(.01, .05)})`; g.beginPath(); g.arc(r(0, 720), r(0, 520), r(2, 26), 0, 7); g.fill(); } const e = g.createRadialGradient(360, 260, 200, 360, 260, 450); e.addColorStop(0, 'rgba(110,74,30,0)'); e.addColorStop(1, 'rgba(110,74,30,.42)'); g.fillStyle = e; g.fillRect(0, 0, 720, 520); g.fillStyle = 'rgba(90,60,25,.16)'; g.fillRect(0, 259, 720, 3); g.fillRect(359, 0, 3, 520);
  g.strokeStyle = 'rgba(70,90,130,.22)'; g.lineWidth = 1.5; for (let y = 118; y < 500; y += 68) { g.beginPath(); g.moveTo(40, y); g.lineTo(680, y); g.stroke(); } g.fillStyle = '#23305c'; g.font = 'italic 500 44px "Gemunu Libre", "Noto Sans Sinhala", serif'; let line = '', y = 106; const put = () => { g.save(); g.translate(62 + r(-4, 4), y); g.rotate(r(-.008, .008)); g.fillText(line.trim(), 0, 0); g.restore(); y += 68; line = ''; };
  for (const w of text.replace(/["“”]/g, '').split(' ')) { if (line && g.measureText(line + w).width > 590) put(); line += w + ' '; } put(); g.textAlign = 'right'; g.font = g.font.replace('44px', '50px'); g.fillText(from, 640, 446); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(.36, .26, 1, 1), new THREE.MeshStandardMaterial({ map: t, roughness: .95, side: THREE.DoubleSide, emissive: '#fff', emissiveMap: t, emissiveIntensity: .25 }));
}

const $ = id => document.getElementById(id), STOP = Symbol('stopped'), v3 = (...a) => new THREE.Vector3(...a), WOMEN = ['cook', 'achchi', 'dilini', 'nurse', 'emma', 'teacher', 'nethmi', 'tharushi', 'ishara', 'chamma'];
export const LOOKS = {
  ...GANGSTERS,
  police: { ...OFFICER(0), fine: true },
  siri: { skin: 2, top: '#e9e2d0', bottom: '#4a5a3c', hair: '#a9a49a', moustache: true, skirt: true, fine: true }, mudalali: { skin: 0, top: '#efe7d4', bottom: '#6b2a2a', hair: '#5a5650', moustache: true, skirt: true, fine: true },
  wickrama: { skin: 1, top: '#dfe6ee', bottom: '#1f232b', hair: '#17130f', prop: 'office', fine: true }, bandu: { skin: 0, top: '#a8432c', bottom: '#2b3542', hair: '#151210', moustache: true, fine: true },
  cook: { skin: 1, top: '#c79a2e', bottom: '#5b2a68', hair: '#151210', skirt: true, female: true, sash: '#5b2a68', fine: true }, sandun: { skin: 1, top: '#2f7d4a', bottom: '#23303f', hair: '#120f0d', fine: true },
  achchi: { skin: 2, top: '#e6e1d6', bottom: '#4f6f8f', hair: '#b9b4aa', skirt: true, female: true, sash: '#4f6f8f', fine: true }, mahout: { skin: 0, top: '#7a5a3a', bottom: '#8a3a2a', hair: '#151210', skirt: true, fine: true },
  chaminda: { skin: 1, top: '#2f7f86', bottom: '#4a3a2c', hair: '#151210', fine: true }, ranga: { skin: 2, top: '#31343b', bottom: '#4a5563', hair: '#120f0d', moustache: true, fine: true }, silva: { skin: 1, top: '#f4f2ec', bottom: '#5a1f24', hair: '#2a2522', moustache: true, sleeves: true, fine: true },
  dilini: { skin: 1, top: '#f1ece0', bottom: '#f1ece0', skirt: true, hair: '#151210', female: true, prop: 'bride', fine: true }, nurse: { skin: 0, top: '#f6f7f8', bottom: '#f6f7f8', skirt: true, hair: '#17130f', female: true, prop: 'nurse', fine: true }, doctor: { skin: 1, top: '#f2f4f3', bottom: '#2b3542', hair: '#4a4540', glasses: 'clear', moustache: true, sleeves: true, prop: 'doctor', fine: true }, emma: { skin: '#d9a585', top: '#d58a2c', bottom: '#c4b48a', hair: '#a8643a', female: true, prop: 'tourist', fine: true }, teacher: { skin: 1, top: '#2f7f6a', bottom: '#2f7f6a', skirt: true, hair: '#17130f', female: true, sash: '#d9b13a', fine: true },
  nethmi: { skin: 1, top: '#8fae4a', bottom: '#35617c', skirt: true, hair: '#151210', female: true, style: 'plait', fine: true }, tharushi: { skin: 0, top: '#a84a63', bottom: '#23303f', hair: '#1d1310', female: true, style: 'loose', fine: true }, ruwan: { skin: 2, top: '#2f7f86', stripe: '#efe9da', bottom: '#6f7f93', hair: '#120f0d', style: 'curly', beard: 'stubble', fine: true }, kavindu: { skin: 0, top: '#e9e2d0', bottom: '#2b3542', hair: '#17110e', style: 'long', beard: 'goatee', moustache: true, fine: true },
  gardener: { skin: 2, top: '#8a7a4a', bottom: '#3f5a3a', hair: '#7a756c', skirt: true, moustache: true, fine: true }, kasun: { skin: 0, top: '#f1eee4', bottom: '#2b3542', hair: '#151210', cap: '#1f4585', fine: true }, baas: { skin: 2, top: '#d9d2bf', bottom: '#4a5563', hair: '#4f4a44', cap: '#d9a422', moustache: true, fine: true },
  seeya: { skin: 2, top: '#efe9da', bottom: '#e6dfcc', hair: '#e9e6df', moustache: true, skirt: true, fine: true }, amma: { skin: 1, top: '#b5533a', bottom: '#8a3a52', skirt: true, hair: '#151210', female: true, sash: '#8a3a52', fine: true }, little: { skin: 1, top: '#6b9bc9', bottom: '#2b3550', hair: '#151210', cap: '#c8372b' },
  kid0: { skin: 1, top: '#f3f1ea', bottom: '#1f3f7a', hair: '#151210' }, kid1: { skin: 0, top: '#f3f1ea', bottom: '#f3f1ea', skirt: true, hair: '#151210', female: true }, kid2: { skin: 2, top: '#f3f1ea', bottom: '#1f3f7a', hair: '#1a1512' },
}, SIZE = { ...GANG_SIZE, sandun: .84, achchi: .94, little: .6, kid0: .68, kid1: .64, kid2: .72 };
// Where each person waits when they have something to say: x, z and which way they look.
const POST = { siri: [-6, -114.2, 1.2], bandu: [-81.5, 103.6, .2], sandun: [PITCH.x - 6, PITCH.z + PITCH.rz + 1.9, .5], achchi: [-39.6, 58.4, .3], mahout: [180.6, -9.4, 5.6], chaminda: [COURT.x + 11, COURT.z - 5.4, 5.4], mudalali: [...COUNTER, 2] };
// Whoever stands behind a counter is spoken to from this side of it.
const front = ([x, z, h, far = 0]) => [x + Math.sin(h) * far, z + Math.cos(h) * far];
// Everything somebody may ask for. after: how many parts of the story come first. The main ones follow each other, the rest wait until the player likes.
const main = (n, who, hour, pay, post = POST[who]) => ({ id: `m${n}`, n: n - 1, who, hour, pay, post, main: true, after: n - 1, run: `part${n}`, respect: 3 }), side = (id, who, post, after, pay, o = {}) => ({ id, who, post, after, pay, run: id, respect: 1, ...o });
export const MISSIONS = [
  main(1, 'siri', 7.2, 500), main(2, 'bandu', 8.6, 700), main(3, 'sandun', 15.2, 600), main(4, 'sandun', 15.8, 900), main(5, 'mahout', 9.4, 800), main(6, 'chaminda', 16.4, 1000), main(7, 'mudalali', 16.9, 1500),
  main(8, 'mudalali', 8.2, 1000), main(9, 'siri', 17.9, 1200, [4.4, 15.7, .1]), main(10, 'chaminda', 9.5, 1800), main(11, 'achchi', 10, 1500), main(12, 'bandu', 16.6, 2500), main(13, 'silva', 15, 5000, [1.4, 104.5, .1]), main(14, 'mahout', 19.2, 8000, [-78.4, 104.5, .1]), main(15, 'siri', 17.2, 5000, [4.4, 15.7, .1]),
  ...GANG,
  side('tuk', 'siri', [-35.4, 115.2, 2.9], 1, 600), side('pills', 'achchi', POST.achchi, 1, 500), side('flowers', 'dilini', [39.4, 59.8, .1], 1, 800), side('school', 'teacher', [31.6, -27.7, .1], 1, 700), side('nuts', 'gardener', [-168, 28.5, Math.PI], 1, 800), side('duel', 'chaminda', [-49.6, 59.6, .1], 2, 2000), side('photos', 'emma', [-4, 104.5, .1], 2, 1200), side('teas', 'mudalali', POST.mudalali, 2, 600, { again: true }), side('recipe', 'cook', [-75, -71.9, .1], 3, 1000), side('thief', 'emma', [-70.2, -71.9, .1], 4, 700), side('nightrace', 'kasun', [-5.4, 15.7, .1], 3, 900, { again: true, night: true }),
];
const CANE = [[146, 10], [131, 34], [203, 14], [212, 46]], FOLKS = [[-44, 63.4, 'achchi'], [-88, -24.6, 'sandun'], [0, 19.4, 'mahout']];

export class Story {
  // o: scene, camera, me, walker, town, pets, fleet, crowd and a few actions of the game itself.
  constructor(o) {
    Object.assign(this, o); this.on = false; this.busy = false; this.goal = null; this.task = ''; this.timer = null; this.waits = []; this.cast = {}; this.t = 0; this.cam = null; this.offer = null; this.hintSay = ''; this.portrait = false; this.quick = false; this.riders = []; this.chat = []; this.lent = new Set(); this.waiting = new Map(); this.wet = 0; this.rain = 0; this.props = []; this.fx = [];
    this.ring = mark(this.scene, '#ffb52e', 1.5, .16); this.pole = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: .34, depthWrite: false, fog: false, toneMapped: false })); this.pole.position.y = 14; this.ring.add(this.pole);
    this.signs = chevrons(this.scene); this.sparks = new Sparks(this.scene); this.lights = null; this.bangs = { main: bang('#ffc22e'), side: bang('#59b7ff'), gang: bang('#ff5a4a') }; this.reset(); $('filmSkip').onclick = e => { e.stopPropagation(); this.skip(); }; $('film').onclick = () => this.next(); onLang(() => { $('filmSkip').textContent = SAY.skip; this.panel(); });
    this.steps = []; this.blind = false; $('goalsHead').onclick = e => { e.currentTarget.blur(); this.fold(); }; $('pin').onclick = e => { e.currentTarget.blur(); this.unpin(); }; const hud = $('hud'), box = $('goals'); new ResizeObserver(() => hud.style.setProperty('--g', `${box.offsetHeight}px`)).observe(box); addEventListener('keydown', e => { if (this.state() === 'film' && !e.repeat && ['Space', 'Enter', 'KeyE'].includes(e.code) && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.next(); } });
  }
  get chapter() { return Math.min(save.story, TITLES.length); }
  get over() { return save.story >= TITLES.length; }

  // ---- what can be done now
  // The next part of the story and every village job that is open. One person asks for one thing at a time.
  open_() { const list = [], asked = new Set(); for (const m of MISSIONS) { if (m.main ? save.story !== m.n : save.story < m.after || m.needs && !save.jobs.includes(m.needs) || !m.again && save.jobs.includes(m.id)) continue; if (asked.has(m.who)) continue; asked.add(m.who); list.push(m); } return list; }
  about(m) { return shown(ABOUT[m.id]); }
  title_(m) { return m.main ? TITLES[m.n] : JOBS[m.id]; }
  tag_(m) { return m.main ? `${SAY.story}, ${SAY.chapter(m.n + 1)}` : m.gang ? `${SAY.gang}, ${m.id.slice(1)}/${GANG.length}` : SAY.side; }
  dark() { const h = this.hour(); return h > 18.4 || h < 5; }
  now_(m) { return !m.night || this.dark(); }
  track(id) { save.track = save.track === id ? '' : id; store(); this.follow(); this.panel(); }
  // The box of things to do: open or folded, and what it leads the way to.
  get wide() { return save.goals ?? !matchMedia('(pointer: coarse)').matches; }
  fold() { save.goals = !this.wide; store(); this.panel(); }
  // In a mission this only hides the route. Otherwise it drops the job that was being followed.
  unpin() { if (this.busy) { this.blind = !this.blind; this.panel(); } else if (save.track) this.track(save.track); }
  // The next job in the list, and after the last one nothing.
  nextGoal() { if (!this.on) return; if (this.busy) return this.unpin(); const l = this.open_(), i = l.findIndex(m => m.id === save.track), n = l[i + 1]; save.track = n ? n.id : ''; store(); this.follow(); this.panel(); }
  // The way to somebody is only shown when the player asked for it.
  follow() { if (this.busy) return; const m = save.track && this.open_().find(m => m.id === save.track); if (!m) { if (save.track) { save.track = ''; store(); } this.aim('', null); return; } this.aim(SAY.talk(NAMES[m.who]), { x: front(m.post)[0], z: front(m.post)[1], r: 2.6 }); }
  marks() { return !this.on || this.busy ? [] : this.open_().filter(m => this.now_(m)).map(m => ({ x: front(m.post)[0], z: front(m.post)[1], main: m.gang ? 'gang' : m.main, m })); }
  // People who want something stand at their places while the player is near enough to see them.
  gather() {
    const b = this.me.body, open = this.busy ? [] : this.open_(); for (const [k, m] of this.waiting) if (!open.includes(m) || !this.now_(m) || Math.hypot(m.post[0] - b.x, m.post[1] - b.z) > 112) { this.waiting.delete(k); if (!this.busy) this.dismiss(k); this.bangs[k]?.removeFromParent(); }
    this.offer = this.busy ? this.offer : null; let best = 2.7; for (const m of open) {
      const [x, z, h] = m.post, d = Math.hypot(x - b.x, z - b.z); if (d > 96 || !this.now_(m)) continue; let a = this.cast[m.who]; if (this.waiting.get(m.who) !== m) { a = this.place(m.who, x, z, h); a.greets = true; this.waiting.set(m.who, m); const s = this.bangs[m.main ? 'main' : m.gang ? 'gang' : 'side'].clone(); s.position.set(0, 2.32, 0); a.p.add(s); a.bang = s; }
      const [fx, fz] = front(m.post), D = m.post[3] ? Math.hypot(fx - b.x, fz - b.z) + 1.5 : d; if (D < best) { best = D; this.offer = { x: fx, z: fz, r: m.post[3] ? 1.2 : 2.7, text: SAY.talk(NAMES[m.who]), run: () => this.ask(m) }; }
    }
    for (const k of this.waiting.keys()) { const s = this.cast[k]?.bang; if (s) { s.position.y = 2.32 + Math.sin(this.t * 2.6) * .07; const d = Math.hypot(this.cast[k].x - b.x, this.cast[k].z - b.z); s.scale.setScalar(clamp(d * .045, .55, 2.6)); s.position.y += clamp(d * .02, 0, 1.1); } }
  }
  // Say yes or no.
  ask(m) { this.deal({ title: this.title_(m), tag: this.tag_(m), text: this.about(m), note: m.n === 14 ? '' : SAY.prize(rupees(m.pay)), buttons: [[SAY.accept, () => this.start(m)], [SAY.notNow, null]] }); }

  // ---- running a mission: plain async steps, stopped all at once by throwing STOP into whatever they wait for
  wait(test) { const p = new Promise((ok, no) => this.waits.push({ test, ok, no })); p.catch(() => {}); return p; }
  pause(s) { const end = this.t + s; return this.wait(() => this.t >= end); }
  begin() { this.on = true; this.follow(); this.panel(); }
  reset() { // forget everything that is going on
    this.on = this.busy = false; this.steps = []; this.blind = false; this.mission = this.run = null; for (const w of this.waits.splice(0)) w.no(STOP); this.tidy(); this.panel();
  }
  tidy() { // take away whatever a mission brought along
    this.fx = []; this.glow = this.ember = null; this.wreck = null; this.squadOff(); if (this.streets) { this.streets.brawl = false; for (const b of this.rough ?? []) if (!b.gone) this.streets.drop(b); this.rough = null; } if (this.life) this.life.mercy = null;
    this.dressed = this.fixed = false; this.cop?.gone(); this.cop = null;
    this.goal = this.offer = this.timer = this.cam = this.speaker = this.railTo = null; this.task = this.hintSay = ''; this.quick = false; this.chat = []; for (const k in this.cast) this.dismiss(k); this.waiting.clear(); this.alone = false; this.unload(); this.empty(); this.hold_ = null; for (const p of this.props.splice(0)) p.removeFromParent(); this.canes?.removeFromParent(); this.canes = null; for (const r of [...(this.runners ?? [])]) this.gone(r); this.runners = []; this.march = null; this.torch?.removeFromParent(); this.torch = null; this.tallyOff(); if (this.lights) this.lights.visible = false; this.town.rail(null); this.sparks.stop(); this.rain = 0; this.quietRoads(false); for (const d of [this.dog, this.tusker]) if (d) { d.loyal = false; d.lead = null; if (d.mode === 'stay' || d.mode === 'follow') d.mode = 'back'; } this.dog = this.tusker = null; this.lent.clear(); document.body.classList.remove('filming', 'past'); $('filmWin').hidden = $('credits').hidden = true; $('filmFade').className = $('filmCard').className = ''; $('filmSay').hidden = true; $('filmTitle').className = '';
  }
  async start(m) {
    const run = this.run = {}; this.timed = false; this.stage6 = this.first6 = null; for (const k of this.waiting.keys()) if (k !== m.who) this.dismiss(k); else { this.cast[k].bang?.removeFromParent(); this.cast[k].greets = false; } this.waiting.clear(); this.busy = true; this.mission = m; this.offer = null; this.aim('', null); let done = false, tries = 1; const at = performance.now(), told = (what, more) => count(`mission ${what}`, { mission: m.id, main_story: !!m.main, tries, seconds: Math.round((performance.now() - at) / 1000), ...more }); count('mission started', { mission: m.id, main_story: !!m.main });
    try {
      for (let again = false; ;) { this.why = SAY.failed; const r = m.main ? await this[m.run](again) : await this[m.run](again); if (r !== 'failed') break; this.timer = null; told('failed'); const go = await this.choice(this.why); if (!go) { told('left', { after_failing: true }); this.end(run); return; } this.tidy(); again = true; tries++; }
      done = true; told('finished', m.id === 'm15' ? { ending: this.side ?? 'good' } : {}); const bad = m.id === 'm15' && this.side === 'bad'; if (m.id === 'm15') save.law.end = this.side; if (bad) { save.story = Math.max(save.story, m.n + 1); save.runs++; if (save.track === m.id) save.track = ''; store(); } else { await this.passed(m); await this.fade(true); this.after(); } if (m.id === 'm15') await this.credits(this.side); else { this.dismissAll(); this.toPlay(...this.lastAt); await this.fade(false); }
      this.end(run);
    } catch (e) { if (!done) told('left', { after_failing: false }); if (e !== STOP) { this.end(run); if (this.state() === 'film') this.toPlay(); throw e; } }
  }
  // Back to doing whatever one likes.
  end(run) { if (run !== this.run) return; this.run = this.mission = null; this.busy = false; this.steps = []; this.blind = false; this.tidy(); this.follow(); this.panel(); }
  abandon() { const on = this.on; this.reset(); if (on) this.begin(); }
  // A short scene that belongs to no mission.
  async playScene(f) { if (this.busy) return; const run = this.run = {}; this.busy = true; for (const k of this.waiting.keys()) this.dismiss(k); this.waiting.clear(); try { await f(this); this.end(run); } catch (e) { if (e !== STOP) { this.end(run); throw e; } } }

  // ---- people
  person(k) {
    if (k === 'hero') { const a = this.hero ??= new Athlete(null, this.scene, this.walker.up); a.face_ ??= liveFace(a.p, gloss); a.name = k; return a; }
    let a = this.cast[k]; if (!a) { a = this.cast[k] = new Athlete(LOOKS[k], this.scene); a.p.scale.setScalar(SIZE[k] ?? 1); a.face_ = liveFace(a.p, gloss); a.name = k; } a.shown = true; return a;
  }
  // The player looks different now, and so does the child in the old days.
  newLook(l) { this.hero?.face_.gone(); this.hero = null; LOOKS.little = { ...l, fine: false, beard: undefined, moustache: undefined, santa: undefined, brim: undefined, glasses: undefined, sash: undefined, skirt: !!l.female, hair: '#151210', style: l.female ? 'plait' : 'short', cap: l.female ? undefined : '#c8372b' }; }
  place(k, x, z, h, face = h) { const a = this.person(k); a.floor = this.town.height(x, z); a.put(x, z, h); a.face = face; a.rest = 'idle'; a.y = a.floor; a.update(0); return a; }
  dismiss(k) { const a = this.cast[k]; if (a) { a.face_.gone(); a.gone(); delete this.cast[k]; } }
  dismissAll() { for (const k in this.cast) this.dismiss(k); }
  // Someone stands waiting, and walking up to them starts the talk.
  async meet(k, text) {
    const [x, z, h] = POST[k], a = this.place(k, x, z, h); a.greets = true;  this.task = text; this.goal = { x, z, r: 2.6, near: true }; this.hintSay = ''; let said = false; this.panel();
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
  async play(kind, text) { // a match of the story. False when it was lost or left: start() then asks whether to try again.
    const s = this.town.spots.find(s => s.kind === kind); this.won = this.lost_ = null; this.toPlay(); this.aim(text, { x: s.x, z: s.z, r: 1.6 }); this.playSport(kind); this.fade(false); await this.wait(() => this.state() === 'play'); this.aim('', null);
    if (this.won === kind) return true; this.why = this.lost_ === kind ? SAY.lostGame : V.leftGame; this.clearSay(); this.dismissAll();
    // Back beside whoever asked for the match, so that "not now" leaves the player in front of them.
    const m = this.mission, [px, pz, h] = m.post, x = px + Math.cos(h) * 1.35, z = pz - Math.sin(h) * 1.35; this.walker.reset(x, z, h); this.walker.y = this.town.height(x, z); this.place(m.who, px, pz, h); this.place('hero', x, z, h); this.focus = { x, z }; return false;
  }

  // ---- filming
  // Lines while driving: they appear at the bottom and are spoken, and nobody has to stop.
  talkOver(key, after = 2) { const L = LINES[key]; this.preload(key); this.chat = L.map(([k, t]) => ({ k, t })); this.chatAt = this.t + after; }
  preload(key) { for (const [k, t] of LINES[key]) ready([t], WOMEN.includes(k) ? 'f' : 'm'); }
  async open(key, x, z) { // clear the set and turn the cameras on
    this.preload(key); await this.fade(true); const H = this.mission?.hour; if (H != null && !this.timed) { this.timed = true; if (Math.abs(this.hour() - H) > 1.6) this.setHour(H); } $('filmTitle').className = ''; this.toFilm(); this.quick = false; this.focus = { x, z }; this.clearRoad(x, z); this.avoid = this.axisOf = null;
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
      const time = Math.max(lasts(t) + .4, 1.1 + t.length * .055); if (i || wide !== 'keep') this.frame(a, o, i === 0 && !wide || i % 4 === 3 ? 'two' : 'close', time); $('filmSay').hidden = false; $('filmSay').children[0].textContent = NAMES[k]; $('filmSay').children[1].textContent = shown(t); this.speaker = a; a.until = this.t + (lasts(t) || time - .4); say(t, voiceOf(k), 1); this.skipLine = false;
      const end = this.t + time; await this.wait(() => this.t >= end || this.quick || this.skipLine); a.rest = 'idle'; a.until = 0; if (this.quick || this.skipLine) hush(); this.skipLine = false;
    }
    this.speaker = null; this.clearSay();
  }
  // One line, while the picture stays as it is.
  async line(a, k, t) {
    if (this.quick) return; const time = Math.max(lasts(t) + .4, 1.1 + t.length * .055), end = this.t + time; $('filmSay').hidden = false; $('filmSay').children[0].textContent = NAMES[k]; $('filmSay').children[1].textContent = shown(t); this.speaker = a; a.until = this.t + (lasts(t) || time - .4); say(t, voiceOf(k), 1); this.skipLine = false;
    await this.wait(() => this.t >= end || this.quick || this.skipLine); a.until = 0; if (this.quick || this.skipLine) hush(); this.skipLine = false; this.speaker = null; this.clearSay();
  }
  clearSay() { $('filmSay').hidden = true; }
  // Over the shoulder and close, or both people from the side.
  frame(a, o, kind, time) {
    const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d, tall = q => q.low ?? (q.p.scale.y || 1) * 1.56 + q.y, H = tall(a), both = (H + tall(o)) / 2, P = this.portrait;
    if (this.sideKey !== `${a.name}${o.name}`) { this.sideKey = `${a.name}${o.name}`; } const free = s => { let n = 0; for (const q of [.5, 1, 1.6, 2.4, 3.2]) { const x = (a.x + o.x) / 2 - fz * s * q, z = (a.z + o.z) / 2 + fx * s * q; if (this.town.near(x, z).boxes.some(b => b.h > .9 && x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3)) n++; if (this.avoid && Math.hypot(x - this.avoid.x, z - this.avoid.z) < 2.3) n += 3; } for (const c of Object.values(this.cast)) if (c !== a && c !== o && ((c.x - a.x) * -fz + (c.z - a.z) * fx) * s > .1) n += .5; return n; };
    // Stay on one side of the line between them, so left stays left.
    const s = this.axis && this.axisOf === [a.name, o.name].sort().join() ? this.axis * (this.axisFirst === a.name ? 1 : -1) : free(1) <= free(-1) ? 1 : -1; this.axisOf = [a.name, o.name].sort().join(); this.axis = s; this.axisFirst = a.name;
    if (kind === 'two') { const X = (a.x + o.x) / 2, Z = (a.z + o.z) / 2, D = (P ? 3.4 : 2.5) + d * .75, from = [X - fz * s * D - fx * .5, both + .12, Z + fx * s * D - fz * .5], to = [X - fz * s * D * .88 + fx * .3, both + .04, Z + fx * s * D * .88 + fz * .3]; this.shot(from, [X, both - .16, Z], { to, fov: P ? 62 : 36, own: true, time: time + 1 }); return; }
    const D = P ? 1.35 : 1.28, near = Math.min(D, d - .15), x = a.x + fx * near - fz * s * .62, z = a.z + fz * near + fx * s * .62; this.shot([x, H + .03, z], [a.x + fz * s * .07, H - (P ? .1 : .06), a.z - fx * s * .07], { to: [x - fx * .12, H, z - fz * .12], fov: P ? 40 : 33, end: P ? 37 : 30, own: true, time: time + 1 });
  }
  skip() { if (!this.quick) { this.quick = true; hush(); } }
  next() { this.skipLine = true; if ($('filmWin').hidden === false) this.winDone = true; }
  async fade(on) { $('filmFade').className = on ? 'on' : ''; const end = this.t + .38; await this.wait(() => this.t >= end); }
  async card(text, time) { $('filmCard').textContent = text; $('filmCard').className = 'on'; await this.pause(time); $('filmCard').className = ''; }
  title(text) { const c = $('filmTitle'); c.children[0].textContent = text[0]; c.children[1].textContent = text[1] ?? ''; c.className = ''; void c.offsetWidth; c.className = 'on'; }

  // The hero cheers, and the money comes in. The first seven parts also fill the tin of the hut.
  async passed(m) {
    const n = m.n; if (m.main) save.story = Math.max(save.story, n + 1); else if (!save.jobs.includes(m.id)) save.jobs.push(m.id); save.runs++; save.bank += m.pay; save.respect += m.respect; if (save.track === m.id) save.track = ''; store(); await this.fade(true); const hero = this.person('hero'); this.toFilm(); const x = this.hero.x, z = this.hero.z; this.focus = { x, z }; hero.act = null; hero.play('joy', { loop: true }); hero.face = hero.h; const s = Math.sin(hero.h), c = Math.cos(hero.h), y = hero.y;
    const D = this.portrait ? 3.1 : 2.6; this.cam = { a: v3(x + s * D + c * 1.1, y + 1.2, z + c * D - s * 1.1), b: v3(x + s * D * .82 - c * .9, y + 1.35, z + c * D * .82 + s * .9), p: v3(x - c * (this.portrait ? 0 : .5), y + 1.32, z + s * (this.portrait ? 0 : .5)), q: v3(x - c * (this.portrait ? 0 : .5), y + 1.36, z + s * (this.portrait ? 0 : .5)), f: this.portrait ? 50 : 42, g: 38, t: 0, time: 5, soft: false };
    const tin = m.main && n < 7, before = GAIN.slice(0, n ?? 0).reduce((a, b) => a + b, 0), now = before + (GAIN[n] ?? 0), w = $('filmWin'); w.children[0].textContent = SAY.passed; w.children[1].textContent = tin ? SAY.sum(rupees(GAIN[n])) : SAY.sum(rupees(m.pay)); w.children[2].textContent = tin ? SAY.fund(rupees(now), rupees(FUND)) : this.title_(m); const bar = w.children[3].firstElementChild; w.children[3].hidden = !tin; bar.style.transition = 'none'; bar.style.transform = `scaleX(${before / FUND})`; w.children[4].textContent = (tin ? SAY.yours(rupees(m.pay)) + '. ' : '') + SAY.respect(m.respect); w.hidden = false; void bar.offsetWidth; bar.style.transition = ''; if (tin) setTimeout(() => { bar.style.transform = `scaleX(${now / FUND})`; }, 600);
    this.winDone = false; this.alone = true; sfx.cheer(.7); sfx.pay(); await this.fade(false); const end = this.t + 4.6; await this.wait(() => this.t > end || this.winDone && this.t > end - 3.4); w.hidden = true; hero.act = null; this.after = () => { this.alone = false; }; this.lastAt = [x, z, hero.h];
  }
  async choice(text, { yes = SAY.retry, no = SAY.later, stay = false } = {}) { this.toFilm(); const h = this.person('hero'); if (!stay) h.play('sad', { hold: true }); const s = Math.sin(h.h), c = Math.cos(h.h); const o = +stay * 2; this.cam = { a: v3(h.x + s * 3.2 + c * o, h.y + 1.5, h.z + c * 3.2 - s * o), b: v3(h.x + s * 2.5 + c * o, h.y + 1.45, h.z + c * 2.5 - s * o), p: v3(h.x, h.y + 1.25, h.z), q: v3(h.x, h.y + 1.25, h.z), f: 44, g: 40, t: 0, time: 5, soft: true }; if (!stay) sfx.sad(); let pick = null; const w = $('filmLost'); w.hidden = false; w.children[0].textContent = text; const [a, b] = w.querySelectorAll('button'); a.textContent = yes; b.textContent = no; a.onclick = e => { e.stopPropagation(); pick = 'yes'; }; b.onclick = e => { e.stopPropagation(); pick = 'no'; }; a.focus({ preventScroll: true }); try { await this.wait(() => pick); } finally { w.hidden = true; } h.act = null; if (!stay) this.toPlay(); return pick === 'yes'; }

  // ---- the chapters
  // How it all began: a letter from Siri, read over pictures of the village then and now.
  async backstory() {
    const X = WADIYA.x, Z = 116.8, px = -8, pz = -114.1, t = this.fleet[6], near = this.fleet.filter(v => Math.hypot(v.x - X, v.z - WADIYA.z) < 17), past = on => { document.body.classList.toggle('past', on); this.town.modern.visible = !on; for (const v of near) v.away = on; }, before = this.hour();
    // One line of the letter over one shot.
    const read = async (i, from, at, o) => { if (this.quick) return; const [k, l] = LINES.letter[i], time = Math.max(lasts(l) + 1, 2.4 + l.length * .045); this.shot(from, at, { ...o, time: time + .5 }); $('filmSay').hidden = false; $('filmSay').children[0].textContent = NAMES[k]; $('filmSay').children[1].textContent = shown(l); say(l, voiceOf(k), 1); this.skipLine = false; const end = this.t + time; await this.wait(() => this.t >= end || this.quick || this.skipLine); if (this.quick || this.skipLine) hush(); this.skipLine = false; };
    const cut = async (x, z, set) => { if (this.quick) return; await this.fade(true); this.clearSay(); this.dismissAll(); this.focus = { x, z }; this.clearRoad(x, z); set(); await this.fade(false); };
    try {
      await this.open('letter', X, Z); this.unride(); this.person('hero').shown = false; this.look(6.35); await this.card(SAY.letter, 2); await this.fade(false); await read(0, [34, 13, 176], [-30, 3, 112], { to: [4, 17, 168], look: [-44, 4, 108], fov: 46 });
      if (!this.quick) { await this.fade(true); this.clearSay(); past(true); await this.card(SAY.before, 1.7); }
      await cut(px, pz, () => { this.look(8.4); this.town.rail(30); this.place('amma', px + 2.6, pz - .1, 1.7); this.place('little', px + 1.7, pz + .35, -1.4).rest = 'wave'; this.place('seeya', px - 2, pz + .2, 1.5).rest = 'wave'; this.place('siri', px - 2.9, pz - .3, 1.5); });
      const P = this.portrait ? 1.5 : 1; await read(1, [px + .4 + 4.8 * P, 1.5, pz + 3.8 * P], [px + .4, .95, pz - .2], { to: [px + .4 + 3.7 * P, 1.35, pz + 3.3 * P], look: [px + .5, .9, pz], fov: 42 });
      let knock = null; await cut(X, Z, () => { this.look(8.9); this.town.rail(null); const sx = X + 6.6, sz = WADIYA.z - 6.2, w = timber(); w.position.set(sx - .1, this.town.height(sx, sz), sz + .95); this.scene.add(w); this.props.push(w); this.place('seeya', sx, sz, 0).play('chop', { loop: true }); this.place('little', sx + 1.5, sz + 1.3, -1.7); knock = setInterval(() => { if (this.state() === 'film') sfx.clack(1500); }, 900); this.knock = knock; });
      await read(2, [X + 10.6, 1.45, WADIYA.z - 9.4], [X + 6.2, 1.05, WADIYA.z - 5.2], { to: [X + 9.6, 1.9, WADIYA.z - 10.2], look: [X + 5.2, 1.35, WADIYA.z - 4.6], fov: 46 }); clearInterval(this.knock);
      await cut(X, Z, () => { this.look(17.6); const row = ['seeya', 'achchi', 'mudalali', 'little', 'a0', 'b0', 'a1', 'b1']; row.forEach((k, i) => { LOOKS[k] ??= { ...this.looks[i % 6], fine: false }; const a = i / (row.length - 1) * Math.PI * 1.5 - .4, x = X + Math.sin(a) * 1.7, z = Z - .6 + Math.cos(a) * 1.4; const p = this.place(k, x, z, Math.atan2(X - x, Z - .6 - z)); if (i % 3 === 0) p.play('joy', { loop: true, rate: .8 }); else p.rest = 'talk'; }); sfx.cheer(.5); });
      await read(3, [X + 6.4, 2.1, Z - 6.4], [X, 1.1, Z], { to: [X + 4.6, 1.8, Z - 5.8], fov: 44 });
      if (!this.quick) { await this.fade(true); past(false); }
      await cut(t.x, t.z, () => { park(t, this.fleet, 'station'); this.look(17.9); this.focus = { x: t.x, z: t.z }; });
      { const s = Math.sin(t.h), c = Math.cos(t.h), at = (a, b, y) => [t.x + c * a + s * b, y, t.z - s * a + c * b]; await read(4, at(3.4, 4.6, 1.3), at(0, 0, .85), { to: at(2.3, 3.5, 1.05), fov: 40 }); }
      await cut(X, Z, () => { this.look(17.4); const w = this.place('wickrama', X - 6.3, 114.2, .9), v = this.place('silva', X - 7.6, 114.6, 1); w.rest = 'talk'; v.rest = 'idle'; });
      await read(5, [X - 9.6, 1.7, 111.6], [X - 5.6, 1.3, 115.6], { to: [X - 8.9, 1.75, 111.2], look: [X - 4, 1.8, 118], fov: 44 });
      await cut(X, 126, () => { this.look(18.2); this.place('siri', X + 6.6, 129.6, .1); });
      await read(6, [X + 9.4, 1.5, 125.4], [X + 6.4, 1.2, 130.4], { to: [X + 10.6, 2.3, 122.6], look: [X + 5.6, 1.6, 131], fov: 46 }); await this.hold(.6);
    } finally { clearInterval(this.knock); past(false); this.town.rail(null); }
    save.intro = true; store(); await this.fade(true); this.clearSay(); this.dismissAll(); this.person('hero').shown = true; this.look(before);
  }
  // The very first minutes: the train comes in and Siri hands over the key. After this the player is free.
  async arrival() {
    const t = this.fleet[6], car = this.fleet[3], px = -8, pz = -114.1; this.setHour(7.2); park(t, this.fleet, 'station'); park(car, this.fleet, 'wadiya'); await this.open('arrive', px, pz); this.unride(); this.person('hero').shown = false; this.town.rail(-250);
    this.fade(false); this.title([TITLES[0], SAY.morning]); await this.shot([-70, 26, 74], [-20, 4, 122], { to: [-46, 15, 88], look: [-40, 3, 130], fov: 46, time: 5 });
    this.railTo = { from: -190, to: 36, t: 0, time: 6.5 }; await this.shot([-46, 3.1, -119], [-90, 2, -128], { to: [-40, 2.6, -119.4], look: [-20, 1.8, -128], fov: 48, time: 6 });
    this.railTo = null; this.town.rail(36); const hero = this.place('hero', px - 6.2, pz + .1, Math.PI / 2), siri = this.place('siri', px + 1.6, pz + .2, -Math.PI / 2); hero.shown = true; hero.go(px, pz + .1, 1.7); siri.play('six', { rate: 1 }); this.shot([px + 3.6, 1.75, pz + 3.8], [px - 2.6, 1.15, pz], { to: [px + 2.2, 1.7, pz + 4.2], look: [px - .2, 1.25, pz], fov: 40, time: 3.6 }); await this.hold(3.4);
    hero.put(px, pz + .1, Math.PI / 2); await this.talk('arrive', { wide: 1 }); save.seen = true; store(); await this.close(px, pz + .6, 1.2); this.town.rail(null);
  }
  async part1() {
    const t = this.lend(6, 'station'), X = WADIYA.x, Z = 116.6; const siri = this.person('siri'); siri.go(t.x - 1.7, t.z + 1.2, 2.2); park(this.fleet[3], this.fleet, 'wadiya');
    await this.mount(SAY.tuk, t); this.dismiss('siri'); this.load('siri', t); this.talkOver('ride1', 5);
    await this.reach(SAY.wadiya, -44, 112.4, { v: t, ride: SAY.tuk }); this.chat = []; await this.open('threat', X, Z); this.unride(); this.unload(); park(t, this.fleet, 'wadiya');
    this.place('mudalali', X - .5, Z + 1.7, Math.PI); this.place('wickrama', X - .2, Z, 0); this.place('hero', X - 3.4, Z - 2.6, .9); this.place('siri', X - 4.3, Z - 1.7, 1.2); this.fade(false); this.shot([X + 5.5, 2.3, Z - 6.2], [X, 1.2, Z + 1.5], { to: [X + 3.4, 1.75, Z - 4], fov: 42, time: 4 }); await this.hold(2.4);
    await this.talk('threat', { to: 3, wide: 1 }); this.person('hero').go(X - 1.6, Z + .7, 2.4); this.person('siri').go(X - 2.5, Z + 1.2, 2); await this.talk('threat', { from: 3 });
    this.preload('keys'); this.clearSay(); this.shot([t.x - 2.9, 1.35, t.z - 5.4], [t.x + .2, .95, t.z], { to: [t.x - 1.7, 1.5, t.z - 4.7], fov: 42, time: 6 }); await this.talk('keys', { wide: 'keep' }); await this.close(X - 2.2, Z - 1.4, 0);
  }
  async part2(again) {
    const L = this.fleet[10], x = -81, z = 103.4; this.lent.add(L); if (!again) { await this.open('fish', x, z); this.unride(); this.place('bandu', x, z, -1.4); this.place('hero', x - 1.6, z + .2, 1.4); this.fade(false); await this.talk('fish'); await this.close(x - 1.8, z + 1.2, .6); }
    park(L, this.fleet, 'fish', { x: -84, z: 103 }); this.busy = true; await this.mount(SAY.lorry, L); this.timer = 80; const arrived = this.reach(SAY.wedding, 44, 63.6, { v: L, ride: SAY.lorry, r: 5 }).then(() => 'there'), late = this.wait(() => this.timer != null && this.timer <= 0).then(() => 'late'); arrived.catch(() => {}); late.catch(() => {});
    const r = await Promise.race([arrived, late]); this.clearWaits(); this.timer = null; this.aim('', null); if (r === 'late') { this.unride(); park(L, this.fleet, 'fish', { x: -84, z: 103 }); this.place('hero', this.me.body.x, this.me.body.z, this.me.body.h); return 'failed'; }
    await this.open('fishEnd', 40, 60); this.unride(); park(L, this.fleet, 'wedding', { x: 48, z: 60 }); this.place('cook', 39.4, 59.6, 1.2); this.place('hero', 41, 60.1, -1.9); this.fade(false); await this.talk('fishEnd'); this.clearSay();
  }
  async part3() {
    const [x, z] = POST.sandun; await this.open('lost', x, z); this.unride(); this.place('sandun', x, z, .6); this.place('hero', x + 1.2, z + 1.1, -2.3); this.fade(false); await this.talk('lost'); await this.close(x + 1.6, z + 1.6, .4);
    const d = this.dog = this.pets.list.find(b => b.kind === 'dog' && b.coat === 'black'), dx = -20.5, dz = -114.6; Object.assign(d, { mode: 'stay', x: dx, z: dz, h: 1.2, busy: 0, dash: 0, story: true }); d.group.position.set(dx, 0, dz);
    await this.meet('achchi', SAY.achchi); this.busy = true; { const [ax, az] = POST.achchi; await this.open('clue', ax, az); this.unride(); this.place('achchi', ax, az, 0); this.place('hero', ax + 1.5, az + .5, -1.9); this.fade(false); await this.talk('clue'); await this.close(ax + .9, az + 2, .3); }
    let seen = false; this.aim(SAY.dog, { x: dx, z: dz, r: 2 }); this.bark = 0; await this.wait(() => { const b = this.me.body, D = Math.hypot(d.x - b.x, d.z - b.z); this.aim(SAY.dog, { x: d.x, z: d.z, r: 1.6 }); if (D < 34 && this.t > this.bark) { this.bark = this.t + 3.2; sfx.bark(D < 10); } if (D < 4 && !this.me.vehicle) seen = true; this.hintSay = this.me.vehicle && D < 14 ? SAY.out : ''; return seen; }); this.hintSay = '';
    { const hx = d.x + 1.3, hz = d.z + .5; await this.open('found', d.x, d.z); this.unride(); this.place('hero', hx, hz, Math.atan2(d.x - hx, d.z - hz)); d.busy = 30; d.glad = 6; this.fade(false); this.shot([d.x - 1.6, .75, d.z + 2], [d.x + .4, .7, d.z + .1], { to: [d.x - 1.1, .62, d.z + 1.8], fov: 46, time: 6 }); await this.talk('found', { wide: 'keep' }); d.busy = 0; Object.assign(d, { mode: 'follow', loyal: true }); await this.close(hx, hz, 1); }
    const S = POST.sandun; this.place('sandun', S[0], S[1], S[2]); await this.wait(() => { const b = this.me.body, D = Math.hypot(b.x - S[0], b.z - S[1]); this.aim(SAY.back, { x: S[0], z: S[1], r: 3 }); this.hintSay = Math.hypot(d.x - b.x, d.z - b.z) > 22 ? SAY.far : this.me.vehicle && D < 12 ? SAY.out : ''; return D < 3.4 && !this.me.vehicle && Math.hypot(d.x - S[0], d.z - S[1]) < 9; }); this.hintSay = ''; this.aim('', null);
    await this.open('lostEnd', x, z); this.place('sandun', x, z, .6); this.place('hero', x + 1.5, z + 1.2, -2.3); Object.assign(d, { x: x + .2, z: z + .95, h: 3.3, busy: 12, glad: 8, loyal: false, mode: 'stay' }); this.fade(false); sfx.bark(true); await this.talk('lostEnd'); d.busy = 0; d.mode = 'back'; this.clearSay();
  }
  async part4(again) {
    const [x, z] = POST.sandun; if (!again) { await this.open('match', x, z); this.unride(); this.place('sandun', x, z, .6); this.place('hero', x + 1.2, z + 1.1, -2.3); this.fade(false); await this.shot([x - 2, 5.5, z + 9], [PITCH.x, 0, PITCH.z], { to: [x + 1, 3.6, z + 6.5], look: [PITCH.x - 6, .6, PITCH.z + 4], fov: 46, time: 2.6 }); await this.talk('match'); } await this.fade(true); if (!await this.play('cricket', SAY.win)) return 'failed';
    const h = this.walker; await this.open('matchEnd', h.x, h.z); this.place('hero', h.x, h.z, 0); this.place('sandun', h.x + 1.1, h.z + .9, -2.4).play('joy', { loop: true }); this.fade(false); await this.hold(1); this.person('sandun').act = null; await this.talk('matchEnd'); this.clearSay();
  }
  async part5() {
    const e = this.pets.list.find(b => b.kind === 'elephant'), [x, z] = POST.mahout; await this.open('hungry', x, z); this.unride(); this.place('mahout', x, z, -2); this.place('hero', x - 1.6, z - .5, 1.2); this.fade(false); await this.shot([x - 6, 2.2, z - 5.5], [e.x, 1.5, e.z], { to: [x - 4.2, 1.8, z - 4.6], look: [e.x - 1.5, 1.4, e.z - 1.5], fov: 46, time: 2.6 }); await this.talk('hungry'); await this.close(x - 2.2, z - .4, -1);
    const G = this.canes = new THREE.Group(), left = CANE.map(([x, z]) => { const c = bundle(); c.position.set(x, this.town.height(x, z), z); G.add(c); return { x, z, r: 1.6, c }; }); this.scene.add(G); const all = left.length;
    while (left.length) { await this.wait(() => { const b = this.me.body; let best = left[0], n = 1e9; for (const c of left) { const D = Math.hypot(c.x - b.x, c.z - b.z); if (D < n) { n = D; best = c; } c.c.children[0].rotation.y = this.t; } this.aim(SAY.cane(all - left.length, all), best); this.hintSay = this.me.vehicle && n < 10 ? SAY.out : ''; if (n > (this.me.vehicle ? 0 : 1.7)) return false; best.c.removeFromParent(); left.splice(left.indexOf(best), 1); sfx.board(); return true; }); }
    this.hintSay = ''; let give = false; this.canes = null; G.removeFromParent(); this.aim(SAY.feed, { x: e.x, z: e.z, r: 3 }); this.offer = { live: e, r: 4.4, text: SAY.give, run: () => { give = true; } }; await this.wait(() => give); this.offer = null; this.aim('', null);
    await this.open('hungryEnd', e.x, e.z); this.unride(); const s = Math.sin(e.h), c = Math.cos(e.h); e.busy = 20; this.avoid = e; this.place('hero', e.x + s * 3.3 + c * .3, e.z + c * 3.3 - s * .3, e.h + Math.PI); this.place('mahout', e.x + s * 3.7 + c * 1.9, e.z + c * 3.7 - s * 1.9, e.h - 2.6); e.eat = 3; sfx.munch(); this.fade(false); await this.shot([e.x + s * 6 - c * 3.6, 2.3, e.z + c * 6 + s * 3.6], [e.x + s * 1.4, 1.6, e.z + c * 1.4], { to: [e.x + s * 5.2 - c * 2.6, 1.9, e.z + c * 5.2 + s * 2.6], fov: 48, time: 2.8 }); e.glad = 4; sfx.animal('elephant'); await this.hold(1.6); await this.talk('hungryEnd'); e.busy = 0; this.clearSay();
  }
  async part6(again) {
    const [x, z] = POST.chaminda; if (!again) { await this.open('bet', x, z); this.unride(); this.place('chaminda', x, z, -1.4); this.place('hero', x - 1.6, z + .1, 1.5); this.fade(false); await this.talk('bet'); } await this.fade(true); this.dismiss('chaminda'); if (!await this.play('volley', SAY.beat)) return 'failed';
    const h = this.walker; await this.open('betEnd', h.x, h.z); this.place('hero', h.x, h.z, 1.4); this.place('chaminda', h.x + 1.6, h.z + .1, -1.5).play('sad', { hold: true }); this.fade(false); await this.hold(1.2); this.person('chaminda').act = null; await this.talk('betEnd'); this.clearSay();
  }
  async part7() {
    const X = WADIYA.x, Z = 116.8, bus = this.fleet[4]; this.lent.add(bus); await this.open('poya', X, Z); this.unride(); this.place('mudalali', X - .3, Z + 1.6, 3.1); this.place('siri', X + 1, Z + 1.1, -2.6); this.place('hero', X - .2, Z - .2, 0); this.fade(false); await this.talk('poya'); await this.close(X + 1.2, Z - 2, 1); park(bus, this.fleet, 'beach');
    this.preload('ride7'); await this.collect(FOLKS, bus, SAY.bus, SAY.folk, 'ride7');
    await this.reach(SAY.home7, X, 112.2, { v: bus, ride: SAY.bus, r: 6 }); this.chat = []; this.preload('night'); await this.getOff(bus); this.hold_ = bus; await this.fade(true); await this.pause(.3); this.empty(); this.lights ??= lanterns(this.scene); this.lights.visible = true;
    await this.open('night', X, Z); this.hold_ = null; this.unride(); park(bus, this.fleet, 'beach'); park(this.fleet[3], this.fleet, 'wadiya'); this.setHour(19.7);
    this.place('wickrama', X, Z - .5, 0); this.place('mudalali', X + .7, Z + 1.4, Math.PI); this.place('hero', X - .9, Z + 1.5, Math.PI - .4); this.place('siri', X - 2.2, Z + 1.7, 2.6);
    const rows = ['achchi', 'sandun', 'mahout', 'cook', 'bandu', 'chaminda', 'a0', 'b0', 'a1', 'b1', 'a2', 'b2']; rows.forEach((k, i) => { const a = i / (rows.length - 1) * Math.PI - Math.PI / 2, r = 5.2 + (i % 2) * .8; this.place(k, X + Math.sin(a) * r, Z + 1.2 + Math.cos(a) * r * .55, Math.atan2(-Math.sin(a), -.6)); });
    this.fade(false); this.title([TITLES[6], '']); await this.shot([X - 13, 5.2, Z - 11], [X, 1.4, Z + 1], { to: [X - 5, 2.6, Z - 7], fov: 48, time: 5.5 }); await this.talk('night', { wide: 1 });
    for (const k of [...rows, 'siri', 'hero', 'mudalali', 'wickrama']) { const a = this.person(k); a.face = Math.PI; a.act = null; if (k !== 'wickrama') { a.play('joy', { loop: true }); a.act.t = Math.random() * .3; a.act.rate = .8 + Math.random() * .4; } } sfx.cheer(1); this.sparks.start(X, Z + 26); await this.shot([X + 1, 1.7, Z - 9], [X, 2.2, Z + 2], { to: [X, 3.6, Z - 19], look: [X, 11, Z + 14], fov: 58, time: 8 });
  }
  // ---- the second half of the story
  async part8() {
    const X = WADIYA.x, Z = 116.8; await this.open('stolen', X, Z); this.unride(); this.place('mudalali', X - .3, Z + 1.6, 3.1); this.place('siri', X + 1, Z + 1.1, -2.6); this.place('hero', X - .2, Z - .2, 0); this.fade(false); await this.talk('stolen'); await this.close(X + 1.2, Z - 2, 1);
    this.preload('clues'); await this.pick([[-34.4, 114.6], [-53.6, 117.6], [-48.2, 114.4]], SAY.clue, thingOf.clue, { inOrder: true, each: i => this.sayNow('clues', i) }); this.offerTalk = null; const [sx, sz] = [X + 1.1, Z - .4]; await this.meetAt('siri', sx, sz, Math.PI, SAY.talk(NAMES.siri));
    await this.open('stolenEnd', sx, sz); this.place('siri', sx, sz, Math.PI); this.place('hero', sx - .3, sz - 1.5, 0); this.fade(false); await this.talk('stolenEnd'); this.clearSay();
  }
  async part9(again) {
    const [x, z] = [4.4, 15.7]; if (!again) { await this.open('tail', x, z); this.unride(); this.place('siri', x, z, -1.4); this.place('hero', x - 1.6, z + .2, 1.4); this.fade(false); await this.talk('tail'); await this.fade(true); } else await this.fade(true);
    this.dismiss('siri'); this.unride(); this.quietRoads(true); const t = this.lend(6, null, [-4, 18.9, Math.PI / 2]), R = this.hire('van', ['#2563b0'], 'ranga', along([[14, 22], [66, 22], [66, 66], [22, 66], [22, 110], [104, 110]]), 7.6); this.quick = false; this.toPlay(x - 5, z + .6, Math.PI / 2); await this.fade(false);
    await this.mount(SAY.tuk, t); R.go = true; let near = 0, far = 0; const lost = await this.wait2(() => { const b = this.me.body, d = Math.hypot(R.v.x - b.x, R.v.z - b.z), dt = this.dt; near = d < 10 ? near + dt : Math.max(0, near - dt * .5); far = d > 62 ? far + dt : 0; this.aim(SAY.tail, { x: R.v.x, z: R.v.z, r: 2, live: R.v }); this.hintSay = d < 13 ? SAY.tooNear : d > 48 ? SAY.tooFar : ''; return near > 2.6 ? SAY.caughtOut : far > 6 ? SAY.lostHim : R.done ? 'ok' : null; });
    this.hintSay = ''; this.aim('', null); if (lost !== 'ok') { this.why = lost; return this.fail(); }
    await this.reach(SAY.hide, 92, 112, { r: 7 }); const X = 101.6, Z = 104.4; await this.open('secret', X, Z); this.unride(); this.look(18.1); this.gone(R); setDown(t, this.fleet, 90, 107.4, Math.PI / 2); this.place('ranga', X, Z, 1.4); this.place('silva', X + 1.7, Z + .1, -1.5); const h = this.place('hero', 94.6, 106.2, 1.2); h.shown = false; this.fade(false); await this.shot([95.4, 1.6, 105.7], [X + .8, 1.25, Z], { to: [97, 1.55, 105.3], fov: 38, time: 2.4 }); await this.talk('secret', { to: 5 });
    h.shown = true; this.sideKey = null; await this.shot([h.x + 2.1, 1.5, h.z + 1.4], [h.x, 1.35, h.z], { to: [h.x + 1.7, 1.5, h.z + 1.2], fov: 36, time: .1 }); await this.talk('secret', { from: 5, wide: 'keep' }); this.clearSay();
  }
  async part10(again) {
    const [x, z] = POST.chaminda; if (!again) { await this.open('chase', x, z); this.unride(); this.place('chaminda', x, z, -1.4); this.place('hero', x - 1.6, z + .1, 1.5); this.fade(false); await this.talk('chase'); } await this.fade(true); this.dismiss('chaminda'); this.unride(); this.quietRoads(true);
    const k = this.lend(1, null, [x + 3, 107.6, Math.PI / 2]), R = this.hire('van', ['#2563b0'], 'ranga', along([[-22, 110], [22, 110], [22, 66], [-22, 66], [-22, 22], [22, 22], [22, -22], [66, -22], [66, -66], [22, -66], [-22, -66], [-22, -22], [-22, 22], [-66, 22], [-66, 66], [-66, 110], [-22, 110]], { loop: true }), 14.5); this.quick = false; this.toPlay(x + 1.4, 106.4, Math.PI / 2); await this.fade(false);
    await this.mount(SAY.bike, k); R.go = true; const t0 = this.t; let held = 0, far = 0; const r = await this.wait2(() => { const b = this.me.body, d = Math.hypot(R.v.x - b.x, R.v.z - b.z); R.top = Math.max(9.5, 14.5 - (this.t - t0) * .06) + (d > 70 ? -3 : 0); held = d < 11 ? held + this.dt : Math.max(0, held - this.dt * .3); far = d > 135 ? far + this.dt : 0; this.aim(d < 16 ? SAY.hold : SAY.chase, { x: R.v.x, z: R.v.z, r: 2, live: R.v }); this.tally(held / 3.6); return held > 3.6 ? 'ok' : far > 8 ? 'lost' : null; });
    this.tallyOff(); this.aim('', null); if (r !== 'ok') { this.why = SAY.lostHim; return this.fail(); } R.go = false; await this.wait(() => Math.abs(R.v.speed) < .6); const v = R.v, at = (a, b) => [v.x + Math.cos(v.h) * a + Math.sin(v.h) * b, v.z - Math.sin(v.h) * a + Math.cos(v.h) * b];
    const A = at(1.9, 1.5), B = at(2.1, -.2); await this.open('caught', ...A); this.unride(); R.empty(); this.place('ranga', ...A, v.h + Math.PI); this.place('hero', ...B, v.h); this.fade(false); await this.talk('caught'); this.clearSay();
  }
  async part11() {
    const [x, z] = POST.achchi; await this.open('deed', x, z); this.unride(); this.place('achchi', x, z, 0); this.place('hero', x + 1.5, z + .5, -1.9); this.fade(false); await this.talk('deed'); await this.close(x + .9, z + 2, .3); this.preload('pieces');
    await this.pick([[-79.4, -71.9], [80.6, 104.6], [164.4, -17]], SAY.deed, thingOf.box, { each: i => this.sayNow('pieces', i) }); const a = this.place('achchi', ...POST.achchi); a.greets = true; await this.reach(SAY.toAchchi, x, z, { r: 3.2, foot: true });
    await this.open('deedEnd', x, z); this.unride(); this.place('achchi', x, z, 0); this.place('hero', x + 1.5, z + .5, -1.9); this.fade(false); await this.talk('deedEnd'); this.clearSay();
  }
  async part12(again) {
    const x = -81, z = 103.4; this.rain = 1; if (!again) { await this.open('storm', x, z); this.unride(); this.place('bandu', x, z, -1.4); this.place('hero', x - 1.6, z + .2, 1.4); this.fade(false); await this.talk('storm'); await this.fade(true); } else await this.fade(true); this.unride(); const van = this.lend(9, null, [-74, 107.4, Math.PI / 2]); this.quick = false; this.toPlay(x + 3, z + 1.4, 1.2); await this.fade(false); this.preload('rescue');
    this.timer = 190; const late = this.wait(() => this.timer != null && this.timer <= 0).then(() => 'late'), all = (async () => { await this.collect([[-44, 112.4, 'cook', 4.6], [2, 112.4, 'ranga', 4.6], [48, 112.4, 'mudalali', 4.6]], van, SAY.van, SAY.save, 'rescue'); await this.reach(SAY.shelter, 44, -24.6, { v: van, ride: SAY.van, r: 6 }); return 'there'; })(); late.catch(() => {}); all.catch(() => {}); const r = await Promise.race([late, all]); this.clearWaits(); this.timer = null; this.chat = []; this.aim('', null); if (r === 'late') return this.fail();
    const X = 53.6, Z = -27.8; await this.open('stormEnd', X, Z); this.unride(); this.unload(); park(van, this.fleet, 'school'); this.dismissAll(); this.rain = .35; this.place('cook', X, Z, 1.4); this.place('wickrama', X + 1.1, Z - 1.1, .9); this.place('hero', X + 1.7, Z + .4, -1.9); this.fade(false); await this.talk('stormEnd'); this.clearSay();
  }
  async part13(again) {
    const [x, z] = [1.4, 104.5]; if (!again) { await this.open('dare', x, z); this.unride(); this.place('silva', x, z, -1.4); this.place('hero', x - 1.6, z + .2, 1.4); this.fade(false); await this.talk('dare'); } await this.fade(true); this.dismiss('silva');
    const r = await this.contest(['car', ['#b01822', 'saloon'], 'silva', 20.6], this.fleet[3], [[4, 110], [110, 110], [110, -110], [-110, -110], [-110, 110], [4, 110]]); if (r !== 'ok') { this.why = SAY.lostRace; return this.fail(); }
    const b = this.me.body, X = 12, Z = 105; await this.open('dareEnd', X, Z); this.unride(); setDown(this.fleet[3], this.fleet, X - 1, 107.8, Math.PI / 2); this.dismissAll(); this.place('silva', X, Z, 1.4); this.place('hero', X + 1.7, Z, -1.5); this.place('wickrama', X + .8, Z - 1.2, .1); this.fade(false); this.person('silva').play('sad', { hold: true }); await this.hold(1); this.person('silva').act = null; await this.talk('dareEnd'); this.clearSay();
  }
  async part14() {
    const e = this.tusker = this.pets.list.find(b => b.kind === 'elephant'), [x, z] = [-78.4, 104.5]; await this.open('parade', x, z); this.unride(); this.quietRoads(true); this.setHour(19.6); Object.assign(e, { mode: 'stay', x: -84, z: 109.6, h: Math.PI / 2, busy: 0 }); e.group.position.set(e.x, 0, e.z); this.place('mahout', x, z, -1.4); this.place('hero', x - 1.6, z + .3, 1.4); this.fade(false); await this.shot([-73, 1.9, 113], [-82, 1.6, 109], { to: [-75.4, 2.2, 112.4], fov: 52, time: 3 }); await this.talk('parade'); await this.fade(true);
    // Walkers with torches and drums on both sides of the elephant, the player in front
    const crew = ['mahout', 'sandun', 'bandu', 'chaminda', 'kasun', 'gardener', 'ranga', 'dilini', 'cook']; this.march = { e, list: crew.map((k, i) => { const q = i ? (i % 2 ? 1 : -1) * (2.5 + (i > 6 ? .8 : 0)) : 2.1, back = i ? -1.2 + Math.floor((i - 1) / 2) * 2.1 : -1.9, a = this.place(k, e.x - back, e.z + q, Math.PI / 2); if (i % 3 !== 0) a.p.userData.arms[0].k.add(torch(i < 4)); return { a, q, back }; }) };
    this.lights ??= lanterns(this.scene); this.lights.visible = true; this.torch = torch(true); this.walker.up.userData.arms[0].k.add(this.torch); this.quick = false; this.toPlay(-76, 109.8, Math.PI / 2); e.lead = { x: -76, z: 109.8, gap: 6.4 }; await this.fade(false);
    const end = -44, X = WADIYA.x, Z = 116.8; await this.wait(() => { const b = this.me.body, d = Math.hypot(b.x - e.x, b.z - e.z); e.lead.x = Math.min(b.x, end); e.lead.z = clamp(b.z, 107, 113); this.aim(SAY.torch, { x: end, z: 110.6, r: 3.4 }); this.hintSay = this.me.vehicle ? SAY.out : d > 13 ? SAY.slow : ''; return !this.me.vehicle && b.x > end - 3.6 && b.x < end + 9 && e.x > end - 13; }); this.hintSay = ''; this.aim('', null);
    this.preload('paradeEnd'); await this.open('paradeEnd', X, Z); this.torch.removeFromParent(); this.torch = null; this.march = null; Object.assign(e, { x: X - 7.6, z: Z + .4, h: 1.2, lead: null }); this.dismissAll(); this.setHour(20.2);
    this.place('siri', X, Z - .5, 0); this.place('mudalali', X + 1.5, Z + 1.2, -2.4); this.place('hero', X - .4, Z + 1.3, Math.PI - .2); this.place('achchi', X - 1.9, Z + .8, 2.2); const rows = ['wickrama', 'sandun', 'mahout', 'cook', 'bandu', 'chaminda', 'ranga', 'dilini', 'kasun', 'teacher', 'gardener', 'emma']; rows.forEach((k, i) => { const a = i / (rows.length - 1) * Math.PI - Math.PI / 2, r = 5.4 + (i % 2) * .8; this.place(k, X + Math.sin(a) * r, Z + 1.4 + Math.cos(a) * r * .5, Math.atan2(-Math.sin(a), -.6)); });
    this.fade(false); await this.shot([X - 13, 5.2, Z - 11], [X - 1, 1.4, Z + 1], { to: [X - 5, 2.6, Z - 7], fov: 50, time: 5 }); await this.talk('paradeEnd', { wide: 1 }); for (const k of [...rows, 'siri', 'hero', 'mudalali', 'achchi']) { const a = this.person(k); a.face = Math.PI; a.act = null; a.play('joy', { loop: true }); a.act.t = Math.random() * .3; a.act.rate = .8 + Math.random() * .4; } e.glad = 3; sfx.animal('elephant'); sfx.cheer(1); this.sparks.start(X, Z + 26); await this.shot([X + 1, 1.7, Z - 9], [X, 2.2, Z + 2], { to: [X, 3.6, Z - 19], look: [X, 11, Z + 14], fov: 58, time: 8 });
  }

  // The village has made up its mind. How it ends depends on how the player has lived.
  async part15() {
    const bad = save.law.k < 0, X = WADIYA.x, Z = 116.8, [x, z, h] = this.post('m15'); this.side = bad ? 'bad' : 'good'; await this.open(bad ? 'badCall' : 'goodCall', x, z); this.unride(); this.place('siri', x, z, h); this.place('hero', x + .3, z + 1.55, h + Math.PI); if (bad) this.place('achchi', x + 1.75, z + .75, -1.9); this.fade(false); await this.talk(bad ? 'badCall' : 'goodCall'); await this.close(x + 1.4, z + 2.1, h);
    // They stand along the road to the hut: waving, or with their backs turned
    const rows = ['wickrama', 'sandun', 'cook', 'bandu', 'chaminda', 'dilini', 'kasun', 'teacher', 'gardener', 'baas', 'achchi', 'silva']; this.dismissAll(); rows.forEach((k, i) => { const s = i % 2 ? 1 : -1, a = this.place(k, X + s * (4 + Math.floor(i / 2) * 2.4), 116.1 + (i % 3) * .35, bad ? .2 * s : Math.PI); a.greets = !bad; a.rest = bad ? ['fold', 'idle', 'hips'][i % 3] : 'idle'; }); if (bad) this.rain = .75; let cheered = 0; const at = { x: X, z: 113, r: 5 };
    await this.wait(() => { const b = this.me.body, d = Math.hypot(b.x - X, b.z - 113); this.aim(SAY.wadiya, at); if (!bad && d < 32 && this.t > cheered) { cheered = this.t + 3.2; sfx.cheer(.6); for (const k of rows) if (Math.random() < .5 && this.cast[k]) this.cast[k].play('joy'); } this.hintSay = this.me.vehicle && d < 16 ? SAY.stop : ''; return d < 5 && Math.abs(b.speed) < 2.4; }); this.aim('', null); this.hintSay = '';
    await this.open(bad ? 'badEnd' : 'goodEnd', X, Z); this.unride(); this.dismissAll(); this.setHour(bad ? 18.4 : 19); this.place('siri', X, Z - .5, 0); this.place('hero', X - .4, Z + 1.3, Math.PI - .2);
    const ring = (list, r) => list.map((k, i) => { const a = i / (list.length - 1) * Math.PI - Math.PI / 2, q = r + (i % 2) * .8; return this.place(k, X + Math.sin(a) * q, Z + 1.4 + Math.cos(a) * q * .5, Math.atan2(-Math.sin(a), -.6)); }), crowd = ring(rows, 5.4);
    if (!bad) {
      this.place('mudalali', X + 1.5, Z + 1.2, -2.4); this.place('police', X - 1.9, Z + .8, 2.2); this.fade(false); await this.shot([X - 13, 5.2, Z - 11], [X - 1, 1.4, Z + 1], { to: [X - 5, 2.6, Z - 7], fov: 50, time: 5 }); await this.talk('goodEnd', { wide: 1 });
      for (const a of [...crowd, ...['siri', 'hero', 'mudalali', 'police'].map(k => this.person(k))]) { a.face = Math.PI; a.act = null; a.play('joy', { loop: true }); a.act.t = Math.random() * .3; a.act.rate = .8 + Math.random() * .4; } sfx.cheer(1); this.sparks.start(X, Z + 26); await this.shot([X + 1, 1.7, Z - 9], [X, 2.2, Z + 2], { to: [X, 3.6, Z - 19], look: [X, 11, Z + 14], fov: 58, time: 8 }); return;
    }
    this.rain = this.wet = .8; this.cop = new Patrol(this.scene, this.world, 'police'); this.cop.put(X + 6.5, 112.6, -Math.PI / 2); this.place('police', X + 2.1, Z + .4, -1.9); for (const a of crowd) a.rest = ['fold', 'hips', 'idle'][Math.floor(Math.random() * 3)]; this.fade(false); await this.shot([X - 12, 4.6, Z - 10], [X, 1.4, Z + 1], { to: [X - 5.5, 2.4, Z - 6.4], fov: 48, time: 5 }); await this.talk('badEnd', { wide: 1 });
    // One after another they walk away, and nobody looks back
    const hero = this.person('hero'); hero.act = null; hero.play('sad', { hold: true }); crowd.forEach((a, i) => { const s = a.x < X ? -1 : 1; setTimeout(() => { if (this.cop) a.go(a.x + s * (16 + i), a.z + 1.5 + (i % 3), 1.15); }, 500 + i * 330); }); this.person('siri').go(X - 7, Z - 2.6, .9); await this.shot([X - .4, 1.7, Z - 3.6], [X - .4, 1.3, Z + 1.3], { to: [X + 2, 6.8, Z - 11], look: [X, .8, Z + 2], fov: 46, time: 7 }); await this.fade(true); this.cop.gone(); this.cop = null;
  }

  // ---- village jobs
  // Two people talking where one of them waits.
  async chat_(key, k, [x, z, h, far = 1.55], { go = true, sit = [] } = {}) { await this.open(key, x, z); this.unride(); const s = Math.sin(h), c = Math.cos(h); this.place(k, x, z, h); this.place('hero', x + s * far + c * .35, z + c * far - s * .35, h + Math.PI); this.fade(false); for (const f of sit) f(); await this.talk(key); if (go) await this.close(x + s * (far + .55) + c * 1.2, z + c * (far + .55) - s * 1.2, far > 1.8 ? h + Math.PI / 2 : h); else this.clearSay(); }
  post(id) { return MISSIONS.find(m => m.id === id).post; }
  async flowers() {
    const at = this.post('flowers'); await this.chat_('flowers', 'dilini', at); const spots = [[163.4, -17.2], [-96.6, -71.9], [-15, 104.6]]; for (const [i, p] of spots.entries()) await this.pick([p], () => SAY.flower(SAY.flowers[i]), () => thingOf.flower(i)); this.place('dilini', ...at).greets = true; await this.reach(SAY.toBride, at[0], at[1], { r: 3.2, foot: true }); await this.chat_('flowersEnd', 'dilini', at, { go: false });
  }
  // Grandpa's old three-wheeler: it coughs, and it has kept something safe all these years.
  async tuk() {
    const at = this.post('tuk'), t = this.fleet[6], S = [-29.5, 112.6], G = [1.2, 62], E = Math.PI / 2; this.lent.add(t);
    await this.chat_('tuk', 'siri', at, { sit: [() => { if (Math.hypot(t.x - at[0], t.z - at[1]) > 60) park(t, this.fleet, 'wadiya'); }] }); await this.mount(SAY.tuk, t); this.preload('tukNote'); await this.reach(SAY.toGarage, 0, 63.6, { v: t, ride: SAY.tuk, r: 5 });
    await this.open('tukNote', ...G); this.fixed = true; this.unride(); setDown(t, this.fleet, -1.6, 63.6, E); const b = this.place('baas', G[0] + .3, G[1] - .4, -1.3); this.place('hero', G[0] + 2.1, G[1] - .2, -E); this.fade(false); sfx.clack(900); this.shot([4.6, 1.9, 67.4], [-.6, 1, 63], { to: [3.6, 1.7, 66.4], fov: 44, time: 3 }); await this.hold(2.2); b.face = E;
    await this.talk('tukNote', { to: 2 }); if (!this.quick) { const p = letter(shown(LINES.tukNote[2][1]), NAMES.seeya), y = this.town.height(...G), X = G[0] + 2.1, Z = G[1] + 1.2; p.position.set(X, y + 1.2, Z + .5); p.rotation.set(-.5, Math.PI, 0, 'YXZ'); this.scene.add(p); this.props.push(p); const n = v3(0, 0, 1).applyEuler(p.rotation), c = p.position, d = Math.max(.56, .56 * innerHeight / innerWidth); for (const k of ['hero', 'baas']) this.person(k).shown = false; this.shot([c.x + n.x * d, c.y + n.y * d, c.z + n.z * d], [c.x, c.y - .028, c.z], { to: [c.x + n.x * d * .86, c.y + n.y * d * .86, c.z + n.z * d * .86], fov: 40, time: 7, own: true }); await this.talk('tukNote', { from: 2, to: 3, wide: 'keep' }); p.removeFromParent(); for (const k of ['hero', 'baas']) this.person(k).shown = true; }
    await this.talk('tukNote', { from: 3, wide: 1 }); await this.close(G[0] + 1.6, G[1] - .4, -E); this.person('baas').greets = true; await this.reach(SAY.showSiri, ...S, { v: t, ride: SAY.tuk, r: 5 });
    await this.open('tukEnd', ...at); this.unride(); setDown(t, this.fleet, S[0], 107.4, -E); this.dismiss('baas'); this.place('siri', S[0] - 3.4, 109.6, 1.2); this.place('hero', S[0] - 2, 110.2, -1.9); this.fade(false); await this.talk('tukEnd', { to: 1 }); this.dressed = true; this.badges(); sfx.pay(); this.shot([S[0] - 5.4, 1.5, 105.4], [S[0] - .5, .95, 107.5], { to: [S[0] - 4, 1.3, 105.9], fov: 40, time: 5 }); await this.talk('tukEnd', { from: 1, wide: 'keep' }); await this.hold(1.4); this.clearSay();
  }
  async pills(again) {
    const at = POST.achchi, N = [88, -93.75, 0]; if (!again) await this.chat_('pills', 'achchi', at); this.place('nurse', ...N).greets = true; await this.reach(SAY.nurse, N[0], N[1], { r: 3, foot: true }); await this.chat_('pillsGet', 'nurse', N); this.place('achchi', ...at).greets = true;
    this.timer = 85; const r = await this.before(this.reach(SAY.pills, at[0], at[1], { r: 3.4, foot: true })); if (r === 'late') return this.fail(); await this.chat_('pillsEnd', 'achchi', at, { go: false });
  }
  async photos() {
    const at = this.post('photos'); await this.chat_('photos', 'emma', at, { go: false }); await this.fade(true); const t = this.lend(6, null, [at[0] - 1, 107.5, Math.PI / 2]); this.dismiss('emma'); this.quick = false; this.toPlay(at[0] - 1.6, at[1] + .7, 1); this.load('emma', t); await this.fade(false); await this.mount(SAY.tuk, t); this.preload('snap');
    const P = [[88, 107.4, [88, 13, 88], 0], [170, -19.4, [172, 1, 30], 1], [-88, -68.6, [-88, 5, -86], 0], [-170, 24.4, [-172, 4, 46], 1]]; for (const [i, [x, z, look, south]] of P.entries()) {
      await this.reach(SAY.photo(i, P.length), x, z, { v: t, ride: SAY.tuk, r: 5.4 }); const k = south ? 1 : -1, X = x, Z = z + k * 4.6; await this.open('snap', X, Z); this.unride(); const e = this.place('emma', X, Z, south ? Math.PI : 0), h = this.place('hero', X - .9, Z, south ? Math.PI : 0); e.play('joy', { loop: true }); h.rest = 'wave'; this.fade(false); await this.shot([X + 1.8, 1.5, Z - k * 3.6], [X + (look[0] - X) * .06, 1.9 + look[1] * .06, Z + (look[2] - Z) * .06], { to: [X + 1.1, 1.6, Z - k * 3.9], fov: 54, time: 2 }); if (!i) await this.talk('snap', { wide: 'keep' }); this.flash(); sfx.snap(); await this.hold(1); e.act = null; await this.fade(true); this.quick = false; this.dismiss('emma'); this.toPlay(x - 1.7, z, 1.57); this.ride(t); await this.fade(false);
    }
    await this.reach(SAY.stop, -150, 24.4, { v: t, ride: SAY.tuk, r: 6 }); await this.chat_('photosEnd', 'emma', [-150, 28.2, Math.PI], { go: false }); this.unload();
  }
  async school(again) {
    const at = this.post('school'); if (!again) await this.chat_('school', 'teacher', at, { go: false }); await this.fade(true); this.unride(); const t = this.lend(6, 'school'); this.dismissAll(); this.quick = false; this.toPlay(at[0] + 1.4, at[1] + .7, .4); await this.fade(false); this.timer = 135;
    const r = await this.before((async () => { await this.collect([[0, -24.6, 'kid0', -3.6, 1], [44, 19.4, 'kid1', -3.6, 1], [0, 63.4, 'kid2', -3.6, 1]], t, SAY.tuk, SAY.kids); await this.reach(SAY.toSchool, 44, -24.6, { v: t, ride: SAY.tuk, r: 6 }); })()); if (r === 'late') return this.fail(); sfx.bell(); await this.chat_('schoolEnd', 'teacher', at, { go: false });
  }
  async nuts() {
    const at = this.post('nuts'); await this.chat_('nuts', 'gardener', at); await this.pick([[-163, 38.6], [-170.4, 41], [-176, 36.8], [-181.4, 42.2], [-175, 48.4], [-164.4, 51.6], [-157.2, 45], [-151.4, 38]], SAY.nut, thingOf.nut); const v = this.lend(5, null, [-158, 27.4, -Math.PI / 2]), m = [-79.6, 104.6, .1]; await this.anyRide(SAY.ride, v); this.place('bandu', ...m).greets = true; await this.reach(SAY.market, m[0], 107.4, { r: 6.5 }); await this.chat_('nutsEnd', 'bandu', m, { go: false });
  }
  async duel(again) { const at = this.post('duel'); if (!again) await this.chat_('duel', 'chaminda', at); this.dismiss('chaminda'); const s = this.town.spots.find(s => s.kind === 'carrom' && Math.hypot(s.x - at[0], s.z - at[1]) < 20); this.won = this.rose = null; this.aim(SAY.carrom, { x: s.x, z: s.z, r: 1.6 }); await this.wait(() => this.rose === 'carrom' && this.state() === 'play'); this.aim('', null); if (this.won !== 'carrom') { this.why = V.leftGame; const b = this.me.body; this.place('hero', b.x, b.z, b.h); return 'failed'; } await this.chat_('duelEnd', 'chaminda', at, { go: false }); }
  async teas(again) {
    const at = POST.mudalali; if (!again) await this.chat_('teas', 'mudalali', at); const c = this.lend(2, null, [WADIYA.x + 3, 113.2, Math.PI / 2]), P = [[-62.4, 104.5], [-28.4, 104.5], [26.6, 104.5], [27.6, 82], [-16, 72.4]]; await this.mount(SAY.cycle, c); this.timer = 125;
    const who = P.map(([x, z], i) => { const n = `a${i}`; LOOKS[n] ??= { ...this.looks[i % this.looks.length], fine: false }; const a = this.place(n, x, z, Math.abs(x) > 27 && z < 100 ? -Math.PI / 2 : 0); a.greets = true; return a; }); const r = await this.before((async () => { const left = [...who]; while (left.length) { let best = null; await this.wait(() => { const b = this.me.body; best = left.reduce((p, a) => Math.hypot(a.x - b.x, a.z - b.z) < Math.hypot(p.x - b.x, p.z - b.z) ? a : p); this.aim(SAY.tea(P.length - left.length, P.length), { x: best.x, z: best.z, r: 3 }); return Math.hypot(best.x - b.x, best.z - b.z) < 4.6 && Math.abs(b.speed) < 3; }); left.splice(left.indexOf(best), 1); best.greets = false; best.play('joy'); sfx.pay(); } })()); if (r === 'late') return this.fail();
    const m = this.place('mudalali', ...at.slice(0, 3)); m.greets = true; await this.reach(SAY.wadiya, WADIYA.x, 113, { r: 5 }); await this.chat_('teasEnd', 'mudalali', at, { go: false });
  }
  async nightrace(again) {
    const at = this.post('nightrace'); if (!again) await this.chat_('nightrace', 'kasun', at, { go: false }); await this.fade(true); this.dismiss('kasun'); const r = await this.contest(['bike', ['#c8372b'], 'kasun', 16.4], this.fleet[1], [[-6, 22], [66, 22], [66, 66], [22, 66], [22, 110], [-22, 110], [-22, 66], [-66, 66], [-66, 22], [-6, 22]]); if (r !== 'ok') { this.why = SAY.lostRace; return this.fail(); } await this.chat_('nightraceEnd', 'kasun', at, { go: false });
  }
  async recipe() {
    const at = this.post('recipe'); await this.chat_('recipe', 'cook', at); const P = [[-80, 104.6], [-164, 28.6], [-47.4, 59.8]]; for (const [i, p] of P.entries()) await this.pick([p], () => SAY.food(SAY.foods[i]), () => thingOf.food(i)); this.place('cook', ...at).greets = true; await this.reach(SAY.toCook, at[0], at[1], { r: 3.4, foot: true }); await this.chat_('recipeEnd', 'cook', at, { go: false });
  }
  async thief() {
    const at = this.post('thief'), m = this.pets.list.find(b => b.kind === 'monkey'); await this.chat_('thief', 'emma', at); await this.pick([[-80.4, -71.8], [-96, -72], [-66, -61]], SAY.banana, thingOf.banana); let give = false; this.aim(SAY.monkey, { x: m.x, z: m.z, r: 2, live: m }); this.offer = { live: m, r: 3, text: SAY.give, run: () => { give = true; } }; await this.wait(() => { this.hintSay = this.me.vehicle && Math.hypot(m.x - this.me.body.x, m.z - this.me.body.z) < 12 ? SAY.out : ''; return give; }); this.offer = null; this.hintSay = ''; this.aim('', null);
    await this.open('thiefEnd', m.x, m.z); this.unride(); const s = Math.sin(m.h), c = Math.cos(m.h); m.busy = 12; m.eat = 4; m.glad = 5; sfx.animal('monkey'); sfx.munch(); this.place('hero', m.x + s * 1.3, m.z + c * 1.3, m.h + Math.PI); this.place('emma', m.x + s * 1.7 + c * 1.1, m.z + c * 1.7 - s * 1.1, m.h + Math.PI + .5); this.fade(false); await this.shot([m.x + s * 1.9 - c * 1.5, .95, m.z + c * 1.9 + s * 1.5], [m.x, .5, m.z], { to: [m.x + s * 1.5 - c * 1.3, .8, m.z + c * 1.5 + s * 1.3], fov: 44, time: 2.6 }); this.flash(); sfx.snap(); await this.hold(.7); await this.talk('thiefEnd'); m.busy = 0; this.clearSay();
  }

  // ---- things several missions need
  // A vehicle for this mission, whoever it belongs to: in a marked bay, or at a place on the road.
  lend(i, lot, at) { const v = this.fleet[i]; this.lent.add(v); if (this.me.vehicle === v) this.unride(); if (at) setDown(v, this.fleet, ...at); else park(v, this.fleet, lot); return v; }
  hire(kind, look, k, path, top) { const r = new Runner(this.scene, kind, look, LOOKS[k], path, top, this.world); this.fleet.push(r.v); this.runners.push(r); return r; }
  gone(r) { r.gone(); const i = this.fleet.indexOf(r.v); if (i >= 0) this.fleet.splice(i, 1); this.runners.splice(this.runners.indexOf(r), 1); }
  async wait2(test) { let r = null; await this.wait(() => (r = test()) != null); return r; }
  // A step with the clock running. 'late' when time is up first.
  async before(p) { const late = this.wait(() => this.timer != null && this.timer <= 0).then(() => 'late'); late.catch(() => {}); p.catch(() => {}); const r = await Promise.race([late, p]); this.clearWaits(); this.timer = null; this.chat = []; this.aim('', null); return r; }
  async fail() { await this.fade(true); this.unride(); this.place('hero', this.me.body.x, this.me.body.z, this.me.body.h); this.fade(false); return 'failed'; }
  async anyRide(text, v) { await this.wait(() => { this.aim(text, { x: v.x, z: v.z, r: 2.6, live: v }); return !!this.me.vehicle; }); this.aim('', null); }
  async meetAt(k, x, z, h, text) { const a = this.place(k, x, z, h); a.greets = true; let said = false; this.aim(text, { x, z, r: 2.6 }); this.offer = { x, z, r: 2.6, text: SAY.talk(NAMES[k]), run: () => { said = true; } }; await this.wait(() => said); a.greets = false; this.offer = null; this.aim('', null); }
  // One recorded line while the game goes on.
  async sayNow(key, i) { const [k, t] = LINES[key][i]; this.caption(NAMES[k], t); say(t, voiceOf(k), 1); await this.pause(Math.max(1.2, lasts(t) * .8)); }
  // Things lying about: walk up to one and it is picked up.
  async pick(list, text, make, { each, inOrder } = {}) {
    const left = list.map(([x, z], i) => { const c = make(i); c.position.set(x, this.town.height(x, z), z); this.scene.add(c); this.props.push(c); return { x, z, r: 1.6, c, i }; }), all = left.length; let n = 0;
    while (left.length) {
      let best = null; await this.wait(() => { const b = this.me.body; best = inOrder ? left[0] : left.reduce((p, q) => Math.hypot(q.x - b.x, q.z - b.z) < Math.hypot(p.x - b.x, p.z - b.z) ? q : p); const d = Math.hypot(best.x - b.x, best.z - b.z); for (const q of left) if (q.c.userData.spin) q.c.children[0].rotation.y = this.t; this.aim(text(all - left.length, all), best); this.hintSay = this.me.vehicle && d < 12 ? SAY.out : ''; return !this.me.vehicle && d < 1.75; }); left.splice(left.indexOf(best), 1); best.c.removeFromParent(); this.hintSay = ''; sfx.board(); if (each) await each(n++);
    }
    this.aim('', null);
  }
  // Drive from group to group and take them all along. A group: x, z of the stop, who, how far to the side they stand, how many.
  async collect(groups, v, ride, text, lines) {
    const all = groups.length, set = groups.map(([x, z, k, off = -3.6, n = 3], i) => ({ x, z, k, A: [k, `a${i}`, `b${i}`].slice(0, n).map((name, j) => { LOOKS[name] ??= { ...this.looks[(i * 2 + j) % 6], fine: false }; const a = this.place(name, x + (n === 1 ? 0 : -1.6 + j * 1.5), z + off - Math.sign(-off) * (j % 2) * .5, off > 0 ? Math.PI : 0); a.greets = true; return a; }) })); await this.mount(ride, v);
    for (const [i, f] of set.entries()) { await this.reach(text(i, all), f.x, f.z, { v, ride, r: 5.4 }); for (const a of f.A) a.greets = false; if (v.kind === 'bus') { sfx.board(); if (lines) { this.chat = [{ k: f.k, t: LINES[lines][i][1] }]; this.chatAt = this.t + .6; } await this.getOn(v, f.A); sfx.door(); continue; } for (const a of f.A) { const s = Math.sin(v.h), c = Math.cos(v.h), side = (a.x - v.x) * c - (a.z - v.z) * s > 0 ? 1 : -1, w = v.r + .1; a.go(v.x + c * side * w - s * .4, v.z - s * side * w - c * .4, 3); a.boards = true; } sfx.board(); if (lines) { this.chat = [{ k: f.k, t: LINES[lines][i][1] }]; this.chatAt = this.t + .6; } await this.pause(1.9); for (const a of f.A) a.shown = false; if (f.A.length === 1 && v.kind === 'tuk') this.load(f.k, v, all > 1 ? [.26, -.26, 0][i] : 0); else if (v.kind === 'van') f.A.forEach((a, j) => { const p = VANS[i * f.A.length + j]; if (p) this.load(a.name, v, p); }); sfx.door(); }
  }
  // A race: the rival drives the same way round, the player through one gate after another.
  async contest([kind, look, k, top], car, corners) {
    this.unride(); this.quietRoads(true); const path = along(corners), a = path.at(6), b = path.at(0), R = this.hire(kind, look, k, path, top), own = this.me.body; R.at(6); this.lend(this.fleet.indexOf(car), null, [b.x + Math.cos(b.h) * .4, b.z - Math.sin(b.h) * .4, b.h]); R.side = -1.6; this.quick = false; this.toPlay(b.x + Math.cos(b.h) * 2.4, b.z - Math.sin(b.h) * 2.4, b.h); this.ride(car); await this.fade(false); void own; void a;
    const gates = []; for (let d = 60; d < path.length - 20; d += 62) gates.push(path.at(d)); gates.push(path.at(path.length - 2)); this.hold_ = car; for (const n of ['3', '2', '1']) { this.shout(n); sfx.tick(); await this.pause(.85); } this.shout(SAY.accept); sfx.board(); this.hold_ = null; R.go = true; let next = 0, mine = 0;
    const r = await this.wait2(() => { const p = this.me.body, g = gates[next], d = Math.hypot(p.x - g.x, p.z - g.z); if (!this.me.vehicle) { this.aim(SAY.ride, { x: car.x, z: car.z, r: 2.6, live: car }); } else { if (d < 11) { next++; sfx.near(); if (next === gates.length) return 'ok'; } this.aim(SAY.race(next, gates.length), { x: g.x, z: g.z, r: 6 }); } mine = path.near(p.x, p.z, mine); const lead = mine - R.s; R.top = clamp(top + lead * .05, top * .72, top * 1.12); this.hintSay = lead > 0 ? SAY.first : SAY.second; return R.done ? 'lost' : null; });
    this.hintSay = ''; this.aim('', null); return r;
  }
  race_(dt) { this.dt = dt; const film = this.state() === 'film'; if (this.hold_) { const v = this.hold_; v.vx = v.vz = v.speed = 0; } for (const r of this.runners ?? []) r.tick(film ? 0 : dt, this.me.body); if (this.march && !film) { const { e, list } = this.march; for (const { a, q, back } of list) { const s = Math.sin(e.h), c = Math.cos(e.h); a.go(e.x - s * back + c * q, e.z - c * back - s * q, 2.7); if (Math.hypot(a.to.x - a.x, a.to.z - a.z) < .5) { a.stop(); a.face = e.h; } } if ((this.beat = (this.beat ?? 0) - dt) < 0) { this.beat = .46; this.beatNo = (this.beatNo ?? 0) + 1; sfx.drum(this.beatNo % 4 === 0 ? 1 : .55); } } }
  flash() { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = 'on'; }
  tally(k) { const t = $('tally'); t.hidden = false; t.firstElementChild.style.transform = `scaleX(${clamp(k, 0, 1)})`; } tallyOff() { $('tally').hidden = true; }
  async credits(side = 'good') {
    const bad = side === 'bad', X = WADIYA.x, Z = 116.8; this.toFilm(); if (bad) { this.quick = false; this.preload('badCell'); this.dismissAll(); this.setHour(21); this.fade(false); await this.room.visit(this, 'siri'); await this.talk('badCell', { wide: 'keep' }); } else this.sparks.start(X, Z + 26); this.clearSay(); const c = $('credits'); c.replaceChildren(...[LAW.closing[side], ...CREDITS, [SAY.end, ''], [LAW.still[side], ''], [SAY.thanks, '']].map(([a, b]) => { const p = document.createElement('p'), s = document.createElement('b'), i = document.createElement('span'); s.textContent = a; i.textContent = b; p.append(s, i); return p; })); c.hidden = false; this.quick = false; this.fade(false);
    if (bad) { this.dismiss('siri'); await this.room.alone(this); c.hidden = true; await this.fade(true); this.room.show(false); this.dismissAll(); this.quick = false; this.rain = 0; this.setHour(6.4, true); this.person('hero').floor = 0; this.toPlay(...AT.out); return this.fade(false); }
    await this.shot([X + 15, 2.4, Z - 13], [X, 3.4, Z + 8], { to: [X - 12, 4.6, Z - 15], look: [X, 6, Z + 10], fov: 52, time: 24, soft: false }); c.hidden = true; this.sparks.stop(); await this.fade(true); this.dismissAll(); this.quick = false; this.toPlay(X, Z - 3, 0); await this.fade(false);
  }
  clearWaits() { for (const w of this.waits.splice(0)) w.no(STOP); }

  // Someone in the passenger seat.
  load(k, v, at = 0) { const p = person(seatedLook(LOOKS[k])); p.scale.setScalar(SIZE[k] ?? 1); if (at.length) { p.position.set(...at); v.lean.add(p); } else { p.position.x = at; v.seat.add(p); } pose(p, 'sit'); this.riders.push(p); }
  unload() { for (const p of this.riders.splice(0)) p.removeFromParent(); }

  // Light of the torch and the lanterns. A new lamp in the world would make the graphics card prepare every surface again, which stops the game for up
  // to a minute, so lamps that are there anyway and not needed at this place are borrowed: from the hospital and the shops on a computer, from the hut on a phone.
  shine(lamps) {
    const want = []; if (this.glow) want.push([v3(...this.glow), '#ff8a35', this.glow[3], 17, 1.5]); if (this.torch?.parent) { this.torch.updateWorldMatrix(true, false); want.push([this.torch.localToWorld(v3(0, -.3, 1.2)), '#ff9a40', 9, 15, 1.5]); } if (this.lights?.visible) want.push([v3(WADIYA.x, 3.2, WADIYA.z - 9), '#ffb070', 7, 19, 1.4]);
    lamps.forEach((l, i) => { const w = want[i], own = l.userData.own; if (w) { l.userData.own ??= [l.color.getHex(), l.distance, l.decay]; l.position.copy(w[0]); l.color.set(w[1]); l.intensity = w[2]; l.distance = w[3]; l.decay = w[4]; } else if (own) { l.color.setHex(own[0]); l.distance = own[1]; l.decay = own[2]; l.intensity = 0; l.userData.own = null; } });
  }
  // The people of a stop walk to the doors of the bus, climb in and sit down, and stay to be seen in their seats. The bus waits for them.
  async getOn(v, A) {
    if (!this.cabin) { v.cabin?.close(); this.cabin = new Cabin(this.scene, v, conductor(3), [], (x, z) => this.town.height(x, z)); }
    const c = this.cabin, L = A.map(a => { const q = c.wait(LOOKS[a.name], a.x, a.z, a.h, SIZE[a.name] ?? 1), [, z] = c.local(a.x, a.z); a.boards = true; a.shown = false; return [q, z]; }).sort((a, b) => b[1] - a[1]); this.hold_ = v; c.down();
    try { L.forEach(([q, z]) => c.come(q, { door: z < -1.2 ? 'rear' : 'front', pace: 1.9 })); const end = this.t + 16; await this.wait(() => L.every(([q]) => q.state === 'seated') || this.t > end); c.back(); sfx.ding(); await this.pause(.9); } finally { this.hold_ = null; }
  }
  // Everybody gets off again.
  async getOff(v) { const c = this.cabin; if (!c) return; this.hold_ = v; sfx.door(); c.down(); try { for (const q of [...c.list]) if (q.aboard) c.leave(q); await this.pause(3.4); } finally { this.hold_ = null; } }
  empty() { const c = this.cabin; if (!c) return; this.cabin = null; c.close(); c.mate.rig.removeFromParent(); }

  // ---- every step of the game
  tick(dt) {
    this.lookalikes(); if (!this.on) return; this.t += dt; this.wet += (this.rain - this.wet) * ease(.6, dt); if (!this.busy && this.state() === 'play') this.gather(); this.race_(dt); for (const f of [...this.fx]) f(dt); if (this.cabin && this.state() !== 'film') this.cabin.tick(dt); this.portrait = this.camera.aspect < 1; const film = this.state() === 'film', b = this.me.body; if (this.timer != null && !film) this.timer -= dt;
    if (this.railTo) { const R = this.railTo, k = Math.min(1, (R.t += dt) / R.time); this.town.rail(R.from + (R.to - R.from) * (1 - (1 - k) ** 2.2)); }
    for (const k in this.cast) { const a = this.cast[k], d = Math.hypot(a.x - b.x, a.z - b.z); if (!film && d > 110) { a.p.visible = false; continue; } if (!a.boards || film) a.p.visible = !this.alone; if (a.greets && !film) { if (d < 14) a.face = Math.atan2(b.x - a.x, b.z - a.z); if (d < 14 && d > 3 && !a.act && this.t > (a.waved ?? 0)) { a.waved = this.t + 5; a.rest = 'wave'; a.waveEnd = this.t + 2; } if (a.rest === 'wave' && this.t > a.waveEnd) a.rest = 'idle'; } if (a.sits) a.rest = 'sit'; this.live_(a, dt); a.update(dt); }
    if (film && this.hero) { this.live_(this.hero, dt); this.hero.update(dt); } else this.hero?.face_.set(0, false);
    if (this.chat.length && !film && this.t > this.chatAt) { const { k, t } = this.chat.shift(); this.caption(NAMES[k], t); say(t, voiceOf(k), 1); this.chatAt = this.t + Math.max(lasts(t) + .7, 1.5 + t.length * .05); }
    if (this.cam) this.cam.t += dt; this.cop?.tick(dt, this.cop.v, { halt: true }); this.sparks.update(dt); if (this.lights?.visible) this.lights.userData.sway(this.t);
    for (const w of [...this.waits]) { if (!this.waits.includes(w)) continue; if (w.test()) { const i = this.waits.indexOf(w); if (i >= 0) this.waits.splice(i, 1); w.ok(); } }
  }
  lookalikes() { const who = this.who ??= new Set(); who.clear(); for (const k in this.cast) if (Math.hypot(this.cast[k].x - WADIYA.x, this.cast[k].z - WADIYA.z) < 45) who.add(k); for (const k of this.around?.() ?? []) who.add(k); this.town.double(who); }
  live_(a, dt) { a.blinkIn = (a.blinkIn ?? Math.random() * 4) - dt; if (a.blinkIn < -.13) a.blinkIn = 1.6 + Math.random() * 3.4; const on = (a.until ?? 0) > this.t; a.mouth = (a.mouth ?? 0) + ((on ? Math.max(0, Math.sin(this.t * 19) * .5 + Math.sin(this.t * 31 + 1) * .4 + .25) : 0) - (a.mouth ?? 0)) * ease(26, dt); a.face_.set(a.mouth, a.blinkIn < 0); }
  // Where the camera is while a scene is filmed.
  view(camera, dt, portrait) {
    const c = this.cam; if (!c) return; let k = clamp(c.t / c.time, 0, 1); if (c.soft) k = smooth(k); camera.position.lerpVectors(c.a, c.b, k); const p = c.p.clone().lerp(c.q, k); camera.lookAt(p); const hand = .0016; camera.rotateX(Math.sin(this.t * .9) * hand); camera.rotateY(Math.sin(this.t * .7 + 1) * hand); const f = c.f + (c.g - c.f) * k; if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
  // Arrows on the ground and the ring at the goal.
  guide(path, now, show) {
    const g = show && this.goal, b = this.me.body; this.ring.visible = !!g; this.pole.visible = !this.blind; if (g) { const p = g.live ?? g; this.ring.position.set(p.x, this.town.height(p.x, p.z) + .05, p.z); const s = (g.r > 3 ? 2.6 : 1) * (1 + Math.sin(now * 3) * .04); this.ring.scale.set(s, 1, s); }
    this.signs.lay(g && !this.blind ? path : null, b, g, now, (x, z) => this.town.height(x, z));
  }
  // Steps already done stay in the box with a tick. Counts such as 1/3 belong to the same step.
  step() { const key = this.task.replace(/\d+/g, ''), at = this.steps.findIndex(s => s.key === key), text = this.task.replace(/[\s:]*\d+\s*\/\s*\d+/, ''); if (at >= 0) this.steps.length = at + 1; else this.steps.push({ key }); this.steps.at(-1).text = text; }
  panel() {
    const box = $('goals'), list = $('goalList'), t = $('task'), head = $('goalsHead'), open = this.on ? this.open_() : [], rest = this.busy ? [] : open.filter(m => m.id !== save.track); box.hidden = !this.on || !this.task && !open.length; t.hidden = !this.on || !this.task; if (box.hidden) return;
    this.saga($('saga')); head.hidden = this.busy; head.children[0].textContent = SAY.goals; head.children[1].textContent = open.length; head.setAttribute('aria-expanded', this.wide); box.classList.toggle('shut', !this.wide); list.hidden = !this.wide || !rest.length;
    list.replaceChildren(...rest.slice(0, 5).map(m => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), k = document.createElement('button'); li.className = m.main ? 'main' : m.gang ? 'gang' : ''; b.textContent = m.main ? `${SAY.chapter(m.n + 1)}: ${TITLES[m.n]}` : this.title_(m); s.dataset.x = m.post[0]; s.dataset.z = m.post[1]; s.dataset.note = `${NAMES[m.who]}${this.now_(m) ? '' : `, ${SAY.night}`}`; s.textContent = s.dataset.note; k.type = 'button'; k.textContent = SAY.pin; k.setAttribute('aria-label', `${SAY.track}: ${b.textContent}`); k.onclick = () => { k.blur(); this.track(m.id); }; const d = document.createElement('div'); d.append(b, s); li.append(d, k); return li; })); this.nearAt = 0;
    if (t.hidden) return; if (this.busy && this.task) this.step(); const old = this.busy ? this.steps.slice(0, -1).slice(-2) : []; $('steps').replaceChildren(...old.map(s => { const li = document.createElement('li'); li.textContent = s.text; return li; })); $('pin').textContent = !this.busy || !this.blind ? SAY.unpin : SAY.pin; $('pin').hidden = !this.goal && !this.blind; t.classList.toggle('blind', this.busy && this.blind);
    const m = this.mission ?? this.open_().find(m => m.id === save.track); t.children[0].textContent = !m ? '' : m.main ? SAY.chapter(m.n + 1) + ': ' + TITLES[m.n] : this.title_(m); const p = t.querySelector('p'); if (p.textContent !== this.task) { p.textContent = this.task; p.classList.remove('new'); void p.offsetWidth; p.classList.add('new'); }
  }
  // How far the main story has come: one mark for every chapter, and the name of the one that is on.
  saga(box) {
    const all = MISSIONS.filter(m => m.main), n = Math.min(save.story, all.length), now = this.mission?.main ? this.mission.n : n, k = `${n},${now},${this.mission?.id ?? ''},${save.lang},${save.law.end}`; if (box.dataset.k === k) return; box.dataset.k = k; const [p, bar] = box.children;
    p.children[0].textContent = `${SAY.story} ${n}/${all.length}`; p.children[1].textContent = n >= all.length ? save.law.end === 'bad' ? LAW.still.bad : SAY.allDone : TITLES[now]; bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${SAY.story} ${n}/${all.length}`); bar.replaceChildren(...all.map((_, i) => { const u = document.createElement('u'); u.className = i < n ? 'on' : i === now ? 'now' : ''; return u; }));
  }
  measure(dist) {
    if (this.t > (this.nearAt ?? 0) && !$('goals').hidden) { this.nearAt = this.t + .5; const me = this.me.body; for (const s of $('goalList').querySelectorAll('span')) s.textContent = `${Math.round(Math.hypot(s.dataset.x - me.x, s.dataset.z - me.z))} m · ${s.dataset.note}`; }
    if ($('task').hidden) return; const a = this.goal && !this.blind ? `${Math.round(dist)} m` : '', s = this.timer != null ? Math.max(0, Math.ceil(this.timer)) : null, b = s == null ? '' : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, t = $('task').querySelector('div'); if (t.dataset.v !== a + b) { t.dataset.v = a + b; t.children[0].textContent = a; t.children[1].textContent = b; t.children[1].className = s != null && s < 15 ? 'low' : ''; } }
}

Object.assign(Story.prototype, GANG_PARTS);

// The mark over somebody who needs help.
function bang(color) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 96; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(20,14,6,.85)'; g.fillStyle = color; g.beginPath(); g.moveTo(20, 10); g.lineTo(44, 10); g.lineTo(38, 58); g.lineTo(26, 58); g.closePath(); g.stroke(); g.fill(); g.beginPath(); g.arc(32, 78, 9, 0, 7); g.stroke(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true, fog: false, toneMapped: false })); s.center.set(.5, 0); s.renderOrder = 8; const o = new THREE.Group(); s.scale.set(.44, .66, 1); o.add(s); return o;
}

// Things to pick up. spin: turns slowly so it is noticed.
const thing = (f, spin) => { const g = new THREE.Group(), b = new Builder(M.plain); f(b); const m = new THREE.Mesh(b.geometry(), gloss); m.castShadow = true; g.add(m); g.userData.spin = spin; return g; }, mat = { m: M.matte }, wood = { m: M.wood };
const FLOWERS = [['#f2a8c8', '#e0527a'], ['#fff6e0', '#ffd75e'], ['#c4203a', '#8f1428']];
const thingOf = {
  clue: i => thing(b => { if (i === 0) for (let k = 0; k < 7; k++) b.box((k % 2 ? .09 : -.09), .01, (k - 3) * .2, .1, .02, .16, '#5a4630', mat); else if (i === 1) { b.box(0, .02, 0, .26, .05, .17, '#2563b0', mat).box(0, .07, 0, .2, .01, .11, '#dfe6ee', mat); } else { b.box(0, .02, 0, .3, .16, .2, '#8d9296', mat).box(0, .18, 0, .31, .03, .21, '#6c7074', mat).ring(0, .24, 0, .06, .012, '#4a4e53'); } }, i > 0),
  box: () => thing(b => { b.box(0, .3, 0, .34, .2, .22, '#7a4a28', wood).box(0, .5, 0, .36, .05, .24, '#8a5630', wood).box(0, .42, .115, .07, .08, .02, '#d9a422', mat).box(0, 0, 0, .5, .3, .4, '#8d877a', { m: M.slab }); }),
  flower: i => thing(b => { const [c, d] = FLOWERS[i]; for (let k = 0; k < 9; k++) { const a = k * 2.4, r = .05 + (k % 3) * .06, x = Math.sin(a) * r, z = Math.cos(a) * r, y = .5 + (k % 4) * .06; b.rod([x * .3, .12, z * .3], [x, y, z], .009, '#4f8f3a', mat).blob(x, y, z, .075, .055, .075, c, { detail: 0 }).ball(x, y + .03, z, .025, .02, .025, d); b.tri([x, .3, z], [x * 2.2, .42, z * 2.2], [x * 1.4 + .04, .3, z * 1.4], '#5fa044'); } b.cyl(0, 0, 0, .13, .24, '#b4693f', { top: 1.2 }); }, true),
  nut: () => thing(b => { b.ball(0, .13, 0, .13, .15, .13, '#8a9a3c', mat).ball(.17, .11, .1, .12, .13, .12, '#7a6a34', mat); }),
  food: i => thing(b => { if (i === 0) { b.box(0, 0, 0, .5, .16, .34, '#2f6aa0', mat); for (let k = 0; k < 5; k++) b.ball(-.16 + k * .08, .18, (k % 2) * .08 - .04, .045, .035, .15, '#b8c4cc', mat); } else if (i === 1) for (let k = 0; k < 4; k++) b.ball((k % 2) * .2 - .1, k === 3 ? .3 : .12, (k > 1) * .18 - .08, .11, .12, .11, '#7a6a34', mat); else { for (let k = 0; k < 3; k++) b.round(k * .18 - .18, 0, (k % 2) * .1, .16, .24, .12, .04, ['#c4482a', '#d9a422', '#7a4a28'][k], mat); } }, true),
  banana: () => thing(b => { for (let k = 0; k < 7; k++) { const a = (k - 3) * .3; b.rod([0, .42, 0], [Math.sin(a) * .14, .3, .06], .026, '#e9c22e', mat).rod([Math.sin(a) * .14, .3, .06], [Math.sin(a) * .2, .14, .07], .028, '#f2d23c', mat).rod([Math.sin(a) * .2, .14, .07], [Math.sin(a) * .19, .06, .04], .018, '#cfae2a', mat); } b.rod([0, .4, 0], [0, .56, 0], .025, '#6f7a34', mat); }, true),
};
// Beams on a trestle, being worked on.
function timber() { return thing(b => { for (const x of [-.8, .8]) for (const s of [-1, 1]) b.rod([x, 0, s * .28], [x, .74, 0], .035, '#6a4a32', wood); b.box(0, .74, 0, 2.6, .16, .2, '#b08050', wood); for (let i = 0; i < 6; i++) b.box(-.2 + (i % 2) * .1, (i / 3 | 0) * .15, 1.2 + (i % 3) * .24, 2.8, .14, .2, i % 2 ? '#a87848' : '#b98a5a', wood); }); }
// A burning torch to carry. big: the one in the player's hand gives real light, see shine().
function torch(big) {
  const g = new THREE.Group(), b = new Builder(M.plain); b.rod([0, -.3, .02], [0, -.3, .9], .018, '#6a4a32', wood).rod([0, -.3, .86], [0, -.3, 1.02], .045, '#3a2a1e', mat); g.add(new THREE.Mesh(b.geometry(), gloss)); for (const [s, c, o] of [[.2, '#ff7a1c', .75], [.1, '#ffe08a', 1]]) { const f = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, fog: false, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending })); f.position.set(0, -.3, 1.1 + s * .5); f.scale.z = 1.5; g.add(f); } g.userData.big = big; g.rotation.x = -.25; return g;
}

// Seats in a van, measured from its middle.
const VANS = [[.4, .74, .72], [-.45, .74, -.55], [.2, .74, -.5], [.5, .74, -1.45], [-.2, .74, -1.4]];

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
const dot = () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), f = g.createRadialGradient(16, 16, 1, 16, 16, 16); f.addColorStop(0, '#fff'); f.addColorStop(.35, 'rgba(255,255,255,.8)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); };
export class Sparks { // fireworks: a show that goes on by itself, or one burst at a time
  constructor(scene) { this.scene = scene; this.live = false; }
  build() { const n = this.n = 1500, g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.tint = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); this.m = new THREE.Points(g, new THREE.PointsMaterial({ map: dot(), size: this.size ?? .42, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.m.frustumCulled = false; this.scene.add(this.m); this.at = 0; }
  start(x, z) { if (!this.m) this.build(); this.x = x; this.z = z; this.live = this.auto = true; this.m.visible = true; this.wait = .2; }
  put(X, Y, Z, vx, vy, vz, life, c) { const k = this.at = (this.at + 1) % this.n; this.p.set([X, Y, Z], k * 3); this.v.set([vx, vy, vz], k * 3); this.life[k] = life; this.tint.set([c.r * 2.4, c.g * 2.4, c.b * 2.4], k * 3); }
  wake() { if (!this.m) this.build(); this.live = true; this.m.visible = true; }
  burst(X, Y, Z, n, sp, color, life = 1.5) { this.wake(); const c = color ? new THREE.Color(color) : new THREE.Color().setHSL(Math.random(), .85, .6); for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = sp * (.82 + Math.random() * .2); this.put(X, Y, Z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, life * (1 + Math.random() * .5), c); } }
  jet(X, Y, Z, n, up, color) { this.wake(); const c = new THREE.Color(color); for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = Math.random() * 1.1; this.put(X, Y, Z, Math.cos(a) * s, up * (.75 + Math.random() * .35), Math.sin(a) * s, .7 + Math.random() * .5, c); } }
  stop() { this.live = this.auto = false; if (this.m) { this.m.visible = false; this.life.fill(0); this.c.fill(0); } }
  update(dt) {
    if (!this.live) return; if (this.auto && (this.wait -= dt) < 0) { this.wait = .35 + Math.random() * .8; const X = this.x + (Math.random() - .5) * 46, Y = 17 + Math.random() * 13, Z = this.z + Math.random() * 14, col = new THREE.Color().setHSL(Math.random(), .85, .6), n = 120, sp = 6 + Math.random() * 4; sfx.pop(.25); for (let i = 0; i < n; i++) { const k = this.at = (this.at + 1) % this.n, u = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - u * u), s = sp * (.82 + Math.random() * .2); this.p.set([X, Y, Z], k * 3); this.v.set([Math.cos(a) * r * s, u * s, Math.sin(a) * r * s], k * 3); this.life[k] = 1.5 + Math.random() * .8; this.tint.set([col.r * 2.4, col.g * 2.4, col.b * 2.4], k * 3); } }
    const drag = Math.exp(-1.5 * dt); let any = this.auto; for (let k = 0; k < this.n; k++) { if (this.life[k] <= 0) continue; any = true; const l = this.life[k] -= dt, i = k * 3; for (let q = 0; q < 3; q++) this.v[i + q] *= drag; this.v[i + 1] -= 2.6 * dt; for (let q = 0; q < 3; q++) this.p[i + q] += this.v[i + q] * dt; const f = Math.max(0, Math.min(1, l * .9)) * (l < .7 ? .55 + Math.random() * .45 : 1); for (let q = 0; q < 3; q++) this.c[i + q] = this.tint[i + q] * f; } this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.color.needsUpdate = true; if (!any) { this.live = false; this.m.visible = false; }
  }
}

// Poya lanterns on strings in front of the wadiya.
function lanterns(scene) {
  const g = new THREE.Group(), X = WADIYA.x, Z = WADIYA.z, cols = ['#ff5a4a', '#ffd23f', '#5ad17a', '#4aa8ff', '#ff7ac2', '#fff2d0'], list = [], wire = new Builder(M.plain), ends = [[X - 6.6, 3.1, Z - 4.6], [X - 9.5, 3.5, Z - 13.5], [X + 6.6, 3.1, Z - 4.6], [X + 9.5, 3.5, Z - 13.5]], strings = [[ends[0], ends[1]], [ends[2], ends[3]], [ends[1], ends[3]], [ends[0], ends[2]]];
  const body = new THREE.OctahedronGeometry(.24).toNonIndexed(), tail = new THREE.ConeGeometry(.05, .34, 5, 1, true);
  for (const [a, b] of strings) { const n = Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 1.9); let last = a; for (let i = 1; i <= n; i++) { const k = i / n, p = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * .55, a[2] + (b[2] - a[2]) * k]; wire.rod(last, p, .009, '#1c1a18', { m: M.matte }); last = p; if (i === n) continue; const c = cols[list.length % 6], q = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(.95), fog: false }); q.add(new THREE.Mesh(body, m)); for (const [x, z] of [[.17, 0], [-.17, 0], [0, .17], [0, -.17]]) { const t = new THREE.Mesh(tail, m); t.position.set(x, -.2, z); t.rotation.x = Math.PI; q.add(t); } q.position.set(p[0], p[1] - .34, p[2]); g.add(q); list.push(q); } }
  for (const e of [ends[1], ends[3]]) wire.rod([e[0], -.1, e[2]], e, .045, '#6a4a30', { m: M.matte }); const w = new THREE.Mesh(wire.geometry(), gloss); w.castShadow = true; g.add(w); scene.add(g); g.userData.sway = t => { for (const [i, q] of list.entries()) { q.rotation.z = Math.sin(t * 1.1 + i) * .09; q.rotation.y = t * .3 + i; } }; return g;
}
