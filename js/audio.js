// Effects are synthesised. Only speech comes from recordings, fetched as they are needed.
let ctx, out, engine, surf, fall, rails, muted = false, held = false, quiet = null;
// A phone's small speaker loses low notes and plays everything softly, so phones get a louder, evened-out mix.
const phone = matchMedia('(pointer: coarse)').matches, LEVEL = phone ? .95 : .5;

// An iPhone with its side switch on silent mutes a page's effects unless the page says it plays media, as a video does.
function session() {
  if (navigator.audioSession) { try { navigator.audioSession.type = muted ? 'ambient' : 'playback'; } catch { /* the phone decides */ } return; }
  if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) return;
  // Before iOS 17 a silent recording, playing in a loop, does the same.
  if (!quiet) { const n = 4000, d = new DataView(new ArrayBuffer(44 + n)), w = (at, s) => [...s].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0))); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); for (let i = 0; i < n; i++) d.setUint8(44 + i, 128); quiet = new Audio(URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' }))); quiet.loop = true; }
  if (muted || document.hidden) quiet.pause(); else if (quiet.paused) quiet.play().catch(() => {});
}
// Phones stop the sound after a call, a locked screen or another app, and only a touch may start it again. So every touch checks.
function wake() { if (!ctx || held || document.hidden) return; if (ctx.state !== 'running') ctx.resume().catch(() => {}); if (quiet?.paused) session(); }
for (const e of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) quiet?.pause(); else wake(); });

