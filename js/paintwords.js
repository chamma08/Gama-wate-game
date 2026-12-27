// Every word of the paint shop, of the papers and of selling, in both languages. Lines somebody speaks are [Sinhala, English], because the voices always speak Sinhala.
import { save } from './save.js';
import { COATS } from './coat.js';
import { T } from './text.js';

const SI = {
  name: 'පාට පාට පේන්ට් වර්ක්ස්', baas: 'පේන්ට් බාස්', paintIt: 'මේක පේන්ට් කරන්න', talk: 'පේන්ට් බාස් එක්ක කතා කරන්න',
  tabs: { paint: 'පාට', papers: 'ලියාපදිංචිය' }, cash: n => `අතේ ${n}`,
  body: 'බොඩියට මොන පාටද?', hood: 'හුඩ් එකට මොන පාටද?', now: 'දැන් තියෙන පාට',
  colours: { red: 'රතු', orange: 'තැඹිලි', yellow: 'කහ', leaf: 'තණකොළ පාට', green: 'තද කොළ', sea: 'මුහුදු පාට', sky: 'නිල්', navy: 'තද නිල්', plum: 'දම්', pink: 'රෝස', white: 'සුදු', black: 'කළු', grey: 'අළු' },
  hoods: { black: 'කළු', brown: 'දුඹුරු', sand: 'වැලි පාට', red: 'රතු', navy: 'තද නිල්', green: 'තද කොළ' },
  pick: 'පාටක් තෝරන්න', pay: n => `පේන්ට් කරන්න · ${n}`, poor: 'අතේ සල්ලි මදි',
  incl: 'තැලිලා තියෙන තැනුත් හදලා දෙනවා.', hot: 'මේක කාගෙද කියලා මම අහන්නේ නෑ. ඒකයි ගාණ ටිකක් වැඩි.', stars: 'අලුත් පාටක් ගැහුවම පොලීසියට ඔයාව අඳුරගන්න බෑ. තරු ඔක්කොම නැති වෙනවා.', drag: 'ඇදලා හැමපැත්තෙන්ම බලන්න',
  skip: 'ඉක්මනට ඉවර කරන්න', leave: 'යනවා', back: 'ආපහු', out: 'එළියට ගන්න', again: 'වෙන පාටක්', done: 'අලුත් එකක් වගේ!',
  freed: 'පොලීසිය තාම හොයන්නේ පරණ පාටයි. දැන් ඔයාව අඳුරගන්න කාටවත් බෑ.', yours: 'පාට හොඳට ඇල්ලුවා. තැලිලා තිබුණු තැනුත් හැදුවා.', noPaper: 'ඒත් තාම ඔයාගේ නමට නෑ. ලියාපදිංචි නොකර ගමෙන් ගියොත් අයිතිකාරයා මේක ආපහු ගන්නවා.',
  reg: n => `මගේ නමට ලියාපදිංචි කරන්න · ${n}`, regShort: n => `ලියාපදිංචි කරන්න · ${n}`, mine: 'ඔයාගේ නමට තියෙන වාහන', count: (n, m) => `${m}න් ${n}ක්`, waiting: 'තාම ඔයාගේ නමට නැති වාහන',
  rule: 'එක්කෙනෙක්ගේ නමට වාහන දෙකයි තියාගන්න පුළුවන්. සීයාගේ ත්‍රීවීල් එකයි බයිසිකලයයි ගණන් ගන්නේ නෑ.', none: 'තාම මිලට ගත්ත හරි ලියාපදිංචි කරපු හරි වාහනයක් නෑ.', how: 'හොරකම් කරපු වාහනයක් වුණත් මෙතන පේන්ට් කරලා ඔයාගේ නමට ලියාගන්න පුළුවන්.', unpainted: 'මේක තාම හොයනවා. ඉස්සෙල්ලා පේන්ට් කරන්න.',
  full: 'ඔයාගේ නමට දැනටමත් වාහන දෙකක් තියෙනවා', over: 'ඔයාගේ නමට වාහන දෙකකටත් වඩා තියෙනවා', fullText: 'තව එකක් ගන්න කලින් තියෙන එකක් විකුණන්න. එක්කෙනෙක්ට වාහන දෙකයි.',
  sell: n => `විකුණන්න · ${n}`, sellOne: (v, n) => `${v} විකුණන්න · ${n}`, ask: v => `${v} විකුණනවද?`, askText: n => `ඔයාට ${n}ක් හම්බවෙනවා. වික්කට පස්සේ ආපහු ගන්න වෙන්නේ අලුත් ගාණට.`, dented: 'තැලිලා තියෙන නිසා ගාණ අඩුයි.', yes: 'ඔව්, විකුණන්න', no: 'නෑ, තියාගන්නවා', sold: (v, n) => `${v} වික්කා\n+${n}`, inUse: 'මේක දැන් වැඩකට ඕනේ. ඒක ඉවර වුණාම විකුණන්න.',
  registered: v => `${v} දැන් ඔයාගේ නමට!`, life: 'හොරකම් කරපු වාහනයක් වුණත් තීන්ත මඩුවේදී පේන්ට් කරලා ඔයාගේ නමට ලියාපදිංචි කරගන්න පුළුවන්.', toShop: 'තීන්ත මඩුවට යන්න', shop: 'තීන්ත මඩුව', noName: 'නමක් නැති කෙනා',
  cert: { title: 'වාහන ලියාපදිංචි සහතිකය', owner: 'අයිතිකාරයා', kind: 'වාහනේ', colour: 'පාට', plate: 'අංකය', fee: 'ගාස්තුව', stamp: 'ලියාපදිංචියි', noPlate: 'අංකයක් ඕනේ නෑ' },
  known: 'ඒක හොරකම් කරපු වාහනයක්!\nපොලීසිය අඳුරගත්තා', free: 'අලුත් පාටට පොලීසියට ඔයාව අඳුරගන්න බෑ', ask1: 'වාහනයක් පේන්ට් කරන්න ඕනේ', ask2: 'වාහන ලියාපදිංචිය ගැන', ask3: 'වාහනයක් විකුණන්න ඕනේ',
  kinds: { hatch: 'පොඩි කාර් එක' }, coloured: (c, v) => `${c} ${v}`, price: 'මිල', close: 'වහන්න',
};
const EN = {
  name: 'Paata Paata Paint Works', baas: 'Painter', paintIt: 'Paint this vehicle', talk: 'Talk to the painter',
  tabs: { paint: 'Colour', papers: 'Papers' }, cash: n => `You have ${n}`,
  body: 'Colour of the body', hood: 'Colour of the hood', now: 'The colour it has now',
  colours: { red: 'Red', orange: 'Orange', yellow: 'Yellow', leaf: 'Leaf green', green: 'Dark green', sea: 'Sea green', sky: 'Blue', navy: 'Navy blue', plum: 'Purple', pink: 'Pink', white: 'White', black: 'Black', grey: 'Grey' },
  hoods: { black: 'Black', brown: 'Brown', sand: 'Sand', red: 'Red', navy: 'Navy blue', green: 'Dark green' },
  pick: 'Pick a colour', pay: n => `Paint it · ${n}`, poor: 'Not enough money',
  incl: 'Dents are taken out as well.', hot: 'I do not ask whose it is. That is why it costs a bit more.', stars: 'With new paint the police will not know you. All stars go.', drag: 'Drag to see every side',
  skip: 'Skip', leave: 'Leave', back: 'Back', out: 'Drive out', again: 'Another colour', done: 'Like new!',
  freed: 'The police are still looking for the old colour. Nobody will know you now.', yours: 'The paint came out well, and the dents are gone.', noPaper: 'But it is not in your name yet. If you leave the village without papers, the owner takes it back.',
  reg: n => `Register it in my name · ${n}`, regShort: n => `Register · ${n}`, mine: 'Vehicles in your name', count: (n, m) => `${n} of ${m}`, waiting: 'Not in your name yet',
  rule: 'One person can have two vehicles in their name. Grandpa\'s three-wheeler and the bicycle do not count.', none: 'You have not bought or registered a vehicle yet.', how: 'Even a stolen vehicle can be painted here and put in your name.', unpainted: 'People are still looking for this one. Paint it first.',
  full: 'You already have two vehicles', over: 'You have more than two vehicles', fullText: 'Sell one of them before you take another. Two is the most one person can have.',
  sell: n => `Sell · ${n}`, sellOne: (v, n) => `Sell the ${low(v)} · ${n}`, ask: v => `Sell the ${low(v)}?`, askText: n => `You get ${n}. If you want it back later, you pay the full price.`, dented: 'The dents bring the price down.', yes: 'Yes, sell it', no: 'No, keep it', sold: (v, n) => `${v} sold\n+${n}`, inUse: 'It is needed for a job now. Sell it when that is done.',
  registered: v => `The ${low(v)} is in your name now!`, life: 'Even a stolen vehicle can be painted at the paint shop and registered in your name.', toShop: 'Go to the paint shop', shop: 'Paint shop', noName: 'No name',
  cert: { title: 'Certificate of registration', owner: 'Owner', kind: 'Vehicle', colour: 'Colour', plate: 'Number', fee: 'Fee', stamp: 'Registered', noPlate: 'Needs no number' },
  known: 'That vehicle is stolen!\nThe police know it', free: 'The police do not know you in this colour', ask1: 'I want a vehicle painted', ask2: 'About vehicle papers', ask3: 'I want to sell a vehicle',
  kinds: { hatch: 'Small car' }, coloured: (c, v) => `${c} ${low(v)}`, price: 'Price', close: 'Close',
};
const low = s => s[0].toLowerCase() + s.slice(1);
export const words = () => save.lang === 'en' ? EN : SI;
export const LINES = {
  hello: ['එන්න එන්න! කොයි වාහනේද පාට කරන්නේ?', 'Come in, come in! Which vehicle are we painting?'],
  how: ['වාහනේ අර කාමරේ ඇතුළට ගන්න. පාට එතනදී තෝරමු.', 'Drive it right into that booth. We will choose the colour there.'],
  book: ['පොත මෙන්න. ඔයාගේ නමට මොනවද තියෙන්නේ බලමු.', 'Here is the book. Let us see what is in your name.'],
  which: ['කොයි පාටද ඕනේ? අතින් පෙන්නන්න.', 'Which colour do you want? Just point.'],
  secret: ['අලුත් පාටක් ගැහුවම අයිතිකාරයටවත් අඳුරගන්න බෑ!', 'With new paint even its owner will not know it!'],
  start: ['හරි! පොඩ්ඩක් එළියට වෙලා ඉන්න.', 'Right! Wait outside for a moment.'],
  shine: ['බලන්න! අලුත් එකක් වගේ නේද?', 'Look at that! Like new, right?'],
  stamp: ['මෙන්න සහතිකේ. දැන් මේක ඔයාගේ!', 'Here is the certificate. Now it is yours!'],
  sold: ['හොඳ ගාණක්. ගන්න කෙනා දැන්ම එනවා.', 'A good price. The buyer is on his way.'],
  seen: ['අම්මෝ, පොලීසිය පිටිපස්සෙන්ම! ඉස්සෙල්ලා එයාලව මඟ අරින්න.', 'Hey, the police are right behind you! Lose them first.'],
  big: ['අයියෝ, මේක මගේ කාමරේට ලොකු වැඩියි!', 'Oh dear, this one is too big for my booth!'],
  lent: ['මේක ඉල්ලගත්ත එකක්නේ. අයිතිකාරයා නැතුව පාට කරන්න බෑ.', 'But this one is borrowed. I cannot paint it without its owner.'],
  old: ['මේක මුලින්ම හදන්න ඕනේ. පාට ගහන්නේ ඊට පස්සේ.', 'This one needs repairing first. Paint comes after that.'],
  busy: ['ඉස්සෙල්ලා අතේ තියෙන වැඩේ ඉවර කරලා එන්න.', 'Finish the job you are on first, then come.'],
  bye: ['ආයෙත් එන්න!', 'Come again!'],
};
export const line = k => LINES[k][save.lang === 'en' ? 1 : 0];

// The name of a colour: the nearest one on the chart, or grey.
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), chart = [...Object.entries(COATS), ['grey', '#8c9296'], ['grey', '#6f7f8c'], ['navy', '#1f4f9e'], ['navy', '#22528a'], ['navy', '#3c5880'], ['white', '#dfe3e2'], ['white', '#dcd9cf'], ['red', '#7a1d1d'], ['yellow', '#d9a61e'], ['green', '#20613f'], ['black', '#262a30']].map(([k, h]) => [k, rgb(h)]);
export function hueOf(v) { const c = rgb(v.coat?.body ?? (/^#[0-9a-f]{6}$/i.test(v.made?.[0]) ? v.made[2] === 'new' ? '#12693a' : v.made[0] : '#8c9296')); let best = 'grey', n = 1e9; for (const [k, q] of chart) { const d = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if (d < n) { n = d; best = k; } } return best; }
export const colourOf = v => words().colours[hueOf(v)];
export const nameOf = v => words().coloured(colourOf(v), T.vehicle[v.kind]);
