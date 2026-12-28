// Choosing what the player looks like, with the figure standing on the beach beside the choices.
import * as THREE from 'three';
import { person, pose, settle } from './models.js';
import { prepare, reshape } from './faces.js';
import { FACES, BROWS, EYES, SHAPE, FORMS } from './visage.js';
import { LOOK } from './text.js';
import { save, store } from './save.js';
import { choices, dressed, surprise, SKINS, HAIRS, CLOTH, LOWER, STYLES, BEARDS, SPECS, HATS, CUTS, WEAR, AGES } from './looks.js';

const $ = id => document.getElementById(id), X = 9, Z = 124.6, FRONT = -Math.PI / 2 + .35, NEAR = { face: 1, shape: 2, clothes: 0 };
// How much is seen and at which height: everything, the head and shoulders, the face.
const VIEW = [[1.95, .93], [.62, 1.56], [.40, 1.585]];
export const MIRROR = { x: X, z: Z };
export class Mirror {
  constructor(scene, ground) { this.scene = scene; this.y = ground; this.p = null; this.next = null; this.tab = 'face'; this.turn = 0; this.t = 0; this.k = 1; }
  open(done) { this.c = choices(); this.done = done; this.turn = 0; this.k = NEAR[this.tab]; this.wear(); this.draw(); $('lookBody').scrollTop = 0; }
  close() { save.look = this.c; store(); this.next = null; this.swap(null); this.done(dressed(this.c)); }
  swap(p) { const old = this.p; this.p = p; if (p) { this.scene.add(p); pose(p, 'idle', this.t); } if (old) { old.removeFromParent(); const f = old.userData.face; if (f?.plain) f.main.geometry.dispose(); } }
  // The new figure takes the place of the old one once its face and clothes are ready, so the person in the mirror never turns into somebody else for a moment.
  wear() {
    const p = person(dressed(this.c)), come = this.p && prepare(p); if (!come) { this.next = null; this.swap(p); return; }
    this.next = { p, till: this.t + 6 }; come.then(ok => { if (!ok && this.next?.p === p) this.next.till = 0; });
  }
  set(k, v) {
    const was = this.c, i = FACES[was.f ? 'f' : 'm'].indexOf(was.face), c = { ...was, [k]: v }; if (k === 'f' && v !== was.f) { c.face = FACES[v ? 'f' : 'm'][i]; c.brow = 0; } this.c = choices(c);
    if (k === 'f') { const s = STYLES[v ? 'f' : 'm']; if (!s.includes(this.c.style)) this.c.style = s[0]; } if (k === 'age') { if (v === 'old' && this.c.hair < 4) this.c.hair = 4; if (v === 'young' && this.c.hair > 3) this.c.hair = 0; } this.wear(); this.draw();
  }
  // Only the form of the face changes: that is done on the figure that stands there.
  form(shape) { this.c = choices({ ...this.c, shape }); this.dirty = true; }
  // One row: what it is, then a button for every choice.
  row(k, list, colours) { return this.line(k, list.map((v, i) => { const val = colours ? i : v; return this.button(k, val, colours ? null : LOOK.of[k][v], colours ? v : null, this.c[k] === val, () => this.set(k, val)); }), colours); }
  button(k, val, text, colour, on, tap) { const e = document.createElement('button'); e.type = 'button'; e.dataset.at = `${k}:${val}`; e.setAttribute('aria-pressed', on); if (colour) { e.style.setProperty('--c', colour); e.setAttribute('aria-label', `${LOOK[k]} ${val + 1}`); } else e.textContent = text; e.onclick = tap; return e; }
  line(k, inside, colours) { const li = document.createElement('div'), b = document.createElement('b'), q = document.createElement('div'); li.className = 'choice'; b.textContent = LOOK[k]; b.id = `look_${k}`; q.className = colours ? 'dots' : 'chips'; q.setAttribute('role', 'group'); q.setAttribute('aria-labelledby', b.id); q.append(...inside); li.append(b, q); return li; }
  // Looking through a list one by one.
  browse(k, list) {
    const i = list.indexOf(this.c[k]), go = d => () => this.set(k, list[(i + d + list.length) % list.length]), n = document.createElement('span'), a = this.button(k, 'back', '‹', null, false, go(-1)), z = this.button(k, 'next', '›', null, false, go(1)); n.textContent = `${i + 1} / ${list.length}`; n.setAttribute('aria-live', 'polite');
    for (const [e, t] of [[a, LOOK.back], [z, LOOK.next]]) { e.setAttribute('aria-label', `${LOOK[k]}: ${t}`); e.removeAttribute('aria-pressed'); } const li = this.line(k, [a, n, z]); li.lastChild.className = 'step'; return li;
  }
  // The eyes, the nose and so on: ready-made forms, then sliders.
  part(g) {
    const s = this.c.shape, box = document.createElement('div'), out = []; box.className = 'part'; const forms = FORMS[g], same = f => SHAPE[g].every(p => (this.c.shape[p] ?? 0) === (f[p] ?? 0)), chips = forms ? Object.entries(forms).map(([n, f]) => this.button(g, n, LOOK.form[n], null, same(f), () => { const o = { ...this.c.shape }; for (const p of SHAPE[g]) o[p] = f[p] ?? 0; this.form(o); this.draw(); })) : BROWS[this.c.f ? 'f' : 'm'].map((_, i) => this.button('brow', i, i ? String(i + 1) : LOOK.form.own, null, this.c.brow === i, () => this.set('brow', i)));
    out.push(this.line(g, chips)); if (g === 'eyes') out.push(this.row('eye', EYES, 1));
    for (const p of SHAPE[g]) { const l = document.createElement('label'), t = document.createElement('span'), r = document.createElement('input'); l.className = 'slide'; t.textContent = LOOK.part[p]; r.type = 'range'; r.min = -100; r.max = 100; r.step = 5; r.value = Math.round((s[p] ?? 0) * 100); r.dataset.at = `slide:${p}`; r.oninput = () => { this.form({ ...this.c.shape, [p]: r.value / 100 }); if (forms) Object.values(forms).forEach((f, i) => chips[i].setAttribute('aria-pressed', same(f))); }; r.onchange = () => { if (this.c.specs !== 'none') this.wear(); }; l.append(t, r); out.push(l); }
    box.append(...out); return box;
  }
  draw() {
    const c = this.c, k = c.f ? 'f' : 'm', at = document.activeElement?.dataset?.at, top = $('lookBody').scrollTop; $('lookTitle').textContent = LOOK.title; $('lookAny').textContent = LOOK.any; $('lookOk').textContent = LOOK.ok; $('lookTip').textContent = LOOK.tip;
    for (const b of $('lookTabs').children) { b.textContent = LOOK.tabs[b.dataset.k]; b.className = b.dataset.k === this.tab ? 'on' : ''; b.setAttribute('aria-pressed', b.dataset.k === this.tab); b.onclick = () => { this.tab = b.dataset.k; this.draw(); $('lookBody').scrollTop = 0; }; }
    const clear = document.createElement('button'); clear.type = 'button'; clear.className = 'plain'; clear.textContent = LOOK.clear; clear.dataset.at = 'clear'; clear.onclick = () => { this.c = choices({ ...this.c, shape: {}, brow: 0, eye: 0 }); this.wear(); this.draw(); };
    $('lookBody').replaceChildren(...(this.tab === 'face' ? [this.row('f', [0, 1]), this.browse('face', FACES[k]), this.row('age', AGES), this.row('skin', SKINS, 1), this.row('style', STYLES[k]), this.row('hair', HAIRS, 1), c.f ? null : this.row('beard', BEARDS), this.row('hat', HATS), c.hat === 'none' || c.hat === 'santa' ? null : this.row('hatc', CLOTH, 1), this.row('specs', SPECS)] : this.tab === 'shape' ? [...Object.keys(SHAPE).map(g => this.part(g)), clear] : [this.row('wear', WEAR[k]), this.row('top', CLOTH, 1), this.row('cut', CUTS), this.row('low', LOWER, 1)]).filter(Boolean));
    $('lookAny').onclick = () => { this.c = surprise(c.f, Math.random, c.wear); this.wear(); this.draw(); }; $('lookOk').onclick = () => this.close(); $('lookBody').scrollTop = top; if (at) $('lookBody').querySelector(`[data-at="${at}"]`)?.focus({ preventScroll: true });
  }
  // The figure stands in the part of the screen that the panel leaves free.
  place(camera, dt, lx, calm) {
    this.t += dt; this.turn += lx * .01; const n = this.next; if (n && (n.p.userData.face || this.t > n.till)) { this.next = null; this.swap(n.p); this.dirty = true; } const p = this.p; if (!p) return; if (this.dirty) { this.dirty = false; reshape(p, this.c.shape); }
    pose(p, 'idle', this.t); settle(p, 1); p.position.set(X, this.y, Z); p.rotation.y = FRONT + this.turn + (calm ? 0 : Math.sin(this.t * .5) * (this.tab === 'shape' ? .3 : .08));
    this.k += (NEAR[this.tab] - this.k) * (1 - Math.exp(-6 * dt)); const box = $('lookPanel').getBoundingClientRect(), w = innerWidth, h = innerHeight, low = box.top > h * .2 && box.width > w * .8, fw = low ? w : Math.max(80, box.left), fh = low ? Math.max(80, box.top) : h, i = Math.min(1, Math.floor(this.k)), q = this.k - i, e = q * q * (3 - 2 * q), mix = j => VIEW[i][j] + (VIEW[i + 1][j] - VIEW[i][j]) * e, up = i ? 0 : 1 - e;
    const tall = mix(0), mid = mix(1), f = 30, d = Math.max(tall / (fh / h), tall * .62 / (fw / h)) / 2 / Math.tan(f * Math.PI / 360) * 1.1; camera.position.set(X + Math.sin(FRONT) * d, this.y + mid + .04 + .1 * up, Z + Math.cos(FRONT) * d); camera.lookAt(X, this.y + mid, Z);
    if (camera.fov !== f) { camera.fov = f; } camera.setViewOffset(w, h, (w - fw) / 2, (h - fh) / 2, w, h);
  }
}
