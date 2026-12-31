// Everything drawn over the 3D view: status, dashboard, navigator, map and panels.
import { LOTS } from './parking.js';
import { NODES, EDGES, PLACES, WADIYA, PITCH } from './town.js';
import { save, COSTS } from './save.js';
import { T, LIFE, UPGRADES, MENU, rupees } from './text.js';
import { marks, needs } from './meals.js';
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
export function meal(id, left) { $('meal').hidden = left <= 0; if (last.meal !== id) { last.meal = id; $('meal').children[0].textContent = MENU.find(m => m.id === id).name; if (!$('meal').nextElementSibling.classList.contains('needs')) $('meal').after(needs()); } $('meal').children[1].firstElementChild.style.transform = `scaleX(${left})`; }
export function clearHud() { for (const b of talks) { b.who = null; b.until = 0; b.p.hidden = true; } speechUntil = 0; hide('speech', true); $('pop').classList.remove('on'); }

export function hud({ now, hour, sign = '', left, overtime, rides, hint, dist, prompt, second, third = '', vehicle, coarse, job, kind, duck }) {
  set('money', rupees(save.bank + (left != null ? rides.earned : 0))); const m = Math.floor(hour * 6) * 10; set('sky', sign); set('clock', `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`); set('day', LIFE.day(save.day));
  hide('timer', left == null); if (left != null) { const s = Math.max(0, Math.ceil(overtime ?? left)); set('timer', overtime != null ? `+${s}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`); $('timer').classList.toggle('low', left < 20); }
  const r = rides.current ?? rides.offer; hide('card', !r && !job); if (job) { set('who', job.who); set('trait', job.trait); set('where', job.where); bar('mood', job.mood, 60, 30); } else if (r) { set('who', r.type.name); set('trait', r.type.trait); set('where', rides.current ? `${T.to(r.to.name)}, ${T.metres(dist)}` : T.fare(r.to.name, rupees(r.fare))); bar('mood', r.mood, 60, 30); }
  set('hint', hint); if (now > speechUntil) hide('speech', true); hide('prompt', !prompt || coarse); if (prompt) { if (last.prompt !== prompt) { last.prompt = prompt; $('prompt').children[1].textContent = prompt; } } set('act', prompt); set('second', second); if (last.kind !== kind) $('second').dataset.k = last.kind = kind; if (last.duck !== duck) $('fourth').classList.toggle('on', last.duck = duck); hide('third', !third); hide('fourth', kind === 'horn'); if (third) set('third', third);
  hide('dash', !vehicle); if (vehicle) dash(vehicle);
}

