// What cricket and volleyball share: players who run, throw, catch, bat and jump, a ball with a shadow of its own, and the panel over the game.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { person, pose, settle, reach } from './models.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (k, dt) => 1 - Math.exp(-k * dt), smooth = k => k * k * (3 - 2 * k);
export const bell = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * .87; // about -1.7 to 1.7, mostly near 0

// Movements: [seconds, hips tip, hips twist, right thigh, knee, left thigh, knee, right arm forward, out, elbow, left arm forward, out, elbow, feet apart, chest tip]
const STILL = [0, 0, 0, 0, .05, 0, .05, .04, -.1, -.25, .04, .1, -.25, .04, 0];
const MOVES = {
  ready: [[0, .3, 0, -.75, 1.0, -.75, 1.0, -.62, -.16, -.85, -.62, .16, -.85, .16, .12]],
  keep: [[0, .42, 0, -1.55, 2.15, -1.55, 2.15, -.75, .05, -.5, -.75, -.05, -.5, .26, .08]],
  hands: [[0, .1, 0, -.2, .35, -.2, .35, -1.0, .1, -1.0, -1.0, -.1, -1.0, .1, .05]],
  throw: [[0, .05, -.5, .25, .3, -.35, .3, -1.5, -.75, -1.75, -1.1, .3, -.2, .12, 0], [.16, 0, -.55, .3, .3, -.45, .2, -1.75, -.8, -1.6, -1.3, .25, -.15, .12, -.05], [.27, .15, .35, .35, .25, -.5, .35, -2.1, -.3, -.15, -.3, .35, -.9, .12, .1], [.5, .3, .6, .3, .4, -.45, .5, -.55, .25, -.2, .3, .3, -.7, .12, .18]],
  pick: [[0, .85, 0, -1.05, 1.15, -.6, 1.05, -.95, .02, -.1, -.95, -.02, -.1, .12, .55], [.2, .9, 0, -1.1, 1.2, -.65, 1.1, -1.0, .06, -.08, -1.0, -.06, -.08, .12, .6]],
  catch: [[0, -.05, 0, -.2, .35, -.15, .35, -2.35, .22, -.75, -2.35, -.22, -.75, .1, -.12], [.18, .05, 0, -.4, .7, -.35, .7, -1.5, .22, -1.35, -1.5, -.22, -1.35, .1, .05]],
  // The arm comes over from behind while the front leg braces.
  bowl: [[0, .05, -.7, -.3, .6, .2, .4, .5, -.1, -.3, -2.6, .1, -.4, .05, 0], [.14, -.12, -.8, .3, .35, -.8, .4, 1.8, -.15, -.12, -2.75, .1, -.1, .06, -.08], [.25, .05, -.1, .4, .4, -.6, .12, 3.2, -.1, 0, -1.2, .15, -.5, .06, .05], [.36, .4, .45, .3, .7, -.55, .2, 4.9, .1, -.05, .2, .2, -.8, .06, .2], [.6, .45, .5, -.35, .9, -.2, .35, 5.6, .1, -.2, .4, .2, -.6, .06, .2]],
  chop: [[0, .16, .06, -.1, .15, -.16, .2, -2.1, -.12, -1.3, -.8, .1, -.5, .12, .06], [.5, .16, .1, -.1, .15, -.16, .2, -2.35, -.12, -1.45, -.8, .1, -.5, .12, .02], [.64, .24, -.04, -.12, .2, -.2, .26, -.95, -.05, -.4, -.8, .1, -.5, .12, .2], [.9, .16, .06, -.1, .15, -.16, .2, -2.1, -.12, -1.3, -.8, .1, -.5, .12, .06]],
  bump: [[0, .35, 0, -.95, 1.35, -.95, 1.35, -.7, .3, -.05, -.7, -.3, -.05, .2, .1], [.14, .2, 0, -.6, .85, -.6, .85, -1.15, .32, 0, -1.15, -.32, 0, .2, .05], [.34, .08, 0, -.25, .4, -.25, .4, -1.45, .32, 0, -1.45, -.32, 0, .16, 0]],
  set: [[0, .02, 0, -.5, .8, -.5, .8, -2.3, .12, -1.35, -2.3, -.12, -1.35, .12, -.12], [.14, 0, 0, -.1, .15, -.1, .15, -2.72, .1, -.55, -2.72, -.1, -.55, .1, -.12], [.32, .02, 0, 0, .05, 0, .05, -2.95, .05, -.12, -2.95, -.05, -.12, .08, -.08]],
  spike: [[0, -.2, -.45, .35, 1.1, .1, .8, -2.7, -.45, -1.9, -2.6, .25, -.3, .05, -.15], [.13, -.05, -.1, .2, .9, .0, .5, -3.05, -.2, -.4, -1.7, .25, -.6, .05, 0], [.2, .15, .3, -.1, .5, -.2, .3, -2.5, .0, -.05, -.7, .25, -.8, .05, .15], [.4, .25, .4, -.3, .5, -.3, .5, -.7, .15, -.2, -.1, .3, -.7, .08, .15]],
  block: [[0, .02, 0, -.1, .4, -.1, .4, -2.95, .08, -.12, -2.95, -.08, -.12, .08, .02]],
  serve: [[0, .12, -.15, .1, .35, -.45, .45, .95, -.05, -.1, -1.05, -.1, -.35, .08, .05], [.2, .15, -.2, .15, .4, -.5, .5, 1.15, -.05, -.1, -1.05, -.1, -.35, .08, .05], [.34, .1, .1, .3, .3, -.4, .3, -1.15, .1, -.1, -.5, .3, -.4, .08, .02], [.6, 0, .15, .3, .2, -.3, .2, -2.0, .1, -.25, -.1, .3, -.3, .08, 0]],
  six: [[0, 0, 0, 0, .05, 0, .05, -3.0, -.12, -.05, -3.0, .12, -.05, .06, -.04]],
  out: [[0, 0, 0, 0, .05, 0, .05, -2.95, -.05, -.08, .04, .1, -.2, .05, 0]],
  sad: [[0, .12, 0, -.1, .2, -.1, .2, -.35, .45, -1.9, -.35, -.45, -1.9, .06, .38]],
  joy: [[0, -.05, 0, -.3, .7, -.3, .7, -2.7, -.25, -.7, -2.7, .25, -.7, .1, -.1], [.17, -.08, .1, -.05, .1, -.05, .1, -3.0, -.3, -.1, -3.0, .3, -.1, .1, -.15], [.34, -.05, 0, -.3, .7, -.3, .7, -2.7, -.25, -.7, -2.7, .25, -.7, .1, -.1]],
  bat: [[0, .22, 0, -.42, .62, -.42, .62, 0, 0, 0, 0, 0, 0, .2, .1]], hit: [[0, .22, 0, -.42, .62, -.42, .62, 0, 0, 0, 0, 0, 0, .2, .1], [.14, .2, .1, .1, .45, -.62, .62, 0, 0, 0, 0, 0, 0, .3, .1], [.4, .05, .25, .2, .35, -.45, .4, 0, 0, 0, 0, 0, 0, .28, 0]],
};
const frame = new Array(15);
function between(keys, t) { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1] ?? a, k = b === a ? 0 : smooth(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); for (let j = 0; j < a.length; j++) frame[j] = mix(a[j], b[j], k); return frame; }
// The lower foot is on the ground, whatever the knees do.
function strike(p, f, air) {
  const { hips, legs, arms, torso } = p.userData, down = (l, k) => .02 * Math.cos(f[1]) + .41 * Math.cos(f[1] + l) + .47 * Math.cos(f[1] + l + k);
  hips.rotation.set(f[1], f[2], 0, 'YXZ'); hips.position.y = air ? .9 : Math.max(down(f[3], f[4]), down(f[5], f[6])); torso.scale.set(1, 1, 1); torso.rotation.set(f[14], f[2] * .3, 0);
  legs[0].a.rotation.set(f[3], 0, -f[13]); legs[0].k.rotation.set(f[4], 0, 0); legs[1].a.rotation.set(f[5], 0, f[13]); legs[1].k.rotation.set(f[6], 0, 0);
  arms[0].a.rotation.set(f[7], 0, f[8]); arms[0].k.rotation.set(f[9], 0, 0); arms[1].a.rotation.set(f[10], 0, f[11]); arms[1].k.rotation.set(f[12], 0, 0);
}

