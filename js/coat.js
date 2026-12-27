// Colours of the paint shop, and the coat a vehicle model is made with. machines.js and labels.js read coat while they draw.
export const COATS = { red: '#b3221b', orange: '#dd6a1c', yellow: '#e3b21d', leaf: '#5c9a30', green: '#12603a', sea: '#17808a', sky: '#3f8fd0', navy: '#1f3c78', plum: '#6b3a8c', pink: '#d8598c', white: '#eceae2', black: '#1b1c1f' };
export const HOODS = { black: '#1e1d20', brown: '#4a3323', sand: '#c0ab7f', red: '#7a1c1a', navy: '#22395f', green: '#1d4733' };
// The coat put on right now: body and hood are colours, plate is a number from the row of plates in labels.js.
export const coat = { body: '', hood: '', plate: null, from: '' };
// Under a new coat a vehicle stays the one it was: plate, seats and stickers still follow the colour it was made with.
export const dyed = (c, id = c) => { if (!coat.body) return c; coat.from = id; return coat.body; }, born = c => coat.body && coat.from && c.startsWith(coat.body) ? coat.from + c.slice(coat.body.length) : c;
// Draw something with another coat on.
export function wearing(c, draw) { const old = { ...coat }; Object.assign(coat, { body: c?.body ?? '', hood: c?.hood ?? '', plate: c?.plate ?? null, from: '' }); try { return draw(); } finally { Object.assign(coat, old); } }
// What was saved, checked strictly.
const list = (o, v) => Object.values(o).includes(v);
export const plates = 8, own = 4; // eight plates for everybody, and four more for those who register here
export function coatFrom(c) { if (!c || typeof c !== 'object') return null; const o = {}; if (list(COATS, c.body)) o.body = c.body; if (list(HOODS, c.hood)) o.hood = c.hood; if (Number.isInteger(c.plate) && c.plate >= plates && c.plate < plates + own) o.plate = c.plate; return Object.keys(o).length ? o : null; }
