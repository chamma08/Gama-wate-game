// Two and two on foot through the village: officers on their round, and, while the gang still holds the streets, two of its men.
import { OFFICER } from './patrol.js';
import { GANGSTERS } from './gang.js';
import { LINES } from './script.js';
import { save } from './save.js';

const { hypot: hyp, atan2, random } = Math, rnd = (a, b) => a + random() * (b - a), some = l => l[Math.floor(random() * l.length)];
const LADY = { ...OFFICER(1), female: true, style: 'bun', moustache: undefined };
export const ganged = () => save.jobs.includes('g1') && !save.jobs.includes('g6'); // from the first threat to the last night

export class Beat {
  // o: people, street, law, story, town, me, seen, open
  constructor(o) { Object.assign(this, o); this.pairs = [{ kind: 'police', at: 2 }, { kind: 'gang', at: 7 }]; this.t = 0; }
  get officers() { return this.pairs[0].men ?? []; }
  // The player is wanted: officers near enough stop their round and run after them.
  alarm(P, b) { if (!P.men || !P.men.some(m => m.state === 'chase' || m.state === 'beat' && hyp(m.a.x - b.x, m.a.z - b.z) < 46)) return; for (const m of P.men) { if (m.state === 'beat') this.street.set(m, 'chase'); if (!this.law.men.includes(m)) this.law.men.push(m); } P.men = null; P.at = rnd(40, 70); }
  wanted(k) { return k === 'police' ? !this.law.stars : ganged() && !this.story.busy; }
  tick(dt, b) {
    if (!this.open()) return; this.t += dt; for (const P of this.pairs) {
      if (P.kind === 'police' && this.law.stars) this.alarm(P, b); if (P.men) { P.men = P.men.filter(m => !m.gone); if (!P.men.length) { P.men = null; P.at = rnd(25, 50); } }
      if (!P.men) { if ((P.at -= dt) < 0) { P.at = 4; if (this.wanted(P.kind) && Math.abs(b.x) < 118 && Math.abs(b.z) < 126) this.start(P, b); } continue; }
      this.walk(P, dt, b);
    }
  }
  // Somewhere on a pavement not far away, where nobody looks.
  start(P, b) {
    const all = this.people.ends.filter(e => e.pts.length > 1), S = this.street; for (let n = 0; n < 40; n++) {
      const e = some(all), k = 1 + Math.floor(random() * (e.pts.length - 1)), u = random(), p = e.pts[k - 1], q = e.pts[k], x = p[0] + (q[0] - p[0]) * u, z = p[1] + (q[1] - p[1]) * u, d = hyp(x - b.x, z - b.z); if (d < 28 || d > 72 || this.seen(x, z) || this.town.surface(x, z) !== 1 || this.town.near(x, z).boxes.some(o => x > o.x0 - .5 && x < o.x1 + .5 && z > o.z0 - .5 && z < o.z1 + .5)) continue;
      const looks = P.kind === 'police' ? [OFFICER(Math.floor(random() * 4)), random() < .5 ? LADY : OFFICER(2)] : [GANGSTERS.katuwa, GANGSTERS.walaha], h = atan2(q[0] - x, q[1] - z); Object.assign(P, { e, i: k, step: 1, rest: rnd(9, 20), idle: 0, word: 0 });
      P.men = looks.map((l, i) => { const m = S.add({ ...l, fine: false }, x + i * .8, z, h, P.kind === 'police' ? 'police' : 'thug', 'beat', { hp: 46, brave: true }); if (P.kind === 'police') this.law.belt(m.a.p); return m; }); return;
    }
  }
  walk(P, dt, b) {
    const [A, B] = P.men, on = P.men.filter(m => m.state === 'beat'), d = hyp(A.a.x - b.x, A.a.z - b.z); if (d > 96 || !on.length && d > 60 || P.kind === 'gang' && !ganged() && !this.seen(A.a.x, A.a.z)) { for (const m of P.men) if (m.state === 'beat' || d > 96) this.street.drop(m); return; }
    if (on.length < P.men.length) { if (P.kind === 'gang' && P.men.some(m => m.state === 'fight' || m.state === 'stun')) for (const m of on) this.street.set(m, 'fight'); if (P.kind === 'police') for (const m of on) this.stand(m, b); return; } // one of them is busy with the player
    if ((P.rest -= dt) < 0) { P.idle = rnd(4, 8); P.rest = P.idle + rnd(14, 30); P.look = A.a.h; }
    if (d < 5.2 && this.t > P.word && !this.me.vehicle) { P.word = this.t + rnd(22, 36); P.idle = 3.4; P.near = true; const l = some(P.kind === 'police' ? LINES.round : LINES.menace); this.street.say(A, l[1], false); }
    if ((P.idle -= dt) > 0) { for (const [i, m] of P.men.entries()) { m.a.stop(); m.a.face = P.near ? atan2(b.x - m.a.x, b.z - m.a.z) : P.look + (i ? 1 : -1) * .8; m.a.rest = (m.until ?? 0) > this.street.t ? 'talk' : P.kind === 'gang' ? i ? 'fold' : 'hips' : i ? 'hips' : 'idle'; } return; }
    P.near = false; const a = A.a, p = P.e.pts[P.i]; if (!p || hyp(p[0] - a.x, p[1] - a.z) < .7) { P.i += P.step; if (!P.e.pts[P.i]) this.turn(P); return; }
    // Something is in the way: turn round.
    P.stuck = a.speed < .4 ? (P.stuck ?? 0) + dt : 0; if (P.stuck > 1.8) { P.stuck = 0; P.step = -P.step; P.i += P.step; if (!P.e.pts[P.i]) this.turn(P); return; }
    const dx = p[0] - a.x, dz = p[1] - a.z, l = hyp(dx, dz) || 1; a.face = null; a.go(p[0], p[1], 1.35); if (!B) return; const x = a.x + dz / l * .82 - dx / l * .3, z = a.z - dx / l * .82 - dz / l * .3; B.a.face = null; if (hyp(x - B.a.x, z - B.a.z) > .22) B.a.go(x, z, 2.1); else B.a.go(p[0] + dz / l * .82, p[1] - dx / l * .82, 1.35);
  }
  stand(m, b) { m.a.stop(); m.a.face = atan2(b.x - m.a.x, b.z - m.a.z); m.a.rest = 'hips'; }
  // At the corner: any way but back, if there is one.
  turn(P) {
    const N = this.people.nodes, at = P.step > 0 ? P.e.b : P.e.a, ways = N[at].to.filter(e => e !== P.e), e = ways.length ? some(ways) : P.e; P.e = e; P.step = e.a === at ? 1 : -1; P.i = P.step > 0 ? 1 : e.pts.length - 2;
  }
}
