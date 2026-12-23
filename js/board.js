// The carrom board as a real thing in the world: wood, pieces, aiming line, and whoever sits across from you.
import * as THREE from 'three';
import { COIN, STRIKER, POCKET, POCKETS, BASE, LEFT, RIGHT, Carrom } from './carrom-rules.js';
import { person, pose, reach } from './models.js';
import { Builder, M } from './builder.js';

const F = 78, FULL = 1000 + F * 2;
export const S = .0008; // metres in one board unit
export const TOP = .905; // height of the playing surface over the ground
const canvas = (w, draw) => { const c = document.createElement('canvas'); c.width = c.height = w; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

function wood() {
  return canvas(FULL, g => {
    const grain = (x, y, w, h, base, dark, n, up) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = base; g.fillRect(x, y, w, h); for (let i = 0; i < n; i++) { g.strokeStyle = `rgba(${dark},${Math.random() * .1})`; g.lineWidth = .6 + Math.random() * 2.4; g.beginPath(); const p = Math.random() * (up ? w : h), s = Math.random() * 6, a = 5 + Math.random() * 12; for (let q = 0; q <= 12; q++) { const u = q / 12, k = p + Math.sin(u * 4 + s) * a; up ? g.lineTo(x + k, y + u * h) : g.lineTo(x + u * w, y + k); } g.stroke(); } g.restore(); };
    grain(0, 0, FULL, FULL, '#4a2414', '18,6,2', 260, false); grain(F, F, 1000, 1000, '#dcb478', '110,62,20', 420, true);
    const v = g.createRadialGradient(FULL / 2, FULL / 2, 200, FULL / 2, FULL / 2, 760); v.addColorStop(0, 'rgba(255,240,200,.2)'); v.addColorStop(1, 'rgba(70,32,8,.26)'); g.fillStyle = v; g.fillRect(F, F, 1000, 1000);
    for (const [x, y, w, h] of [[F, F, 1000, 16], [F, F + 984, 1000, 16], [F, F, 16, 1000], [F + 984, F, 16, 1000]]) { const wide = w > h, near = x + y > F * 2, e = wide ? g.createLinearGradient(0, y, 0, y + 16) : g.createLinearGradient(x, 0, x + 16, 0); e.addColorStop(near ? 1 : 0, 'rgba(40,18,6,.5)'); e.addColorStop(near ? 0 : 1, 'rgba(40,18,6,0)'); g.fillStyle = e; g.fillRect(x, y, w, h); }
    g.translate(F, F); g.strokeStyle = '#2c1710'; g.fillStyle = '#a02a1e'; const ring = (x, y, r, w = 2.5, fill) => { g.lineWidth = w; g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) g.fill(); g.stroke(); };
    for (let q = 0; q < 4; q++) { g.save(); g.translate(500, 500); g.rotate(q * Math.PI / 2); g.translate(-500, -500); g.lineWidth = 3; for (const y of [BASE - 22, BASE + 22]) { g.beginPath(); g.moveTo(LEFT, y); g.lineTo(RIGHT, y); g.stroke(); } for (const x of [LEFT, RIGHT]) ring(x, BASE, 22, 2.5, true); g.lineWidth = 2; g.beginPath(); g.moveTo(105, 105); g.lineTo(330, 330); g.stroke(); g.beginPath(); g.arc(330, 330, 34, -2.0, 3.55); g.stroke(); g.beginPath(); g.moveTo(98, 98); g.lineTo(122, 106); g.lineTo(106, 122); g.fillStyle = '#2c1710'; g.fill(); g.fillStyle = '#a02a1e'; g.restore(); }
    ring(500, 500, 115, 3); ring(500, 500, 104, 1.5); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(500 + Math.cos(a) * 100, 500 + Math.sin(a) * 100); g.lineTo(500 + Math.cos(a + .25) * 42, 500 + Math.sin(a + .25) * 42); g.lineTo(500 + Math.cos(a - .25) * 42, 500 + Math.sin(a - .25) * 42); g.closePath(); g.fillStyle = i % 2 ? '#a02a1e' : '#2c1710'; g.fill(); } g.fillStyle = '#a02a1e'; ring(500, 500, COIN + 2, 2, true);
    for (const [x, y] of POCKETS) { const p = g.createRadialGradient(x, y + 6, 4, x, y, POCKET); p.addColorStop(0, '#000'); p.addColorStop(.8, '#0d0706'); p.addColorStop(1, '#2a1510'); g.fillStyle = p; g.beginPath(); g.arc(x, y, POCKET, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 3; g.stroke(); }
  });
}
const LOOK = [['#f6ead0', '#d8c190', '#a98f5e'], ['#4e4642', '#2a2320', '#0f0b09'], ['#dd4a3b', '#ab2319', '#6c100c'], ['#fffdf5', '#e3e6e8', '#a9b2b8']];
const face = c => canvas(128, g => { const [hi, md, lo] = LOOK[c]; g.fillStyle = md; g.fillRect(0, 0, 128, 128); for (const [r, w] of [[60, 7], [47, 3], [31, 3]]) { g.lineWidth = w; g.strokeStyle = lo; g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = hi; g.beginPath(); g.arc(64, 64, r - w * .7, 0, 7); g.stroke(); } g.fillStyle = c === 3 ? '#b3382b' : hi; g.beginPath(); g.arc(64, 64, 10, 0, 7); g.fill(); });

