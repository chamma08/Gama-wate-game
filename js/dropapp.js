// What DropMe shows on the telephone: calling a ride, following it, rating the driver, and for drivers the switch, the hire and the numbers of the day.
import { PLACES, WADIYA, route } from './town.js';
import { save } from './save.js';
import { shown } from './lang.js';
import { rupees } from './text.js';
import { piece } from './ui.js';
import { el, press } from './bankui.js';
import { W, metres, two } from './phonetext.js';
import { ICON, face, ride, sign } from './phoneart.js';
import { TARGET, BONUS, byRoad, placeAt, drops, rating, taken, stars } from './dropme.js';
import { PASSENGERS } from './passengers.js';
import { RIDES, NEAR, plan } from './cab.js';
import { sfx } from './audio.js';

const hyp = Math.hypot, pic = (cls, html) => { const e = el('span', cls); e.innerHTML = html; return e; }, spot = p => p.key === 'wadiya' ? WADIYA : p, star = n => el('span', 'star', pic('', ICON.star), n);
const button = (cls, kids, run, off, k) => { const b = press(cls, kids, run, off); if (k) b.dataset.k = k; return b; };
// The map with the way on it, drawn when it has its place on the screen. marks: [x, z, colour, size, heading]
function chart(ph, pts, way, marks, cls = '') {
  const c = el('canvas', ''), box = el('div', `chart ${cls}`, c); ph.later.push(() => { const xs = pts.map(p => p.x), zs = pts.map(p => p.z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), k = c.clientWidth / Math.max(1, c.clientHeight); piece(c, { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }, Math.max(90, (x1 - x0) * 1.45 + 26, ((z1 - z0) * 1.45 + 34) * k), way, marks); }); return box;
}
const steps = (a, b, c, d) => el('div', 'way', el('p', 'a', el('span', '', W.from), el('b', '', a), b ? el('em', '', b) : null), el('p', 'b', el('span', '', W.to), el('b', '', c), d ? el('em', '', d) : null));

export function dropScreen(ph) {
  const { drop, cab } = ph, tabs = ['ride', 'drive']; ph.tab ??= ph.me.vehicle ? 'drive' : 'ride'; const r = rating();
  const head = el('header', 'dm', pic('logo', ICON.drop), el('b', '', 'DropMe'), r ? star(stars(r)) : null), bar = el('div', 'tabs', ...tabs.map(t => { const b = button(t === ph.tab ? 'on' : '', W.tabs[t], () => { ph.tab = t; ph.to = null; sfx.tick(); ph.draw(false); }, false, `tab-${t}`); b.setAttribute('aria-pressed', t === ph.tab); return b; }));
  return [head, bar, el('div', `body ${ph.tab}`, ...(ph.tab === 'ride' ? cab.trip ? follow(ph) : ph.to ? which(ph) : where(ph) : drive(ph)))];
}

