// Words for the newer things in the village: a lost match, the dog as a passenger, the player's own vehicles, the pickpocket. Sinhala first, then English.
import { save } from './save.js';

const SI = {
  leftGame: 'ඔයා මැච් එක මැදින් දාලා ගියා',
  dogIn: n => `කළුවාවත් ${n}ට නග්ගගන්න`, dogCall: { touch: 'කළුවාව නග්ගගන්න රතු බොත්තම ඔබන්න', keys: 'F: කළුවාව නග්ගගන්න' }, dogShort: 'කළුවා එන්න', dogNo: 'මේකේ කළුවාට ඉඩ නෑ. හෙමින් යන්න, පස්සෙන් දුවගෙන එයි',
  my: (n, k) => `මගේ ${n}${k > 1 ? ` (${k})` : ''}`, keyMine: 'මගේ වාහන', keyPlace: 'තැන්', keyAsk: 'වැඩ', keyMe: 'ඔයා', inIt: 'ඔයා මේකේ ඉන්නේ',
  tip: 'සල්ලි ගොඩක් අතේ. හොරු ඇති!\nබැංකුවේ සල්ලි පරිස්සමයි',
  seen: 'තොප්පියක් දාගත්ත කෙනෙක් ඔයා පස්සෙන් එනවා!', behind: 'පරිස්සම්! පිටිපස්සෙන්!', scared: 'ඔයා දැක්ක නිසා හොරා පැනලා ගියා', blocked: 'හොරාට සල්ලි ගන්න දුන්නේ නෑ!', drove: 'හොරාව එළවලා දැම්මා!',
  snatched: n => `හොරෙක් ${n} උදුරගෙන දුවනවා!\nඅල්ලගන්න!`, him: 'හොරා', bike: 'හොරා බයික් එකකට නැග්ගා! වාහනෙකින් පස්සෙන් යන්න', back: n => `හොරාව අල්ලගත්තා!\n${n} ආපහු ලැබුණා`, gone: n => `හොරා ${n} අරගෙන පැන්නා.\nබැංකුව පරිස්සම්`, police: n => `පොලීසිය හොරාව අල්ලලා!\n${n} ආපහු ලැබුණා`,
  watchOut: { touch: 'හොරෙක් පස්සෙන්: එයා දිහා බලන්න, නැත්නම් ගහන්න', keys: 'හොරෙක් පස්සෙන්: හැරිලා එයා දිහා බලන්න. F ගහන්න, Space වළක්වන්න' }, chase: 'හොරා ළඟට දුවලා අල්ලගන්න', chaseBike: 'වාහනෙකින් බයික් එක ළඟටම යන්න',
}, EN = {
  leftGame: 'You left the match',
  dogIn: n => n === 'Motorbike' ? 'Take Kaluwa on the motorbike' : `Take Kaluwa in the ${n.toLowerCase()}`, dogCall: { touch: 'Press the red button to call Kaluwa in', keys: 'F: call Kaluwa in' }, dogShort: 'Come, Kaluwa', dogNo: 'No room for Kaluwa here. Go slowly, he will run behind',
  my: (n, k) => `My ${n.toLowerCase()}${k > 1 ? ` (${k})` : ''}`, keyMine: 'My vehicles', keyPlace: 'Places', keyAsk: 'Jobs', keyMe: 'You', inIt: 'you are in it',
  tip: 'So much cash! Beware\nof thieves. Use the bank!',
  seen: 'A man in a cap is following you!', behind: 'Look out, behind you!', scared: 'You saw him, so the thief walked off', blocked: 'You kept your money safe!', drove: 'You chased the thief away!',
  snatched: n => `A thief snatched ${n}!\nCatch him!`, him: 'Thief', bike: 'He got on a motorbike!\nFollow in a vehicle', back: n => `You caught the thief!\n${n} is yours again`, gone: n => `${n} is gone.\nThe bank is safer!`, police: n => `The police caught the thief!\nYou got ${n} back`,
  watchOut: { touch: 'Thief behind you: look at him, or hit him', keys: 'Thief behind you: turn and look at him. F to hit, Space to block' }, chase: 'Run up to the thief to catch him', chaseBike: 'Drive right up to the motorbike',
};
export const V = new Proxy(SI, { get: (_, k) => (save.lang === 'en' ? EN[k] : null) ?? SI[k] });
