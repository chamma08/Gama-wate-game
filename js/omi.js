// The Omi table: dealing, calling trumps, playing and scoring. Rules are in omi-rules.js, the table itself in cards.js.
import { deck, legal, winner, score, callTrump, choose, dares, next, first, over, courtScore, swap, worst, SWAP, COURT, SUITS, TARGET } from './omi-rules.js';
import { CardSeat, cardPicture, suitIcon } from './cards.js';
import { OMI as T, OMI_TALK } from './text.js';
import { sfx } from './audio.js';
const $ = id => document.getElementById(id), FACE = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' }, ORDER = { S: 0, H: 1, C: 2, D: 3 };
const name = c => `${T.suits[c.s]} ${FACE[c.r] ?? c.r}`;

// table: which card table. say(seat, text): one of the others speaks. result(won): the game is over.
// Before a card is played there is time to call a court: half court with the first four cards, full court with all eight. Seconds for each.
const THINK = { half: 9, full: 10 };
export function openOmi({ table, say: speak, result }) {
  let alive = true, answer = null, grab = null, spread = 0, lines = {}; const view = $('omiView'), hand = $('hand'), seat = new CardSeat(table), touches = new Map(), made = new Map(), wait = ms => new Promise(r => setTimeout(r, ms));
  const say = (t, mine) => { $('omiSay').textContent = t; $('omiSay').classList.toggle('mine', !!mine); }, note = (t, kind = '') => { const n = $('omiNote'); n.className = kind; n.innerHTML = t; n.hidden = !t; };
  const talk = (i, why) => { const l = OMI_TALK[why]?.[i]; if (!l) return; lines[why + i] = ((lines[why + i] ?? Math.floor(Math.random() * l.length)) + 1) % l.length; speak(i, l[lines[why + i]]); };
  const ask = () => new Promise(r => { answer = v => { answer = null; r(v); }; });
  const S = { points: [0, 0], carry: 0, dealer: Math.floor(Math.random() * 4), hands: [[], [], [], []], trick: [], trump: null, won: [0, 0], turn: -1, can: [], caller: -1, court: null };
  const beads = n => Array.from({ length: TARGET }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('');
  function draw() {
    $('omiUs').textContent = S.points[0]; $('omiThem').textContent = S.points[1]; $('usBeads').innerHTML = beads(S.points[0]); $('themBeads').innerHTML = beads(S.points[1]); $('usTricks').textContent = S.won[0]; $('themTricks').textContent = S.won[1];
    $('omiTrump').hidden = !S.trump; if (S.trump) $('omiTrump').innerHTML = `${suitIcon(S.trump)}<span>${T.trump}<b>${T.suits[S.trump]}</b>${S.court ? `<em>${T[S.court.kind]}, ${T.names[S.court.seat]}</em>` : ''}</span>`; table.turn = S.turn;
    for (const p of [1, 2, 3]) { $(`seat${p}`).classList.toggle('on', S.turn === p); const c = S.caller === p && S.trump ? suitIcon(S.trump) : ''; if ($(`seat${p}`).lastElementChild.innerHTML !== c) $(`seat${p}`).lastElementChild.innerHTML = c; }
    // Cards keep their element, so they slide to their new places instead of jumping.
    const mine = S.turn === 0, h = S.hands[0], keep = new Set(h); hand.classList.toggle('on', mine || !!S.swap); for (const [c, b] of made) if (!keep.has(c)) { made.delete(c); b.remove(); }
    h.forEach((c, i) => { let b = made.get(c); if (!b) { b = document.createElement('button'); b.className = 'playing fresh'; b.setAttribute('aria-label', name(c)); b.append(cardPicture(c)); b.onclick = () => { if (S.swap) return pick(c); if (answer && S.turn === 0 && S.can.includes(c)) answer(c); }; made.set(c, b); hand.append(b); setTimeout(() => b.classList.remove('fresh'), 40 + i * 45); } b.style.setProperty('--k', i - (h.length - 1) / 2); b.style.setProperty('--d', Math.abs(i - (h.length - 1) / 2)); b.style.zIndex = i + 1; b.disabled = !(S.swap || mine && S.can.includes(c)); b.classList.toggle('away', !!S.swap?.has(c)); if (S.swap) b.setAttribute('aria-pressed', S.swap.has(c)); else b.removeAttribute('aria-pressed'); });
  }
  const sort = h => h.sort((a, b) => ORDER[a.s] - ORDER[b.s] || b.r - a.r);
  $('call').innerHTML = `<p>${T.call}</p>` + SUITS.map(s => `<button data-s="${s}">${suitIcon(s)}<b>${T.suits[s]}</b></button>`).join('');
  $('call').onclick = e => { const b = e.target.closest('button'), s = b?.dataset.s; if (s && answer) answer(s); };
  // Everybody may call this court until the time is up. Gives the seat that called it, or -1. The clock stands still while the page is out of sight.
  const courtTime = kind => new Promise(done => {
    const box = $('court'), all = THINK[kind] * 1000; let left = all, was = performance.now(), other = -1; for (let k = 0; k < 4 && other < 0; k++) { const i = (S.caller + k) % 4; if (i && dares({ kind, hand: S.hands[i], seat: i, trump: S.trump, caller: S.caller })) other = i; } const at = all * (.62 - Math.random() * .2);
    box.innerHTML = `<div class="clock"><b></b></div><p><b>${kind === 'half' ? T.askHalf : T.askFull}</b><span>${T[`${kind}Text`](COURT[kind].points)}</span></p><button class="main" data-c="1">${T[kind]}</button><button class="plain" data-c="0">${T.noCourt}</button>`; const ring = box.firstElementChild, num = ring.firstElementChild;
    const show = () => { ring.style.setProperty('--p', left / all); const n = String(Math.max(1, Math.ceil(left / 1000))); if (num.textContent !== n) { num.textContent = n; ring.classList.toggle('last', left < 3100); if (left < 3100) sfx.card(); } }, end = v => { clearInterval(tick); box.hidden = true; box.onclick = null; done(v); };
    const tick = setInterval(() => { const now = performance.now(), dt = now - was; was = now; if (!alive) return end(-1); if (document.hidden) return; left -= Math.min(dt, 400); if (other > 0 && left < at) return end(other); if (left <= 0) return end(-1); show(); }, 60);
    box.onclick = e => { const c = e.target.closest('button')?.dataset.c; if (c) end(c === '1' ? 0 : other > 0 ? other : -1); }; show(); say(T.courtTime); box.hidden = false;
  });
  // Full court: which cards go to the partner, who gives the best ones for them. Gives the chosen cards.
  let pick = () => {}; const giveAway = () => new Promise(done => {
    const box = $('court'); S.swap = new Set(); const mate = T.names[2], show = () => { const n = S.swap.size, b = box.querySelector('.main'); b.disabled = !n; b.textContent = T.swapGo(n || SWAP); draw(); };
    box.innerHTML = `<p><b>${T.swapAsk(mate)}</b><span>${T.swapText(SWAP)}</span></p><button class="main" data-c="1"></button><button class="plain" data-c="0">${T.swapNo}</button>`; box.hidden = false; say(T.swapSay, true);
    pick = c => { if (S.swap.has(c)) S.swap.delete(c); else { if (S.swap.size >= SWAP) S.swap.delete([...S.swap][0]); S.swap.add(c); } sfx.card(); show(); }; const watch = setInterval(() => { if (!alive) end([]); }, 200), end = v => { clearInterval(watch); S.swap = null; pick = () => {}; box.hidden = true; box.onclick = null; done(v); };
    box.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) end(b.dataset.c === '1' ? [...S.swap] : []); }; show();
  });
  const called = () => { const c = S.court; note(`<b>${T[c.kind]}</b><span>${T.courtBy(T.names[c.seat], c.kind, COURT[c.kind].tricks)}</span>`, 'court'); sfx.card(); };

  async function deal(d, from) { for (let k = 1; k <= 4 && alive; k++) { const i = (S.dealer + k) % 4; table.deal(S.dealer, i, 4); sfx.card(); await wait(170); } if (!alive) return; await wait(330); S.hands.forEach((h, i) => h.push(...d.slice(from + i * 4, from + 4 + i * 4))); sort(S.hands[0]); draw(); }
  (async () => {
    table.open(); draw(); await wait(500); if (alive) talk(3, 'start');
    while (alive && Math.max(...S.points) < TARGET) {
      S.dealer = (S.dealer + 1) % 4; const caller = S.caller = (S.dealer + 1) % 4, d = deck(), played = []; S.trump = null; S.court = null; S.won = [0, 0]; S.trick = []; S.turn = -1; S.hands = [[], [], [], []]; table.clear(); draw(); say(S.dealer ? T.deals(T.names[S.dealer]) : T.youDeal); await deal(d, 0); if (!alive) return; await wait(300); if (!alive) return;
      if (caller === 0) { say(''); $('call').hidden = false; $('call').querySelector('button').focus({ preventScroll: true }); S.trump = await ask(); $('call').hidden = true; } else { S.turn = caller; draw(); say(T.wait(T.names[caller])); await wait(1200); S.trump = callTrump(S.hands[caller]); S.turn = -1; }
      if (!alive) return; draw(); note(`${suitIcon(S.trump)}<b>${T.suits[S.trump]}</b><span>${T.called(T.names[caller])}</span>`, 'call'); say(''); await wait(1300); if (!alive) return; note('');
      const court = async kind => { const seat = await courtTime(kind); if (!alive || seat < 0) return; S.court = { seat, kind }; const out = (seat + 2) % 4; say(''); draw(); called(); await wait(2100); if (!alive) return; note('');
        if (kind === 'full') { const own = S.hands[seat], away = seat ? worst(own, S.trump) : await giveAway(); if (!alive) return; if (away.length) { swap(own, S.hands[out], away, S.trump); sort(S.hands[0]); draw(); for (const [a, b] of [[seat, out], [out, seat]]) { table.counts[b] -= away.length; table.deal(a, b, away.length); sfx.card(); await wait(420); } if (!alive) return; note(`<span>${T.gave(T.names[out], T.names[seat], away.length)}</span>`, 'court'); await wait(1500); if (!alive) return; note(''); } }
        S.hands[out] = []; if (out) table.rest(out); say(''); draw(); };
      await court('half'); if (!alive) return; if (!S.court) { await deal(d, 16); if (!alive) return; await wait(350); if (alive) await court('full'); if (!alive) return; } let lead = first(caller, S.court);
      for (let t = 0; t < (S.court?.kind === 'half' ? 4 : 8) && alive && !(S.court && over(S.won, S.court)); t++) {
        S.trick = [];
        for (let k = 0, i = lead; k < (S.court ? 3 : 4); k++, i = next(i, S.court)) {
          const h = S.hands[i]; S.turn = i; S.can = legal(h, S.trick); let c;
          if (i === 0) { say(S.can.length < h.length ? T.follow(T.suits[S.trick[0].card.s]) : T.turn, true); draw(); c = await ask(); } else { say(T.wait(T.names[i])); draw(); await wait(620 + Math.random() * 380); c = choose({ hand: h, trick: S.trick, trump: S.trump, seat: i, played, caller, court: S.court }); }
          if (!alive) return; h.splice(h.indexOf(c), 1); S.trick.push({ seat: i, card: c }); table.play(i, c); sfx.card(); S.turn = -1; draw(); if (c.s === S.trump && S.trick[0].card.s !== S.trump && winner(S.trick, S.trump).seat === i && Math.random() < .5) talk(i, 'cut');
        }
        await wait(380); if (!alive) return; const w = winner(S.trick, S.trump); S.won[w.seat % 2]++; lead = w.seat; played.push(...S.trick.map(p => p.card)); table.best(w.seat); draw(); say(w.seat ? T.took(T.names[w.seat]) : T.youTook); if (w.seat === 0 && Math.random() < .35) talk(2, 'praise'); await wait(1050); if (!alive) return; table.take(w.seat); sfx.card(); await wait(330);
      }
      if (!alive) return; S.trick = []; const r = S.court ? courtScore(S.won, S.court, S.carry) : score(S.won, caller % 2, S.carry); S.carry = r.carry; if (r.pair >= 0) S.points[r.pair] += r.points; draw(); say(''); note(r.pair < 0 ? `<b>${S.won[0]} : ${S.won[1]}</b><span>${T.tie}</span>` : `<b>${S.court ? T.court(S.court.kind, r.made) : `${r.kapothi ? T.kapothi : ''}${T.hand(r.pair)}`}</b><span>${S.court ? `${T.hand(r.pair)}, ` : ''}${T.gain(r.points)}</span>`, r.pair < 0 ? '' : r.pair ? 'bad' : 'good'); if (r.pair >= 0 && Math.max(...S.points) < TARGET) { r.pair ? sfx.sad?.() : sfx.pay(); talk(r.pair ? 1 : 2, 'hand'); } await wait(2600); if (!alive) return; note('');
    }
    if (!alive) return; const won = S.points[0] > S.points[1]; note(`<b>${won ? T.win : T.lose}</b><span>${T.us} ${S.points[0]} : ${S.points[1]} ${T.them}</span>`, won ? 'good end' : 'bad end'); say(''); won ? sfx.pay() : sfx.sad(); talk(won ? 1 : 3, won ? 'lost' : 'won'); $('omiAgain').hidden = false; $('omiAgain').focus({ preventScroll: true }); result(won);
  })();

  // Drag anywhere off the cards to look round. Pinch or scroll to lean in.
  const apart = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  view.onpointerdown = e => { e.preventDefault(); try { view.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); grab = touches.size === 1 ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null; if (touches.size === 2) spread = apart(); view.dataset.grab = 'look'; };
  view.onpointermove = e => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touches.size === 2) { const d = apart(); seat.lean(spread / d); spread = d; } else if (grab?.id === e.pointerId) { seat.turn(e.clientX - grab.x, e.clientY - grab.y); grab.x = e.clientX; grab.y = e.clientY; } };
  view.onpointerup = view.onpointercancel = e => { touches.delete(e.pointerId); grab = null; if (!touches.size) view.dataset.grab = ''; }; view.onwheel = e => { e.preventDefault(); seat.lean(Math.exp(e.deltaY * .0009)); };
  const keys = e => {
    if (document.body.dataset.screen !== 'omi' || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), look = { a: [-60, 0], d: [60, 0], w: [0, -45], s: [0, 45] }[k]; if (look) { seat.turn(...look); return e.preventDefault(); }
    const list = S.swap ? [...S.hands[0].map(c => made.get(c)), ...$('court').querySelectorAll('button')] : !$('court').hidden ? [...$('court').querySelectorAll('button')] : $('call').hidden ? S.hands[0].map(c => made.get(c)) : [...$('call').querySelectorAll('button')]; if (k >= '1' && k <= '8') { const b = list[k - 1]; if (b && !b.disabled) b.click(); return; }
    const move = { arrowleft: -1, arrowright: 1 }[k]; if (!move) return; const open = list.filter(b => b && !b.disabled); if (!open.length) return; const at = open.indexOf(document.activeElement); open[at < 0 ? (move > 0 ? 0 : open.length - 1) : (at + move + open.length) % open.length].focus({ preventScroll: true }); e.preventDefault();
  }; addEventListener('keydown', keys);
  $('omiFace').onclick = () => seat.back(); $('omiTop').onclick = () => { seat.toAbove = seat.toAbove ? 0 : 1; if (seat.toAbove) seat.back(); $('omiTop').setAttribute('aria-pressed', !!seat.toAbove); };
  hand.innerHTML = ''; note(''); $('omiAgain').hidden = $('court').hidden = $('call').hidden = $('omiFace').hidden = true; $('omiTop').setAttribute('aria-pressed', false);
  return {
    seat, S, table, choose: v => answer?.(v), get waiting() { return !!answer; },
    // Once a frame. spot(point): where that is on the screen.
    tick(dt, night) { table.tick(dt); table.glow(night); $('omiFace').hidden = !seat.away; },
    tags(spot) { for (const i of [1, 2, 3]) { const p = spot(table.nameOf(i)), t = $(`seat${i}`), show = !!p && seat.above < .5; if (t.hidden === show) t.hidden = !show; if (show) { const w = t.offsetWidth / 2 + 8; t.style.transform = `translate(${Math.round(Math.max(w, Math.min(innerWidth - w, p[0])))}px, ${Math.round(p[1])}px) translate(-50%, 0)`; } } },
    close() { alive = false; removeEventListener('keydown', keys); table.close(); for (const k of ['down', 'move', 'up', 'cancel']) view[`onpointer${k}`] = null; view.onwheel = null; view.dataset.grab = ''; hand.innerHTML = ''; },
  };
}
