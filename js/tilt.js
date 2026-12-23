// Steering by tilting the phone. Which side is lower is worked out from gravity, so it works upright, sideways and lying almost flat.
const rad = Math.PI / 180, DEAD = 2.2 * rad, FULL = 25 * rad;
export const tilt = {
  can: 'DeviceOrientationEvent' in window && matchMedia('(pointer: coarse)').matches, on: false, live: false, roll: 0, zero: 0, want: 0, value: 0, seen: 0, at: 0,
  // Must be called from a tap: iPhones ask the player for permission. Answers whether the phone really sends its position.
  async start() {
    if (!this.can) return false; const E = window.DeviceOrientationEvent;
    try { if (E.requestPermission && await E.requestPermission() !== 'granted') return false; } catch { return false; }
    if (!this.on) { this.on = true; addEventListener('deviceorientation', read); } const t = performance.now(); while (this.seen < t && performance.now() - t < 1200) await new Promise(r => setTimeout(r, 60));
    if (this.seen < t) { this.stop(); return false; } this.level(); return true;
  },
  stop() { removeEventListener('deviceorientation', read); this.on = this.live = false; this.want = this.value = 0; },
  // Once a frame: follow the hand without its shaking.
  steer() { const t = performance.now(), dt = Math.min(.1, (t - this.at) / 1000); this.at = t; return this.value += (this.want - this.value) * (1 - Math.exp(-13 * dt)); },
  // However it is held now is straight ahead, unless it is far from level.
  level() { this.zero = Math.abs(this.roll) < 14 * rad ? this.roll : 0; },
};
function read(e) {
  if (e.beta == null || e.gamma == null) return; const b = e.beta * rad, g = e.gamma * rad, a = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
  const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), right = x * Math.cos(a) - y * Math.sin(a); // up, along the right edge of the picture
  tilt.roll = -Math.asin(Math.max(-1, Math.min(1, right))); tilt.seen = performance.now(); tilt.live = true;
  const d = tilt.roll - tilt.zero, k = Math.min(1, Math.max(0, Math.abs(d) - DEAD) / (FULL - DEAD)); tilt.want = Math.sign(d) * k ** 1.25;
}
