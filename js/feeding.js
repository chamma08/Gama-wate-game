// Feeding an animal, bite by bite, and passing things from one hand to another.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { HOLD, WRIST } from './people.js';
import { grasp, lay, reach, openHand } from './models.js';

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, UP = v3(0, 1, 0), dull = { m: M.matte, shade: 0 };
const made = new Map(), once = (k, f) => { if (!made.has(k)) made.set(k, f()); return made.get(k); };
const solid = (key, draw) => { const g = once(key, () => { const b = new Builder(M.matte); b.low = true; draw(b); return b.geometry(); }), m = new THREE.Mesh(g, gloss); m.castShadow = true; return m; };
// A leaf of grass, seen from both sides, along a bent line.
function blade(b, from, to, sag, w, color, cut = 1) {
  const n = 4, P = [], A = v3(...from), D = v3(...to).sub(A), side = v3(D.z, 0, -D.x); if (side.length() < .001) side.set(1, 0, 0); side.normalize(); const at = k => A.clone().addScaledVector(D, k).add(v3(0, -sag * k * k, 0));
  for (let i = 0; i < n; i++) { const a = i / n * cut, c = (i + 1) / n * cut, p = at(a), q = at(c), u = side.clone().multiplyScalar(w * (1 - a * .85)), v = side.clone().multiplyScalar(w * (1 - c * .85)), [p1, p2, q1, q2] = [p.clone().sub(u), p.clone().add(u), q.clone().sub(v), q.clone().add(v)]; for (const o of [p1, p2, q2, p1, q2, q1, p2, p1, q2, q2, p1, q1]) P.push(o.x, o.y, o.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); b.add(g, color, 0, 0, 0, 1, 1, 1, dull);
}
const GREEN = ['#5f8f34', '#7aa545', '#8fb552', '#4f7d2e', '#a5a852'], any = i => { const x = Math.sin(i * 91.7 + 3) * 43758.5; return x - Math.floor(x); };
// Everything stands upright round the place where it is held. steps: how it looks after each bite.
const DRAW = {
  grass: { r: .03, tip: k => [.3, .23, .15, .08][k], steps: 4, draw(b, k) { for (let i = 0; i < 40; i++) { const a = any(i) * 6.28, r = .006 + any(i + 50) * .02, l = .27 + any(i + 9) * .13, o = .05 + any(i + 20) * .1; blade(b, [Math.cos(a) * r, -.1 - any(i + 70) * .05, Math.sin(a) * r], [Math.cos(a) * (r + o), l, Math.sin(a) * (r + o)], .05 + any(i + 33) * .09, .0055, GREEN[i % 5], [1, .8, .62, .44][k] * (.94 + any(i + 5) * .1)); } } },
  leaves: { r: .017, tip: k => [.27, .2, .13, .07][k], steps: 5, draw(b, k) { b.rod([0, -.12, 0], [.012, .16, .01], .006, '#6a5230', dull).rod([.012, .16, .01], [0, .3, .02], .0035, '#6f6a34', dull); for (let i = 0; i < 17; i++) { const y = .04 + i * .0165; if (y > [.4, .235, .165, .1, 0][k]) continue; const a = i * 2.4, l = .06 - i * .0014; b.rod([.008, y, .008], [Math.cos(a) * .03, y + .014, Math.sin(a) * .03], .0016, '#6f8a3a', dull).ball(Math.cos(a) * (.03 + l * .8), y + .02, Math.sin(a) * (.03 + l * .8), l, .0035, .024, GREEN[i % 4], { ...dull, ry: -a, rz: .25 }); } } },
  biscuit: { flat: true, steps: 1, draw(b) { b.cyl(0, 0, 0, .029, .009, '#c78a42', dull).cyl(0, .009, 0, .026, .0015, '#d9a35c', dull); for (let i = 0; i < 7; i++) b.ball(Math.cos(i * .9) * (i ? .016 : 0), .0105, Math.sin(i * .9) * (i ? .016 : 0), .0022, .001, .0022, '#8a5a26', dull); } },
  fish: { flat: true, steps: 4, draw(b, k) { const s = { m: M.paint, shade: .2 }; if (k < 1) b.ball(0, .014, -.075, .003, .022, .024, '#7d929c', s); if (k < 2) b.ball(0, .015, -.036, .011, .017, .032, '#93a9b3', s); if (k < 3) b.ball(0, .017, .004, .0155, .022, .036, '#a9bcc4', s).ball(0, .038, 0, .002, .009, .02, '#7d929c', s); if (k < 4) { b.ball(0, .016, .045, .0135, .018, .028, '#8fa4ae', s); for (const x of [-1, 1]) b.ball(x * .0115, .02, .056, .003, .0042, .0042, '#15181a', s); } } },
  fruit: { r: .017, tip: () => .11, steps: 4, draw(b, k) { const Y = '#e8c12f', at = a => [0, -.02 + Math.sin(a) * .2, .2 - Math.cos(a) * .2]; for (let i = -3; i < 1; i++) b.rod(at(i * .16), at((i + 1) * .16), .0165 - Math.max(0, -i - 1) * .003, Y, dull); b.rod(at(-.48), at(-.6), .006, '#6a5a24', dull); for (let i = 0; i < 3 - k; i++) b.rod(at(.16 + i * .17), at(.16 + (i + 1) * .17), .0145 - i * .0015, '#f4ecc9', dull); for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; blade(b, [Math.cos(a) * .015, .012, .004 + Math.sin(a) * .015], [Math.cos(a) * .06, .01, .004 + Math.sin(a) * .06], .055, .012, i % 2 ? '#e8c12f' : '#f1dc86'); } } },
  cane: { r: .03, tip: () => 0, steps: 1, draw(b) { for (let i = 0; i < 7; i++) { const a = i * 1.047, r = i === 6 ? 0 : .031, x = Math.cos(a) * r, z = Math.sin(a) * r, y = -.5 - any(i) * .06, l = 1.0 + any(i + 8) * .1, c = ['#8f9a4c', '#7c5a63', '#9aa655'][i % 3]; b.rod([x, y, z], [x * 1.25, y + l, z * 1.25], .0145, c, dull); for (let q = 1; q < 6; q++) b.cyl(x * (1 + q * .04), y + q * l / 6, z * (1 + q * .04), .0165, .008, '#d8cf9a', dull); for (let q = 0; q < 3; q++) blade(b, [x * 1.25, y + l, z * 1.25], [x * 3 + (any(i * 3 + q) - .5) * .5, y + l + .26, z * 3 + (any(i * 5 + q) - .5) * .5], .12, .011, GREEN[q]); } b.ring(0, -.2, 0, .047, .006, '#b9975a', { ...dull, rz: Math.PI / 2 }).ring(0, .26, 0, .05, .006, '#b9975a', { ...dull, rz: Math.PI / 2 }); } },
};
// What hangs from the mouth while it chews.
const REST = {
  grass: b => { for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, l = .07 + any(i) * .09; blade(b, [s * .02, 0, -.03 + any(i + 4) * .05], [s * (.05 + l), .01 + any(i + 3) * .03, -.02 + any(i + 7) * .09], .07 + any(i + 2) * .05, .005, GREEN[i % 5]); } },
  leaves: b => { for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; b.ball(s * .035, -.008, i * .008 - .01, .034, .003, .014, GREEN[i], { ...dull, rz: s * -.45, ry: i * .5 }); } },
};
export function item(food) { const F = DRAW[food], g = new THREE.Group(), steps = [...Array(F.steps)].map((_, k) => { const m = solid(`${food}${k}`, b => F.draw(b, k)); m.visible = !k; g.add(m); return m; }); return Object.assign(g, { F, at: 0, show(k) { steps.forEach((m, i) => { m.visible = i === k; }); this.at = k; } }); }

