// Carrom (කැරම්) physics, rules and the computer player. The playing surface is 1000 x 1000.
export const COIN = 21.5, STRIKER = 28, POCKET = 34, BASE = 137, LEFT = 205, RIGHT = 795;
export const POCKETS = [[31, 31], [969, 31], [31, 969], [969, 969]];
const SLOW = 640, CUSHION = .74, BOUNCE = .92;
export const lineY = side => side ? BASE : 1000 - BASE;

export class Carrom {
  constructor(rnd = Math.random) {
    this.rnd = rnd; this.coins = [{ c: 2, x: 500, y: 500 }];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + .1, b = a + Math.PI / 6, r = COIN * 2.02;
      this.coins.push({ c: i % 2, x: 500 + Math.cos(a) * r, y: 500 + Math.sin(a) * r }, { c: 0, x: 500 + Math.cos(a) * r * 2, y: 500 + Math.sin(a) * r * 2 }, { c: 1, x: 500 + Math.cos(b) * r * 1.74, y: 500 + Math.sin(b) * r * 1.74 });
    }
    for (const k of this.coins) Object.assign(k, { vx: 0, vy: 0, r: COIN, m: 1, in: false });
    this.striker = { c: 3, x: 500, y: lineY(0), vx: 0, vy: 0, r: STRIKER, m: 2.7, in: false };
    this.turn = 0; this.pending = -1; this.queen = -1; this.winner = -1; this.fell = []; this.moving = false; this.hits = [];
  }
  left(side) { return this.coins.filter(k => k.c === side && !k.in).length; }
  free(x, y, r = STRIKER) { return this.coins.every(k => k.in || Math.hypot(k.x - x, k.y - y) >= k.r + r + .5); }
  // Put the striker on the shooter's line, sliding to the nearest gap.
  place(x) {
    const y = lineY(this.turn); x = Math.max(LEFT, Math.min(RIGHT, x));
    for (let d = 0; d < 600; d += 4) for (const t of [x + d, x - d]) if (t >= LEFT && t <= RIGHT && this.free(t, y)) { Object.assign(this.striker, { x: t, y, vx: 0, vy: 0, in: false }); return t; }
    return this.striker.x;
  }
  shoot(angle, power) { const v = 350 + 2350 * Math.max(0, Math.min(1, power)); this.striker.vx = Math.cos(angle) * v; this.striker.vy = Math.sin(angle) * v; this.moving = true; this.fell = []; }
  step(dt) {
    if (!this.moving) return;
    const n = Math.max(1, Math.ceil(dt * 300)), h = dt / n;
    for (let s = 0; s < n && this.moving; s++) this.tick(h);
  }
  tick(h) {
    const all = [this.striker, ...this.coins].filter(k => !k.in); let alive = false;
    for (const k of all) {
      const v = Math.hypot(k.vx, k.vy); if (!v) continue;
      const w = Math.max(0, v - SLOW * h) / v; k.vx *= w; k.vy *= w; if (w) alive = true;
      k.x += k.vx * h; k.y += k.vy * h;
      if (POCKETS.some(([px, py]) => Math.hypot(k.x - px, k.y - py) < POCKET * .92)) { k.in = true; k.vx = k.vy = 0; this.fell.push(k); this.hits.push({ kind: 'pocket', v }); continue; }
      if (k.x < k.r) { k.x = k.r; k.vx = Math.abs(k.vx) * CUSHION; this.hits.push({ kind: 'wall', v }); } else if (k.x > 1000 - k.r) { k.x = 1000 - k.r; k.vx = -Math.abs(k.vx) * CUSHION; this.hits.push({ kind: 'wall', v }); }
      if (k.y < k.r) { k.y = k.r; k.vy = Math.abs(k.vy) * CUSHION; this.hits.push({ kind: 'wall', v }); } else if (k.y > 1000 - k.r) { k.y = 1000 - k.r; k.vy = -Math.abs(k.vy) * CUSHION; this.hits.push({ kind: 'wall', v }); }
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j]; if (a.in || b.in) continue;
      const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r; if (Math.abs(dx) > min || Math.abs(dy) > min) continue;
      const d = Math.hypot(dx, dy) || .01; if (d >= min) continue;
      const nx = dx / d, ny = dy / d, over = min - d, t = a.m + b.m; a.x -= nx * over * b.m / t; a.y -= ny * over * b.m / t; b.x += nx * over * a.m / t; b.y += ny * over * a.m / t;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel <= 0) continue;
      const p = (1 + BOUNCE) * rel / t; a.vx -= p * b.m * nx; a.vy -= p * b.m * ny; b.vx += p * a.m * nx; b.vy += p * a.m * ny; if (rel > 20) this.hits.push({ kind: 'coin', v: rel });
    }
    if (!alive) this.moving = false;
  }
  back(k) { for (let d = 0; d < 400; d += 6) for (let a = 0; a < 6.28; a += .5) { const x = 500 + Math.cos(a) * d, y = 500 + Math.sin(a) * d; if (this.free(x, y, COIN)) { Object.assign(k, { x, y, vx: 0, vy: 0, in: false }); return; } } }
  // Apply the rules once everything has stopped. Returns what happened, for the message line.
  settle() {
    const me = this.turn, mine = this.fell.filter(k => k.c === me).length, foul = this.striker.in, red = this.coins[0], redNow = this.fell.includes(red); let again = mine > 0, event = mine ? 'pocket' : 'miss';
    if (foul) {
      const paid = this.coins.find(k => k.c === me && k.in); if (paid) this.back(paid);
      if (redNow || this.pending === me) { this.back(red); this.pending = -1; }
      again = false; event = 'foul';
    } else if (redNow) {
      if (mine) { this.queen = me; event = 'covered'; } else { this.pending = me; event = 'queen'; again = true; }
    } else if (this.pending === me) {
      if (mine) { this.queen = me; event = 'covered'; } else { this.back(red); event = 'uncovered'; }
      this.pending = -1;
    }
    for (const side of [0, 1]) if (!this.left(side)) {
      if (this.queen >= 0) { this.winner = side; event = 'win'; }
      else { this.back(this.coins.find(k => k.c === side && k.in)); if (this.pending >= 0) { this.back(red); this.pending = -1; } again = false; event = 'early'; }
    }
    if (this.winner < 0 && !again) this.turn = 1 - me;
    this.fell = []; return event;
  }
  clear(x0, y0, x1, y1, r, skip) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
    return this.coins.every(k => { if (k.in || k === skip) return true; const t = Math.max(0, Math.min(l, ((k.x - x0) * dx + (k.y - y0) * dy) / l)); return Math.hypot(x0 + dx / l * t - k.x, y0 + dy / l * t - k.y) > r + k.r - 1; });
  }
  // The computer looks for the straightest open pot, then misses by a human amount.
  think(wobble = .03) {
    const me = this.turn, y = lineY(me), ahead = me ? 1 : -1; let best = null;
    const want = this.coins.filter(k => !k.in && (k.c === me || k.c === 2 && this.left(me) < 8 && this.queen < 0)), only = this.left(me) === 1 && this.queen < 0 && this.pending !== me;
    for (const k of want) for (const [px, py] of POCKETS) {
      if (only && k.c === me) continue;
      const d = Math.hypot(px - k.x, py - k.y), ux = (px - k.x) / d, uy = (py - k.y) / d, gx = k.x - ux * (COIN + STRIKER), gy = k.y - uy * (COIN + STRIKER);
      if (!this.clear(k.x, k.y, px, py, COIN, k)) continue;
      for (let x = LEFT; x <= RIGHT; x += 59) {
        const l = Math.hypot(gx - x, gy - y), sx = (gx - x) / l, sy = (gy - y) / l, cut = sx * ux + sy * uy;
        if (cut < .35 || sy * ahead < .05 || !this.free(x, y) || !this.clear(x, y, gx, gy, STRIKER, k)) continue;
        const worth = cut * cut * 1000 / (d + l * .5 + 200) + (k.c === 2 ? .15 : 0); if (!best || worth > best.worth) best = { worth, x, angle: Math.atan2(sy, sx), power: Math.min(1, (Math.sqrt(2 * SLOW * (l + d / (cut * cut) * 1.3)) * 1.12 - 350) / 2350) };
      }
    }
    const g = () => (this.rnd() + this.rnd() + this.rnd() - 1.5) * 1.4;
    if (best) return { x: best.x, angle: best.angle + g() * wobble, power: Math.max(.08, best.power * (1 + g() * .06)) };
    const near = want.sort((a, b) => Math.abs(a.y - y) - Math.abs(b.y - y)).find(k => (k.y - y) * ahead > 30) ?? this.coins.find(k => !k.in), x = Math.max(LEFT, Math.min(RIGHT, near.x + g() * 160));
    return { x, angle: Math.atan2(near.y - y, near.x - x) + g() * .02, power: .45 + this.rnd() * .35 };
  }
}
