// Bones, flesh and colours of the wilder animals: water buffalo, cat, toque macaque, elephant, and the birds.
import * as THREE from 'three';
import { M } from './builder.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = (a, b, v) => { const k = clamp((v - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const both = f => [-1, 1].flatMap(s => f(s, s < 0 ? 'L' : 'R')), C = c => new THREE.Color(c);
const noise = (x, y, z, f, o = 0) => Math.sin(x * f + o) * Math.cos(z * f * .8 + o * 2) + Math.sin(y * f * .9 + z * f * .5 + o * 3) * .6;
const wild = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5; return s - Math.floor(s); };

// Flat feathers and other thin strips, seen from both sides. side: the direction of its width.
export function strip(b, pts, wide, side, colour, kind = M.plain) {
  const S = new THREE.Vector3(...side).normalize(), P = pts.map(p => new THREE.Vector3(...p)), n = P.length - 1, a = new THREE.Vector3(), up = new THREE.Vector3(), c = new THREE.Color();
  const put = (p, N, k) => { b.p.push(p.x, p.y, p.z); b.n.push(N.x, N.y, N.z); b.c.push(k[0], k[1], k[2]); b.k.push(kind); };
  for (let i = 0; i < n; i++) {
    a.subVectors(P[i + 1], P[i]); up.crossVectors(S, a).normalize(); const dn = up.clone().negate(), w0 = wide(i / n), w1 = wide((i + 1) / n), k0 = c.set(colour(i / n)).toArray(), k1 = c.set(colour((i + 1) / n)).toArray();
    const A = P[i].clone().addScaledVector(S, -w0), B = P[i].clone().addScaledVector(S, w0), D = P[i + 1].clone().addScaledVector(S, w1), E = P[i + 1].clone().addScaledVector(S, -w1);
    for (const [p, k] of [[A, k0], [E, k1], [D, k1], [A, k0], [D, k1], [B, k0]]) put(p, dn, k); for (const [p, k] of [[A, k0], [D, k1], [E, k1], [A, k0], [B, k0], [D, k1]]) put(p, up, k);
  }
}

const scaled = (K, s, slim = 1) => ({ cell: K.cell * s, loose: K.loose * s, tall: K.tall * s, size: K.size.map(p => p.map(v => v * s)), bones: K.bones.map(([n, p, ...q]) => [n, p, ...q.map(v => v * s)]), flesh: K.flesh.map(([n, ...q]) => { const w = q[9]; return [n, ...q.slice(0, 6).map(v => v * s), q[6] * s * slim, q[7] * s * slim, q[8] * s, ...(w ? [w] : [])]; }) });
const swap = (K, bones, flesh, gone) => { K.bones = K.bones.map(b => bones[b[0]] ? [b[0], b[1], ...bones[b[0]]] : b); K.flesh = [...flesh, ...K.flesh.filter(f => !gone.includes(f[0]))]; return K; };

// A bird: a body with a neck in two parts, a head and two legs. The shanks, beak and feathers are drawn separately.
const bird = ({ cell, tall, size, body, tail, neck, bend, head, thigh, soft: k = .03, m }) => ({
  cell, tall, size, loose: cell * 1.6, m, bones: [['body', null, 0, body[1], 0], ['n1', 'body', ...neck.slice(0, 3)], ['n2', 'n1', ...bend.slice(0, 3)], ['head', 'n2', ...head.slice(0, 3)], ...both((s, q) => [['leg' + q, 'body', s * thigh[0], thigh[1], thigh[2]]])],
  flesh: [['body', ...body, k], ...(tail ? [['body', ...tail, k]] : []), ['n1', ...neck, k], ['n2', ...bend, k * .7], ['head', ...head, k * .5], ...both((s, q) => [['leg' + q, s * thigh[0], thigh[1], thigh[2], s * thigh[3], thigh[4], thigh[5], thigh[6], thigh[7], k * .5]])],
});

