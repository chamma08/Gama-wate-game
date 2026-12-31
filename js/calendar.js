// Which festival it is, by the real date. For a look at another time of the year, add ?season=xmas, ?season=newyear or ?season=off to the address.
const now = new Date(), m = now.getMonth() + 1, d = now.getDate(), ask = new URLSearchParams(location.search).get('season');
export const SEASON = ask === 'off' ? '' : ask === 'xmas' || ask === 'newyear' ? ask : m === 12 ? d < 27 ? 'xmas' : 'newyear' : m === 1 && d < 7 ? 'newyear' : '';
export const NY = SEASON === 'newyear'; // the turn of the year has its own square, host, hats and music
export const YEAR = now.getFullYear() - (m === 1 ? 1 : 0); // one season runs over the turn of the year