let kit;
function parts() {
  if (kit) return kit; const map = wood(), n = 1024 / FULL / 2, plane = new THREE.PlaneGeometry(1024 * S, 1024 * S).rotateX(-Math.PI / 2), uv = plane.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, .5 + (uv.getX(i) * 2 - 1) * n, .5 + (uv.getY(i) * 2 - 1) * n);
  const disc = new THREE.CylinderGeometry(.95, 1, 1, 30).translate(0, .5, 0), u = disc.attributes.uv, N = disc.attributes.normal; for (let i = 0; i < u.count; i++) if (Math.abs(N.getY(i)) < .5) u.setXY(i, .5, .035);
  const soft = canvas(64, g => { const f = g.createRadialGradient(32, 32, 14, 32, 32, 31); f.addColorStop(0, 'rgba(24,9,2,.62)'); f.addColorStop(1, 'rgba(24,9,2,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); });
  const line = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 });
  return kit = { plane, disc, board: new THREE.MeshStandardMaterial({ map, roughness: .42, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .12 }), coins: [0, 1, 2, 3].map(c => { const t = face(c); return new THREE.MeshStandardMaterial({ map: t, roughness: .38, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: .1 }); }), flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), shade: new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), ink: line('#2a0f06', .85), red: line('#b01f14', .9), pull: line('#5fae6a', .75), hoop: new THREE.RingGeometry(.86, 1, 36).rotateX(-Math.PI / 2) };
}
const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), P = new THREE.Vector3(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const mix = (a, b, k) => a + (b - a) * k;

export class Board {
  // turn: the player sits on the side this faces. guest: who sits across; always there when stays is true.
  constructor(scene, x, y, z, turn, guest, stays) {
    const k = parts(), g = this.group = new THREE.Group(), many = (mat, n, geo = k.disc) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; g.add(m); return m; };
    g.position.set(x, y + TOP, z); g.rotation.y = turn; const top = new THREE.Mesh(k.plane, k.board); top.receiveShadow = true; g.add(top); this.coins = [many(k.coins[0], 9), many(k.coins[1], 9), many(k.coins[2], 1), many(k.coins[3], 1)]; this.shades = many(k.shade, 20, k.flat); this.shades.renderOrder = 1;
    this.line = many(k.ink, 60, k.flat); this.line.renderOrder = 2; const one = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = 3; m.visible = false; g.add(m); return m; }; this.ghost = one(k.hoop, k.ink); this.after = one(k.flat, k.red); this.pull = one(k.flat, k.pull);
    this.guest = person({ ...guest, hold: true }); this.guest.position.set(0, .7 - TOP, -.93); g.add(this.guest); this.stays = stays; this.guest.visible = !!stays; this.lean = 0; this.t = Math.random() * 9; pose(this.guest, 'sit', 0); scene.add(g); g.updateMatrixWorld(true);
    { const b = new Builder(); b.lathe(0, 0, 0, [[.19, 0], [.17, .05], [.05, .13], [.02, .17]], '#2f5a48', { m: 0 }).lathe(0, 0, 0, [[.02, .16], [.05, .12], [.165, .045], [.186, 0]], '#efe6cf', { m: 0, shade: 0 }).ball(0, .035, 0, .04, .05, .04, '#ffe2a0', { m: M.lamp }).rod([0, .17, 0], [0, 1.6, 0], .006, '#222', { m: 0 }); this.lamp = b.mesh({ cast: false }); this.lamp.position.set(0, 1.42, -.42); g.add(this.lamp); }
    this.plane = new THREE.Plane().setFromNormalAndCoplanarPoint(UP, g.getWorldPosition(new THREE.Vector3())); this.ray = new THREE.Raycaster(); const start = new Carrom(); start.coins.forEach((c, i) => { if (i % 4 === 3) c.in = true; else if (i % 3 === 0) { c.x += Math.sin(i * 7) * 260; c.y += Math.cos(i * 5) * 240; } }); this.sync(start, []); // a game left half finished
  }
  local(x, y, h = 0) { return P.set((x - 500) * S, h, (y - 500) * S); }
  world(x, y, h = 0) { return this.group.localToWorld(this.local(x, y, h).clone()); }
  // Where a point on the screen, -1 to 1, falls on the board. Null when it misses the table's plane.
  under(sx, sy, camera) { this.ray.setFromCamera({ x: sx, y: sy }, camera); const hit = this.ray.ray.intersectPlane(this.plane, P); if (!hit || hit.distanceTo(camera.position) > 6) return null; this.group.worldToLocal(hit); return { x: hit.x / S + 500, y: hit.z / S + 500 }; }
  sync(game, falling) {
    const n = [0, 0, 0, 0]; let s = 0; const put = (c, x, y, r, k = 1) => { const h = (c === 3 ? .0115 : .0095), sink = (1 - k) * .03; this.coins[c].setMatrixAt(n[c]++, m4.compose(this.local(x, y, .0006 - sink), q0, Z.set(r * S * (.55 + .45 * k), h, r * S * (.55 + .45 * k)))); if (k === 1) this.shades.setMatrixAt(s++, m4.compose(this.local(x + 4, y + 5, .0012), q0, Z.set(r * S * 2.7, 1, r * S * 2.7))); };
    for (const k of game.coins) if (!k.in) put(k.c, k.x, k.y, k.r); if (!game.striker.in) put(3, game.striker.x, game.striker.y, STRIKER); for (const f of falling) if (n[f.c] < this.coins[f.c].instanceMatrix.count) put(f.c, f.x, f.y, f.r, 1 - f.t);
    this.coins.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); this.shades.count = s; this.shades.instanceMatrix.needsUpdate = true;
  }
  strip(m, x, y, a, length, width) { m.visible = true; m.position.copy(this.local(x + Math.cos(a) * length / 2, y + Math.sin(a) * length / 2, .003)); m.rotation.y = -a; m.scale.set(length * S, 1, width * S); }
  // Dashes to the first thing in the way, a hoop where the striker meets it, and where that coin then goes.
  aim(game, a) {
    this.line.count = 0; this.ghost.visible = this.after.visible = this.pull.visible = false; if (!a || a.power <= .03) return;
    const { x, y } = game.striker, dx = Math.cos(a.angle), dy = Math.sin(a.angle); let t = 1400, hit = null; for (const k of game.coins) { if (k.in) continue; const b = (k.x - x) * dx + (k.y - y) * dy, q = (k.x - x) ** 2 + (k.y - y) ** 2 - b * b, m = (k.r + STRIKER) ** 2; if (b > 0 && q < m) { const u = b - Math.sqrt(m - q); if (u < t) { t = u; hit = k; } } }
    const edge = Math.min(dx > 0 ? (1000 - STRIKER - x) / dx : dx < 0 ? (STRIKER - x) / dx : 1e9, dy > 0 ? (1000 - STRIKER - y) / dy : dy < 0 ? (STRIKER - y) / dy : 1e9); if (edge < t) { t = edge; hit = null; }
    let n = 0; q0.setFromAxisAngle(UP, -a.angle); for (let d = STRIKER + 10; d < t - 6 && n < 60; d += 26) this.line.setMatrixAt(n++, m4.compose(this.local(x + dx * (d + 7), y + dy * (d + 7), .003), q0, Z.set(14 * S, 1, 5.5 * S))); q0.identity(); this.line.count = n; this.line.instanceMatrix.needsUpdate = true;
    this.ghost.visible = true; this.ghost.position.copy(this.local(x + dx * t, y + dy * t, .003)); this.ghost.scale.setScalar(STRIKER * S); if (hit) this.strip(this.after, hit.x, hit.y, Math.atan2(hit.y - y - dy * t, hit.x - x - dx * t), 120, 6);
    this.strip(this.pull, x - dx * STRIKER, y - dy * STRIKER, a.angle + Math.PI, 40 + 170 * a.power, 15); kit.pull.color.setHSL(.33 * (1 - a.power), .62, .46);
  }
  // want: 0 sits back, 1 leans over to the striker.
  sit(dt, want, striker) {
    if (!this.guest.visible) return; this.t += dt; const was = this.lean; this.lean += (want - this.lean) * (1 - Math.exp(-5 * dt)); if (this.lean < .004 && was < .004 && Math.floor(this.t * 20) === Math.floor((this.t - dt) * 20)) return;
    const p = this.guest, { hips, legs, hands } = p.userData, k = this.lean; pose(p, 'sit', this.t); if (k < .02 || !striker) return; hips.rotation.x += .5 * k; for (const l of legs) l.a.rotation.x -= .5 * k; p.updateMatrixWorld(true);
    const to = hips.worldToLocal(this.world(striker.x, striker.y - 60, .055)), rest = new THREE.Vector3(-.118, .07, .26); hands[0].w.quaternion.identity(); reach(p, 0, rest.lerp(to, k), .33);
  }
  idle(dt, near) { this.group.visible = near < 60; if (near < 14 && !this.busy) this.sit(dt, 0); }
  headOf(out) { return out.copy(this.guest.userData.hips.localToWorld(P.set(0, .95, 0))); }
  glow(night) { kit.board.emissiveIntensity = .12 + .1 * night; for (const m of kit.coins) m.emissiveIntensity = .1 + .1 * night; }
}

