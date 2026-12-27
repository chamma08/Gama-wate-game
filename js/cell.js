// The cell of the village police station as a film set: a small high window with a beam of light, worn walls, a mat, a bulb on a wire, and three little scenes that take turns.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { reach } from './models.js';
import { F, B, TOP, CELLX, CELLZ } from './station.js';

const IN = [-48.5, 2.42, 7.0], OUT = [-44.9, 2.5, 8.2]; // where the lamp helps most: in the cell, or in front of the bars
const L = -51.5, WALL = L + .1, WZ = 5.95, WY = 2.36, SEAT = F + .56, hand = new THREE.Vector3(); // the window sits over the bench
const paint = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
// Damp, scratches, places where the paint came off, and somebody has counted the days.
const worn = (seed, days) => (g, w, h) => {
  let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, px = h / (TOP - F); g.clearRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 120, d = g.createRadialGradient(x, y, 0, x, y, q); d.addColorStop(0, `rgba(${r() < .5 ? '70,58,38' : '52,62,48'},${.05 + r() * .14})`); d.addColorStop(1, 'rgba(60,55,40,0)'); g.fillStyle = d; g.fillRect(x - q, y - q, q * 2, q * 2); }
  for (let i = 0; i < 13; i++) { const x = r() * w, t = r() * 90; const d = g.createLinearGradient(0, t, 0, t + 220); d.addColorStop(0, `rgba(66,54,34,${.1 + r() * .16})`); d.addColorStop(1, 'rgba(66,54,34,0)'); g.fillStyle = d; g.fillRect(x, t, 3 + r() * 9, 220); }
  for (let i = 0; i < 17; i++) { const x = r() * w, y = h - (.1 + r() * 1.4) * px, q = 7 + r() * 26; g.beginPath(); for (let k = 0; k < 11; k++) { const a = k / 11 * 6.283, e = q * (.55 + r() * .6); g.lineTo(x + Math.cos(a) * e * 1.25, y + Math.sin(a) * e); } g.closePath(); g.fillStyle = ['#b9ad95', '#a99c84', '#c6bca4'][i % 3]; g.globalAlpha = .82; g.fill(); g.globalAlpha = .4; g.lineWidth = 2; g.strokeStyle = '#4e463a'; g.stroke(); g.globalAlpha = 1; }
  const d = g.createLinearGradient(0, h - 90, 0, h); d.addColorStop(0, 'rgba(30,26,20,0)'); d.addColorStop(1, 'rgba(30,26,20,.55)'); g.fillStyle = d; g.fillRect(0, h - 90, w, 90); if (!days) return;
  g.strokeStyle = 'rgba(44,38,32,.82)'; g.lineWidth = 3; g.lineCap = 'round'; for (let n = 0; n < 4; n++) { const x = w * .72 + n % 2 * 74, y = h * .33 + (n >> 1) * 62; for (let k = 0; k < (n === 3 ? 3 : 4); k++) { g.beginPath(); g.moveTo(x + k * 12 + r() * 3, y + r() * 5); g.lineTo(x + k * 12 + r() * 3, y + 38 + r() * 5); g.stroke(); } if (n < 3) { g.beginPath(); g.moveTo(x - 7, y + 31); g.lineTo(x + 45, y + 8); g.stroke(); } }
};

