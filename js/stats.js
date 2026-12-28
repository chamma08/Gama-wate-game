// Counting how the game is played, with PostHog. Nothing is kept or sent before the player says yes, and never a name or anything typed.
import { save } from './save.js';

// The project's own public key (phc_…) and where the project lives: https://us.i.posthog.com or https://eu.i.posthog.com. Without a key nothing here does anything.
const KEY = 'phc_wivFYaekvrgdouZ3kkbwYs99tdz4SFvEkuwHKQ8QmgQQ', HOST = 'https://us.i.posthog.com';
const PLACE = 'gama-wate-stats', IDLE = 30 * 60e3, DAY = 24 * 3600e3, MOST = 200;
// Not from the developer's own computer or home network, and not inside other pages.
const away = !/^(localhost$|127\.|10\.|192\.168\.|\[|$)|claude/.test(location.hostname);
const ready = !!KEY && away, shy = !!navigator.globalPrivacyControl || navigator.doNotTrack === '1';

// ---- who and when: a random number, and one for each visit that carries its time (UUID version 7)
const hex = (n, l) => n.toString(16).padStart(l, '0');
function number() { const b = crypto.getRandomValues(new Uint8Array(10)), t = hex(Date.now(), 12), r = [...b].map(v => hex(v, 2)).join(''); return `${t.slice(0, 8)}-${t.slice(8)}-7${r.slice(0, 3)}-${(8 + (b[9] & 3)).toString(16)}${r.slice(3, 6)}-${r.slice(6, 18)}`; }
let my = {}; try { const s = JSON.parse(localStorage.getItem(PLACE) || '{}'); if (s && typeof s === 'object') my = s; } catch { /* storage unavailable */ }
const keep = () => { try { localStorage.setItem(PLACE, JSON.stringify(my.on ? my : { on: false })); } catch { /* same */ } };
const uuid = v => typeof v === 'string' && /^[0-9a-f-]{36}$/.test(v);
if (typeof my.on !== 'boolean') my = {}; if (!uuid(my.id)) my.id = number();
function visit(now) { if (!uuid(my.visit) || !(now - my.last < IDLE) || !(now - my.from < DAY - IDLE)) { my.visit = number(); my.from = now; } my.last = now; return my.visit; }

// ---- what every event says about the device
const ua = navigator.userAgent, pad = /iPad/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, first = (list, or) => list.find(([, r]) => r.test(ua))?.[0] ?? or;
const device = {
  $device_type: pad || /Android(?!.*Mobile)/.test(ua) ? 'Tablet' : /Mobi|iPhone|Android/.test(ua) ? 'Mobile' : 'Desktop',
  $os: pad ? 'iOS' : first([['Windows', /Windows/], ['Android', /Android/], ['iOS', /iPhone|iPod/], ['Mac OS X', /Macintosh/], ['Chrome OS', /CrOS/], ['Linux', /Linux/]], 'Other'),
  $browser: first([['Microsoft Edge', /Edg/], ['Opera', /OPR\//], ['Samsung Internet', /SamsungBrowser/], ['Facebook Mobile', /FBAN|FBAV/], ['Firefox', /Firefox|FxiOS/], ['Chrome', /Chrome|CriOS/], ['Safari', /Safari/]], 'Other'),
  $screen_width: screen.width, $screen_height: screen.height,
};
// Where the player came from: only the name of the other site, and the campaign words of the link.
const from = { $referring_domain: '$direct', $referrer: '$direct' }; try { const r = new URL(document.referrer); if (r.host !== location.host) { from.$referring_domain = r.host; from.$referrer = r.origin; } } catch { /* opened directly */ }
const words = new URLSearchParams(location.search), link = new URLSearchParams(); for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']) { const v = words.get(k)?.slice(0, 80); if (v) { from[k] = v; link.set(k, v); } }
const page = { $current_url: location.origin + location.pathname + (link.size ? `?${link}` : ''), $host: location.host, $pathname: location.pathname };

// ---- the queue
let queue = [], timer = 0, tries = 0;
const asked = () => typeof my.on === 'boolean', open = () => ready && (my.on || !asked() && !shy);
export function count(event, more = {}) {
  if (!open()) return; const now = Date.now(); if (queue.length >= MOST) queue.splice(1, 1); // the first one is the visit itself
  queue.push({ event, distinct_id: my.id, timestamp: new Date(now).toISOString(), properties: { ...page, ...device, ...from, $viewport_width: innerWidth, $viewport_height: innerHeight, language: save.lang, graphics: save.gfx, story_parts_done: save.story, ...more, $session_id: visit(now), $process_person_profile: false, $lib: 'gama-wate' } });
  if (my.on) { keep(); timer ||= setTimeout(send, 8000); }
}
async function send(leaving) {
  clearTimeout(timer); timer = 0; if (!ready || !my.on || !queue.length) return; const part = queue.splice(0, 40);
  try {
    // Plain text needs no question to the server beforehand, so it also gets out while the page closes.
    const r = await fetch(`${HOST}/batch/`, { method: 'POST', keepalive: leaving === true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ api_key: KEY, sent_at: new Date().toISOString(), batch: part }) });
    if (r.status >= 500 || r.status === 429) throw 0; tries = 0; if (queue.length) timer ||= setTimeout(send, 500);
  } catch { if (my.on && ++tries < 5) { queue = [...part, ...queue].slice(0, MOST); timer ||= setTimeout(send, 15000 * tries); } }
}

// ---- yes or no
export const stats = {
  can: ready, get on() { return !!my.on; }, get ask() { return ready && !asked() && !shy; },
  choose(on) { if (on) { my = { on: true, id: my.id, visit: my.visit, from: my.from, last: my.last }; keep(); if (!queue.length) count('$pageview'); send(); } else { queue = []; clearTimeout(timer); timer = 0; my = { on: false, id: number() }; keep(); } },
};

// ---- games and pastimes: how long, and how they went
let doing = null;
export function begin(activity) { if (doing) finish(); doing = { activity, at: performance.now() }; count('activity started', { activity }); }
export function finish() { if (!doing) return; count('activity left', { activity: doing.activity, seconds: Math.round((performance.now() - doing.at) / 1000) }); doing = null; }
const told = {}; // things that happen again and again count once in five minutes
export function seldom(event, more) { const now = performance.now(); if (now - (told[event] ?? -1e9) < 300e3) return; told[event] = now; count(event, more); }

// ---- how smoothly it runs: after the first minute of playing, then every five
let n = 0, sum = 0, slow = 0, need = 60, before = 0;
export function pace(ms, playing) {
  const d = ms - before; before = ms; if (!ready || !playing || d <= 0 || d > 1000) return; n++; sum += d; if (d > 40) slow++;
  if (sum < need * 1000) return; count('performance', { fps: Math.round(n * 1000 / sum), slow_frames_percent: Math.round(slow / n * 100), seconds: Math.round(sum / 1000) }); n = sum = slow = 0; need = 300;
}

// ---- mistakes of the game itself, a few for each visit
const seen = new Set();
const clean = t => { t = String(t ?? '').slice(0, 300); return save.name.length > 1 ? t.split(save.name).join('…') : t; };
function wrong(e, handled = false) {
  const stack = String(e?.stack ?? ''), type = clean(e?.name ?? 'Error'), value = clean(e?.message ?? e); if (!ready || seen.size >= 5 || seen.has(type + value) || !stack.includes(location.origin) && !stack.includes('cdn.jsdelivr.net')) return; seen.add(type + value);
  const frames = stack.split('\n').map(l => /^\s*(?:at )?(.*?)(?: \(|@|^|\s)(?:async )?(https?:\/\/[^\s)]+?):(\d+):(\d+)\)?$/.exec(l)).filter(Boolean).slice(0, 20).map(([, f, u, line, col]) => ({ platform: 'custom', lang: 'javascript', function: clean(f.replace(/^at\s*/, '')) || '?', filename: new URL(u).pathname, lineno: +line, colno: +col, resolved: true, in_app: u.startsWith(location.origin) })).reverse();
  count('$exception', { $exception_list: [{ type, value, mechanism: { handled, synthetic: false }, stacktrace: { type: 'raw', frames } }] });
}
if (ready) {
  addEventListener('error', e => { if (e.error) wrong(e.error); }); addEventListener('unhandledrejection', e => wrong(e.reason));
  count('$pageview'); document.addEventListener('visibilitychange', () => { if (document.hidden) send(true); }); addEventListener('pagehide', () => { finish(); count('$pageleave'); send(true); });
}
