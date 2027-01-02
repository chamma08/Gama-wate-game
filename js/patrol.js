// A police van or an ambulance: somebody drives it to a place that may move, with the siren on, and the traffic makes way.
import * as THREE from 'three';
import { Vehicle } from './vehicles.js';
import { person, pose, seatedLook } from './models.js';
import { along } from './runner.js';
import { route, hasEdge, LINES } from './town.js';
import { Builder, M, gloss } from './builder.js';
import { sfx } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot, PLAIN = { engine: 2, tyres: 3, seats: 0, horn: 0 }, LOAD = { pull: 1.1, speed: 1 }, GAP = 6.6; // between the middles of two vans
export const OFFICER = i => ({ skin: [1, 0, 2, 1][i % 4], top: '#b59a68', bottom: '#a18653', hair: '#151210', cap: '#4a3a24', moustache: i % 3 !== 1 }), MEDIC = { skin: 1, top: '#2f8f7a', bottom: '#2b3542', hair: '#151210', cap: '#f3f5f4' };

let plates = null;
function words(text, ink, w) { const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d'); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 74px "Gemunu Libre", "Noto Sans Sinhala", sans-serif'; g.fillText(text, 256, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return [new THREE.PlaneGeometry(w, w * 96 / 512), new THREE.MeshBasicMaterial({ map: t, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, color: '#d8d8d8' })]; }
export class Patrol {
  constructor(scene, world, kind, crew = 2) {
    this.kind = kind; this.world = world; this.crew = crew; this.s = 0; this.re = 0; this.stuck = 0; this.back = 0; this.t = Math.random() * 9; this.siren = true; const police = kind === 'police', v = this.v = new Vehicle(scene, 'van', 0, 0, 0, police ? '#20407c' : '#f4f4ef'); v.npc = true; v.patrol = this;
    this.man = person({ ...seatedLook(police ? OFFICER(3) : MEDIC), fist: true, fine: false }); v.driver.add(this.man); pose(this.man, v.pose);
    const b = new Builder(M.paint), c = police ? '#f3f5f7' : '#c8372b'; for (const s of [-1, 1]) { b.box(s * .862, .74, -.7, .012, .17, 2.6, c, { shade: 0 }); if (!police) b.box(s * .87, 1.0, -1.15, .01, .32, .1, c, { shade: 0 }).box(s * .87, 1.11, -1.15, .01, .1, .32, c, { shade: 0 }); } b.box(0, 1.9, .62, 1.1, .05, .26, '#23262a'); const m = b.mesh({ material: gloss }); v.lean.add(m);
    plates ??= { police: words('පොලීසිය  POLICE', '#ffffff', 1.7), aid: words('1990  ගිලන් රථය', '#c8372b', 1.7) }; for (const s of [-1, 1]) { const q = new THREE.Mesh(...plates[police ? 'police' : 'aid']); q.position.set(s * .876, police ? 1.0 : .56, police ? -.75 : -.5); q.rotation.y = s * Math.PI / 2; v.lean.add(q); }
    const lamp = x => { const l = new THREE.Mesh(new THREE.BoxGeometry(.42, .13, .22), new THREE.MeshBasicMaterial({ toneMapped: false })); l.position.set(x, 2.0, .62); v.lean.add(l); return l; }; this.lamps = [lamp(-.27), lamp(.27)];
  }
  // Start on a road, facing along it.
  put(x, z, h) { this.v.reset(x, z, h); this.path = null; this.re = 0; this.stuck = 0; return this; }
  lay(to) {
    const v = this.v, r = route(v, to), pts = []; for (const p of r.slice(0, -1)) { const l = pts.at(-1); if (!l || hyp(p.x - l[0], p.z - l[1]) > 1.5) pts.push([p.x, p.z]); } if (pts.length < 2) { this.path = null; return; }
    try { this.path = along(pts, { off: 2.2, round: 6 }); } catch { this.path = null; } this.s = 0; if (this.path) { let n = 1e9; for (let d = 0; d < Math.min(30, this.path.length); d += 1) { const p = this.path.at(d), q = hyp(p.x - v.x, p.z - v.z); if (q < n) { n = q; this.s = d; } } }
  }
  get left() { return this.path ? this.path.length - this.s : 0; }
  // to: where to. top: how fast. direct: aim straight at it, as when it is just ahead on the same road. halt: stand still.
  tick(dt, to, { top = 14, direct = false, halt = false, traffic = null, near = 0, mates = [] } = {}) {
    const v = this.v; this.t += dt; if ((this.re -= dt) <= 0 && !halt && !direct) { this.re = 1.1; this.lay(to); } let steer = 0, limit = 0, tx = to.x, tz = to.z;
    if (!halt) {
      if (!direct && this.path) { this.s = this.path.near(v.x, v.z, this.s); const a = this.path.at(this.s + 3.4 + Math.abs(v.speed) * .42); tx = a.x; tz = a.z; limit = top; for (let d = 4; d < 32; d += 5) { const bend = Math.abs(wrap(this.path.at(this.s + d + 5).h - this.path.at(this.s + d).h)) / 5; if (bend > .02) limit = Math.min(limit, Math.sqrt(Math.min(9, 6.2 / bend) * 5 + 12 * Math.max(0, d - 4))); } if (this.left < 24) limit = Math.min(limit, Math.sqrt(9 * Math.max(0, this.left - near))); }
      else limit = Math.min(top, Math.sqrt(10 * Math.max(0, hyp(tx - v.x, tz - v.z) - near)));
      const want = wrap(Math.atan2(tx - v.x, tz - v.z) - v.h); steer = clamp(-want * 2.4, -1, 1); if (Math.abs(want) > 1.2) limit = Math.min(limit, 4.5);
    }
    // Another van of theirs in front: keep a gap, and drive round it when it has stood there for a while.
    this.queued = false; if (!halt) { const s = Math.sin(v.h), c = Math.cos(v.h), ahead = (a, b) => { const x = b.x - a.x, z = b.z - a.z, f = x * Math.sin(a.h) + z * Math.cos(a.h); return f > 0 && f < 26 && Math.abs(x * Math.cos(a.h) - z * Math.sin(a.h)) < 2.9 ? f : 0; };
      if (this.pass > 0) { this.pass -= dt; tx += -c * 4.4; tz += s * 4.4; steer = clamp(-wrap(Math.atan2(tx - v.x, tz - v.z) - v.h) * 2.4, -1, 1); limit = Math.min(limit, 6); }
      else for (const o of mates) if (o !== this) { const f = ahead(v, o.v); if (!f) continue; limit = Math.min(limit, Math.sqrt(8 * Math.max(0, f - GAP))); if (f < GAP + 2 && Math.abs(o.v.speed) < 1) { this.queued = true; if ((this.held = (this.held ?? 0) + dt) > 5) { this.held = 0; this.back = 1.3; this.pass = 4.7; } } } } if (!this.queued) this.held = 0;
    let throttle = clamp((limit - v.speed) * .7, -1, 1); if (this.back > 0) { this.back -= dt; throttle = -1; steer = -steer; }
    v.update(dt, { steer, throttle, x: 0, y: 0 }, LOAD, PLAIN, this.world, { hit: (p, what, i) => this.bang?.(p, what, i), bump() {} }); if (v.npc) { v.vx *= 1; }
    this.stuck = limit > 1.5 && Math.abs(v.speed) < .7 && this.back <= 0 ? this.stuck + dt : 0; if (this.stuck > 1.1) { this.stuck = 0; this.tries = (this.tries ?? 0) + 1; const p = this.path?.at(this.s + 5); if (this.tries % 3 === 0 && p && !mates.some(o => o !== this && hyp(o.v.x - p.x, o.v.z - p.z) < GAP)) { v.reset(p.x, p.z, p.h); } else this.back = 1.1; }
    const on = this.siren && this.t % .5 < .25, [a, b] = this.lamps, police = this.kind === 'police'; a.material.color.set(this.siren ? on ? '#ff2a1c' : '#3a0a08' : '#7a1a14'); b.material.color.set(this.siren ? on ? '#0a1a4a' : '#3d7bff' : '#1f3f8a'); if (!police) a.material.color.set(this.siren ? on ? '#ff3a2a' : '#4a0f0a' : '#8a1f18');
    // Everybody in front pulls over.
    if (traffic && this.siren) for (const o of traffic.cars) { const dx = o.x - v.x, dz = o.z - v.z; if (Math.abs(dx) < 26 && Math.abs(dz) < 26 && dx * Math.sin(v.h) + dz * Math.cos(v.h) > -4) o.asideFor = 1.6; }
  }
  wail(b) { if (!this.siren || this.t < (this.next ?? 0)) return; const d = hyp(this.v.x - b.x, this.v.z - b.z); this.next = this.t + .62; this.high = !this.high; if (d < 130) sfx.siren(clamp(1 - d / 130, 0, 1) ** 1.7, this.high, this.kind === 'police'); }
  get speed() { return this.v.speed; }
  gone() { this.v.group.removeFromParent(); }
}
// A place on a village road at some distance, facing along it, where the player does not see somebody appear.
const MIDS = [-88, -44, 0, 44, 88];
export function roadSpot(at, lo, hi, seen, taken = () => false) {
  const all = []; LINES.forEach((l, j) => MIDS.forEach((m, i) => { for (const [x, z, h, ok] of [[m, l, 0, hasEdge(i, j, i + 1, j)], [l, m, 1, hasEdge(j, i, j, i + 1)]]) { if (!ok || taken(x, z)) continue; const d = hyp(x - at.x, z - at.z); all.push({ x, z, h, d, out: d < lo ? lo - d : d > hi ? d - hi : 0 }); } }));
  const good = all.filter(p => !p.out && !seen(p.x, p.z)), p = good.length ? good[Math.floor(Math.random() * good.length)] : all.sort((a, b) => a.out - b.out)[0], h = p.h ? (at.z > p.z ? 0 : Math.PI) : at.x > p.x ? Math.PI / 2 : -Math.PI / 2; return [p.x + Math.cos(h) * 2.4, p.z - Math.sin(h) * 2.4, h];
}