// A bat held in both hands. Each key: [seconds, handle x, y, z, blade direction x, y, z, face x, y, z], measured from the hips of a right-hander who faces +z with the bowler on the left.
const SWINGS = {
  tap: [[0, .02, .03, .37, -.06, -.98, .16, 1, 0, .1]], lift: [[0, -.2, .2, .33, -.72, .62, -.12, .6, .7, .2]],
  hit: [[0, -.2, .2, .33, -.72, .62, -.12, .6, .7, .2], [.07, -.06, .16, .38, -.75, -.55, .2, .55, -.8, .1], [.14, .26, .1, .42, .42, -.86, .3, .9, .42, .1], [.21, .4, .26, .42, .97, -.02, .2, 0, 1, 0], [.32, .34, .46, .28, .2, .92, -.3, -.95, .2, 0], [.5, .26, .5, .2, -.45, .7, -.55, -.7, -.3, .5]],
  run: [[0, -.24, -.12, .16, -.1, -.35, .93, 1, 0, .1]],
};
const batShape = () => { const b = new Builder(M.plain); b.rod([0, 0, 0], [0, -.28, 0], .0155, '#23262b').round(0, -.84, .004, .108, .56, .034, .014, '#dcbd80', { m: M.matte }).box(0, -.5, .0215, .07, .13, .002, '#a3241c').box(0, -.62, .0215, .07, .05, .002, '#1f4585'); return b.geometry(); };
let batGeometry; const hA = new THREE.Vector3(), hD = new THREE.Vector3(), hF = new THREE.Vector3(), hX = new THREE.Vector3(), hM = new THREE.Matrix4();

