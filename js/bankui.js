// What the bank shows on the screen: the cash machine, the loan paper, the passbook, and the notes on the counter.
import { BANK as B, T, rupees } from './text.js';
import { save } from './save.js';
import { shown } from './lang.js';
import { sfx } from './audio.js';
import { LOANS, NOTES, SERVE, acct, atm, atmLeft, fixWorth, loanOf, payLoan, terms } from './ledger.js';

const $ = id => document.getElementById(id), box = () => $('bankBox');
export const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null && k !== false)); return e; };
export const press = (cls, text, run, off) => { const b = el('button', cls, ...[text].flat()); b.type = 'button'; b.disabled = !!off; b.onclick = run; return b; };
const lay = (cls, ...kids) => { const b = box(); b.className = cls; b.replaceChildren(...kids); return b; };
const palm = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M17 37q1-11 5-19" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M22 18Q13 9 4 15q9-1 18 3zM22 18Q22 7 12 4q7 5 10 14zM22 18Q29 7 37 10q-9 1-15 8zM22 18q11-3 14 6-6-6-14-6z" fill="currentColor"/></svg>';
// A bank note of the village. bad: 1 no silver line, 2 no palm, 3 washed-out colour.
export function note(n, bad = 0) { const e = el('span', `bill n${n}${bad ? ` bad${bad}` : ''}`); e.innerHTML = `<i></i><u>${palm}</u><b>${n}</b><small>${n}</small>`; return e; }

// ---- the cash machine. api: close(), typing(on), paid(n)
export function openAtm(api) {
  const m = B.m; let mode = '', sum = '', timer = 0, got = 0, picks = []; const scr = el('div', 'scr'), pad = el('div', 'digits'), out = el('div', 'mouth'), wait = (s, f) => { clearTimeout(timer); timer = setTimeout(f, s * 1000); };
  const key = k => { api.touch(); sfx.tick(); if (k === 'stop') return mode === 'menu' ? leave() : ['read', 'count', 'take'].includes(mode) ? 0 : menu(); if (mode !== 'sum') { const n = +k; if (n && picks[n - 1]) picks[n - 1](); return; } if (k === 'clear') sum = ''; else if (k === 'ok') return go(+sum); else if (sum.length < 5) sum = String(+(sum + k) || ''); type(); };
  for (const k of [1, 2, 3, 'stop', 4, 5, 6, 'clear', 7, 8, 9, 'ok', '00', 0]) pad.append(press(`k ${typeof k === 'number' || k === '00' ? '' : k}`, ({ stop: '✕', clear: 'C', ok: 'OK' })[k] ?? String(k), () => key(k))); for (const k of ['stop', 'clear', 'ok']) pad.querySelector(`.${k}`).setAttribute('aria-label', m[k]); pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', m.keys);
  const head = () => el('p', 'top', el('b', '', B.name), el('span', '', $('clock').textContent)), page = (say, text, list = []) => { picks = list.map(l => l[1]); scr.replaceChildren(head(), el('p', 'say', say), ...[text].flat().filter(Boolean).map(t => typeof t === 'string' ? el('p', '', t) : t), el('div', 'opts', ...list.map(([t, f, off], i) => { const b = press('', [el('kbd', '', String(i + 1)), el('span', '', t)], () => { api.touch(); sfx.tick(); f(); }, off); return b; }))); if (!api.coarse) scr.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); };
  const menu = () => { mode = 'menu'; const L = acct().loan; page(m.pick, '', [[m.bal, bal], ...[500, 1000, 5000].map(n => [rupees(n), () => go(n), n > acct().bal || n > atmLeft()]), [m.other, () => { sum = ''; type(); }], [m.mini, mini], ...(L ? [[`${m.pay} ${rupees(Math.min(L.inst, L.left))}`, pay]] : []), [m.take, leave]]); };
  const bal = () => { mode = 'bal'; page(m.bal, [el('strong', 'big', rupees(acct().bal)), m.left(rupees(atmLeft()))], [[B.back, menu], [m.take, leave]]); };
  const mini = () => { mode = 'mini'; const l = acct().log.slice(-5).reverse(); page(m.mini, el('ul', 'mini', ...l.map(([d, k, n]) => el('li', '', el('span', '', `${T.dayShort?.(d) ?? d}. ${B.log[k]}`), el('b', n < 0 ? 'less' : '', `${n < 0 ? '-' : '+'}${rupees(Math.abs(n))}`)))), [[B.back, menu], [m.take, leave]]); };
  const type = () => { mode = 'sum'; page(m.type, [el('strong', 'big', rupees(+sum || 0)), `${m.hundreds}. ${m.left(rupees(atmLeft()))}`], [[B.back, menu]]); };
  const pay = () => { const n = payLoan(false); if (!n) return warn(m.poor); sfx.pay(); mode = 'bal'; page(m.paid, el('strong', 'big', rupees(n)), [[B.back, menu], [m.take, leave]]); api.paid(n); };
  const warn = t => { sfx.beep(); mode = 'bal'; page(t, '', [[B.back, menu], [m.take, leave]]); };
  const go = n => { if (!n || n % 100) return warn(m.hundreds); if (n > acct().bal) return warn(m.poor); if (n > atmLeft()) return warn(m.limit); mode = 'count'; page(m.wait, el('div', 'spin')); api.whirr(1.7); wait(1.8, () => { got = atm(n); if (!got) return warn(m.poor); mode = 'take'; const l = []; let r = got; for (const k of NOTES) while (r >= k && l.length < 7) { l.push(k); r -= k; } const b = press('cash', l.map(k => note(k)), grab); b.setAttribute('aria-label', m.here); out.replaceChildren(b); page(m.here, el('strong', 'big', rupees(got)), [[m.here, grab]]); if (!api.coarse) b.focus({ preventScroll: true }); }); };
  const grab = () => { if (mode !== 'take') return; out.firstChild?.classList.add('gone'); sfx.pay(); api.cash(got); got = 0; wait(.35, () => { out.replaceChildren(); menu(); }); };
  const leave = () => { mode = 'read'; page(m.thanks, ''); sfx.slide(); wait(.6, api.close); };
  lay('atm', el('div', 'case', scr, el('div', 'low', pad, el('div', 'side', el('div', 'slot', el('i')), out)))); mode = 'read'; page(m.hello, el('div', 'spin')); sfx.slide(); wait(1.1, menu);
  return { key(e) { const k = e.key; if (/^\d$/.test(k)) key(+k); else if (k === 'Enter' && mode === 'sum') key('ok'); else if (k === 'Backspace') { sum = sum.slice(0, -1); if (mode === 'sum') type(); } else return false; return true; }, back() { if (mode === 'take') grab(); else if (mode === 'menu') leave(); else if (!['read', 'count'].includes(mode)) menu(); }, stop() { clearTimeout(timer); }, get mode() { return mode; } };
}

