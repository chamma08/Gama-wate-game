// Fishing from the jetty or at the lake: choose how far to cast, wait for a bite, then bring the fish in without breaking the line.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { pose, settle, reach } from './models.js';
import { board, clamp, ease } from './sport.js';
import { save, store } from './save.js';
import { stash, worth, JETTY } from './farm.js';
import { FISHING as F, rupees } from './text.js';
import { sfx } from './audio.js';

// kg from and to, rupees for a kilo, how often it bites, colours and shape
export const FISH = {
  sea: { salaya: { kg: [.1, .35], per: 420, w: 5, c: ['#6f8ea3', '#dfe6e6'], s: [.24, .2] }, parawa: { kg: [.6, 3], per: 190, w: 3.2, c: ['#8fa3ab', '#e6e3cf'], s: [.46, .42] }, balaya: { kg: [1.5, 4], per: 150, w: 2, c: ['#2f4a74', '#c9d2d8'], s: [.52, .3] }, thora: { kg: [2, 7], per: 300, w: .9, far: .55, c: ['#4f6f8a', '#d8dfe2'], s: [.85, .19] }, thalapath: { kg: [12, 26], per: 150, w: .22, far: .75, c: ['#1f3a68', '#c4ccd6'], s: [1.35, .2], sail: true } },
  lake: { petiya: { kg: [.05, .2], per: 420, w: 3.5, c: ['#a9a05a', '#e2dcae'], s: [.2, .4] }, thilapiya: { kg: [.3, 1.1], per: 190, w: 4.5, c: ['#6f7a6a', '#cfcfb8'], s: [.36, .46] }, lula: { kg: [.5, 1.9], per: 290, w: 2, c: ['#4a4a34', '#c9b98a'], s: [.52, .2] }, anda: { kg: [.5, 2], per: 260, w: 1, far: .4, c: ['#4f4a32', '#b9a870'], s: [.85, .1] }, walaya: { kg: [3, 9], per: 200, w: .5, far: .65, c: ['#5f6a70', '#d6d3c4'], s: [1.05, .22] } },
};
export const PLACES_ = { sea: { x: JETTY.x, z: JETTY.z1 - .75, h: 0, y: -.42, floor: JETTY.y }, lake: { x: 170.5, z: 5.6, h: 0, y: .02, floor: -.04 } };
const bodies = new Map();
// A fish that points along +y with its mouth up, so it can hang from the line.
export function fishShape(kind) {
  if (bodies.has(kind)) return bodies.get(kind); const f = FISH.sea[kind] ?? FISH.lake[kind], b = new Builder(); if (!f) { b.round(0, -.13, 0, .1, .26, .03, .02, '#7a3a2a').rod([-.04, -.03, .02], [0, .05, .035], .008, '#2b2b2f').rod([.04, -.03, .02], [0, .05, .035], .008, '#2b2b2f'); const g = b.geometry(); bodies.set(kind, g); return g; }
  const [l, k] = f.s, [back, belly] = f.c, r = l * k * .5, o = { shade: 0, m: M.paint }, ring = (y, a) => [r * a, y]; b.lathe(0, 0, 0, [ring(-l * .93, .12), ring(-l * .8, .3), ring(-l * .6, .72), ring(-l * .4, 1), ring(-l * .22, .95), ring(-l * .1, .68), ring(-l * .02, .28), [0, 0]], back, { ...o, sx: .42 }).lathe(0, 0, r * .16, [ring(-l * .85, .12), ring(-l * .6, .62), ring(-l * .4, .9), ring(-l * .22, .86), ring(-l * .1, .56), [0, -l * .03]], belly, { ...o, sx: .43 });
  const fin = (a, c, d) => b.tri(a, c, d, back).tri(d, c, a, back); fin([0, -l * .9, 0], [0, -l * 1.16, r * .95], [0, -l * 1.0, 0]); fin([0, -l * .9, 0], [0, -l * 1.0, 0], [0, -l * 1.16, -r * .95]); fin([0, -l * .24, -r * .85], [0, -l * (f.sail ? .3 : .42), -r * (f.sail ? 3.1 : 1.6)], [0, -l * .72, -r * .55]); fin([0, -l * .5, r * .85], [0, -l * .66, r * 1.45], [0, -l * .68, r * .6]); if (f.sail) b.rod([0, -.01, 0], [0, l * .28, 0], .008, back, o);
  for (const s of [-1, 1]) b.ball(s * r * .3, -l * .115, -r * .12, r * .08, r * .13, r * .13, '#f3efe2', { shade: 0 }).ball(s * r * .35, -l * .115, -r * .12, r * .06, r * .07, r * .07, '#0c0c0e', { shade: 0, m: M.glass }); const g = b.geometry(); bodies.set(kind, g); return g;
}
// The rod is a row of short pieces, so it can bend.
export function rod() {
  const g = new THREE.Group(), parts = []; let at = g; const N = 7, L = 2.35; for (let i = 0; i < N; i++) { const j = new THREE.Group(), b = new Builder(), r = .0125 - i * .0014, l = L / N; if (i) j.position.y = l; b.rod([0, 0, 0], [0, l, 0], r, i ? '#2b1f16' : '#8a5a2c'); if (!i) b.rod([0, -.28, 0], [0, .02, 0], .017, '#1c1c1f').cyl(.045, .02, 0, .035, .045, '#c9cdd0', { rz: Math.PI / 2, m: M.chrome }); else if (i % 2) b.ring(0, l * .9, .012, .012, .002, '#c9cdd0', { rx: Math.PI / 2 }); const m = b.mesh({ material: gloss }); m.castShadow = true; j.add(m); at.add(j); at = j; parts.push(j); } const tip = new THREE.Object3D(); tip.position.y = L / N; at.add(tip); return { g, parts, tip };
}

