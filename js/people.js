// People: a sculpted head, clothes with a cut to them, and jointed limbs. Poses are in models.js.
import * as THREE from 'three';
import { M } from './builder.js';
const { sin, cos, abs, max, min, PI, exp, sqrt, sign } = Math, step = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// A smooth sheet from fn(row, column). Rows run top to bottom, columns to the right as seen from outside.
function sheet(rows, cols, fn, { closed = false, keep } = {}) {
  const p = [], ix = [], w = closed ? cols : cols + 1; for (let i = 0; i <= rows; i++) for (let j = 0; j < w; j++) p.push(...fn(i / rows, j / cols));
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * w + j, d = i * w + (j + 1) % w, b = a + w, c = d + w; ix.push(a, b, c, a, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; i < N.count; i++) if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < .5) N.setXYZ(i, 0, 1, 0);
  if (keep) { const out = []; for (let i = 0; i < ix.length; i += 3) if (ix.slice(i, i + 3).some(k => keep(k))) out.push(...ix.slice(i, i + 3)); g.setIndex(out); } return g.toNonIndexed();
}
const mix3 = (t, a, b, c) => t < .45 ? a + (b - a) * step(.1, .45, t) : b + (c - b) * step(.45, 1.45, t), curve = table => v => { let i = 1; while (i < table.length - 1 && table[i][0] < v) i++; const [a, A] = table[i - 1], [b, B] = table[i]; return A + (B - A) * step(a, b, v); };

// Head surface, in metres from its centre. turn 0 is straight ahead.
const H = .118, spot = (x, y, cx, cy, sx, sy) => exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2);
function skull(turn, y, female) {
  const s = max(0, 1 - abs(y / H) ** 2.3) ** .476, f = y < 0 ? sqrt(max(0, 1 - abs(y / H) ** 5)) : s, jaw = 1 - (female ? .3 : .24) * step(-.005, -.085, y), c = cos(turn), back = 1 - .34 * step(.01, -.09, y);
  return [(female ? .072 : .076) * s * jaw * sin(turn), y, c > 0 ? .089 * f * c ** .82 : .101 * s * back * c];
}
function face(turn, y, female) {
  const p = skull(turn, y, female); if (cos(turn) <= .1) return p; const x = abs(p[0]), k = female ? .8 : 1;
  const nose = y > .03 || y < -.04 ? 0 : step(.03, -.022, y) * step(-.037, -.027, y), mouth = -.056 + .0035 * (x / .022) ** 2;
  p[2] += -.0105 * spot(x, y, .031, .009, .016, .0125) + .0055 * k * spot(x, y, .028, .031, .024, .009) + .0235 * nose * exp(-((x / (.0085 + .004 * step(.02, -.025, y))) ** 2)) + .008 * spot(x, y, .0125, -.0265, .0062, .0065)
    + .0045 * spot(x, y, .046, -.012, .017, .016) + .0055 * spot(x, y, 0, mouth + .0055, .02, .0045) + .0065 * spot(x, y, 0, mouth - .0065, .017, .0055) - .004 * spot(x, y, 0, mouth, .023, .0022) - .0035 * spot(x, y, 0, -.075, .02, .006) + .007 * k * spot(x, y, 0, -.094, .02, .014);
  return p;
}
const ROWS = [.118, .114, .104, .09, .074, .058, .045, .036, .028, .02, .012, .004, -.004, -.012, -.019, -.0255, -.031, -.036, -.041, -.046, -.0505, -.0535, -.0565, -.06, -.064, -.069, -.075, -.083, -.092, -.101, -.109, -.115, -.118], shapes = new Map(), once = (k, f) => { if (!shapes.has(k)) shapes.set(k, f()); return shapes.get(k); };
const around = t => { const u = t * 2 - 1; return PI * (.38 * u + .62 * u ** 3); }; // more columns across the face
const headShape = (female, fine) => once(`head${female}${fine}`, () => { const n = ROWS.length - 1; return sheet(fine ? n * 2 : n, fine ? 56 : 26, (v, u) => { const r = v * n, i = min(n - 1, r | 0); return face(around(u), ROWS[i] + (ROWS[i + 1] - ROWS[i]) * (r - i), female); }, { closed: true }); });
const onFace = (x, y, female, lift = 0) => { const w = skull(PI / 2, y, female)[0], p = face(Math.asin(max(-1, min(1, x / w))), y, female); p[2] += lift; return p; };