export function moreKinds(KIND) {
  // Water buffalo: a cow without the hump and dewlap, heavier, lower, with great swept horns.
  { const K = scaled(KIND.cow, 1.02, 1.05); K.flesh = K.flesh.filter((f, i) => i !== 4 && i !== 6); KIND.buffalo = K; K.size = [[-.42, -.02, -1.06], [.42, 1.5, 1.42]]; }
  // House cat
  KIND.cat = swap(scaled(KIND.dog, .56, 1.03), { head: [0, .325, .19], jaw: [0, .319, .219], t1: [0, .264, -.155], t2: [0, .285, -.245], t3: [0, .345, -.3] }, [
    ['neck', 0, .26, .1, 0, .322, .17, .05, .04, .03, .95], ['head', 0, .341, .2, 0, .339, .216, .05, .0465, .012, 1.06], ['head', -.011, .3235, .245, .011, .3235, .245, .019, .019, .014], ['jaw', 0, .312, .219, 0, .309, .242, .017, .013, .01],
    ['t1', 0, .264, -.15, 0, .285, -.245, .0155, .0135, .014], ['t2', 0, .285, -.245, 0, .345, -.3, .0135, .0125, .008], ['t3', 0, .345, -.3, 0, .43, -.31, .0125, .0115, .008]], ['neck', 'head', 'jaw', 't1', 't2', 't3']);
  Object.assign(KIND.cat, { size: [[-.09, -.004, -.335], [.09, .46, .28]], tall: .28, cell: .0068 });
  // Toque macaque (රිලවා)
  KIND.monkey = {
    cell: .0105, size: [[-.18, -.01, -.8], [.18, .67, .44]], loose: .014, tall: .42,
    bones: [['hips', null, 0, .4, -.2], ['spine', 'hips', 0, .41, -.06], ['chest', 'spine', 0, .41, .07], ['neck', 'chest', 0, .44, .17], ['head', 'neck', 0, .505, .25], ['jaw', 'head', 0, .487, .3], ['t1', 'hips', 0, .425, -.26], ['t2', 't1', 0, .46, -.42], ['t3', 't2', 0, .4, -.58], ...both((s, k) => [['fa' + k, 'chest', s * .066, .4, .15], ['fb' + k, 'fa' + k, s * .082, .23, .13], ['fc' + k, 'fb' + k, s * .08, .05, .15], ['ha' + k, 'hips', s * .06, .38, -.2], ['hb' + k, 'ha' + k, s * .088, .22, -.1], ['hc' + k, 'hb' + k, s * .084, .05, -.22]])],
    flesh: [['hips', 0, .395, -.21, 0, .405, -.06, .074, .075, .03], ['spine', 0, .4, -.09, 0, .4, .05, .078, .082, .04], ['chest', 0, .395, .04, 0, .405, .14, .084, .078, .04, 1.05], ['neck', 0, .42, .13, 0, .505, .23, .068, .055, .05], ['head', 0, .54, .25, 0, .537, .266, .066, .061, .016, .98], ['head', -.016, .5515, .307, .016, .5515, .307, .019, .019, .012], ['head', 0, .514, .312, 0, .507, .343, .033, .026, .02, .95], ['jaw', 0, .491, .29, 0, .486, .334, .025, .019, .012, 1.05],
      ['t1', 0, .425, -.25, 0, .46, -.42, .021, .016, .02], ['t2', 0, .46, -.42, 0, .4, -.58, .016, .0145, .01], ['t3', 0, .4, -.58, 0, .28, -.7, .0145, .012, .01],
      ...both((s, k) => [['fa' + k, s * .064, .405, .15, s * .082, .23, .13, .045, .028, .035], ['fb' + k, s * .082, .23, .13, s * .08, .055, .15, .028, .017, .012], ['fc' + k, s * .08, .036, .154, s * .08, .02, .205, .018, .0135, .01, 1.25], ['ha' + k, s * .055, .385, -.2, s * .088, .22, -.1, .058, .033, .035], ['hb' + k, s * .088, .22, -.1, s * .084, .06, -.215, .032, .018, .014], ['hc' + k, s * .084, .04, -.222, s * .086, .02, -.13, .02, .0145, .012, 1.2]])],
  };
  // Elephant
  KIND.elephant = {
    cell: .05, m: M.hide, size: [[-.98, -.03, -1.95], [.98, 2.75, 2.32]], loose: .07, tall: 2.5,
    bones: [['hips', null, 0, 1.7, -.95], ['spine', 'hips', 0, 1.78, -.3], ['chest', 'spine', 0, 1.75, .3], ['neck', 'chest', 0, 1.88, .8], ['head', 'neck', 0, 2.05, 1.15], ['jaw', 'head', 0, 1.72, 1.32], ['k1', 'head', 0, 1.78, 1.7], ['k2', 'k1', 0, 1.3, 1.88], ['k3', 'k2', 0, .88, 1.9], ['k4', 'k3', 0, .5, 1.88], ['t1', 'hips', 0, 1.88, -1.5], ['t2', 't1', 0, 1.35, -1.7], ['t3', 't2', 0, .92, -1.71], ...both((s, k) => [['e' + k, 'head', s * .38, 2.12, 1.2], ['fa' + k, 'chest', s * .38, 1.55, .55], ['fb' + k, 'fa' + k, s * .42, .86, .55], ['fc' + k, 'fb' + k, s * .42, .22, .56], ['ha' + k, 'hips', s * .34, 1.5, -.95], ['hb' + k, 'ha' + k, s * .4, .84, -.78], ['hc' + k, 'hb' + k, s * .4, .26, -.96]])],
    flesh: [['hips', 0, 1.6, -1.05, 0, 1.68, -.3, .6, .74, .3, .98], ['spine', 0, 1.62, -.4, 0, 1.6, .3, .77, .74, .25], ['chest', 0, 1.68, .25, 0, 1.74, .72, .7, .54, .25, .96], ['neck', 0, 1.86, .7, 0, 2.02, 1.12, .48, .42, .22, .9], ['head', 0, 2.08, 1.16, 0, 1.98, 1.46, .43, .345, .14, .95], ...both(s => [['head', s * .15, 2.36, 1.17, s * .13, 2.3, 1.36, .22, .2, .16]]), ['head', 0, 1.95, 1.5, 0, 1.76, 1.7, .27, .205, .14],
      ['k1', 0, 1.76, 1.7, 0, 1.3, 1.88, .2, .15, .08], ['k2', 0, 1.3, 1.88, 0, .88, 1.9, .15, .12, .04], ['k3', 0, .88, 1.9, 0, .5, 1.88, .12, .095, .04], ['k4', 0, .5, 1.88, 0, .2, 1.96, .095, .072, .04], ['jaw', 0, 1.72, 1.28, 0, 1.5, 1.52, .17, .075, .08, .8], ['t1', 0, 1.88, -1.48, 0, 1.35, -1.7, .09, .05, .12], ['t2', 0, 1.35, -1.7, 0, .92, -1.71, .05, .034, .04], ['t3', 0, .92, -1.71, 0, .72, -1.71, .05, .045, .03, .5],
      ...both((s, k) => [['e' + k, s * .45, 2.14, 1.06, s * .6, 1.86, .84, .33, .27, .06, .13], ['e' + k, s * .6, 1.84, .86, s * .63, 1.58, .92, .25, .06, .06, .15], ['fa' + k, s * .36, 1.55, .55, s * .42, .86, .55, .31, .205, .22], ['fb' + k, s * .42, .86, .55, s * .42, .26, .56, .2, .175, .1], ['fc' + k, s * .42, .2, .57, s * .42, .1, .6, .185, .2, .08], ['ha' + k, s * .3, 1.45, -.98, s * .4, .84, -.78, .42, .205, .24], ['hb' + k, s * .4, .84, -.78, s * .4, .3, -.95, .2, .155, .1], ['hc' + k, s * .4, .22, -.95, s * .4, .1, -.92, .165, .185, .08]])],
  };
  const flesh = K => bird(K);
  KIND.hen = flesh({ cell: .0085, tall: .36, size: [[-.1, .08, -.27], [.1, .44, .2]], body: [0, .215, -.07, 0, .222, .06, .068, .076], tail: [0, .27, -.11, 0, .345, -.18, .05, .02], neck: [0, .25, .075, 0, .32, .12, .055, .035], bend: [0, .32, .12, 0, .368, .13, .034, .026], head: [0, .378, .133, 0, .377, .145, .0265, .024], thigh: [.036, .185, .005, .042, .115, .02, .036, .015] });
  KIND.rooster = flesh({ cell: .0095, tall: .48, size: [[-.12, .1, -.28], [.12, .58, .24]], body: [0, .275, -.08, 0, .295, .07, .075, .086], tail: [0, .335, -.12, 0, .41, -.17, .055, .03], neck: [0, .34, .09, 0, .43, .135, .066, .046], bend: [0, .43, .135, 0, .5, .14, .044, .031], head: [0, .514, .145, 0, .512, .16, .03, .027], thigh: [.042, .24, .005, .05, .145, .02, .044, .017] });
  KIND.crow = flesh({ cell: .0075, tall: .27, size: [[-.075, .06, -.2], [.075, .33, .17]], body: [0, .165, -.06, 0, .18, .045, .043, .054], tail: [0, .165, -.09, 0, .158, -.16, .032, .014], neck: [0, .2, .05, 0, .235, .075, .044, .034], bend: [0, .235, .075, 0, .255, .085, .033, .03], head: [0, .266, .092, 0, .264, .108, .0305, .026], thigh: [.022, .145, .004, .026, .085, .012, .024, .01] });
  KIND.egret = flesh({ cell: .0085, tall: .66, size: [[-.075, .22, -.22], [.075, .75, .24]], body: [0, .4, -.12, 0, .42, .04, .036, .056], tail: [0, .395, -.12, 0, .375, -.18, .032, .014], neck: [0, .44, .06, 0, .52, .125, .036, .0205], bend: [0, .52, .125, 0, .655, .085, .0195, .0155], head: [0, .672, .1, 0, .668, .13, .0205, .0155], thigh: [.02, .375, -.02, .022, .26, 0, .024, .009], soft: .03 });
  KIND.peacock = flesh({ cell: .013, tall: .95, m: M.paint, size: [[-.17, .18, -.36], [.17, .98, .34]], body: [0, .42, -.13, 0, .45, .09, .095, .112], tail: [0, .47, -.15, 0, .47, -.27, .075, .04], neck: [0, .52, .13, 0, .66, .215, .078, .044], bend: [0, .66, .215, 0, .84, .2, .042, .027], head: [0, .872, .208, 0, .868, .23, .031, .026], thigh: [.05, .38, -.01, .058, .21, .02, .058, .02] });
}