export function startAudio() {
  held = false; if (ctx) { wake(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC(); out = ctx.createGain(); out.gain.value = muted ? 0 : LEVEL; session(); ctx.resume().catch(() => {}); ctx.addEventListener?.('error', () => setTimeout(wake, 800)); // headphones pulled out, or a device that drops away
  if (phone) { const even = ctx.createDynamicsCompressor(); even.threshold.value = -20; even.knee.value = 12; even.ratio.value = 4; even.attack.value = .004; even.release.value = .2; out.connect(even); even.connect(ctx.destination); } else out.connect(ctx.destination);
  const osc = ctx.createOscillator(), sub = ctx.createOscillator(), low = ctx.createBiquadFilter(), gain = ctx.createGain(), putt = ctx.createOscillator(), depth = ctx.createGain();
  osc.type = 'sawtooth'; sub.type = 'square'; putt.type = 'square'; low.type = 'lowpass'; low.frequency.value = 420; gain.gain.value = 0; depth.gain.value = 0;
  osc.connect(low); sub.connect(low); low.connect(gain); gain.connect(out); putt.connect(depth); depth.connect(gain.gain);
  for (const o of [osc, sub, putt]) o.start();
  engine = { osc, sub, putt, low, gain, depth };
  // Surf: looping noise that swells slowly.
  const n = ctx.sampleRate * 4, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0), s = ctx.createBufferSource(), sl = ctx.createBiquadFilter(), sg = ctx.createGain(), swell = ctx.createOscillator(), sd = ctx.createGain();
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = buf; s.loop = true; sl.type = 'lowpass'; sl.frequency.value = 380; sg.gain.value = 0; swell.frequency.value = .13; sd.gain.value = 0;
  s.connect(sl); sl.connect(sg); sg.connect(out); swell.connect(sd); sd.connect(sg.gain); s.start(); swell.start(); surf = { sg, sd };
  const rl = ctx.createBiquadFilter(); fall = ctx.createGain(); rl.type = 'bandpass'; rl.frequency.value = 2400; rl.Q.value = .4; fall.gain.value = 0; s.connect(rl); rl.connect(fall); fall.connect(out);
  const tl = ctx.createBiquadFilter(), hum = ctx.createOscillator(), hl = ctx.createGain(), hf = ctx.createBiquadFilter(); rails = ctx.createGain(); rails.gain.value = 0; tl.type = hf.type = 'lowpass'; tl.frequency.value = 170; hf.frequency.value = 240; hum.type = 'sawtooth'; hum.frequency.value = 38; hl.gain.value = .22; s.connect(tl); tl.connect(rails); hum.connect(hf); hf.connect(hl); hl.connect(rails); hum.start(); rails.connect(out); rails.hum = hum;
}
export const isMuted = () => muted, sharedAudio = () => ctx && { ctx, out };
export function setMuted(m) { muted = m; if (ctx) { out.gain.setTargetAtTime(m ? 0 : LEVEL, ctx.currentTime, .03); session(); } }
export function pauseAudio(on) { held = on; if (ctx) on ? ctx.suspend().catch(() => {}) : wake(); }

// base: the vehicle's idle pitch, 0 for none.
export function engineSound(speed, throttle, base) {
  if (!engine) return;
  const t = ctx.currentTime, f = Math.max(20, base) * (1 + speed * .085), vol = base ? .022 + .034 * Math.abs(throttle) : 0;
  engine.osc.frequency.setTargetAtTime(f, t, .1); engine.sub.frequency.setTargetAtTime(f / 2, t, .1); engine.putt.frequency.setTargetAtTime(base * .26 + speed * 1.1, t, .1); engine.low.frequency.setTargetAtTime((260 + speed * 40) * (phone ? 2.2 : 1), t, .12);
  engine.gain.gain.setTargetAtTime(vol, t, .12); engine.depth.gain.setTargetAtTime(vol * .6, t, .12);
}
// near: 0 inland to 1 at the water. Only the sea, kept low under the music.
export function ambience(near, night) {
  if (!surf) return; const t = ctx.currentTime; surf.sg.gain.setTargetAtTime(near * .085, t, .8); surf.sd.gain.setTargetAtTime(near * .06, t, .8);
}

export function rainSound(wet) { if (fall) fall.gain.setTargetAtTime(wet * .16, ctx.currentTime, .5); }

// The train's engine and the roll of its wheels. near: 0 to 1; pull: how hard the engine works.
export function trainSound(near, speed, pull) { if (!rails) return; const t = ctx.currentTime; rails.gain.setTargetAtTime(near * (.14 + .3 * Math.min(1, speed / 14) + .16 * pull), t, .25); rails.hum.frequency.setTargetAtTime(38 + 26 * pull + speed * .5, t, .5); }

function tone(type, from, to, length, vol, delay = 0, cutoff = 6000) {
  if (!ctx) return;
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter();
  o.type = type; l.type = 'lowpass'; l.frequency.value = cutoff;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + length);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.setValueAtTime(vol, t + length * .6); g.gain.linearRampToValueAtTime(0, t + length);
  o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + length + .02);
}
// Every kind of vehicle has a horn of its own. notes: the tones that sound together; cut: how bright; air: a horn blown with air, which swells and starts a little low;
// short, long: how one is pressed, as [after, for how long] in seconds; rough: how it rattles. Two of a kind differ a little.
const HORNS = {
  tuk: { notes: [587, 698], type: 'square', cut: 2300, short: [[0, .075], [.12, .1]], long: [[0, .08], [.12, .08], [.24, .5]] },
  bike: { notes: [784], type: 'square', cut: 3000, short: [[0, .2]], long: [[0, .1], [.15, .1], [.3, .5]], loud: 1.15 },
  car: { notes: [415, 523], type: 'square', cut: 2500, short: [[0, .28]], long: [[0, .14], [.2, .8]] },
  van: { notes: [349, 440], type: 'square', cut: 2000, short: [[0, .15], [.22, .22]], long: [[0, .15], [.22, .8]] },
  bus: { notes: [185, 233, 277], type: 'sawtooth', cut: 1500, air: true, short: [[0, .6]], long: [[0, .22], [.3, 1.1]], loud: 1.1 },
  lorry: { notes: [147, 185, 220], type: 'sawtooth', cut: 1250, air: true, short: [[0, .75]], long: [[0, .3], [.4, 1.2]], loud: 1.2 },
  tractor: { notes: [262, 277], type: 'sawtooth', cut: 1100, rough: 23, short: [[0, .42]], long: [[0, .25], [.34, .8]] },
};
// Private buses play a few notes: [half tones above the lowest, how long]. The tunes belong to this game.
const TUNES = [[[0, .11], [7, .11], [4, .11], [7, .11], [12, .24], [7, .11], [12, .34]], [[12, .1], [9, .1], [5, .1], [9, .1], [0, .1], [5, .1], [9, .36]], [[0, .16], [4, .08], [7, .16], [4, .08], [9, .16], [7, .32]]];
let tuned = 0;
function blow(kind, near, angry, n, own = false) {
  if (!ctx) return; const v = own ? .1 : .035 + .065 * near;
  if (kind === 'cycle') { const f = 2350 * (1 + (n % 5 - 2) * .03); for (const d of angry ? [0, .1, .3, .4, .6, .7] : [0, .1, .32, .42]) for (const [k, a] of [[1, 1], [1.51, .45], [2.76, .3]]) chime(f * k, .5 / k, v * .8 * a, d); return; }
  const H = HORNS[kind] ?? HORNS.car, by = 1 + (n % 5 - 2) * .017, cut = H.cut * (phone ? 1.4 : 1) * (own ? 1 : .4 + .6 * near), loud = v * (H.loud ?? 1);
  if (kind === 'bus' && n % 3 && !angry) { if (ctx.currentTime < tuned) return; let d = 0; for (const [k, l] of TUNES[n % TUNES.length]) { const f = 311 * by * 2 ** (k / 12); for (const [m, a] of [[1, .8], [1.26, .4], [2, .25]]) blast('sawtooth', f * m, l * .94, loud * a, d, cut * 1.4, true, 0); d += l; } tuned = ctx.currentTime + d; return; }
  for (const [d, l] of angry ? H.long : H.short) H.notes.forEach((f, i) => blast(H.type, f * by, l, loud * (i ? .7 : 1) * (H.notes.length > 2 ? .75 : 1), d, cut, H.air, H.rough));
}
function blast(type, f, length, vol, delay, cut, air, rough) {
  const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(), up = Math.min(air ? .05 : .008, length * .3), off = air ? .07 : .02;
  o.type = type; l.type = 'lowpass'; l.Q.value = 1.6; l.frequency.setValueAtTime(cut * (air ? .5 : 1), t); l.frequency.linearRampToValueAtTime(cut, t + up * 1.5); o.frequency.setValueAtTime(f * (air ? .955 : 1), t); o.frequency.linearRampToValueAtTime(f, t + up); o.frequency.setValueAtTime(f, t + length); o.frequency.linearRampToValueAtTime(f * .97, t + length + off);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + up); g.gain.setValueAtTime(vol, t + length); g.gain.linearRampToValueAtTime(0, t + length + off);
  if (rough) { const r = ctx.createOscillator(), k = ctx.createGain(); r.type = 'square'; r.frequency.value = rough; k.gain.value = f * .035; r.connect(k); k.connect(o.frequency); r.start(t); r.stop(t + length + off + .02); }
  o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + length + off + .02);
}
function chime(f, length, vol, delay) { const t = ctx.currentTime + delay, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + length); o.connect(g); g.connect(out); o.start(t); o.stop(t + length + .02); }
function noise(length, vol, cutoff) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * length), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; l.type = 'lowpass'; l.frequency.value = cutoff; g.gain.value = vol; s.connect(l); l.connect(g); g.connect(out); s.start();
}

