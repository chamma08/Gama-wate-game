// The telephone: the player takes it out of the pocket, the village waits, and everything carried in the head is found on its screen.
import * as THREE from 'three';
import { pose, settle, reach } from './models.js';
import { shelter } from './sky.js';
import { save } from './save.js';
import { onLang } from './lang.js';
import { NAMES, SAY } from './script.js';
import { BANK as B, LIFE, rupees } from './text.js';
import { acct, loanOf } from './ledger.js';
import { PLACES } from './town.js';
import { W } from './phonetext.js';
import { ICON, cell, wallpaper } from './phoneart.js';
import { dropScreen, rateScreen } from './dropapp.js';
import { el, press } from './bankui.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id), hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, ease = (k, dt) => 1 - Math.exp(-k * dt), pic = (cls, html) => { const e = el('span', cls); e.innerHTML = html; return e; };
const button = (cls, kids, run, off, k) => { const b = press(cls, kids, run, off); if (k) b.dataset.k = k; return b; }, UPTIME = .3;
const APPS = ['drop', 'map', 'life', 'bank', 'bag', 'notes'];

// ---- what is on the screen
const SCREENS = {
  home(ph) {
    const h = ph.hour(), D = ph.drop, T = ph.cab.trip, paper = el('canvas', 'paper'), i = h < 5 ? 3 : h < 12 ? 0 : h < 16.5 ? 1 : h < 21 ? 2 : 3; ph.later.push(() => wallpaper(paper, h));
    const news = T ? [T.phase === 'seek' ? W.seek : T.phase === 'wait' ? W.here : `${W.comes(ph.cab.name)}. ${W.inn(W.secs(ph.cab.eta))}`] : D.q ? [W.request] : D.job ? [W.booked] : D.online ? [`DropMe: ${W.on}`] : null;
    return [paper, el('div', 'now', el('strong', '', ph.clock()), el('p', '', `${W.hello[i]}${save.name ? ` ${save.name}` : ''}`), el('small', '', [W.day(save.day), ph.sign()].filter(Boolean).join('  '))), news ? button('news', [pic('icon drop', ICON.drop), el('span', '', news[0]), pic('go2', ICON.go)], () => { ph.tab = T ? 'ride' : 'drive'; ph.go('drop'); }, false, 'news') : null,
      el('div', 'grid', ...APPS.map(k => button('app1', [pic(`icon ${k}`, ICON[k]), el('span', '', W.apps[k]), k === 'drop' && D.online ? el('i', 'lit1') : null], () => ph.run(k), false, k)))].filter(Boolean);
  },
  drop: dropScreen, rate: rateScreen,
  bank(ph) {
    const a = acct(), L = loanOf(), way = (p, name) => { ph.close(() => ph.goTo({ x: p.x, z: p.z, name })); }, bank = PLACES.find(p => p.key === 'bank');
    if (!a.on) return [title(ph, 'bank'), el('div', 'body none', pic('icon bank big', ICON.bank), el('h3', '', W.noAcct), el('p', '', W.openIt), button('go', W.toBank, () => way(bank, bank.name), ph.story.busy, 'way'))];
    const log = a.log.slice(-6).reverse(); return [title(ph, 'bank'), el('div', 'body bank', el('section', 'plastic', el('small', '', B.name), el('span', '', W.balance), el('strong', '', rupees(a.bal)), el('em', '', save.name || NAMES.hero)), el('p', 'pair', el('span', '', W.hand), el('b', '', rupees(save.bank))), L ? el('p', 'pair owe', el('span', '', W.loan), el('b', '', B.owing(B.loans[L.id], rupees(a.loan.left), rupees(a.loan.inst)))) : null, button('go', W.atm, () => { const t = ph.bank.nearest(); way(t, B.atm ?? 'ATM'); }, ph.story.busy, 'atm'),
      el('section', 'log', el('h3', '', W.entries), log.length ? el('ul', '', ...log.map(([d, k, n]) => el('li', '', el('span', 'txt', el('b', '', B.log[k] ?? k), el('small', '', W.day(d))), el('strong', n < 0 ? 'less' : '', `${n < 0 ? '-' : '+'}${rupees(Math.abs(n))}`)))) : el('p', 'small', W.noEntries)))];
  },
  notes(ph) {
    const S = ph.story, list = S.open_(), busy = S.busy; return [title(ph, 'notes'), el('div', 'body notes', busy ? el('section', 'doing', el('small', '', W.doing), el('b', '', $('goalsHead').firstElementChild.textContent), el('p', '', $('task').querySelector('p')?.textContent ?? '')) : null, list.length ? el('ul', '', ...list.map(m => { const on = save.track === m.id; return el('li', m.main ? 'main1' : '', el('div', '', el('small', '', m.main ? `${SAY.story}, ${SAY.chapter(m.n + 1)}` : SAY.side), el('b', '', S.title_(m)), el('p', '', W.talkTo(NAMES[m.who])), m.night ? el('em', '', LIFE.nightOnly) : null), button(on ? 'no' : 'go', on ? SAY.untrack : SAY.track, () => { S.track(m.id); if (on) ph.draw(); else ph.close(); }, busy, `note-${m.id}`)); })) : el('p', 'small', W.free))];
  },
};
const title = (ph, k) => el('header', '', pic(`icon ${k}`, ICON[k]), el('b', '', W.apps[k]));

