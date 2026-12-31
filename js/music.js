// Calm background music, composed as it plays. Each mood has its own chords, tempo and instruments, and changes at the end of a bar.
import { sharedAudio, speaking } from './audio.js';

const N = n => 440 * 2 ** ((n - 69) / 12); // note numbers, 60 is middle C
// beat: seconds in one step. chords: [bass note, notes above]. tune: scale the melody walks on. parts: how loud each instrument is.
// Old carols that belong to everybody. Each bar: a chord, then the tune as [note, steps]. 0 is a rest.
const C = [48, [55, 60, 64]], F = [41, [57, 60, 65]], G = [43, [55, 59, 62]], D7 = [38, [54, 60, 62]], Am = [45, [57, 60, 64]], jingle = [[C, [76, 2], [76, 2], [76, 4]], [C, [76, 2], [76, 2], [76, 4]], [C, [76, 2], [79, 2], [72, 3], [74, 1]], [C, [76, 8]], [F, [77, 2], [77, 2], [77, 3], [77, 1]], [C, [77, 2], [76, 2], [76, 2], [76, 1], [76, 1]]];
const CAROLS = [
  { beat: .175, steps: 8, bells: .8, bars: [...jingle, [D7, [76, 2], [74, 2], [74, 2], [76, 2]], [G, [74, 4], [79, 4]], ...jingle, [G, [79, 2], [79, 2], [77, 2], [74, 2]], [C, [72, 6], [0, 2]]] },
  { beat: .33, steps: 6, bells: 0, bars: [[C, [79, 3], [81, 1], [79, 2]], [C, [76, 6]], [C, [79, 3], [81, 1], [79, 2]], [C, [76, 6]], [G, [86, 4], [86, 2]], [G, [83, 6]], [C, [84, 4], [84, 2]], [C, [79, 6]], [F, [81, 4], [81, 2]], [F, [84, 3], [83, 1], [81, 2]], [C, [79, 3], [81, 1], [79, 2]], [C, [76, 6]], [F, [81, 4], [81, 2]], [F, [84, 3], [83, 1], [81, 2]], [C, [79, 3], [81, 1], [79, 2]], [C, [76, 6]], [G, [86, 4], [86, 2]], [G, [89, 3], [86, 1], [83, 2]], [C, [84, 6]], [C, [88, 6]], [C, [84, 2], [79, 2], [76, 2]], [G, [79, 3], [77, 1], [74, 2]], [C, [72, 6]], [C, [0, 6]]] },
  { beat: .19, steps: 6, bells: .6, bars: [[C, [72, 2], [72, 1], [74, 1], [72, 1], [71, 1]], [F, [69, 2], [69, 2], [69, 2]], [D7, [74, 2], [74, 1], [76, 1], [74, 1], [72, 1]], [G, [71, 2], [67, 2], [67, 2]], [C, [76, 2], [76, 1], [77, 1], [76, 1], [74, 1]], [Am, [72, 2], [69, 2], [67, 1], [67, 1]], [F, [69, 2], [74, 2], [71, 2]], [C, [72, 4], [67, 2]], [C, [72, 2], [72, 2], [72, 2]], [G, [71, 4], [71, 2]], [D7, [72, 2], [71, 2], [69, 2]], [G, [67, 4], [74, 2]], [C, [76, 2], [74, 2], [72, 2]], [G, [79, 2], [67, 2], [67, 1], [67, 1]], [F, [69, 2], [74, 2], [71, 2]], [C, [72, 6]]] },
];
// Auld Lang Syne, for the turn of the year.
const YEARS = [{ beat: .27, steps: 8, bells: .35, bars: [[C, [72, 3], [72, 1], [72, 2], [76, 2]], [G, [74, 3], [72, 1], [74, 2], [76, 2]], [C, [72, 3], [72, 1], [76, 2], [79, 2]], [F, [81, 6], [81, 2]], [C, [79, 3], [76, 1], [76, 2], [72, 2]], [G, [74, 3], [72, 1], [74, 2], [76, 2]], [F, [72, 3], [69, 1], [69, 2], [67, 2]], [C, [72, 6], [81, 2]], [C, [79, 3], [76, 1], [76, 2], [72, 2]], [G, [74, 3], [72, 1], [74, 2], [81, 2]], [C, [79, 3], [76, 1], [76, 2], [79, 2]], [F, [81, 6], [84, 2]], [C, [79, 3], [76, 1], [76, 2], [72, 2]], [G, [74, 3], [72, 1], [74, 2], [76, 2]], [F, [72, 3], [69, 1], [69, 2], [67, 2]], [C, [72, 6], [67, 2]]] }];
let carol = 0, verse = 0;
const MOODS = {
  xmas: { carols: CAROLS }, newyear: { carols: YEARS },
  title: { beat: .33, steps: 12, chords: [[45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]]], scale: [69, 72, 74, 76, 79, 81, 84], parts: { pad: .8, pluck: .75, flute: .8, bass: .7 }, sparse: .5 },
  walk: { beat: .3, steps: 8, chords: [[48, [55, 60, 64, 67]], [45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [43, [55, 59, 62, 67]]], scale: [67, 69, 72, 74, 76, 79, 81], parts: { pad: .45, pluck: .9, flute: .5, bass: .6, shaker: .25 }, sparse: .55 },
  drive: { beat: .165, steps: 12, chords: [[43, [55, 59, 62, 67]], [48, [55, 60, 64, 67]], [50, [57, 62, 66, 69]], [43, [55, 59, 62, 67]]], scale: [67, 69, 71, 74, 76, 79, 81], parts: { pad: .3, pluck: .85, flute: .45, bass: .9, shaker: .6, drum: .7 }, sparse: .5, lilt: true },
  rush: { beat: .143, steps: 12, chords: [[45, [57, 60, 64, 69]], [43, [55, 59, 62, 67]], [41, [57, 60, 65, 69]], [40, [56, 59, 64, 68]]], scale: [69, 71, 72, 74, 76, 79, 81], parts: { pad: .3, pluck: 1, flute: .4, bass: 1, shaker: .8, drum: 1 }, sparse: .45, lilt: true },
  wadiya: { beat: .36, steps: 8, chords: [[41, [57, 60, 64, 69]], [40, [55, 59, 64, 67]], [38, [57, 60, 65, 69]], [43, [55, 60, 62, 65]]], scale: [65, 67, 69, 72, 74, 76, 79], parts: { pad: .65, pluck: .8, flute: .35, bass: .55, shaker: .15 }, sparse: .65 },
  night: { beat: .42, steps: 8, chords: [[45, [57, 60, 64, 71]], [41, [57, 60, 64, 69]], [38, [57, 62, 65, 69]], [40, [56, 59, 62, 64]]], scale: [64, 67, 69, 72, 74, 76, 79], parts: { pad: 1, pluck: .45, flute: .7, bass: .5 }, sparse: .72 },
};
// Short phrases, as steps along the scale and lengths. The player of the flute picks one, answers it, and rests.
const PHRASES = [[[4, 3], [3, 1], [2, 2], [1, 2], [2, 4]], [[2, 2], [3, 2], [4, 2], [6, 2], [5, 4]], [[5, 3], [4, 1], [3, 2], [4, 2], [2, 4]], [[1, 2], [2, 2], [4, 3], [3, 1], [1, 4]], [[6, 4], [5, 2], [4, 2], [3, 4]], [[2, 3], [4, 3], [3, 2], [2, 4]]];
const PICKS = [[0, 2, 1, 3, 2, 1, 3, 2, 1, 2, 3, 1], [0, 1, 2, 3, 1, 2, 3, 2, 1, 3, 2, 1], [3, 1, 2, 0, 2, 1, 3, 1, 2, 0, 1, 2]];

