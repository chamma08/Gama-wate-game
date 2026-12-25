// The bag: food, water and medicine to carry along, a torch with batteries, and the panel that shows it all.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { BAG, SHOP as S, PALS, FARM, FISHING, NEEDS, rupees } from './text.js';
import { save, store } from './save.js';
import { reach } from './models.js';
import { thing, item } from './feeding.js';
import { onLang } from './lang.js';
import { acct } from './ledger.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
// price, food, health, water
export const ITEM = { biscuit: [60, 12], soda: [90, 6, 0, 45], bun: [70, 20], cake: [120, 28, 3], water: [70, 0, 0, 70], packet: [150, 60, 5, 5], juice: [80, 10, 6, 50], kottu: [220, 85], cheese: [300, 100, 4], fruit: [90, 18, 12, 18], syrup: [120, 0, 40], balm: [60, 0, 15] };
export const GEAR = { torch: 450, cells: 80 }, ROOM = 20, LIGHT = 420; // seconds of light in one pair of batteries
const HOW = { water: 'sip', soda: 'sip', juice: 'sip', syrup: 'sip', bun: 'eat', biscuit: 'eat', cake: 'eat', packet: 'eat', fruit: 'eat', balm: 'rub' }, ORDER = [...Object.keys(HOW), 'bottle', 'torch', 'cells'], BEST = { food: ['packet', 'cake', 'bun', 'fruit', 'biscuit', 'juice', 'soda'], water: ['water', 'juice', 'soda', 'fruit'] };
export const keeps = k => ORDER.includes(k);
const name = k => BAG.names[k] ?? S.goods[k];

// ---- eating and drinking on foot
const TIME = { eat: 4.5, sip: 3.6, rub: 2.6 }, HIP = new THREE.Vector3(-.21, -.02, .1), CHEST = new THREE.Vector3(-.13, .33, .3), PLATE = new THREE.Vector3(.07, .27, .3), at = new THREE.Vector3(), to = new THREE.Vector3(), BITES = [1.05, 2.05, 3.05];
const morsel = k => { const b = new Builder(M.matte), d = { m: M.matte, shade: 0 }; if (k === 'cake') b.round(0, 0, 0, .034, .026, .03, .004, '#7a4a28', d).box(0, .026, 0, .034, .006, .03, '#f6efe4', d); else b.ball(0, 0, 0, .02, .016, .02, '#f6f1e2', d).ball(.008, .01, .006, .008, .006, .008, '#c9772a', d); return b.mesh({ material: gloss }); };
export const lastsFor = kind => TIME[kind] ?? 0;
export function dine(c, p) {
  const H = p.userData.hips, t = c.t, end = TIME[c.kind], k = c.thing, two = c.kind === 'rub' || ['packet', 'cake', 'biscuit'].includes(k), put = (i, v) => reach(p, i, v, .33);
  if (!c.m) { c.m = k === 'fruit' ? item('fruit') : thing(k); H.add(c.m); if (two && c.kind === 'eat') { c.bit = k === 'biscuit' ? item('biscuit') : morsel(k); H.add(c.bit); } c.clean = () => { c.m.removeFromParent(); c.bit?.removeFromParent(); }; }
  const near = soft((t - .1) / .5) * (1 - soft((t - end + .55) / .45)); c.m.visible = t > .3 && t < end - .2; let head = 0;
  if (c.kind === 'sip') {
    const up = soft((t - .75) / .5) * (1 - soft((t - end + 1.1) / .45)), tip = -1.35 * soft((t - 1.05) / .45) * up; at.set(0, .675 - .085 * Math.cos(tip), .16 - .085 * Math.sin(tip)); at.lerpVectors(to.lerpVectors(HIP, CHEST, near), at, up); c.m.position.copy(at); c.m.rotation.set(tip, 0, 0); at.x -= .045; at.y -= .02; put(0, at); head = -.16 * up * soft((t - 1.1) / .4);
    BITES.slice(0, 2).forEach((b, i) => { if (t > b + .3 && c.n !== i + 1 && (c.n ?? 0) < i + 1) { c.n = i + 1; sfx.sip(); } });
  } else if (c.kind === 'rub') { const a = soft((t - .5) / .4) * (1 - soft((t - end + .7) / .4)); c.m.position.copy(PLATE).multiplyScalar(near); put(1, at.copy(PLATE).setX(.11).setY(.24)); put(0, at.lerpVectors(to.lerpVectors(HIP, CHEST, near), new THREE.Vector3(-.1, .75 + Math.sin(t * 11) * .013, .1 + Math.cos(t * 11) * .013), a)); if (!c.n && t > .9) { c.n = 1; sfx.swish(); } } else {
    let up = 0, n = 0; for (const b of BITES) { up = Math.max(up, soft((t - b + .42) / .36) * (1 - soft((t - b - .1) / .34))); if (t > b) n++; } if (n > (c.n ?? 0)) { c.n = n; sfx.bite(); } head = .06 * up;
    if (two) { c.m.position.lerpVectors(HIP, PLATE, near); c.m.position.x = .07 * near; c.m.rotation.set(0, 0, 0); if (n > 2 && t > 3.5) c.m.visible = false; put(1, at.copy(PLATE).setX(.12).setY(.245)); to.set(-.02, .33, .29); at.set(-.01, .665, .17); to.lerp(at, up); c.bit.position.copy(to); c.bit.visible = near > .9 && up > .12 && !BITES.some(b => t > b && t < b + .5); at.copy(to); at.x -= .03; at.y -= .035; put(0, at.lerpVectors(HIP, at.clone(), near)); }
    else { to.set(0, k === 'fruit' ? .6 : .655, .2); at.lerpVectors(at.lerpVectors(HIP, CHEST, near), to, up); c.m.position.copy(at); c.m.rotation.set(k === 'fruit' ? -.35 * up : 0, 0, 0); if (k === 'fruit') c.m.show(Math.min(3, n)); else c.m.scale.setScalar([1, .82, .62, .3][n]); if (n > 2) c.m.visible = false; at.x -= .035; at.y -= .025; put(0, at); }
  }
  p.userData.torso.rotation.x += head;
}

