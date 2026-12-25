// The rules of the bank: the account, interest, fixed deposits, loans and what happens when nobody pays. No pictures here.
import { save, store } from './save.js';

export const HOURS = [8.5, 17], ATM_MAX = 20000, RATE = .01, RATE_TOP = 400, FIX = { days: 5, rate: .08, sums: [2000, 5000, 15000, 40000] };
// sum: what is lent. rate: the whole interest, asked for at once. days: one instalment every morning. trust: how well the bank must know you.
export const LOANS = [{ id: 'small', sum: 5000, rate: .08, days: 5, trust: 30 }, { id: 'trade', sum: 20000, rate: .12, days: 8, trust: 50 }, { id: 'home', sum: 60000, rate: .16, days: 12, trust: 72 }];
export const WAGE = 80, SENIOR = 6, SHIFTS = 2, SERVE = 5, NOTES = [5000, 1000, 500, 100, 50, 20];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ten = n => Math.ceil(n / 10) * 10;

export const fresh = () => ({ on: 0, bal: 0, trust: 40, fix: [], loan: null, log: [], jobs: 0, day: 0, shifts: 0, cleared: 0, atm: 0, took: 0 });
// What was kept from last time, made safe.
export function mend(s) {
  const a = fresh(), num = (v, top = 1e9) => Number.isFinite(v) ? clamp(Math.floor(v), 0, top) : 0; if (!s || typeof s !== 'object') return a;
  for (const k of ['on', 'bal', 'jobs', 'day', 'shifts', 'cleared', 'atm', 'took']) a[k] = num(s[k]); if (Number.isFinite(s.trust)) a.trust = clamp(s.trust, 0, 100);
  if (Array.isArray(s.fix)) a.fix = s.fix.filter(f => f && num(f.n) && num(f.end)).slice(0, 6).map(f => ({ n: num(f.n), end: num(f.end) }));
  if (s.loan && LOANS.some(l => l.id === s.loan.id) && num(s.loan.left)) a.loan = { id: s.loan.id, left: num(s.loan.left), inst: Math.max(10, num(s.loan.inst)), miss: num(s.loan.miss, 99), paid: num(s.loan.paid, 99) };
  if (Array.isArray(s.log)) a.log = s.log.filter(l => Array.isArray(l) && l.length === 4 && typeof l[1] === 'string').slice(-40).map(l => [num(l[0]), l[1].slice(0, 12), Math.round(+l[2] || 0), num(l[3])]); return a;
}
save.acct = mend(save.acct); const A = () => save.acct ??= fresh();
// A line in the passbook: day, what, how much, what is left.
function note(what, n) { const a = A(); a.log.push([save.day, what, n, a.bal]); if (a.log.length > 40) a.log.shift(); }
const trust = n => { const a = A(); a.trust = clamp(a.trust + n, 0, 100); };

export const acct = A;
// The bank thinks less, or more, of the player.
export const trusted = n => { trust(n); store(); };
export const funds = () => save.bank + (A().on ? A().bal : 0);
// Pay from the pocket first, then from the account.
export function spend(n) { if (funds() < n) return false; const cash = Math.min(save.bank, n), rest = n - cash; save.bank -= cash; if (rest) { A().bal -= rest; note('card', -rest); } return true; }
export function open() { const a = A(); if (a.on || save.bank < 200) return false; save.bank -= 200; a.on = 1; a.bal = 200; note('open', 200); store(); return true; }
export function putIn(n, how = 'in') { const a = A(); n = Math.min(n, save.bank); if (!a.on || n <= 0) return 0; save.bank -= n; a.bal += n; note(how, n); store(); return n; }
export function takeOut(n, how = 'out') { const a = A(); if (!a.on || n <= 0 || n > a.bal) return 0; a.bal -= n; save.bank += n; note(how, -n); store(); return n; }
// The machine: hundreds only, and so much a day.
export const atmLeft = () => ATM_MAX - (A().took === save.day ? A().atm : 0);
export function atm(n) { const a = A(); if (n % 100 || n > atmLeft()) return 0; const left = atmLeft(), got = takeOut(n, 'atm'); if (got) { a.atm = ATM_MAX - left + got; a.took = save.day; store(); } return got; }

export const fixWorth = n => Math.round(n * (1 + FIX.rate));
export function fixIt(n) { const a = A(); if (!a.on || a.fix.length > 5 || funds() < n) return false; const c = Math.min(a.bal, n); a.bal -= c; save.bank -= n - c; a.fix.push({ n, end: save.day + FIX.days }); note('fix', -c); store(); return true; }

