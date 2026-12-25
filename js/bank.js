// The people of the bank, the cash machines, loans that have to be paid back, and a job behind the counter. The rules are in ledger.js, the rooms in branch.js.
import * as THREE from 'three';
import { gloss, bake } from './builder.js';
import { X, Z, F, AT, ATMS, inBank } from './branch.js';
import { pose, settle, reach, statue } from './models.js';
import { Athlete, clamp, ease, smooth } from './sport.js';
import { liveFace } from './people.js';
import { anybody } from './looks.js';
import { say, lasts, ready } from './voice.js';
import { tell } from './talk.js';
import { TELLER, BANKER, GUARD, CLIENT } from './script.js';
import { BANK as B, T, rupees } from './text.js';
import { save, store } from './save.js';
import { sfx } from './audio.js';
import { atmLeft, HOURS, FIX, LOANS, SENIOR, SERVE, WAGE, acct, customer, fixIt, fixWorth, funds, lend, loanOf, morning, open, payLoan, putIn, refusal, settle as wholeLoan, shiftsLeft, short, takeOut, trusted, worked } from './ledger.js';
import { openAtm, openBook, openCounter, openPaper, loanById } from './bankui.js';

const $ = id => document.getElementById(id), hyp = Math.hypot, SHOP = 99, TIRED = 14, TIME = 26, WAIT = [X - .75, Z + 10.9], SEAT = F + .45;
const LOOKS = {
  teller: { skin: '#b98056', top: '#0f5a4e', bottom: '#1f2a33', skirt: true, sash: '#1f2a33', female: true, style: 'bun', hair: '#17110d', fine: true, shoes: '#1b1614', glasses: 'clear' },
  second: { skin: '#9a6540', top: '#f3efe4', bottom: '#23303a', style: 'short', hair: '#14100d', fine: true, shoes: '#1b1614' },
  banker: { skin: '#a8714a', top: '#eef1f4', bottom: '#2a2f38', style: 'short', hair: '#6d6963', moustache: true, glasses: 'clear', fine: true, shoes: '#1b1614' },
  guard: { skin: '#8a5a3a', top: '#7f8fa3', bottom: '#22304a', style: 'crop', hair: '#17120e', moustache: true, cap: '#22304a', fine: true, shoes: '#17130f' },
};
const VOICE = { teller: 'teller', banker: 'banker', guard: { key: 'street1', female: false } }, point = new THREE.Vector3();