export class CellRoom {
  // o: scene, hour()
  constructor(o) { Object.assign(this, o); this.on = false; this.lamp = IN; this.turn = Math.floor(Math.random() * 3); }
  build() {
    const G = this.g = new THREE.Group(), flat = (w, h, map, x, y, z, turn) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.y = turn; m.receiveShadow = true; G.add(m); }, H = TOP - F, Y = F + H / 2;
    flat(CELLZ - B - .1, H, paint(1024, 700, worn(7123, true)), WALL, Y, (B + CELLZ) / 2 + .05, Math.PI / 2); flat(CELLX - L - .1, H, paint(1024, 700, worn(991, false)), (L + CELLX) / 2 + .05, Y, B + .1, 0);
    // The window: a frame, bars and the sky behind
    const b = new Builder(M.paint), o = { shade: 0 }, frame = '#8d8371'; this.sky = new THREE.Mesh(new THREE.PlaneGeometry(.92, .56), new THREE.MeshBasicMaterial({ toneMapped: false })); this.sky.position.set(WALL + .012, WY, WZ); this.sky.rotation.y = Math.PI / 2; G.add(this.sky);
    for (const s of [-1, 1]) b.box(WALL + .03, WY - .34, WZ + s * .49, .09, .68, .07, frame, o).box(WALL + .03, WY + (s < 0 ? -.35 : .28), WZ, .1, .07, 1.05, frame, o); for (let k = 0; k < 5; k++) b.rod([WALL + .05, WY - .3, WZ - .32 + k * .16], [WALL + .05, WY + .3, WZ - .32 + k * .16], .014, '#3a3f44', o);
    // A mat with a folded blanket, a tin plate and cup, a pot of water, the bulb on its wire
    b.box(-48.85, F + .008, 4.98, 1.75, .022, .78, '#a98a4e', o); for (let k = 0; k < 9; k++) b.box(-49.62 + k * .19, F + .031, 4.98, .035, .003, .78, k % 2 ? '#7f3f2c' : '#c3a565', o); b.round(-49.5, F + .035, 4.98, .3, .09, .5, .035, '#7c8791'); b.cyl(-47.75, F, 7.9, .13, .02, '#b9bfc4', { seg: 16, top: 1.2 }).cyl(-47.95, F, 7.55, .042, .09, '#a9b0b6', { seg: 12 });
    b.rod([-48.7, TOP, 6.9], [-48.7, 2.62, 6.9], .008, '#1c1c1c', o).cyl(-48.7, 2.55, 6.9, .028, .08, '#2b2b2b', { seg: 10 }); const m = b.mesh({ material: gloss }); m.receiveShadow = true; G.add(m);
    this.bulb = new THREE.Mesh(new THREE.SphereGeometry(.052, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffe9bd', toneMapped: false })); this.bulb.position.set(-48.7, 2.51, 6.9); const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(64, 64, g => { const d = g.createRadialGradient(32, 32, 0, 32, 32, 32); d.addColorStop(0, 'rgba(255,214,140,.7)'); d.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = d; g.fillRect(0, 0, 64, 64); }), blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.setScalar(.62); this.bulb.add(halo); G.add(this.bulb);
    // The beam from the window to the floor, brightest at the window, and the patch it makes there
    const a = [[WY + .27, WZ - .42], [WY + .27, WZ + .42], [WY - .27, WZ + .42], [WY - .27, WZ - .42]].map(([y, z]) => [WALL + .06, y, z]), e = [[-47.95, WZ + .1], [-47.95, WZ + 1.15], [-48.95, WZ + 1.1], [-48.95, WZ + .12]].map(([x, z]) => [x, F + .015, z]), pos = [], col = []; const v = (p, k) => { pos.push(...p); col.push(k, k, k); }; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; v(a[i], 1); v(e[i], .1); v(e[j], .1); v(a[i], 1); v(e[j], .1); v(a[j], 1); }
    const beam = new THREE.BufferGeometry(); beam.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); beam.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const glow = o => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, ...o }); this.beam = new THREE.Mesh(beam, glow({ vertexColors: true })); this.beam.renderOrder = 3; G.add(this.beam);
    const spot = new THREE.BufferGeometry(); spot.setAttribute('position', new THREE.Float32BufferAttribute([...e[0], ...e[3], ...e[1], ...e[1], ...e[3], ...e[2]], 3)); spot.setAttribute('uv', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1], 2)); this.spot = new THREE.Mesh(spot, glow({ map: paint(128, 128, g => { g.filter = 'blur(5px)'; g.fillStyle = '#fff'; g.fillRect(12, 12, 104, 104); g.fillStyle = 'rgba(0,0,0,.72)'; for (let k = 1; k < 6; k++) g.fillRect(8, k * 21, 112, 5); }) })); this.spot.renderOrder = 2; G.add(this.spot); this.scene.add(G);
  }
  // Only while the film is there: the furniture costs nothing during the game.
  show(on) { if (on && !this.g) this.build(); this.on = on; if (this.g) this.g.visible = on; }
  // The lamp of the station hangs in the cell now, and the window follows the hour. main.js asks every frame.
  light(hut) {
    if (!this.on) return; const h = this.hour(), day = h > 5.6 && h < 18.4, low = h < 7.6 || h > 16.8; hut.position.set(...this.lamp); hut.intensity = day ? 6 : this.lamp === OUT ? 12 : 9; this.sky.material.color.set(day ? low ? '#ffd6a0' : '#dcefff' : '#33456e'); const c = day ? low ? '#ffc37a' : '#fff1d2' : '#7f9ede'; this.beam.material.color.set(c); this.beam.material.opacity = day ? .13 : .1; this.spot.material.color.set(c); this.spot.material.opacity = day ? .42 : .22;
  }

  // ---- where the player is, and how
  bench(s) { this.lamp = IN; const a = s.place('hero', -50.5, WZ, Math.PI / 2); a.floor = a.y = SEAT; a.face = Math.PI / 2; a.rest = 'sit'; return a; }
  floor(s) { this.lamp = IN; const a = s.place('hero', -48.75, 4.92, 0); a.floor = a.y = F + .02; a.rest = 'hurtsit'; return a; }
  bars(s) { this.lamp = OUT; const z = 6.555, a = s.place('hero', -47.53, z, Math.PI / 2); a.floor = a.y = F; a.tweak = p => { for (const i of [0, 1]) reach(p, i, hand.set(i ? .245 : -.245, .46, .335), .3); }; return a; }
  // Three ways to spend a night. Each one: the officer says his line, then a quiet picture of the player.
  async night(s, police, n = this.turn++ % 3) {
    const T = s.portrait; this.show(true); s.quick = false;
    if (n === 0) { // on the bench, under the window
      const hero = this.bench(s), p = police(-48.15, 9.8, Math.PI + .26); hero.rest = 'sit'; s.fade(false); s.shot([-49.07, 1.5, 6.4], [-48.17, 1.38, 9.7], { to: [-49.07, 1.5, 6.2], fov: T ? 38 : 40, time: 5 }); await s.talk('cell', { wide: 'keep' }); p.shown = false; hero.rest = 'sit';
      await s.shot([-47.75, 1.62, 7.75], [-50.3, 1.3, 6.05], { to: [-48.1, 1.5, 7.35], look: [-50.35, 1.25, 6.0], fov: 43, time: 3.4 });
    } else if (n === 1) { // standing, both hands on the bars
      const hero = this.bars(s); police(-46.0, 5.35, -.9); s.fade(false); this.two(s, 5); await s.talk('cell', { wide: 'keep' }); s.dismiss('police'); hero.face = Math.PI / 2; 
      await s.shot([-45.3, 1.62, 6.62], [-47.5, 1.55, 6.55], { to: [-45.75, 1.64, 6.6], fov: 34, time: 3.2 });
    } else { // late, on the mat, in the light of the moon
      s.look?.(23.2); const hero = this.floor(s), p = police(-48.15, 9.8, Math.PI + .26); s.fade(false); s.shot([-49.07, 1.14, 6.4], [-48.17, 1.38, 9.7], { to: [-49.07, 1.18, 6.2], fov: T ? 38 : 40, time: 5 }); await s.talk('cell', { wide: 'keep' }); p.shown = false; hero.rest = 'hurtsit';
      await s.shot([-47.6, 1.7, 8.0], [-49.0, .75, 5.1], { to: [-47.9, 1.35, 7.4], look: [-48.95, .72, 5.0], fov: 46, time: 3.6 });
    }
  }
  // The sun comes in before the door opens.
  async morning(s) { const a = this.bench(s); a.rest = 'sit'; s.fade(false); await s.shot([-48.0, 1.75, 7.9], [-50.3, 1.35, 6.05], { to: [-48.4, 1.6, 7.4], fov: 46, time: 2.4 }); }
  // The other end of the story: a friend comes to the bars, and later the player is alone.
  visit(s, who) { this.show(true); this.bars(s); s.focus = { x: -49.4, z: 6.9 }; s.place(who, -46.05, 5.5, -.95); return this.two(s, 3.4); }
  // Both of them, one on each side of the bars. On an upright phone from farther along the wall, so nobody is cut off.
  two(s, time) { return s.portrait ? s.shot([-42.7, 1.7, 5.05], [-46.7, 1.2, 6.0], { to: [-43.0, 1.66, 5.05], fov: 42, time }) : s.shot([-43.9, 1.62, 7.5], [-46.85, 1.34, 6.05], { to: [-44.2, 1.6, 7.3], fov: 42, time }); }
  alone(s) { this.bench(s); return s.shot([-48.1, 1.5, 7.4], [-50.3, 1.25, 6.0], { to: [-47.7, 1.85, 8.2], look: [-50.2, 1.3, 5.9], fov: 42, end: 52, time: 24, soft: false }); }
}
