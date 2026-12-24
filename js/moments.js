// The moments round a cricket match: meeting the players, celebrating, losing, and looking for a ball that flew too far.
// Places are measured from the middle of the pitch, as in cricket.js. A moment gives a camera, how long it lasts, and what moves.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { Athlete, mark, clamp, ease } from './sport.js';

const PI = Math.PI, W = -PI / 2; // people look west, at the camera
const LEAF = { skin: 2, top: '#8a3f6e', bottom: '#4f6f8f', hair: '#9d978c', skirt: true, female: true, sash: '#d9b24a', fine: true };
// Where a ball can hide, in the village: by the houses on each side, and the gap in the hedge where somebody can come out.
const HIDE = {
  east: { list: [[-35.5, -49.4], [-35.5, -45.8], [-35.3, -40.6], [-35.3, -36.6], [-44.2, -34.0], [-37.6, -53.4]], gap: [-35.0, -43.1], s: 1, box: [-52, -35.0, -56.4, -30.6] },
  west: { list: [[-96.8, -50.4], [-96.8, -46.8], [-96.8, -40.2], [-96.8, -36.4], [-95.8, -54.6], [-89, -31.2]], gap: [-97.2, -43.2], s: -1, box: [-97.3, -80, -56.4, -30.6] },
};
let cupShape = null;
const trophy = () => { if (!cupShape) { const b = new Builder(M.chrome); b.cyl(0, 0, 0, .062, .05, '#5a3a1c', { seg: 14 }).cyl(0, .05, 0, .05, .02, '#e8b52e', { seg: 14 }).cyl(0, .07, 0, .014, .07, '#e8b52e', { seg: 10 }).cyl(0, .14, 0, .042, .13, '#f2c43c', { seg: 16, top: 1.75 }); for (const s of [-1, 1]) b.rod([s * .05, .17, 0], [s * .1, .22, 0], .008, '#e8b52e').rod([s * .1, .22, 0], [s * .072, .26, 0], .008, '#e8b52e'); cupShape = b.geometry(); } const m = new THREE.Mesh(cupShape, gloss); m.castShadow = true; return m; };

