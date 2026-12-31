// The second story: Mora's gang asks the village for money. Six parts, from the first threat to the lamps on the sea.
// The functions here belong to Story: "this" is the story. The words are in gangtext.js.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { SAY, NAMES, LINES } from './script.js';
import { WADIYA, COUNTER } from './town.js';
import { OFFICER, Patrol } from './patrol.js';
import { setDown, park } from './parking.js';
import { along } from './runner.js';
import { sfx } from './audio.js';
import { save, store } from './save.js';
import { oruwa } from './props.js';

const { sin, cos, hypot: hyp, atan2, PI, min, max, random } = Math, clamp = (v, a, b) => max(a, min(b, v)), v3 = (...a) => new THREE.Vector3(...a), E = PI / 2;
const DARK = { skin: 2, hair: '#0f0d0c', moustache: true, fine: true };
export const GANGSTERS = {
  mora: { ...DARK, top: '#17191e', bottom: '#22262d', beard: 'full', style: 'long', sleeves: true }, katuwa: { ...DARK, top: '#4a2f35', bottom: '#2b3542', beard: 'stubble', cap: '#23262b' }, walaha: { ...DARK, skin: 1, top: '#5a1f24', bottom: '#23262b', style: 'bald', beard: 'full' }, thug: { ...DARK, skin: 1, top: '#3b4a3e', bottom: '#3a3f46', beard: 'goatee', style: 'crop' },
  chuti: { skin: 1, top: '#b98a3a', bottom: '#3a3f46', hair: '#120f0d', style: 'short', age: 'young', fine: true }, chamma: { skin: 2, top: '#a08a66', bottom: '#4f5a4a', hair: '#9a958c', skirt: true, female: true, sash: '#4f5a4a', style: 'bun', fine: true },
  ishara: { ...OFFICER(1), female: true, style: 'bun', moustache: undefined, fine: true }, cop2: { ...OFFICER(2), fine: true },
};
export const GANG_SIZE = { walaha: 1.07, mora: 1.04, chamma: .93 };
const STATION = [-41.4, 16, 0], BOAT = [-104, 121.5, .5], SEA = 133.4, DEN = [98, 96];
const job = (n, who, post, after, pay, hour) => ({ id: `g${n}`, who, post, after, needs: n > 1 ? `g${n - 1}` : '', pay, hour, run: `gang${n}`, respect: 3, gang: true });
export const GANG = [job(1, 'mudalali', [...COUNTER, 2], 2, 900, 17.4), job(2, 'bandu', [-78.4, 104.5, .1], 4, 1200, 19.1), job(3, 'ishara', STATION, 5, 900, 9.6), job(4, 'achchi', [-39.6, 58.4, .3], 6, 1800, 17.9), job(5, 'chuti', [-9, 60.2, .1], 7, 1200, 14.5), job(6, 'ishara', STATION, 8, 6000, 18.9)];

