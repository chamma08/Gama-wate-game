// The children's park, between the temple road and the police road: houses and hedges at both ends, big trees, and a playground on sand.
// The lawn itself, the hall and the four trees at the back are in town.js.
import * as THREE from 'three';
import { Builder, M, gloss, random, paintTwoSided } from './builder.js';
import { cottage, hedge, grove } from './field.js';

const Y = .17, PI = Math.PI, TREES = [[-29.8, -51.2, 1.15], [-30.2, -42.9, 1.25], [-30.6, -33, 1.1], [-102, -52.6, 1.1], [-102.2, -43.2, 1.2], [-101.6, -33.4, 1.15], [-70.4, -29.9, .95], [-43.6, -29.9, .9], [-93.5, -29.9, .9]];
export class Park {
  constructor(scene, solid) {
    const g = this.group = new THREE.Group(), b = new Builder(M.plain), town = new Builder(), r = random(8), cloth = new Builder(M.cloth); scene.add(g); g.add(...grove(TREES, solid).children);
    [[-31, -47.2, -PI / 2, 6.4, '#f7c65b', '#a3442b', '#2f7d55'], [-31, -38, -PI / 2, 6.4, '#9cc3dd', '#17798a', '#c0623a'], [-101.2, -48, PI / 2, 6.2, '#f2b5a0', '#c0623a', '#17798a'], [-101.2, -38.2, PI / 2, 6.2, '#cfe0a4', '#2f7d55', '#9a6238']].forEach(([x, z, h, w, wall, trim, door]) => { town.at(x, Y, z, h, () => cottage(town, w, wall, trim, door)); for (let k = -3; k <= 3; k++) for (const q of [-1.6, 0, 1.6]) solid(x + q, z + k, .8); });
    town.at(-33, 0, -55, 0, () => { const w = 7, d = 6; town.box(0, .16, 0, w, 3, d, '#fbf0d6', { m: M.plaster }).box(0, .16, 0, w + .05, .8, d + .05, '#4f8fc9').box(-w / 2 - .02, .16, -.2, .1, 2.2, 1.1, '#2b5f9e').box(1, .16, d / 2 + .01, 1.1, 2.2, .1, '#2b5f9e'); for (const z of [-1.9, 1.6]) town.box(-w / 2 - .01, 1.2, z, .1, 1.15, 1.25, '#fff6e0').box(-w / 2 - .04, 1.28, z, .1, .98, 1.05, '#2d4a55'); town.box(-1.6, 1.2, d / 2, 1.7, 1.15, .1, '#fff6e0').box(-1.6, 1.28, d / 2 + .03, 1.5, .98, .1, '#2d4a55'); });
    town.low = true; const H = (...a) => hedge(town, ...a, r, Y); H(-34.4, -51, -34.4, -44.6); H(-34.2, -41.6, -34.2, -35.2); H(-97.9, -52, -97.9, -45); H(-97.9, -41.4, -97.9, -34.6); H(-83, -59, -71, -59.1); H(-61, -59.1, -50, -59); H(-86, -29, -76, -29); H(-61, -29, -49, -29); town.low = false;
    // A path right across, and a round one where the big tree in the middle stands.
    const o = { shade: 0 }, path = '#b99b72'; town.box(-66, Y - .055, -43.6, 60, .07, 2, path, o).box(-68, Y - .055, -36, 2, .07, 14, path, o).cyl(-68, Y - .05, -43.6, 4.6, .066, path, { seg: 32, shade: 0 });
    this.play(b, solid, cloth); this.seats(b, solid);
    for (const m of [town.mesh(), b.mesh({ material: gloss }), cloth.mesh({ material: paintTwoSided, cast: false }), grove([[-68, -43.6, 1.35]], solid).children].flat()) g.add(m);
    for (const m of g.children) { m.updateMatrix(); m.matrixAutoUpdate = false; }
  }
  play(b, solid, cloth) {
    const X = -52, Z = -46.5, P = { m: M.paint }, bar = (a, c, r, k) => b.rod(a, c, r, k, P); b.box(X, Y - .06, Z, 19, .085, 11, '#dfc282', { shade: 0, m: M.sand }); for (const s of [-1, 1]) b.box(X, Y - .05, Z + s * 5.5, 19.2, .16, .14, '#8a6a48').box(X + s * 9.5, Y - .05, Z, .14, .16, 11, '#8a6a48');
    // Swings
    { const x = X - 5, z = Z - 2.4; for (const s of [-1, 1]) { for (const k of [-1, 1]) bar([x + s * 2.3, Y, z + k * .9], [x + s * 2.1, Y + 2.5, z], .045, '#c8372b'); solid(x + s * 2.2, z, .9); } bar([x - 2.25, Y + 2.5, z], [x + 2.25, Y + 2.5, z], .05, '#e2b13c'); for (const [k, q] of [[-1, .22], [1, -.12]]) { for (const j of [-.24, .24]) b.rod([x + k + j, Y + 2.48, z], [x + k + j, Y + .5, z + q], .009, '#555a5e', { m: M.chrome }); b.round(x + k, Y + .47, z + q, .56, .05, .24, .02, '#1f4585', P); } }
    // The slide
    { const x = X + 4.4, z = Z - 2.6; for (const s of [-.4, .4]) { bar([x - 1.0, Y, z + s], [x - .6, Y + 1.75, z + s], .035, '#2e7d5b'); bar([x - .6, Y + 1.7, z + s], [x - .6, Y + 2.45, z + s], .03, '#2e7d5b'); bar([x + .3, Y, z + s], [x + .3, Y + 1.7, z + s], .04, '#2e7d5b'); } for (let k = 1; k < 7; k++) b.rod([x - 1 + k * .06, Y + k * .25, z - .4], [x - 1 + k * .06, Y + k * .25, z + .4], .022, '#e2b13c', P); b.box(x - .15, Y + 1.7, z, .95, .05, .84, '#2f6fb3', P); let p = [x + .3, Y + 1.74, z]; for (let k = 1; k <= 8; k++) { const t = k / 8, q = [x + .3 + 3 * t, Y + 1.74 - 1.5 * Math.sin(t * PI / 2) ** 1.25, z]; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) + .03; b.box((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z, l, .04, .56, '#f0b429', { ...P, rz: Math.atan2(q[1] - p[1], q[0] - p[0]) }); for (const s of [-.29, .29]) bar([p[0], p[1] + .1, z + s], [q[0], q[1] + .1, z + s], .03, '#c8372b'); p = q; } for (const k of [-.6, .4, 1.4, 2.4, 3.1]) solid(x + k, z, .5); }
    // A seesaw, a climbing arch and three painted tyres
    { const x = X - 4.6, z = Z + 2.6; b.rod([x, Y, z - .3], [x, Y + .5, z], .05, '#2f6fb3', P).rod([x, Y, z + .3], [x, Y + .5, z], .05, '#2f6fb3', P).box(x, Y + .48, z, 3.6, .06, .26, '#c8372b', { ...P, rz: .16 }); for (const s of [-1, 1]) b.rod([x + s * 1.35, Y + .52 + s * .22, z - .16], [x + s * 1.35, Y + .78 + s * .22, z - .16], .018, '#23262b').rod([x + s * 1.35, Y + .52 + s * .22, z + .16], [x + s * 1.35, Y + .78 + s * .22, z + .16], .018, '#23262b').rod([x + s * 1.35, Y + .78 + s * .22, z - .16], [x + s * 1.35, Y + .78 + s * .22, z + .16], .018, '#23262b'); for (const k of [-1.2, 0, 1.2]) solid(x + k, z, .45); }
    { const x = X + 2.6, z = Z + 2.8, R = 1.5; for (const s of [-.45, .45]) for (let k = 0; k < 10; k++) { const a = k / 10 * PI, c = (k + 1) / 10 * PI; bar([x + Math.cos(a) * R, Y + Math.sin(a) * R, z + s], [x + Math.cos(c) * R, Y + Math.sin(c) * R, z + s], .032, '#8a2f8f'); } for (let k = 1; k < 10; k++) { const a = k / 10 * PI; bar([x + Math.cos(a) * R, Y + Math.sin(a) * R, z - .45], [x + Math.cos(a) * R, Y + Math.sin(a) * R, z + .45], .024, '#e2b13c'); } for (const s of [-1, 1]) solid(x + s * R, z, .5); }
    ['#c8372b', '#f0b429', '#2f6fb3'].forEach((c, i) => { b.add(new THREE.TorusGeometry(.3, .1, 8, 18).toNonIndexed(), c, X + 6.4 + i * .85, Y + .16, Z + 3.4, 1, 1, 1, { ...P, shade: 0 }); solid(X + 6.4 + i * .85, Z + 3.4, .35); });
    for (let i = 0; i < 14; i++) { const x = X - 9 + i * 18 / 13, y = Y + 2.9 - Math.sin(PI * (i / 13 * 2 % 1)) * .4; cloth.tri([x - .2, y, Z - 5.5], [x + .2, y, Z - 5.5], [x, y - .4, Z - 5.5], ['#d8281c', '#ffc31f', '#fff6e0', '#17798a', '#2f7d55'][i % 5]); } for (const k of [-9, 0, 9]) { b.cyl(X + k, Y, Z - 5.5, .045, 3, '#8a6a48', { seg: 7 }); solid(X + k, Z - 5.5, .12); }
  }
  seats(b, solid) {
    for (const [x, z, h] of [[-73.4, -43.6, PI / 2], [-68, -49, 0], [-62.6, -46.6, 0], [-84, -45.4, 0], [-84, -41.8, PI], [-52, -39.4, PI]]) { b.at(x, Y, z, h, () => { b.box(0, .4, 0, 1.9, .06, .42, '#a9783f').box(0, .66, -.24, 1.9, .3, .05, '#a9783f', { rx: -.12 }); for (const s of [-1, 1]) b.box(s * .75, 0, 0, .08, .4, .4, '#4f5458').box(s * .75, .4, -.23, .07, .56, .05, '#4f5458'); }); for (const k of [-.6, 0, .6]) solid(x + (h % PI ? 0 : k), z + (h % PI ? k : 0), .35); }
    // A bin, a water tap, and a stone ring round the big tree to sit on
    b.cyl(-64, Y, -41.8, .26, .8, '#2e7d5b', { m: M.paint, top: 1.1 }).cyl(-72.6, Y, -40.8, .3, .7, '#cfc8b8').rod([-72.6, Y + .7, -40.8], [-72.6, Y + 1.05, -40.8], .025, '#b9bcc0', { m: M.chrome }).rod([-72.6, Y + 1.05, -40.8], [-72.38, Y + 1.0, -40.8], .02, '#b9bcc0', { m: M.chrome }); solid(-64, -41.8, .35); solid(-72.6, -40.8, .4);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI; b.box(-68 + Math.cos(a) * 1.55, Y, -43.6 + Math.sin(a) * 1.55, .34, .42, .62, k % 2 ? '#cfc8b8' : '#beb6a4', { ry: -a, m: M.matte }); } solid(-68, -43.6, 1.75);
  }
}
