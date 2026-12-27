// Whose vehicle is whose: new coats of paint, papers and number plates, how many one person may have, and selling them again.
import { KINDS, Vehicle, PARKED } from './vehicles.js';
import { save, store } from './save.js';
import { PRICE } from './life.js';
import { coatFrom, wearing, plates, own as mine } from './coat.js';
import { freeBay } from './parking.js';
import { X, Z } from './workshop.js';
import { words } from './paintwords.js';

// Grandpa's three-wheeler and the bicycle belong to the family and are not counted. N is where the vehicles of the village end: behind them stand those the player took from the road and registered, in the order of save.reg.
export const MAX = 2, FAMILY = [2, 6], N = PARKED.length;
const BASE = { tuk: 1200, bike: 700, cycle: 150, car: 2200, van: 2800, tractor: 1600 }, round = (n, k = 50) => Math.max(k, Math.round(n / k) * k);
const hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c), LOOKS = { tuk: l => hex(l[0]), bike: l => hex(l[0]), cycle: l => hex(l[0]), tractor: l => hex(l[0]), car: l => hex(l[0]) && ['hatch', 'saloon'].includes(l[1]), van: l => hex(l[0]) && [undefined, null, 'school'].includes(l[1]) };
const fromSave = r => r && typeof r === 'object' && Array.isArray(r.look) && r.look.length < 4 && Object.hasOwn(LOOKS, r.kind) && LOOKS[r.kind](r.look) ? { kind: r.kind, look: r.kind === 'tuk' ? r.look.slice(0, 1) : r.look.slice(0, 2).map(v => v ?? undefined), coat: coatFrom(r.coat) } : null;
const skins = v => v.lean.children.filter(o => o.isMesh && !o.isInstancedMesh);

export class Papers {
  // o: scene, fleet, damage, life, story, law, me, old (how Grandpa's three-wheeler looked), badges, alight
  constructor(o) { Object.assign(this, o); this.clean = new Set(); this.life.papers = this.law.papers = this; this.load(); }
  words() { return words(); }
  // What was saved, checked strictly: a vehicle is only made from colours and kinds the game knows.
  load() {
    save.reg = (Array.isArray(save.reg) ? save.reg : []).map(fromSave).filter(Boolean).slice(0, 8); const paint = save.paint && typeof save.paint === 'object' ? save.paint : {}; save.paint = {};
    for (let i = 0; i < N; i++) { const c = coatFrom(paint[i]); if (c) { save.paint[i] = c; this.recoat(this.fleet[i], c); } }
    save.reg.forEach((r, k) => { const v = wearing(r.coat, () => new Vehicle(this.scene, r.kind, 0, 0, 0, ...r.look)); v.coat = r.coat; this.fleet.splice(N + k, 0, v); this.settle(v); });
    save.own = [...new Set(save.own)].filter(i => i >= 0 && i < N); save.reg.forEach((_, k) => save.own.push(N + k)); save.rent = save.rent.filter(i => i >= 0 && i < N);
  }
  // A registered vehicle needs a place of its own too: the free bay nearest to the paint shop, when everybody is at home.
  settle(v) { const all = this.fleet.filter(o => o !== v && !o.npc && !o.loot).map(o => ({ circles: o.circles, r: o.r, x: o.home[0], z: o.home[1], h: o.home[2] })), k = freeBay(v, all, { x: X, z: Z + 18 }); v.home = k ? [k.x, k.z, k.h] : [X + 3, Z + 13.6, Math.PI / 2]; v.reset(...v.home); }