export const terms = l => { const all = Math.round(l.sum * (1 + l.rate)); return { all, inst: ten(all / l.days) }; };
export const loanOf = () => A().loan && LOANS.find(l => l.id === A().loan.id);
// Why a loan is refused, or nothing when it is granted.
export function refusal(l) { const a = A(); return !a.on ? 'account' : a.loan ? 'has' : a.trust < l.trust ? 'trust' : ''; }
export function lend(l) { const a = A(); if (refusal(l)) return false; const { all, inst } = terms(l); a.loan = { id: l.id, left: all, inst, miss: 0, paid: 0 }; a.bal += l.sum; note('loan', l.sum); store(); return true; }
// Money towards the loan: one instalment, or everything. Paying early is a little cheaper.
export const settle = () => { const L = A().loan; return L ? L.miss || L.left <= L.inst ? L.left : Math.round(L.left * .96) : 0; };
export function payLoan(all) {
  const a = A(), L = a.loan; if (!L) return 0; const n = all ? settle() : Math.min(L.inst, L.left); if (!spend(n)) return 0; L.left = all ? 0 : L.left - n; L.miss = Math.max(0, L.miss - 1); L.paid++; trust(all ? 6 : 3); if (!L.left) { a.loan = null; a.cleared++; trust(8); } store(); return n;
}

// Every morning. price(): the vehicle the bank may take, or nothing. Returns what happened, for the player to hear about.
export function morning(seize = () => 0) {
  const a = A(), out = []; if (!a.on) return out;
  const got = Math.min(RATE_TOP, Math.floor(a.bal * RATE)); if (got) { a.bal += got; note('rate', got); if (got > 9) out.push(['rate', got]); }
  if (a.bal >= 2000 && a.trust < 60) trust(1); // whoever saves is trusted
  for (const f of a.fix.filter(f => save.day >= f.end)) { const n = fixWorth(f.n); a.bal += n; note('ripe', n); trust(4); out.push(['ripe', n]); } a.fix = a.fix.filter(f => save.day < f.end);
  const L = a.loan; if (L) {
    const n = Math.min(L.inst, L.left); if (a.bal >= n) { a.bal -= n; L.left -= n; L.paid++; L.miss = Math.max(0, L.miss - 1); note('inst', -n); trust(3); if (L.left <= 0) { a.loan = null; a.cleared++; trust(8); out.push(['clear', n]); } else out.push(['inst', n]); }
    else { L.miss++; const fee = ten(L.inst * .05); L.left += fee; trust(-10); if (L.miss < 3) out.push([L.miss === 1 ? 'miss' : 'warn', L.inst, fee]); else { trust(-100); const v = seize(L.left); if (v) { const over = Math.max(0, v.worth - L.left); L.left = Math.max(0, L.left - v.worth); if (over) { a.bal += over; note('back', over); } out.push(['seize', v.worth, v.name]); } else { const c = Math.min(save.bank + a.bal, L.left), cash = Math.min(save.bank, c); save.bank -= cash; a.bal -= c - cash; L.left -= c; if (c) out.push(['cash', c]); else out.push(['warn', L.inst, fee]); } if (L.left <= 0) a.loan = null; else L.miss = 1; } }
  }
  store(); return out;
}
// In the evening the bank reminds those who will not have enough tomorrow.
export const short = () => { const a = A(), L = a.loan; return L && a.bal < Math.min(L.inst, L.left) ? Math.min(L.inst, L.left) - a.bal : 0; };

// ---- a shift behind the counter
const r = (n, m = 0) => m + Math.floor(Math.random() * (n - m)), any = l => l[r(l.length)];
// How a sum is counted out with the fewest notes.
export function split(n) { const out = []; for (const k of NOTES) while (n >= k) { out.push(k); n -= k; } return out; }
// What the next customer wants. out: count out a sum. in: how much is this pile? fake: which note is not real?
export function customer(i, hard) {
  const kind = ['out', 'in', 'out', 'fake', 'out', 'in', 'fake'][(i + r(2)) % 7]; if (kind === 'out') { const n = hard ? any([r(40, 12) * 100 + any([20, 50, 70, 90]), r(160, 60) * 100 + any([0, 50, 20])]) : any([r(20, 3) * 100, r(12, 2) * 100 + 50, r(40, 10) * 100 + 20]); return { kind, n }; }
  const pile = Array.from({ length: hard ? r(9, 6) : r(7, 4) }, () => any(NOTES)), n = pile.reduce((a, b) => a + b, 0); if (kind === 'fake') { const bad = Math.random() < .75 ? r(pile.length) : -1; return { kind, n, pile, bad }; }
  const near = new Set([n]); while (near.size < 4) near.add(Math.max(20, n + any([-1, 1]) * any([20, 50, 100, 500, 1000]) * r(3, 1))); return { kind, n, pile, list: [...near].sort((a, b) => a - b) };
}
export function shiftsLeft() { const a = A(); return a.day === save.day ? SHIFTS - a.shifts : SHIFTS; }
export function worked(right, tips) { const a = A(); if (a.day !== save.day) { a.day = save.day; a.shifts = 0; } a.shifts++; const senior = a.jobs >= SENIOR, pay = Math.round((right * WAGE + tips) * (senior ? 1.5 : 1) / 10) * 10; if (right >= 4) { a.jobs++; trust(2); } save.bank += pay; store(); return { pay, risen: !senior && a.jobs >= SENIOR }; }