// Hair and caps are the head pushed outwards above a line that depends on the direction.
const LINE = { short: curve([[0, .067], [.7, .063], [1, .05], [1.22, .014], [1.4, .008], [1.52, .034], [1.75, .03], [1.95, -.03], [2.3, -.06], [3.2, -.066]]), long: curve([[0, .078], [.45, .06], [.9, .032], [1.2, .004], [1.6, -.008], [1.9, -.04], [2.3, -.075], [3.2, -.08]]), cap: curve([[0, .053], [1.57, .036], [3.2, .018]]), neck: curve([[0, .064], [.7, .058], [1, .04], [1.25, .0], [1.45, -.03], [1.7, -.06], [2.2, -.085], [3.2, -.09]]), fringe: curve([[0, .046], [.6, .044], [.95, .03], [1.2, -.02], [1.45, -.075], [1.9, -.088], [2.3, -.092], [3.2, -.094]]) };
const shell = (kind, thick, female, fine, curl = 0) => once(`${kind}${female}${fine}${thick}${curl}`, () => { const R = fine ? 44 : 18, C = fine ? 48 : 24, line = LINE[kind], show = []; return sheet(R, C, (v, u) => {
  const turn = (u * 2 - 1) * PI, low = kind === 'cap' ? line(abs(turn)) : -.095, y = kind === 'cap' ? H - (H - low) * v ** 1.25 : H + (low - H) * v ** 1.1, e = kind === 'cap' ? 1 : step(-.002, .009, y - line(abs(turn))), p = skull(turn, y, female), up = max(0, y / H);
  show.push(e > .02); const bump = curl * e * (sin(turn * 17 + 3 * sin(y * 90)) * sin(y * 210 + turn * 5) + sin(turn * 29 - y * 130) * .5), o = -.005 + (thick + .005) * e + bump, r = sqrt(p[0] ** 2 + p[2] ** 2) || 1; return [p[0] * (1 + o / max(r, .03)), y + o * up * 1.1 + (kind === 'cap' ? .008 * up * up : 0), p[2] * (1 + o / max(r, .03)) + (kind === 'cap' ? .006 * up * max(0, cos(turn)) : 0)];
}, { closed: true, keep: k => show[k] }); });
const peak = fine => once(`peak${fine}`, () => [0, 1].map(under => sheet(5, fine ? 22 : 12, (v, u) => { const q = (under ? 1 - u : u) * 2 - 1, t = q * 1.12, p = skull(t, .052), k = 1.13 + .05 * min(1, v * 4); return [p[0] * (k + .03 * v), LINE.cap(abs(t)) + .02 - .017 * v - .012 * q * q * v - under * .003, p[2] * k + .004 + .07 * v * sqrt(max(0, 1 - q * q * .93))]; })));

// Torso cross-sections: height, half width, half depth, forward shift.
const CUT = { male: [[.535, .05, .047, -.004], [.512, .078, .063, -.004], [.492, .122, .078, -.004], [.47, .16, .087, -.003], [.44, .177, .094, -.002], [.39, .186, .104, .002], [.3, .176, .117, .007], [.17, .163, .11, .005], [.04, .16, .108, .003], [-.05, .17, .12, 0], [-.095, .176, .128, 0]], female: [[.535, .046, .044, -.004], [.512, .067, .056, -.004], [.492, .104, .069, -.004], [.47, .137, .08, -.003], [.44, .153, .088, 0], [.39, .158, .103, .008], [.31, .152, .118, .016], [.17, .128, .095, .005], [.06, .132, .098, 0], [-.07, .16, .114, -.004], [-.165, .172, .12, -.004]] };
const trunk = (kind, v, turn, out = 0) => { const L = CUT[kind], r = v * (L.length - 1), i = min(L.length - 2, r | 0), f = r - i, k = L[i].map((a, q) => a + (L[i + 1][q] - a) * f), c = cos(turn), s = sin(turn), e = .84; return [sign(s) * abs(s) ** e * (k[1] + out), k[0], sign(c) * abs(c) ** e * (k[2] + out) + k[3]]; };
const level = (kind, y) => { const L = CUT[kind]; let i = 0; while (i < L.length - 2 && L[i + 1][0] > y) i++; return (i + (L[i][0] - y) / (L[i][0] - L[i + 1][0])) / (L.length - 1); };