export const COATS = {
  water: ['#4b4643', '#6b625c', '#3a3533', '#242020'], ginger: ['#d08a45', '#f3e3c8', '#a45a20', '#7a3f16'], tabby: ['#8e8069', '#d8cdb6', '#4a3f33', '#2f2822'], patch: ['#efe9dc', '#fbf8f0', '#2a2523', '#c8752e'],
  rilawa: ['#9a6f42', '#e3d2b4', '#7a4f2a', '#5e3b24'], tusker: ['#77706b', '#c79d8c', '#5d5753', '#cfc3b2'],
  hen: ['#a9632f', '#d79a56', '#7a3f1c', '#3a2418'], blackhen: ['#2d2826', '#5b4c42', '#1e1b1b', '#141212'], whitehen: ['#efe7d8', '#fffaf0', '#d8ccb6', '#b7a88e'], rooster: ['#8f3414', '#e39a2c', '#c9591a', '#10261f'],
  crow: ['#17181c', '#7d7a78', '#101116', '#0b0b0d'], egret: ['#f6f4ee', '#ffffff', '#e4e0d5', '#d9b26a'], peacock: ['#0b3fa8', '#1fa39a', '#0d6b55', '#8a6a3a'],
};

// Each gets the colour so far, the point on the standing animal, how far it faces up, and its four coat colours.
export const DYE = {
  buffalo(c, x, y, z, ny, { pale, back, dark }) { c.lerp(back, soft(.2, 1, ny) * .5); c.lerp(pale, soft(-.2, -.8, ny) * soft(.5, .7, y) * .5); c.lerp(pale, soft(.6, .4, y) * .35 * soft(.1, .16, y)); if (y < .09) c.copy(dark); if (z > .5 && z < .72 && ny < -.1 && y > .75) c.lerp(pale, .8); if (z > 1.18) c.lerp(dark, soft(1.2, 1.25, z) * .8); c.lerp(C('#7a6650'), soft(.35, .9, noise(x, y, z, 5, 2)) * soft(1.0, .5, y) * .55); },
  cat(c, x, y, z, ny, { pale, back, dark, coat }) {
    if (coat === 'patch') { const n = noise(x, y, z, 17, .7); if (n > .55) c.copy(back); else if (n < -.75 && y > .2) c.copy(dark); }
    else { const wave = Math.sin(z * 95 + Math.sin(y * 30 + x * 14) * 1.3), top = soft(.17, .3, y), leg = y < .2 ? Math.sin(y * 160) : 0, tail = z < -.17 ? Math.sin((y + z) * 105) : 0; c.lerp(back, clamp(soft(.25, .8, z < -.17 ? tail : y < .19 ? leg : wave) * .75 * Math.max(top, .6), 0, 1)); c.lerp(back, soft(.85, 1, ny) * .35); if (z > .2 && y > .362) c.lerp(back, soft(.1, .6, Math.sin(x * 330)) * .7); }
    if (coat !== 'patch') c.lerp(pale, Math.max(soft(-.3, -.85, ny) * soft(.14, .18, y), soft(.036, .02, y), z > .21 ? soft(.334, .322, y) : 0)); if (z > .225 && y < .33) c.lerp(pale, .7);
  },
  monkey(c, x, y, z, ny, { pale, back, dark }) {
    c.lerp(back, soft(.1, 1, ny) * .55); c.lerp(pale, soft(-.1, -.75, ny) * .9); c.lerp(pale, .75 * soft(.12, .2, z) * soft(.235, .2, z) * soft(.46, .4, y) * soft(.3, .36, y)); if (y < .1) c.lerp(dark, .6 * soft(.1, .04, y)); if (z < -.27) c.lerp(dark, .3);
    const face = soft(.286, .302, z) * soft(.574, .56, y) * soft(.052, .04, Math.abs(x)) * soft(.468, .48, y); c.lerp(C('#c08a70'), face); if (face > .4) { c.lerp(C('#6b4636'), soft(.022, .008, Math.hypot((Math.abs(x) - .021) * .8, y - .542)) * .6); c.lerp(C('#5a3529'), soft(.007, .002, Math.abs(y - .4965 - x * x * 3)) * soft(.32, .335, z) * .85); }
  },
  elephant(c, x, y, z, ny, { pale, back, dark, ear }) {
    c.lerp(back, soft(-.2, -.9, ny) * .5 + soft(.35, .9, noise(x, y, z, 2.2, 1)) * .3); const spots = wild(Math.round(x * 24), Math.round(y * 24), Math.round(z * 24));
    // Only the skin that hangs from the ear bones turns pink, more towards the rim, and it fades into the grey.
    if (ear > .35) c.lerp(pale, soft(.35, .95, ear) * (soft(2.05, 1.55, y) * .5 + (spots > .55 ? .16 : 0))); if (z > 1.5) c.lerp(pale, (spots > .5 ? .4 : .12) * soft(1.5, 1.95, z)); c.lerp(C('#8d7355'), soft(.75, .1, y) * .45 + soft(.6, 1, ny) * soft(2.0, 2.3, y) * soft(.42, .3, Math.abs(x)) * .5);
    if (y < .13 && y > .02) { const a = Math.atan2(z - (z > 0 ? .59 : -.93), Math.abs(x) - .41); if (Math.cos(a * 7) > .15 && (z > 0 ? z > .62 : z > -.9)) c.lerp(dark, .85); } if (z < -1.6 && y < .95) c.set('#2a2624');
  },
  hen(c, x, y, z, ny, { pale, back, dark, fine }) { c.lerp(back, soft(.3, .9, ny) * .5); c.lerp(pale, soft(.26, .34, y) * soft(-.02, .1, z) * .8 + soft(-.2, -.8, ny) * .35); if (z < -.14) c.lerp(dark, .6); if (Math.sin(x * 260 + z * 40) * Math.sin(y * 240 + z * 210) > .35) c.multiplyScalar(.8); if (!fine && z > .125 && y > .355) c.set('#c23a2a'); },
  rooster(c, x, y, z, ny, { pale, back, dark, fine }) { if (y > .33 && z > 0) c.lerp(pale, .85 * soft(.33, .39, y)); c.lerp(back, .8 * soft(.035, -.02, z) * soft(-.1, .3, ny)); if (y < .28 || z > .06 && y < .35 && ny < .3) c.lerp(dark, .92); if (z < -.14) c.lerp(dark, .8); if (Math.sin(x * 210 + y * 60) * Math.sin(z * 190) > .3) c.multiplyScalar(.82); if (!fine && z > .145 && y > .49) c.set('#c22a22'); },
  crow(c, x, y, z, ny, { pale }) { c.lerp(pale, soft(.195, .215, y) * soft(.274, .25, y) * soft(.0, .03, z) * soft(.12, .098, z) * .85); },
  egret(c, x, y, z, ny, { back, dark }) { c.lerp(back, soft(0, -.9, ny) * .5); if (y > .66) c.lerp(dark, soft(.67, .69, y) * .35); },
  peacock(c, x, y, z, ny, { pale, back, dark, fine }) { if (y < .56) { c.lerp(back, soft(.56, .46, y) * .8); if (z < -.02 && y > .4) c.lerp(pale, .45 + .4 * Math.sin(x * 190) * Math.sin(z * 160)); if (y < .37) c.lerp(dark, .85 * soft(.37, .3, y)); } if (y > .855 && z > .215 && (y < .866 || y > .885)) c.set('#f2efe6'); if (fine && Math.abs(x) > .062 && y > .4 && y < .56 && z < .06) c.set(Math.sin(z * 210 + Math.sin(y * 120) * 1.6) > .1 ? '#cbb78f' : '#3d3226'); },
};