// How the player looks at the board: a head that can turn right round, and lean in or stand up over it.
export class Seat {
  constructor(board) { Object.assign(this, { board, yaw: 0, pitch: 0, toYaw: 0, toPitch: 0, zoom: 1, near: 1, above: 0, toAbove: 0, base: 0 }); }
  turn(dx, dy) { const k = .0042; this.toYaw -= dx * k; this.toPitch = Math.max(Math.min(0, -1.45 - this.base), Math.min(.85 - this.base, this.toPitch - dy * k)); }
  get away() { return Math.abs(Math.atan2(Math.sin(this.toYaw), Math.cos(this.toYaw))) > .3 || Math.abs(this.toPitch) > .3; }
  back() { this.toYaw = this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw)); this.toYaw = 0; this.toPitch = 0; }
  lean(k) { this.zoom = Math.max(.55, Math.min(1.2, this.zoom * k)); }
  // room: how much of the screen's height and width the board may use.
  place(camera, dt, fov, room, calm) {
    const e = calm ? 1 : 1 - Math.exp(-13 * dt), slow = calm ? 1 : 1 - Math.exp(-5 * dt); this.yaw += (this.toYaw - this.yaw) * e; this.pitch += (this.toPitch - this.pitch) * e; this.near += (this.zoom - this.near) * e; this.above += (this.toAbove - this.above) * slow;
    const v = Math.tan(fov * Math.PI / 360), h = v * camera.aspect, tilt = mix(camera.aspect < 1 ? 1 : .7, 1.5, this.above), s = Math.sin(tilt), c = Math.cos(tilt), D = Math.max(.5 / (h * room[0]) + .46 * c, .5 * s / (v * room[1]) + .4 * c) * mix(this.near, 1, this.above * .6), g = this.board.group;
    g.localToWorld(camera.position.set(0, D * s, D * c)); this.base = -Math.atan2(D * s, D * c + mix(camera.aspect < 1 ? .06 : .1, 0, this.above)); camera.rotation.set(this.base + this.pitch, g.rotation.y + this.yaw, 0, 'YXZ');
  }
}