export class Bank {
  // o: scene, town, me, walker, story, law, popup, deal, hour, setHour, open, meet, part, again, goTo, bubble, enter(on) shows or leaves the screen, seize(left), small, coarse
  constructor(o) {
    Object.assign(this, o); this.t = 0; this.queue = []; this.news = []; this.sub = ''; this.staff = null; this.wing = 0; this.told = 0; this.leaves = this.town.branch.leaves; this.bar = this.town.boxes.find(b => Math.abs(b.x0 - (X - 1.3)) < .01 && Math.abs(b.x1 - (X + 1.3)) < .01); this.barZ = [this.bar.z0, this.bar.z1];
    const S = this.town.spots, W = AT.window, C = AT.chair; S.push({ kind: 'bank', x: W[0], z: W[1], r: 1.2, label: () => B.talkTeller, hide: () => !this.isOpen(), use: () => { this.crew(); this.meet(this.staff.teller); } }, { kind: 'bank', x: C[0], z: C[1], r: 1.2, quiet: true, label: () => B.talkBanker, hide: () => !this.isOpen(), use: () => { this.crew(); this.meet(this.staff.banker); } });
    for (const a of ATMS) S.push({ kind: 'atm', x: a.x, z: a.z + .95, r: .8, label: () => B.atm, use: () => this.machine(a) });
    addEventListener('keydown', e => { if (document.body.dataset.screen !== 'bank' || !this.panel || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (this.panel.key(e)) e.preventDefault(); });
  }
  isOpen(h = this.hour()) { return h >= HOURS[0] && h < HOURS[1]; }
  get inside() { const b = this.me.body; return inBank(b.x, b.z); }
  later(s, run) { this.queue.push({ at: this.t + s, run }); }

  // ---- the people
  make(key) { const a = new Athlete(LOOKS[key], this.scene), [x, z, h] = AT[key]; a.face_ = liveFace(a.p, gloss); a.key = key; a.host = this; a.home = h; a.gap = key === 'banker' ? 2.5 : 2.0; a.floor = key === 'banker' ? SEAT : F; a.put(x, z, h); a.rest = a.base = key === 'banker' ? 'sit' : 'idle'; a.face = h; return a; }
  crew() {
    if (this.staff) return; this.staff = { teller: this.make('teller'), second: this.make('second'), banker: this.make('banker'), guard: this.make('guard') }; const g = new THREE.Group(); for (let k = 0; k < 4; k++) if (Math.random() < .45) { const p = statue(anybody(), 'sit', Math.random() * 9); p.position.set(X + 3.6 + k * .72, SEAT - .02, Z + 11.0); p.rotation.y = Math.PI; g.add(p); } this.others = g.children.length ? bake(g) : null; if (this.others) { this.others.castShadow = false; this.scene.add(this.others); }
  }
  leaveAll() { if (!this.staff) return; for (const a of [...Object.values(this.staff), this.client].filter(Boolean)) { a.face_?.gone(); a.gone(); } this.staff = this.client = null; if (this.others) { this.others.removeFromParent(); this.others.geometry.dispose(); this.others = null; } }
  talkTo(a, l, near = 1) { say(l[0], VOICE[a.key], near); const s = Math.max(1.4, lasts(l[0]) + .2); a.until = this.t + s; return s; }

  tick(dt, playing) {
    this.t += dt; while (this.queue.length && this.t > this.queue[0].at) this.queue.shift().run(); if (playing) this.post(); const b = this.me.body, d = hyp(b.x - X, b.z - (Z + 9)), openNow = this.isOpen(), shift = !!this.shift; if (d < 46) this.crew(); else if (d > 58 && !shift) this.leaveAll();
    // Glass doors: they give way when somebody walks up to them, and are locked in the evening. Whoever is inside always gets out.
    const may = openNow || this.inside, want = may && !this.me.vehicle && Math.abs(b.x - X) < 2.4 && Math.abs(b.z - (Z + 11.6)) < 2.3 ? 1 : 0; if (want !== this.wants) { this.wants = want; if (d < 25 && this.t > 1) sfx.door(); } this.wing += (want - this.wing) * ease(5.5, dt); this.leaves.forEach((m, i) => { m.rotation.y = (i ? -1 : 1) * 1.42 * this.wing; }); [this.bar.z0, this.bar.z1] = may ? [9e3, 9e3] : this.barZ;
    if (!this.staff) return; const S = this.staff, robbed = this.scare > this.t;
    for (const k in S) {
      const a = S[k]; a.shown = k === 'guard' || (openNow || this.talking === a || shift) && !(shift && k === 'second'); if (!a.shown || d > 40) continue; const D = hyp(a.x - b.x, a.z - b.z); a.face = k !== 'second' && D < 5.2 && !shift ? Math.atan2(b.x - a.x, b.z - a.z) : a.home; if (k === 'banker' && a.face !== a.home) a.face = clamp(Math.atan2(Math.sin(a.face), Math.cos(a.face)), -.7, .7);
      a.rest = robbed && k !== 'guard' ? 'yield' : a.base === 'sit' ? 'sit' : a.until > this.t ? 'talk' : a.waved > this.t ? 'wave' : k === 'guard' && D > 6 ? 'hips' : 'idle'; if (k === 'guard' && playing && D < 4.2 && !this.me.vehicle && !this.inside && this.t > (a.again ?? 0) && !this.law.stars) { a.again = this.t + 90; a.waved = this.t + 1.5; const l = openNow ? GUARD.hello : GUARD.shut; this.talkTo(a, l, .9); this.bubble(a, l[0]); }
      this.story.live_.call({ t: this.t }, a, dt); a.update(dt);
    }
    this.visitor(dt, d, openNow && !shift && !robbed); if (this.shift) this.serve(dt); if (this.hand) this.hand(dt);
  }
  // One other customer at the second window, who comes and goes.
  visitor(dt, d, on) {
    let c = this.client; if (!c) { if (on && d < 40 && this.t > (this.next ?? 2)) { c = this.client = this.guest(anybody()); c.way = [WAIT, [X - 1.0, Z + 8.5], AT.side]; c.put(X - .4, Z + 12.6, Math.PI); c.stay = this.t + 18 + Math.random() * 20; } return; } this.stroll(c); if (!c.way.length && !c.to && !c.done) { c.face = Math.PI; c.rest = Math.floor(this.t / 4) % 2 ? 'talk' : 'idle'; } if ((this.t > c.stay || !on) && !c.done) { c.done = true; c.face = null; c.rest = 'idle'; c.way = [[X - 1.0, Z + 8.5], WAIT, [X - .4, Z + 13.4], [X - 3.4, Z + 15.4], [X - 14, Z + 15.6]]; } c.update(dt); if (c.done && !c.way.length && !c.to || d > 44) { c.gone(); this.client = null; this.next = this.t + 8 + Math.random() * 14; }
  }
  guest(look) { const c = new Athlete(look, this.scene); c.floor = F; c.way = []; return c; }
  stroll(c) { if (!c.to && c.way.length) { const [x, z] = c.way.shift(); c.go(x, z, 1.5); } }

  // ---- letters and news from the bank
  morning() { this.news.push(...morning(left => this.seize(left))); }
  post() {
    if (!this.open() || this.story.busy || this.t < this.told) return; const h = this.hour(); if (h >= 18 && h < 18.4 && this.asked !== save.day) { this.asked = save.day; const n = short(); if (n) { this.told = this.t + 5; return this.popup(B.evening(rupees(n))); } }
    if (!this.news.length || h < 5) return; const [k, a, c] = this.news.shift(); this.told = this.t + 5.2; if (B.news[k]) { if (k !== 'inst') sfx.pay(); return this.popup(B.news[k](a == null ? '' : rupees(a))); }
    const text = k === 'seize' ? B.seize(c, rupees(a)) : B[k](rupees(a), rupees(c)); this.deal({ title: B.letter, tag: B.name, text, note: B.balance(rupees(acct().bal)), buttons: [[B.goBank, () => this.goTo({ x: X, z: Z + 19.4, name: B.name })], [B.okay, null]] });
  }

  // ---- the talk box. Same shape as in the shops and the hospital.
  title(k) { return k === 'banker' ? B.banker : B.teller; }
  speak(a, l) { $('askName').textContent = this.title(a.key); tell(l[0]); return this.talkTo(a, l); }
  greet(a) { this.talking = a; this.sub = ''; this.queue = []; const L = acct().loan, t = a.key === 'teller'; ready(Object.values(t ? TELLER : BANKER).map(l => l[0]), t ? 'f' : 'm'); this.speak(a, t ? this.law.owes(SHOP) ? TELLER.ban : acct().on ? TELLER.what : TELLER.hello : L?.miss ? BANKER.late : BANKER.hello); }
  gone() { this.talking = null; this.sub = ''; }
  menu(a) {
    const A = acct(), owes = this.law.owes(SHOP), bye = ['bye', B.bye]; if (a.key === 'banker') {
      if (owes) return [['amends', B.amends(rupees(owes)), save.bank < owes], bye]; const L = A.loan, n = shiftsLeft(), l = L ? [['inst', B.inst(rupees(Math.min(L.inst, L.left))), funds() < Math.min(L.inst, L.left)], ['settle', B.settle(rupees(wholeLoan())), funds() < wholeLoan()]] : LOANS.map(q => [`loan:${q.id}`, B.loan(B.loans[q.id], rupees(q.sum))]); return [...l, ['job', n ? B.job(rupees(WAGE * SERVE * (A.jobs >= SENIOR ? 1.5 : 1))) : B.job(0), !n || !!this.law.stars || this.story.busy], bye];
    }
    if (owes) return [bye]; const back = ['back', B.back], c = save.bank; if (!A.on) return [['open', B.open(rupees(200)), c < 200], ...this.steal(), bye];
    if (this.sub === 'in') return [...[500, 1000, 5000, 10000].filter(n => n < c).map(n => [`inn:${n}`, rupees(n)]), [`inn:${c}`, B.all(rupees(c)), !c], back]; if (this.sub === 'out') return [...[500, 1000, 5000, 10000, 50000].filter(n => n < A.bal).map(n => [`outt:${n}`, rupees(n)]), [`outt:${A.bal}`, B.all(rupees(A.bal)), !A.bal], back];
    if (this.sub === 'fix') return [...FIX.sums.map(n => [`fix:${n}`, B.fixSum(rupees(n), rupees(fixWorth(n))), funds() < n || A.fix.length > 5]), back]; return [['in', B.in, !c], ['out', B.out, !A.bal], ['fix', B.fix], ['book', B.book], ...this.steal(), bye];
  }
  steal() { return this.story.busy || this.law.stars ? [] : [['rob', B.rob]]; }
  // What is handed over the counter, and in which direction.
  thing(id) { const k = id.split(':')[0]; return ['inn', 'fix', 'inst', 'settle', 'amends', 'open'].includes(k) ? ['note500', false] : k === 'outt' ? ['note500', true] : null; }
  answer(a, id) {
    if (id === 'bye') { this.speak(a, a.key === 'teller' ? TELLER.bye : BANKER.bye); return 'bye'; } if (id === 'back') { this.sub = ''; return; } if (['in', 'out', 'fix'].includes(id)) { this.sub = id; return; } const [k, v] = id.split(':'), n = +v;
    if (id === 'open') { if (!open()) return; this.speak(a, TELLER.open); sfx.pay(); this.popup(B.opened); return 'give'; } if (k === 'inn') { if (!putIn(n)) return; this.sub = ''; this.speak(a, TELLER.in); sfx.pay(); this.popup(B.balance(rupees(acct().bal))); return 'give'; } if (k === 'outt') { if (!takeOut(n)) return; this.sub = ''; this.speak(a, TELLER.out); sfx.pay(); this.popup(B.balance(rupees(acct().bal))); return 'give'; }
    if (k === 'fix') { if (!fixIt(n)) return; this.sub = ''; this.speak(a, TELLER.fix); sfx.pay(); return 'give'; } if (id === 'book') { this.part(); this.show('book', openBook(() => this.close())); return 'wait'; }
    if (id === 'rob') { this.speak(a, TELLER.scared); this.scare = this.t + 9; this.later(1.9, () => { this.part(); trusted(-50); this.law.robBank(); const g = this.staff?.guard; if (g) { this.talkTo(g, GUARD.stop); this.bubble(g, GUARD.stop[0]); } }); return 'wait'; } if (id === 'amends') { if (this.law.repay(SHOP)) { trusted(25); this.speak(a, BANKER.square); return 'give'; } return; }
    if (k === 'loan') { const l = loanById(v), why = refusal(l); if (why) { this.speak(a, BANKER.no); this.popup(why === 'account' ? B.needAcct : B.needTrust(Math.round(acct().trust), l.trust)); return; } const s = this.speak(a, BANKER.yes); this.later(Math.min(s, 2.4), () => { this.part(); this.show('paper', openPaper(l, ok => { this.close(); if (!ok || !lend(l)) return; sfx.pay(); this.popup(B.granted(rupees(l.sum))); })); }); return 'wait'; }
    if (id === 'inst' || id === 'settle') { const got = payLoan(id === 'settle'); if (!got) return; sfx.pay(); this.speak(a, acct().loan ? BANKER.part : BANKER.paid); this.popup(`-${rupees(got)}`); return 'give'; }
    if (id === 'job') { if (save.energy < TIRED + 6) return this.popup(B.tired); const s = this.speak(a, BANKER.job); this.later(Math.min(2.6, s), () => { this.part(); this.work(); }); return 'wait'; }
  }

  // ---- in front of a machine
  machine(a) {
    if (!acct().on) return this.deal({ title: 'ATM', tag: B.name, text: B.noCard, note: '', buttons: [[B.goBank, () => this.goTo({ x: X, z: Z + 19.4, name: B.name })], [B.okay, null]] }); const w = this.walker; w.vx = w.vz = w.speed = 0; let tap = 9, cash = 9; const from = [w.x, w.z, w.h]; let k = 0; this.at = a;
    this.hand = dt => { k = Math.min(1, k + dt * 2.2); tap += dt; cash += dt; const q = smooth(k), x = a.x - .03, z = a.z + .78; w.x = from[0] + (x - from[0]) * q; w.z = from[1] + (z - from[1]) * q; w.h = from[2] + Math.atan2(Math.sin(Math.PI - from[2]), Math.cos(Math.PI - from[2])) * q; w.y = this.town.height(w.x, w.z) + (a.own ? .02 : 0); w.idle += dt; w.up.visible = true; w.up.position.set(w.x, w.y, w.z); w.up.rotation.set(0, w.h, 0, 'YXZ'); pose(w.up, k < 1 ? 'walk' : 'idle', k < 1 ? w.phase += dt * 6 : w.idle, -.3); if (k > .8) { const y = a.own ? F : .14, low = cash < 1 ? 1 : 0; w.up.updateMatrixWorld(true); point.set(a.x + (low ? .05 : .02), y + (low ? .9 : 1.05) + (tap < .16 ? -.012 : .02), a.z + (low ? .1 : a.own ? .04 : -.06)); w.up.userData.hips.worldToLocal(point); reach(w.up, 0, point, .33); w.up.userData.torso.rotation.x += .08; } settle(w.up, ease(10, dt)); };
    this.show('atm', openAtm({ coarse: this.coarse, close: () => this.close(), touch: () => { tap = 0; }, cash: () => { cash = 0; }, paid() {}, whirr: s => { for (let i = 0; i < s / .11; i++) this.later(i * .11, () => sfx.card()); } }));
  }
  left() { return atmLeft(); }
  nearest() { const b = this.me.body; return ATMS.reduce((p, q) => hyp(q.x - b.x, q.z - b.z) < hyp(p.x - b.x, p.z - b.z) ? q : p); }

  // ---- a shift behind the counter
  work() {
    const w = this.walker, [x, z, h] = AT.second; this.fade(true); this.enter(true); this.view_ = 'till'; this.panel = null; $('bankBox').replaceChildren(); this.visitorAway(); ready(Object.values(CLIENT).map(l => l[0]), 'm'); ready(Object.values(CLIENT).map(l => l[0]), 'f'); this.later(.55, () => {
      w.reset(x, z, h); w.y = F; this.shift = { i: -1, right: 0, tips: 0, hard: acct().jobs >= SENIOR, wait: .4 }; this.panel = openCounter(() => this.finish(true)); this.panel.info(0, 0); this.fade(false);
      this.hand = dt => { w.idle += dt; w.up.visible = true; w.up.position.set(w.x, F, w.z); w.up.rotation.set(0, w.h, 0, 'YXZ'); pose(w.up, 'idle', w.idle); w.up.updateMatrixWorld(true); const busy = this.panel?.open ? 1 : 0; for (const i of [0, 1]) { const s = i ? 1 : -1; point.set(w.x + s * (.16 + busy * .03 * Math.sin(this.t * 5 + i)), F + 1.08 + busy * .02 * Math.sin(this.t * 7 + i * 2), w.z + .5); w.up.userData.hips.worldToLocal(point); reach(w.up, i, point, .33); } w.up.userData.torso.rotation.x += .1; settle(w.up, ease(10, dt)); };
    });
  }
  visitorAway() { if (this.client) { this.client.gone(); this.client = null; } this.next = this.t + 12; }
  serve(dt) {
    const s = this.shift, g = s.guest; if (g) { this.stroll(g); g.update(dt); } if (s.old) { this.stroll(s.old); s.old.update(dt); if (!s.old.way.length && !s.old.to) { s.old.gone(); s.old = null; } }
    if (s.state === 'ask') { s.t += dt; this.panel.time(Math.max(0, 1 - s.t / TIME)); return; } if (s.state === 'come') { if (g.way.length || g.to) return; g.face = Math.PI; g.rest = 'talk'; const c = s.c = customer(s.i, s.hard), l = c.kind === 'out' ? s.i % 2 ? CLIENT.out2 : CLIENT.out : CLIENT[c.kind]; say(l[0], g.who, 1); this.bubble(g, l[0]); s.state = 'ask'; s.t = 0; this.later(1.4, () => { g.rest = 'idle'; }); this.panel.ask(c, s.hard, ok => this.served(ok)); return; }
    if ((s.wait -= dt) > 0) return; if (++s.i >= SERVE) return this.finish(); const who = ['street2', 'lady1', 'street1', 'lady2'][(s.i + save.day) % 4], f = who.startsWith('lady'); let look; do look = anybody(); while (!!look.female !== f); const n = s.guest = this.guest(look); n.who = { female: f, key: who }; n.put(X - .7, Z + 10.4, Math.PI); n.way = [[X - 1.0, Z + 8.6], AT.side]; s.state = 'come'; this.panel.clear(); this.panel.info(s.i, s.right * WAGE + s.tips);
  }
  served(ok) {
    const s = this.shift, g = s.guest, tip = ok ? Math.max(0, Math.round((1 - s.t / TIME) * 5) * 10) : 0; s.state = 'done'; if (ok) { s.right++; s.tips += tip; sfx.pay(); if (tip) this.popup(B.w.tip(rupees(tip))); } else sfx.sad(); const l = !ok ? CLIENT.wrong : s.c.kind === 'fake' && s.c.bad >= 0 ? CLIENT.bad : CLIENT.right; say(l[0], g.who, 1); this.bubble(g, l[0]); g.rest = ok ? 'wave' : 'head'; this.panel.info(s.i, s.right * WAGE + s.tips); s.wait = Math.max(1.8, lasts(l[0]) + .5);
    this.later(s.wait - .1, () => { if (this.shift !== s) return; g.face = null; g.rest = 'idle'; g.way = [[X - .5, Z + 9.2], [X - .4, Z + 13], [X - 4, Z + 15.4]]; s.old?.gone(); s.old = g; s.guest = null; });
  }
  finish() {
    const s = this.shift; if (!s || s.over) return; s.over = true; this.fade(true); this.later(.55, () => {
      for (const g of [s.guest, s.old]) g?.gone(); this.shift = null; const n = s.i >= SERVE ? worked(s.right, s.tips) : worked(Math.min(3, s.right), s.tips); save.energy = Math.max(0, save.energy - TIRED); save.water = Math.max(0, save.water - 8); store(); this.setHour((this.hour() + 2) % 24); this.close(); const w = this.walker; w.reset(AT.chair[0], AT.chair[1], Math.PI); w.y = F; this.turn(Math.PI); this.fade(false); sfx.pay(); this.later(this.staff ? 2.7 : .2, () => { this.popup(B.w.pay(rupees(n.pay))); if (n.risen) this.later(2.6, () => this.popup(B.w.rise)); }); const a = this.staff?.banker; if (a) { const l = n.risen ? BANKER.senior : BANKER.done; this.talkTo(a, l); this.bubble(a, l[0], 1.35); }
    });
  }

  // ---- the screen and the camera
  show(kind, panel) { this.view_ = kind; this.panel = panel; this.enter(true); }
  close() { this.panel?.stop(); this.panel = null; this.hand = null; this.at = null; this.view_ = ''; this.enter(false); }
  back() { if (this.view_ === 'till' && !this.panel) return; this.panel?.back(); }
  // Thrown out of it all: fainted, arrested, back to the first page.
  reset() { if (this.shift) { for (const g of [this.shift.guest, this.shift.old]) g?.gone(); this.shift = null; } this.panel?.stop(); this.panel = null; this.hand = null; this.at = null; this.view_ = ''; this.queue = []; this.scare = 0; this.talking = null; }
  view(cam, dt, portrait) {
    const w = innerWidth, h = innerHeight, a = this.at; if (a) { const y = a.own ? F : .14; if (portrait) { cam.position.set(a.x + .95, y + 1.95, a.z + 2.3); cam.lookAt(a.x - .02, y + 1.18, a.z); cam.setViewOffset(w, h, 0, h * .3, w, h); cam.fov = 60; } else { cam.position.set(a.x + 1.05, y + 1.75, a.z + 2.0); cam.lookAt(a.x, y + 1.12, a.z); cam.setViewOffset(w, h, w * .2, 0, w, h); cam.fov = 44; } }
    else if (this.view_ === 'till') { const [x, z] = AT.second; cam.position.set(x + .95, F + 1.95, z - 1.55); cam.lookAt(x - .1, F + 1.35, z + 2.0); cam.setViewOffset(w, h, portrait ? 0 : 0, h * (portrait ? .24 : h < 480 ? .3 : .2), w, h); cam.fov = portrait ? 66 : 56; }
    else { const b = this.walker, s = Math.sin(b.h), c = Math.cos(b.h); cam.position.set(b.x - s * 1.1 + c * 1.0, b.y + 1.8, b.z - c * 1.1 - s * 1.0); cam.lookAt(b.x + s * 1.6, b.y + 1.1, b.z + c * 1.6); cam.fov = 55; } cam.updateProjectionMatrix();
  }
}