// E: scene, me, mate, umpire, everybody(), O (the pitch), GRASS, posts, bat(): the player's bat, kit(): pads or not
export function moments(E) {
  const { scene, me, mate, O } = E, wx = x => O.x + x, wz = z => O.z + z, seen = {}; let cup = null, aunt = null, marks = null, hunt = null;
  // One of several, and not the one from last time.
  const pick = (key, list) => { let k; do k = list[Math.random() * list.length | 0]; while (list.length > 1 && k === seen[key]); seen[key] = k; return k; };
  const put = (a, x, z, h = W, { act = '', rest = 'idle', grip, bat, floor = 0, rate = 1 } = {}) => { a.shown = true; a.stop(); a.steer = null; a.act = null; a.floor = O.y + floor + (Math.abs(z) > 2 || Math.abs(x) > 10 ? E.GRASS : 0); a.top = 5; a.put(wx(x), wz(z), h); a.face = h; a.rest = rest; if (bat) a.take(true, a === me ? E.bat() : '', E.kit()); if (bat === false) a.take(false); if (grip !== undefined) a.grip = grip; if (act) a.play(act, { loop: true, rate }); return a; };
  // Everybody else stays in the field, but out of the picture.
  const away = (list, x = 1.5, r = 5.5) => { for (const a of E.everybody()) if (!list.includes(a) && Math.hypot(a.x - wx(x), a.z - wz(0)) < r) a.put(a.x + 8, a.z + (a.z < wz(0) ? -5 : 5), a.h); };
  const alone = list => { for (const a of E.everybody()) { const on = list.includes(a); a.shown = on; if (!on) { a.stop(); a.steer = null; a.act = null; } } };
  const eye = (p, l, f = 42, fp = 56, focal = 4.4) => ({ p, l, f, fp, focal });

  // ---- Cheering. who: the hero first, then friends. held: the hero has a bat.
  const CHEER = {
    fist(who, held) { away([who[0]]); put(who[0], 1.5, 0, W, { act: 'fist', grip: held ? 'rest' : undefined }); return { time: 2.2, cam: t => eye([-1.4, 1.45, .5 + Math.sin(t * .8) * .3], [1.5, 1.12, 0]) }; },
    dance(who, held) { const n = who.slice(0, 3); away(n); n.forEach((a, i) => put(a, [1.5, 2.5, 2.7][i], [0, -1.0, 1.05][i], W, { act: 'dance', bat: held && i < 2 ? undefined : false, grip: held && !i ? 'rest' : held ? 'lean' : undefined })); return { time: 2.4, cam: t => eye([-1.9 - t * .12, 1.5, .55], [1.9, 1.05, 0], 42, 58, 4.6) }; },
    // Arms out like an aeroplane, with the friends after him.
    plane(who, held) { const n = who.slice(0, 3); away(n, 2, 9); n.forEach((a, i) => { put(a, 6.4 + i * 1.7, [0, -.95, .8][i], W, { act: i ? '' : 'plane', bat: i ? undefined : held ? false : undefined }); a.go(wx(-9 + i * 1.7), wz([.4, -.7, 1.2][i]), i ? 4.9 : 5.0); a.face = W; }); return { time: 2.4, cam: () => { const x = who[0].x - O.x, z = who[0].z - O.z; return eye([x - 4.2, 1.35, z + 1.7], [x + .7, 1.1, z], 44, 60, 4.6); } }; },
    knee(who, held) { away([who[0], who[1]]); put(who[0], 3.6, 0, W, { act: 'knee', bat: held ? false : undefined }); who[0].go(wx(1.1), wz(0), 4.2); if (who[1]) { put(who[1], 6.6, -.9, W); who[1].go(wx(2.4), wz(-.75), 3.6); } return { time: 2.3, cam: t => eye([-1.9, .95, .8], [who[0].x - O.x, .82, 0], 40, 54, 4.2) }; },
    // Round and round, arms on each other's shoulders.
    huddle(who) { const n = who.slice(0, 5); away(n); n.forEach((a, i) => { const q = i / n.length * 2 * PI + .4, r = .5 + n.length * .06; put(a, 1.5 + Math.sin(q) * r, Math.cos(q) * r, q + PI, { act: 'huddle' }); a.act.t = 0; }); return { time: 2.4, cam: t => { const q = -1.9 + t * .3; return eye([1.5 + Math.sin(q) * 4.1, 1.55, Math.cos(q) * 4.1], [1.5, 1.0, 0], 42, 58, 4.1); } }; },
    high(who, held) { const [a, b] = who; away([a, b]); put(a, 1.5, .44, PI, { act: 'five', rate: .8, grip: held ? 'lean' : undefined, bat: held ? false : undefined }); put(b, 1.5, -.44, 0, { act: 'five', rate: .8, bat: held ? false : undefined }); return { time: 2.1, cam: t => eye([-1.9, 1.5, .9 - t * .3], [1.5, 1.22, 0], 38, 54, 3.5) }; },
    // The bat goes up to all sides of the ground.
    raise(who) { const [a, b] = who; away([a, b]); put(a, 1.5, .1, W - .5, { bat: true, grip: 'raise' }); if (b) put(b, 2.9, -.95, W + .2, { act: 'clap', bat: false }); return { time: 2.6, step: (dt, t) => { a.face = W - .5 + Math.min(1.5, t * .75); }, cam: t => eye([-2.1, 1.0 + t * .08, .7], [1.6, 1.62, -.1], 50, 64, 3.7) }; },
  };
  const cheer = (why, who, held = false) => CHEER[pick(why, held ? ['fist', 'high', 'raise', 'plane', 'dance'] : who.length > 3 ? ['dance', 'plane', 'huddle', 'knee', 'fist'] : ['dance', 'plane', 'knee', 'fist'])](who, held);

  // ---- When it goes wrong. The long walk back, or down on one's heels.
  const SAD = {
    walk(foes) { away([me], -7, 7); put(me, -6.4, 1.3, W, { act: 'trudge', bat: true, grip: 'drag' }); me.go(wx(-12.5), wz(2.1), 1.15); me.face = W + .1; foes.slice(0, 3).forEach((a, i) => put(a, 2.2 + i * .75, -2.3 + i * .7, W, { act: 'joy' })); return { time: 2.7, cam: () => { const x = me.x - O.x, z = me.z - O.z; return eye([x - 3.0, 1.25, z + .75], [x + .4, 1.12, z - .25], 42, 56, 3.1); } }; },
    head(foes) { away([me, mate], -5.4, 5); put(me, -5.6, .3, W, { act: 'head', bat: false }); me.act.loop = false; me.act.hold = true; put(mate, -4.6, -.75, W + .35, { act: 'console', bat: false }); return { time: 2.7, cam: t => eye([-9.0 + t * .15, 1.5, 1.1], [-5.4, 1.2, -.1], 40, 54, 3.6) }; },
  };
  const sad = foes => SAD[pick('sad', ['walk', 'head'])](foes);

  // ---- The end. The result stands on one side of the picture, so the people are kept together.
  const near = (p, l, f = 41, fp = 60) => t => eye([p[0], p[1], p[2] + Math.sin(t * .5) * .16], l, f, fp, 4.6);
  const hold = on => { cup ??= trophy(); cup.removeFromParent(); if (on) { me.p.userData.arms[0].k.add(cup); cup.position.set(0, -.35, .03); cup.rotation.set(PI, 0, 0); } };
  const END = {
    // Carried on two shoulders.
    shoulders(us) { const [a, b, ...more] = us; alone([me, ...us]); put(a, -.86, .27, W, { act: 'lift', bat: false }); put(b, -.86, -.27, W, { act: 'lift', bat: false }); put(me, -.98, 0, W, { act: 'ride', bat: false, floor: .98 }); more.slice(0, 3).forEach((c, i) => put(c, .5 + i * .3, [-1.25, 1.2, -.2][i], W, { act: ['joy', 'clap', 'dance'][i], bat: false })); return { cam: near([-4.1, 1.5, .35], [-.9, 1.62, 0], 42, 66) }; },
    dance(us) { alone([me, ...us]); put(me, -1, 0, W, { act: 'dance', bat: false }); us.slice(0, 4).forEach((a, i) => put(a, .1 + i % 2 * .9, [-1.15, 1.15, -.55, .6][i], W, { act: i > 1 ? 'joy' : 'dance', bat: false })); return { cam: near([-3.35, 1.5, .32], [-1, 1.3, 0]) }; },
    raise(us) { alone([me, ...us]); put(me, -1, 0, W, { bat: true, grip: 'raise' }); us.slice(0, 4).forEach((a, i) => put(a, .3 + i % 2 * .8, [-1.05, 1.1, -.5, .6][i], W, { act: i % 2 ? 'joy' : 'clap', bat: false })); return { cam: near([-4.4, 1.2, .32], [-1, 1.6, 0], 47, 68) }; },
    huddle(us) { alone([me, ...us]); const n = [me, ...us.slice(0, 4)]; n.forEach((a, i) => { const q = W + i / n.length * 2 * PI, r = .8; put(a, -.7 - Math.sin(q) * -r, Math.cos(q) * r, q + PI, { act: 'huddle', bat: false }); a.act.t = 0; }); return { cam: near([-4.3, 1.9, .32], [-.7, 1.0, 0]) }; },
    // Down on the grass, with a friend's hand on the shoulder. The others are happy behind.
    slump(us, foes) { alone([me, us[0], ...foes]); put(me, -1, .12, W, { act: 'slump', bat: false }); put(us[0], -.72, -.5, W + 1.0, { act: 'console', bat: false }); foes.slice(0, 4).forEach((a, i) => put(a, 4.2 + i * .7, [.6, 1.7, -1.7, -2.6][i], W + .3 * (i - 1.5), { act: ['joy', 'dance', 'joy', 'clap'][i], bat: false })); return { cam: near([-3.4, 1.0, .5], [-.9, .78, -.1], 41, 58) }; },
    // Lost, but friends all the same.
    shake(us, foes) { alone([me, us[0], ...foes]); put(me, -1, .46, PI - .35, { act: 'shake', bat: false }); put(foes[0], -1, -.5, .35 - .7, { act: 'shake', bat: false }); put(us[0], .5, 1.1, W, { act: 'clap', bat: false }); foes.slice(1, 4).forEach((a, i) => put(a, .9 + i * .55, -.2 - i * .8, W, { act: ['clap', 'joy', 'clap'][i], bat: false })); return { cam: near([-3.7, 1.45, .25], [-1, 1.2, 0], 42, 60) }; },
    alone_(us, foes) { alone([me, ...us.slice(0, 2)]); put(me, -1, 0, W, { act: 'head', bat: false }); us.slice(0, 2).forEach((a, i) => put(a, .3, i ? .95 : -.85, W, { act: i ? 'slump' : 'sad', bat: false })); return { cam: near([-3.35, 1.4, .32], [-1, 1.2, 0]) }; },
    tie(us, foes) { alone([me, us[0], ...foes.slice(0, 2)]); put(me, -1, .5, PI, { act: 'five', rate: .8, bat: false }); put(foes[0], -1, -.42, 0, { act: 'five', rate: .8, bat: false }); put(us[0], .3, 1.1, W, { act: 'joy', bat: false }); if (foes[1]) put(foes[1], .3, -1.2, W, { act: 'joy', bat: false }); return { cam: near([-3.8, 1.5, .3], [-1, 1.25, 0]) }; },
  };
  const end = (how, us, foes, withCup) => { const m = END[withCup ? 'shoulders' : how === 'tie' ? 'tie' : pick(how, how === 'won' ? ['shoulders', 'dance', 'raise', 'huddle'] : ['slump', 'shake', 'alone_'])](us, foes); hold(withCup); return m; };

  // ---- Meeting the players. T: the words. Every shot has a card with a name.
  function meet({ side, foes, friends, T, name, line, place, rule }) {
    const X = 1.5, bowler = foes[0], second = foes[1], list = [];
    list.push({ time: 3.0, set() {}, card: { title: T.versus(place), sub: rule }, cam: t => eye([-19 + t * 1.5, 6.6 - t * .5, 14.5 - t * .8], [1, .6, -.5], 44, 66, 0) });
    const lead = (a, b, c, i) => ({ time: 2.7, set() { away([a, b, c], X, 7); put(a, X, 0, W, { rest: side ? 'idle' : 'hips', bat: side ? true : undefined, grip: side ? 'rest' : undefined }); if (b) put(b, X + 1.25, -1.05, W, { rest: 'fold' }); if (c) put(c, X + 1.35, 1.1, W, { rest: 'hips' }); }, card: { ...T.foes[i], tag: place }, cam: t => eye([-1.9 + t * .16, 1.4, .75 - t * .1], [X, 1.2, .32], 38, 52, 3.4) });
    const pickOne = side ? 2 : Math.random() < .5 ? 0 : 3; list.push(lead(bowler, second, foes[2], pickOne));
    if (second) list.push({ time: 2.3, set() { away([second], X, 7); put(second, X, 0, W + .15, { act: side ? '' : 'five', rate: .6, rest: 'idle', bat: side ? true : undefined, grip: side ? 'lean' : undefined }); }, card: { ...T.foes[1], tag: place }, cam: t => eye([-1.5, .75 + t * .08, -.6 + t * .1], [X, 1.3, .3], 40, 54, 3.1) });
    list.push({ time: 2.3, set() { const [a] = friends; away([a, me], X, 7); put(a, X, .1, W, { bat: side ? undefined : true, grip: side ? undefined : 'lean', rest: side ? 'fold' : 'idle' }); }, card: { ...T.friend, tag: T.us }, cam: t => eye([-1.7, 1.45, .7 - t * .12], [X, 1.22, .32], 38, 52, 3.2) });
    list.push({ time: 3.0, set() { const [a, b, c] = friends; away([me, a, b, c], X, 7); put(me, X, 0, W, side ? { act: 'fist' } : { bat: true, grip: 'raise' }); [b, c].forEach((q, i) => q && q !== me && put(q, X + 1.5, i ? 1.2 : -1.1, W, { act: 'clap' })); }, card: { name, role: side ? T.bowlRole : T.batRole, line, tag: T.us }, cam: t => eye([-2.7 + t * .2, 1.05 + t * .06, .6], [X, 1.62, .32], 48, 62, 4) });
    return list;
  }

  // ---- The ball is lost. Everybody looks, and the player too.
  // west: which side. then(how): 'found' or 'given'. P: input, ui, T, say, sfx, dust, helpers.
  function lose(west, z, P) {
    const H = HIDE[west ? 'west' : 'east'], order = H.list.map((p, i) => i).sort((a, b) => Math.abs(H.list[a][1] - z) - Math.abs(H.list[b][1] - z)), at = order[Math.random() * Math.min(4, order.length) | 0]; marks ??= H.list.map(() => { const m = mark(scene, '#ffd257', .55, .2), c = new THREE.Mesh(new THREE.ConeGeometry(.2, .42, 4).rotateX(PI), new THREE.MeshBasicMaterial({ color: '#ffc93a', toneMapped: false })), k = new THREE.Mesh(c.geometry, new THREE.MeshBasicMaterial({ color: '#14272b', side: THREE.BackSide })); k.scale.setScalar(1.22); c.add(k); m.add(c); m.cone = c; return m; }); marks.forEach((m, i) => { m.position.set(H.list[i][0], .21, H.list[i][1]); m.visible = true; m.scale.setScalar(1); });
    const start = [H.list[order[0]][0] - H.s * 7, clamp(H.list[order[0]][1], -52, -35)], Y = O.y + E.GRASS; for (const a of E.everybody()) { a.stop(); a.act = null; a.steer = null; a.rest = 'idle'; } me.take(false); me.shown = true; me.floor = Y; me.top = 5.4; me.put(start[0], start[1], H.s * PI / 2); me.face = null;
    const help = P.helpers.slice(0, 3).map((a, i) => { a.take(false); a.floor = Y; a.shown = true; a.put(start[0] - H.s * 1.5, start[1] + [-2, 2, 3.6][i], H.s * PI / 2); a.face = null; return { a, k: -1, wait: i * .5 }; }), dir = new THREE.Vector3(1, 0, 0); hunt = { H, at, t: 0, busy: 0, open: new Set(H.list.keys()), end: '', near: -1, help };
    const h = hunt, close = how => { h.end = how; h.t2 = 0; me.steer = null; marks.forEach(m => { m.visible = false; }); P.ui.coach(null); P.ui.tag(null); for (const q of h.help) { q.a.stop(); q.a.act = null; }
      if (how === 'found') { me.stop(); me.act = null; me.play('fist', { loop: true }); me.face = -H.s * PI / 2; P.say('found'); P.sfx.cheer?.(.8); h.help.forEach((q, i) => { q.a.put(me.x - H.s * (.1 - i * .1), me.z + [-1.15, 1.2, 2.1][i], -H.s * PI / 2); q.a.face = -H.s * PI / 2; q.a.play(i ? 'joy' : 'clap', { loop: true }); }); }
      else { aunt ??= new Athlete(LEAF, scene); const [x, q] = H.gap; aunt.floor = Y; aunt.shown = true; aunt.put(x + H.s * .4, q, -H.s * PI / 2); aunt.face = -H.s * PI / 2; aunt.play('hips', { hold: true }); aunt.act = null; aunt.rest = 'idle'; me.put(x - H.s * 1.5, q + .1, H.s * PI / 2); me.face = H.s * PI / 2; me.play('head', { hold: true }); h.help.forEach((n, i) => { n.a.put(x - H.s * (2.6 + i * .3), q + [-1.1, 1.3, 2.3][i], H.s * PI / 2); n.a.face = H.s * PI / 2; }); P.say('aunt', 'aunty'); } h.cut = true; };
    return {
      get finished() { return h.end && h.t2 > (h.end === 'found' ? 2.3 : 3.7); }, get end() { return h.end; }, get left() { return Math.max(0, Math.ceil(24 - h.t)); }, get prompt() { return h.near >= 0 && !h.busy && !h.end; }, spots: H.list, at, h,
      hand(out) { return h.end === 'found' ? me.hand(0, out) : h.end ? aunt.hand(0, out) : null; },
      search() { if (h.end || h.busy || h.near < 0) return false; h.busy = .8; h.look = h.near; me.stop(); me.steer = null; me.play('pick', { hold: true }); P.sfx.rustle?.(); return true; },
      step(dt) {
        if (h.end) { h.t2 += dt; if (aunt?.shown) { aunt.update(dt); const u = aunt.p.userData; u.hips.position.y = .885; for (const l of u.legs) { l.a.rotation.set(0, 0, 0); l.k.rotation.set(0, 0, 0); } } if (h.end === 'given') { if (h.t2 > .3 && !h.out) { h.out = true; aunt.play('shake', { loop: true, rate: .6 }); } } return; }
        h.t += dt; const [x0, x1, z0, z1] = H.box; if (h.busy > 0) { h.busy -= dt; if (Math.random() < dt * 14) P.dust?.(H.list[h.look][0] + H.s * .3, Y + .5, H.list[h.look][1], 2, '#5fa044', .09, .5); if (h.busy <= 0) { h.busy = 0; me.act = null; if (h.look === at) return close('found'); h.open.delete(h.look); marks[h.look].visible = false; const d = H.list[at], far = Math.hypot(d[0] - me.x, d[1] - me.z), side = (d[1] - me.z) * H.s; P.ui.toast(far < 5.2 ? P.T.close : side > 0 ? P.T.right : P.T.left, 1500); } }
        else { const l = Math.hypot(P.input.x, P.input.y); if (l > .15) { const k = Math.min(1, l) / l; me.steer = { x: P.input.y * H.s * k, z: P.input.x * H.s * k }; } else me.steer = null; }
        // Round the trees, the posts and the people.
        const push = (x, q, r) => { const dx = me.x - x, dz = me.z - q, d = Math.hypot(dx, dz); if (d < r && d > .001) { me.x += dx / d * (r - d); me.z += dz / d * (r - d); } }; for (const [x, q, r] of E.posts) if (Math.abs(x - me.x) < 3 && Math.abs(q - me.z) < 3) push(x, q, r + .28); for (const a of E.everybody()) if (a !== me && a.shown) push(a.x, a.z, .8); me.x = clamp(me.x, x0, x1); me.z = clamp(me.z, z0, z1);
        const was = h.near; h.near = -1; let bestD = 1.35; H.list.forEach(([x, q], i) => { if (!h.open.has(i)) return; const d = Math.hypot(me.x - x, me.z - q); marks[i].cone.position.y = 1.6 + Math.sin(h.t * 4 + i) * .1; marks[i].cone.rotation.y = h.t * 1.6; marks[i].cone.scale.setScalar(was === i ? 1.5 : 1); if (d < bestD) { bestD = d; h.near = i; } });
        for (const q of h.help) { q.wait -= dt; if (q.wait > 0) continue; if (q.go) { if (!q.a.to || Math.hypot(q.a.x - q.a.to.x, q.a.z - q.a.to.z) < .3) { q.go = false; q.a.stop(); q.a.play('pick', { hold: true }); q.wait = 1.6 + Math.random() * 1.2; } } else { q.a.act = null; const free = H.list.map((p, i) => i).filter(i => !h.help.some(o => o !== q && o.k === i) && i !== q.k && i !== at); q.k = free[Math.random() * free.length | 0]; const [x, z2] = H.list[q.k]; q.a.go(x - H.s * .5, z2 + (Math.random() < .5 ? -.95 : .95), 3.4); q.go = true; q.wait = .1; } }
        for (const q of h.help) for (const a of E.everybody()) if (a !== q.a && a !== me && a.shown) { const dx = q.a.x - a.x, dz = q.a.z - a.z, d = Math.hypot(dx, dz) || .01; if (d < .75) { q.a.x += dx / d * (.75 - d) * .5; q.a.z += dz / d * (.75 - d) * .5; } }
        P.ui.tag(`${Math.max(0, Math.ceil(24 - h.t))}`); if (h.t > 24) close('given');
      },
      cam() { const s = H.s; if (h.end === 'found') return eye([me.x - O.x - s * 3.3, 1.4, me.z - O.z + .8], [me.x - O.x, 1.25, me.z - O.z], 42, 64, 3.4); if (h.end) return eye([H.gap[0] - O.x - s * 2.6, 1.5, H.gap[1] - O.z + 3.3], [H.gap[0] - O.x - s * .45, 1.15, H.gap[1] - O.z], 40, 74, 4); return eye([me.x - O.x - s * 5.4, 2.9, me.z - O.z], [me.x - O.x + s * 2.4, .7, me.z - O.z], 50, 66, 0); },
      get cut() { const c = h.cut; h.cut = false; return c; },
      done() { marks.forEach(m => { m.visible = false; }); if (aunt) aunt.shown = false; hunt = null; P.ui.tag(null); P.ui.coach(null); me.steer = null; me.top = 5.4; me.floor = O.y; me.act = null; },
    };
  }
  return { cheer, sad, end, meet, lose, hold, CHEER, SAD, END, gone() { hold(false); aunt?.gone(); marks?.forEach(m => m.removeFromParent()); } };
}