// An animal's call: a rough tone that bends through [seconds, pitch] points, shaped by a mouth at [first, second] hertz.
function call(points, type, vol, mouth, { q = 2.5, growl = 0, rate = 40, delay = 0, fade = .08 } = {}) {
  if (!ctx || vol < .004) return; const t = ctx.currentTime + delay, o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), end = points.at(-1)[0]; o.type = type; o.frequency.setValueAtTime(points[0][1], t); for (const [s, p] of points.slice(1)) o.frequency.linearRampToValueAtTime(p, t + s);
  if (growl) { const r = ctx.createOscillator(), rg = ctx.createGain(); r.frequency.value = rate; rg.gain.value = growl; r.connect(rg); rg.connect(o.frequency); r.start(t); r.stop(t + end + .05); } f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(mouth[0], t); f.frequency.linearRampToValueAtTime(mouth[1], t + end * .45); f.frequency.linearRampToValueAtTime(mouth[0], t + end);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.05, end * .25)); g.gain.setValueAtTime(vol, t + end - fade * .9); g.gain.linearRampToValueAtTime(0, t + end); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + end + .05);
}
// Speech. A speaker who starts a new line stops their old one, and no more than three people talk at once.
const packs = new Map(), clips = new Map(), talking = new Map(), lastAsk = new Map();
// One file holds everything a voice says, end to end. A clip is [voice, first byte, bytes, seconds].
const pack = name => { if (!packs.has(name)) packs.set(name, fetch(`voice/${name}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).catch(e => { packs.delete(name); throw e; })); return packs.get(name); };
// Only the line itself is fetched, a few kilobytes, so it comes in time on a mobile network. Where the server can't send a part of a file, the whole file comes once.
let parts = null;
async function bytes(name, at, size) {
  const piece = async () => { const o = { headers: { Range: `bytes=${at}-${at + size - 1}` } }, r = await fetch(`voice/${name}.mp3`, o).catch(() => fetch(`voice/${name}.mp3`, { ...o, cache: 'no-store' })); /* Chrome's cache can refuse a part that lies next to another */ if (r.status === 206) { const b = await r.arrayBuffer(); if (b.byteLength === size) return b; } else if (r.ok && !packs.has(name)) packs.set(name, r.arrayBuffer().catch(e => { packs.delete(name); throw e; })); return null; };
  if (!packs.has(name)) { let b; if (!parts) { const first = piece(); parts = first.then(x => !!x, () => { parts = null; return true; }); b = await first; } else if (await parts) b = await piece(); if (b) return b; }
  return (await pack(name)).slice(at, at + size);
}
// Safari needs the older form with callbacks. Some decoders know an MP3 only by its label, so a refused clip is tried again with one.
const decode = b => new Promise((yes, no) => { ctx.decodeAudioData(b, yes, no)?.catch?.(() => {}); });
const label = b => { const l = new Uint8Array(b.byteLength + 10); l.set([73, 68, 51, 4]); l.set(new Uint8Array(b), 10); return l.buffer; };
export function loadClip([name, at, size]) {
  if (!ctx) return Promise.resolve(null); const key = `${name} ${at}`;
  if (!clips.has(key)) { if (clips.size > 90) clips.delete(clips.keys().next().value); clips.set(key, bytes(name, at, size).then(b => { const copy = b.slice(0); return decode(b).catch(() => decode(label(copy))); }).catch(() => { clips.delete(key); return null; })); }
  return clips.get(key);
}
export async function playClip(clip, vol, rate, who, instead) {
  if (!ctx || muted || vol < .02) return; const asked = ctx.currentTime, mine = {}; lastAsk.set(who, mine); const buf = await loadClip(clip); if (lastAsk.get(who) !== mine) return; if (!buf) return instead?.(); if (ctx.currentTime - asked > 4) return; hush(who); if (talking.size >= 3) return;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out); talking.set(who, { s, g }); s.onended = () => { if (talking.get(who)?.s === s) talking.delete(who); }; s.start();
}
export function hush(who) { who === undefined ? lastAsk.clear() : lastAsk.delete(who); for (const [k, { s, g }] of who === undefined ? [...talking] : [[who, talking.get(who)]].filter(e => e[1])) { g.gain.setTargetAtTime(0, ctx.currentTime, .03); s.stop(ctx.currentTime + .15); talking.delete(k); } }
export const speaking = () => talking.size;

export const sfx = {
  // The telephone: DropMe rings, a hire taken, a hire let go, a message.
  ring() { [659, 784, 988, 784, 1175].forEach((f, i) => { tone('triangle', f, f, .15, .1, i * .13, 5200); tone('sine', f * 2, f * 2, .12, .035, i * .13, 7000); }); }, taken() { [784, 988, 1319].forEach((f, i) => tone('triangle', f, f, .16, .1, i * .09, 5200)); }, refused() { [587, 440].forEach((f, i) => tone('triangle', f, f, .15, .08, i * .12, 3600)); }, ping() { [1175, 1568].forEach((f, i) => tone('sine', f, f, .14, .08, i * .1, 7000)); },
  // The horn of what the player drives. n tells one vehicle from another.
  horn(kind = 'tuk', n = 0) { blow(kind, 1, false, n, true); },
  // near: 1 beside you, 0 far away. Angry drivers lean on it.
  traffic(kind, near = 1, angry = false, n = 0) { blow(kind, near, angry, n); },
  // A wordless shout: a buzzing voice through moving mouth shapes.
  shout(near = 1, high = false, parts = 3) {
    if (!ctx) return; const VOWEL = [[760, 1250], [480, 950], [420, 1950], [340, 2250], [560, 1750]], t0 = ctx.currentTime, base = (high ? 235 : 135) * (.92 + Math.random() * .2), o = ctx.createOscillator(), g = ctx.createGain(), f = [0, 1].map(() => ctx.createBiquadFilter()), vol = .1 + .34 * near, len = .17; let v = Math.random() * 5 | 0;
    o.type = 'sawtooth'; g.gain.setValueAtTime(0, t0); f.forEach((k, i) => { k.type = 'bandpass'; k.Q.value = i ? 9 : 6; o.connect(k); k.connect(g); }); g.connect(out); noise(.05, .1 * near, 2400);
    for (let i = 0; i < parts; i++) { const t = t0 + .02 + i * len, last = i === parts - 1, l = last ? len * 1.9 : len; v = (v + 1 + Math.random() * 3 | 0) % 5; o.frequency.setValueAtTime(base * (1.1 + .22 * Math.random()), t); o.frequency.linearRampToValueAtTime(base * (last ? .86 : 1.12), t + l); f.forEach((k, q) => k.frequency.setTargetAtTime(VOWEL[v][q] * (high ? 1.15 : 1), t, .025)); g.gain.setTargetAtTime(vol, t, .018); g.gain.setTargetAtTime(last ? 0 : vol * .25, t + l * .72, .03); }
    o.start(t0); o.stop(t0 + parts * len + .45);
  },
  moo() { tone('sawtooth', 165, 98, .9, .16, 0, 520); },
  goat() { for (let i = 0; i < 5; i++) tone('sawtooth', 470 - i * 12, 420, .07, .08, i * .085, 1500); },
  // v: 1 beside you, 0 far away. idle: only minding its own business.
  animal(kind, v = 1, idle = false) {
    const r = .94 + Math.random() * .12, p = l => l.map(([t, f]) => [t, f * r]);
    if (kind === 'cat') call(p([[0, 560], [.12, 780], [.4, 700], [.62, 470]]), 'sawtooth', .24 * v, [900, 1900], { q: 3 });
    else if (kind === 'purr') for (let i = 0; i < 3; i++) call([[0, 46], [.55, 52]], 'sawtooth', .3 * v, [240, 300], { q: 1.2, delay: i * .62, fade: .2 });
    else if (kind === 'buffalo') call(p([[0, 118], [.3, 142], [1.1, 88]]), 'sawtooth', .5 * v, [260, 420], { q: 1.4, growl: 9, rate: 31, fade: .4 });
    else if (kind === 'elephant') { if (idle) call(p([[0, 58], [.7, 66], [1.6, 52]]), 'sawtooth', .6 * v, [150, 210], { q: 1, growl: 8, rate: 19, fade: .5 }); else { call(p([[0, 330], [.14, 690], [.6, 820], [1.0, 640], [1.35, 380]]), 'sawtooth', .32 * v, [900, 1700], { q: 1.1, growl: 46, rate: 58, fade: .3 }); call(p([[0, 170], [.14, 345], [.6, 410], [1.0, 320], [1.35, 190]]), 'square', .1 * v, [700, 1200], { q: .8, growl: 30, rate: 58, fade: .3 }); } }
    else if (kind === 'monkey') for (let i = 0; i < (idle ? 2 : 5); i++) call(p([[0, 620], [.05, 900], [.1, 540]]), 'sawtooth', .2 * v, [1100, 2100], { delay: i * .13, growl: 60, rate: 90, fade: .04 });
    else if (kind === 'rooster' && idle) { let t = 0; for (const [l, a, b] of [[.13, 480, 620], [.12, 700, 740], [.2, 820, 900], [.7, 980, 520]]) { call(p([[0, a], [l * .4, b], [l, l > .5 ? 430 : b * .92]]), 'sawtooth', .22 * v, [1200, 2000], { q: 1.6, delay: t, growl: 26, rate: 64, fade: .06 }); t += l + .05; } }
    else if (kind === 'hen' || kind === 'rooster') for (let i = 0; i < (idle ? 3 : 7); i++) call(p([[0, 390 + (i % 3) * 40], [.04, 560], [.08, 360]]), 'sawtooth', (idle ? .1 : .2) * v, [900, 1500], { delay: i * (idle ? .24 : .1) + Math.random() * .03, growl: 40, rate: 70, fade: .03 });
    else if (kind === 'crow') for (let i = 0; i < (idle ? 2 : 3); i++) call(p([[0, 430], [.07, 520], [.27, 390]]), 'sawtooth', .22 * v, [1150, 1650], { q: 1.6, delay: i * .36, growl: 85, rate: 82, fade: .07 });
    else if (kind === 'peacock') for (let i = 0; i < 2; i++) call(p([[0, 560], [.16, 1020], [.42, 960], [.62, 560]]), 'sawtooth', .2 * v, [1100, 2300], { q: 2.4, delay: i * .75, fade: .12 });
    else if (kind === 'egret') call(p([[0, 240], [.2, 200]]), 'sawtooth', .14 * v, [700, 900], { growl: 60, rate: 48 });
    if (!idle && (kind === 'crow' || kind === 'egret' || kind === 'hen' || kind === 'rooster')) for (let i = 0; i < 5; i++) setTimeout(() => noise(.06, .07 * v, 900), i * 75);
  },
  // A bark is a short, rough yelp through a moving mouth. calm: a soft woof.
  bark(calm) {
    if (!ctx) return; const t0 = ctx.currentTime; for (const d of calm ? [0] : [0, .24]) { const t = t0 + d, o = ctx.createOscillator(), r = ctx.createOscillator(), rg = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = calm ? 210 : 330; o.type = 'sawtooth'; o.frequency.setValueAtTime(p * .8, t); o.frequency.linearRampToValueAtTime(p * 1.5, t + .035); o.frequency.exponentialRampToValueAtTime(p * .7, t + .15); r.frequency.value = 74; rg.gain.value = p * .3; r.connect(rg); rg.connect(o.frequency); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(620, t); f.frequency.linearRampToValueAtTime(1250, t + .04); f.frequency.exponentialRampToValueAtTime(520, t + .16); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(calm ? .2 : .34, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + .19); o.connect(f); f.connect(g); g.connect(out); o.start(t); r.start(t); o.stop(t + .22); r.stop(t + .22); } noise(.05, .08, 2200);
  },
  rustle() { for (const d of [0, 70, 150]) setTimeout(() => noise(.09, .07, 4200 + d * 6), d); },
  munch() { for (const d of [0, 230, 470, 720]) setTimeout(() => noise(.07, .11, 1300), d); },
  // A few bars of papare: drum and trumpet.
  papare(v = 1) { for (let i = 0; i < 12; i++) { tone('sine', i % 3 ? 150 : 95, 50, .12, .24 * v, i * .17); if (i % 3) setTimeout(() => noise(.04, .09 * v, 3200), i * 170); } [587, 587, 698, 784, 698, 587, 523, 587].forEach((f, i) => { tone('sawtooth', f, f * 1.01, .2, .055 * v, .1 + i * .23, 2600); tone('sawtooth', f * 1.26, f * 1.27, .2, .03 * v, .1 + i * .23, 2200); }); },
  crash() { noise(.32, .6, 1100); tone('square', 120, 45, .18, .16, 0, 600); },
  // v: 1 a hard blow. A dull thump with a slap on top.
  punch(v = 1) { noise(.05, .22 + .3 * v, 1700); tone('sine', 165, 58, .1, .22 + .22 * v); noise(.11, .2 * v, 420); }, thud(v = 1) { noise(.16, .5 * v, 380); tone('sine', 92, 42, .16, .3 * v); },
  // One half of a two-tone siren. v: how near. The police sound higher and quicker than an ambulance.
  siren(v, high, police) { const f = police ? high ? 760 : 590 : high ? 610 : 455; for (const k of [1, 2.01]) tone('triangle', f * k, f * k * (police ? high ? .985 : 1.015 : 1), .58, (k > 1 ? .05 : .13) * v, 0, 700 + 2400 * v); },
  dial() { [697, 852, 770, 941].forEach((f, i) => tone('sine', f, f, .09, .07, i * .13)); }, wreck(v = 1) { noise(.5, .55 * v, 2600); noise(.9, .3 * v, 900); [2100, 2900, 1700, 3400].forEach((f, i) => tone('sine', f, f * .96, .07, .045 * v, .09 + i * .07)); },
  bump() { noise(.12, .35, 500); tone('sine', 110, 55, .14, .3); },
  board() { [440, 554, 659].forEach((f, i) => tone('triangle', f, f, .11, .2, i * .07)); },
  pay() { [659, 784, 988, 1319].forEach((f, i) => tone('triangle', f, f, .16, .2, i * .075)); },
  near() { tone('sine', 700, 1300, .16, .12); },
  sad() { tone('triangle', 330, 208, .5, .2); },
  skid(v) { noise(.24, .11 * v, 2600); tone('sawtooth', 620 + Math.random() * 90, 540, .2, .018 * v, 0, 1500); },
  step() { noise(.05, .1, 700); },
  bat(q) { noise(.05, .25 + .35 * q, 2600); tone('triangle', 520 + 260 * q, 240, .07, .18 + .25 * q, 0, 3800); }, swish() { noise(.12, .07, 1500); }, throw() { noise(.1, .05, 1200); }, bounce(v) { noise(.05, .22 * v, 700); tone('sine', 190, 90, .07, .25 * v); },
  stumps() { noise(.09, .4, 3000); [620, 840, 510].forEach((f, i) => tone('triangle', f, f * .7, .09, .2, i * .045)); }, pop(v) { noise(.045, .18 + .22 * v, 1500); tone('sine', 250 + 90 * v, 120, .09, .22 + .25 * v); }, net() { noise(.16, .16, 1400); }, whistle(l = .34) { tone('sine', 2350, 2290, l, .05); tone('sine', 2480, 2400, l, .035, .01); noise(l, .02, 5000); }, sand() { noise(.18, .3, 800); },
  // A small crowd: clapping, with a few whistles when it is a big moment.
  cheer(v = 1) { for (let i = 0; i < 26 * v + 8; i++) setTimeout(() => noise(.035, (.05 + Math.random() * .07) * v, 2300 + Math.random() * 1500), 60 + Math.random() * 1500 + i * 12); if (v > .7) for (const d of [.1, .7]) tone('sine', 1900, 2600, .28, .035, d); },
  clack(v) { noise(.03, Math.min(.5, v / 2600), 3200); tone('sine', 1500, 900, .025, Math.min(.2, v / 6000)); },
  splash(v = 1) { noise(.34, .34 * v, 1900); noise(.16, .3 * v, 700); tone('sine', 420, 150, .14, .1 * v); }, reel() { noise(.018, .1, 5200); }, pour() { for (let i = 0; i < 9; i++) setTimeout(() => noise(.14, .1, 2600 + Math.random() * 1200), i * 115); },
  drop() { noise(.12, .3, 900); tone('sine', 260, 120, .12, .2); },
  card() { noise(.06, .22, 4200); },
  sip() { noise(.34, .1, 2900); tone('sine', 300, 180, .09, .05, .4); },
  bite() { noise(.07, .22, 1700); setTimeout(() => noise(.06, .1, 900), 260); setTimeout(() => noise(.06, .09, 900), 520); },
  beat(v) { noise(.07, .42 * v, 520); tone('sine', 120, 62, .07, .22 * v); }, squeal(v) { tone('sine', 2100, 1650, 1.5, .03 * v); noise(1.3, .16 * v, 3600); },
  trainHorn(v) { for (const [d, l] of [[0, .95], [1.25, .4]]) for (const f of [277, 349, 415]) tone('sawtooth', f, f * .995, l, .085 * v, d, 700 + 1500 * v); },
  door() { noise(.09, .3, 800); tone('sine', 130, 70, .1, .2); },
  open() { noise(.05, .2, 1800); tone('sine', 240, 160, .06, .12); }, sit() { noise(.14, .14, 500); }, snap() { noise(.03, .3, 4200); setTimeout(() => noise(.05, .22, 2600), 70); }, ding() { tone('sine', 1760, 1745, .5, .13); tone('sine', 3520, 3490, .22, .05); noise(.015, .1, 5000); }, bell() { for (let i = 0; i < 6; i++) { tone('sine', 1320, 1310, .3, .09, i * .17); tone('sine', 2650, 2630, .18, .04, i * .17); } },
  drum(v = 1) { tone('sine', 190, 74, .2, .3 * v); noise(.04, .13 * v, 900); }, thunder() { noise(2.6, .8, 170); setTimeout(() => noise(1.8, .5, 110), 500); }, hurt() { noise(.12, .3, 600); tone('triangle', 220, 120, .2, .16); },
  tick() { tone('sine', 1050, 1050, .05, .16); }, slide() { noise(.5, .07, 1500); }, heart() { tone('sine', 74, 48, .1, .34); tone('sine', 88, 60, .09, .22, .2); }, beep() { tone('sine', 940, 940, .07, .035); },
  over() { [523, 440, 349, 262].forEach((f, i) => tone('triangle', f, f, .28, .2, i * .17)); },
};