export class Athlete {
  // look: what they wear. Or give a figure that exists already.
  constructor(look, scene, figure) { this.p = figure ?? person(look); if (!figure) scene.add(this.p); this.owned = !figure; Object.assign(this, { x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vy: 0, speed: 0, phase: Math.random() * 6, t: Math.random() * 9, rest: 'idle', act: null, to: null, face: null, floor: 0, top: 5.4, blend: 1, last: '' }); }
  put(x, z, h) { this.x = x; this.z = z; this.h = h ?? this.h; this.vx = this.vz = this.speed = 0; this.y = this.floor; this.vy = 0; this.to = null; this.act = null; return this; }
  go(x, z, top = 5.4) { this.to = { x, z }; this.top = top; return this; }
  stop() { this.to = null; return this; }
  // hold: stay in the last position until something else happens.
  play(name, { hold = false, rate = 1, loop = false } = {}) { this.act = { name, t: 0, hold, rate, loop }; return this; }
  jump(v) { if (this.y <= this.floor + .01) { this.vy = v; this.y += .012; } return this; }
  take(bat) { if (bat && !this.bat) { this.bat = new THREE.Mesh(batGeometry ??= batShape(), gloss); this.bat.castShadow = true; this.p.userData.hips.add(this.bat); } else if (!bat && this.bat) { this.bat.removeFromParent(); this.bat = null; } return this; }
  update(dt) {
    let wx = 0, wz = 0; if (this.to) { const dx = this.to.x - this.x, dz = this.to.z - this.z, d = Math.hypot(dx, dz); if (d < .06) this.to = null; else { const s = Math.min(this.top, d * 6); wx = dx / d * s; wz = dz / d * s; } } else if (this.steer) { wx = this.steer.x * this.top; wz = this.steer.z * this.top; }
    const air = this.y > this.floor + .005 || this.vy > 0, k = ease(air ? 1.2 : 10, dt); this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; this.speed = Math.hypot(this.vx, this.vz); if (air) { this.vy -= 11 * dt; this.y += this.vy * dt; if (this.y <= this.floor) { this.y = this.floor; this.vy = 0; } }
    const run = this.speed > .5 && !air && !(this.act && !this.act.moving), want = run && this.speed > 1 && this.back !== true ? Math.atan2(this.vx, this.vz) : this.face; if (want != null) this.h += turnTo(this.h, want) * ease(run ? 12 : 9, dt); this.t += dt; const a = this.act; let id = 'idle';
    if (a) { a.t += dt * a.rate; const keys = MOVES[a.name], end = keys.at(-1)[0]; if (a.loop && a.t > end) a.t %= end; strike(this.p, between(keys, a.t), air); id = a.name; if (!a.hold && !a.loop && a.t > end + .12) this.act = null; }
    else if (run) { this.phase += dt * (3.1 + this.speed * 1.5); pose(this.p, 'walk', this.phase, clamp((this.speed - 2.7) / 3.2, 0, 1)); id = 'walk'; } else if (MOVES[this.rest]) { const f = between(MOVES[this.rest], 0); f[14] += Math.sin(this.t * 1.7) * .02; strike(this.p, f, air); id = this.rest; } else pose(this.p, this.rest, this.t);
    if (id !== this.last) { this.last = id; this.blend = 0; } this.blend = Math.min(1, this.blend + dt * 5); settle(this.p, this.blend < 1 ? ease(id === 'walk' ? 14 : 20, dt) + this.blend * .3 : 1);
    if (this.bat) { const S = run ? 'run' : this.grip ?? 'tap', b = between(SWINGS[S], S === 'hit' ? a?.t ?? 9 : 0), q = this.keep ??= b.slice(0, 10), m = S === 'hit' ? 1 : ease(13, dt); for (let i = 1; i < 10; i++) q[i] = mix(q[i], b[i], m); hA.set(q[1], q[2], q[3]); hD.set(q[4], q[5], q[6]).normalize(); hF.set(q[7], q[8], q[9]).addScaledVector(hD, -hF.dot(hD)).normalize(); hX.crossVectors(hF, hD); hM.makeBasis(hX, hD.clone().negate(), hF); this.bat.quaternion.setFromRotationMatrix(hM); this.bat.position.copy(hA); if (S === 'run') reach(this.p, 0, hX.copy(hA).addScaledVector(hD, .1), .3); else { reach(this.p, 1, hX.copy(hA).addScaledVector(hD, .06), .3); reach(this.p, 0, hX.copy(hA).addScaledVector(hD, .17), .3); } }
    this.p.position.set(this.x, this.y, this.z); this.p.rotation.set(0, this.h, 0, 'YXZ');
  }
  // Where the hand is, in the world.
  hand(i, out = new THREE.Vector3()) { this.p.updateMatrixWorld(true); return this.p.userData.arms[i].k.localToWorld(out.set(0, -.33, .03)); }
  get shown() { return this.p.visible; } set shown(v) { this.p.visible = v; }
  gone() { this.take(false); if (this.owned) this.p.removeFromParent(); }
}