// ---- where to
const badge = key => { const [c, i] = sign(key), e = pic('sq', i); e.style.background = c; return e; };
function where(ph) {
  const w = ph.me.body, why = ph.cab.why(), list = PLACES.map(p => ({ p, d: byRoad(w, p) })).sort((a, b) => a.d - b.d);
  return [el('h3', 'ask', W.where), why ? el('p', 'warn', W.no[why]) : null, el('ul', 'places', ...list.map(({ p, d }) => { const here = d < NEAR; return el('li', '', button('place', [badge(p.key), el('b', '', p.name), el('span', '', here ? W.there : metres(d))], () => { ph.to = p; ph.kind = null; ph.cab.quote(); sfx.tick(); ph.draw(false); }, here || !!why, `to-${p.key}`)); }))].filter(Boolean);
}
// ---- with what
function which(ph) {
  const w = ph.me.body, { cab, to } = ph, why = cab.why(), can = k => cab.offers[k] && cab.price(k, to) <= save.bank; ph.kind ??= RIDES.find(can) ?? 'tuk'; const k = ph.kind, way = route(w, to), sum = cab.price(k, to);
  const rows = RIDES.map(n => { const q = cab.offers[n], p = cab.price(n, to), b = button(`kind${n === k ? ' on' : ''}`, [pic('car', ride(n, q?.d.hex ?? '#7a808a')), el('span', 'txt', el('b', '', W.kinds[n]), el('small', '', q ? W.secs(q.secs) : W.no.none)), el('strong', p > save.bank ? 'much' : '', rupees(p))], () => { ph.kind = n; sfx.tick(); ph.draw(); }, !q, `kind-${n}`); b.setAttribute('aria-pressed', n === k); return b; });
  return [chart(ph, [w, spot(to)], way, [[spot(to).x, spot(to).z, '#ff4d7a', 7], [w.x, w.z, '', 11, w.h]]), el('div', 'pickKind', el('p', 'toLine', button('text', [pic('', ICON.back), W.where], () => { ph.to = null; ph.draw(false); }, false, 'again'), el('b', '', to.name), el('em', '', metres(byRoad(w, to)))), ...rows, el('p', `small${sum > save.bank ? ' much' : ''}`, why ? W.no[why] : sum > save.bank ? W.no.poor : `${W.about[k]}. ${W.cash(rupees(save.bank))}`), button('go', W.book(W.kinds[k], rupees(sum)), () => { if (cab.book(k, to)) { sfx.ping(); ph.to = null; ph.draw(false); } }, !!why || !can(k), 'book'))];
}
// ---- the driver is coming
function follow(ph) {
  const { cab } = ph, T = cab.trip, w = ph.me.body, d = T.d, off = button('no', W.drop, () => { cab.cancel(); ph.draw(false); }, false, 'cancel');
  if (T.phase === 'seek') return [chart(ph, [{ x: w.x - 60, z: w.z - 60 }, { x: w.x + 60, z: w.z + 60 }], null, [[w.x, w.z, '', 12, w.h]], 'radar'), el('div', 'seek', el('h3', '', W.seek), el('p', '', `${W.kinds[T.kind]} · ${T.to.name}`), off)];
  const v = cab.v, here = T.phase === 'wait', way = here ? null : plan(v, w).pts.map(([x, z]) => ({ x, z })); return [chart(ph, [w, v], way, [[w.x, w.z, '', 11, w.h], [v.x, v.z, '#7d5bff', 9, null]]),
    el('div', 'driver', el('h3', '', here ? W.here : W.inn(W.secs(cab.eta))), el('p', 'small', here ? W.hereText[ph.touch] : W.stay), el('div', 'person', pic('face', face(d.face, '#d9d2ff')), el('span', 'txt', el('b', '', two(d.name)), star(d.stars.toFixed(1))), pic('car', ride(T.kind, d.hex))), el('dl', '', el('div', '', el('dt', '', W.plate), el('dd', 'plate', T.plate)), el('div', '', el('dt', '', W.to), el('dd', '', T.to.name)), el('div', '', el('dt', '', W.price), el('dd', '', rupees(T.price)))), off)];
}

// ---- how was it
export function rateScreen(ph) {
  const r = ph.rated, n = ph.given ?? 0, tip = ph.tip ?? 0; if (!r) return dropScreen(ph); const leave = () => { ph.rated = null; ph.given = ph.tip = 0; ph.close(); };
  return [el('header', 'dm', pic('logo', ICON.drop), el('b', '', 'DropMe')), el('div', 'body rate', pic('face big', face(r.d.face, '#d9d2ff')), el('h3', '', W.rate), el('p', 'small', W.rateText(two(r.d.name))), el('div', 'five', ...[1, 2, 3, 4, 5].map(i => { const b = button(i <= n ? 'on' : '', pic('', ICON.star), () => { ph.given = i; sfx.tick(); ph.draw(); }, false, `star-${i}`); b.setAttribute('aria-label', W.star(i)); return b; })), el('p', 'word', n ? W.words[n - 1] : ' '), el('p', 'small', W.tipAsk), el('div', 'chips', ...[0, 20, 50, 100].map(t => button(t === tip ? 'on' : '', t ? rupees(t) : W.noTip, () => { ph.tip = t; sfx.tick(); ph.draw(); }, t > save.bank, `tip-${t}`))), button('go', W.send, () => { ph.cab.rated(r.d, n, tip); ph.popup(W.thanks); if (!tip) sfx.ping(); leave(); }, !n, 'send'), button('text', W.later, leave, false, 'later'))];
}