  // ---- colour
  // A new coat for a vehicle that exists already: the model is made again and its skin changes places with the old one. Dents and the doors cut out of the old skin wait in v.under until it is certain.
  try(v, c) {
    let U = v.under; if (!U) {
      const D = [v.door, v.door2], tubs = D.filter(Boolean).map(d => v.lean.children[v.lean.children.indexOf(d) - 1]), skin = skins(v).filter(o => !tubs.includes(o)); U = v.under = { D, hide: [...tubs, ...D.filter(Boolean)], skin, geo: skin.map(o => o.geometry), marks: this.damage.marks.get(v), fresh: [] };
      this.damage.marks.delete(v); for (const d of U.hide) d.visible = false; v.door = v.door2 = undefined; }
    for (const g of U.fresh) g.dispose(); const next = skins(wearing(c, () => KINDS[v.kind].make(...v.made))); U.fresh = next.map((m, i) => { if (U.skin[i]) U.skin[i].geometry = m.geometry; return m.geometry; }); U.coat = c; return U;
  }
  // Back to how it came in.
  undo(v) { const U = v.under; if (!U) return; U.skin.forEach((o, i) => { o.geometry = U.geo[i]; }); for (const g of U.fresh) g.dispose(); for (const d of U.hide) d.visible = true; [v.door, v.door2] = U.D; if (U.marks) this.damage.marks.set(v, U.marks); v.under = null; }
  // It stays: the old skin is thrown away, and so are the doors that belonged to it. New ones are cut when somebody gets out.
  keep(v) {
    const U = v.under; if (!U) return; const seeya = v === this.fleet[6], before = o => U.marks?.list.find(e => e[0] === o)?.[1]; if (seeya) v.first ??= U.skin.map((o, i) => before(o) ?? U.geo[i]); for (const d of U.hide) { d.removeFromParent(); d.traverse(o => o.geometry?.dispose()); } for (const g of [...U.geo, ...(U.marks?.list.map(e => e[1]) ?? [])]) if (!v.first?.includes(g)) g.dispose();
    if (seeya && this.old.pairs) for (const p of this.old.pairs) { const i = U.skin.indexOf(p[0]); if (i >= 0) { p[1] = U.skin[i].geometry; if (!this.old.fresh) p[0].geometry = p[2]; } } v.coat = U.coat; v.under = null;
  }
  recoat(v, c) { this.try(v, c); this.keep(v); this.note(v); }
  // Remember the coat of whatever is written down as somebody's.
  note(v) { const i = this.fleet.indexOf(v), k = i - N; if (this.clean.has(v) || v.loot || i < 0) return; if (k >= 0) { if (save.reg[k]) save.reg[k].coat = v.coat; } else if (v.coat) save.paint[i] = v.coat; else delete save.paint[i]; }
  // In stories from twenty years ago Grandpa's three-wheeler has its first colour.
  past(on) { const v = this.fleet[6]; if (!v?.first || on === !!this.long || v.under) return; this.long = on; const l = this.old.pairs?.filter(p => p[0].parent === v.lean && !p[0].isInstancedMesh) ?? []; l.slice(0, v.first.length).forEach((p, i) => { if (on) { p.now = p[1]; p[1] = v.first[i]; } else p[1] = p.now ?? p[1]; if (this.old.fresh) p[0].geometry = p[1]; }); }
  // Why this one cannot be painted now: '', big, lent, old or busy.
  hitch(v) { const i = this.fleet.indexOf(v); return this.story.busy ? 'busy' : !BASE[v.kind] ? 'big' : save.rent.includes(i) || this.story.lent.has(v) ? 'lent' : i === 6 && !this.old.fresh ? 'old' : ''; }
  stolen(v) { return this.law.hot.has(v); }
  // Dents of a vehicle that is trying on a colour wait in v.under.
  harm(v) { return this.damage.of(v) || (v.under?.marks?.harm ?? 0); }
  cost(v) { return round((BASE[v.kind] * (v.style === 'hatch' ? .85 : 1) + this.harm(v) * 6) * (this.stolen(v) ? 1.5 : 1)); }
  // Paint is on. Nobody looks for a vehicle of this colour.
  painted(v) { const hot = this.stolen(v); if (hot) this.clean.add(v); this.keep(v); this.law.forget(v); if (hot) this.law.karma(-2); this.note(v); store(); return hot; }

  // ---- papers
  count() { return save.own.filter(i => !FAMILY.includes(i)).length; }
  full() { return this.count() >= MAX; }
  fee(v) { return round(PRICE(v) * .35); }
  // Painted, but still without papers.
  loose(v) { return this.clean.has(v) && this.fleet.includes(v); }
  // Every owned vehicle that is counted, as [index, vehicle].
  owned() { return save.own.filter(i => !FAMILY.includes(i) && this.fleet[i]).map(i => [i, this.fleet[i]]); }
  register(v) {
    if (!this.loose(v) || this.full() || !this.life.pay(this.fee(v))) return false; const used = this.fleet.map(o => o.coat?.plate), free = Array.from({ length: mine }, (_, i) => plates + i).find(p => !used.includes(p)); this.clean.delete(v); this.law.hot.delete(v); let i = this.fleet.indexOf(v);
    if (v.loot) { this.fleet.splice(i, 1); i = N + save.reg.length; this.fleet.splice(i, 0, v); v.loot = false; save.reg.push({ kind: v.kind, look: [...v.made], coat: null }); const at = [v.x, v.z, v.h]; this.settle(v); v.reset(...at); } save.own.push(i); this.recoat(v, { ...v.coat, ...(free != null && v.kind !== 'cycle' ? { plate: free } : {}) }); this.law.karma(-3); this.badges(); store(); return true;
  }

  // Paid for in full: nobody misses it any more, whatever happened to it before.
  bought(v) { this.clean.delete(v); this.law.hot.delete(v); if (this.law.stealing?.v === v) this.law.stealing = null; this.note(v); }

  // ---- selling
  value(v) { return round(PRICE(v) * .55 * (1 - .5 * this.damage.of(v) / 100)); }
  // It leaves the player's hands. One of the village goes back to its usual place as somebody else's, one from the road is gone.
  drop(i) {
    const v = this.fleet[i]; if (!v) return; if (this.me.vehicle === v) this.alight(); save.own = save.own.filter(k => k !== i); delete save.cars[i]; this.damage.mend(v); if (i < N) { if (v.coat?.plate != null) { const { plate, ...c } = v.coat; this.recoat(v, Object.keys(c).length ? c : null); } /* the number may go to the next one */ v.reset(...v.home); this.badges(); store(); return; }
    this.fleet.splice(i, 1); v.group.removeFromParent(); save.reg.splice(i - N, 1); save.own = save.own.map(k => k > i ? k - 1 : k); save.cars = Object.fromEntries(Object.entries(save.cars).map(([k, p]) => [+k > i ? +k - 1 : +k, p])); this.badges(); store();
  }
  canSell(i) { return save.own.includes(i) && !FAMILY.includes(i) && !!this.fleet[i] && !this.story.busy && !this.story.lent.has(this.fleet[i]); }
  sell(i) { if (!this.canSell(i)) return 0; const n = this.value(this.fleet[i]); save.bank += n; this.drop(i); return n; }
  // The day is over, or the player leaves the village: what has no papers goes back to its owner, in its own colour.
  fresh() { for (const v of this.clean) { const i = this.fleet.indexOf(v); if (i >= 0 && i < N) { this.clean.delete(v); this.recoat(v, save.paint[i] ?? null); } } this.clean.clear(); }
}