// ---- the paper to sign. done(true) when signed.
export function openPaper(l, done) {
  const P = B.paper, { all, inst } = terms(l), line = (a, v) => el('div', '', el('dt', '', a), el('dd', '', v)), name = el('span', 'ink', save.name || shown('මල්ලි')), seal = el('b', 'seal', P.ok); let signed = false, t = 0;
  const sign = press('main', P.sign, () => { if (signed) return; signed = true; for (const b of row.children) b.disabled = true; sheet.classList.add('signed'); sfx.swish(); t = setTimeout(() => { sheet.classList.add('sealed'); sfx.thud?.(); t = setTimeout(() => done(true), 1100); }, 1000); }), row = el('div', 'row', sign, press('plain', P.no, () => signed || done(false)));
  const sheet = el('div', 'sheet1', el('p', 'bankName', B.name), el('h2', '', P.title), el('p', 'kind', B.loans[l.id]), el('dl', '', line(P.sum, rupees(l.sum)), line(P.rate, `${Math.round(l.rate * 100)}%`), line(P.all, rupees(all)), line(P.inst, `${rupees(inst)} × ${P.days(l.days)}`)), el('ul', '', ...[P.how, P.miss, P.early].map(x => el('li', '', x))), el('div', 'line', name, el('span', '', P.here)), seal);
  lay('paper', el('div', 'desk1', sheet, row)); if (!matchMedia('(pointer: coarse)').matches) sign.focus({ preventScroll: true }); return { back() { if (!signed) done(false); }, stop() { clearTimeout(t); }, key: () => false };
}

// ---- the passbook
export function openBook(close) {
  const a = acct(), l = a.log.slice(-9), L = loanOf(), shut = press('main', B.close, close);
  const rows = l.length ? el('table', '', el('thead', '', el('tr', '', ...[B.day, B.what, B.sum, B.left].map(t => el('th', '', t)))), el('tbody', '', ...l.map(([d, k, n, left]) => el('tr', '', el('td', '', String(d)), el('td', '', B.log[k]), el('td', n < 0 ? 'less' : '', `${n < 0 ? '-' : '+'}${Math.abs(n).toLocaleString('en')}`), el('td', '', left.toLocaleString('en')))))) : el('p', '', B.none);
  lay('book', el('div', 'desk1', el('div', 'pages', el('p', 'bankName', B.name), el('h2', '', B.bookTitle), el('p', 'kind', save.name || shown('මල්ලි')), el('strong', 'big', rupees(a.bal)), rows, el('ul', '', ...a.fix.map(f => el('li', '', B.fixes(rupees(fixWorth(f.n)), Math.max(1, f.end - save.day)))), L && el('li', '', B.owing(B.loans[L.id], rupees(a.loan.left), rupees(a.loan.inst))), el('li', '', B.trust(Math.round(a.trust))))), el('div', 'row', shut)));
  if (!matchMedia('(pointer: coarse)').matches) shut.focus({ preventScroll: true }); return { back: close, stop() {}, key: () => false };
}

