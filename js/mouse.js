// Looking around with the mouse. While you play, the game holds the pointer, so moving the mouse turns the view with no button
// pressed and never runs out of screen. Where a page may not hold the pointer, moving it over the picture turns the view instead,
// and resting it at the left or right edge keeps turning.
import { input } from './input.js';

export const mouse = { can: false, on: true, speed: 5, held: false, led: false };
const FASTEST = 260, PAUSE = 1300; // pixels taken from one movement; the wait browsers ask for after Esc, in ms
let view, want, lost, seen = false, asked = false, ours = false, free = false, again = 0, fails = 0, x = null, y = null;

const gain = () => .22 + mouse.speed * .058, short = v => Math.max(-FASTEST, Math.min(FASTEST, v)); // 5 is about half of what dragging does
const turn = (dx, dy) => { if (!dx && !dy) return; mouse.led = true; input.lookX += short(dx) * gain(); input.lookY += short(dy) * gain(); };

export function setupMouse(o) {
  view = o.view; want = o.want; lost = o.lost; const real = e => e.pointerType === 'mouse';
  mouse.can = matchMedia('(any-pointer: fine)').matches;
  document.addEventListener('mousemove', e => { if (mouse.held) turn(e.movementX, e.movementY); });
  addEventListener('pointermove', e => {
    if (!real(e)) { if (e.pointerType === 'touch') mouse.led = false; return; } seen = mouse.can = true; if (mouse.held) return;
    if (e.target === view && !e.buttons && x != null && mouse.on && want()) turn(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY;
  });
  document.documentElement.addEventListener('pointerleave', () => { x = y = null; });
  document.addEventListener('pointerlockchange', () => {
    asked = false; const now = document.pointerLockElement === view; if (now === mouse.held) return; mouse.held = now; x = y = null; document.body.classList.toggle('held', now);
    if (now) { fails = 0; if (!mouse.on || !want()) release(); } else if (ours) { ours = false; free = true; } else { free = false; again = performance.now() + PAUSE; mouse.lostAt = performance.now(); if (want()) lost(); }
  });
}
function release() { ours = true; document.exitPointerLock(); }
const failed = () => { if (!asked) return; asked = free = false; fails++; again = performance.now() + PAUSE; };

// Called on every frame: takes the pointer when playing starts, and gives it back for menus and talks.
export function mouseTick(dt) {
  if (!view) return; const go = mouse.on && want();
  if (mouse.held) { if (!go && !ours) release(); return; }
  if (!go || !seen) return;
  if (!asked && view.requestPointerLock && performance.now() > again && document.hasFocus() && (free || navigator.userActivation?.isActive)) { asked = true; try { view.requestPointerLock()?.catch?.(failed); } catch { failed(); } setTimeout(failed, 900); }
  if (fails > 1 && x != null) { const w = innerWidth, edge = Math.max(24, w * .05), k = x < edge ? x / edge - 1 : x > w - edge ? 1 - (w - x) / edge : 0; if (k) { mouse.led = true; input.lookX += k * 420 * dt; } }
}
// Esc gives the pointer back and pauses. Some browsers also pass the key on, and it must not count twice.
export const justLost = () => performance.now() - (mouse.lostAt ?? -1e4) < 350;