// Everything above the hips, at the heights the old figures used: hips 0, head centre .7.
export function drawBody(b, look, skin) {
  const fine = !!look.fine, plain = !!look.plain, fem = !!look.female, kind = fem ? 'female' : 'male', put = (g, c, x = 0, y = 0, z = 0, o = {}) => b.add(g, c, x, y, z, 1, 1, 1, { shade: 0, ...o }), Y = .673, dark = (c, k) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
  put(once(`trunk${kind}${fine}`, () => sheet(fine ? 22 : 12, fine ? 28 : 18, (v, u) => trunk(kind, v, (u * 2 - 1) * PI), { closed: true })), look.top, 0, 0, 0, { shade: .16, low: -.16, high: .3 });
  if (look.stripe) { const s = new THREE.Color(look.stripe), t = new THREE.Color(look.top), n = b.c.length, from = n - once(`trunk${kind}${fine}`).attributes.position.count * 3, k = [s.r, s.g, s.b].map((v, i) => v / Math.max(.004, [t.r, t.g, t.b][i])); for (let i = from; i < n; i += 18) { let y = 0; for (let q = 1; q < 18; q += 3) y += b.p[i + q] / 6; if (((y + .2) / .057 | 0) % 2) for (let q = 0; q < 18; q++) b.c[i + q] *= k[q % 3]; } }
  b.lathe(0, 0, -.006, [[.062, .49], [.052, .525], [.0475, .56], [.0475, .6], [.052, .65]], skin, { shade: 0, sz: 1.02 }).ball(0, -.05, 0, .142, .11, .092, look.bottom);
  if (plain) { // seen through a window: simple head and hair only
    const g = once(`plain${fem}`, () => sheet(9, 12, (v, u) => face((u * 2 - 1) * PI, H - 2 * H * v, fem), { closed: true })), h = once(`plainhair${fem}`, () => sheet(7, 12, (v, u) => { const t = (u * 2 - 1) * PI, y = H - (H - LINE[fem ? 'long' : 'short'](abs(t))) * v, p = skull(t, y, fem); return [p[0] * 1.12, y + .012 * max(0, y / H), p[2] * 1.12]; }, { closed: true }));
    put(g, skin, 0, Y, .01).add(h, look.hair, 0, Y, .01, 1, 1, 1, { shade: 0 }); for (const s of [-1, 1]) b.box(s * .031, Y + .006, .092, .014, .007, .006, '#15100e'); return;
  }
  if (!fem) { // folded collar, open throat, button strip and pocket
    put(once('collar', () => sheet(4, 26, (v, u) => { const t = .3 + u * (2 * PI - .6), front = max(0, cos(t)) ** 3, r = .0525 + .021 * v; return [sin(t) * r * 1.03, .561 - .042 * v - front * (.012 + .026 * v), cos(t) * r - .004 + front * .012 * v]; })), look.top, 0, 0, 0, { m: 0 });
    put(once('throat', () => sheet(5, 6, (v, u) => { const p = trunk('male', level('male', .5345 - .068 * v), (u * 2 - 1) * .8 * (1 - v), .0035); return p; })), skin); const seam = dark(look.top, .8);
    if (!look.stripe) put(once('strip', () => sheet(16, 2, (v, u) => trunk('male', level("male", .468 - .552 * v), (u * 2 - 1) * .1, .0025))), dark(look.top, .92)); for (let i = 0; i < 6; i++) { const p = trunk('male', level('male', .43 - i * .094), 0, .004); b.ball(...p, .0058, .0058, .0022, '#e9e4d6', { shade: 0 }); }
    if (fine && !look.stripe) { put(once('pocket', () => sheet(5, 5, (v, u) => trunk('male', level('male', .385 - .1 * v - .012 * v * (1 - abs(u * 2 - 1))), .38 + u * .46, .003))), dark(look.top, .93)); put(once('flap', () => sheet(1, 5, (v, u) => trunk('male', level('male', .39 - .012 * v), .37 + u * .48, .0045))), seam); }
  }
  if (look.prop === 'office') put(once('tie', () => sheet(12, 4, (v, u) => { const w = v < .1 ? .05 + v * .2 : .075 + .1 * v - max(0, v - .9) * 1.5; return trunk('male', level('male', .478 - .36 * v), (u * 2 - 1) * w, .007); })), '#a3241c');
  if (look.sash) { // the fall of the sari: across the front to one shoulder, then down the back
    const band = (key, a, z, wide) => put(once(key, () => sheet(16, 6, (v, u) => trunk('female', level('female', max(-.16, min(.5, .47 - (key === 'fall' ? .5 : .62) * v + (u - .5) * -wide))), a + (z - a) * v + (u - .5) * .5, .007))), look.sash);
    band('drape', 1.0, -1.25, .11); put(once('tail', () => sheet(12, 6, (v, u) => trunk('female', level('female', .478 - .61 * v), 2.05 + (u - .5) * (.75 + .25 * v), .008))), look.sash); put(once('over', () => sheet(8, 6, (v, u) => trunk('female', level('female', .5 - .035 * v), .85 + u * 1.5, .008))), look.sash);
  }
  const start = b.p.length, from = b.c.length; put(headShape(fem, fine), skin, 0, Y, 0); // tint lips, eye sockets, and the shaved jaw
  for (let i = from; i < b.c.length; i += 3) { const x = abs(b.p[i]), y = b.p[i + 1] - Y, z = b.p[i + 2]; if (z < 0) { b.c[i] *= .94; b.c[i + 1] *= .94; b.c[i + 2] *= .94; continue; } const m = -.056 + .0035 * (x / .022) ** 2, lip = min(1, 1.25 * exp(-((x / .021) ** 4) - ((y - m) / .0092) ** 4)), line = exp(-((x / .023) ** 4) - ((y - m) / .002) ** 2), eye = spot(x, y, .031, .01, .02, .013), jaw = fem ? 0 : step(-.03, -.05, y) * .1 + .06 * exp(-((x / .025) ** 2) - ((y + .041) / .006) ** 2), blush = spot(x, y, .044, -.02, .018, .018), k = (1 - .5 * line) * (1 - .2 * eye) * (1 - jaw) * (1 - .22 * step(-.095, -.115, y)); b.c[i] *= k * (1 - lip * (fem ? -.06 : .1)) * (1 + .06 * blush); b.c[i + 1] *= k * (1 - lip * (fem ? .5 : .32)); b.c[i + 2] *= k * (1 - lip * (fem ? .4 : .24)); }
  const cap = (a, n) => once(`lid${a}${fine}`, () => new THREE.SphereGeometry(1, fine ? 18 : 9, fine ? 7 : 3, 0, PI * 2, 0, a).toNonIndexed()), brow = fem ? .0026 : .0042;
  for (const s of [-1, 1]) {
    const [, , z] = onFace(.031, .009, fem), X = s * .031, E = Y + .0095, C = z - .0075, R = .0132, small = once(`eye${fine}`, () => new THREE.SphereGeometry(1, fine ? 18 : 9, fine ? 14 : 6).toNonIndexed());
    b.add(small, '#e9e4da', X, E, C, R * 1.1, R, R, { shade: 0 }).add(small, '#3b2114', X - s * .0004, E, C + R * .86, .0061, .0061, .0025, { shade: 0, m: M.glass }).add(small, '#070504', X - s * .0004, E, C + R * .93, .003, .003, .0019, { shade: 0, m: M.glass }); if (fine) b.add(small, '#ffffff', X + .0018, E + .0022, C + R * 1.07, .0011, .0011, .0006, { shade: 0 });
    b.add(cap(.98), dark(skin, .84), X, E, C, R * 1.24, R * 1.1, R * 1.13, { shade: 0, rx: .17, rz: s * -.06 }).add(cap(.8), dark(skin, .9), X, E, C, R * 1.2, -R * 1.08, R * 1.09, { shade: 0, rx: -.12 });
    b.add(once(`lash${fine}`, () => new THREE.TorusGeometry(1, .055, fine ? 5 : 3, fine ? 16 : 7, PI * .8).rotateZ(PI * .1).rotateX(PI / 2).toNonIndexed()), '#120c0a', X, E + R * .52, C + R * .1, R * 1.06, R * (fem ? 1.6 : 1), -R * 1.0, { shade: 0, rx: 0, quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, PI, 0)) });
    put(once(`brow${s}${fem}`, () => sheet(2, 9, (v, u) => { const q = s > 0 ? u : 1 - u, x = .0125 + q * .038, y = .0305 + .0085 * sin(q * 2.5) - q * .003 + (.5 - v) * brow * 2 * (1 - q * .72); return onFace(s * x, y, fem, .0016); })), look.hair, 0, Y);
    b.add(small, skin, s * (fem ? .072 : .0765), Y - .004, -.006, .0085, .029, .0175, { shade: 0, ry: s * .35, rx: -.12, rz: s * -.1 }).add(small, dark(skin, .68), s * (fem ? .0775 : .082), Y - .002, -.0035, .0048, .017, .009, { shade: 0, ry: s * .35, rx: -.12 });
    b.add(small, dark(skin, .38), s * .0058, Y - .0325, onFace(.0058, -.03, fem)[2] - .001, .003, .0018, .003, { shade: 0 });
  }
  if (look.moustache) put(once('tache', () => sheet(3, 14, (v, u) => { const q = u * 2 - 1; return onFace(q * .026, -.0385 - .0045 * q * q - v * .0085 * (1 - .75 * q * q), false, .0012 + .0035 * sin(v * PI) * (1 - q * q)); })), look.hair, 0, Y);
  // Hair: styles for men are crop, short, curly, long, knot and bald. For women bun, plait, loose, bob, pony and curly.
  const style = look.style ?? (fem ? 'bun' : 'short'), under = look.cap || look.brim || look.santa, line = fem ? style === 'bob' || style === 'loose' ? 'fringe' : 'long' : style === 'long' ? 'neck' : 'short', thick = under ? .006 : { crop: .0045, curly: .019, bob: .019, loose: .015, long: .014 }[style] ?? (fem ? .013 : .0105);
  const hair = b.c.length; if (style !== 'bald') put(shell(line, thick, fem, fine, style === 'curly' && !under ? .0042 : 0), look.hair, 0, Y); for (let i = hair; i < b.c.length; i += 3) { const t = Math.atan2(b.p[i], b.p[i + 2]), k = .86 + .22 * sin(t * 37 + b.p[i + 1] * 60); b.c[i] *= k; b.c[i + 1] *= k; b.c[i + 2] *= k; }
  const lock = { shade: .25 }; if (fem && ['bun', 'curly'].includes(style)) b.ball(0, Y - .025, -.122, .046, .046, .036, look.hair, lock);
  if (style === 'knot') b.ball(0, Y + .1, -.075, .034, .03, .034, look.hair, lock).ball(0, Y + .078, -.066, .024, .02, .024, look.hair, lock);
  if (style === 'plait') { b.ball(0, Y - .035, -.112, .038, .034, .03, look.hair, lock); for (let k = 0; k < 9; k++) b.ball((k % 2 ? 1 : -1) * .008, Y - .07 - k * .037, [-.108, -.1, -.1, -.108, -.114, -.118, -.12, -.12, -.118][k], .026 - k * .0012, .027, .02, look.hair, lock); b.ball(0, Y - .4, -.118, .017, .009, .016, '#c8372b', lock).ball(0, Y - .425, -.118, .013, .025, .012, look.hair, lock); }
  if (style === 'pony') { b.ball(0, Y + .045, -.108, .03, .028, .026, look.hair, lock).ball(0, Y + .042, -.125, .018, .02, .012, '#2f7f86', lock); for (let k = 0; k < 6; k++) b.ball(0, Y + .02 - k * .037, -.138 - sin(k * .55) * .012, .03 - k * .0032, .034, .024 - k * .002, look.hair, lock); }
  if (style === 'loose') { const at = b.c.length; put(once(`fall${fine}`, () => sheet(10, fine ? 26 : 16, (v, u) => { const t = 1.28 + u * (2 * PI - 2.56), back = max(0, -cos(t)), y = .02 - .235 * v - .03 * v * back, r = .094 + .012 * v, ease = step(0, .25, v); return [sin(t) * (r - .006 * v) * (1 + .1 * sin(v * 3)), y, cos(t) * (.112 - .012 * ease) - .012 * v * back - .004]; })), look.hair, 0, Y); put(once(`fallin${fine}`, () => sheet(10, fine ? 26 : 16, (v, u) => { const t = 2 * PI - 1.28 - u * (2 * PI - 2.56), back = max(0, -cos(t)), y = .02 - .235 * v - .03 * v * back, r = .088 + .012 * v; return [sin(t) * r, y, cos(t) * .1 - .012 * v * back - .004]; })), dark(look.hair, .7), 0, Y); for (let i = at; i < b.c.length; i += 3) { const t = Math.atan2(b.p[i], b.p[i + 2]), k = .84 + .24 * sin(t * 41); b.c[i] *= k; b.c[i + 1] *= k; b.c[i + 2] *= k; } }
  if (look.beard && !fem) { // stubble darkens the jaw, the others are a layer on it
    const kind = look.beard, wide = kind === 'goatee' ? .42 : 1.5, o = kind === 'stubble' ? .0012 : kind === 'goatee' ? .008 : .0105, hue = kind === 'stubble' ? `#${new THREE.Color(skin).lerp(new THREE.Color(look.hair), .42).getHexString()}` : look.hair, at = b.c.length;
    put(once(`beard${kind}${fine}`, () => { const show = [], R = fine ? 20 : 12, C = fine ? 40 : 20; return sheet(R, C, (v, u) => { const t = (u * 2 - 1) * wide, top = kind === 'goatee' ? -.066 : mix3(abs(t), -.067, -.044, .012), y = top + (-.1175 - top) * v, p = face(t, y, false), e = min(1, min(v * 7, (1 - abs(u * 2 - 1)) * 7)), r = Math.hypot(p[0], p[2]) || 1, k = -.003 + (o + .003) * e; show.push(e > .02); return [p[0] * (1 + k / max(.03, r)), y - (kind === 'full' ? .007 * v * e : 0), p[2] * (1 + k / max(.03, r))]; }, { keep: k => show[k] }); }), hue, 0, Y); if (kind !== 'stubble') for (let i = at; i < b.c.length; i += 3) { const k = .85 + .2 * sin(b.p[i] * 420 + b.p[i + 1] * 160); b.c[i] *= k; b.c[i + 1] *= k; b.c[i + 2] *= k; }
  }
  if (look.glasses) { const sun = look.glasses === 'dark', rim = sun ? '#17171a' : '#2a1d18', z = onFace(.031, .009, fem)[2] + .0085; for (const s of [-1, 1]) { b.add(once(`rim${fine}`, () => new THREE.TorusGeometry(1, .085, fine ? 7 : 4, fine ? 26 : 12).toNonIndexed()), rim, s * .032, Y + .008, z, .0215, .0185, .02, { shade: 0, m: M.paint, ry: s * .14 }); if (sun) b.add(once(`lens${fine}`, () => new THREE.SphereGeometry(1, fine ? 20 : 10, 8).toNonIndexed()), '#101114', s * .032, Y + .008, z, .0212, .0182, .003, { shade: 0, m: M.glass, ry: s * .14 }); b.rod([s * .0525, Y + .012, z - .004], [s * .083, Y + .014, -.004], .0017, rim, { shade: 0 }); } b.rod([-.0115, Y + .0125, z + .001], [.0115, Y + .0125, z + .001], .0018, rim, { shade: 0 }); }
  if (look.brim) { const c = look.brim, w = dark(c, .9); b.lathe(0, Y + .052, -.004, [[.098, 0], [.1, .05], [.092, .085], [.06, .104], [0, .108]], c, { shade: 0, sz: 1.14 }).lathe(0, Y + .05, -.004, [[.1, .004], [.16, .002], [.196, -.012], [.196, -.016], [.16, -.004], [.1, -.002]], w, { shade: 0, sz: 1.08 }).lathe(0, Y + .056, -.004, [[.1025, 0], [.1025, .022]], look.top, { shade: 0, sz: 1.14 }); }
  if (look.santa) { // a red hat that flops to one side, with a white band and a bobble
    const red = '#b3201a', wool = '#f6f3ea', o = { shade: 0, sz: 1.14 }; b.lathe(0, Y + .05, -.006, [[.1, 0], [.099, .045], [.086, .085], [.062, .118], [.034, .136], [0, .142]], red, o); let p = [0, Y + .175, -.012]; [[.034, .021, -.012, .05], [.074, .012, -.03, .042], [.108, -.018, -.045, .033], [.13, -.058, -.056, .025]].forEach(([x, y, z, r]) => { const q = [x, Y + .175 + y, -.012 + z]; b.rod(p, q, r, red); p = q; }); b.ball(p[0] + .008, p[1] - .035, p[2] - .004, .03, .03, .03, wool, { shade: 0 }).lathe(0, Y + .044, -.006, [[.098, 0], [.116, .004], [.121, .018], [.117, .033], [.098, .038]], wool, o);
  }
  if (look.cap) { const at = b.c.length; put(shell('cap', look.style === 'curly' ? .021 : .0165, false, fine), look.cap, 0, Y); for (let i = at; i < b.c.length; i += 3) { const t = Math.atan2(b.p[i], b.p[i + 2]), k = 1 - .16 * step(.985, 1, abs(cos(t * 3))) - .12 * step(.066, .05, b.p[i + 1] - Y); b.c[i] *= k; b.c[i + 1] *= k; b.c[i + 2] *= k; } const [top, under] = peak(fine); put(top, dark(look.cap, .92), 0, Y).add(under, dark(look.cap, .55), 0, Y, 0, 1, 1, 1, { shade: 0 }).ball(0, Y + .1465, 0, .0085, .005, .0085, look.cap); }
  for (let i = start + 2; i < b.p.length; i += 3) b.p[i] += .01; // the head sits a little forward
}