// ---- the counter. Shows what one customer wants; done(right) when it is finished.
export function openCounter(leave) {
  const W = B.w, info = el('p', 'top'), time = el('i'), slip = el('div', 'slip'), work = el('div', 'work'), says = el('p', 'says'); says.setAttribute('role', 'status'); let act = null, keys = () => false; lay('till', el('div', 'bar1', info, press('plain', W.leave, leave)), el('div', 'counter1', slip, el('div', 'clock1', time), work, says)); const root = box(); root.querySelector('.counter1').hidden = true;
  const over = (ok, text) => { if (!act) return; const f = act; act = null; keys = () => false; for (const b of work.querySelectorAll('button')) b.disabled = true; says.textContent = text; says.className = `says ${ok ? 'good' : 'bad'}`; f(ok); };
  return {
    info(i, got) { info.replaceChildren(el('b', '', W.title), el('span', '', W.nth(Math.min(i + 1, SERVE), SERVE)), el('strong', '', rupees(got))); }, clear() { root.querySelector('.counter1').hidden = true; act = null; }, time(k) { time.style.transform = `scaleX(${k})`; }, back: leave, stop() { act = null; }, key: e => act ? keys(e) : false, get open() { return !!act; },
    ask(c, hard, done) {
      act = done; says.textContent = ''; says.className = 'says'; root.querySelector('.counter1').hidden = false; if (c.kind === 'out') {
        const tray = [], pile = el('div', 'tray'), sum = el('p', 'sum'), draw = () => { pile.replaceChildren(...tray.map((n, i) => { const b = press('bare', note(n), () => { tray.splice(i, 1); sfx.card(); draw(); }); b.setAttribute('aria-label', `${W.undo} ${n}`); return b; })); const t = tray.reduce((a, b) => a + b, 0); sum.textContent = hard ? W.secret : `${W.tray} ${rupees(t)}`; give.disabled = !tray.length; };
        const put = n => { if (tray.length < 24) { tray.push(n); sfx.card(); draw(); } }, give = press('main', W.give, () => { const t = tray.reduce((a, b) => a + b, 0); over(t === c.n, t === c.n ? W.right : W.wrong(rupees(c.n))); }); slip.replaceChildren(el('b', '', W.out(rupees(c.n)))); work.replaceChildren(pile, el('div', 'sumRow', sum, give), el('div', 'drawer', ...NOTES.map((n, i) => { const b = press('bare', [note(n), el('kbd', '', String(i + 1))], () => put(n)); b.setAttribute('aria-label', rupees(n)); return b; }))); draw();
        keys = e => { const i = +e.key; if (i > 0 && i <= NOTES.length) put(NOTES[i - 1]); else if (e.key === 'Backspace') { tray.pop(); draw(); } else if (e.key === 'Enter' && tray.length && document.activeElement?.closest?.('.drawer, .tray') == null) give.click(); else return false; return true; };
      } else if (c.kind === 'in') {
        slip.replaceChildren(el('b', '', W.in)); const list = c.list.map((n, i) => press('plain', [el('kbd', '', String(i + 1)), el('span', '', rupees(n))], () => over(n === c.n, n === c.n ? W.right : W.wrong(rupees(c.n))))); work.replaceChildren(el('div', 'tray show', ...c.pile.map(n => note(n))), el('div', 'four', ...list)); keys = e => { const b = list[+e.key - 1]; if (b) b.click(); return !!b; };
      } else {
        const flaw = 1 + Math.floor(Math.random() * 3), pick = i => { if (c.bad >= 0) work.querySelectorAll('.tray button')[c.bad].classList.add('found'); over(i === c.bad, i === c.bad ? W.right : W.wrongFake); }; slip.replaceChildren(el('b', '', W.fake), el('span', '', W.hint)); const good = press('plain', W.clean, () => pick(-1)); work.replaceChildren(el('div', 'tray show', ...c.pile.map((n, i) => { const b = press('bare', note(n, i === c.bad ? flaw : 0), () => pick(i)); b.setAttribute('aria-label', `${i + 1}. ${n}`); return b; })), el('div', 'four', good)); keys = e => { const k = +e.key; if (k > 0 && k <= c.pile.length) pick(k - 1); else if (k === 0 && e.key === '0') pick(-1); else return false; return true; };
      }
    },
  };
}
export const loanById = id => LOANS.find(l => l.id === id);
