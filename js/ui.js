// Everything drawn over the 3D view: status, dashboard, navigator, map and panels.
import { LOTS } from './parking.js';
import { NODES, EDGES, PLACES, WADIYA, PITCH } from './town.js';
import { save, COSTS } from './save.js';
import { T, LIFE, UPGRADES, MENU, rupees } from './text.js';
import { lasts } from './voice.js';
import { shown } from './lang.js';

export const $ = id => document.getElementById(id);
const last = {}, set = (id, text) => { if (last[id] !== text) { last[id] = text; $(id).textContent = text; } }, hide = (id, h) => { if (last['h' + id] !== h) { last['h' + id] = h; $(id).hidden = h; } };
const bar = (id, v, good, mid) => { const n = Math.max(0, Math.min(100, Math.round(v))); if (last[id] === n) return; last[id] = n; const i = $(id).firstElementChild; i.style.width = `${n}%`; i.style.background = n > good ? '#5fae6a' : n > mid ? '#e9a02c' : '#d2483a'; $(id).setAttribute('aria-valuenow', n); };
export const show = s => { document.body.dataset.screen = s; };
export function popup(text) { const p = $('pop'); p.textContent = text; p.classList.remove('on'); void p.offsetWidth; p.classList.add('on'); }
let speechUntil = 0;
export function speech(name, text, now) { const p = $('speech'); p.children[0].textContent = `${shown(name)}:`; p.children[1].textContent = shown(text); hide('speech', false); speechUntil = now + Math.max(3.4, lasts(text) + .7); }
// Speech bubbles that follow whoever is talking. at() gives the point above their head.
const talks = [...$('talks').children].map(p => ({ p, until: 0, who: null, at: null }));
export function bubble(who, text, at, now, angry) { const b = talks.find(b => b.who === who) ?? talks.reduce((a, b) => b.until < a.until ? b : a); Object.assign(b, { who, at, until: now + Math.max(1.6 + text.length * .055, lasts(text) + .5) }); b.p.textContent = shown(text); b.p.classList.toggle('angry', !!angry); b.p.hidden = false; b.half = b.p.offsetWidth / 2 + 8; }
export function placeBubbles(now, project) { for (const b of talks) { const s = b.who && now < b.until ? project(b.at()) : null; b.p.hidden = !s; if (!s) { if (now >= b.until) b.who = null; continue; } const x = Math.max(b.half, Math.min(innerWidth - b.half, s[0])); b.p.style.transform = `translate(${x.toFixed(1)}px,${s[1].toFixed(1)}px) translate(-50%,-100%) scale(${s[2].toFixed(3)})`; b.p.style.transformOrigin = '50% 100%'; } }
export function chat(name, text) { $('chat').children[0].textContent = `${shown(name)}:`; $('chat').children[1].textContent = shown(text); }
export function meal(id, left) { $('meal').hidden = left <= 0; if (last.meal !== id) { last.meal = id; $('meal').children[0].textContent = MENU.find(m => m.id === id).name; } $('meal').children[1].firstElementChild.style.transform = `scaleX(${left})`; }
export function clearHud() { for (const b of talks) { b.who = null; b.until = 0; b.p.hidden = true; } speechUntil = 0; hide('speech', true); $('pop').classList.remove('on'); }