export class Ball {
  constructor(scene, r, geometry) {
    this.r = r; this.scene = scene; this.mesh = new THREE.Mesh(geometry, gloss); this.mesh.castShadow = true; scene.add(this.mesh); this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.spin = new THREE.Vector3(); this.axis = new THREE.Vector3();
    // A streak behind it shows where it is going.
    const n = this.n = 14, g = this.g = new THREE.BufferGeometry(), ix = []; this.trail = Array.from({ length: n }, () => new THREE.Vector3()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const a = new Float32Array(n * 8); for (let i = 0; i < n; i++) for (const s of [0, 1]) a.set([1, .93, .7, .5 * (1 - i / (n - 1)) ** 1.6], (i * 2 + s) * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.streak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.streak.frustumCulled = false; this.streak.renderOrder = 2; scene.add(this.streak); this.fresh = true;
  }
  put(x, y, z) { this.p.set(x, y, z); this.v.set(0, 0, 0); this.fresh = true; return this; }
  // Flight for a time that is given, from where it is to a point.
  lob(to, time, g) { this.v.set((to.x - this.p.x) / time, (to.y - this.p.y + g * time * time / 2) / time, (to.z - this.p.z) / time); }
  draw(camera, dt, on = true) {
    this.mesh.position.copy(this.p); this.mesh.scale.setScalar(Math.max(1, camera.position.distanceTo(this.p) * camera.fov / 50 * .0042 / this.r)); const s = this.v.length(); if (s > .1 && dt) { this.axis.set(this.v.z, 0, -this.v.x).normalize(); this.mesh.rotateOnWorldAxis(this.axis, Math.min(.6, s * dt / this.r * .35)); }
    if (this.fresh) { for (const t of this.trail) t.copy(this.p); this.fresh = false; } else if (dt) { this.trail.pop(); this.trail.unshift(this.p.clone()); }
    const P = this.g.attributes.position, d = new THREE.Vector3(), c = new THREE.Vector3(); this.streak.visible = on && s > 4; if (this.streak.visible) { for (let i = 0; i < this.n; i++) { const t = this.trail[i], q = this.trail[Math.min(this.n - 1, i + 1)], o = this.trail[Math.max(0, i - 1)]; d.subVectors(o, q); c.subVectors(camera.position, t).cross(d).normalize().multiplyScalar(this.r * .85 * (1 - i / this.n)); P.setXYZ(i * 2, t.x + c.x, t.y + c.y, t.z + c.z); P.setXYZ(i * 2 + 1, t.x - c.x, t.y - c.y, t.z - c.z); } P.needsUpdate = true; }
  }
  gone() { this.mesh.removeFromParent(); this.streak.removeFromParent(); this.g.dispose(); }
}

// Marks on the ground: a ring, or a filled spot with a ring.
export function mark(scene, color, r = .3, fill = .25) {
  const g = new THREE.Group(), m = o => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }); g.add(new THREE.Mesh(new THREE.RingGeometry(r * .82, r, 36).rotateX(-Math.PI / 2), m(.95))); if (fill) g.add(new THREE.Mesh(new THREE.CircleGeometry(r * .82, 30).rotateX(-Math.PI / 2), m(fill))); g.renderOrder = 2; g.visible = false; scene.add(g); return g;
}