// Speedometer: photorealistic brushed-chrome instrument cluster with glowing arc, digital readout & glass sheen.
let dial, needle = 0;
function dash(v) {
  const c = $('dash'), g = c.getContext('2d'), R = 200, max = v.top, A = f => Math.PI * .75 + f * Math.PI * 1.5;
  if (dial?.kind !== v.kind) {
    dial = document.createElement('canvas'); dial.kind = v.kind; dial.width = dial.height = 400; const d = dial.getContext('2d');
    // Outer shadow & brushed metallic bezel
    const bz = d.createLinearGradient(20, 10, 380, 390);
    bz.addColorStop(0, '#eef1f4'); bz.addColorStop(.25, '#8c949c'); bz.addColorStop(.52, '#3b4046'); bz.addColorStop(.78, '#adb5bc'); bz.addColorStop(1, '#585f66');
    d.fillStyle = bz; d.beginPath(); d.arc(R, R, 196, 0, 7); d.fill();
    // Recessed dark bevel ring
    const innerBz = d.createLinearGradient(0, 390, 0, 10); innerBz.addColorStop(0, '#3a4046'); innerBz.addColorStop(1, '#090b0d');
    d.fillStyle = innerBz; d.beginPath(); d.arc(R, R, 185, 0, 7); d.fill();
    // Deep radial dial face with subtle concentric machined rings
    const f = d.createRadialGradient(R, R - 52, 18, R, R, 180);
    f.addColorStop(0, '#272c33'); f.addColorStop(.65, '#13161a'); f.addColorStop(1, '#080a0c');
    d.fillStyle = f; d.beginPath(); d.arc(R, R, 179, 0, 7); d.fill();
    d.strokeStyle = 'rgba(255,255,255,0.035)'; d.lineWidth = 1.5;
    for (const rr of [162, 134, 88]) { d.beginPath(); d.arc(R, R, rr, 0, 7); d.stroke(); }
    // Subtle track groove for active speed arc
    d.strokeStyle = 'rgba(255,255,255,0.08)'; d.lineWidth = 10; d.lineCap = 'round';
    d.beginPath(); d.arc(R, R, 165, A(0), A(1)); d.stroke();
    // Redline zone accent arc
    d.strokeStyle = 'rgba(232,74,58,0.28)'; d.lineWidth = 10; d.lineCap = 'butt';
    d.beginPath(); d.arc(R, R, 165, A(.8), A(1)); d.stroke();
    // Graduated ticks & crisp numerals
    const steps = max / 10; d.textAlign = 'center'; d.textBaseline = 'middle';
    for (let i = 0; i <= steps * 2; i++) {
      const frac = i / steps / 2, a = A(frac), big = i % 2 === 0, hot = frac > .8;
      d.strokeStyle = hot ? '#ff5d4d' : big ? '#f6f2e9' : 'rgba(243,239,230,0.52)';
      d.lineWidth = big ? 5 : 2.5; d.lineCap = 'round';
      d.beginPath(); d.moveTo(R + Math.cos(a) * 171, R + Math.sin(a) * 171); d.lineTo(R + Math.cos(a) * (big ? 147 : 158), R + Math.sin(a) * (big ? 147 : 158)); d.stroke();
      if (big && (max <= 70 || i % 4 === 0)) {
        d.fillStyle = hot ? '#ff8b7a' : '#f3efe6';
        d.font = '700 25px "Noto Sans Sinhala", sans-serif';
        d.fillText(i * 5, R + Math.cos(a) * 119, R + Math.sin(a) * 119);
      }
    }
    // Recessed digital readout pill background
    d.fillStyle = 'rgba(0,0,0,0.55)'; d.strokeStyle = 'rgba(255,255,255,0.12)'; d.lineWidth = 2;
    d.beginPath(); d.roundRect(R - 64, 272, 128, 72, 16); d.fill(); d.stroke();
    d.fillStyle = '#9aa0a6'; d.font = '600 18px "Noto Sans Sinhala", sans-serif'; d.fillText('km/h', R, 330);
  }
  const kmh = Math.abs(v.speed) * 3.6; needle += (Math.min(max * 1.04, kmh) - needle) * .28;
  const frac = Math.max(0, Math.min(1, needle / max));
  g.clearRect(0, 0, 400, 400); g.drawImage(dial, 0, 0);
  // How much is left of the vehicle, once something is broken: a bar that empties from green to red.
  if (v.harm > 3) { const k = 1 - v.harm / 100, c = k > .6 ? '#4ec470' : k > .3 ? '#f7b731' : '#ff4b3a'; g.fillStyle = 'rgba(0,0,0,.62)'; g.beginPath(); g.roundRect(138, 352, 124, 26, 13); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(148, 370); g.lineTo(148, 364); g.lineTo(153, 362); g.lineTo(157, 357); g.lineTo(167, 357); g.lineTo(171, 362); g.lineTo(176, 364); g.lineTo(176, 370); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(184, 360, 68, 10, 5); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(184, 360, Math.max(6, 68 * k), 10, 5); g.fill(); }
  // Active illuminated speed sweep arc
  if (frac > .005) {
    const arcGrad = g.createLinearGradient(60, 320, 340, 120);
    arcGrad.addColorStop(0, '#4ec470'); arcGrad.addColorStop(.58, '#f7b731'); arcGrad.addColorStop(1, '#ef473a');
    g.save(); g.strokeStyle = arcGrad; g.lineWidth = 9; g.lineCap = 'round';
    g.shadowColor = frac > .8 ? 'rgba(239,71,58,0.65)' : 'rgba(247,183,49,0.5)'; g.shadowBlur = 12;
    g.beginPath(); g.arc(R, R, 165, A(0), A(frac)); g.stroke(); g.restore();
  }
  // Digital speed readout
  g.fillStyle = frac > .82 ? '#ff9b8a' : '#fff7e8';
  g.font = '800 44px "Noto Sans Sinhala", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(Math.round(kmh), R, 299);
  // Tapered backlit needle
  g.save(); g.translate(R, R); g.rotate(A(needle / max));
  g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
  const ng = g.createLinearGradient(-28, 0, 152, 0); ng.addColorStop(0, '#c2341c'); ng.addColorStop(.65, '#ff6d2e'); ng.addColorStop(1, '#ffd085');
  g.fillStyle = ng; g.beginPath(); g.moveTo(-28, -6.5); g.lineTo(152, -1.5); g.lineTo(152, 1.5); g.lineTo(-28, 6.5); g.closePath(); g.fill(); g.restore();
  // Spun-metal center hub
  const hubRing = g.createLinearGradient(R - 22, R - 22, R + 22, R + 22); hubRing.addColorStop(0, '#cfd5da'); hubRing.addColorStop(1, '#2a2e33');
  g.fillStyle = hubRing; g.beginPath(); g.arc(R, R, 22, 0, 7); g.fill();
  const hub = g.createRadialGradient(R - 6, R - 7, 2, R, R, 17); hub.addColorStop(0, '#727980'); hub.addColorStop(1, '#14171a');
  g.fillStyle = hub; g.beginPath(); g.arc(R, R, 17, 0, 7); g.fill();
  // Subtle curved top glass lens sheen
  const glass = g.createLinearGradient(R, 20, R, 205); glass.addColorStop(0, 'rgba(255,255,255,0.14)'); glass.addColorStop(.55, 'rgba(255,255,255,0.03)'); glass.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glass; g.beginPath(); g.ellipse(R, 114, 150, 92, 0, 0, 7); g.fill();
}