export function hud({ now, hour, sign = '', left, overtime, rides, hint, dist, prompt, second, third = '', vehicle, coarse, job }) {
  set('money', rupees(save.bank + (left != null ? rides.earned : 0))); const m = Math.floor(hour * 6) * 10; set('sky', sign); set('clock', `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`); set('day', LIFE.day(save.day));
  hide('timer', left == null); if (left != null) { const s = Math.max(0, Math.ceil(overtime ?? left)); set('timer', overtime != null ? `+${s}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('timer').classList.toggle('low', left < 20); }
  const r = rides.current ?? rides.offer; hide('card', !r && !job); if (job) { set('who', job.who); set('trait', job.trait); set('where', job.where); bar('mood', job.mood, 60, 30); } else if (r) { set('who', r.type.name); set('trait', r.type.trait); set('where', rides.current ? `${T.to(r.to.name)}, ${T.metres(dist)}` : T.fare(r.to.name, rupees(r.fare))); bar('mood', r.mood, 60, 30); }
  set('hint', hint); if (now > speechUntil) hide('speech', true); hide('prompt', !prompt || coarse); if (prompt) { if (last.prompt !== prompt) { last.prompt = prompt; $('prompt').children[1].textContent = prompt; } } set('act', prompt); set('second', second); hide('third', !third); if (third) set('third', third);
  hide('dash', !vehicle); if (vehicle) dash(vehicle);
}

// Speedometer: the dial is drawn once per vehicle type, the needle every frame.
let dial, needle = 0;
function dash(v) {
  const c = $('dash'), g = c.getContext('2d'), R = 200, max = v.top, A = f => Math.PI * .75 + f * Math.PI * 1.5;
  if (dial?.kind !== v.kind) {
    dial = document.createElement('canvas'); dial.kind = v.kind; dial.width = dial.height = 400; const d = dial.getContext('2d'); const bz = d.createLinearGradient(0, 0, 400, 400); bz.addColorStop(0, '#d9dcde'); bz.addColorStop(.45, '#5c6165'); bz.addColorStop(1, '#a9aeb2'); d.fillStyle = bz; d.beginPath(); d.arc(R, R, 196, 0, 7); d.fill(); const f = d.createRadialGradient(R, R - 60, 20, R, R, 184); f.addColorStop(0, '#2b2e32'); f.addColorStop(1, '#0e0f11'); d.fillStyle = f; d.beginPath(); d.arc(R, R, 183, 0, 7); d.fill();
    const steps = max / 10; d.textAlign = 'center'; d.textBaseline = 'middle'; for (let i = 0; i <= steps * 2; i++) { const a = A(i / steps / 2), big = i % 2 === 0, hot = i / steps / 2 > .8; d.strokeStyle = hot ? '#e2503f' : '#f3efe6'; d.lineWidth = big ? 6 : 3; d.beginPath(); d.moveTo(R + Math.cos(a) * 172, R + Math.sin(a) * 172); d.lineTo(R + Math.cos(a) * (big ? 148 : 158), R + Math.sin(a) * (big ? 148 : 158)); d.stroke(); if (big && (max <= 70 || i % 4 === 0)) { d.fillStyle = hot ? '#ff8571' : '#f3efe6'; d.font = '600 27px "Noto Sans Sinhala", sans-serif'; d.fillText(i * 5, R + Math.cos(a) * 119, R + Math.sin(a) * 119); } }
    d.fillStyle = '#a5a196'; d.font = '600 21px "Noto Sans Sinhala", sans-serif'; d.fillText('km/h', R, 258);
  }
  const kmh = Math.abs(v.speed) * 3.6; needle += (Math.min(max * 1.04, kmh) - needle) * .3; g.clearRect(0, 0, 400, 400); g.drawImage(dial, 0, 0); g.fillStyle = '#f3efe6'; g.font = '700 60px "Noto Sans Sinhala", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.round(kmh), R, 312);
  g.save(); g.translate(R, R); g.rotate(A(needle / max)); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8; g.shadowOffsetY = 4; g.fillStyle = '#f0772e'; g.beginPath(); g.moveTo(-26, -6); g.lineTo(150, -1.5); g.lineTo(150, 1.5); g.lineTo(-26, 6); g.fill(); g.restore(); const hub = g.createRadialGradient(R - 6, R - 8, 2, R, R, 22); hub.addColorStop(0, '#8d9397'); hub.addColorStop(1, '#1b1c1e'); g.fillStyle = hub; g.beginPath(); g.arc(R, R, 20, 0, 7); g.fill();
}

// Map: x -262..262, z -146..158, drawn once at three pixels a metre.
const K = 3, X0 = -262, Z0 = -146, W = 524, H = 304; let sheet; const mx = x => (x - X0) * K, mz = z => (z - Z0) * K;
function base() {
  if (sheet) return sheet; sheet = document.createElement('canvas'); sheet.width = W * K; sheet.height = H * K; const g = sheet.getContext('2d'), rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(mx(x0), mz(z0), (x1 - x0) * K, (z1 - z0) * K); };
  rect(X0, Z0, 262, 158, '#3c4a3a'); rect(X0, 116, 262, 139, '#8d7d58'); rect(X0, 138, 262, 158, '#1d5266'); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) rect(-105 + i * 44, -105 + j * 44, -71 + i * 44, -71 + j * 44, '#4b4d4c'); rect(-105, -61, -27, -27, '#4f7a3f'); rect(27, -17, 105, 17, '#6d7f3c'); rect(-218, -57, -134, 3, '#6d7f3c'); { const P = PITCH; rect(P.x0 + 2, P.z0 + 2, P.x1 - 2, P.z1, '#4f7a3f'); g.fillStyle = '#5a9a48'; g.strokeStyle = 'rgba(255,246,220,0.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(mx(P.x), mz(P.z), P.rx * K, P.rz * K, 0, 0, 7); g.fill(); g.stroke(); rect(P.x - 9, P.z - 1.6, P.x + 9, P.z + 1.6, '#b79468'); } rect(-226, 28, -116, 104, '#35513a'); g.fillStyle = '#1d5266'; g.beginPath(); g.arc(mx(172), mz(42), 35 * K, 0, 7); g.fill();
  for (const [c, add] of [['#22262a', 4], ['#c9cbc8', 0]]) { g.strokeStyle = c; g.lineCap = 'round'; for (const e of EDGES) { g.lineWidth = (e.half * 1.7 + add * .6) * K; g.beginPath(); g.moveTo(mx(e.x0), mz(e.z0)); g.lineTo(mx(e.x1), mz(e.z1)); g.stroke(); } }
  g.strokeStyle = '#8a8d90'; g.lineWidth = 5; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(0, mz(-129)); g.lineTo(W * K, mz(-129)); g.stroke(); g.setLineDash([]);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 17px sans-serif'; for (const l of LOTS) if (l.mark) { const x = mx(l.x), z = mz(l.z); g.fillStyle = '#2563c9'; g.fillRect(x - 11, z - 11, 22, 22); g.fillStyle = '#fff'; g.fillText('P', x, z + 1); } g.textBaseline = 'alphabetic'; return sheet;
}
const spot = p => p.key === 'wadiya' ? WADIYA : p.at ?? p;
const dot = (g, x, z, r, c, edge = '#14161a') => { g.beginPath(); g.arc(x, z, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = r * .32; g.strokeStyle = edge; g.stroke(); };
const arrow = (g, s) => { g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .72, s * .8); g.lineTo(0, s * .4); g.lineTo(-s * .72, s * .8); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = s * .16; g.strokeStyle = '#14161a'; g.stroke(); };
const trail = (g, path, w) => { if (!path || path.length < 2) return; g.strokeStyle = '#2f9bff'; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](mx(p.x), mz(p.z))); g.stroke(); };
export function navigator(body, yaw, rides, fleet, path, goal, taxi, spots, marks = [], lost = []) {
  const g = $('mini').getContext('2d'), S = 320, z = Math.max(.42, .72 - Math.abs(body.speed) * .011); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#1d5266'; g.fillRect(0, 0, S, S); g.translate(S / 2, S * .6); g.scale(z, z); g.rotate(yaw - Math.PI); g.translate(-mx(body.x), -mz(body.z)); g.drawImage(base(), 0, 0); trail(g, path, 15);
  for (const s of spots) if (!s.quiet) dot(g, mx(s.x), mz(s.z), 11, ({ garage: '#8fa3b5', work: '#5fae6a', house: '#f3efe6', clinic: '#e2503f', santa: '#ff3b2f', cake: '#ffb6c9', cracker: '#ffd23f', store: '#4fb3a5', bank: '#e2b04a', atm: '#4f8fe0', halt: '#3b82f6', keeper: '#f2c230', paint: '#e2568a' })[s.kind] ?? '#c98a4a'); for (const p of lost) dot(g, mx(p.x), mz(p.z), 13, '#ff3b2f', '#ffe3a1'); for (const m of marks) call(g, mx(m.x), mz(m.z), 30, m.main, Math.PI - yaw); for (const v of fleet) if (v !== body && !v.dear) dot(g, mx(v.x), mz(v.z), v.tint ? 17 : 9, v.tint ?? (v.own ? '#7fd48f' : '#eef1f2'), v.tint && '#fff'); for (const v of fleet) if (v !== body && v.dear) threeWheeler(g, mx(v.x), mz(v.z), 24, Math.PI - yaw); if (!rides.current && taxi) for (const s of rides.slots) if (s.ride) dot(g, mx(s.ride.from.x), mz(s.ride.from.z), 17, '#f7b925'); if (goal) dot(g, mx(goal.x), mz(goal.z), 19, '#ff4d7a', '#fff');
  g.setTransform(1, 0, 0, 1, S / 2, S * .6); g.rotate(yaw - body.h); arrow(g, 19); const a = yaw - Math.PI, nx = Math.sin(a) * 138, ny = -Math.cos(a) * 138; g.setTransform(1, 0, 0, 1, S / 2 + nx, S / 2 + ny); g.fillStyle = '#c8372b'; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(-8, 9); g.fill();
}
// Grandpa's three-wheeler, so it is always easy to find
function threeWheeler(g, x, z, s, turn) { g.save(); g.translate(x, z); g.rotate(turn); g.beginPath(); g.arc(0, 0, s * .72, 0, 7); g.fillStyle = '#23834a'; g.fill(); g.lineWidth = s * .13; g.strokeStyle = '#fff'; g.stroke(); g.scale(s / 24, s / 24); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-10, 5); g.lineTo(-10, -3); g.quadraticCurveTo(-10, -9, -4, -9); g.lineTo(4, -9); g.lineTo(7, -2); g.quadraticCurveTo(11, -1, 11, 5); g.closePath(); g.fill(); g.fillStyle = '#23834a'; g.fillRect(-7, -6, 5, 5); g.fillRect(0, -6, 3.6, 5); g.fillStyle = '#fff'; for (const k of [-6, 7]) { g.beginPath(); g.arc(k, 6, 3.4, 0, 7); g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#23834a'; g.stroke(); } g.restore(); }
// Somebody who wants something
function call(g, x, z, s, main, turn) { g.save(); g.translate(x, z); g.rotate(turn); g.beginPath(); g.arc(0, 0, s * .62, 0, 7); g.fillStyle = main ? '#ffc22e' : '#59b7ff'; g.fill(); g.lineWidth = s * .13; g.strokeStyle = '#14161a'; g.stroke(); g.fillStyle = '#14161a'; g.font = `800 ${s}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 0, s * .06); g.restore(); }
let choosePlace = () => {};
export function bigMap(body, rides, fleet, path, chosen, choose, task, marks = []) {
  choosePlace = choose; const c = $('big'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'); g.drawImage(base(), 0, 0); trail(g, path, 12); for (const v of fleet) if (v !== body && !v.dear) dot(g, mx(v.x), mz(v.z), v.tint ? 17 : 8, v.tint ?? (v.own ? '#7fd48f' : '#eef1f2'), v.tint && '#fff');
  g.textAlign = 'center'; const small = c.clientWidth < 600, size = small ? 46 : 27; g.font = `700 ${size}px "Noto Sans Sinhala", "Nirmala UI", sans-serif`; for (const p of PLACES) { const q = spot(p), x = mx(q.x), z = mz(q.z) - (q === p && p.key !== 'station' && p.key !== 'lake' && p.key !== 'estate' ? 48 : 0); dot(g, x, z, 12, p.key === chosen ? '#ff4d7a' : '#f7b925'); if (small && p.key !== chosen) continue; g.lineWidth = 7; g.strokeStyle = 'rgba(16,18,20,.88)'; g.lineJoin = 'round'; const w = g.measureText(p.name).width / 2 + 6, tx = Math.max(w, Math.min(W * K - w, x)); g.strokeText(p.name, tx, z - 22); g.fillStyle = '#fff'; g.fillText(p.name, tx, z - 22); }
  for (const v of fleet) if (v !== body && v.dear) { const x = mx(v.x), z = mz(v.z), s = small ? 40 : 26; threeWheeler(g, x, z, s, 0); if (small) continue; const w = g.measureText(v.dear).width / 2 + 6, tx = Math.max(w, Math.min(W * K - w, x)); g.lineWidth = 7; g.strokeStyle = 'rgba(16,18,20,.88)'; g.strokeText(v.dear, tx, z + s + 20); g.fillStyle = '#a8f0ba'; g.fillText(v.dear, tx, z + s + 20); }
  for (const m of marks) call(g, mx(m.x), mz(m.z), small ? 44 : 27, m.main, 0); if (task) dot(g, mx(task.x), mz(task.z), 19, '#ff4d7a', '#fff');
  g.save(); g.translate(mx(body.x), mz(body.z)); g.rotate(Math.PI - body.h); arrow(g, 25); g.restore();
  $('places').innerHTML = PLACES.map(p => `<button data-k="${p.key}" class="${p.key === chosen ? 'on' : ''}">${p.name}</button>`).join('');
  $('places').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) choosePlace(k); };
  c.onclick = e => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W + X0, z = (e.clientY - b.top) / b.height * H + Z0; choosePlace(PLACES.reduce((a, p) => Math.hypot(p.x - x, p.z - 12 - z) < Math.hypot(a.x - x, a.z - 12 - z) ? p : a).key); };
}