// How far apart they stand for it.
export const ROOM = { cow: 1.86, buffalo: 2.02, goat: 1.12, dog: .98, cat: .98, monkey: .92, elephant: 3.15 };
const GROUND = ['grass', 'leaves', 'cane'], BITES = { grass: 4, leaves: 4, fish: 4, fruit: 3 }, EVERY = { grass: .85, leaves: .62, fish: .75, fruit: .95 };
const a1 = v3(), a2 = v3(), a3 = v3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();

export class Meal {
  // walker: the player. beast: a Beast. low: the player kneels. arm: 0 right, 1 left. ground(x, z): height. bite(n), crumbs(x, y, z, colour), sound(name) are called as it goes.
  constructor(o) { Object.assign(this, o); this.t = 0; this.item = item(o.food); this.F = this.item.F; this.bites = 0; this.held = false; this.taken = false; this.over = false; this.pick = GROUND.includes(o.food) && (o.food === 'cane' || o.wild !== false); this.t1 = this.pick ? 1.35 : .95; this.anchor = null; this.wq = new THREE.Quaternion(); this.s = o.arm ? 1 : -1; if (o.food === 'cane') this.lay(this.spot(), .06, true); }
  way(out = a1) { return out.set(Math.sin(this.walker.h), 0, Math.cos(this.walker.h)); }
  // The place beside the player where the grass is pulled up.
  spot() { const w = this.walker, s = Math.sin(w.h), c = Math.cos(w.h), x = w.x + c * this.s * .4 + s * .34, z = w.z - s * this.s * .4 + c * .34; return v3(x, this.ground(x, z), z); }
  lay(p, up, flat) { this.scene.add(this.item); this.item.position.copy(p); this.item.position.y += up; this.item.rotation.set(flat ? Math.PI / 2 : 0, this.walker.h + (flat ? .5 : 0), 0, 'YXZ'); this.item.scale.setScalar(1); }
  take() { const h = this.walker.up.userData.hands[this.arm].w, s = this.s, { r, flat } = this.F; h.add(this.item); this.item.scale.setScalar(1); if (flat) { this.item.position.set(-s * .0135, -.05, 0); this.item.rotation.set(0, 0, s * Math.PI / 2); } else { this.item.position.set(-s * HOLD(r), WRIST - .305, 0); this.item.rotation.set(Math.PI / 2, 0, 0); } this.held = true; }
  crouched() { return this.low || this.pick && this.t < 1.0; }
  lean() { return this.pick ? soft(0, .45, this.t) * (1 - soft(.75, 1.15, this.t)) * .55 : 0; }
  // Moves the arm. Called when the figure has its pose for this frame.
  tick(dt) {
    const T = this.t += dt, { walker: w, beast: B, food, s, arm } = this, p = w.up, hips = p.userData.hips, D = this.way().clone(), u = T - this.t1, flat = this.F.flat; p.updateMatrixWorld(true); hips.getWorldQuaternion(q1).invert();
    const local = P => hips.worldToLocal(P), turn = V => V.applyQuaternion(q1), rest = v3(s * .13, .24, .3), pocket = v3(s * .2, -.03, .02), up = turn(v3(0, 1, 0));
    if (!this.held && !this.taken && T > (this.pick ? .68 : .42)) { if (this.pick && food !== 'cane') { const P = this.spot(); this.crumbs(P.x, P.y + .12, P.z, '#86a84c', 3); this.sound('rustle'); } this.take(); }
    if (u > -.15 && !this.taken && food !== 'fish') { if (food === 'cane' || food === 'fruit') B.out = .2; else B.offered = .25; }
    const M = B.mouth(a2); if (!this.anchor) this.anchor = M.clone(); this.anchor.lerp(M, 1 - Math.exp(-(B.nip > 0 ? 3 : 9) * dt));
    // Where the hand is wanted, and which way the food points.
    let goal = rest, axis = up.clone().addScaledVector(v3(0, 0, 1), .35), k = 0; const from = T < this.t1 ? this.pick ? local(this.spot().add(v3(0, .17, 0))) : pocket : null;
    if (from) { const g = this.pick ? .68 : .42, a = soft(0, g - .08, T) * (1 - soft(g + .08, this.t1, T)); goal = rest.clone().lerp(from, a); if (T < .3) k = 1 - T / .3; }
    else if (!this.taken) {
      const e = soft(0, .5, u), A = this.anchor; let to;
      if (food === 'grass' || food === 'leaves') { const ax = v3(0, .74, 0).addScaledVector(D, .67); to = A.clone().addScaledVector(ax, -this.F.tip(Math.min(3, this.item.at)) + .02); axis.lerp(turn(ax), e); }
      else if (food === 'biscuit') to = A.clone().add(v3(0, -.035, 0)).addScaledVector(D, -.015); else if (food === 'fish') { to = this.dish ??= this.plate(D); to = to.clone().add(v3(0, .06, 0)); }
      else if (food === 'cane') { to = A.clone().addScaledVector(D, -.1); axis.lerp(turn(v3(Math.cos(w.h) * s * .75, .6, -Math.sin(w.h) * s * .75)), e); } else { to = A.clone().addScaledVector(D, -.03).add(v3(0, -.05, 0)); axis.lerp(turn(v3(0, .95, 0).addScaledVector(D, .3)), e); }
      goal = rest.clone().lerp(local(to), e);
    } else { this.back = (this.back ?? 0) + dt; k = soft(.1, .6, this.back); goal = this.lastGoal ?? rest; }
    this.lastGoal = goal; const arms = p.userData.arms[arm], h = p.userData.hands[arm], keep = arms.a.quaternion.clone(), bent = arms.k.quaternion.clone();
    if (flat) { openHand(p, arm); lay(p, arm, [-s * .0145, -.05, 0], goal.toArray(), a3.set(s, 0, 0).addScaledVector(up, from ? .5 : 0).toArray()); } else if (this.held) grasp(p, arm, goal.toArray(), axis.normalize().toArray(), this.F.r); else { openHand(p, arm); reach(p, arm, goal.clone(), .3); h.w.quaternion.identity(); }
    if (k) { arms.a.quaternion.slerp(keep, k); arms.k.quaternion.slerp(bent, k); h.w.quaternion.slerp(q2.identity(), k); } h.w.quaternion.copy(this.wq.slerp(h.w.quaternion, 1 - Math.exp(-12 * dt)));
    this.eat(u, dt, D); return !this.over;
  }
  // Fish is put on the ground, right where the cat's mouth comes down.
  plate(D) { const o = this.at, x = o.x - D.x * .22, z = o.z - D.z * .22; return v3(x, this.ground(x, z), z); }
  bit(colour) { const B = this.beast, P = B.mouth(a2); B.nip = 1; this.sound('bite'); this.crumbs(P.x, P.y - .02, P.z, colour, 2); this.bite(++this.bites); if (REST[this.food]) B.chomp(solid(`${this.food}rest`, REST[this.food]), this.bites < BITES[this.food] ? 1.1 : this.food === 'grass' ? 5.5 : 2.4); }
  eat(u, dt, D) {
    const { food, beast: B } = this, n = this.bites, due = (from = .85) => u > from + n * EVERY[food] && n < BITES[food];
    if (food === 'grass' || food === 'leaves') { if (!this.taken && due()) { this.bit('#86a84c'); if (this.bites < BITES[food]) this.item.show(this.bites); else { if (food === 'grass') this.item.removeFromParent(); else this.item.show(4); this.taken = true; this.free(); B.chews = food === 'grass' ? 6 : 3; } } if (this.taken && this.back > .3 && food === 'leaves' && this.item.parent) this.item.removeFromParent(); if (this.taken && this.back > .7) this.over = true; return; }
    if (food === 'biscuit') { if (!this.taken && u > .8) { this.item.removeFromParent(); this.bit('#c78a42'); this.taken = true; B.chomp(item('biscuit').children[0], 1.1, .85); B.chews = 1.9; } if (this.taken) { if (this.bites < 3 && this.back > this.bites * .5) { this.bites++; const P = B.mouth(a2); this.crumbs(P.x, P.y - .03, P.z, '#c78a42', 2); this.sound('bite'); } if (this.back > 1.5) this.over = true; } return; }
    if (food === 'fish') { if (!this.taken && u > .75) { this.lay(this.dish, 0); this.item.rotation.set(0, this.walker.h + 1.2, 0); this.taken = true; } if (this.taken) { if (this.back > .25) B.dip = .3; if (this.back > 1.15 + n * EVERY.fish && n < 4) { this.bit('#c9d6dc'); this.item.show(this.bites); } if (this.bites >= 4 && this.back > 1.15 + 3 * EVERY.fish + .7) { this.item.removeFromParent(); B.chews = 1.5; this.over = true; } } return; }
    if (food === 'fruit') { if (!this.taken && u > .75) { this.taken = true; const b = B.bones.fcR; b.attach(this.item); this.goal = v3(0, -.045, .02); this.sound('rustle'); } if (this.taken) { B.eat = .3; this.settle(dt, this.goal, -.5); if (this.back > .9 + n * EVERY.fruit && n < 3) { this.bit('#f4ecc9'); this.item.show(this.bites); } if (this.bites >= 3 && this.back > .9 + 2 * EVERY.fruit + .8) { const P = this.item.getWorldPosition(v3()); P.addScaledVector(D, -.12); P.y = this.ground(P.x, P.z); this.lay(P, .012, true); this.over = true; this.peel = true; } } return; }
    if (food === 'cane') {
      if (!this.taken && u > 1.25) { this.taken = true; B.bones.k4.attach(this.item); this.sound('rustle'); } if (!this.taken) return; const q = this.back ??= 0; if (q < 1.25) { B.eat = .3; this.settle(dt, v3(0, -.16, .03), 1.57); } else { if (!this.inside) { this.inside = true; B.bones.head.attach(this.item); this.x0 = this.item.position.clone(); this.r0 = this.item.quaternion.clone(); this.bite(1); } const e = soft(1.25, 1.7, q), J = v3(0, -.42, .3); this.item.position.lerpVectors(this.x0, J, e); this.item.quaternion.copy(this.r0).slerp(q2.setFromEuler(new THREE.Euler(0, 0, 1.45)), e); this.item.scale.setScalar(1 - .97 * soft(1.8, 4.2, q)); B.chews = .3; if (q > 1.8 + this.bites * .55 && this.bites < 5) { this.bites++; this.sound('bite'); const P = this.item.getWorldPosition(v3()); this.crumbs(P.x, P.y, P.z, '#b9c08a', 2); } }
      if (q > 4.3) { this.item.removeFromParent(); this.over = true; }
    }
  }
  settle(dt, to, tilt) { const k = 1 - Math.exp(-9 * dt); this.item.position.lerp(to, k); this.item.quaternion.slerp(q2.setFromEuler(new THREE.Euler(tilt, 0, 0)), k); }
  free() { if (this.food === 'grass') openHand(this.walker.up, this.arm); this.held = false; }
  stop() { openHand(this.walker.up, this.arm); this.walker.up.userData.hands[this.arm].w.quaternion.identity(); if (this.peel) { const m = this.item; setTimeout(() => m.removeFromParent(), 9000); } else this.item.removeFromParent(); }
}