// ---- the torch
const HAND = new THREE.Vector3(.17, .19, .28);
function torchLight() {
  const g = new THREE.Group(), m = thing('torch'), lens = new THREE.Mesh(new THREE.CircleGeometry(.024, 18), new THREE.MeshBasicMaterial({ color: '#fff4d2', fog: false })); lens.position.z = .1165;
  // A faint shaft of light that thins out.
  const L = 5.5, c = new THREE.CylinderGeometry(1.35, .024, L, 28, 6, true).rotateX(Math.PI / 2).translate(0, 0, L / 2 + .118), z = c.attributes.position, a = new Float32Array(z.count * 3); for (let i = 0; i < z.count; i++) { const k = (1 - clamp(z.getZ(i) / L, 0, 1)) ** 2; a.fill(k, i * 3, i * 3 + 3); } c.setAttribute('color', new THREE.BufferAttribute(a, 3));
  const shaft = new THREE.Mesh(c, new THREE.MeshBasicMaterial({ color: '#fff0cf', vertexColors: true, transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); shaft.renderOrder = 2; g.add(m, lens, shaft); g.position.copy(HAND); return Object.assign(g, { shaft });
}

export class Bag {
  // o: popup, me, walker, renderer, vitals, night(), free() (may the player stand still and eat now?), toil(kind, done, thing), openPanel, closePanel, forget (away from the panel without a word)
  constructor(o) {
    Object.assign(this, o); this.pick = ''; this.pics = null; this.aim = 0; this.t = 0; for (const k in save.kit) if (!keeps(k)) delete save.kit[k]; if (this.n('torch') > 1) save.kit.torch = 1; save.torch.left = Math.min(LIGHT, save.torch.left); if (!this.n('torch') || !save.torch.left) save.torch.on = false;
    $('bagClose').onclick = () => this.closePanel(); $('torch').onclick = () => { $('torch').blur(); this.toggle(); }; onLang(() => { if (document.body.dataset.screen === 'bag') this.draw(); });
  }
  n(k) { return save.kit[k] ?? 0; }
  get count() { let n = 0; for (const k in save.kit) n += save.kit[k]; return n; }
  room(n = 1) { return this.count + n <= ROOM; }
  put(k, n = 1) { if (!this.room(n)) { this.popup(BAG.full); return false; } save.kit[k] = this.n(k) + n; if (k === 'torch' && save.torch.left < 1) save.torch.left = LIGHT; store(); return true; }
  take(k, n = 1) { const v = this.n(k) - n; if (v < 0) return false; if (v) save.kit[k] = v; else delete save.kit[k]; return true; }
  // The best thing in the bag against hunger or thirst.
  best(need) { return BEST[need]?.find(k => this.n(k)); }
  // Empty bottles are filled at the clay pots.
  fill() { const n = this.n('bottle'); if (!n) return ''; this.take('bottle', n); save.kit.water = this.n('water') + n; store(); return BAG.filled(n); }

  use(k) {
    if (!this.n(k)) return; if (k === 'torch') { this.toggle(); return this.draw(); } if (k === 'cells') { this.reload(); return this.draw(); } if (k === 'bottle') { this.closePanel(); return this.find('pot'); }
    const [, e = 0, h = 0, w = 0] = ITEM[k], done = () => { if (!this.take(k)) return; if (k === 'water') save.kit.bottle = this.n('bottle') + 1; this.vitals.feed(e, h, w); this.popup([name(k), [e && S.energy(e), w && S.water(w), h && S.health(h)].filter(Boolean).join(' · ')].join('\n')); };
    if (this.free()) { this.closePanel(); this.toil(HOW[k], done, k); } else { HOW[k] === 'sip' ? sfx.sip() : HOW[k] === 'eat' ? sfx.munch() : sfx.swish(); done(); this.draw(); }
  }
  reload() { if (!this.n('torch')) return this.popup(BAG.noTorch); if (save.torch.left > LIGHT * .95) return this.popup(BAG.stillFull); if (!this.take('cells')) return this.popup(BAG.dead); save.torch.left = LIGHT; this.weak = false; store(); sfx.clack(1300); this.popup(BAG.fresh); return true; }
  toggle() { if (!this.n('torch')) return this.popup(BAG.noTorch); if (!save.torch.on && save.torch.left <= 0) { if (!this.n('cells')) return this.popup(BAG.dead); this.reload(); } save.torch.on = !save.torch.on; save.torch.told = 2; sfx.clack(1800); store(); }
  get lit() { return save.torch.on && !this.me.vehicle; }
  // How bright it shines: it flickers when the batteries are nearly empty.
  get power() { const l = save.torch.left; return l > 45 ? 1 : (.35 + .65 * l / 45) * (Math.sin(this.t * 23) + Math.sin(this.t * 7.3) > 1.35 - .9 * (1 - l / 45) ? .3 : 1); }
  tick(dt, playing) {
    this.t += dt; const T = save.torch, b = $('torch'), show = playing && !!this.n('torch') && (T.on || this.night() > .3); if (b.hidden === show) b.hidden = !show; b.classList.toggle('on', T.on); b.setAttribute('aria-pressed', T.on);
    if (!playing) return; if (this.lit) { T.left -= dt; if (T.left < 45 && !this.weak) { this.weak = true; this.popup(BAG.weak); } if (T.left <= 0) { T.left = 0; T.on = false; store(); sfx.clack(700); this.popup(this.n('cells') ? BAG.swap : BAG.dead); } }
    if (this.night() > .7 && !this.me.vehicle && T.told < (this.n('torch') ? 2 : 1) && this.t > 12 && this.calm()) { T.told = this.n('torch') ? 2 : 1; store(); this.popup(this.n('torch') ? BAG.press[this.coarse ? 'touch' : 'keys'] : BAG.buy); }
  }
  // In the left hand, so the right one is free for the umbrella. look: which way the camera faces.
  hold(p, on, h, look, dt) {
    if (!this.lit) on = false; const u = p.userData; if (!on) { if (u.torchlight) u.torchlight.visible = false; return; } if (!u.torchlight) { u.torchlight = torchLight(); u.torso.add(u.torchlight); } const want = clamp(Math.atan2(Math.sin(look - h), Math.cos(look - h)), -.55, .55), g = u.torchlight; this.aim += (Math.abs(Math.atan2(Math.sin(look - h), Math.cos(look - h))) > 2 ? -this.aim : want - this.aim) * (1 - Math.exp(-9 * dt)); g.visible = true; g.rotation.set(.1, this.aim, 0, 'YXZ'); g.shaft.material.opacity = .13 * this.night() * this.power; reach(p, 1, at.copy(HAND).add(to.set(.012, -.02, -.02)), .33);
  }

  // ---- the panel
  show(k) { if (k) this.pick = k; this.pics ??= photos(this.renderer); this.openPanel(); this.draw(); const b = $('bagBody').querySelector('.kitSlot.on'); (b ?? $('bagClose')).focus({ preventScroll: true }); }
  offer(need) { const k = this.best(need); if (!k) return false; this.show(k); return true; }
  effect(k) { const [, e, h, w] = ITEM[k] ?? []; return k === 'torch' ? BAG.charge(Math.ceil(save.torch.left / LIGHT * 100)) : k === 'cells' ? BAG.cells : k === 'bottle' ? BAG.bottle : [e && S.energy(e), w && S.water(w), h && S.health(h)].filter(Boolean).join(' · '); }
  verb(k) { return k === 'torch' ? save.torch.on ? BAG.off : BAG.on : k === 'cells' ? BAG.load : k === 'bottle' ? BAG.pots : BAG[HOW[k]]; }
  photo(k) { const i = el('img'); i.src = this.pics?.[k] ?? ''; i.alt = ''; return i; }
  draw() {
    const have = ORDER.filter(k => this.n(k)); if (!have.includes(this.pick)) this.pick = have[0] ?? ''; const n = this.count, p = this.pick, body = $('bagBody'), top = body.scrollTop; $('bagRoom').textContent = BAG.room(n, ROOM); $('bagRoom').className = n >= ROOM ? 'full' : '';
    const needs = el('div', 'kitNeeds', ...['health', 'food', 'water'].map(k => { const v = Math.round(this.vitals.value(k)), m = el('i', k, el('b')); m.firstChild.style.transform = `scaleX(${v / 100})`; m.setAttribute('role', 'meter'); m.setAttribute('aria-label', NEEDS[k]); m.setAttribute('aria-valuenow', v); return el('div', v < 25 ? 'low' : '', el('span', '', NEEDS[k]), m); }));
    const grid = el('div', 'kitGrid', ...have.map(k => { const b = el('button', `kitSlot${k === p ? ' on' : ''}`, this.photo(k), el('span', '', name(k)), this.n(k) > 1 ? el('em', '', `×${this.n(k)}`) : null); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', k === p); b.onclick = () => { const twice = this.pick === k && matchMedia('(pointer: fine)').matches; this.pick = k; if (twice) return this.use(k); sfx.tick(); this.draw(); $('bagBody').querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true }); }; return b; }));
    const go = p && el('button', 'main', this.verb(p)), off = p && p !== 'torch' && el('button', 'plain', BAG.toss); if (go) { go.type = 'button'; go.onclick = () => this.use(p); } if (off) { off.type = 'button'; off.onclick = () => { this.take(p); store(); sfx.tick(); this.draw(); }; }
    const info = p ? el('div', 'kitInfo', this.photo(p), el('div', '', el('h3', '', name(p)), el('p', '', this.effect(p))), el('div', 'kitDo', go, off || null)) : el('p', 'kitNone', BAG.none);
    const crops = Object.entries(save.bag).filter(([, [c]]) => c > 0), a = acct(), chip = (t, v) => el('li', '', el('span', '', t), el('b', '', v)), rest = el('div', 'kitRest', el('section', '', el('h3', '', BAG.crops), crops.length ? el('ul', '', ...crops.map(([k, [c]]) => chip(FARM.crops[k] ?? FISHING.names[k] ?? PALS.gifts[k] ?? k, `×${c}`))) : el('p', '', BAG.noCrops)), el('section', '', el('h3', '', BAG.purse), el('ul', '', chip(BAG.cash, rupees(save.bank)), a?.on ? chip(BAG.card, rupees(a.bal)) : null)));
    body.replaceChildren(needs, el('div', 'kitMain', have.length ? grid : null, info), rest); body.scrollTop = top;
  }
}

// Small pictures of the real things, taken once with the game's own camera.
function photos(renderer) {
  const N = 144, out = {}, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .01, 10), rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), key = new THREE.DirectionalLight('#fff3dd', 3.4), px = new Uint8Array(N * N * 4), c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), old = renderer.getRenderTarget(), clear = new THREE.Color(), alpha = renderer.getClearAlpha(); renderer.getClearColor(clear);
  key.position.set(-1.5, 3, 2.5); scene.add(key, new THREE.HemisphereLight('#ffffff', '#8a7a66', 2.2)); renderer.setClearColor('#000000', 0);
  for (const k of ORDER) try {
    const m = new THREE.Mesh(thing(k).geometry, mat); if (k === 'torch') m.rotation.set(-.35, -.9, 0); scene.add(m); m.updateMatrixWorld(true); const s = new THREE.Box3().setFromObject(m, true).getBoundingSphere(new THREE.Sphere()); cam.position.set(.5, .62, 1).normalize().multiplyScalar(s.radius / Math.sin(.2)).add(s.center); cam.lookAt(s.center);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px); const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, o = ((N - 1 - y) * N + x) * 4, a = px[i + 3]; for (let q = 0; q < 3; q++) { const v = a ? Math.min(1, px[i + q] / a) : 0; d.data[o + q] = 255 * (v < .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055); } d.data[o + 3] = a; } g.putImageData(d, 0, 0); out[k] = c.toDataURL(); scene.remove(m);
  } catch { /* no picture: the name is enough */ }
  renderer.setRenderTarget(old); renderer.setClearColor(clear, alpha); rt.dispose(); mat.dispose(); return out;
}
