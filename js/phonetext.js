// Every word of the telephone and of DropMe, in Sinhala and in English. W holds the ones in use now.
import { save } from './save.js';
import { onLang } from './lang.js';
import { T, rupees } from './text.js';

const s = n => n === 1 ? '' : 's';
const SI = {
  phone: 'ෆෝන් එක', take: 'ෆෝන් එක ගන්න', away: 'ෆෝන් එක සාක්කුවට දාන්න', back: 'ආපහු', home: 'මුල් පිටුව', loading: 'ෆෝන් එක ගන්න (C). DropMe එකෙන් හයර් දුවලා සල්ලි හොයන්න, නැත්නම් ත්‍රීවීල් එකක් ගෙන්නන්න.',
  hello: ['සුබ උදෑසනක්', 'සුබ දවසක්', 'සුබ සන්ධ්‍යාවක්', 'සුබ රාත්‍රියක්'], day: n => `${n} වෙනි දවස`, battery: n => `බැටරි ${n}%`, notNow: 'දැන් ෆෝන් එක ගන්න බෑ',
  apps: { drop: 'DropMe', map: 'සිතියම', life: 'මගේ ජීවිතය', bank: 'බැංකුව', bag: 'මගේ බෑගය', notes: 'කරන්න දේවල්' },
  // DropMe
  tabs: { ride: 'ගමනක් යන්න', drive: 'හයර් දුවන්න' }, on: 'ඔන්ලයින්', off: 'ඔෆ්ලයින්', turnOn: 'ඔන්ලයින් යන්න', turnOff: 'ඔෆ්ලයින් යන්න', offText: 'හයර් එන්නේ ඔන්ලයින් ගියාම විතරයි.', onText: { keys: 'හයර් එකක් ආවම ෆෝන් එක නාද වෙනවා. Y ගන්නවා, N එපා.', touch: 'හයර් එකක් ආවම ෆෝන් එක නාද වෙනවා.' },
  why: { none: 'ඔයාගෙ ත්‍රීවීල්, බයික්, කාර් නැත්නම් වෑන් එකකට නගින්න. එතකොට හයර් එනවා.', kind: 'මේ වාහනේට හයර් එන්නේ නෑ. ත්‍රීවීල්, බයික්, කාර්, වෑන් විතරයි.', hot: 'මේක හොරකම් කරපු වාහනයක්. මේකෙන් හයර් දුවන්න බෑ.', other: 'මේක ඔයාගෙ වාහනයක් නෙවෙයි.', law: 'පොලිසිය ඔයා පස්සෙන්. දැන් හයර් එන්නේ නෑ.', busy: 'දැන් කරන වැඩේ ඉවර වුණාම හයර් එයි.', wait: 'හයර් එකක් එනකම් කැමති පැත්තක යන්න.', broken: 'වාහනේ කැඩිලා. මුලින්ම ඒක හදාගන්න.' },
  request: 'අලුත් හයර් එකක්', accept: 'ගන්නවා', decline: 'එපා', from: 'ගන්න තැන', to: 'යන තැන', by: p => `${p} ළඟ`, ahead: d => `මෙතන ඉඳන් ${d}`, trip: d => `ගමන ${d}`, surge: { rain: 'වැස්සට වැඩි ගාණක්', night: 'රෑට වැඩි ගාණක්' },
  fetch: (n, p) => `${n} ඉන්නේ ${p} ළඟ. එතනට යන්න.`, booked: 'හයර් එක ඔයාට!', missed: 'හයර් එක වෙන කෙනෙක්ට ගියා', declined: 'හරි, ඊළඟ එක බලමු', tired: n => `${n} බලන් ඉඳලා ඉඳලා ගියා`, lawCut: 'පොලිසිය නිසා හයර් එක කැන්සල් වුණා', waiting: 'ඔයා එනකම් ඉන්නවා', riding: 'දැන් යන ගමන',
  cancel: 'හයර් එක කැන්සල් කරන්න', cancelAsk: 'කැන්සල් කළොත් ඔයාගෙ තරු ටිකක් අඩු වෙනවා.', sure: 'ඔව්, කැන්සල්', keep: 'නෑ, යනවා', cancelled: 'හයර් එක කැන්සල් කළා',
  bill: 'ගමන ඉවරයි', fare: 'ගමනේ ගාණ', tip: 'ටිප් එක', fee: 'DropMe කොමිස් 10%', net: 'ඔයාට', bonus: 'අද ඉලක්කය හරි! බෝනස්', gave: n => `තරු ${n}ක් දුන්නා`,
  today: 'අද හොයපු ගාණ', trips: 'ගමන්', rating: 'තරු', taken: 'භාරගත්තා', fresh: 'අලුත්', target: (n, m) => `අද ගමන් ${n}ක් ගියොත් ${m} බෝනස්`, reached: m => `අද ${m} බෝනස් එක ලැබුණා`, last: 'අන්තිම ගමන්', noTrips: 'තාම හයර් එකක්වත් දිව්වේ නෑ.', out: 'අතරමග බැස්සා', dropped: 'කැන්සල් කළා', now: 'අද', ago: n => n === 1 ? 'ඊයේ' : `දවස් ${n}කට කලින්`,
  hint: { title: 'මේකෙන් සල්ලි හොයමුද?', keys: 'හයර් එන්නේ ෆෝන් එකේ DropMe එකෙන්. C ඔබලා ඔන්ලයින් යන්න.', touch: 'හයර් එන්නේ ෆෝන් එකේ DropMe එකෙන්. ෆෝන් බොත්තම ඔබලා ඔන්ලයින් යන්න.' },
  // Being driven
  where: 'කොහෙද යන්නේ?', which: 'මොකෙන්ද යන්නේ?', kinds: { tuk: 'ත්‍රීවීල්', bike: 'බයික්', car: 'කාර්' }, about: { tuk: 'ගමේ ගමන්වලට', bike: 'ලාබයි, ඉක්මනයි', car: 'ඒසී එක්ක, වැස්සටත් හොඳයි' }, secs: n => n < 60 ? `තප්පර ${n}` : `විනාඩි ${Math.floor(n / 60)} තප්පර ${n % 60}`, inn: t => `තව ${t}කින් එනවා`, book: (k, p) => `ගෙන්නන්න · ${p}`, there: 'ඔයා ඉන්නේ එතන', cash: n => `අතේ ${n}`,
  no: { poor: 'මේ ගමනට අතේ සල්ලි මදි.', foot: 'මුලින්ම වාහනෙන් බහින්න. එතකොට ගෙන්නන්න පුළුවන්.', law: 'පොලිසිය පස්සෙන් එන කෙනෙක්ව කිසි ඩ්‍රයිවර් කෙනෙක් ගන්නේ නෑ.', busy: 'දැන් කරන වැඩේ ඉවර කරලා ගෙන්නන්න.', none: 'දැන් ළඟ ඩ්‍රයිවර් කෙනෙක් නෑ. ටිකකින් බලන්න.', near: 'එතනට පයින් යන්න පුළුවන්. හරි ළඟයි.' },
  seek: 'ළඟ ඉන්න ඩ්‍රයිවර් කෙනෙක් හොයනවා…', comes: n => `${n} එනවා`, here: 'වාහනේ ආවා', hereText: { keys: 'වාහනේ ළඟට ගිහින් E ඔබලා නගින්න.', touch: 'වාහනේ ළඟට ගිහින් කහ බොත්තම ඔබලා නගින්න.' }, stay: 'පාර අයිනේ ඉන්න. ෆෝන් එක දාපුවම වාහනේ එනවා.', waits: n => `${n} බලන් ඉන්නවා`, drop: 'ගමන කැන්සල් කරන්න', dropped2: 'ගමන කැන්සල් කළා', price: 'ගාණ', plate: 'නොම්මරය',
  left: n => `${n} ඔයා එනකම් ඉඳලා ගියා`, scared: 'පොලිසිය දැකලා ඩ්‍රයිවර් හැරිලා ගියා', lost: 'වාහනේට එන්න බැරි වුණා. ආයෙත් ගෙන්නන්න.', getIn: { tuk: 'ත්‍රීවීල් එකට නගින්න', bike: 'බයික් එකට නගින්න', car: 'කාර් එකට නගින්න' },
  rideTo: 'යන්නේ', rideLeft: 'තව', stop: 'මෙතන නවත්තන්න', view: 'පේන විදිය', skip: 'ගමන මඟහරින්න', keys: 'E මෙතන බහින්න · C පේන විදිය · Esc තවත්', stopping: 'නවත්තන තැනක් හොයනවා…', ask: 'මොකද කරන්නේ?', go: 'දිගටම යමු', off2: 'මෙතන බහිනවා', skip2: 'එතනට යනකම් මඟහරින්න', paid: (n, p) => `${p} ගෙව්වා\n${n}`,
  rate: 'ගමන කොහොමද?', rateText: n => `${n}ට තරු කීයක් දෙනවද?`, star: n => `තරු ${n}`, words: ['හොඳ නෑ', 'එච්චර හොඳ නෑ', 'කමක් නෑ', 'හොඳයි', 'නියමයි!'], tipAsk: 'ටිප් එකක් දෙනවද?', noTip: 'එපා', send: 'යවන්න', later: 'පස්සේ', thanks: 'ස්තූතියි!',
  // The bank and the notes
  noAcct: 'තාම ගිණුමක් නෑ', openIt: 'රන්වැල්ල බැංකුවට ගිහින් රුපියල් 200කින් ගිණුමක් අරින්න. උදේ 8.30 ඉඳන් හවස 5 වෙනකම් ඇරලා.', toBank: 'බැංකුවට පාර පෙන්නන්න', balance: 'ගිණුමේ ඉතිරිය', hand: 'අතේ සල්ලි', entries: 'අන්තිම ගනුදෙනු', atm: 'ළඟම ATM එකට පාර පෙන්නන්න', noEntries: 'තාම ගනුදෙනු නෑ.', loan: 'ණය', free: 'දැන් කවුරුත් උදව්වක් ඉල්ලන්නේ නෑ.', doing: 'දැන් කරන වැඩේ', talkTo: n => `${n} එක්ක කතා කරන්න`,
  row: { title: 'DropMe හයර්', text: 'ෆෝන් එකෙන් DropMe එකට ගිහින් ඔන්ලයින් වෙන්න. මිනිස්සු ඔයාගෙ වාහනේට කතා කරයි.', open: 'DropMe බලන්න', note: (n, r) => `ගමන් ${n}ක් · තරු ${r}` },
};
const EN = {
  phone: 'Phone', take: 'Take out the phone', away: 'Put the phone away', back: 'Back', home: 'Home screen', loading: 'Take out your phone (C). Earn money with DropMe, or call a three-wheeler.',
  hello: ['Good morning', 'Good afternoon', 'Good evening', 'Good night'], day: n => `Day ${n}`, battery: n => `Battery ${n}%`, notNow: 'You cannot use the phone right now',
  apps: { drop: 'DropMe', map: 'Map', life: 'My life', bank: 'Bank', bag: 'My bag', notes: 'To do' },
  tabs: { ride: 'Get a ride', drive: 'Drive' }, on: 'Online', off: 'Offline', turnOn: 'Go online', turnOff: 'Go offline', offText: 'You only get hires while you are online.', onText: { keys: 'The phone rings when a hire comes. Y takes it, N does not.', touch: 'The phone rings when a hire comes.' },
  why: { none: 'Get in your own three-wheeler, motorbike, car or van. Then hires come in.', kind: 'No hires for this vehicle. Only a three-wheeler, motorbike, car or van.', hot: 'This one is stolen. You cannot take hires with it.', other: 'This vehicle is not yours.', law: 'The police are after you. No hires for now.', busy: 'Hires come again when you have finished this job.', wait: 'Drive wherever you like until a hire comes.', broken: 'The vehicle is broken. Have it repaired first.' },
  request: 'New hire', accept: 'Accept', decline: 'Decline', from: 'Pick up', to: 'Drop off', by: p => `Near the ${p}`, ahead: d => `${d} from here`, trip: d => `${d} trip`, surge: { rain: 'Higher fare in the rain', night: 'Higher fare at night' },
  fetch: (n, p) => `${n} is waiting near the ${p}. Go and pick them up.`, booked: 'The hire is yours!', missed: 'Somebody else took that hire', declined: 'All right, the next one then', tired: n => `${n} got tired of waiting and left`, lawCut: 'The hire was cancelled because of the police', waiting: 'Waiting for you', riding: 'On the way',
  cancel: 'Cancel this hire', cancelAsk: 'Your rating drops a little if you cancel.', sure: 'Yes, cancel', keep: 'No, keep it', cancelled: 'You cancelled the hire',
  bill: 'Ride finished', fare: 'Fare', tip: 'Tip', fee: 'DropMe fee, 10%', net: 'You get', bonus: 'Target reached! Bonus', gave: n => `Gave you ${n} star${s(n)}`,
  today: 'Earned today', trips: 'Rides', rating: 'Rating', taken: 'Accepted', fresh: 'New', target: (n, m) => `${n} rides today for a ${m} bonus`, reached: m => `You got today's ${m} bonus`, last: 'Last rides', noTrips: 'No hires yet.', out: 'Got out on the way', dropped: 'You cancelled', now: 'Today', ago: n => n === 1 ? 'Yesterday' : `${n} days ago`,
  hint: { title: 'Want to earn with this?', keys: 'Hires come through DropMe on your phone. Press C and go online.', touch: 'Hires come through DropMe on your phone. Tap the phone button and go online.' },
  where: 'Where to?', which: 'Choose a ride', kinds: { tuk: 'Three-wheeler', bike: 'Motorbike', car: 'Car' }, about: { tuk: 'For trips around the village', bike: 'Cheap and quick', car: 'Air-conditioned, good in the rain' }, secs: n => n < 60 ? `${n} seconds` : `${Math.floor(n / 60)} min ${n % 60} s`, inn: t => `Here in ${t}`, book: (k, p) => `Book for ${p}`, there: 'You are here', cash: n => `Cash ${n}`,
  no: { poor: 'You do not have enough cash for this ride.', foot: 'Get out of your vehicle first. Then you can book a ride.', law: 'No driver picks up somebody the police are after.', busy: 'Finish what you are doing first.', none: 'No driver is free nearby. Try again in a moment.', near: 'That is close enough to walk.' },
  seek: 'Looking for a driver nearby…', comes: n => `${n} is on the way`, here: 'Your ride is here', hereText: { keys: 'Walk up to it and press E to get in.', touch: 'Walk up to it and press the yellow button to get in.' }, stay: 'Stay by the road. The driver comes once you put the phone away.', waits: n => `${n} is waiting`, drop: 'Cancel the ride', dropped2: 'Ride cancelled', price: 'Price', plate: 'Number plate',
  left: n => `${n} waited for you and left`, scared: 'The driver saw the police and turned back', lost: 'The driver could not get to you. Please book again.', getIn: { tuk: 'Get in the three-wheeler', bike: 'Get on the motorbike', car: 'Get in the car' },
  rideTo: 'Going to', rideLeft: 'Left', stop: 'Stop here', view: 'View', skip: 'Skip the trip', keys: 'E get out here · C view · Esc more', stopping: 'Looking for a place to stop…', ask: 'What would you like?', go: 'Keep going', off2: 'Get out here', skip2: 'Skip to the end of the trip', paid: (n, p) => `Paid ${p}\n${n}`,
  rate: 'How was the ride?', rateText: n => `How many stars for ${n}?`, star: n => `${n} star${s(n)}`, words: ['Bad', 'Not great', 'It was all right', 'Good', 'Excellent!'], tipAsk: 'Leave a tip?', noTip: 'No tip', send: 'Send', later: 'Not now', thanks: 'Thank you!',
  noAcct: 'No account yet', openIt: 'Open an account at the Ranwella Bank with Rs 200. It is open from 8.30 in the morning to 5 in the afternoon.', toBank: 'Show me the way to the bank', balance: 'Balance', hand: 'Cash in hand', entries: 'Last entries', atm: 'Show me the nearest cash machine', noEntries: 'Nothing has happened yet.', loan: 'Loan', free: 'Nobody needs your help right now.', doing: 'What you are doing now', talkTo: n => `Talk to ${n}`,
  row: { title: 'DropMe hires', text: 'Open DropMe on your phone and go online. People in the village then call your vehicle.', open: 'Open DropMe', note: (n, r) => `${n} ride${s(n)} · rating ${r}` },
};
export const W = {}; onLang(() => Object.assign(W, save.lang === 'en' ? EN : SI));
export const metres = d => T.metres(Math.max(10, Math.round(d / 10) * 10)), money = n => rupees(n), two = l => l[save.lang === 'en' ? 1 : 0];

