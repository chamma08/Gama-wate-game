// The telephone: the player takes it out of the pocket, the village waits, and everything carried in the head is found on its screen.
import * as THREE from 'three';
import { pose, settle, brace, curled, letGo } from './models.js';
import { shelter } from './sky.js';
import { save } from './save.js';
import { onLang } from './lang.js';
import { NAMES, SAY } from './script.js';
import { BANK as B, LAW, LIFE, T as WORD, rupees } from './text.js';
import { acct, loanOf } from './ledger.js';
import { PLACES } from './town.js';
import { W } from './phonetext.js';
import { ICON, cell, wallpaper } from './phoneart.js';
import { dropScreen, rateScreen } from './dropapp.js';
import { el, press } from './bankui.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id), hyp = Math.hypot, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, ease = (k, dt) => 1 - Math.exp(-k * dt), pic = (cls, html) => { const e = el('span', cls); e.innerHTML = html; return e; };
const button = (cls, kids, run, off, k) => { const b = press(cls, kids, run, off); if (k) b.dataset.k = k; return b; }, UPTIME = .3;
const APPS = ['drop', 'map', 'life', 'bank', 'bag', 'notes', 'help'], metres = d => WORD.metres(Math.max(5, Math.round(d / 5) * 5));

// ---- what is on the screen
const SCREENS = {
  home(ph) {
    const h = ph.hour(), D = ph.drop, T = ph.cab.trip, paper = el('canvas', 'paper'), i = h < 5 ? 3 : h < 12 ? 0 : h < 16.5 ? 1 : h < 21 ? 2 : 3; ph.later.push(() => wallpaper(paper, h));
    const news = T ? [T.phase === 'seek' ? W.seek : T.phase === 'wait' ? W.here : `${W.comes(ph.cab.name)}. ${W.inn(W.secs(ph.cab.eta))}`] : D.q ? [W.request] : D.job ? [W.booked] : D.online ? [`DropMe: ${W.on}`] : null;
    return [paper, el('div', 'now', el('strong', '', ph.clock()), el('p', '', `${W.hello[i]}${save.name ? ` ${save.name}` : ''}`), el('small', '', [W.day(save.day), ph.sign()].filter(Boolean).join('  '))), news ? button('news', [pic('icon drop', ICON.drop), el('span', '', news[0]), pic('go2', ICON.go)], () => { ph.tab = T ? 'ride' : 'drive'; ph.go('drop'); }, false, 'news') : null,
      el('div', 'grid', ...APPS.map(k => button('app1', [pic(`icon ${k}`, ICON[k]), el('span', '', W.apps[k]), k === 'drop' && D.online ? el('i', 'lit1') : null], () => ph.run(k), false, k)))].filter(Boolean);
  },
  drop: dropScreen, rate: rateScreen,
  // In need: the ambulance, the police and the garage, each with what there is to tell them.
  help(ph) {
    const R = ph.rescue, H = W.help, b = R.patient, on = R.coming, me = ph.me.body, v = R.wreck, X = R.case_, wanted = R.law.stars > 0, busy = ph.story.busy, far = b && metres(Math.hypot(b.a.x - me.x, b.a.z - me.z)), after = t => ph.close(() => ph.popup(t));
    const card = (cls, no, name, text, ...keys) => el('section', `sos ${cls}`, el('div', '', el('b', '', name), el('strong', '', no)), el('p', '', text), ...keys.filter(Boolean));
    return [title(ph, 'help'), el('div', 'body help', card('aid', '1990', H.aid, on != null ? H.coming(metres(on)) : b ? H.near(far) : R.hurt ? H.you(Math.round(R.health())) : H.none, b ? button('go', H.call, () => { if (R.help(false)) after(H.sent); }, on != null || busy, 'aid') : null, R.hurt ? button(b ? 'no' : 'go', H.me, () => { if (R.help(true)) after(H.sent); }, on != null || busy || wanted, 'aidme') : null),
      card('cops', '119', H.police, wanted ? H.wanted : X ? H.case_ : H.quiet, button('go', H.report, () => { if (R.report()) after(H.told); }, wanted || !X || busy, 'cops')), card('tow', '', H.garage, v ? H.broken(WORD.vehicle[v.kind], Math.round(Math.max(1, R.damage.of(v)))) : H.fine, v ? button('go', H.mend(rupees(R.price(v))), () => { if (R.mend()) after(LAW.mended); }, busy, 'tow') : null))];
  },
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
const HIP = new THREE.Vector3(-.24, -.06, .13), FACE = new THREE.Vector3(-.055, .405, .325), EYES = new THREE.Vector3(0, .69, .13), at = new THREE.Vector3(), N = new THREE.Vector3(), U = new THREE.Vector3(), L = new THREE.Vector3(), F = new THREE.Vector3(), A = new THREE.Vector3(), face = new THREE.Matrix4(), turn = new THREE.Quaternion(), aim = new THREE.PerspectiveCamera();
// As big as a real one: a dark glass front with the home screen, a coloured back with its cameras, keys on the side.
const TILE = { drop: '#6a45f0', map: '#dff0e2', life: '#ff8a5c', bank: '#2f9c8a', bag: '#f2a02f', notes: '#f4c33d', help: '#e5473c' };
function handset() {
  const g = new THREE.Group(), W0 = .0745, H0 = .158, slab = (w, h, r, d, b) => { const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return b ? new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }) : new THREE.ShapeGeometry(s, 6); };
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness }), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; }, dark = mat('#0c0d10', .12, .2), rim = mat('#8d939c', .3, .9), lens = mat('#05070c', .05, .5);
  add(slab(W0 - .004, H0 - .004, .009, .0044, .002), mat('#27506b', .32, .25), 0, 0, -.0042).castShadow = true; add(slab(W0 - .0022, H0 - .0022, .010, 0), dark, 0, 0, .0043);
  add(slab(.026, .030, .006, .0008, .0008), mat('#1d3d53', .3, .3), -.0195 + .002, .056, -.0064); for (const [x, y] of [[-.0235, .0625], [-.0235, .0495], [-.0115, .056]]) { const r = add(new THREE.CylinderGeometry(.0050, .0050, .0014, 18), rim, x, y, -.0070); r.rotation.x = Math.PI / 2; const l = add(new THREE.CylinderGeometry(.0040, .0040, .0016, 18), lens, x, y, -.0072); l.rotation.x = Math.PI / 2; }
  for (const [y, h] of [[.030, .010], [.048, .018]]) add(new THREE.BoxGeometry(.0012, h, .0022), rim, W0 / 2, y, 0);
  const c = document.createElement('canvas'); c.width = 252; c.height = 540; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const sg = slab(W0 - .0062, H0 - .0066, .0078, 0), P = sg.attributes.position, U = sg.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / (W0 - .0062) + .5, P.getY(i) / (H0 - .0066) + .5); add(sg, new THREE.MeshBasicMaterial({ map: t }), 0, 0, .0047); g.screen = { c, t, pics: null }; return g;
}
// The same picture as on the big screen: the beach by the hour, the clock and the apps, or the app that is open.
function paint(o, ph) {
  const { c, t } = o, x = c.getContext('2d'), w = c.width, h = c.height, big = document.createElement('canvas'); wallpaper(big, ph.hour()); x.drawImage(big, 0, 0, w, h); const app = ph.at === 'home' ? null : ph.at === 'rate' ? 'drop' : ph.at, box = (X, Y, a, b, r, f) => { x.fillStyle = f; x.beginPath(); x.roundRect(X, Y, a, b, r); x.fill(); }; x.textAlign = 'center';
  if (app) { x.fillStyle = '#f4f3f0'; x.fillRect(0, 0, w, h); x.fillStyle = TILE[app] ?? '#444'; x.fillRect(0, 0, w, 92); box(16, 112, w - 32, 96, 14, '#fff'); for (let i = 0; i < 5; i++) { box(16, 224 + i * 58, w - 32, 48, 10, '#fff'); box(30, 236 + i * 58, 24, 24, 12, TILE[app] ?? '#999'); box(66, 240 + i * 58, 110 - i % 3 * 18, 8, 4, '#8b8f97'); box(66, 254 + i * 58, 74, 6, 3, '#c9ccd2'); } box(30, 128, 120, 12, 6, '#6c7078'); box(30, 152, 170, 24, 8, TILE[app] ?? '#444'); x.fillStyle = '#fff'; x.font = '700 24px sans-serif'; x.fillText(ph.clock(), 44, 26); }
  else { x.fillStyle = '#fff'; x.font = '700 60px sans-serif'; x.fillText(ph.clock(), w / 2, 108); APPS.forEach((k, i) => { const X = 27 + i % 3 * 74, Y = 330 + Math.floor(i / 3) * 78; box(X, Y, 50, 50, 14, TILE[k]); const p = o.pics?.[k]; if (p) x.drawImage(p, X + 7, Y + 7, 36, 36); }); box(w / 2 - 34, h - 14, 68, 5, 3, 'rgba(255,255,255,.8)'); }
  t.needsUpdate = true; if (!o.pics) { o.pics = {}; let left = APPS.length; for (const k of APPS) { const p = new Image(); p.width = p.height = 48; p.onload = () => { o.pics[k] = p; if (!--left) paint(o, ph); }; p.src = 'data:image/svg+xml,' + encodeURIComponent(ICON[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ')); } }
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
  ended() { this.out = false; this.shut = 0; if (this.prop) this.prop.visible = false; const p = this.walker.up; letGo(p, 0); if (p.userData.face) p.userData.face.nod = 0; this.later = []; this.app.replaceChildren(); const f = this.then; this.then = null; this.leave(f); }
  go(view) { if (view === this.at) return; if (view === 'home') this.way = []; else this.way.push(this.at); this.at = view; this.asking = false; sfx.tick(); this.draw(false); this.first(); }
  back() { if (this.at === 'drop' && this.to) { this.to = null; sfx.tick(); return this.draw(false); } if (this.at === 'rate') { this.rated = null; return this.close(); } if (!this.way.length) return this.close(); this.at = this.way.pop(); sfx.tick(); this.draw(false); this.first(); }
  run(k) { if (k === 'map' || k === 'life' || k === 'bag') return this.close(() => this[k === 'map' ? 'map' : k]()); this.go(k); }
  rate(r) { this.rated = r; this.given = this.tip = 0; this.open('rate'); }
  draw(keep = true) {
    const had = document.activeElement?.dataset?.k, inside = this.root.contains(document.activeElement), top = keep ? this.app.querySelector('.body')?.scrollTop ?? 0 : 0; this.later = []; const kids = SCREENS[this.at](this); if (this.prop) paint(this.prop.screen, this); this.app.className = `app on-${this.at}`; this.app.replaceChildren(...kids); this.root.dataset.at = this.at; for (const f of this.later) f(); this.later = [];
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
      const p = w.up, P = p.userData, k = soft(this.k); w.idle += dt; w.vx = w.vz = w.speed = 0; pose(p, 'idle', w.idle); shelter(p, false); if (!this.prop) { this.prop = handset(); paint(this.prop.screen, this); } if (this.prop.parent !== P.hips) P.hips.add(this.prop); // Out of the pocket and up in front of the chest, the glass always turned to the eyes. It lies across the fingers of the right hand; the thumb does the typing and the head bends over it.
      at.lerpVectors(HIP, FACE, k); at.z += Math.sin(k * Math.PI) * .09; const tap = Math.max(0, Math.sin(this.t * 5.2)) * Math.max(0, Math.sin(this.t * .9)); at.y -= tap * .0025; N.copy(EYES).sub(at).normalize(); U.set(0, 1, .12).addScaledVector(N, -N.y - N.z * .12).normalize(); L.crossVectors(U, N); face.makeBasis(L, U, N);
      this.prop.visible = k > .12; this.prop.position.copy(at); this.prop.quaternion.setFromRotationMatrix(face); this.prop.rotateX(tap * .03); P.torso.rotation.x += .1 * k; if (P.face) P.face.nod = .34 * k;
      F.copy(L).multiplyScalar(-Math.cos(1.0)).addScaledVector(U, Math.sin(1.0)); curled(p, 0, k > .12 ? .045 : 0); for (let i = 0; i < 4; i++) { A.crossVectors(F, N); F.copy(brace(p, 0, [.021, -.078, .006], at, A, F, k, [-.7, -1, -.1])); F.addScaledVector(N, -F.dot(N)).normalize(); } settle(p, ease(13, dt));
    }
    if (gone) this.ended();
  }
  // The picture glides round to the player's face, and back once the telephone is away.
  view(camera, dt) {
    const s = this.shot; if (!s) return; const w = this.walker; if (!s.p) { s.p = camera.position.clone(); s.q = camera.quaternion.clone(); s.fov = camera.fov; } const h = w.h + s.a, x = Math.sin(h), z = Math.cos(h), y = w.y || 0, k = this.calm ? 1 : soft(s.k = Math.min(1, (s.k ?? 0) + dt / .75)), D = 2.35; at.set(w.x + x * D, y + 1.52, w.z + z * D); const side = .62; aim.position.copy(at); aim.lookAt(w.x - Math.cos(h) * -side, y + 1.2, w.z + Math.sin(h) * -side); camera.position.lerpVectors(s.p, at, k); turn.copy(aim.quaternion); camera.quaternion.slerpQuaternions(s.q, turn, k); const f = s.fov + (46 - s.fov) * k; if (Math.abs(camera.fov - f) > .01) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
}
void hyp;