// ---- things that belong to the scenes
const made = f => { const b = new Builder(M.plain); f(b); const m = new THREE.Mesh(b.geometry(), gloss); m.castShadow = true; return m; };
const crate = () => made(b => { for (const y of [.04, .2, .36]) for (const s of [-1, 1]) b.box(0, y, s * .2, .56, .1, .03, '#9a7248', { m: M.wood }).box(s * .27, y, 0, .03, .1, .42, '#8a6440', { m: M.wood }); b.box(0, .02, 0, .54, .03, .4, '#7a5638', { m: M.wood }); for (let k = 0; k < 6; k++) b.lathe(-.17 + (k % 3) * .17, .06, k > 2 ? .09 : -.09, [[.035, 0], [.035, .2], [.014, .28], [.014, .33]], ['#7a2a12', '#d9671f', '#3f7d4a'][k % 3]); });
const chair = () => made(b => { b.box(0, .42, 0, .44, .05, .42, '#7a5638', { m: M.wood }).box(0, .72, -.2, .42, .16, .03, '#7a5638', { m: M.wood }); for (const x of [-.19, .19]) { b.box(x, 0, .17, .04, .42, .04, '#5f4128', { m: M.wood }).box(x, 0, -.2, .04, .92, .04, '#5f4128', { m: M.wood }); } });
const slippers = () => made(b => { for (const s of [-1, 1]) b.at(s * .09, 0, s * .05, s * .3, () => { b.ball(0, .02, 0, .048, .014, .125, '#2b77a8').rod([0, .03, .06], [.035, .05, -.02], .007, '#1c1e22').rod([0, .03, .06], [-.035, .05, -.02], .007, '#1c1e22'); }); });
const pail = () => { const m = made(b => { b.lathe(0, 0, 0, [[0, 0], [.1, 0], [.14, .26], [.146, .27]], '#3b78b5').cyl(0, .22, 0, .128, .01, '#8fb6c4'); }), g = new THREE.Group(); m.position.set(0, -.68, .03); g.add(m); return g; };
const book = () => made(b => { b.box(0, 0, 0, .19, .03, .26, '#3a1518').box(.004, .004, 0, .18, .022, .25, '#efe6d0'); });
// Soft light as a picture that always faces the camera: a round one, or a tongue of fire.
const pictures = {}, glow = (r, c, o, fire) => {
  const t = pictures[+!!fire] ??= (() => { const e = document.createElement('canvas'), g = e.getContext('2d'); e.width = 64; e.height = 128; const spot = (x, y, r, ry, a) => { g.save(); g.translate(x, y); g.scale(r, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(.45, `rgba(255,255,255,${a * .5})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    if (!fire) spot(32, 64, 32, 64, 1); else for (let i = 0; i < 26; i++) { const k = i / 25; spot(32 + sin(k * 7) * 7 * k, 100 - k * 84, 27 * (1 - k) ** .8 + 3, 26 - k * 12, .34); } const m = new THREE.CanvasTexture(e); m.colorSpace = THREE.SRGBColorSpace; return m; })();
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: c, opacity: o, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending })); s.size = r; s.scale.set(r * 2, r * 2, 1); if (fire) s.center.set(.5, .2); return s;
};
// Tongues of fire along a boat. power: from 1 down to nothing.
function blaze() {
  const g = new THREE.Group(), all = []; for (let i = 0; i < 30; i++) { const f = glow(.5, i % 3 ? '#ff6a14' : '#ffc04a', i % 3 ? .8 : .7, true); f.userData = { x: (random() - .5) * .8, z: -2.1 + i / 29 * 4.2, s: .8 + random() * .8, q: random() * 6 }; g.add(f); all.push(f); }
  g.userData.burn = (t, k) => { g.visible = k > .02; for (const f of all) { const u = f.userData, c = (t * 1.5 * u.s + u.q) % 1, s = u.s * (.35 + .65 * k) * (1 - c * .6); f.position.set(u.x * (1 - c * .5) + sin(t * 5 + u.q) * .07, .5 + c * 1.1 * k, u.z); f.scale.set(s * (.95 + sin(t * 11 + u.q) * .12), s * (1.9 + sin(t * 8 + u.q * 2) * .35), 1); f.material.opacity = sin(min(1, c * 1.15) * PI) * .85; } }; return g;
}
const boatOf = (c, k) => { const b = new Builder(M.plain); b.at(0, 0, 0, 0, () => oruwa(b, c, k)); const m = new THREE.Mesh(b.geometry(), gloss); m.castShadow = true; return m; };
const charred = m => { const c = m.geometry.attributes.color; for (let i = 0; i < c.count; i++) { const k = .09 + (sin(i * 1.7) * .5 + .5) * .07; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k * .94, c.getZ(i) * k * .9); } c.needsUpdate = true; return m; };
// A small lamp of folded paper that floats.
const lamp = () => { const g = new THREE.Group(); g.add(made(b => { b.cyl(0, 0, 0, .16, .03, '#3f6b3a').box(0, .03, 0, .15, .02, .15, '#efe6d0'); }), glow(.09, '#ffe3a6', 1), glow(.42, '#ff9a3c', .5)); g.children[1].position.y = g.children[2].position.y = .12; return g; };

export const GANG_PARTS = {
  // ---- helpers
  prop(m, x, z, h = 0, y = 0) { m.position.set(x, this.town.height(x, z) + y, z); m.rotation.y = h; this.scene.add(m); this.props.push(m); return m; },
  each(f) { this.fx.push(f); return () => { const i = this.fx.indexOf(f); if (i >= 0) this.fx.splice(i, 1); }; },
  // Along the pavements from one place to another.
  trail(from, to) {
    const N = this.folk.nodes, near = ([x, z]) => N.reduce((p, n, i) => hyp(n.x - x, n.z - z) < hyp(N[p].x - x, N[p].z - z) ? i : p, 0), a = near(from), b = near(to), cost = new Map([[a, 0]]), by = new Map(), open = new Set([a]);
    while (open.size) { let n = null; for (const i of open) if (n == null || cost.get(i) < cost.get(n)) n = i; open.delete(n); if (n === b) break; for (const e of N[n].to) { const o = e.a === n ? e.b : e.a, c = cost.get(n) + hyp(N[o].x - N[n].x, N[o].z - N[n].z); if (c < (cost.get(o) ?? 1e9)) { cost.set(o, c); by.set(o, [n, e]); open.add(o); } } }
    let P = [to]; for (let n = b; n !== a && by.has(n);) { const [p, e] = by.get(n), l = e.b === n ? [...e.pts] : [...e.pts].reverse(); P = [...l, ...P]; n = p; } return P.filter((p, i) => !i || hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > .4);
  },
  // Somebody walks a way. When wait is set they stay near the player. Done when they are there.
  async lead(a, pts, top, { wait = 0, task = '' } = {}) {
    let i = 0; a.greets = false; const off = this.each(() => { const b = this.me.body, p = pts[i]; if (!p) return; if (wait && hyp(a.x - b.x, a.z - b.z) > wait) { a.stop(); a.face = atan2(b.x - a.x, b.z - a.z); a.rest = 'idle'; return; } a.face = null; a.go(...p, top); if (hyp(p[0] - a.x, p[1] - a.z) < .6) i++; });
    try { await this.wait(() => { const b = this.me.body, d = hyp(a.x - b.x, a.z - b.z); if (task) { this.aim(task, { x: a.x, z: a.z, r: 1.2, live: a }); this.hintSay = this.me.vehicle ? SAY.out : wait && d > wait ? SAY.behind : ''; } return i >= pts.length; }); } finally { off(); a.stop(); this.hintSay = ''; } if (task) this.aim('', null);
  },
  // A fight that belongs to the story. men: [who, x, z, h, strength, skill]. False when the player goes down.
  async brawl(men, text) {
    const S = this.streets, all = men.length; S.brawl = true; let down = false; this.life.mercy = () => { down = true; };
    const L = men.map(([k, x, z, h, hp, skill], i) => { const b = S.add(GANGSTERS[k], x, z, h, 'thug', 'fight', { brave: true }); b.a.p.scale.setScalar(GANG_SIZE[k] ?? 1); Object.assign(b, { max: hp, hp, skill, next: 1.1 + i * .9 }); return b; }), over = b => b.gone || b.beaten || ['cower', 'flee', 'limp', 'limpless', 'off'].includes(b.state);
    this.rough = L; let r; try { r = await this.wait2(() => { if (down) return 'down'; const on = L.filter(b => !over(b)), b = this.me.body; if (!on.length) return 'ok'; const q = on.reduce((p, n) => hyp(n.a.x - b.x, n.a.z - b.z) < hyp(p.a.x - b.x, p.a.z - b.z) ? n : p); this.aim(typeof text === 'string' ? text : text(all - on.length, all), { x: q.a.x, z: q.a.z, r: 1.3, live: q.a }); this.hintSay = this.me.vehicle ? SAY.out : ''; return null; }); } finally { S.brawl = false; this.life.mercy = null; this.hintSay = ''; }
    this.aim('', null); if (r === 'ok') { await this.pause(1.5); return true; } S.tumble(-sin(this.walker.h), -cos(this.walker.h), 4); await this.pause(1.6); save.health = max(save.health, 60); store(); this.why = SAY.floored; return false;
  },
  // Into the game at a place, with the people of the scene gone except those named.
  async out(x, z, h, keep = []) { this.clearSay(); await this.fade(true); for (const k in this.cast) if (!keep.includes(k)) this.dismiss(k); this.quick = false; this.toPlay(x, z, h); await this.fade(false); },
  ringed(rows, X, Z, r = 5.4) { return rows.map((k, i) => { const a = i / (rows.length - 1) * PI - E, q = r + (i % 2) * .8; return this.place(k, X + sin(a) * q, Z + 1.4 + cos(a) * q * .5, atan2(-sin(a), -.6)); }); },

  // ---- 1. The men who came at night
  async gang1(again) {
    const X = WADIYA.x, Z = 115; if (!again) {
      await this.chat_('cut1', 'mudalali', this.post('g1'), { go: false }); await this.fade(true); this.dismissAll();
      const m = this.place('mora', X - .1, Z - .3, 0), u = this.place('mudalali', X - .3, Z + 1.7, PI), k = this.place('katuwa', X + 1.5, Z - 1, -.2), w = this.place('walaha', X - 1.7, Z - 1.1, .2), h = this.place('hero', X - 4.6, Z + 3.4, 1.9), c = this.prop(crate(), X + 1.15, Z + 1.35, .3); k.rest = 'fold'; w.rest = 'hips'; u.rest = 'yield'; this.focus = { x: X, z: Z }; this.sideKey = null;
      sfx.sad(); this.fade(false); await this.shot([X + 4.6, .8, Z - 5.2], [X, 1.3, Z], { to: [X + 3.2, 1.15, Z - 4.2], fov: 44, time: 3.2 }); await this.talk('cut2', { to: 3, wide: 1 });
      // The crate goes flying
      if (!this.quick) { this.shot([X + 3.8, 1.2, Z + .1], [X + .9, .6, Z + 1], { to: [X + 3.4, 1.3, Z - .4], fov: 46, time: 2 }); m.face = .75; await this.pause(.35); m.play('kick'); await this.pause(.24); sfx.crash(); sfx.thud(); u.rest = 'cower'; let t = 0; const off = this.each(dt => { t += dt; if (t > .8) return off(); c.position.x += dt * 2.6; c.position.z += dt * 2.2; c.position.y = this.town.height(c.position.x, c.position.z) + max(0, sin(t / .8 * PI) * .5); c.rotation.z = -t * 3.9; c.rotation.y += dt * 2; }); await this.pause(1.2); }
      u.rest = 'cower'; h.put(X - 2.3, Z + 1.9, 2.4); h.go(X - .7, Z + 1.05, 2.6); this.shot([X + 2.5, 1.55, Z - .9], [X - .8, 1.3, Z + 1], { to: [X + 2.1, 1.5, Z - .7], fov: 44, time: 3 }); await this.talk('cut2', { from: 3, to: 4, wide: 'keep' }); h.put(X - .5, Z + 1.05, PI); h.face = PI; m.face = 0; this.sideKey = null; await this.talk('cut2', { from: 4, to: 6 });
      if (!this.quick) { this.shot([X - 3.3, 1.6, Z + .3], [X - .2, 1.3, Z + .5], { fov: 42, time: 1.6 }); m.play('shove'); await this.pause(.22); h.play('reel'); h.vz = 2.4; sfx.punch(.5); await this.pause(.9); } await this.talk('cut2', { from: 6 });
    } else await this.fade(true);
    await this.out(X - .3, Z + 1.2, PI, []); if (!await this.brawl([['katuwa', X + 1.4, Z - 2.4, 0, 44, .3], ['walaha', X - 1.6, Z - 2.8, 0, 58, .42]], SAY.beatThem)) return this.fail();
    await this.open('cut3', X, Z); this.unride(); const k = this.place('katuwa', X + 1.4, Z - 1.6, .2), w = this.place('walaha', X + 2.6, Z - 2.3, 0); this.place('mudalali', X - .3, Z + 1.7, PI); this.place('hero', X, Z + .4, PI); k.rest = 'limp'; this.fade(false); await this.talk('cut3', { to: 1, wide: 1 }); k.go(X + 12, Z - 3.6, 4.4); w.go(X + 13, Z - 4.4, 4.2); await this.shot([X - 2.6, 1.9, Z + 2.2], [X + 3, 1.1, Z - 2.4], { to: [X - 2.2, 1.8, Z + 1.8], look: [X + 9, 1, Z - 3.4], fov: 46, time: 2.2 });
    this.dismiss('katuwa'); this.dismiss('walaha'); const h = this.person('hero'); h.face = 0; this.sideKey = null; await this.talk('cut3', { from: 1 }); this.clearSay();
  },

  // ---- 2. The burning boat
  async gang2(again) {
    const [x, z, h] = BOAT, at = this.post('g2'); if (!again) { await this.chat_('fire1', 'bandu', at, { go: false }); await this.fade(true); } else await this.fade(true); this.dismissAll(); this.setHour(19.4); this.focus = { x, z };
    const boat = this.prop(boatOf('#2b6cb0', 2), x, z, h), fire = this.prop(blaze(), x, z, h); let power = 1, smoke = 0; this.each(dt => { fire.userData.burn(this.t, power); this.glow = power > .05 ? [x, 2.2, z, 13 * power * (1 + sin(this.t * 13) * .12)] : this.ember; if ((smoke -= dt) < 0 && power > .05) { smoke = .16; this.puffs.burst(x + sin(h) * (random() - .5) * 3, 1.9, z + cos(h) * (random() - .5) * 3, 1, '#2c2a2a', 1.1, 2.2); } });
    if (!again) {
      this.place('bandu', x + 3.6, z - 3.4, -.8); this.place('hero', x + 4.7, z - 4.2, -.8); const k = this.place('katuwa', x - 3, z - 2.6, -2), w = this.place('walaha', x - 4, z - 3.4, -2); this.fade(false); k.go(x - 16, z - 6, 4.6); w.go(x - 17, z - 7, 4.4); await this.shot([x + 7.6, 1.5, z - 6.2], [x, .9, z], { to: [x + 6.2, 1.8, z - 5.2], fov: 50, time: 3.4 }); this.dismiss('katuwa'); this.dismiss('walaha'); const b = this.person('bandu'); b.rest = 'head'; await this.talk('fire2', { wide: 1 });
    }
    await this.out(x + 3.4, z - 2.6, .4, ['bandu']); const B = this.place('bandu', x + 3.4, z - 3.8, -.8); B.rest = 'head'; const p = pail(), arm = this.walker.up.userData.arms[0].k, all = 4; this.props.push(p); this.timer = 100;
    const r = await this.before((async () => { for (let n = 0; n < all; n++) { const sx = x + 2 + (n % 2) * 3; await this.near(SAY.bucket(n, all), sx, SEA, 1.7); arm.add(p); sfx.splash(); await this.near(SAY.pour(n, all), x, z, 3.1); p.removeFromParent(); sfx.splash(); this.puffs.burst(x, 1.2, z, 7, '#e6ebee', 1.3, 1.4); power = [.74, .48, .22, 0][n]; } })()); p.removeFromParent(); if (r === 'late') { this.why = SAY.burnt; return this.fail(); }
    // What is left of it
    await this.open('fire3', x, z); this.unride(); charred(boat); this.ember = [x + 3.4, 2.9, z - 3.6, 4.5]; const b = this.place('bandu', x + 1.7, z - 1.4, -.9), y = this.place('hero', x + 2.7, z - 2.3, -.8); b.rest = 'crouch'; this.fade(false); sfx.sad(); await this.shot([x + 5.2, 2.2, z - 4.8], [x + .6, .7, z - .4], { to: [x + 4.2, 1.5, z - 3.8], fov: 46, time: 3.2 }); for (const i of [0, 1, 2]) { b.low = 1.12; if (i === 1) this.shot([x + 1.5, 1.35, z - 2.5], [x + 2.7, 1.45, z - 2.2], { fov: 40, time: 6 }); else this.shot([x + 1.9 + i * .15, 1.12, z + .5], [b.x, 1.0, b.z], { to: [x + 1.95, 1.1, z + .25], fov: 38, time: 7 }); const [k, l] = LINES.fire3[i]; await this.line(k === 'hero' ? y : b, k, l); } b.low = null; b.act = null; b.rest = 'idle'; y.face = atan2(b.x - y.x, b.z - y.z); await this.talk('fire3', { from: 3 });
    // Three days of work
    await this.fade(true); this.clearSay(); if (!this.quick) await this.card(SAY.days, 1.9); boat.removeFromParent(); this.ember = null; this.look(16.8); const neu = this.prop(boatOf('#d8762a', 1), x, z, h); void neu; this.ringed(['cook', 'sandun', 'achchi', 'siri', 'chaminda', 'mudalali', 'teacher', 'baas'], x + 1.6, z - 5.4, 3.6).forEach((a, i) => { a.face = atan2(x - a.x, z - a.z); a.rest = ['idle', 'fold', 'idle', 'idle', 'hips', 'idle', 'idle', 'hips'][i]; }); this.place('bandu', x + 2, z - 1.7, -2.6); this.place('siri', x + 1.1, z - 3.2, .3); this.place('achchi', x + 2.6, z - 3.4, .1); this.place('hero', x + 3.6, z - 2.2, -1.2); this.sideKey = null; this.fade(false);
    await this.shot([x + 6.6, 2.9, z + 3.8], [x + .8, .9, z - 1.6], { to: [x + 5.6, 2.1, z + 2.8], fov: 52, time: 3.6 }); await this.talk('fire4', { wide: 1 }); for (const k in this.cast) if (k !== 'achchi') { const a = this.cast[k]; a.play('joy', { loop: true }); a.act.t = random() * .4; } sfx.cheer(.7); await this.shot([x + 6, 1.7, z + 2.4], [x + 1.6, 1.1, z - 2], { to: [x + 5.2, 2.6, z + 3.4], fov: 50, time: 3 }); this.clearSay();
  },
  // On foot to a place.
  async near(text, x, z, r) { await this.wait(() => { const b = this.me.body, d = hyp(b.x - x, b.z - z); this.aim(text, { x, z, r }); this.hintSay = this.me.vehicle && d < 14 ? SAY.out : ''; return !this.me.vehicle && d < r; }); this.hintSay = ''; this.aim('', null); },

  // ---- 3. The round with Inspector Ishara
  async gang3(again) {
    const at = STATION, A = [-20, 15.6], B = [8.4, 15.6]; if (!again) {
      await this.chat_('beat1', 'ishara', at); this.badge(); const I = this.person('ishara'); this.place('cook', -17.6, 14.9, -E); this.talkOver('beat2', 3); this.preload('beat3'); await this.lead(I, this.trail(at, A), 1.75, { wait: 8, task: SAY.patrol }); await this.wait(() => !this.chat.length && hyp(this.me.body.x - I.x, this.me.body.z - I.z) < 7);
      await this.open('beat3', ...A); this.unride(); this.badge(); this.place('ishara', -19.2, 15.3, E); this.place('cook', -17.6, 15.1, -E); this.place('hero', -19, 16.4, 1.9); this.fade(false); await this.talk('beat3', { wide: 1 }); await this.close(-19.4, 16.6, E); this.place('baas', B[0] + 1.7, B[1] - .3, -E); await this.lead(I, this.trail(A, B), 1.9, { wait: 8, task: SAY.patrol }); await this.wait(() => hyp(this.me.body.x - I.x, this.me.body.z - I.z) < 7);
      await this.open('beat4', ...B); this.unride(); this.dismiss('cook'); this.badge(); this.place('ishara', B[0], B[1], E); this.place('baas', B[0] + 1.7, B[1] - .3, -E); this.place('hero', B[0] + .3, B[1] + 1.1, 1.9); this.place('chuti', 15.6, 17.4, 2); this.fade(false); await this.talk('beat4', { wide: 1 });
    }
    await this.out(9.4, 16.4, E, ['baas']); const c = this.place('chuti', 16, 16.6, .4), way = [...this.trail([16.1, 16.1], [27.9, 27.9]), ...this.trail([27.9, 27.9], [27.9, 60.1]), ...this.trail([27.9, 60.1], [60.1, 60.1]), ...this.trail([60.1, 60.1], [60.1, 27.9]), ...this.trail([60.1, 27.9], [27.9, 27.9])]; let i = 0, far = 0; const t0 = this.t, off = this.each(() => { const p = way[i % way.length], T = this.t - t0; c.face = null; c.go(...p, T < 2 ? 3.4 : T < 16 ? 4.3 : 3.5); if (hyp(p[0] - c.x, p[1] - c.z) < .8) i++; });
    let r; try { r = await this.wait2(() => { const b = this.me.body, d = hyp(c.x - b.x, c.z - b.z); this.aim(SAY.boy, { x: c.x, z: c.z, r: 1.3, live: c }); this.hintSay = this.me.vehicle && d < 12 ? SAY.out : ''; far = d > 48 ? far + this.dt : 0; return !this.me.vehicle && d < 1.5 ? 'ok' : far > 4 ? 'lost' : null; }); } finally { off(); this.hintSay = ''; } this.aim('', null); if (r !== 'ok') { this.why = SAY.lostHim; return this.fail(); }
    const x = c.x, z = c.z, h = c.h; await this.open('beat5', x, z); this.unride(); this.dismissAll(); const q = this.place('chuti', x, z, h + PI); q.rest = 'yield'; this.badge(this.place('ishara', x - sin(h) * 1.5 + cos(h) * .7, z - cos(h) * 1.5 - sin(h) * .7, h)); this.place('hero', x - sin(h) * 1.5 - cos(h) * .7, z - cos(h) * 1.5 + sin(h) * .7, h); this.fade(false); sfx.sad(); await this.talk('beat5', { wide: 1 }); q.go(x + sin(h) * 14, z + cos(h) * 14, 2); await this.hold(1.6); this.clearSay();
  },
  badge(a = this.cast.ishara) { if (a) this.streets.law.belt(a.p); },

  // ---- 4. Where is Uncle Siri?
  async gang4(again) {
    const at = this.post('g4'), [ax, az, ah] = at, [X, Z] = DEN; if (!again) {
      const S = sin(ah), C = cos(ah), px = ax + S * .8, pz = az + C * .8; await this.open('gone1', ax, az); this.unride(); const A = this.place('achchi', ax, az, ah), h = this.place('hero', ax + S * 1.55 + C * .35, az + C * 1.55 - S * .35, ah + PI); this.prop(slippers(), px, pz, .4); sfx.sad(); this.fade(false); await this.talk('gone1', { to: 1 }); { const y = this.town.height(px, pz); this.shot([px + C * .75 + S * .5, y + .75, pz - S * .75 + C * .5], [px, y + .03, pz], { to: [px + C * .6 + S * .4, y + .62, pz - S * .6 + C * .4], fov: 40, time: 6, own: true }); } A.rest = 'sad'; await this.talk('gone1', { from: 1, to: 2, wide: 'keep' }); await this.talk('gone1', { from: 2, wide: 1 }); h.put(h.x + S * .5, h.z + C * .5, ah + .35); h.face = ah + .35; const from = d => [h.x + S * d + C * .5, h.y + 1.6, h.z + C * d - S * .5]; if (!this.quick) { sfx.ring(); await this.shot(from(1.9), [h.x, h.y + 1.42, h.z], { to: from(1.6), fov: 38, time: 1.7 }); }
      // Only the voice on the telephone
      h.play('phone', { hold: true }); this.shot(from(1.6), [h.x, h.y + 1.45, h.z], { to: from(1.05), fov: 38, end: 34, time: 14 }); await this.voiceOver('gone2', 0, 3); h.act = null; h.put(ax + S * 1.55 + C * .35, az + C * 1.55 - S * .35, ah + PI); await this.talk('gone2', { from: 3 }); await this.fade(true);
    } else await this.fade(true); this.dismissAll(); const t = this.lend(6, null, [ax + 2, 63.8, E]); this.quick = false; this.toPlay(ax + .8, az + 2, .2); await this.fade(false); this.timer = 115;
    const r = await this.before((async () => { await this.anyRide(SAY.ride, t); await this.reach(SAY.tower, 104.6, 107.6, { r: 9 }); })()); if (r === 'late') { this.why = SAY.tooLate; return this.fail(); }
    const seat = () => { const c = this.prop(chair(), X, Z, .5), s = this.place('siri', X, Z, .5); s.floor = s.y = this.town.height(X, Z) + .57; s.sits = true; s.low = 1.25; const rope = new THREE.Mesh(new THREE.TorusGeometry(.2, .018, 6, 18).rotateX(E), gloss); rope.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(rope.geometry.attributes.position.count * 3).map((_, i) => [.5, .36, .2][i % 3]), 3)); rope.geometry.setAttribute('m', new THREE.Float32BufferAttribute(new Float32Array(rope.geometry.attributes.position.count).fill(M.matte ?? 0), 1)); rope.scale.set(1.12, 1, .82); for (const y of [.16, .26]) { const o = rope.clone(); o.position.y = y; s.p.userData.torso.add(o); this.props.push(o); } return [c, s]; };
    await this.open('gone3', X, Z); this.unride(); this.look(18.3); setDown(t, this.fleet, 100, 108, E); const [, s] = seat(), k = this.place('katuwa', X + 1.4, Z + .5, .5), w = this.place('walaha', X - 1.3, Z + 1, .6), g = this.place('thug', X + .4, Z - 1.4, .5), c = this.place('chuti', X + 2.4, Z - .7, .1), h = this.place('hero', X + 3.6, Z + 5.4, -2.5); k.rest = 'fold'; w.rest = 'hips'; g.rest = 'fold'; c.rest = 'idle'; this.fade(false); await this.shot([X - 3.4, 1.3, Z + 6.4], [X + .6, 1, Z], { to: [X - 2.2, 1.35, Z + 4.8], fov: 48, time: 3.4 }); h.go(X + 1.8, Z + 3.2, 3); await this.talk('gone3', { wide: 1 }); s.rest = 'sit'; c.go(X + 14, Z - 5, 4.2); await this.shot([X + 5, 1.8, Z + 3.4], [X + 3, 1.1, Z - .8], { look: [X + 9, 1, Z - 3], fov: 44, time: 1.8 });
    this.clearSay(); await this.fade(true); for (const q of ['katuwa', 'walaha', 'thug', 'chuti']) this.dismiss(q); this.quick = false; this.toPlay(X + 2, Z + 3.6, -2.6); await this.fade(false); s.rest = 'sit';
    if (!await this.brawl([['katuwa', X + 2, Z + .2, .5, 46, .36], ['walaha', X - 1.6, Z + 1.6, .8, 60, .45], ['thug', X + 3.6, Z - .8, .2, 50, .5]], SAY.beatThem)) return this.fail();
    await this.open('gone4', X, Z); this.unride(); this.dismissAll(); for (const p of this.props.splice(0)) p.removeFromParent(); this.prop(chair(), X - .9, Z - .5, 1.4); const S = this.place('siri', X, Z, .6), H = this.place('hero', X + .55, Z + .8, .6 + PI); S.play('hug', { hold: true }); H.play('hug', { hold: true }); H.put(X + .3, Z + .43, .6 + PI); H.face = .6 + PI; S.play('hug', { hold: true }); H.play('hug', { hold: true }); this.fade(false); sfx.sad(); await this.shot([X + 3.6, 1.7, Z + .2], [X + .2, 1.25, Z + .3], { to: [X + 2.7, 1.6, Z - .3], fov: 40, time: 3.6 }); S.act = H.act = null; H.put(X + .85, Z + 1.24, .6 + PI); this.sideKey = null; await this.talk('gone4'); this.clearSay();
  },
  // Lines of somebody who is not in the picture, and the answers.
  async voiceOver(key, from, to) { for (const [k, l] of LINES[key].slice(from, to)) await this.line(k === 'hero' ? this.person('hero') : {}, k, l); },

  // ---- 5. Chooti's mother
  async gang5(again) {
    const at = this.post('g5'), [ax, az] = at, MX = -88, MZ = -28.4; if (!again) {
      await this.chat_('son1', 'chuti', at, { go: false, sit: [() => { this.person('chuti').rest = 'sad'; }] }); const go = await this.choice(SAY.askHelp, { yes: SAY.goNow, no: SAY.whyTrust, stay: .85 }); if (go) this.streets.law.karma(2); else { this.quick = false; this.person('hero').act = null; this.sideKey = null; await this.talk('son2', { wide: 1 }); } await this.fade(true);
    } else await this.fade(true); this.dismissAll(); this.clearSay(); const t = this.lend(6, null, [ax + 4, 63.8, E]); this.quick = false; this.toPlay(ax + 1, az + 2, .4); this.load('chuti', t, .26); await this.fade(false); await this.mount(SAY.tuk, t); this.timer = 150; const mum = this.place('chamma', MX, MZ, 0); mum.rest = 'limp';
    const r = await this.before((async () => { await this.reach(SAY.mother, MX, -24.6, { v: t, ride: SAY.tuk, r: 5.2 }); const left = this.timer; this.timer = null; await this.open('son3', MX, MZ); this.unride(); this.unload(); setDown(t, this.fleet, MX + 4, -24.6, E); const m = this.place('chamma', MX, MZ, .3); m.rest = 'sad'; this.place('chuti', MX - .9, MZ + 1, 2.2); this.place('hero', MX + .8, MZ + 1.3, -2.6); this.fade(false); await this.talk('son3', { wide: 1 }); this.clearSay(); await this.fade(true); this.dismissAll(); this.quick = false; this.toPlay(MX + 1.6, MZ + 1.6, .6); this.load('chuti', t, .26); this.load('chamma', t, -.26); await this.fade(false); this.timer = max(75, left); await this.mount(SAY.tuk, t); await this.reach(SAY.ward, 88, -66, { v: t, ride: SAY.tuk, r: 7 }); })()); if (r === 'late') { this.why = SAY.tooLate; return this.fail(); }
    const X = 88, Z = -87.4; await this.open('son4', X, Z); this.unride(); this.unload(); this.place('doctor', X - 1.1, Z - 1, .5); const c = this.place('chuti', X + .2, Z + .3, -2.4), h = this.place('hero', X + 1.3, Z - .8, -1.4); this.fade(false); await this.shot([X - .6, 1.75, Z - 4.6], [X + .1, 1.25, Z - .2], { to: [X - .3, 1.65, Z - 3.8], fov: 50, time: 2.6 }); await this.talk('son4', { to: 1, wide: 1 }); c.face = atan2(h.x - c.x, h.z - c.z); if (!this.quick) { c.play('sad'); await this.pause(.8); } this.sideKey = null; await this.talk('son4', { from: 1, to: 2 }); const B = book(); B.position.set(0, -.4, .06); c.p.userData.arms[0].k.add(B); this.props.push(B); c.rest = 'talk'; await this.talk('son4', { from: 2, to: 3 }); B.removeFromParent(); h.p.userData.arms[0].k.add(B); sfx.board(); await this.talk('son4', { from: 3 }); B.removeFromParent(); this.clearSay();
  },

  // ---- 6. Mora's last night
  async gang6(again) {
    const at = this.post('g6'), X = WADIYA.x, Z = 115.4; if (this.stage6 !== 'fight') {
      if (!again) { await this.chat_('last1', 'ishara', at, { go: false }); this.badge(); } await this.fade(true); this.dismissAll(); this.quietRoads(true); const k = this.lend(1, null, [-38, 19, E]), R = this.hire('car', ['#101114', 'saloon'], 'mora', along([[-6, 22], [66, 22], [66, 66], [22, 66], [22, 110], [-22, 110], [-22, 66], [-66, 66], [-66, 22], [-6, 22]], { loop: true }), 14); this.quick = false; this.toPlay(-39.4, 17.6, E); await this.fade(false);
      const cops = [new Patrol(this.scene, this.world, 'police').put(-60, 19.6, E)]; this.squad = cops; for (const p of cops) this.fleet.push(p.v); this.each(dt => { if (this.state() !== 'play') return; for (const p of cops) { p.tick(dt, R.v, { top: R.go ? 12.5 : 0, halt: !R.go, near: 12 }); p.wail(this.me.body); } });
      await this.mount(SAY.bike, k); R.go = true; const t0 = this.t; let held = 0, far = 0; const r = await this.wait2(() => { const b = this.me.body, d = hyp(R.v.x - b.x, R.v.z - b.z); R.top = max(9.2, 14 - (this.t - t0) * .06) + (d > 70 ? -3 : 0); held = d < 11 ? held + this.dt : max(0, held - this.dt * .3); far = d > 140 ? far + this.dt : 0; this.aim(d < 16 ? SAY.hold : SAY.mora, { x: R.v.x, z: R.v.z, r: 2, live: R.v }); this.tally(held / 4); return held > 4 ? 'ok' : far > 8 ? 'lost' : null; }); this.tallyOff(); this.aim('', null); if (r !== 'ok') { this.why = SAY.lostHim; return this.fail(); }
      // His car ends in front of the hut
      sfx.skid?.(1); sfx.crash(); this.stage6 = 'fight'; await this.open('last2', X, Z); this.unride(); this.squadOff(); for (const q of [...this.runners]) this.gone(q); this.setHour(19.6);
    } else await this.fade(true); this.dismissAll(); this.quietRoads(true); if (!this.wreck) { this.wreck = this.hire('car', ['#101114', 'saloon'], 'mora', along([[X - 30, 110], [X, 110]]), 0); this.wreck.empty(); } this.wreck.v.reset(X - 7.4, 113.6, 1.1);
    if (!again || this.first6 !== true) { this.first6 = true; this.focus = { x: X, z: Z }; this.place('mora', X - 1, Z - .6, .9); this.place('hero', X + .7, Z + .7, -2.3); this.glow = [X + 1.8, 2.7, Z - .7, 8]; this.quick = false; this.toFilm(); this.fade(false); await this.shot([X + 3.8, .75, Z - 4.6], [X - .2, 1.25, Z + .1], { to: [X + 2.9, 1.05, Z - 3.4], fov: 44, time: 3 }); await this.talk('last2', { wide: 1 }); }
    this.glow = [X, 3.4, Z - 2, 9]; await this.out(X + .8, Z + .9, -2.3); if (!await this.brawl([['mora', X - 1.4, Z - 1.2, .8, 125, .82]], SAY.boss)) return this.fail(); this.stage6 = null; this.first6 = false;
    // The village stands there, and nobody steps back
    await this.open('last3', X, Z); this.unride(); const m = this.place('mora', X, Z - 1, .1); m.play('kneel', { hold: true }); m.low = 1.04; this.place('hero', X + 1.5, Z + .3, -2.2); this.place('mudalali', X - .5, Z + 1.3, PI); this.place('siri', X - 1.7, Z + .9, 2.4); this.badge(this.place('ishara', X + 1.2, Z - 2, -.9)); this.streets.law.belt(this.place('cop2', X - 1.3, Z - 2.1, .9).p); const row = this.ringed(['wickrama', 'sandun', 'cook', 'bandu', 'chaminda', 'dilini', 'kasun', 'teacher', 'achchi', 'baas', 'ranga', 'chuti'], X, Z); row.forEach((a, i) => { a.rest = ['fold', 'idle', 'hips'][i % 3]; });
    this.cop = new Patrol(this.scene, this.world, 'police'); this.cop.put(X + 6.8, 112.4, -E); this.fade(false); await this.shot([X + .4, .7, Z - 5.6], [X, 1.3, Z + 2], { to: [X + 1, 1.8, Z - 7.2], fov: 52, time: 4.2 }); await this.talk('last3', { wide: 1 });
    if (!this.quick) { m.act = null; m.play('getup'); await this.pause(.7); m.act = null; m.rest = 'yield'; const I = this.person('ishara'), C = this.person('cop2'); m.go(X + 5.4, Z - 2.2, 1.25); I.go(X + 6, Z - 1.2, 1.3); C.go(X + 4.4, Z - 2.9, 1.25); for (const a of row) a.face = atan2(X + 5 - a.x, Z - 2 - a.z); await this.shot([X - 3.4, 1.7, Z - 4.4], [X + 2, 1.2, Z - 1.4], { to: [X - 2.8, 2, Z - 5], look: [X + 5, 1.2, Z - 1.8], fov: 46, time: 4 }); sfx.door(); }
    // Lamps on the water
    await this.fade(true); this.clearSay(); if (!this.quick) await this.card(SAY.night, 1.6); this.cop.gone(); this.cop = null; this.dismissAll(); this.look(20.4); const lx = X + 11, lz = 135.4, lamps = Array.from({ length: 15 }, (_, i) => { const l = this.prop(lamp(), lx - 5 + (i * 2.63) % 10, lz + 4.2 + (i * 1.37) % 6); l.userData = { x: l.position.x, z: l.position.z, q: i * 1.9 }; return l; }); let T = 0; this.glow = [lx, 1.6, lz + 1.6, 5]; this.each(dt => { T += dt; for (const l of lamps) { const u = l.userData; l.position.set(u.x + sin(T * .5 + u.q) * .12, .1 + sin(T * 1.3 + u.q) * .035, u.z + T * .24); } });
    this.focus = { x: lx, z: lz }; const people = [['siri', -.9, 0], ['hero', 0, .1], ['ishara', 1, 0], ['mudalali', -2, -.3], ['achchi', -1.5, -1.2], ['bandu', 2.1, -.3], ['chuti', 1.6, -1.3], ['chamma', 2.5, -1.4], ['sandun', -2.8, -1]]; for (const [k, dx, dz] of people) this.place(k, lx + dx, lz + dz, 0).rest = 'idle'; this.badge(); this.sideKey = null; this.fade(false);
    await this.shot([lx + 2.6, 2.3, lz - 5.4], [lx, 1, lz + 4], { to: [lx + 1.6, 2.6, lz - 4.6], fov: 50, time: 4.4 }); for (const [i, [a, p, l]] of [['ishara', 1], ['siri', 1], ['hero', 1], ['siri', 1]].map(([k]) => [this.person(k)]).entries()) { void p; void l; if (this.quick) break; this.shot([a.x + (i % 2 ? -1 : 1) * .9, 1.6, a.z + 1.75], [a.x, 1.45, a.z], { to: [a.x + (i % 2 ? -1 : 1) * .7, 1.58, a.z + 1.5], fov: 38, time: 6, own: false }); const [k, w] = LINES.last4[i]; await this.line(a, k, w); }
    this.clearSay(); await this.shot([lx + .2, 1.9, lz - 2.8], [lx, .9, lz + 5], { to: [lx + .4, 5.6, lz - 7], look: [lx, .4, lz + 11], fov: 52, time: 6.5 }); this.glow = null;
  },
  squadOff() { for (const p of this.squad ?? []) { p.gone(); const i = this.fleet.indexOf(p.v); if (i >= 0) this.fleet.splice(i, 1); } this.squad = null; },
};
void NAMES; void clamp; void v3; void park;
