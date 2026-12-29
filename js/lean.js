// Did the browser of this phone close the page last time, instead of the player? Safari does that when a page takes too much room, and then loads it again at once.
// A page that is left properly says so; one that was closed by force cannot. After that the village opens in its lightest form, and after a second time it stays so for two weeks.
const KEY = 'gama-wate-run', DAYS = 14 * 864e5, phone = matchMedia('(pointer: coarse)').matches; let r = {}; try { r = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* nothing noted */ }
const cut = phone && !!r.open, bad = (r.bad ?? 0) + cut, at = cut ? Date.now() : r.at ?? 0;
export const lean = cut || phone && bad > 1 && Date.now() - at < DAYS;
const note = open => { try { localStorage.setItem(KEY, JSON.stringify({ open, bad: Date.now() - at < DAYS ? bad : 0, at })); } catch { /* private window: always the usual form */ } }, seen = () => lost || note(document.visibilityState === 'visible');
// The graphics card gave up: that counts as well, although the page is loaded again in the proper way.
let lost = false; export const fell = () => { lost = true; note(true); };
if (phone) { seen(); document.addEventListener('visibilitychange', seen); addEventListener('pagehide', () => lost || note(false)); addEventListener('pageshow', seen); }