// ---- in the hand
const HIP = new THREE.Vector3(-.23, -.03, .1), FACE = new THREE.Vector3(-.075, .4, .285), at = new THREE.Vector3(), to = new THREE.Vector3(), from = new THREE.Vector3(), turn = new THREE.Quaternion(), aim = new THREE.PerspectiveCamera();
function handset() {
  const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.078, .155, .01), new THREE.MeshStandardMaterial({ color: '#17191f', roughness: .35, metalness: .4 })), c = document.createElement('canvas'); c.width = 72; c.height = 148; const q = c.getContext('2d'), f = q.createLinearGradient(0, 0, 0, 148); f.addColorStop(0, '#5b8fd8'); f.addColorStop(.6, '#bfe0ea'); f.addColorStop(1, '#e8cf9a'); q.fillStyle = f; q.fillRect(0, 0, 72, 148); ['#7d5bff', '#58b368', '#ff8a5c', '#2f9c8a', '#f2b233', '#e8e4d8'].forEach((h, i) => { q.fillStyle = h; q.beginPath(); q.roundRect(8 + i % 3 * 20, 74 + Math.floor(i / 3) * 22, 15, 15, 4); q.fill(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const lit = new THREE.Mesh(new THREE.PlaneGeometry(.07, .144), new THREE.MeshBasicMaterial({ map: t })); lit.position.z = .0056; body.castShadow = true; g.add(body, lit); return g;
}

export class Phone {
  // o: me, walker, popup, coarse, calm, touch, hour(), sign(), blocked(x, y, z), free() (may it be taken out now), enter() and leave(then) (the state of the game), map(), life(), bag(), story, bank, goTo, drop, cab
  constructor(o) {
    Object.assign(this, o); this.at = 'home'; this.way = []; this.later = []; this.k = 0; this.shut = 0; this.out = false; this.prop = null; this.t = 0;
    const key = (cls, icon, run) => { const b = button(cls, pic('', ICON[icon]), run); return b; }, bar = this.bar = el('div', 'topbar'), app = this.app = el('main', 'app'), keys = this.keys = el('nav', 'softs', key('back', 'back', () => this.back()), key('home1', 'home', () => this.go('home')), key('away', 'away', () => this.close())), glass = el('div', 'glass', bar, app, keys), set = this.set = el('div', 'set', el('i', 'b1'), el('i', 'b2'), glass), root = this.root = el('section', 'screen', set); root.id = 'phone'; root.setAttribute('role', 'dialog'); $('hud').after(root);
    root.addEventListener('click', e => { if (e.target === root) this.close(); }); addEventListener('keydown', e => this.key(e), true); this.swipe();
    const b = this.open_ = el('button', '', pic('', ICON.phone), el('i', '')); b.id = 'phoneOpen'; b.dataset.key = 'C'; b.type = 'button'; b.onclick = () => { b.blur(); this.open(); }; $('bagOpen').after(b); onLang(() => { b.setAttribute('aria-label', W.take); root.setAttribute('aria-label', W.phone); keys.setAttribute('aria-label', W.phone); [W.back, W.home, W.away].forEach((t, i) => keys.children[i].setAttribute('aria-label', t)); if (this.out) this.draw(); });
  }
  clock() { const m = Math.floor(this.hour() * 6) * 10; return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; }
  // It is charged at night, like everybody's.
  get charge() { const h = this.hour(); return h < 6 ? .7 + h * .05 : 1 - (h - 6) / 18 * .3; }
  open(view = 'home') { if (this.out) return this.close(); if (!this.free()) return; this.out = true; this.at = view; this.way = view === 'home' ? [] : ['home']; this.shut = 0; this.then = null; this.k = 0; this.to = null; this.asking = false; this.tab = undefined; if (this.cab.trip) this.tab = 'ride'; this.enter(); this.root.classList.remove('up'); this.draw(false); void this.set.offsetWidth; this.root.classList.add('up'); this.shot = this.wide() && !this.me.vehicle ? this.angle() : null; sfx.swish(); this.first(); }
  // Away it goes; then() is what comes after, such as the map.
  close(then) { if (!this.out || this.shut) return; this.shut = this.calm ? .001 : .24; this.then = then; this.root.classList.remove('up'); this.set.style.translate = ''; sfx.swish(); }
  ended() { this.out = false; this.shut = 0; if (this.prop) this.prop.visible = false; this.later = []; this.app.replaceChildren(); const f = this.then; this.then = null; this.leave(f); }
  go(view) { if (view === this.at) return; if (view === 'home') this.way = []; else this.way.push(this.at); this.at = view; this.asking = false; sfx.tick(); this.draw(false); this.first(); }
  back() { if (this.at === 'drop' && this.to) { this.to = null; sfx.tick(); return this.draw(false); } if (this.at === 'rate') { this.rated = null; return this.close(); } if (!this.way.length) return this.close(); this.at = this.way.pop(); sfx.tick(); this.draw(false); this.first(); }
  run(k) { if (k === 'map' || k === 'life' || k === 'bag') return this.close(() => this[k === 'map' ? 'map' : k]()); this.go(k); }
  rate(r) { this.rated = r; this.given = this.tip = 0; this.open('rate'); }
  draw(keep = true) {
    const had = document.activeElement?.dataset?.k, inside = this.root.contains(document.activeElement), top = keep ? this.app.querySelector('.body')?.scrollTop ?? 0 : 0; this.later = []; const kids = SCREENS[this.at](this); this.app.className = `app on-${this.at}`; this.app.replaceChildren(...kids); this.root.dataset.at = this.at; for (const f of this.later) f(); this.later = [];
    const body = this.app.querySelector('.body'); if (body) body.scrollTop = top; this.bar.replaceChildren(el('b', '', this.clock()), el('i', ''), pic('', ICON.signal + ICON.wave + cell(this.charge))); this.bar.lastChild.setAttribute('aria-label', W.battery(Math.round(this.charge * 100))); this.bar.lastChild.setAttribute('role', 'img');
    if (inside) { const b = had && this.app.querySelector(`[data-k="${had}"]:not(:disabled)`); b ? b.focus({ preventScroll: keep }) : this.first(); }
  }
  first() { if (this.coarse) return; const f = [...this.app.querySelectorAll('button:not(:disabled)')], b = f.find(b => b.dataset.k === 'star-5') ?? f.find(b => b.matches('.go, .app1, .place, .switch, .five button')) ?? f[0] ?? this.keys.firstChild; b.focus({ preventScroll: true }); }
  // The arrows go to the nearest thing on that side; Enter takes it, Esc goes one step back, C puts the telephone away.
  key(e) {
    if (!this.out || document.body.dataset.screen !== 'phone' || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, stop = () => { e.preventDefault(); e.stopImmediatePropagation(); }; if (c === 'Tab') return e.stopImmediatePropagation(); if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { e.stopImmediatePropagation(); if (e.repeat) e.preventDefault(); return; } stop(); if (c.startsWith('Arrow')) return this.move(c.slice(5)); if (e.repeat) return;
    if (c === 'KeyC') return this.close(); if (c === 'Escape' || c === 'KeyP' || c === 'Backspace') return this.back(); if (c === 'KeyM' || c === 'KeyL' || c === 'KeyB') return this.run({ KeyM: 'map', KeyL: 'life', KeyB: 'bag' }[c]); if (this.at === 'rate' && /^(Digit|Numpad)[1-5]$/.test(c)) this.app.querySelector(`[data-k="star-${c.at(-1)}"]`)?.click(); if (this.drop.q && this.at === 'drop' && (c === 'KeyY' || c === 'KeyN')) { this.drop.key(c); this.draw(); }
  }
  move(way) {
    const all = [...this.set.querySelectorAll('button:not(:disabled)')], now = document.activeElement, dx = way === 'Left' ? -1 : way === 'Right' ? 1 : 0, dy = way === 'Up' ? -1 : way === 'Down' ? 1 : 0; if (!all.includes(now)) return this.first(); const mid = b => { const r = b.getBoundingClientRect(); return [(r.left + r.right) / 2, (r.top + r.bottom) / 2, r]; }, [x, y, r] = mid(now); let best = null, n = 1e9;
    for (const b of all) { if (b === now) continue; const [u, v, q] = mid(b), on = (u - x) * dx + (v - y) * dy; if (on < 6) continue; const off = dx ? Math.max(0, q.top - r.bottom, r.top - q.bottom) * 3 + Math.abs(v - y) * .6 : Math.max(0, q.left - r.right, r.left - q.right) * 3 + Math.abs(u - x) * .4, k = on + off; if (dx && Math.max(0, q.top - r.bottom, r.top - q.bottom) > 0) continue; if (k < n) { n = k; best = b; } }
    const body = this.app.querySelector('.body'); if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: 'nearest', behavior: this.calm ? 'auto' : 'smooth' }); if (body?.contains(best) && best === body.querySelector('button')) body.scrollTo({ top: 0 }); } else if (dy) body?.scrollBy({ top: dy * 90, behavior: this.calm ? 'auto' : 'smooth' });
  }
  // Pulled down by its top or bottom edge, it goes back into the pocket.
  swipe() {
    let s = null; for (const b of [this.bar, this.keys]) b.addEventListener('pointerdown', e => { s = { id: e.pointerId, y: e.clientY, d: 0 }; }); addEventListener('pointermove', e => { if (s?.id !== e.pointerId || this.shut) return; s.d = Math.max(0, e.clientY - s.y); if (s.d > 8) { this.set.style.translate = `0 ${s.d}px`; this.set.classList.add('held'); } });
    const up = e => { if (s?.id !== e.pointerId) return; const d = s.d; s = null; this.set.classList.remove('held'); if (d > 90) this.close(); else this.set.style.translate = ''; }; addEventListener('pointerup', up); addEventListener('pointercancel', up); this.keys.addEventListener('click', e => { if (this.set.style.translate) e.stopPropagation(); }, true);
  }

  // Green while online, trembling while it rings. Out of sight in the challenge.
  light(show) { const b = this.open_, on = this.drop.online, ring = !!this.drop.q || this.cab.trip?.phase === 'wait'; if (b.hidden === show) b.hidden = !show; if (this.lit !== on) { this.lit = on; b.classList.toggle('on', on); } if (this.ringing !== ring) { this.ringing = ring; b.classList.toggle('ring', ring); } }
  wide() { return innerWidth > 900 && innerHeight > 520 && !this.coarse; }
  // A place in front of the player with nothing in between, the figure on the left of the picture and the telephone on the right.
  angle() {
    const w = this.walker; for (const a of [.62, -.5, .95, -.95, 1.4]) { const h = w.h + a, x = Math.sin(h), z = Math.cos(h), y = (w.y || 0) + 1.5; let ok = true; for (let d = .5; d < 2.8 && ok; d += .3) ok = !this.blocked(w.x + x * d, y, w.z + z * d); if (ok) return { a }; } return null;
  }
  tick(dt) {
    this.t += dt; let gone = false; if (this.shut) { this.shut -= dt; gone = this.shut <= 0; this.shut ||= 1e-4; this.k = Math.max(0, this.k - dt * 4.5); } else this.k = this.calm ? 1 : Math.min(1, this.k + dt * 2.4); if (this.cab.seek(dt)) { sfx.taken(); this.draw(false); }
    const w = this.walker; if (!this.me.vehicle && w.up.visible) {
      const p = w.up, P = p.userData, k = soft(this.k); w.idle += dt; w.vx = w.vz = w.speed = 0; pose(p, 'idle', w.idle); shelter(p, false); if (!this.prop) this.prop = handset(); if (this.prop.parent !== P.hips) P.hips.add(this.prop); at.lerpVectors(HIP, FACE, k); at.z += Math.sin(k * Math.PI) * .07; const tap = Math.max(0, Math.sin(this.t * 2.3)) * .004; this.prop.visible = k > .12; this.prop.position.copy(at); this.prop.rotation.set(-.62 * k - .2, .16 * k, -.06); P.torso.rotation.x += .13 * k; to.copy(at); to.x -= .02; to.y -= .055; to.z += .012; reach(p, 0, to, .33); if (k > .5) { to.copy(at); to.x += .035; to.y -= .02 - tap; to.z -= .055 - tap; const q = soft((k - .5) * 2); to.lerp(from.set(.24, -.05, .12), 1 - q); reach(p, 1, to, .33); } settle(p, ease(13, dt));
    }
    if (gone) this.ended();
  }
  // The picture glides round to the player's face, and back once the telephone is away.
  view(camera, dt) {
    const s = this.shot; if (!s) return; const w = this.walker; if (!s.p) { s.p = camera.position.clone(); s.q = camera.quaternion.clone(); s.fov = camera.fov; } const h = w.h + s.a, x = Math.sin(h), z = Math.cos(h), y = w.y || 0, k = this.calm ? 1 : soft(s.k = Math.min(1, (s.k ?? 0) + dt / .75)), D = 2.35; at.set(w.x + x * D, y + 1.52, w.z + z * D); const side = .62; aim.position.copy(at); aim.lookAt(w.x - Math.cos(h) * -side, y + 1.2, w.z + Math.sin(h) * -side); camera.position.lerpVectors(s.p, at, k); turn.copy(aim.quaternion); camera.quaternion.slerpQuaternions(s.q, turn, k); const f = s.fov + (46 - s.fov) * k; if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
}
void hyp;