export function openFishing({ scene, hero, input, touch, result, shake, where, night = () => 0, wet = () => 0 }) {
  const P = PLACES_[where], floorY = P.floor, R = rod(), float = new THREE.Group(), fish = new THREE.Mesh(new THREE.BufferGeometry(), gloss), tip = new THREE.Vector3(), end = new THREE.Vector3(), start = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3(), look = { p: new THREE.Vector3(), l: new THREE.Vector3(), f: 50 };
  { const b = new Builder(M.plain); b.ball(0, .02, 0, .055, .05, .055, '#f3efe6', { shade: 0 }).ball(0, .05, 0, .053, .05, .053, '#d8281c', { shade: 0 }).cyl(0, .08, 0, .008, .11, '#d8281c'); float.add(b.mesh()); } scene.add(float, fish); fish.visible = float.visible = false; fish.castShadow = true;
  const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 3), 3)), new THREE.LineBasicMaterial({ color: '#f4f4f0', transparent: true, opacity: .75 })); line.frustumCulled = false; scene.add(line);
  const rings = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return { m, t: 9 }; }); let ringNo = 0; const ripple = (x, z, size = 1) => { const r = rings[ringNo++ % 4]; r.t = 0; r.size = size; r.m.position.set(x, P.y + .03, z); };
  hero.userData.hips.add(R.g); let phase = 'ready', t = 0, T = 0, now = 0, power = 0, tension = 0, dist = 1, slack = 0, over = 0, bite = 0, nibble = 9, fight = null, burst = 0, pull = 0, tilt = .9, bend = 0, cut = true, leave = () => {}, alive = true, last = null, count = 0, earned = 0, far = 0, side = 0;
  const go = p => { phase = p; t = 0; }, D = where === 'sea' ? [6, 15] : [6, 13], landing = p => ({ x: P.x + side, z: P.z + D[0] + (D[1] - D[0]) * p });
  const show = () => { board.score(count, rupees(worth()), 0); }, say = (note, keys, hot) => { board.note(note); board.keys(...(keys ?? ['', '']), hot); };
  board.open({ us: F.caught, them: F.worth, leave: F.stop }); show();
  function choose() { const list = Object.entries(FISH[where]).filter(([, f]) => far >= (f.far ?? 0)).map(([k, f]) => [k, f, f.w * (f.far ? 1 + (far - f.far) * 2 : 1) * (k === 'thalapath' && night() < .3 ? .5 : 1)]); if (Math.random() < .05) return { k: 'shoe', kg: .4, hard: .1 }; let n = Math.random() * list.reduce((s, l) => s + l[2], 0); for (const [k, f, w] of list) if ((n -= w) <= 0) { const q = Math.random() ** 1.6, kg = f.kg[0] + (f.kg[1] - f.kg[0]) * q; return { k, f, kg, hard: clamp(.16 + Math.log2(1 + kg) * .17, .15, .95) }; } const [k, f] = list[0]; return { k, f, kg: f.kg[0], hard: .15 }; }
  function lose(text) { sfx.sad(); board.big(text, 'bad'); board.meter(null); fish.visible = false; fight = null; go('lost'); }
  function land() {
    const { k, f, kg } = fight; board.meter(null); fish.geometry = fishShape(k); fish.visible = true; float.visible = false; count++; sfx.splash(1); const v = f ? Math.max(10, Math.round(kg * f.per / 5) * 5) : 0; if (f) { stash(k, 1, v); save.caught++; const best = kg > (save.fish[k] ?? 0); if (best) save.fish[k] = Math.round(kg * 100) / 100; store(); earned += v; last = { name: F.names[k], kg, v, best }; sfx.cheer(kg > 3 ? .8 : .3); } else last = { name: F.names.shoe, v: 0 };
    show(); board.big(last.name, 'good'); go('show');
  }
  const press = () => {
    if (!alive) return; if (phase === 'ready') { go('aim'); T = 0; } else if (phase === 'aim' && t > .15) { power = .5 - .5 * Math.cos(T * 2.6); far = power; side = (Math.random() - .5) * 2.4; board.meter(null); go('cast'); sfx.swish(); }
    else if (phase === 'wait' && t > .5) { if (bite <= 0 && bite > -1.15) { fight = choose(); go('fight'); tension = .42; dist = 1; slack = over = 0; burst = 1; pull = 0; sfx.splash(.7); shake(.02); board.big(F.hooked, 'good'); } else { say(F.early); board.big(F.early); sfx.swish(); float.visible = false; go('lost'); } }
    else if (phase === 'show' && t > .8) { fish.visible = false; go('ready'); }
  };
  return {
    get focus() { return { x: P.x, z: P.z + 1.5 }; }, get phase() { return phase; }, get bite() { return bite; }, get tension() { return tension; }, get last() { return last; }, get dist() { return dist; }, get kind() { return fight?.k; }, set onLeave(f) { leave = f; }, press(k) { if (k === 'a') press(); },
    tick(dt) {
      now += dt; t += dt; const hold = !!input.hold; hero.visible = true; let want = .95, crook = 0;
      if (phase === 'ready') { float.visible = false; board.say(''); say(touch === 'touch' ? F.start.touch : F.start.keys, [F.cast, '']); }
      if (phase === 'aim') { T += dt; const m = .5 - .5 * Math.cos(T * 2.6); board.meter(m, .72, 1); say(touch === 'touch' ? F.aim.touch : F.aim.keys, [F.throw, '']); want = 1.9 + m * .5; }
      if (phase === 'cast') { say('', ['', '']); const k = clamp(t / .95, 0, 1), to = landing(power); want = t < .16 ? 2.5 : .5; if (t > .14) { float.visible = true; if (!start.y) start.copy(tip); float.position.set(start.x + (to.x - start.x) * k, start.y + (P.y - start.y) * k + Math.sin(k * Math.PI) * (1.6 + power * 2.4), start.z + (to.z - start.z) * k); } if (k >= 1) { start.set(0, 0, 0); ripple(to.x, to.z, 1.1); sfx.splash(.5); bite = (2 + Math.random() * 4.8) * (1 - .45 * wet()); nibble = .8 + Math.random() * 1.4; go('wait'); } }
      if (phase === 'wait') {
        const to = landing(power), was = bite; bite -= dt; nibble -= dt; const on = bite <= 0 && bite > -1.15; if (was > 0 && bite <= 0) { ripple(to.x, to.z, 1.5); sfx.splash(.8); board.big('!', 'good'); } if (nibble < 0 && bite > .8) { nibble = .9 + Math.random() * 2; ripple(to.x, to.z, .5); sfx.drop(); } float.position.set(to.x, P.y + Math.sin(now * 2.2) * .018 - (on ? .14 + Math.sin(now * 25) * .03 : nibble > .7 ? 0 : 0), to.z);
        say(on ? F.now : F.wait, [F.hook, ''], on); if (bite < -1.15) { float.position.y = P.y; board.big(F.gone); bite = 2.2 + Math.random() * 4; nibble = 1; }
      }
      if (phase === 'fight') {
        // The fish pulls in bursts. Reel while it rests, let go while it pulls.
        burst -= dt; if (burst < 0) { pull = pull ? 0 : 1; burst = pull ? .5 + Math.random() * (.5 + fight.hard) : .9 + Math.random() * 1.5; if (pull) { sfx.splash(.35); ripple(float.position.x, float.position.z, 1.2); } }
        const h = fight.hard; tension += dt * (hold ? .34 + h * .2 + pull * (.55 + h * .75) : pull ? .1 + h * .2 : -.5); tension = clamp(tension, 0, 1.05); if (hold) { dist -= dt * (.27 - h * .12) * (pull ? .35 : 1); if ((T += dt) > .11) { T = 0; sfx.reel(); } } else if (pull) dist = Math.min(1.15, dist + dt * .05 * (1 + h)); slack = tension < .06 ? slack + dt : 0; over = tension >= 1 ? over + dt : 0; board.meter(tension / 1.05, .24, .8);
        const to = landing(power), k = clamp(dist, 0, 1.15), sway = Math.sin(now * (1.3 + pull * 2.4)) * (.5 + h) * k; float.position.set(P.x + (to.x - P.x) * k + sway, P.y - .05 - pull * .08, P.z + 1.1 + (to.z - P.z - 1.1) * k); if (Math.random() < dt * (pull ? 5 : 1.2)) ripple(float.position.x, float.position.z, .6 + h);
        say(pull ? F.ease : F.reel, [F.pull, ''], hold); want = 1.25 - pull * .22; crook = .1 + tension * .26; if (over > .22) lose(F.broke); else if (slack > 1.5) lose(F.slipped); else if (dist <= 0) land();
      }
      if (phase === 'show') { want = 1.35; crook = .04; const kg = last.kg ? `${last.kg.toFixed(last.kg < 1 ? 2 : 1)} kg` : ''; say([last.name, kg, last.v ? rupees(last.v) : '', last.best ? F.best : ''].filter(Boolean).join(', '), [F.again, '']); }
      if (phase === 'lost' && t > 1.7) go('ready');
      // The figure: both hands on the rod, swinging it back and forward.
      tilt += (want - tilt) * ease(phase === 'cast' ? 16 : 7, dt); bend += (crook - bend) * ease(9, dt); pose(hero, 'idle', now * .8); const { hips, torso } = hero.userData, e = tilt; torso.rotation.x += phase === 'fight' ? -.1 - tension * .12 : 0; hero.position.set(P.x, floorY, P.z); hero.rotation.set(0, P.h, 0); const G = [-.05, .2 + Math.max(0, e - 1.2) * .22, .34 - Math.max(0, e - 1.2) * .16]; R.g.position.set(...G); R.g.rotation.set(Math.PI / 2 - e, 0, 0); for (const [i, p] of R.parts.entries()) if (i) p.rotation.x = bend * (.6 + i * .12); const C = Math.cos(e), S = Math.sin(e); reach(hero, 0, a.set(G[0] - .015, G[1] + S * .02, G[2] + C * .02), .3); reach(hero, 1, c.set(G[0] + .02, G[1] - S * .19, G[2] - C * .19), .3); settle(hero, ease(16, dt)); void hips;
      hero.updateMatrixWorld(true); R.tip.getWorldPosition(tip); const show_ = phase === 'show'; if (show_) { end.set(tip.x - .05, tip.y - 1.4 + Math.sin(now * 2) * .02, tip.z - .1); fish.position.copy(end); fish.rotation.set(Math.sin(now * 5) * .1 * Math.max(0, 1 - t / 4), Math.PI / 2 + Math.sin(now * 1.4) * .5, 0); } else if (float.visible) end.copy(float.position).setY(float.position.y + .08); else end.set(tip.x, tip.y - .8, tip.z);
      const A = line.geometry.attributes.position, sag = phase === 'wait' ? .5 : phase === 'cast' ? .8 : show_ || !float.visible ? 0 : Math.max(0, .5 - tension) * .7; for (let i = 0; i < 14; i++) { const k = i / 13; A.setXYZ(i, tip.x + (end.x - tip.x) * k, tip.y + (end.y - tip.y) * k - Math.sin(k * Math.PI) * sag * (1 - k * .4), tip.z + (end.z - tip.z) * k); } A.needsUpdate = true; for (const r of rings) { r.t += dt; const k = r.t / 1.3; r.m.visible = k < 1; if (k < 1) { r.m.scale.setScalar(r.size * (.12 + k * .9)); r.m.material.opacity = .55 * (1 - k); } }
    },
    place(camera, dt, portrait) {
      const f = float.position, front = phase === 'show', k = cut ? 1 : ease(front ? 3.4 : 2.6, dt); cut = false; const y = floorY; if (front) { a.set(P.x + (portrait ? .7 : 1.5), y + 1.5, P.z + (portrait ? 4.4 : 3.5)); c.set(P.x + .05, y + 1.35, P.z + .5); } else { const w = float.visible && phase !== 'cast' ? clamp((f.z - P.z) / 14, 0, 1) : .6; a.set(P.x + (portrait ? .7 : 1.75), y + 2.15, P.z - (portrait ? 3.6 : 3.0)); c.set(P.x + (portrait ? .1 : .25) + side * .3 * w, y + .75 - w * .35, P.z + 3.4 + w * 4); }
      look.p.lerp(a, k); look.l.lerp(c, k); if (k === 1) { look.p.copy(a); look.l.copy(c); } camera.position.copy(look.p); camera.lookAt(look.l); const v = portrait ? 62 : 50; if (camera.fov !== v) { camera.fov = v; camera.updateProjectionMatrix(); }
    },
    close() { alive = false; R.g.removeFromParent(); float.removeFromParent(); fish.removeFromParent(); line.removeFromParent(); line.geometry.dispose(); for (const r of rings) r.m.removeFromParent(); board.keys('', ''); board.meter(null); if (earned) result(count, earned); return { x: P.x, z: P.z - .6, h: P.h + Math.PI }; },
  };
}
