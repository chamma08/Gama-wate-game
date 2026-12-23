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

export function callTrump(four) {
  const worth = s => four.filter(c => c.s === s).reduce((a, c) => a + 10 + Math.max(0, c.r - 9) * 1.6, 0);
  return SUITS.reduce((b, s) => worth(s) > worth(b) ? s : b);
}

export function choose({ hand, trick, trump, seat, played, caller }) {
  const can = legal(hand, trick), cheap = c => c.r + (c.s === trump ? 20 : 0), low = l => l.reduce((a, b) => cheap(b) < cheap(a) ? b : a);
  const out = [...played, ...trick.map(p => p.card), ...hand];
  const top = c => RANKS.filter(r => r > c.r).every(r => out.some(o => o.s === c.s && o.r === r));
  if (!trick.length) {
    const sure = can.filter(c => c.s !== trump && top(c)); if (sure.length) return sure[0];
    const master = can.filter(c => c.s === trump && top(c)); if (master.length && seat % 2 === caller % 2) return master[0];
    const side = can.filter(c => c.s !== trump); return low(side.length ? side : can);
  }
  const w = winner(trick, trump), last = trick.length === 3, win = can.filter(c => beats(c, w.card, trump));
  if (w.seat % 2 === seat % 2 && (last || w.card.s === trump || top(w.card))) return low(can);
  if (!win.length) return low(can);
  if (last) return low(win);
  return win.find(c => c.s !== trump && top(c)) ?? low(win);
}