// Limb pieces hang down from their joint.
export function drawArm(upper, lower, look, skin, s, handless) {
  const c = look.top, long = look.sleeves;
  upper.lathe(0, 0, 0, long ? [[.04, -.262], [.043, -.2], [.048, -.09], [.051, -.04], [.049, .002], [.036, .03], [.002, .044]] : [[.036, -.168], [.0525, -.174], [.0505, -.1], [.052, -.04], [.0495, .002], [.036, .03], [.002, .044]], c, { shade: .1 });
  if (!long) upper.lathe(0, 0, 0, [[.033, -.262], [.0345, -.22], [.038, -.15], [.039, -.1]], skin, { shade: 0 });
  lower.ball(0, 0, 0, long ? .0415 : .0348, long ? .0415 : .0348, long ? .0415 : .0348, long ? c : skin, { shade: 0 }).lathe(0, 0, 0, long ? [[.031, -.236], [.034, -.2], [.041, -.08], [.041, 0]] : [[.0225, -.25], [.0235, -.215], [.031, -.13], [.0375, -.055], [.0345, 0]], long ? c : skin, { shade: 0 }); if (long) lower.lathe(0, 0, 0, [[.0225, -.255], [.024, -.22]], skin, { shade: 0 });
  if (!handless) drawHand(lower, look, skin, s);
}
// Palm faces the thigh, thumb forward. up moves it from the elbow to the wrist. grip curls the fingers round something of that radius.
export const WRIST = .25, HOLD = r => r + .0135;
export function drawHand(lower, look, skin, s, up = 0, grip = 0) {
  lower.ball(0, up - .284, .004, .0145, .044, .0305, skin, { shade: 0 }); if (up) lower.ball(0, 0, 0, .0225, .024, .0225, skin, { shade: 0 });
  if (grip) {
    const cx = -s * HOLD(grip), cy = up - .305, R = grip + .0075, at = (a, z) => [cx + s * R * cos(a), cy - R * sin(a), z], bar = (list, z, r) => { for (let i = 1; i < list.length; i++) lower.rod(at(list[i - 1], z), at(list[i], z), r, skin); };
    for (const [z, far] of [[-.0215, 2.35], [-.0085, 2.7], [.0045, 2.75], [.0175, 2.5]]) bar([.3, .3 + (far - .3) * .36, .3 + (far - .3) * .7, far], z, .0072); lower.rod([0, up - .262, .02], at(-.75, .031), .0088, skin); bar([-.75, -1.3, -1.9], .031, .0082); return;
  }
  const f = look.fine ? [[-.0165, .05], [-.0055, .061], [.0065, .065], [.0185, .058]] : [[-.01, .055], [.012, .06]], r = look.fine ? .0068 : .0115;
  for (const [z, l] of f) lower.rod([0, up - .31, z + .004], [-s * .008, up - .31 - l * .55, z * 1.08 + .005], r, skin).rod([-s * .008, up - .31 - l * .55, z * 1.08 + .005], [-s * .021, up - .31 - l * .95, z * 1.05 + .005], r * .9, skin); lower.rod([-s * .004, up - .268, .026], [-s * .012, up - .312, .046], .0078, skin);
}
export function drawLeg(upper, lower, look, skin) {
  const bare = look.skirt, c = bare ? skin : look.bottom;
  upper.lathe(0, 0, 0, bare ? [[.048, -.41], [.056, -.25], [.068, -.03], [.05, .03]] : [[.058, -.41], [.066, -.3], [.076, -.1], [.073, -.02], [.05, .04]], bare ? look.bottom : c, { shade: .08 }); const k = bare ? .0485 : .0615; lower.ball(0, 0, 0, k, k, k, c, { shade: 0 });
  lower.lathe(0, 0, 0, bare ? [[.03, -.42], [.034, -.34], [.05, -.15], [.044, 0]] : [[.05, -.428], [.056, -.434], [.055, -.36], [.058, -.18], [.058, 0]], c, { shade: .06, sz: 1.06 });
  const shoe = look.shoes ?? '#3a2618'; lower.ball(0, -.469, .058, .044, .013, .112, '#1c1512', { shade: 0 }).ball(0, -.469, -.024, .04, .013, .054, '#1c1512', { shade: 0 }); if (bare) { lower.ball(0, -.445, .05, .036, .022, .095, skin, { shade: 0 }); for (const s of [-1, 1]) lower.rod([s * .038, -.455, .035], [0, -.428, .085], .007, shoe); } else lower.ball(0, -.448, .062, .041, .034, .105, shoe, { shade: .1 }).ball(0, -.435, -.022, .038, .04, .05, shoe, { shade: .1 });
}

