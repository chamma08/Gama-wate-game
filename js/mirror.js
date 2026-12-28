// Choosing what the player looks like, with the figure standing on the beach beside the choices.
import * as THREE from 'three';
import { person, pose, settle } from './models.js';
import { LOOK } from './text.js';
import { save, store } from './save.js';
import { choices, dressed, surprise, SKINS, HAIRS, CLOTH, LOWER, STYLES, BEARDS, SPECS, HATS, CUTS, WEAR, AGES } from './looks.js';

const $ = id => document.getElementById(id), X = 9, Z = 124.6, FRONT = -Math.PI / 2 + .35;
export const MIRROR = { x: X, z: Z };
export class Mirror {
  constructor(scene, ground) { this.scene = scene; this.y = ground; this.p = null; this.tab = 'face'; this.turn = 0; this.t = 0; this.k = 1; }
  open(done) { this.c = choices(); this.done = done; this.turn = 0; this.k = this.tab === 'face' ? 1 : 0; this.wear(); this.draw(); $('lookBody').scrollTop = 0; }
  close() { save.look = this.c; store(); this.p.removeFromParent(); this.p = null; this.done(dressed(this.c)); }
  wear() { const p = person(dressed(this.c)); this.p?.removeFromParent(); this.p = p; this.scene.add(p); pose(p, 'idle', this.t); }
  set(k, v) { this.c = choices({ ...this.c, [k]: v }); if (k === 'f') { const s = STYLES[v ? 'f' : 'm']; if (!s.includes(this.c.style)) this.c.style = s[0]; } if (k === 'age') { if (v === 'old' && this.c.hair < 4) this.c.hair = 4; if (v === 'young' && this.c.hair > 3) this.c.hair = 0; } this.wear(); this.draw(); }
  // One row: what it is, then a button for every choice.
  row(k, list, colours) {
    const li = document.createElement('div'), b = document.createElement('b'), q = document.createElement('div'); li.className = 'choice'; b.textContent = LOOK[k]; b.id = `look_${k}`; q.className = colours ? 'dots' : 'chips'; q.setAttribute('role', 'group'); q.setAttribute('aria-labelledby', b.id);
    q.append(...list.map((v, i) => { const e = document.createElement('button'), val = colours ? i : v; e.type = 'button'; e.dataset.at = `${k}:${val}`; e.setAttribute('aria-pressed', this.c[k] === val); if (colours) { e.style.setProperty('--c', v); e.setAttribute('aria-label', `${LOOK[k]} ${i + 1}`); } else e.textContent = LOOK.of[k === 'f' ? 'f' : k][v]; e.onclick = () => this.set(k, val); return e; })); li.append(b, q); return li;
  }
  draw() {
    const c = this.c, k = c.f ? 'f' : 'm', at = document.activeElement?.dataset?.at, top = $('lookBody').scrollTop; $('lookTitle').textContent = LOOK.title; $('lookAny').textContent = LOOK.any; $('lookOk').textContent = LOOK.ok; $('lookTip').textContent = LOOK.tip;
    for (const b of $('lookTabs').children) { b.textContent = LOOK[b.dataset.k]; b.className = b.dataset.k === this.tab ? 'on' : ''; b.setAttribute('aria-pressed', b.dataset.k === this.tab); b.onclick = () => { this.tab = b.dataset.k; this.draw(); $('lookBody').scrollTop = 0; }; }
    $('lookBody').replaceChildren(...(this.tab === 'face' ? [this.row('f', [0, 1]), this.row('age', AGES), this.row('skin', SKINS, 1), this.row('style', STYLES[k]), this.row('hair', HAIRS, 1), this.row('hat', HATS), c.hat === 'none' || c.hat === 'santa' ? null : this.row('hatc', CLOTH, 1), c.f ? null : this.row('beard', BEARDS), this.row('specs', SPECS)] : [this.row('wear', WEAR[k]), this.row('top', CLOTH, 1), this.row('cut', CUTS), this.row('low', LOWER, 1)]).filter(Boolean));
    $('lookAny').onclick = () => { this.c = surprise(c.f, Math.random, c.wear); this.wear(); this.draw(); }; $('lookOk').onclick = () => this.close(); $('lookBody').scrollTop = top; if (at) $('lookBody').querySelector(`[data-at="${at}"]`)?.focus({ preventScroll: true });
  }
  // The figure stands in the part of the screen that the panel leaves free.
  place(camera, dt, lx, calm) {
    this.t += dt; this.turn += lx * .01; const p = this.p; if (!p) return; pose(p, 'idle', this.t); settle(p, 1); p.position.set(X, this.y, Z); p.rotation.y = FRONT + this.turn + (calm ? 0 : Math.sin(this.t * .5) * .08);
    this.k += ((this.tab === 'face' ? 1 : 0) - this.k) * (1 - Math.exp(-6 * dt)); const box = $('lookPanel').getBoundingClientRect(), w = innerWidth, h = innerHeight, low = box.top > h * .2 && box.width > w * .8, fw = low ? w : Math.max(80, box.left), fh = low ? Math.max(80, box.top) : h, e = this.k * this.k * (3 - 2 * this.k);
    const tall = .62 + (1.95 - .62) * (1 - e), mid = 1.56 + (.93 - 1.56) * (1 - e), f = 30, d = Math.max(tall / (fh / h), tall * .62 / (fw / h)) / 2 / Math.tan(f * Math.PI / 360) * 1.1; camera.position.set(X + Math.sin(FRONT) * d, this.y + mid + .04 + .1 * (1 - e), Z + Math.cos(FRONT) * d); camera.lookAt(X, this.y + mid, Z);
    if (camera.fov !== f) { camera.fov = f; } camera.setViewOffset(w, h, (w - fw) / 2, (h - fh) / 2, w, h);
  }
}
