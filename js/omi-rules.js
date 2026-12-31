// Omi (ඕමි): 32 cards, two pairs, trumps called on the first four cards.
// Seats run in playing order: 0 you, 1 to your right, 2 your partner, 3 to your left.
export const SUITS = ['S', 'H', 'C', 'D'];
export const RANKS = [7, 8, 9, 10, 11, 12, 13, 14];
export const TARGET = 5;

export function deck(rnd = Math.random) {
  const d = SUITS.flatMap(s => RANKS.map(r => ({ s, r })));
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
export const legal = (hand, trick) => { const f = trick.length ? hand.filter(c => c.s === trick[0].card.s) : []; return f.length ? f : hand; };
export const beats = (a, b, trump) => a.s === b.s ? a.r > b.r : a.s === trump;
export const winner = (trick, trump) => trick.reduce((w, p) => beats(p.card, w.card, trump) ? p : w);

// Points for a finished hand. won: tricks taken by each pair, caller: pair that called, carry: bonus from a 4-4 hand.
export function score(won, caller, carry) {
  if (won[0] === won[1]) return { pair: -1, points: 0, carry: 1 };
  const pair = won[0] > won[1] ? 0 : 1;
  return { pair, points: (won[pair] === 8 ? 3 : pair === caller ? 1 : 2) + carry, carry: 0, kapothi: won[pair] === 8 };
}

// Courts are played alone; the partner puts the cards down. half: the first four cards, all four tricks. full: all eight cards, all eight tricks, and before that the partner is asked for up to SWAP cards.
// The one who calls says so before playing a card. If one trick is lost it is over, and the other pair gets the points.
export const SWAP = 2;
export const COURT = { half: { tricks: 4, points: 2 }, full: { tricks: 8, points: 4 } };
export const first = (caller, court) => court && caller === (court.seat + 2) % 4 ? (caller + 1) % 4 : caller; // who leads: the one who called trumps, unless that one sits this hand out
export const over = (won, court) => won[1 - court.seat % 2] > 0 || won[court.seat % 2] === COURT[court.kind].tricks;
export function courtScore(won, court, carry) { const own = court.seat % 2, made = won[own] === COURT[court.kind].tricks; return { pair: made ? own : 1 - own, points: COURT[court.kind].points + carry, carry: 0, made }; }
export const next = (seat, court) => { const n = (seat + 1) % 4; return court && n === (court.seat + 2) % 4 ? (n + 1) % 4 : n; };

// What a partner gives when asked for n cards: high trumps and aces first. What the caller puts away for them: the weakest, never a trump or an ace.
export const best = (hand, trump, n = SWAP) => [...hand].sort((a, b) => b.r + (b.s === trump ? 3.5 : 0) - a.r - (a.s === trump ? 3.5 : 0)).slice(0, n);
export const worst = (hand, trump, n = SWAP) => [...hand].sort((a, b) => a.r + (a.s === trump ? 20 : 0) - b.r - (b.s === trump ? 20 : 0)).slice(0, n).filter(c => c.r < 14 && c.s !== trump);
export function swap(own, other, away, trump) { const got = best(other, trump, away.length); for (const c of away) { own.splice(own.indexOf(c), 1); other.push(c); } for (const c of got) { other.splice(other.indexOf(c), 1); own.push(c); } return got; }

// How often a court would be made, when the cards nobody has seen are dealt out again and again. Used by the others before they dare.
export function chance({ kind, hand, seat, trump, caller, lead = first(caller, { seat, kind }), tries = 50, rnd = Math.random }) {
  const rest = deck(() => 0).filter(c => !hand.some(h => h.s === c.s && h.r === c.r)), n = hand.length, court = { seat, kind }; let made = 0;
  for (let t = 0; t < tries; t++) {
    for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const hands = [0, 1, 2, 3].map(i => i === seat ? [...hand] : rest.slice(((i - seat + 4) % 4 - 1) * n, (i - seat + 4) % 4 * n)), won = [0, 0], played = []; let from = lead; if (kind === 'full') swap(hands[seat], hands[(seat + 2) % 4], worst(hands[seat], trump), trump);
    while (!over(won, court)) { const trick = []; for (let k = 0, i = from; k < 3; k++, i = next(i, court)) { const c = choose({ hand: hands[i], trick, trump, seat: i, played, caller, court }); hands[i].splice(hands[i].indexOf(c), 1); trick.push({ seat: i, card: c }); } from = winner(trick, trump).seat; won[from % 2]++; played.push(...trick.map(p => p.card)); }
    if (!won[1 - seat % 2]) made++;
  } return made / tries;
}
// Would somebody call a court? A quick look first, so that hardly any hand has to be tried out.
export function dares(o) { const high = o.hand.filter(c => c.r > 12).length, own = o.hand.filter(c => c.s === o.trump).length; return (o.kind === 'half' ? high > 1 && own > 1 && chance(o) > .66 : high > 2 && own > 2 && chance(o) > .55); }

export function callTrump(four) {
  const worth = s => four.filter(c => c.s === s).reduce((a, c) => a + 10 + Math.max(0, c.r - 9) * 1.6, 0);
  return SUITS.reduce((b, s) => worth(s) > worth(b) ? s : b);
}

export function choose({ hand, trick, trump, seat, played, caller, court = null }) {
  const can = legal(hand, trick), cheap = c => c.r + (c.s === trump ? 20 : 0), low = l => l.reduce((a, b) => cheap(b) < cheap(a) ? b : a);
  const out = [...played, ...trick.map(p => p.card), ...hand];
  const top = c => RANKS.filter(r => r > c.r).every(r => out.some(o => o.s === c.s && o.r === r));
  if (!trick.length && court && court.seat % 2 === seat % 2) { // every trick counts: the trumps of the others go first, then what cannot be beaten
    const mine = can.filter(c => c.s === trump), gone = out.filter(c => c.s === trump).length, high = l => l.reduce((a, b) => b.r > a.r ? b : a); if (mine.length && gone < 8 && top(high(mine))) return high(mine);
    const sure = can.filter(c => c.s !== trump && top(c)); if (sure.length) return sure[0]; return high(mine.length ? mine : can);
  }
  if (!trick.length) {
    const sure = can.filter(c => c.s !== trump && top(c)); if (sure.length) return sure[0];
    const master = can.filter(c => c.s === trump && top(c)); if (master.length && seat % 2 === caller % 2) return master[0];
    const side = can.filter(c => c.s !== trump); return low(side.length ? side : can);
  }
  const w = winner(trick, trump), last = trick.length === (court ? 2 : 3), win = can.filter(c => beats(c, w.card, trump));
  if (w.seat % 2 === seat % 2 && (last || w.card.s === trump || top(w.card))) return low(can);
  if (!win.length) return low(can);
  if (last) return low(win);
  return win.find(c => c.s !== trump && top(c)) ?? low(win);
}