// A mouth that opens and eyes that blink, for people seen close up. talk: 0 to 1, blink: 0 or 1.
export function liveFace(p, material) {
  const { look, torso } = p.userData, fem = !!look.female, skin = ['#8b5a3c', '#a56e49', '#74492f'][look.skin ?? 1] ?? look.skin, tone = k => { const c = new THREE.Color(skin).multiplyScalar(k), g = new THREE.SphereGeometry(1, 14, 10).toNonIndexed(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('m', new THREE.BufferAttribute(new Float32Array(n).fill(k < .5 ? M.matte : M.skin), 1)); return new THREE.Mesh(g, material); };
  const Y = .673, mouth = tone(.16), lids = [-1, 1].map(() => tone(.88)), m = onFace(0, -.056, fem); mouth.position.set(0, Y - .057, m[2] + .0085); torso.add(mouth, ...lids);
  [-1, 1].forEach((s, i) => { const z = onFace(.031, .009, fem)[2]; lids[i].position.set(s * .031, Y + .0095, z + .003); lids[i].scale.set(.0166, .0148, .0153); });
  mouth.visible = lids[0].visible = lids[1].visible = false; mouth.scale.set(.0165, .001, .0036);
  return { set(talk, blink) { mouth.visible = talk > .06; mouth.scale.set(.0165 - .004 * talk, .001 + .0085 * talk, .0036); lids[0].visible = lids[1].visible = blink; }, gone() { for (const o of [mouth, ...lids]) { o.removeFromParent(); o.geometry.dispose(); } } };
}
