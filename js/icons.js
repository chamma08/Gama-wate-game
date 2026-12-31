// Signs for the maps: every place has its own colour and picture. The pictures are 24 wide and white.
import { NY } from './calendar.js';
const DISC = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
// colour, white shape, lines (drawn 2 wide), and holes in the colour of the sign
const SIGN = {
  station: ['#b4552d', 'M6 3h12a2.500 2.500 0 0 1 2.500 2.500V15a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V5.500A2.500 2.500 0 0 1 6 3z', 'M7 18l-2.500 3.500M17 18l2.500 3.500', 'M6.500 6h11v5h-11z' + DISC(7.700, 14.500, 1.300) + DISC(16.300, 14.500, 1.300)],
  temple: ['#d98a1f', 'M12 1.500l1 4.500c4.500 1 7 4.500 7 9.500H4c0-5 2.500-8.500 7-9.500zM3 17h18v2H3zM1.500 20.500h21v2h-21z', '', ''],
  hospital: ['#d93a3a', 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', '', ''],
  cricket: ['#2f8f4a', 'M14.500 2.200l3.800 3.800-9.300 9.300-3.800-3.800zM4.600 14.200l1.900 1.900-3.700 4.700-1.600-1.600z' + DISC(18, 17, 3.300), '', ''],
  school: ['#2f6fd0', 'M12 3.500L1.500 9 12 14.500 22.500 9zM6 12.800V17c0 1.700 2.700 3 6 3s6-1.300 6-3v-4.200l-6 3.100z', 'M21 10v6', ''],
  bus: ['#1f7fc4', 'M5 3h14a2 2 0 0 1 2 2v13H3V5a2 2 0 0 1 2-2zM5 18h3.500v3H5zM15.500 18H19v3h-3.500z', '', 'M5.500 6h13v5.500h-13z' + DISC(6.800, 15, 1.300) + DISC(17.200, 15, 1.300)],
  tea: ['#8a5a2b', 'M4 9h13v5.500a5.500 5.500 0 0 1-5.500 5.500h-2A5.500 5.500 0 0 1 4 14.500zM3 21h15v1.500H3z', 'M17 11h1.500a2.300 2.300 0 0 1 0 4.700H17M8 6.500c-1.500-1.700 1.500-2.300 0-4.300M12.500 6.500c-1.500-1.700 1.500-2.300 0-4.300', ''],
  wedding: ['#d0487f', 'M12 21S2.500 15.300 2.500 8.900A5 5 0 0 1 12 6.700a5 5 0 0 1 9.500 2.200C21.500 15.300 12 21 12 21z', '', ''],
  fish: ['#2a8fa8', 'M2 12c3-5 7-6.500 10.500-6.500 3 0 5 2 6.500 4.200L22.500 6.500v11L19 14.300c-1.500 2.200-3.500 4.200-6.500 4.200C9 18.500 5 17 2 12z', '', DISC(7.500, 10.700, 1.300)],
  hotel: ['#7a55b8', 'M2 5h2.500v8H11V8h7a3.500 3.500 0 0 1 3.500 3.500V19H19v-3H4.500v3H2z' + DISC(7.700, 9.800, 2), '', ''],
  light: ['#c23b30', 'M9.500 9h5l1.500 12.500H8zM8.500 4.500L12 2l3.500 2.500V8h-7z', 'M6 5.500L2 4M6 7.500L2 9M18 5.500l4-1.500M18 7.500l4 1.500', 'M9 13h6l.3 2.700H8.700z'],
  wadiya: ['#a8702a', 'M12 2.500C6 3.500 2.500 7 1.500 11.500h21C21.500 7 18 3.500 12 2.500zM5 13h2v8.500H5zM17 13h2v8.500h-2zM8.500 16h7v2h-7z', '', ''],
  lake: ['#1f86b8', '', 'M2 8c2.500-2.500 4.200-2.500 6.700 0s4.200 2.500 6.700 0 4.200-2.500 6.600 0M2 13c2.500-2.500 4.200-2.500 6.700 0s4.200 2.500 6.700 0 4.200-2.500 6.600 0M2 18c2.500-2.500 4.200-2.500 6.700 0s4.200 2.500 6.700 0 4.200-2.500 6.600 0', ''],
  estate: ['#3a8a3a', 'M12 8C9 4 5.500 3.500 2 6.500c3.500-.5 6 .5 8 2.500-3 0-5.500 1.500-6.500 5 2.500-2.500 5-3.200 7.500-2.800C12 14.500 12 18 10.500 22h3.300c1.200-4 1-7.500-.3-10.800 2.500-.4 5 .3 7 2.800-.8-3.500-3-5-6-5 2-2 4.500-3 8-2.500C19 3.500 15 4 12 8z', '', ''],
  police: ['#27477f', 'M12 2l8.500 3v6.500c0 5-3.500 8.700-8.500 10.500-5-1.800-8.500-5.500-8.500-10.500V5z', '', 'M12 6.200l1.600 3.400 3.700.5-2.700 2.600.7 3.700-3.300-1.800-3.300 1.800.7-3.700-2.700-2.600 3.700-.5z'],
  bank: ['#b8892a', 'M12 2.500L2 8v2h20V8zM4 11.500h2.800v6H4zM10.600 11.500h2.800v6h-2.800zM17.200 11.500H20v6h-2.800zM2.500 19h19v2.500h-19z', '', ''],
  paint: ['#d9477a', 'M3 3h14v6H3zM10 13.500h4.500V22H10z', 'M17 6h3.500v5h-8.200v3', ''],
  park: ['#5a9e35', 'M12 2.500a6.500 6.500 0 0 1 3 12.200V15h-6v-.3a6.500 6.500 0 0 1 3-12.200zM10.700 14h2.600v5.500h-2.600zM4 19.500h16v2H4z', '', ''],
  garage: ['#5d7286', 'M20.800 6.200l-3.600 3.600-2.700-.7-.7-2.700 3.600-3.600A5.800 5.800 0 0 0 9.900 10L2.700 17.200a2.900 2.900 0 0 0 4.100 4.100L14 14.100a5.800 5.800 0 0 0 6.800-7.900z', '', ''],
  work: ['#4b8f59', 'M8.500 6V4a1.500 1.500 0 0 1 1.500-1.500h4A1.500 1.500 0 0 1 15.500 4v2H20a1.500 1.500 0 0 1 1.500 1.500V19a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 19V7.500A1.500 1.500 0 0 1 4 6zM10.200 4.300V6h3.600V4.300z', '', 'M2.500 11.700h19v1.500h-19z'],
  house: ['#6f8f3f', 'M12 2.500L1.500 11.500H5V21h5.300v-6h3.400v6H19v-9.500h3.500z', '', ''],
  store: ['#2f9a8a', 'M3 3.500h18l1.500 6a2.700 2.700 0 0 1-2 2.200V21h-17v-9.300a2.700 2.700 0 0 1-2-2.200z', '', 'M6 13h5.500v8H6zM13.500 13H18v4.500h-4.500z'],
  atm: ['#3f7fd6', 'M2 5.500h20v13H2z', '', DISC(12, 12, 3.200) + 'M4.200 8h2.300v2H4.200zM17.500 14h2.300v2h-2.300z'],
  cake: ['#e58aa0', 'M4 12.500a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2V21H4zM11 5.500h2v5h-2zM12 1.500c1.500 1.700 1.500 3.200 0 3.500-1.500-.3-1.500-1.800 0-3.500z', '', ''],
  cracker: ['#e0a21f', 'M12 1.500l2 6 6-2.500-3 5.700 5.500 2.800-6.200 1.300 1.500 6.200L12 17l-5.800 4 1.500-6.200L1.500 13.500 7 10.700 4 5l6 2.500z', '', ''],
  santa: NY ? ['#2f56b8', 'M11 3.500L18.500 19.500H3.500z' + DISC(11, 3.500, 2), '', 'M6.500 13.500h9l1 2.200H5.500z'] : ['#d8342a', 'M5 16c0-7 3-12 9-12 3 0 5 2 5.500 5L16 8.500c1.500 2 2.500 4.500 2.700 7.500zM3.500 16.500h16.500v4H3.500z' + DISC(20, 10.500, 2), '', ''],
  dot: ['#c98a4a', DISC(12, 12, 5), '', ''],
};
SIGN.clinic = SIGN.hospital; SIGN.halt = SIGN.bus; SIGN.keeper = SIGN.work;
const made = {}, path = k => made[k] ??= SIGN[k].slice(1).map(d => d ? new Path2D(d) : null);
// A sign in the shape of a rounded square, 2 s wide. chosen: the one the way leads to. turn: keeps it upright on a map that turns.
export function sign(g, kind, x, y, s, { chosen = false, turn = 0, round = false } = {}) {
  if (!SIGN[kind]) kind = 'dot'; const [shape, lines, holes] = path(kind), hue = SIGN[kind][0]; g.save(); g.translate(x, y); if (turn) g.rotate(turn); g.beginPath(); g.roundRect(-s, -s, 2 * s, 2 * s, round ? s : s * .55); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = s * .35; g.fillStyle = hue; g.fill(); g.shadowBlur = 0; g.lineWidth = s * (chosen ? .26 : .15); g.strokeStyle = chosen ? '#ff4d7a' : '#fff'; g.stroke(); if (chosen) { g.beginPath(); g.roundRect(-s * 1.22, -s * 1.22, 2.44 * s, 2.44 * s, s * .7); g.lineWidth = s * .12; g.strokeStyle = '#fff'; g.stroke(); }
  const k = s * 1.4 / 24; g.scale(k, k); g.translate(-12, -12); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 2; g.lineCap = g.lineJoin = 'round'; if (shape) g.fill(shape); if (lines) g.stroke(lines); if (holes) { g.fillStyle = hue; g.fill(holes); } g.restore();
}
const pictures = {};
export const signPicture = kind => pictures[kind] ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 64; sign(c.getContext('2d'), kind, 32, 32, 27); return c.toDataURL(); })();