// Ears, eyes, horns, beaks. t: { b, l, eye, ear } from animals.js.
export const TRIM = {
  buffalo({ b, eye, ear }) { eye(.088, 1.235, 1.02, .022, .7); for (const s of [-1, 1]) { b.ball(s * .034, 1.07, 1.287, .015, .013, .008, '#0d0a09', { shade: 0 }); ear(b, [s * .1, 1.25, .88], [s * .31, 1.16, .84], .05, .025, '#4b4643', '#8a6f63'); const way = [[.06, 1.335, .9], [.15, 1.35, .85], [.25, 1.34, .77], [.33, 1.33, .67], [.385, 1.34, .55], [.4, 1.37, .43], [.38, 1.41, .33], [.34, 1.45, .26]]; for (let i = 0; i < 7; i++) b.rod([s * way[i][0], way[i][1], way[i][2]], [s * way[i + 1][0], way[i + 1][1], way[i + 1][2]], .055 - i * .0066, i > 5 ? '#1c1917' : i % 2 ? '#3d3733' : '#443d38', { m: M.leather }); } },
  cat({ b, l, ear, coat }) {
    const [base, , back] = COATS[coat], lid = coat === 'patch' ? '#e6ddcd' : base; for (const s of [-1, 1]) {
      b.ball(s * .021, .3475, .2525, .0088, .0082, .0078, '#8f9636', { m: M.glass, shade: 0, ry: s * .4 }).ball(s * .0224, .3475, .2578, .0034, .0066, .0032, '#0b0a08', { m: M.glass, shade: 0, ry: s * .4 }).ball(s * .0205, .351, .2605, .0015, .0015, .0012, '#ffffff', { shade: 0 }).ball(s * .0232, .3445, .260, .0007, .0007, .0007, '#eef4ff', { shade: 0 });
      l.ball(s * .021, .3475, .252, .0096, .0092, .0086, lid, { shade: .3, ry: s * .4 }); ear(b, [s * .03, .37, .2], [s * .041, .416, .2], .021, .008, coat === 'patch' && s < 0 ? back : base, '#c98f84');
      for (const k of [-1, 0, 1]) b.rod([s * .016, .323 + k * .0025, .262], [s * .062, .324 + k * .009, .254], .0002, '#e9e4d8'); }
    b.ball(0, .3325, .2655, .0048, .0036, .003, '#c7776e', { m: M.glass, shade: 0 }); },
  monkey({ b, eye, ear }) { eye(.0205, .5425, .322, .0078, .4); for (const s of [-1, 1]) { ear(b, [s * .06, .53, .256], [s * .087, .55, .246], .019, .007, '#b57f69', '#94604c'); b.ball(s * .0062, .516, .3665, .0024, .003, .002, '#3a211a', { shade: 0 }); }
    // The flat swirl of hair on its crown
    for (let r = 0; r < 3; r++) for (let k = 0; k < 17 + r * 5; k++) { const a = k / (17 + r * 5) * 6.283 + r * .2, w = .02 + r * .016; strip(b, [[Math.sin(a) * .006, .603 - r * .0015, .254 + Math.cos(a) * .006], [Math.sin(a) * w * .7, .608 - r * .003, .254 + Math.cos(a) * w * .7], [Math.sin(a) * w * 1.35, .599 - r * .007, .254 + Math.cos(a) * w * 1.35]], t => .0055 * (1 - t * .7), [Math.cos(a), 0, -Math.sin(a)], t => t > .5 ? '#a87443' : '#b98a55', M.fur); } },
  elephant({ b, eye }) { eye(.332, 2.03, 1.5, .034, 1.0); for (const s of [-1, 1]) { let q = [s * .17, 1.72, 1.6]; [[.185, 1.56, 1.74], [.19, 1.44, 1.9], [.18, 1.38, 2.06], [.16, 1.38, 2.2]].forEach(([x, y, z], i) => { b.rod(q, [s * x, y, z], .05 - i * .009, '#eae0c8', { m: M.paint }); q = [s * x, y, z]; }); }
    for (let k = 0; k < 46; k++) { const a = k * 2.4, r = Math.sqrt(k / 46) * .3; b.rod([Math.cos(a) * r, 2.5 - r * r * 1.1, 1.24 + Math.sin(a) * r * .6], [Math.cos(a) * r * 1.12, 2.58 - r * r * 1.1, 1.24 + Math.sin(a) * r * .7], .0025, '#2f2a27'); } },
  hen({ b, coat }) { beak(b, .377, .165, .034, .0085, '#c89a45'); comb(b, .4, .138, .02, 4); for (const s of [-1, 1]) { beady(b, s * .022, .384, .15, .0042, '#b5561c'); b.ball(s * .008, .355, .158, .005, .012, .006, '#c22f26', { shade: 0 }); } },
  rooster({ b }) { beak(b, .511, .183, .036, .0095, '#caa24c'); comb(b, .54, .15, .034, 5); for (const s of [-1, 1]) { beady(b, s * .025, .52, .165, .0048, '#c56a1e'); b.ball(s * .01, .476, .172, .008, .023, .009, '#c4261f', { shade: 0 }).ball(s * .029, .503, .143, .004, .009, .007, '#f0e6d8', { shade: 0 }); }
},
  crow({ b }) { b.cone = 0; beak(b, .262, .134, .05, .0115, '#131315', .012); for (const s of [-1, 1]) beady(b, s * .0225, .272, .112, .0042, '#2a1a12'); },
  egret({ b }) { beak(b, .668, .152, .078, .0075, '#e0a72f', .004); for (const s of [-1, 1]) beady(b, s * .0155, .676, .125, .0034, '#e6cf5a'); },
  peacock({ b }) { beak(b, .866, .254, .032, .009, '#b9b2a4'); for (const s of [-1, 1]) beady(b, s * .025, .876, .234, .0044, '#3a1d10'); for (let k = -5; k <= 5; k++) { const a = k * .15, z = .2 - Math.sin(a) * .075, y = .9 + Math.cos(a) * .085; b.rod([0, .895, .205], [k * .0012, y, z], .0011, '#2a3f74'); b.ball(k * .0012, y + .004, z, .0035, .009, .0085, '#1764c4', { shade: 0, m: M.paint, rx: -a }); } },
};
const beady = (b, x, y, z, r, c) => { b.ball(x, y, z, r * .8, r, r, c, { m: M.glass, shade: 0 }).ball(x * 1.04, y, z + r * .25, r * .62, r * .6, r * .6, '#080706', { m: M.glass, shade: 0 }).ball(x + Math.sign(x) * r * .52, y + r * .38, z + r * .65, r * .24, r * .24, r * .24, '#ffffff', { shade: 0 }); };
const beak = (b, y, z, long, r, c, hook = .006) => { b.low = true; for (const [q, dy, k] of [[1, r * .2, 1], [.72, -r * .3, .8]]) { const A = [0, y + dy, z - .014], m = [0, y + dy - hook * .15, z + long * .45 * q], B = [0, y + dy - hook * k, z + long * q]; b.rod(A, m, r * .84 * k, c, { m: M.paint }).rod([0, m[1] * .6 + B[1] * .4, m[2] - long * .1], [0, m[1] * .4 + B[1] * .6, m[2] * .45 + B[2] * .55], r * .62 * k, c, { m: M.paint }).rod(m, B, r * .34 * k, c, { m: M.paint }); } b.low = false; };
const comb = (b, y, z, h, n) => { for (let k = 0; k < n; k++) { const t = k / (n - 1); b.ball(0, y + Math.sin((t * .8 + .15) * Math.PI) * h * .45, z + h * (1 - t * 2.1), .0038, h * .55, h * .3, '#c8281f', { shade: 0, rx: -.5 + t }); } };
