// Spoken dialogue. The recordings are in voice/, and voices.js lists by its text where each line is.
import { VOICES } from './voices.js';
import { save } from './save.js';
import { playClip, loadClip, sfx } from './audio.js';

// Women among the named characters. Each of them has a voice of their own, played exactly as recorded.
const WOMEN = new Set(['aunty', 'tourist', 'bride', 'nurse', 'nethmi', 'tharushi', 'heroine', 'teller']);
// A woman is called sister, not brother. Lines that were not recorded that way stay as they are.
const she = t => t.replace(/මල්ලි/g, 'නංගි').replace(/අයියේ/g, 'අක්කේ').replace(/අයියා/g, 'අක්කා'), meant = t => { if (!save.look?.f) return t; const s = she(t); return VOICES[s] ? s : t; };
const find = (text, sex, who) => { const v = VOICES[meant(text)]; return v && (v[who] ?? v[sex] ?? v.m ?? v.f); };
export const lasts = text => find(text, 'm')?.[3] ?? 0;
// who: the name of a character, or { female, pitch } for people in the street. near: 0 to 1.
export function say(text, who, near = 1, loud = false) {
  const named = typeof who === 'string', sex = (named ? WOMEN.has(who) : who.female) ? 'f' : 'm', pitch = named ? 1 : who.pitch ?? 1, clip = find(text, sex, named ? who : ''), mumble = () => sfx.shout(near * .5, sex === 'f', Math.min(5, 1 + Math.round(text.length / 8)));
  if (/^මෑ/.test(text)) return sfx.goat(); // the goat speaks for itself
  if (clip) playClip(clip, (loud ? 1.5 : 1.15) * near ** 1.4, pitch, named ? who : who.key, mumble); else mumble();
}
// Fetch lines that are likely to be spoken soon.
export const ready = (texts, sex = 'm') => { for (const t of texts) { const c = find(t, sex); if (c) loadClip(c); } };