// ---- for drivers
function drive(ph) {
  const { drop } = ph, D = drop.day(), on = D.on, why = drop.why(), out = [], q = drop.q, j = drop.job, w = ph.me.body, r = drop.rides.current, say = on ? why ? W.why[why] : j ? W.booked : W.why.wait : W.offText;
  const sw = button(`switch${on ? ' on' : ''}`, [el('span', 'txt', el('b', '', on ? W.on : W.off), el('small', '', say)), el('i', '', el('u'))], () => { drop.online = !on; sfx[on ? 'refused' : 'taken'](); ph.draw(); }, !!j || !!r, 'switch'); sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', on); sw.setAttribute('aria-label', `DropMe. ${on ? W.turnOff : W.turnOn}`); out.push(sw);
  if (q) out.push(el('section', 'hire new', el('div', 'person', pic('face', face(q.type.look, '#ffe1a8')), el('span', 'txt', el('small', '', W.request), el('b', '', shown(q.type.name)), star(q.stars)), el('strong', '', rupees(q.fare))), steps(W.by(placeAt(q.from).name), metres(q.away), q.to.name, metres(q.dist)), el('div', 'two', button('go', W.accept, () => { drop.take(); ph.draw(); }, false, 'yes'), button('no', W.decline, () => { drop.refuse(); ph.draw(); }, false, 'no'))));
  else if (j || r) {
    const h = r ?? j, to = r ? spot(h.to) : h.from, ask = ph.asking; out.push(chart(ph, [w, to], route(w, to), [[to.x, to.z, r ? '#ff4d7a' : '#f7b925', 8], [w.x, w.z, '', 11, w.h]], 'low'), el('section', 'hire', el('div', 'person', pic('face', face(h.type.look, '#ffe1a8')), el('span', 'txt', el('small', '', r ? W.riding : W.waiting), el('b', '', shown(h.type.name))), el('strong', '', rupees(h.fare))), steps(W.by(placeAt(h.from).name), r ? '' : metres(byRoad(w, h.from)), h.to.name, metres(r ? byRoad(w, h.to) : h.dist)),
      r ? null : ask ? el('div', 'sure', el('p', '', W.cancelAsk), el('div', 'two', button('no', W.sure, () => { ph.asking = false; drop.cancel(); ph.draw(); }, false, 'sure'), button('go', W.keep, () => { ph.asking = false; ph.draw(); }, false, 'keep'))) : button('no', W.cancel, () => { ph.asking = true; ph.draw(); }, false, 'cancel')));
  }
  const rate = rating(), cell = (cls, v, t) => el('div', cls, el('strong', '', ...[v].flat()), el('span', '', t)), n = Math.min(TARGET, D.n), list = [...D.log].reverse().slice(0, 8);
  out.push(el('section', 'nums', cell('sum', rupees(D.got), W.today), cell('', String(D.n), W.trips), cell('', rate ? [pic('star', ICON.star), stars(rate)] : W.fresh, W.rating), cell('', `${Math.round(taken() * 100)}%`, W.taken)), el('section', `target${D.bonus ? ' got' : ''}`, el('p', '', D.bonus ? W.reached(rupees(BONUS)) : W.target(TARGET, rupees(BONUS))), el('div', '', ...Array.from({ length: TARGET }, (_, i) => el('i', i < n ? 'on' : '')), el('b', '', `${n}/${TARGET}`))));
  out.push(el('section', 'log', el('h3', '', W.last), list.length ? el('ul', '', ...list.map(([d, id, key, net, s]) => { const p = PASSENGERS.find(p => p.id === id), to = PLACES.find(p => p.key === key), ago = save.day - d; return el('li', '', el('span', 'txt', el('b', '', shown(p.name)), el('small', '', `${to.name} · ${ago > 0 ? W.ago(ago) : W.now}`)), net ? star(String(s)) : null, net ? el('strong', '', rupees(net)) : el('em', '', s ? W.out : W.dropped)); })) : el('p', 'small', W.noTrips))); return out;
}
void hyp;