// ---- Things that go from hand to hand
const box = (b, w, h, d, c, band) => { b.round(0, 0, 0, w, h, d, .004, c, dull); if (band) b.box(0, -.001, 0, w + .002, h + .002, .014, band, dull).box(0, -.001, 0, .014, h + .002, d + .002, band, dull).ball(-.015, h + .006, 0, .017, .008, .009, band, dull).ball(.015, h + .006, 0, .017, .008, .009, band, dull); };
const bottle = (b, c, cap) => b.lathe(0, -.09, 0, [[0, 0], [.03, 0], [.031, .1], [.012, .145], [.012, .165]], c, { m: M.paint, shade: 0 }).cyl(0, .074, 0, .0135, .016, cap, dull).cyl(0, -.06, 0, .0315, .045, '#f3efe2', dull), leaf = (b, c) => { for (let i = 0; i < 5; i++) b.ball((any(i) - .5) * .07, .085 + any(i + 3) * .02, (any(i + 6) - .5) * .05, .026, .024, .026, c, dull); };
const sack = (b, c) => { b.lathe(0, -.07, 0, [[0, 0], [.05, .002], [.062, .05], [.058, .12], [.063, .15]], '#c8a97a', { ...dull, sz: .75 }); leaf(b, c); };
const note = c => b => { b.box(0, 0, 0, .066, .0012, .138, c, dull).box(0, .0013, 0, .05, .0004, .11, '#e9e3cf', dull).ball(0, .0016, .028, .014, .0006, .018, c, dull); };
const THINGS = {
  note50: note('#5f78ad'), note500: note('#7a5f9c'), note100: note('#c77b3a'),
  flowers(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? .045 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, y = .13 + any(i) * .035, c = ['#d6335c', '#f3b52e', '#f4efe6', '#e2688f'][i % 4]; b.rod([x * .2, -.12, z * .2], [x, y, z], .003, '#4f7d2e', dull); for (let k = 0; k < 6; k++) b.ball(x + Math.cos(k * 1.05) * .015, y + .006, z + Math.sin(k * 1.05) * .015, .011, .005, .008, c, { ...dull, ry: -k * 1.05 }); b.ball(x, y + .009, z, .007, .006, .007, '#e8a21e', dull); } b.lathe(0, -.12, 0, [[.012, 0], [.03, .1], [.068, .225]], '#f0e2cf', dull); },
  sweets: b => box(b, .15, .045, .11, '#c4281e', '#f0c352'), bracelet: b => box(b, .075, .035, .06, '#3a2a6a', '#f0c352'), present: b => box(b, .15, .11, .15, '#b3201a', '#f0c352'), cake: b => box(b, .15, .08, .13, '#f6efe4', '#e2688f'), parcel: b => box(b, .2, .11, .15, '#b98f5e', '#7a5c38'),
  book: b => { b.box(0, 0, 0, .13, .026, .18, '#f2ecdc', dull).box(0, .026, 0, .136, .004, .186, '#2f6a8a', dull).box(0, -.004, 0, .136, .004, .186, '#2f6a8a', dull).box(-.066, -.004, 0, .005, .034, .186, '#285a76', dull).box(.01, .03, .03, .07, .001, .05, '#f0c352', dull); },
  cloth: b => { for (let i = 0; i < 4; i++) b.round(0, i * .015, 0, .19 - i * .004, .016, .15, .006, ['#b3305a', '#c74a70', '#b3305a', '#e0b04a'][i], dull); }, paper: b => { b.round(0, 0, 0, .15, .016, .21, .005, '#e6e2d6', dull); for (let i = 0; i < 6; i++) b.box(0, .0162, -.07 + i * .026, .12, .0006, i ? .008 : .018, '#55524c', dull); },
  packet: b => { b.round(0, -.02, 0, .15, .055, .11, .018, '#ded8c4', dull); for (let i = 0; i < 5; i++) b.box(0, .0353, -.035 + i * .017, .1, .0005, .006, '#77726a', dull); b.box(0, -.021, 0, .152, .058, .006, '#d6503a', dull); }, bun: b => b.ball(0, .01, 0, .052, .035, .046, '#b8702a', dull).ball(0, .02, 0, .045, .028, .04, '#cf8d3e', dull),
  biscuit: b => box(b, .07, .05, .16, '#d9942b', '#a8321f'), soda: b => bottle(b, '#c9471f', '#e8e2d2'), juice: b => bottle(b, '#e0a52c', '#4f8a3a'), water: b => bottle(b, '#a9d3e6', '#2f7fc0'), syrup: b => bottle(b, '#6a3216', '#f3efe2'), balm: b => b.cyl(0, 0, 0, .025, .024, '#2f7d55', dull).cyl(0, .024, 0, .026, .01, '#f0c352', dull),
  fruit: b => sack(b, '#e08a2a'), veg: b => sack(b, '#5f9440'), tomato: b => sack(b, '#d2381f'), chilli: b => sack(b, '#c4281e'), pumpkin: b => b.ball(0, .02, 0, .1, .075, .1, '#d9822b', dull).rod([0, .09, 0], [.012, .12, 0], .01, '#5a7a34', dull),
  fish: b => { const s = { m: M.paint, shade: .2 }; b.ball(0, .02, 0, .024, .045, .11, '#9fb4be', s).ball(0, .02, -.13, .004, .045, .035, '#7d929c', s).ball(0, .062, -.01, .003, .018, .05, '#7d929c', s); for (const x of [-1, 1]) b.ball(x * .018, .03, .075, .005, .007, .007, '#15181a', s); }, compost: b => { b.round(0, -.05, 0, .2, .2, .13, .05, '#e9e4d4', dull).box(0, .04, .066, .11, .05, .001, '#4f8a3a', dull); },
};
Object.assign(THINGS, {
  bottle: b => b.lathe(0, -.09, 0, [[0, 0], [.03, 0], [.031, .1], [.012, .145], [.012, .165]], '#dcebef', { m: M.paint, shade: 0 }).cyl(0, .074, 0, .0135, .016, '#2f7fc0', dull),
  torch: b => { const s = { m: M.paint, shade: 0 }; b.rod([0, 0, -.1], [0, 0, .05], .0165, '#b3271f', s).rod([0, 0, -.108], [0, 0, -.098], .0175, '#c8ccd0', { m: M.chrome }).rod([0, 0, .048], [0, 0, .078], .0205, '#c8ccd0', { m: M.chrome }).rod([0, 0, .076], [0, 0, .115], .0275, '#23262b', s).rod([0, 0, .1145], [0, 0, .116], .024, '#e9e6d6', s).round(0, .0155, .012, .009, .006, .024, .002, '#f0c352', s); },
  cells: b => { const s = { m: M.paint, shade: 0 }; for (const x of [-.018, .018]) b.cyl(x, -.03, 0, .0165, .012, '#c8ccd0', { m: M.chrome }).cyl(x, -.018, 0, .0168, .034, '#23262b', s).cyl(x, .016, 0, .0168, .014, '#d9942b', s).cyl(x, .03, 0, .006, .005, '#c8ccd0', { m: M.chrome }); },
});
export const thing = k => solid(`thing${k}`, THINGS[k]);
const WIDE = ['sweets', 'present', 'cake', 'parcel', 'book', 'cloth', 'paper', 'packet', 'compost', 'pumpkin'];
export const thingFor = id => THINGS[id] ? id : id === 'okra' ? 'veg' : 'fish';
export class Pass {
  // from, to: figures. arm: the giver's hand. It comes out of the bag, is held out, taken, and put away.
  constructor(scene, thing, from, to, arm = 0, wait = 0) { Object.assign(this, { scene, from, to, arm, t: -wait, m: solid(`thing${thing}`, THINGS[thing]), lift: WIDE.includes(thing) ? .025 : .012 }); this.m.visible = false; scene.add(this.m); }
  move(p, i, target, k) { if (k <= 0) return this.hand(p, i); const { a, k: e } = p.userData.arms[i], q = a.quaternion.clone(), r = e.quaternion.clone(); p.updateMatrixWorld(true); const g = p.userData.hips.worldToLocal(target.clone()); reach(p, i, g, .32); a.quaternion.copy(q.slerp(a.quaternion.clone(), k)); e.quaternion.copy(r.slerp(e.quaternion.clone(), k)); return this.hand(p, i); }
  hand(p, i) { const { k } = p.userData.arms[i]; k.updateWorldMatrix(true, false); return k.localToWorld(v3(0, -.315, .02)); }
  tick(dt) {
    const t = this.t += dt; if (t < 0) return true; const { from, to, arm: i, m } = this, A = from.position, B = to.position, d = Math.hypot(B.x - A.x, B.z - A.z) || 1, dx = (B.x - A.x) / d, dz = (B.z - A.z) / d, s = i ? 1 : -1, far = d > 1.6, y = Math.max(A.y, B.y) + 1.06, half = far ? .56 : d / 2 - .02;
    const give = v3(A.x + dx * half + dz * s * .1, y, A.z + dz * half - dx * s * .1), take = far ? v3(B.x - dx * .56 + dz * s * .1, y, B.z - dz * .56 - dx * s * .1) : give, hip = p => p.localToWorld(v3((p === from ? s : -s) * .2, .95, .08));
    const out = soft(0, .22, t) * (1 - soft(1.05, 1.5, t)), g1 = t < .22 ? hip(from) : hip(from).lerp(give, soft(.22, .65, t)), g2 = take.clone().lerp(hip(to), soft(1.3, 1.8, t)), k2 = soft(.45, .85, t) * (1 - soft(1.75, 2.1, t));
    const h1 = this.move(from, i, g1, out), h2 = this.move(to, 1 - i, g2, k2), over = soft(.85, far ? 1.2 : 1.0, t); m.visible = t > .2 && t < 1.8; m.position.lerpVectors(h1, h2, over); m.position.y += this.lift + (far ? Math.sin(over * Math.PI) * .06 : 0); m.rotation.y = Math.atan2(dx, dz); m.scale.setScalar(1 - .75 * soft(1.62, 1.8, t)); return t < 2.1;
  }
  stop() { this.m.removeFromParent(); }
}
