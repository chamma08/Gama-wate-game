// Keyboard, mouse and touch. The left thumb moves, dragging anywhere else looks around. Looking without a button is in mouse.js.
import { tilt } from './tilt.js';
import { justLost } from './mouse.js';
export const input = { wheel: false, x: 0, y: 0, steer: 0, throttle: 0, run: false, hold: false, lookX: 0, lookY: 0 };
const keys = new Set(), DRIVE = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'Enter'];
let stick = null, look = null, held = null;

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
    const r = 52, dx = e.clientX - stick.x, dy = e.clientY - stick.y, len = Math.hypot(dx, dy) || 1, k = Math.min(1, r / len), c = v => Math.max(-1, Math.min(1, v)), soft = v => Math.abs(v) < .1 ? 0 : Math.sign(v) * ((Math.abs(v) - .1) / .9) ** 1.3;
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`; stick.sx = soft(c(dx / r)); stick.sy = c(dy / r); stick.far = len / r;
  };
  pad.addEventListener('pointerdown', e => { if (stick) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); const b = pad.getBoundingClientRect(); stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; base.style.left = `${e.clientX - b.left}px`; base.style.top = `${e.clientY - b.top}px`; base.classList.add('on'); move(e); });
  pad.addEventListener('pointermove', e => { if (stick?.id === e.pointerId) move(e); });
  const up = e => { if (stick?.id !== e.pointerId) return; stick = null; base.classList.remove('on'); base.style.left = base.style.top = knob.style.transform = ''; };
  pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
  const view = $('view');
  view.addEventListener('pointerdown', e => { if (!look) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { view.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } } });
  view.addEventListener('pointermove', e => { if (look?.id !== e.pointerId) return; input.lookX += e.clientX - look.x; input.lookY += e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; });
  const off = e => { if (look?.id === e.pointerId) look = null; }; view.addEventListener('pointerup', off); view.addEventListener('pointercancel', off);
  $('act').addEventListener('pointerdown', e => { e.preventDefault(); held = e.pointerId; action(); }); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === held) held = null; }); $('second').addEventListener('pointerdown', e => { e.preventDefault(); second(); });
}
export function releaseAll() { keys.clear(); held = null; }
export function readInput() {
  const on = (...c) => c.some(k => keys.has(k)) ? 1 : 0;
  input.x = input.steer = on('ArrowRight', 'KeyD') - on('ArrowLeft', 'KeyA'); input.y = input.throttle = on('ArrowUp', 'KeyW') - on('ArrowDown', 'KeyS'); input.run = !!on('ShiftLeft', 'ShiftRight');
  input.hold = held != null || !!on('KeyE', 'Enter', 'Space');
  if (stick) { input.x = input.steer = stick.sx; input.y = Math.abs(stick.sy) < .1 ? 0 : -stick.sy; input.throttle = stick.sy > .55 ? -1 : 1; input.run = stick.far > 1; }
  // Tilted steering, unless the thumb clearly steers.
  if (input.wheel && tilt.live && !(stick ? Math.abs(stick.sx) > .35 : input.steer)) input.steer = tilt.steer();
  return input;
}
