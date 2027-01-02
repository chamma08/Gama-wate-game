// Keyboard, mouse and touch. The left thumb moves, dragging anywhere else looks around. Looking without a button is in mouse.js.
import { tilt } from './tilt.js';
import { justLost } from './mouse.js';
// pedals: at the wheel the left thumb only steers, and the right one has a pedal to go and one to brake. easy: steering made for thumbs and keys, see vehicles.js.
export const input = { pedals: false, easy: true, wheel: false, x: 0, y: 0, steer: 0, throttle: 0, run: false, hold: false, guard: false, lookX: 0, lookY: 0 };
const keys = new Set(), DRIVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'Enter'];
let foot = null, stick = null, look = null, held = null, held2 = null, owedX = 0, owedY = 0, then = 0;
// How far the view turns for a finger, 1 to 10, and a short buzz under the thumb.
export const touching = { speed: 5 };
const gain = () => .4 + touching.speed * .12, buzz = n => { try { navigator.vibrate?.(n); } catch { /* not allowed */ } };
const turned = (dx, dy) => { const k = gain(), fast = 1 + Math.min(.6, Math.hypot(dx, dy) / 60); owedX += dx * k * fast; owedY += dy * k * .85; };

export function setupInput({ playing, action, second, pause, map, life, bag, goals, track, hat, extra }) {
  addEventListener('keydown', e => {
    if (e.target.matches?.('input:not([type=range])')) return;
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat && !(e.code === 'Escape' && justLost())) pause(); return; }
    if (e.code === 'KeyM') { if (!e.repeat) map(); return; }
    if (e.code === 'KeyL') { if (!e.repeat) life(); return; }
    if (e.code === 'KeyB' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!e.repeat) bag(); return; }
    if (playing() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { if (e.code === 'KeyJ') return goals(); if (e.code === 'KeyT') return track(); if (e.code === 'KeyH') return hat(); }
    if (playing() && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && extra(e.code)) return e.preventDefault();
    if (!playing() || !DRIVE.includes(e.code)) return;
    e.preventDefault(); keys.add(e.code); if (e.repeat) return;
    if (e.code === 'Space') second(); if (e.code === 'KeyE' || e.code === 'Enter') action();
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', releaseAll);
  const $ = id => document.getElementById(id), pad = $('pad'), base = $('stick'), knob = $('knob');
  const move = e => {
    const r = input.pedals ? 62 : 52, far = r * 1.45; let dx = e.clientX - stick.x, dy = input.pedals ? 0 : e.clientY - stick.y, len = Math.hypot(dx, dy) || 1; if (len > far) { // the stick comes along, so turning back takes only a small movement
      const q = (len - far) / len; stick.x += dx * q; stick.y += dy * q; dx -= dx * q; dy -= dy * q; len = far; const b = pad.getBoundingClientRect(); base.style.left = `${stick.x - b.left}px`; base.style.top = `${stick.y - b.top}px`; }
    const k = Math.min(1, r / len), c = v => Math.max(-1, Math.min(1, v)), soft = v => Math.abs(v) < .1 ? 0 : Math.sign(v) * ((Math.abs(v) - .1) / .9) ** 1.45;
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; stick.sx = soft(c(dx / r)); stick.sy = c(dy / r); const run = !input.pedals && len / r > 1.18; if (run !== stick.run) { stick.run = run; base.classList.toggle('run', run); }
  };
  pad.addEventListener('pointerdown', e => { if (stick) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); const b = pad.getBoundingClientRect(); stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = `${e.clientX - b.left}px`; base.style.top = `${e.clientY - b.top}px`; base.classList.add('on'); move(e); });
  pad.addEventListener('pointermove', e => { if (stick?.id === e.pointerId) move(e); });
  const up = e => { if (stick?.id !== e.pointerId) return; stick = null; base.classList.remove('on', 'run'); base.style.left = base.style.top = knob.style.transform = ''; };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  // One finger for both pedals: it may slide from one to the other.
  const gas = $('gas'), brake = $('brake'), press = e => { const r = gas.getBoundingClientRect(), q = brake.getBoundingClientRect(), to = Math.abs(e.clientX - r.x - r.width / 2) <= Math.abs(e.clientX - q.x - q.width / 2) ? 1 : -1; if (to !== foot.to) { foot.to = to; buzz(9); } gas.classList.toggle('down', to > 0); brake.classList.toggle('down', to < 0); };
  for (const b of [gas, brake]) { b.addEventListener('pointerdown', e => { e.preventDefault(); foot = { id: e.pointerId, b, to: 0 }; try { b.setPointerCapture(e.pointerId); } catch { /* gone */ } press(e); }); b.addEventListener('pointermove', e => { if (foot?.id === e.pointerId) press(e); }); b.addEventListener('contextmenu', e => e.preventDefault()); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, e => { if (foot?.id === e.pointerId) lift(); }); }
  const view = $('view');
  view.addEventListener('pointerdown', e => { if (!look) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } } });
  view.addEventListener('pointermove', e => { if (look?.id !== e.pointerId) return; if (e.pointerType === 'touch') turned(e.clientX - look.x, e.clientY - look.y); else { input.lookX += e.clientX - look.x; input.lookY += e.clientY - look.y; } look.x = e.clientX; look.y = e.clientY; });
  const off = e => { if (look?.id === e.pointerId) look = null; }; view.addEventListener('pointerup', off); view.addEventListener('pointercancel', off);
  // The thumb that holds a button can turn the view as well.
  for (const id of ['act', 'second', 'third', 'fourth']) { const b = $(id); let at = null; b.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; at = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false }; buzz(9); try { b.setPointerCapture(e.pointerId); } catch { /* gone */ } });
    b.addEventListener('pointermove', e => { if (at?.id !== e.pointerId) return; const dx = e.clientX - at.x, dy = e.clientY - at.y; if (!at.on && Math.hypot(dx, dy) < 12) return; if (at.on) turned(dx, dy); at.on = true; at.x = e.clientX; at.y = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, e => { if (at?.id === e.pointerId) at = null; }); }
  $('act').addEventListener('pointerdown', e => { e.preventDefault(); held = e.pointerId; action(); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === held) held = null; }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === held2) held2 = null; }); $('second').addEventListener('pointerdown', e => { e.preventDefault(); held2 = e.pointerId; second(); });
}
const lift = () => { foot = null; for (const k of ['gas', 'brake']) document.getElementById(k).classList.remove('down'); };
export function releaseAll() { keys.clear(); lift(); held = held2 = null; owedX = owedY = 0; }
export function readInput() {
  // What a finger turned is paid out over a few pictures, which hides the uneven steps of a touch screen.
  const t = performance.now(), q = 1 - Math.exp(-Math.min(.1, (t - then) / 1000) * 34); then = t; if (owedX || owedY) { input.lookX += owedX * q; input.lookY += owedY * q; owedX -= owedX * q; owedY -= owedY * q; if (Math.abs(owedX) + Math.abs(owedY) < .05) owedX = owedY = 0; }
  const on = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
  input.x = input.steer = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'); input.y = input.throttle = on('ArrowUp', 'KeyW') - on('ArrowDown', 'KeyS'); input.run = !!on('ShiftLeft', 'ShiftRight');
  input.guard = held2 != null || !!on('Space'); input.hold = held != null || !!on('KeyE', 'Enter', 'Space');
  if (stick) { input.x = input.steer = stick.sx; input.y = Math.abs(stick.sy) < .1 ? 0 : -stick.sy; if (!input.pedals) input.throttle = stick.sy > .55 ? -1 : 1; input.run = !!stick.run; }
  if (input.pedals && foot) input.throttle = foot.to;
  // Tilted steering, unless the thumb clearly steers.
  if (input.wheel && tilt.live && !(stick ? Math.abs(stick.sx) > .35 : input.steer)) input.steer = tilt.steer();
  return input;
}
