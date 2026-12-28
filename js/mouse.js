// Looking around with the mouse. While you play, the game holds the pointer, so moving the mouse turns the view with no button
// pressed and never runs out of screen. Where a page may not hold the pointer, moving it over the picture turns the view instead,
// and resting it at the left or right edge keeps turning. The middle button lets the pointer go, to press what is on the screen, and takes it back.
import { input } from './input.js';

export const mouse = { can: false, on: true, speed: 5, held: false, led: false, loose: false };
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
    if (e.target === view && !e.buttons && x != null && mouse.on && !mouse.loose && want()) turn(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY;
  });
  // Loose: the pointer is free while the game goes on. The middle button again, or a click on the world, ends it.
  let from = null;
  addEventListener('mousedown', e => { if (e.button !== 1 || !want()) return; e.preventDefault(); loosen(!mouse.loose, o.loose); }, true);
  addEventListener('auxclick', e => { if (e.button === 1 && want()) e.preventDefault(); }, true);
  view.addEventListener('pointerdown', e => { from = mouse.loose && real(e) && e.button === 0 ? [e.clientX, e.clientY] : null; });
  view.addEventListener('pointerup', e => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 6) loosen(false, o.loose); from = null; });
  document.documentElement.addEventListener('pointerleave', () => { x = y = null; });
  document.addEventListener('pointerlockchange', () => {
    asked = false; const now = document.pointerLockElement === view; if (now === mouse.held) return; mouse.held = now; x = y = null; document.body.classList.toggle('held', now);
    if (now) { fails = 0; if (!mouse.on || mouse.loose || !want()) release(); } else if (ours) { ours = false; free = true; } else { free = false; again = performance.now() + PAUSE; mouse.lostAt = performance.now(); if (want()) lost(); }
  });
}
function loosen(v, tell) { if (mouse.loose === v) return; mouse.loose = v; seen = true; if (!v) again = 0; document.body.classList.toggle('loose', v); tell?.(v); }
function release() { ours = true; document.exitPointerLock(); }
const failed = () => { if (!asked) return; asked = free = false; fails++; again = performance.now() + PAUSE; };

// Called on every frame: takes the pointer when playing starts, and gives it back for menus and talks.
export function mouseTick(dt) {
  if (!view) return; if (mouse.loose && !want()) loosen(false); const go = mouse.on && !mouse.loose && want();
  if (mouse.held) { if (!go && !ours) release(); return; }
  if (!go || !seen) return;
  if (!asked && view.requestPointerLock && performance.now() > again && document.hasFocus() && (free || navigator.userActivation?.isActive)) { asked = true; try { view.requestPointerLock()?.catch?.(failed); } catch { failed(); } setTimeout(failed, 900); }
  if (fails > 1 && x != null) { const w = innerWidth, edge = Math.max(24, w * .05), k = x < edge ? x / edge - 1 : x > w - edge ? 1 - (w - x) / edge : 0; if (k) { mouse.led = true; input.lookX += k * 420 * dt; } }
}
// Esc gives the pointer back and pauses. Some browsers also pass the key on, and it must not count twice.
export const justLost = () => performance.now() - (mouse.lostAt ?? -1e4) < 350;