// Map: x -262..262, z -146..158, drawn once at three pixels a metre with rich satellite-topographic styling.
const K = 3, X0 = -262, Z0 = -146, W = 524, H = 304; let sheet; const mx = x => (x - X0) * K, mz = z => (z - Z0) * K;
function base() {
  if (sheet) return sheet; sheet = document.createElement('canvas'); sheet.width = W * K; sheet.height = H * K; const g = sheet.getContext('2d'), rect = (x0, z0, x1, z1, c) => { g.fillStyle = c; g.fillRect(mx(x0), mz(z0), (x1 - x0) * K, (z1 - z0) * K); };
  // Land, coastal beach gradient & deep ocean gradient
  rect(X0, Z0, 262, 158, '#2f3d32');
  const sand = g.createLinearGradient(0, mz(115), 0, mz(140)); sand.addColorStop(0, '#8f7d58'); sand.addColorStop(.7, '#b59d6e'); sand.addColorStop(1, '#8c7a56');
  rect(X0, 116, 262, 139, sand);
  const seaGrad = g.createLinearGradient(0, mz(137), 0, mz(158)); seaGrad.addColorStop(0, '#2a7b8c'); seaGrad.addColorStop(.35, '#19566e'); seaGrad.addColorStop(1, '#0f364a');
  rect(X0, 138, 262, 158, seaGrad);
  // Subtle shoreline surf line
  g.strokeStyle = 'rgba(218,242,240,0.42)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, mz(138.5)); g.lineTo(W * K, mz(138.5)); g.stroke();
  // Town blocks with subtle bevel shading
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) {
    const x0 = -105 + i * 44, z0 = -105 + j * 44;
    rect(x0, z0, x0 + 34, z0 + 34, '#3e4347');
    g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2; g.strokeRect(mx(x0) + 1, mz(z0) + 1, 34 * K - 2, 34 * K - 2);
  }
  // Cricket field, paddy fields, coconut estate & lake
  rect(-105, -61, -27, -27, '#42733a');
  g.strokeStyle = 'rgba(255,246,220,0.22)'; g.lineWidth = 2; for (const [x, z] of [[-92, -36], [-75, -50], [-58, -38], [-40, -50]]) { g.beginPath(); g.arc(mx(x), mz(z), 3 * K, 0, 7); g.stroke(); }
  rect(27, -17, 105, 17, '#5c7236'); rect(-218, -57, -134, 3, '#5c7236'); { const P = PITCH; rect(P.x0 + 2, P.z0 + 2, P.x1 - 2, P.z1, '#42733a'); g.fillStyle = '#5a9a48'; g.strokeStyle = 'rgba(255,246,220,0.7)'; g.lineWidth = 3; g.beginPath(); g.ellipse(mx(P.x), mz(P.z), P.rx * K, P.rz * K, 0, 0, 7); g.fill(); g.stroke(); rect(P.x - 9, P.z - 1.6, P.x + 9, P.z + 1.6, '#b79468'); } rect(-226, 28, -116, 104, '#274630');
  const lk = g.createRadialGradient(mx(172), mz(42), 10, mx(172), mz(42), 36 * K); lk.addColorStop(0, '#134459'); lk.addColorStop(.82, '#1d6278'); lk.addColorStop(1, '#326a5a');
  g.fillStyle = lk; g.beginPath(); g.arc(mx(172), mz(42), 35 * K, 0, 7); g.fill();
  // Road network: outer casing, crisp asphalt surface, subtle center lane dashes
  for (const [c, add] of [['#15191e', 5.5], ['#565c63', 1], ['#b8bec4', -1.5]]) { g.strokeStyle = c; g.lineCap = 'round'; for (const e of EDGES) { g.lineWidth = Math.max(4, (e.half * 1.7 + add * .6) * K); g.beginPath(); g.moveTo(mx(e.x0), mz(e.z0)); g.lineTo(mx(e.x1), mz(e.z1)); g.stroke(); } }
  g.strokeStyle = 'rgba(255,248,225,0.42)'; g.lineWidth = 2; g.setLineDash([8, 8]); for (const e of EDGES) { g.beginPath(); g.moveTo(mx(e.x0), mz(e.z0)); g.lineTo(mx(e.x1), mz(e.z1)); g.stroke(); } g.setLineDash([]);
  // Railway track with sleepers
  g.strokeStyle = '#31363c'; g.lineWidth = 10; g.beginPath(); g.moveTo(0, mz(-129)); g.lineTo(W * K, mz(-129)); g.stroke();
  g.strokeStyle = '#a2a8ae'; g.lineWidth = 5; g.setLineDash([10, 7]); g.beginPath(); g.moveTo(0, mz(-129)); g.lineTo(W * K, mz(-129)); g.stroke(); g.setLineDash([]);
  // Rounded parking badges
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 16px sans-serif';
  for (const l of LOTS) if (l.mark) { const x = mx(l.x), z = mz(l.z); g.fillStyle = '#2468d4'; g.beginPath(); g.roundRect(x - 11, z - 11, 22, 22, 5); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#fff'; g.fillText('P', x, z + 1); }
  g.textBaseline = 'alphabetic'; return sheet;
}
const spot = p => p.key === 'wadiya' ? WADIYA : p.at ?? p;
const dot = (g, x, z, r, c, edge = '#101318') => { g.beginPath(); g.arc(x, z, r, 0, 7); g.fillStyle = c; g.fill(); g.lineWidth = Math.max(2, r * .28); g.strokeStyle = edge; g.stroke(); };
const arrow = (g, s) => { g.save(); g.shadowColor = 'rgba(0,0,0,0.65)'; g.shadowBlur = 8; g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .74, s * .82); g.lineTo(0, s * .38); g.lineTo(-s * .74, s * .82); g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = s * .15; g.strokeStyle = '#10141a'; g.stroke(); g.restore(); };
const trail = (g, path, w) => { if (!path || path.length < 2) return; g.save(); g.lineJoin = g.lineCap = 'round'; g.strokeStyle = 'rgba(30, 140, 255, 0.36)'; g.lineWidth = w * 1.7; g.beginPath(); path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](mx(p.x), mz(p.z))); g.stroke(); g.strokeStyle = '#38a8ff'; g.lineWidth = w; g.stroke(); g.strokeStyle = 'rgba(210, 238, 255, 0.72)'; g.lineWidth = Math.max(2, w * .34); g.stroke(); g.restore(); };
export function navigator(body, yaw, rides, fleet, path, goal, taxi, spots, marks = [], lost = []) {
  const g = $('mini').getContext('2d'), S = 320, z = Math.max(.42, .72 - Math.abs(body.speed) * .011); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0f364a'; g.fillRect(0, 0, S, S); g.translate(S / 2, S * .6); g.scale(z, z); g.rotate(yaw - Math.PI); g.translate(-mx(body.x), -mz(body.z)); g.drawImage(base(), 0, 0); trail(g, path, 14);
  { // signs that would lie on top of one another give way to the more important one
    const up = Math.PI - yaw, near = [], put = (k, x, z, s) => { if (Math.hypot(x - body.x, z - body.z) > 150 || near.some(q => Math.hypot(q[0] - x, q[1] - z) < 13)) return; near.push([x, z]); sign(g, k, mx(x), mz(z), s, { turn: up }); }; for (const p of PLACES) if (p !== goal) { const q = spot(p); put(p.key, q.x, q.z, 20); } for (const s of spots) if (!s.quiet) put(s.kind, s.x, s.z, 15); } for (const p of lost) dot(g, mx(p.x), mz(p.z), 13, '#ff3b2f', '#ffe3a1'); for (const m of marks) call(g, mx(m.x), mz(m.z), 30, m.main, Math.PI - yaw); { const own = garage_.list(); for (const v of fleet) if (v !== body && !own.includes(v)) v.tint ? dot(g, mx(v.x), mz(v.z), 17, v.tint, '#fff') : badge(g, v.kind, mx(v.x), mz(v.z), v.own ? 16 : 12, true, v.own ? '#2f8f4a' : '#4a5460', Math.PI - yaw); } if (!rides.current && taxi) for (const s of rides.slots) if (s.ride) dot(g, mx(s.ride.from.x), mz(s.ride.from.z), 17, '#f7b925'); if (goal) dot(g, mx(goal.x), mz(goal.z), 19, '#ff4d7a', '#fff');
  g.setTransform(1, 0, 0, 1, S / 2, S * .6); g.rotate(yaw - body.h); arrow(g, 19);
  // Subtle circular depth vignette around minimap rim
  g.setTransform(1, 0, 0, 1, 0, 0);
  const vig = g.createRadialGradient(S / 2, S / 2, S * .36, S / 2, S / 2, S * .5); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(6,10,14,0.46)');
  g.fillStyle = vig; g.fillRect(0, 0, S, S);
  onMini(g, body, S, z, yaw - Math.PI, K);
  // Crisp North compass badge on rim
  const a = yaw - Math.PI, nx = Math.sin(a) * 138, ny = -Math.cos(a) * 138;
  g.setTransform(1, 0, 0, 1, S / 2 + nx, S / 2 + ny);
  g.fillStyle = '#d43a2e'; g.strokeStyle = '#fff5e6'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.stroke();
  g.fillStyle = '#fff'; g.font = '800 14px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', 0, 1);
}
// Somebody who wants something
function call(g, x, z, s, main, turn) { g.save(); g.translate(x, z); g.rotate(turn); g.beginPath(); g.arc(0, 0, s * .62, 0, 7); g.fillStyle = main === 'gang' ? '#ff5a4a' : main ? '#ffc22e' : '#59b7ff'; g.fill(); g.lineWidth = s * .13; g.strokeStyle = '#14161a'; g.stroke(); g.fillStyle = '#14161a'; g.font = `800 ${s}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', 0, s * .06); g.restore(); }
import { garage_, onMini, onBig, hitBig, badge, list as myList } from './mymap.js';
import { sign, signPicture } from './icons.js';
const placeZ = p => mz(spot(p).z) - (spot(p) === p && !['station', 'lake', 'estate'].includes(p.key) ? 48 : 0);
let choosePlace = () => {};
export function bigMap(body, rides, fleet, path, chosen, choose, task, marks = []) {
  choosePlace = choose; const c = $('big'); c.width = W * K; c.height = H * K; const g = c.getContext('2d'); g.drawImage(base(), 0, 0); trail(g, path, 12); { const own = garage_.list(); for (const v of fleet) if (v !== body && !own.includes(v)) v.tint ? dot(g, mx(v.x), mz(v.z), 17, v.tint, '#fff') : badge(g, v.kind, mx(v.x), mz(v.z), c.clientWidth < 600 ? 22 : 14, true, v.own ? '#2f8f4a' : '#4a5460'); }
  g.textAlign = 'center'; const small = c.clientWidth < 600, size = small ? 46 : 27; g.font = `700 ${size}px "Noto Sans Sinhala", "Nirmala UI", sans-serif`; const names = []; for (const p of PLACES) { const x = mx(spot(p).x), z = placeZ(p); sign(g, p.key, x, z, small ? 34 : 20, { chosen: p.key === chosen }); if (small && p.key !== chosen) continue; g.lineWidth = 7; g.strokeStyle = 'rgba(16,18,20,.88)'; g.lineJoin = 'round'; const w = g.measureText(p.name).width / 2 + 6, tx = Math.max(w, Math.min(W * K - w, x)), hits = y => names.some(n => Math.abs(n.x - tx) < n.w + w && Math.abs(n.y - y) < size), top = small ? 46 : 30, low = small ? 78 : 47, ty = !small && hits(z - top) && !hits(z + low) ? z + low : z - top; names.push({ t: p.name, x: tx, y: ty, w }); g.strokeText(p.name, tx, ty); g.fillStyle = '#fff'; g.fillText(p.name, tx, ty); }
  for (const m of marks) call(g, mx(m.x), mz(m.z), small ? 44 : 27, m.main, 0); if (task) dot(g, mx(task.x), mz(task.z), 19, '#ff4d7a', '#fff');
  onBig(g, body, mx, mz, small, chosen, W * K, H * K, PLACES.map(p => names.find(n => n.t === p.name) ?? { t: p.name, x: mx(spot(p).x), y: placeZ(p) - 30 })); myList(body, chosen, choose);
  g.save(); g.translate(mx(body.x), mz(body.z)); g.rotate(Math.PI - body.h); arrow(g, 25); g.restore();
  $('places').innerHTML = PLACES.map(p => `<button data-k="${p.key}" class="${p.key === chosen ? 'on' : ''}"><img src="${signPicture(p.key)}" alt="">${p.name}</button>`).join('');
  $('places').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k) choosePlace(k); };
  c.onclick = e => { { const q = c.getBoundingClientRect(), m = hitBig((e.clientX - q.left) / q.width * W * K, (e.clientY - q.top) / q.height * H * K); if (m) return choosePlace(m); }
    const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W + X0, z = (e.clientY - b.top) / b.height * H + Z0; const far = p => { const q = spot(p); return Math.hypot(q.x - x, q.z - 12 - z); }; choosePlace(PLACES.reduce((a, p) => far(p) < far(a) ? p : a).key); };
}

export function titleNumbers() { set('best', rupees(save.best)); set('bank', rupees(save.bank)); }
export function garage(buy) {
  set('cash', rupees(save.bank));
  $('parts').innerHTML = UPGRADES.map(u => { const n = save.up[u.id], cost = COSTS[n]; return `<li><b>${u.name}</b><span>${u.does}</span><div class="pips" aria-label="${T.level(n)}">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div><button data-id="${u.id}" ${cost == null || cost > save.bank ? 'disabled' : ''} aria-label="${cost == null ? `${u.name}: ${T.full}` : T.upgrade(u.name, rupees(cost))}">${cost == null ? T.full : rupees(cost)}</button></li>`; }).join('');
  $('parts').onclick = e => { const id = e.target.closest('button')?.dataset.id; if (id) buy(id); };
}
export function teaMenu(name, buy) {
  set('menuName', name); set('menuCash', rupees(save.bank)); $('items').innerHTML = MENU.map(m => `<li data-meal="${m.meal}"><b>${m.name}</b><button data-id="${m.id}" ${m.cost > save.bank ? 'disabled' : ''} aria-label="${m.name}, ${rupees(m.cost)}">${rupees(m.cost)}</button></li>`).join('');
  let bars = $('items').previousElementSibling; if (!bars.classList.contains('needs')) $('items').before(bars = needs()); bars.preview(''); bars.redraw(); for (const li of $('items').children) li.children[0].after(marks(li.dataset.meal));
  const look = e => bars.preview(e.target.closest('li')?.dataset.meal ?? ''); $('items').onpointerover = $('items').onpointerdown = look; $('items').onpointerleave = () => bars.preview(''); for (const b of $('items').querySelectorAll('button')) b.onfocus = look;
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
