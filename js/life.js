// The player's own life: health, a house, vehicles, businesses and the page that shows them all.
import { save, store } from './save.js';
import { count } from './stats.js';
import { T, LIFE, LOOK, FARM, FISHING, PALS, SAID, XMAS as X, NEEDS, BUS, LAW, BANK, rupees } from './text.js';
import { level } from './law.js';
import { SAY, NAMES } from './script.js';
import { WORKS, DOOR, CARPORT, PLOT, growth, priceOf, onPlot } from './estate.js';
import { onLang } from './lang.js';
import { MISSIONS } from './story.js';
import { park } from './parking.js';
import { sfx } from './audio.js';
import { FIELD, JETTY, worth } from './farm.js';
import { SANTA } from './season.js';
import { SENIOR, acct, fixWorth, funds, loanOf, spend, RATE, RATE_TOP } from './ledger.js';
import { X as BX, Z as BZ } from './branch.js';
import { SEASON } from './calendar.js';
import { PLACES_ } from './fishing.js';
import { FRIENDS, bond, hearts } from './pals.js';
import { STAND } from './traffic.js';
import { words, nameOf } from './paintwords.js';
import { AT } from './workshop.js';

const $ = id => document.getElementById(id), HOUSE = [5000, 3000, 6000, 8000, 10000], EXTRA = { garden: 2500, garage: 4000, solar: 6000 }, FREE = [2, 6], STEPS = [0, 4, 12, 24, 38, 54];
export const PRICE = v => ({ tuk: 12000, bike: 8000, cycle: 1200, van: 35000, tractor: 20000, lorry: 45000, bus: 80000 })[v.kind] ?? (v.style === 'hatch' ? 22000 : 30000);
const MAX = 2; // vehicles in one person's name, as in papers.js
const sum = l => l.reduce((a, b) => a + b, 0), make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };

export class Life {
  // o: town, fleet, estate, story, me, walker and what the game can do: popup, deal, openPanel, closePanel, goTo, setHour, hour, free, alight.
  constructor(o) {
    Object.assign(this, o); this.calm = 0; this.sore = 0; this.told = 0; this.tab = 'jobs'; const S = this.town.spots; for (const w of WORKS) S.push({ kind: 'work', id: w.id, x: w.x, z: w.z, r: 2 }); S.push({ kind: 'house', x: DOOR.x, z: DOOR.z - 1.6, r: 2.2 });
    this.estate.show(save.house, save.extra); $('lifeTabs').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) { this.tab = k; this.draw(); $('lifeBody').scrollTop = 0; } }; onLang(() => { if (document.body.dataset.screen === 'life') this.draw(); });
  }
  label(s) { return s.kind === 'work' ? LIFE.workNear(LIFE.works[s.id]) : save.house === 5 ? LIFE.house[5] : LIFE.house[save.house]; }
  // Big things may be paid from the account as well.
  pay(n) { if (!spend(n)) { this.popup(T.poor); return false; } sfx.pay(); return true; }

  // ---- health
  hurt(n) { if (n < 1 || this.sore > 0) return; this.sore = .7; this.calm = 7; save.health = Math.max(0, save.health - n); const f = $('hurt'); f.className = ''; void f.offsetWidth; f.className = 'on'; if (save.health < 25 && save.health > 0) this.popup(this.weakTip?.() ?? LIFE.weak); if (save.health <= 0) { if (this.mercy) { save.health = 1; this.mercy(); } else this.faint(); } }
  heal(n) { save.health = Math.min(100, save.health + n); }
  tick(dt) {
    this.sore -= dt; this.calm -= dt; this.told -= dt; if (this.owed && !this.story.busy) { this.popup(LIFE.income(rupees(this.owed))); sfx.pay(); this.owed = 0; }
    if (save.energy > 30 && save.water > 25 && this.calm < 0 && save.health < 100) this.heal(dt * .55); if ((save.energy <= 0 || save.water <= 0) && save.health > 12) save.health -= dt * .35;
  }
  bill() { return Math.min(Math.round(save.bank * .1 / 10) * 10, 1000); }

  // ---- vehicles
  free(v) { const i = this.fleet.indexOf(v); return !this.open() || FREE.includes(i) || save.own.includes(i) || save.rent.includes(i) || this.story.lent.has(v) || !!this.papers?.clean.has(v); }
  mine(i) { return FREE.includes(i) || save.own.includes(i); }
  name(v) { return T.vehicle[v.kind]; }
  // Bought over the phone from "My life". Everybody in the village knows whose vehicle is whose.
  buy(i) { if (this.papers.full()) return this.tooMany(); const v = this.fleet[i], n = this.name(v); if (!this.pay(PRICE(v))) return; save.own.push(i); count('vehicle bought', { vehicle: v.kind }); this.papers.bought(v); save.respect += 2; store(); this.popup(LIFE.bought(n)); this.draw(); }
  // Two are the most one person may have. Selling is asked about first, and leads back to this page.
  tooMany() { const W = words(), P = this.papers; this.closePanel(); this.deal({ title: P.count() > MAX ? W.over : W.full, tag: LIFE.cars, text: W.fullText, note: W.rule, buttons: [...P.owned().slice(0, 4).map(([i, v]) => [W.sellOne(nameOf(v), rupees(P.value(v))), () => this.askSell(i), !P.canSell(i)]), [W.no, () => this.show('cars')]] }); }
  askSell(i) { const W = words(), P = this.papers, v = this.fleet[i], n = rupees(P.value(v)), name = nameOf(v); this.closePanel(); this.deal({ title: W.ask(name), tag: LIFE.cars, text: W.askText(n), note: P.damage.of(v) > 8 ? W.dented : '', buttons: [[W.yes, () => { if (P.sell(i)) { sfx.pay(); this.show('cars'); this.popup(W.sold(name, n)); } }], [W.no, () => this.show('cars')]] }); }
  // Above the list: how many there are, and where a stolen one gets its papers.
  carsHead() { const W = words(), n = this.papers.count(), go = this.go(AT.out[0], AT.out[1] + 1, W.shop); go[0] = W.toShop; const b = make('button', 'plain', go[0]); b.onclick = go[1]; const p = make('div', 'ptCount', make('b', '', W.mine), make('span', '', W.count(n, MAX)), make('span', 'ptPips', ...Array.from({ length: Math.max(MAX, n) }, (_, i) => make('i', i < n ? 'on' : '')))); return make('div', 'ptHead', p, make('p', 'small', `${W.rule} ${W.life}`), b); }
  bring(i) { const v = this.fleet[i], b = this.me.body; if (this.me.vehicle === v || this.story.busy) return; const home = save.extra.includes('garage') && onPlot(b.x, 12) && b.z > 100; if (home && !this.fleet.some(o => o !== v && Math.hypot(o.x - CARPORT.x, o.z - CARPORT.z) < 6)) v.reset(CARPORT.x, CARPORT.z, CARPORT.h); else park(v, this.fleet, undefined, { x: b.x, z: b.z }); this.closePanel(); this.popup(LIFE.brought(this.name(v))); this.goTo({ x: v.x, z: v.z, name: this.name(v), quiet: true }); }

  // ---- the house
  build() {
    const cost = HOUSE[save.house]; if (save.house > 4 || !this.pay(cost)) return; const done = save.house === 4, land = save.house === 0; save.house++; if (land) save.respect += 2; if (done) save.respect += 5; store(); this.closePanel();
    this.story.playScene(async s => {
      const X = PLOT.x, Z = 113.6, p = [87.4, 114.7]; await s.open(land ? 'build' : done ? 'home' : 'built', X, Z); s.unride(); s.dismissAll(); if (land) this.estate.show(save.house, save.extra); s.place('hero', p[0], p[1], .2); s.place('baas', p[0] - 1.5, p[1] + .1, .2); s.fade(false);
      if (land) { await s.shot([X + 7, 3.2, 108], [X, .6, 121], { to: [X + 2, 2.6, 109], fov: 52, time: 2.6 }); await s.talk('build'); } else {
        for (const k of ['hero', 'baas']) s.person(k).face = 0; s.shot([X - 9, 4.4, 106.6], [X, 1.6, 122], { to: [X - 5, 3.8, 107.2], fov: 54, time: 2.4 }); sfx.clack(1800); await s.hold(1.1); await s.fade(true); for (const d of [0, .3, .6, .9]) setTimeout(() => sfx.clack(2400), d * 1000); this.setHour(this.hour() < 16 ? this.hour() + 3 : this.hour()); this.estate.show(save.house, save.extra); await s.pause(1); await s.fade(false); s.sparks.stop();
        await s.shot([X - 10, 3.4, 106], [X, 1.9, 122], { to: [X + 8, 4.6, 106.6], look: [X - 1, 2, 122], fov: 56, time: done ? 5.4 : 3.6 }); if (done) sfx.cheer(.8); await s.talk(done ? 'home' : 'built'); } await s.close(p[0], p[1], .2);
    });
  }
  addExtra(k) { if (save.extra.includes(k) || save.house < 5 || !this.pay(EXTRA[k])) return; save.extra.push(k); save.respect += 1; store(); this.estate.show(save.house, save.extra); this.draw(); }
  tired() { const h = this.hour(); return h > 18 || h < 5.5 || save.energy < 40; }
  sleep() { if (save.house < 5 || !this.tired()) return this.popup(LIFE.noSleep); this.closePanel(); this.story.playScene(async s => { await s.fade(true); await s.pause(1.2); this.setHour(6.5, true); save.health = 100; save.energy = Math.max(55, save.energy - 12); save.water = Math.max(55, save.water - 15); store(); await s.fade(false); }).then(() => this.popup(LIFE.awake)); }

  // ---- businesses
  income() { return sum(WORKS.map(w => save.works[w.id] ? w.pay * growth[save.works[w.id] - 1] : 0)) + (save.extra.includes('solar') ? 150 : 0); }
  grow(w) { const n = save.works[w.id] ?? 0; if (n > 2 || save.story < (w.after ?? 0) || !this.pay(priceOf(w, n))) return; save.works[w.id] = n + 1; if (!n) save.respect += 2; store(); this.draw(); }
  // Six in the morning, or the first moment after a night that was skipped.
  morning() { save.day++; save.rent = []; this.bank?.morning(); const n = Math.round(this.income()); if (n) { save.bank += n; this.owed = (this.owed ?? 0) + n; } if (save.wed && save.house === 5) { save.energy = save.water = 100; save.health = Math.min(100, save.health + 30); setTimeout(() => this.popup(PALS.breakfast(NAMES[save.partner])), 5200); } store(); }

  use(s) {
    this.at = s; this.show(s.kind === 'work' ? 'work' : 'home');
  }
  show(tab = this.tab) { this.tab = tab; this.openPanel(); this.draw(); $('lifeTabs').querySelector('.on')?.focus({ preventScroll: true }); }
  near(x, z, r = 7) { const b = this.me.body; return Math.hypot(b.x - x, b.z - z) < r; }

  // ---- the page itself
  draw() {
    const tabs = ['jobs', 'pals', 'farm', 'home', 'cars', 'work', 'money', 'me']; $('lifeTabs').replaceChildren(...tabs.map(k => { const b = make('button', k === this.tab ? 'on' : '', k === 'money' ? BANK.life : LIFE[k]); b.dataset.k = k; b.setAttribute('aria-pressed', k === this.tab); return b; })); $('lifeCash').textContent = `${LIFE.day(save.day)}, ${LIFE.cash(rupees(save.bank))}${acct().on ? `, ${BANK.balance(rupees(acct().bal))}` : ''}`; $('lifeBody').replaceChildren(...this[`tab_${this.tab}`]().filter(Boolean));
  }
  row(title, text, note, buttons = [], cls = '') { const q = make('div', 'does', ...buttons.filter(Boolean).map(([t, run, off, plain]) => { const b = make('button', plain ? 'plain' : 'main', t); b.disabled = !!off; b.onclick = run; return b; })); return make('li', cls, make('div', 'what', make('b', '', title), text ? make('span', '', text) : null, note ? make('em', '', note) : null), q.childElementCount ? q : null); }
  go(x, z, name) { return [LIFE.go, () => { this.closePanel(); this.goTo({ x, z, name }); }, false, true]; }
  tab_jobs() {
    const S = this.story, list = S.open_(), rows = list.map(m => { const on = save.track === m.id; return this.row(S.title_(m), S.about(m), [S.tag_(m), NAMES[m.who], SAY.prize(rupees(m.pay)), m.again ? LIFE.again : '', m.night ? LIFE.nightOnly : ''].filter(Boolean).join(' · '), [[on ? SAY.untrack : SAY.track, () => { S.track(m.id); on ? this.draw() : this.closePanel(); }, S.busy, on]], m.main ? 'big' : ''); }), done = MISSIONS.filter(m => !m.main && save.jobs.includes(m.id) && !m.again);
    const s = this.season(), n = s.found.length; if (s.on && !save.season.prize) rows.unshift(this.row(X.jobs[SEASON], X.jobText, `${n}/12 · ${SAY.prize(rupees(3000))}`, [this.go(SANTA.x, SANTA.z - 1.6, X.name)], 'big'));
    const all = MISSIONS.filter(m => m.main), at = Math.min(save.story, all.length), saga = make('div', 'saga', make('p', '', make('b', '', `${SAY.story} ${at}/${all.length}`), make('span', '', at >= all.length ? SAY.allDone : `${Math.round(at / all.length * 100)}%`)), make('i', '', ...all.map((_, i) => make('u', i < at ? 'on' : i === at ? 'now' : ''))), make('ol', '', ...all.map((m, i) => { const li = make('li', i < at ? 'on' : i === at ? 'now' : '', i <= at ? S.title_(m) : SAY.secret); return li; })));
    rows.push(this.row(BUS.job.title, BUS.job.text, `${save.bus?.n ? `${BUS.job.done(save.bus.n, rupees(save.bus.best))} · ` : ''}${BUS.job.pay(rupees(450), rupees(1100))}`, [this.go(STAND.x, STAND.z, BUS.keeper)]));
    if (this.dropRow) rows.push(this.dropRow());
    return [saga, rows.length ? make('ul', 'rows', ...rows) : make('p', '', LIFE.noJobs), done.length ? make('p', 'small', `${LIFE.done}: ${done.map(m => S.title_(m)).join(', ')}`) : null, save.story ? (() => { const b = make('button', 'plain', LIFE.fresh); b.disabled = S.busy; b.onclick = () => { this.closePanel(); this.deal({ title: LIFE.fresh, tag: '', text: LIFE.freshAsk, note: '', buttons: [[LIFE.yes, () => { save.story = 0; save.jobs = []; save.track = ''; store(); S.abandon(); }], [LIFE.no, null]] }); }; return b; })() : null];
  }
  tab_home() {
    const h = save.house, here = this.near(DOOR.x, DOOR.z - 1, 9), cost = HOUSE[h], bar = make('div', 'pips', ...HOUSE.map((_, i) => make('i', i < h ? 'on' : ''))), rows = []; if (h < 5) rows.push(this.row(LIFE.next[h], LIFE.houseText[h], rupees(cost), [here ? [LIFE.next[h], () => this.build(), funds() < cost || this.story.busy] : this.go(DOOR.x, DOOR.z - 1.4, LIFE.home)], 'big')); else rows.push(this.row(LIFE.house[5], LIFE.houseText[5], '', [here ? [LIFE.sleep, () => this.sleep(), this.story.busy || !this.tired()] : this.go(DOOR.x, DOOR.z - 1.4, LIFE.home)], 'big'));
    for (const k in EXTRA) { const has = save.extra.includes(k); rows.push(this.row(LIFE.extra[k], h < 5 ? LIFE.needAll : LIFE.extraText[k], has ? LIFE.own : rupees(EXTRA[k]), has || h < 5 ? [] : [here ? [LIFE.extra[k], () => this.addExtra(k), funds() < EXTRA[k]] : this.go(DOOR.x, DOOR.z - 1.4, LIFE.home)], h < 5 ? 'dim' : '')); } return [make('h3', '', LIFE.house[h]), bar, make('ul', 'rows', ...rows)];
  }
  tab_cars() { const order = this.fleet.map((v, i) => i).filter(i => !this.fleet[i].npc && !this.fleet[i].loot).sort((a, b) => this.mine(b) - this.mine(a) || PRICE(this.fleet[a]) - PRICE(this.fleet[b])); return [this.carsHead(), make('ul', 'rows', ...order.map(i => { const v = this.fleet[i], own = this.mine(i), rent = save.rent.includes(i); return this.row(nameOf(v), `${v.top} km/h`, own ? FREE.includes(i) ? `${LIFE.own}, ${LIFE.grandpa}` : LIFE.own : rent ? LIFE.rented : LIFE.others, [own || rent ? [LIFE.bring, () => this.bring(i), this.story.busy || this.me.vehicle === v] : [LIFE.buyIt(this.name(v), rupees(PRICE(v))), () => this.buy(i), funds() < PRICE(v) || this.story.busy], own ? FREE.includes(i) ? null : [words().sell(rupees(this.papers.value(v))), () => this.askSell(i), !this.papers.canSell(i), true] : this.go(v.x, v.z, this.name(v))], own ? 'big' : ''); })), make('p', 'small', LIFE.notYours)]; }
  // The field, the bag and the biggest fish.
  tab_farm() {
    const F = this.farm(), n = { empty: 0, dry: 0, grow: 0, ripe: 0 }; save.beds.forEach((_, i) => { n[F.state(i)]++; }); const state = Object.entries(n).filter(([, c]) => c).map(([k, c]) => `${FARM.state[k]} ${c}`).join(' · '), bag = Object.entries(save.bag).filter(([, [c]]) => c > 0), thing = k => FARM.crops[k] ?? FISHING.names[k] ?? PALS.gifts[k] ?? k, best = Object.entries(save.fish).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, kg]) => `${thing(k)} ${kg < 1 ? kg.toFixed(2) : kg.toFixed(1)} kg`).join(' · ');
    return [make('ul', 'rows', this.row(FARM.field, FARM.text, `${FARM.beds}: ${state}`, [this.go(FIELD.x, 15.4, FARM.field)], n.ripe || n.dry ? 'big' : ''), this.row(FISHING.sea, FISHING.text, best ? `${FISHING.big}: ${best}` : FISHING.none, [this.go(JETTY.x, JETTY.z0 - 1, FISHING.sea)]), this.row(FISHING.lake, '', '', [this.go(PLACES_.lake.x, PLACES_.lake.z - 2, FISHING.lake)]), this.row(bag.length ? SAID.inBag : SAID.empty, bag.map(([k, [c]]) => `${thing(k)} ×${c}`).join(', '), bag.length ? `${SAID.together(rupees(worth()))}. ${SAID.sellAt}` : SAID.sellAt))];
  }
  // Everybody the player can become friends with.
  tab_pals() {
    const p = this.pals(); return [make('p', '', PALS.text), make('ul', 'rows', ...Object.keys(FRIENDS).map(k => { const b = bond(k), [x, z] = p.spot(k), love = save.partner === k, f = FRIENDS[k].likes[0]; return this.row(`${NAMES[k]}  ${hearts(k)}`, PALS.who[k], love ? save.wed ? PALS.spouse : PALS.partner : b.met ? b.gift ? PALS.likes(PALS.fits[f]) : '' : PALS.unknown, [this.go(x, z, NAMES[k])], love ? 'big' : ''); }))];
  }
  tab_work() {
    return [make('p', '', LIFE.workText + ' ' + LIFE.perDay(rupees(this.income()))), make('ul', 'rows', ...WORKS.map(w => { const n = save.works[w.id] ?? 0, shut = save.story < (w.after ?? 0), here = this.near(w.x, w.z), cost = priceOf(w, n); return this.row(LIFE.works[w.id], shut ? LIFE.workLock(w.after) : n > 2 ? `${LIFE.lv(3)}. ${LIFE.maxed}` : n ? LIFE.lv(n) : '', LIFE.pays(rupees(w.pay * growth[Math.max(0, n - 1)])), shut || n > 2 ? [] : [here ? [n ? LIFE.grow(rupees(cost)) : LIFE.invest(rupees(cost)), () => this.grow(w), funds() < cost] : this.go(w.x, w.z, LIFE.works[w.id])], shut ? 'dim' : n ? 'big' : ''); }))];
  }
  // The account, what is put away, what is owed, and the job at the counter.
  tab_money() {
    const a = acct(), L = loanOf(), go = this.go(BX, BZ + 19.4, BANK.name), m = this.bank.nearest(), rows = [this.row(BANK.account, a.on ? BANK.balance(rupees(a.bal)) : BANK.noAcct, a.on ? BANK.perDay(rupees(Math.min(RATE_TOP, Math.floor(a.bal * RATE)))) : BANK.openAt, [go], 'big')];
    if (a.on) rows.push(this.row(BANK.nearest, BANK.m.left(rupees(this.bank.left())), '', [this.go(m.x, m.z + 1, BANK.nearest)])); for (const f of a.fix) rows.push(this.row(BANK.fix, BANK.fixes(rupees(fixWorth(f.n)), Math.max(1, f.end - save.day)), '')); rows.push(this.row(BANK.loanRow, L ? BANK.owing(BANK.loans[L.id], rupees(a.loan.left), rupees(a.loan.inst)) : BANK.noLoan, L ? a.loan.miss ? BANK.missed(a.loan.miss) : BANK.paper.how : BANK.loanText, [], a.loan?.miss ? 'big' : ''));
    rows.push(this.row(BANK.work, BANK.workText, a.jobs >= SENIOR ? BANK.senior : BANK.shifts(a.jobs, SENIOR), [go])); const bar = make('div', 'track', make('i')); bar.firstChild.style.transform = `scaleX(${a.trust / 100})`; return [make('p', '', BANK.lifeText), make('p', 'small', BANK.trust(Math.round(a.trust))), bar, make('ul', 'rows', ...rows)];
  }
  worth() { return save.bank + acct().bal + sum(acct().fix.map(f => f.n)) - (acct().loan?.left ?? 0) + sum(HOUSE.slice(0, save.house)) + sum(save.extra.map(k => EXTRA[k] ?? 0)) + sum(save.own.map(i => PRICE(this.fleet[i]))) + sum(WORKS.map(w => sum([0, 1, 2].slice(0, save.works[w.id] ?? 0).map(l => priceOf(w, l))))); }
  tab_me() {
    const r = STEPS.filter(n => save.respect >= n).length - 1, next = STEPS[r + 1], S = LIFE.stats, k = next ? (save.respect - STEPS[r]) / (next - STEPS[r]) : 1, bar = make('div', 'track', make('i')); bar.firstChild.style.transform = `scaleX(${k})`; const b = make('button', 'plain', LIFE.rename(save.name || NAMES.hero)); b.onclick = () => this.rename(); const c = make('button', 'plain', SAY.again); c.disabled = this.story.busy; c.onclick = this.again; const d = make('button', 'plain', LOOK.open); d.onclick = this.dress;
    const n = level(), fate = make('div', 'fate', make('div', '', make('span', '', LAW.ends[0]), make('b', '', LAW.levels[n]), make('span', '', LAW.ends[1])), make('i', '', make('u'))); fate.style.setProperty('--at', `${(save.law.k + 100) / 2}%`); fate.setAttribute('role', 'img'); fate.setAttribute('aria-label', `${LAW.name}: ${LAW.levels[n]}`);
    return [make('h3', '', `${save.name || NAMES.hero}, ${LIFE.ranks[r]}`), make('h4', '', LAW.name), fate, make('p', 'small', LAW.side[save.law.k <= -25 ? 0 : save.law.k >= 25 ? 2 : 1]), make('p', '', LIFE.respect(save.respect) + (next ? '. ' + LIFE.nextRank(next - save.respect, LIFE.ranks[r + 1]) : '')), bar, make('dl', 'stats', ...[[LIFE.health, `${Math.round(save.health)}%`], [NEEDS.food, `${Math.round(save.energy)}%`], [NEEDS.water, `${Math.round(save.water)}%`], [S.worth, rupees(this.worth())], [S.jobs, save.runs], [S.rides, save.shifts], [S.cricket, save.cricket], [S.volley, save.volley], [S.carrom, save.carrom], [S.omi, save.omi]].map(([a, v]) => make('div', '', make('dt', '', a), make('dd', '', String(v))))), make('div', 'row', d, b, c)];
  }
}