// The panel over a game.
const $ = id => document.getElementById(id);
export const board = {
  open({ us, them, leave }) { $('spUs').querySelector('b').textContent = us; $('spThem').querySelector('b').textContent = them; $('spLeave').textContent = leave; for (const k of ['spPick', 'spMeter', 'spBalls']) $(k).hidden = true; $('spSay').textContent = $('spNote').textContent = ''; $('spBig').className = ''; $('spBalls').replaceChildren(); },
  score(us, them, on) { $('spUs').querySelector('strong').textContent = us; $('spThem').querySelector('strong').textContent = them; $('spUs').classList.toggle('on', on === 0); $('spThem').classList.toggle('on', on === 1); },
  note(t) { if ($('spNote').textContent !== t) $('spNote').textContent = t; }, say(t) { if ($('spSay').textContent !== t) $('spSay').textContent = t; },
  balls(list) { $('spBalls').hidden = !list; if (list) $('spBalls').replaceChildren(...list.map(b => { const i = document.createElement('li'); i.textContent = b; i.className = b === 'W' ? 'w' : b === 4 || b === 6 ? 'b' : ''; return i; })); },
  big(t, kind = '') { const e = $('spBig'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = `on ${kind}`; },
  // buttons: [text, run]. The first is the main one.
  pick(title, text, buttons) { const p = $('spPick'); p.hidden = !title; if (!title) return; p.querySelector('h2').textContent = title; p.querySelector('p').textContent = text; const row = p.querySelector('.row'); row.replaceChildren(...buttons.map(([t, run], i) => { const b = document.createElement('button'); b.className = i ? 'plain' : 'main'; b.textContent = t; b.onclick = () => { p.hidden = true; document.activeElement?.blur(); run(); }; return b; })); row.firstChild.focus({ preventScroll: true }); },
  meter(at, lo, hi) { const m = $('spMeter'); m.hidden = at == null; if (at == null) return; m.children[0].style.cssText = `left:${lo * 100}%;width:${(hi - lo) * 100}%`; m.children[1].style.left = `${at * 100}%`; },
  // The round buttons and the key hint.
  keys(act, second, hot) { const a = $('act'), s = $('second'); if (a.textContent !== act) a.textContent = act; if (s.textContent !== second) s.textContent = second; s.style.visibility = second ? '' : 'hidden'; a.classList.toggle('hot', !!hot); },
};