// The drivers of the village: name, what they drive and its colour, how good they are, how they look, whether they talk.
export const DRIVERS = [
  { id: 'sunil', name: ['සුනිල් මාමා', 'Uncle Sunil'], kind: 'tuk', look: ['#1f6f8f', '#f2b61b'], colour: ['නිල්', 'Blue'], hex: '#1f6f8f', stars: 4.9, trips: 3120, face: { skin: 1, top: '#e9e4d6', bottom: '#4a5a6e', hair: '#8c8784', moustache: true } },
  { id: 'nuwan', name: ['නුවන්', 'Nuwan'], kind: 'tuk', look: ['#2f7d4a', '#f2e6c8'], colour: ['කොළ', 'Green'], hex: '#2f7d4a', stars: 4.7, trips: 860, face: { skin: 2, top: '#c23a2e', bottom: '#23262b', hair: '#151210', cap: '#1f4585' } },
  { id: 'priyani', name: ['ප්‍රියානි අක්කා', 'Priyani'], kind: 'tuk', look: ['#c2386b', '#f7e3c0'], colour: ['රෝස', 'Pink'], hex: '#c2386b', stars: 5, trips: 1470, face: { skin: 0, top: '#2f8f7a', bottom: '#2f3a4b', hair: '#151210', female: true, style: 'pony' } },
  { id: 'dinesh', name: ['දිනේෂ්', 'Dinesh'], kind: 'bike', look: ['#c0531c'], colour: ['තැඹිලි', 'Orange'], hex: '#c0531c', stars: 4.6, trips: 540, face: { skin: 1, top: '#26303a', bottom: '#3a4656', hair: '#151210', cap: '#d9671f', beard: 'stubble' } },
  { id: 'suresh', name: ['සුරේෂ්', 'Suresh'], kind: 'bike', look: ['#22528a'], colour: ['නිල්', 'Blue'], hex: '#22528a', stars: 4.8, trips: 1210, face: { skin: 2, top: '#e2b13c', bottom: '#23262b', hair: '#151210', cap: '#23262b' } },
  { id: 'anura', name: ['අනුර මහත්තයා', 'Mr Anura'], kind: 'car', look: ['#eceae3', 'saloon'], colour: ['සුදු', 'White'], hex: '#eceae3', stars: 4.9, trips: 2260, face: { skin: 1, top: '#f1eee4', bottom: '#2f3a4b', hair: '#77736e', glasses: 'clear', moustache: true } },
  { id: 'shani', name: ['ෂානි', 'Shani'], kind: 'car', look: ['#2f6f86', 'hatch'], colour: ['නිල්', 'Blue'], hex: '#2f6f86', stars: 4.8, trips: 690, face: { skin: 0, top: '#8a4a7a', bottom: '#2f3a4b', hair: '#2e1d14', female: true, style: 'bob' } },
  { id: 'lal', name: ['ලාල්', 'Lal'], kind: 'car', look: ['#8f2a24', 'saloon'], colour: ['රතු', 'Red'], hex: '#8f2a24', stars: 4.5, trips: 1930, face: { skin: 2, top: '#6d8aa5', bottom: '#4a4038', hair: '#151210', beard: 'goatee' } },
];
// What they say, in the bubble over the vehicle. Spoken Sinhala first.
export const LINES = {
  come: [['හෝන් එක ඇහුණද? මෙතන!', 'Over here!'], ['ඔයාද වාහනේ ගෙන්නුවේ?', 'Was it you who booked?'], ['ආවා ආවා, නගින්න!', 'Here I am, get in!']],
  hello: [['ආ, නගින්න. කොහෙද? හරි, හරි, ෆෝන් එකේ තියෙනවා.', 'Come, sit. Where to? Ah yes, it is on the phone.'], ['යමු එහෙනම්! හොඳට අල්ලගන්න.', 'Off we go then! Hold on.'], ['ආයුබෝවන්! හෙමින් සැරේ යමු.', 'Ayubowan! We will take it nice and easy.']],
  helloBike: [['හොඳට අල්ලගන්න හොඳේ.', 'Hold on tight now.'], ['නගින්න, පහක් යන්න කලින් එතන!', 'Hop on, we will be there in no time!']],
  chat: [['ගමේ හරක් තමයි ට්‍රැෆික් පොලිසිය.', 'The cows are the traffic police in this village.'], ['ඊයේ රෑ බෝට්ටු ටික හොඳට මාළු ගෙනාවලු.', 'They say the boats came in full last night.'], ['වාඩියේ තේ එක බිව්වද? ගමේ හොඳම එක.', 'Have you had tea at the beach hut? Best in the village.'], ['මමත් ඉස්සර කොළඹ හිටියා. මේක තමයි හොඳ.', 'I lived in Colombo once. This is better.'], ['ඉරිදා මැච් එක බලන්න එනවද?', 'Coming to the match on Sunday?'], ['පෙට්‍රල් ගාණ අහන්න එපා මහත්තයා!', 'Do not even ask about the price of petrol!'], ['මේ පාරේ වළවල් මට කටපාඩම්.', 'I know every pothole on this road by heart.']],
  rain: [['වැස්ස වැඩියි. හෙමින් යන්නම්.', 'Heavy rain. I will go slowly.'], ['කුඩයක් ගෙනාවද? මේක නවතින එකක් නෑ.', 'Did you bring an umbrella? This is not going to stop.']],
  night: [['රෑට පාර හොඳයි, හරක් විතරයි.', 'The road is good at night. Only cows.'], ['මේ වෙලාවට කොහෙද යන්නේ? හරි හරි, යමු.', 'Out at this hour? All right, let us go.']],
  there: [['මේන් ආවා!', 'Here we are!'], ['මෙතන නේද? ආවා.', 'Here, is it not? We have arrived.']], stop: [['හරි, මෙතන නවත්තන්නම්.', 'All right, I will stop here.'], ['මෙතනද? හරි, හරි.', 'Here? No problem.']], bye: [['හොඳයි එහෙනම්. තරු පහක් දාන්න හොඳේ!', 'Bye then. Give me five stars, will you?'], ['පරිස්සමින් යන්න!', 'Take care now!']],
};
// One more tip while the village is being built. The title page names the key as well.
const tips = onLang(() => { const i = T.tips.findIndex(t => t === SI.loading || t === EN.loading); T.tips[i < 0 ? T.tips.length : i] = W.loading; }); void tips;