let A = null, mood = null, wanted = null, at = 0, bar = 0, on = true, strings = new Map(), phrase = null, last = 0;
function setup() {
  const s = sharedAudio(); if (!s) return null; const { ctx } = s, bus = ctx.createGain(), wet = ctx.createGain(), dry = ctx.createGain(), room = ctx.createConvolver(), warm = ctx.createBiquadFilter(), n = Math.floor(ctx.sampleRate * 2.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { const t = i / n; low += ((Math.random() * 2 - 1) - low) * (.55 - .42 * t); d[i] = low * (1 - t) ** 3.2; } } room.buffer = ir; warm.type = 'lowpass'; warm.frequency.value = 5200; bus.gain.value = 0; wet.gain.value = .5; dry.gain.value = .85; const mixer = ctx.createGain(); mixer.connect(dry); mixer.connect(room); room.connect(wet); dry.connect(warm); wet.connect(warm); warm.connect(bus); bus.connect(s.out);
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1; return { ctx, bus, mixer, hiss };
}
// A plucked nylon string, worked out once for each note.
function string(note) {
  if (strings.has(note)) return strings.get(note); const { ctx } = A, r = ctx.sampleRate, p = r / N(note), L = Math.floor(p), frac = p - L, len = Math.floor(r * 1.9), b = ctx.createBuffer(1, len, r), d = b.getChannelData(0), ring = new Float32Array(L + 1); let y = 0; for (let i = 0; i <= L; i++) { y += ((Math.random() * 2 - 1) - y) * .42; ring[i] = y; } const pick = Math.floor(L * .22), soft = ring.slice(); for (let i = 0; i <= L; i++) ring[i] = soft[i] - .6 * soft[(i + pick) % (L + 1)];
  let k = 0, was = 0; const keep = .9965 - Math.min(.006, N(note) / 160000); for (let i = 0; i < len; i++) { const a = ring[k], c = ring[(k + 1) % (L + 1)], v = (a * (1 - frac * .5) + c * frac * .5) * .55 + was * .45; was = a; ring[k] = v * keep; d[i] = a * Math.min(1, i / 60) * (1 - i / len); k = (k + 1) % (L + 1); } strings.set(note, b); return b;
}
const env = (g, t, up, hold, down, v) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setValueAtTime(v, t + up + hold); g.gain.exponentialRampToValueAtTime(.0004, t + up + hold + down); g.gain.linearRampToValueAtTime(0, t + up + hold + down + .02); };
function out(pan) { const { ctx, mixer } = A, g = ctx.createGain(); if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(mixer); } else g.connect(mixer); return g; }
const play = {
  pluck(t, note, v, pan = .25) { const s = A.ctx.createBufferSource(), g = out(pan); s.buffer = string(note); g.gain.value = v * .5; s.connect(g); s.start(t); },
  bass(t, note, v, len) { const { ctx } = A, o = ctx.createOscillator(), g = out(0); o.type = 'triangle'; o.frequency.value = N(note); env(g, t, .02, len * .35, len * .6, v * .3); o.connect(g); o.start(t); o.stop(t + len + .1); },
  pad(t, notes, v, len) { const { ctx } = A, f = ctx.createBiquadFilter(), g = out(0); f.type = 'lowpass'; f.frequency.setValueAtTime(420, t); f.frequency.linearRampToValueAtTime(900, t + len * .5); f.frequency.linearRampToValueAtTime(420, t + len + 1.4); env(g, t, len * .4, len * .35, 1.7, v * .055); f.connect(g); for (const n of notes) for (const c of [-6, 5]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = N(n); o.detune.value = c; o.connect(f); o.start(t); o.stop(t + len + 2.2); } },
  // A bamboo flute: a soft tone, some breath, and a slow waver that comes in late.
  flute(t, note, v, len, from) { const { ctx } = A, o = ctx.createOscillator(), o2 = ctx.createOscillator(), w = ctx.createOscillator(), wd = ctx.createGain(), g = out(-.2), h = ctx.createGain(), b = ctx.createBufferSource(), bf = ctx.createBiquadFilter(), bg = ctx.createGain(), f = N(note); o.type = 'sine'; o2.type = 'triangle'; h.gain.value = .22; w.frequency.value = 4.9; wd.gain.setValueAtTime(0, t); wd.gain.linearRampToValueAtTime(f * .007, t + Math.min(.6, len)); w.connect(wd); wd.connect(o.frequency); wd.connect(o2.frequency); for (const q of [o, o2]) { q.frequency.setValueAtTime(from ? N(from) : f * .985, t); q.frequency.exponentialRampToValueAtTime(f, t + (from ? .09 : .05)); } env(g, t, .07, Math.max(.05, len - .16), .22, v * .15); b.buffer = A.hiss; b.loop = true; bf.type = 'bandpass'; bf.frequency.value = f * 2; bf.Q.value = 2.5; bg.gain.value = .13; o.connect(g); o2.connect(h); h.connect(g); b.connect(bf); bf.connect(bg); bg.connect(g); for (const q of [o, o2, w, b]) { q.start(t); q.stop(t + len + .4); } },
  // A small bell with its high, uneven overtones.
  bell(t, note, v, pan = -.1) { const { ctx } = A, g = out(pan), f = N(note); for (const [k, a, d] of [[1, 1, 1.5], [2.76, .34, .8], [5.4, .13, .35]]) { const o = ctx.createOscillator(), h = ctx.createGain(); o.frequency.value = f * k; env(h, t, .004, .01, d, a * v * .19); o.connect(h); h.connect(g); o.start(t); o.stop(t + d + .1); } },
  shaker(t, v) { const { ctx } = A, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = out(.35); s.buffer = A.hiss; f.type = 'highpass'; f.frequency.value = 6500; env(g, t, .012, .005, .05, v * .055); s.connect(f); f.connect(g); s.start(t, Math.random() * .8, .12); },
  drum(t, v, high) { const { ctx } = A, o = ctx.createOscillator(), g = out(-.12), f = high ? 205 : 98; o.type = 'sine'; o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f, t + .06); env(g, t, .003, .01, high ? .14 : .26, v * (high ? .17 : .3)); o.connect(g); o.start(t); o.stop(t + .5); },
};
function sing(t0, songs) { // one bar of a carol, and how long it takes
  const s = songs[carol % songs.length], [[root, notes], ...tune] = s.bars[bar], long = s.steps * s.beat; play.pad(t0, notes, .55, long); play.bass(t0, root, .55, long * .5); if (s.steps === 8) play.bass(t0 + long / 2, root + 7, .35, long * .4);
  for (let i = s.steps === 8 ? 2 : 0; i < s.steps; i += s.steps === 8 ? 4 : 2) for (const n of i ? notes : [notes[0]]) play.pluck(t0 + i * s.beat + Math.random() * .014, n, .42); if (s.bells) for (let i = 0; i < s.steps; i += s.steps === 8 ? 1 : 2) play.shaker(t0 + i * s.beat, s.bells * (i % 2 ? .5 : 1));
  let at = 0; for (const [n, l] of tune) { if (n) { play.bell(t0 + at * s.beat, n, .8); if (verse % 2) play.flute(t0 + at * s.beat, n - 12, .4, l * s.beat * .92); } at += l; } if (++bar >= s.bars.length) { bar = 0; if (++verse % 2 === 0) carol = (carol + 1) % songs.length; } return long;
}
function write(m, t0) { // one bar
  if (m.carols) return sing(t0, m.carols);
  const { beat: b, steps, chords, scale, parts, sparse, lilt } = m, [root, notes] = chords[bar % chords.length], long = steps * b, rnd = Math.random, hum = () => rnd() * .012; play.pad(t0, notes, parts.pad, long);
  const picks = PICKS[(bar >> 2) % PICKS.length]; for (let i = 0; i < steps; i++) if (lilt ? i % 3 !== 1 || rnd() < .4 : i % 2 === 0 || rnd() < .55) play.pluck(t0 + i * b + hum(), notes[picks[i % 12]], parts.pluck * (i % (lilt ? 3 : 4) ? .5 : .72) * (.85 + rnd() * .3));
  if (lilt) for (const [i, up] of [[0, 0], [3, 7], [6, 0], [9, 12], [11, 7]]) play.bass(t0 + i * b, root + up - (up > 7 ? 0 : 0), parts.bass * (i ? .6 : .9), b * 2.4); else { play.bass(t0, root, parts.bass, long * .55); if (rnd() < .7) play.bass(t0 + long * .5, root + 7, parts.bass * .6, long * .4); }
  if (parts.shaker) for (let i = 0; i < steps; i++) if (lilt ? i % 3 !== 1 : i % 2 === 0) play.shaker(t0 + i * b + hum(), parts.shaker * (i % (lilt ? 3 : 4) ? .55 : 1)); if (parts.drum) for (const [i, h] of [[0, 0], [2, 1], [3, 1], [6, 0], [8, 1], [9, 1], [11, 1]]) play.drum(t0 + i * b + hum() * .6, parts.drum * (h ? .5 : .85), h);
  // The melody asks in one bar, answers a little lower in the next, then leaves a space.
  const turn = bar % 4; if (turn === 0) phrase = rnd() < sparse ? null : PHRASES[rnd() * PHRASES.length | 0]; if (phrase && turn < 2) { let s = 0, total = phrase.reduce((a, p) => a + p[1], 0), fit = steps / total; phrase.forEach(([d, l], i) => { let n = scale[Math.max(0, Math.min(scale.length - 1, d - (turn && i > 1 ? 1 : 0)))]; if (i === phrase.length - 1) { const near = notes.flatMap(q => [q, q + 12]).filter(q => q >= scale[0] - 2 && q <= scale.at(-1)); n = near.reduce((a, q) => Math.abs(q - n) < Math.abs(a - n) ? q : a, near[0]); } play.flute(t0 + s * fit * b + hum(), n, parts.flute, l * fit * b * .94, i && rnd() < .35 ? last : 0); last = n; s += l; }); }
  bar++;
}
export function setMusic(v) { on = v; }
// Call often. name: the mood wanted now.
export function music(name) {
  if (!A) { A = setup(); if (!A) return; setInterval(tick, 90); } if (name && name !== wanted) wanted = name; const { ctx, bus } = A, loud = !on ? 0 : (speaking() ? .34 : .62) * (wanted === 'drive' || wanted === 'rush' ? .8 : 1); bus.gain.setTargetAtTime(loud, ctx.currentTime, speaking() ? .12 : .8);
}
function tick() {
  const { ctx } = A; if (ctx.state !== 'running' || !on || !wanted) { at = 0; return; } if (at < ctx.currentTime) at = ctx.currentTime + .08;
  while (at < ctx.currentTime + .5) { if (mood !== wanted) { mood = wanted; bar = 0; } const m = MOODS[mood]; at += write(m, at) ?? m.steps * m.beat; }
}
