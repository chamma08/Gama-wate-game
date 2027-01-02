// How fine the picture is: chosen in the pause menu, or left to the game, which lowers it step by step while a device cannot keep up. And the counter of pictures a second.
import * as THREE from 'three';
import { save } from './save.js';

export const LEVELS = ['auto', 'low', 'medium', 'high'];
// film: 2 all of it, 1 light and colours only, 0 none. blades: 1 all the grass, more is less of it, 0 none. px: points drawn for each point of the page, at most.
const SET = { low: { light: 2, film: 0, blades: 0, shadow: 1024, px: [.75, .8], far: false }, medium: { light: 1, film: 1, blades: 1.5, shadow: 2048, px: [1, 1.15], far: true }, high: { light: 0, film: 2, blades: 1, shadow: 4096, px: [2, 1.6], far: true } };
export class Quality {
  // o: renderer, film, sun, wide (the light with the wide shadow map, or null), coarse, grass(), scene, camera, near() leaves out what is far away, whole() brings it back, lighten(n): 0 to 2, coarser shapes in the distance and shadows that are not drawn for every picture, resize(), leaves(on): single leaflets on the palms close by
  constructor(o) { Object.assign(this, o); this.level = 'auto'; this.k = this.top = o.coarse ? .88 : 1; this.slow = this.frames = 0; this.best = o.sun.shadow.mapSize.x; this.short = false; this.turn = 0; this.span = []; this.sum = 0; this.light = this.step = this.least = this.vain = this.rest = this.again = 0; this.mid = false; this.trial = null; }
  ease(n) { if (n !== this.light) this.lighten(this.light = n); }
  get ratio() { const s = SET[this.level] ?? SET.high; return Math.min(devicePixelRatio, 2) < s.px[+this.coarse] ? Math.min(devicePixelRatio, 2) * this.k : s.px[+this.coarse] * this.k; }
  // Every program for drawing into this target, made beside the game. compileAsync waits for one of each material only, so the others are asked here. Never longer than a minute.
  async prepared(target) {
    const r = this.renderer, was = r.getRenderTarget(); r.setRenderTarget(target); const wait = r.compileAsync(this.scene, this.camera).catch(() => {}); r.setRenderTarget(was); await wait;
    for (let i = 0; i < 300 && r.info.programs.some(p => p.isReady && !p.isReady()); i++) await new Promise(ok => setTimeout(ok, 200));
  }
  // The first picture in another way of drawing would stand still while everything is prepared, so that is done before.
  async to(level) {
    const S = SET[level] ?? SET.high, turn = ++this.turn, { film } = this; this.ease(S.light); this.step = this.rest = this.again = 0; this.mid = false; this.level = level; this.k = level === 'auto' ? this.top : 1; this.slow = this.frames = 0; this.trial = null; this.vain = this.least = 0;
    // A phone keeps the way of drawing it started with: preparing every surface again would stop the game for a long time.
    if (!this.coarse && !!S.film !== film.on) { await this.prepared(S.film ? film.scene : null); if (turn !== this.turn) return; }
    film.to(this.coarse ? +film.on : S.film); this.grass()?.set(S.blades); this.leaves?.(!!S.film); const n = Math.min(S.shadow, this.best); for (const l of [this.sun, this.wide]) { const sh = l?.shadow; if (sh && sh.mapSize.x !== n) { sh.mapSize.setScalar(n); sh.map?.dispose(); sh.map = null; sh.needsUpdate = true; } }
    if (S.far) { if (this.short) this.whole(); } else if (!this.short) this.near(); this.short = !S.far; this.resize();
  }
  // Called for every picture while playing.
  tick(dt) {
    if (this.level !== 'auto' || ++this.frames <= 90) return; if (this.coarse) return this.phone(dt); this.slow = dt > .0225 ? this.slow + 1 : Math.max(0, this.slow - 2); const { film } = this; if (this.slow <= (this.coarse ? 28 : 45) || !film.on && this.k <= .55 && this.short) return;
    if (this.light < 2) { this.ease(this.light + 1); this.slow = 0; this.frames = 30; return; }
    // Without the effects every surface is drawn by another program. They are prepared beside the game, or it would stand still for half a minute on a small graphics chip.
    if (film.on && !film.rich) {
      if (this.making) return; this.making = true; const { turn } = this;
      this.prepared(null).then(() => { this.making = false; if (turn !== this.turn) return; if (film.ease()) this.grass()?.lower(); this.leaves?.(film.on); this.slow = 0; this.frames = 30; }); return;
    }
    if (film.ease()) this.grass()?.lower(); else if (this.k < .75 && !this.short) { this.near(); this.short = true; } else { this.k *= .85; this.resize(); } this.slow = 0; this.frames = 30;
  }
  // Phones: every two seconds the usual time of a picture is looked at. Nothing here may need a new program, because Safari stands still while it makes one.
  // step 0: as it should be. 2: everything that helps at once, a softer picture as well as less work for the processor. 1: half of it, tried when 2 leaves room.
  // An iPhone that saves its battery, or is warm, shows exactly 30 pictures a second whatever is drawn, so a step that did not help is taken back.
  phone(dt) {
    this.span.push(dt); if ((this.sum += dt) < 2) return; const l = this.span.sort((a, b) => a - b), m = l[l.length >> 1], mean = this.sum / l.length; this.span = []; this.sum = 0;
    if (this.trial) { const { was, from } = this.trial; this.trial = null; if (from === 0 && mean > was * .93) { this.go(0); this.vain = mean; return; } if (from === 2 && m > .0225) { this.go(2); return; } }
    if (this.vain && (mean > this.vain * 1.25 || this.again < 2 && ++this.rest > 4 + 8 * this.again)) { this.vain = this.rest = 0; this.again++; } // one look can be wrong: twice more, later
    if (m <= .0225) { if (this.step === 2 && !this.mid && m < .019) { this.mid = true; this.trial = { was: mean, from: 2 }; this.go(1); } return; }
    if (!this.vain && this.step < 2) { this.trial = this.step ? null : { was: mean, from: 0 }; this.go(2); return; }
    if (m <= .036) return; if (this.least < 2) { this.least++; this.grass()?.lower(); } else if (!this.short) { this.near(); this.short = true; }
  }
  go(n) { this.step = n; this.ease(n); this.k = [this.top, .74, .6][n]; this.resize(); }
}
export class Counter {
  constructor(el) { this.el = el; this.n = this.t = 0; }
  tick(ms) { const el = this.el; if (el.hidden !== !save.fps) { el.hidden = !save.fps; this.t = ms; this.n = 0; } if (!save.fps) return; this.n++; const d = ms - this.t; if (d < 500) return; const f = Math.round(this.n * 1000 / d); el.textContent = `${f} FPS`; el.dataset.k = f >= 50 ? 'good' : f >= 28 ? 'fair' : 'poor'; this.t = ms; this.n = 0; }
}