export function titleNumbers() { set('best', rupees(save.best)); set('bank', rupees(save.bank)); }
export function garage(buy) {
  set('cash', rupees(save.bank));
  $('parts').innerHTML = UPGRADES.map(u => { const n = save.up[u.id], cost = COSTS[n]; return `<li><b>${u.name}</b><span>${u.does}</span><div class="pips" aria-label="${T.level(n)}">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><button data-id="${u.id}" ${cost == null || cost > save.bank ? 'disabled' : ''} aria-label="${cost == null ? `${u.name}: ${T.full}` : T.upgrade(u.name, rupees(cost))}">${cost == null ? T.full : rupees(cost)}</button></li>`; }).join('');
  $('parts').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id) buy(id); };
}
export function teaMenu(name, buy) {
  set('menuName', name); set('menuCash', rupees(save.bank)); $('items').innerHTML = MENU.map(m => `<li><b>${m.name}</b><button data-id="${m.id}" ${m.cost > save.bank ? 'disabled' : ''} aria-label="${m.name}, ${rupees(m.cost)}">${rupees(m.cost)}</button></li>`).join('');
  $('items').onclick = e => { const m = MENU.find(m => m.id === e.target.closest('button')?.dataset.id); if (m) buy(m); };
}
export function results(rides, best) {
  const d = rides.done, avg = d.length ? d.reduce((a, r) => a + r.stars, 0) / d.length : 0; set('verdict', best ? T.best : T.over); set('total', rupees(rides.earned)); set('summary', d.length ? T.trips(d.length, avg.toFixed(1), rides.lost) : T.noTrips);
  $('log').innerHTML = d.map(r => `<li><span>${T.trip(r.name, r.to)}</span><span class="stars" aria-label="${T.stars(r.stars)}">${'★'.repeat(r.stars)}${'☆'.repeat(5 - r.stars)}</span><b>${rupees(r.pay)}</b></li>`).join('');
}
// A piece of the same map for the telephone. at: the middle; wide: metres across; way: points; marks: [x, z, colour, size, the way it faces].
export function piece(c, at, wide, way, marks) {
  const d = Math.min(2, devicePixelRatio || 1), w = c.width = Math.max(60, Math.round(c.clientWidth * d)), h = c.height = Math.max(40, Math.round(c.clientHeight * d)), g = c.getContext('2d'), k = w / (wide * K), px = d / k; g.fillStyle = '#0f364a'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2); g.scale(k, k); g.translate(-mx(at.x), -mz(at.z)); g.drawImage(base(), 0, 0); trail(g, way, 4.5 * px);
  for (const [x, z, hue, size, h] of marks) if (h == null) dot(g, mx(x), mz(z), size * px, hue, '#fff'); else { g.save(); g.translate(mx(x), mz(z)); g.rotate(Math.PI - h); arrow(g, size * px); g.restore(); }
}
