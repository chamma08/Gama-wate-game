// Where the animals and birds of the village live.
import { WADIYA } from './town.js';
import { PETS } from './text.js';

const dog = PETS.dog.names, cat = PETS.cat.names;
export const HOMES = [
  { kind: 'dog', coat: 'tan', name: dog[0], x: WADIYA.x - 1.35, z: WADIYA.z - 2.75, y: .1, h: .5 }, { kind: 'dog', coat: 'black', name: dog[1], x: -38.4, z: 60.6, h: 2.2 }, { kind: 'dog', coat: 'white', name: dog[2], x: -79, z: -57.5, h: 1 },
  { kind: 'goat', coat: 'nanny', x: -158, z: 33, h: 1 }, { kind: 'goat', coat: 'kid', x: -155, z: 36, h: 4 }, { kind: 'goat', coat: 'kid', x: 158, z: -10, h: 2 }, { kind: 'goat', coat: 'nanny', x: -30, z: 122, h: 4 },
  { kind: 'cat', coat: 'ginger', name: cat[0], x: WADIYA.x + 5.1, z: WADIYA.z - 4.9, h: 2.6 }, { kind: 'cat', coat: 'patch', name: cat[1], x: -76.5, z: 103.5, h: 0 }, { kind: 'cat', coat: 'tabby', name: cat[2], x: -51.5, z: 60, h: 1 },
  { kind: 'buffalo', coat: 'water', x: -131, z: -17, h: 2.4 }, { kind: 'buffalo', coat: 'water', x: -134, z: -24, h: 1 }, { kind: 'buffalo', coat: 'water', x: 132, z: -52, h: 3.6 },
  { kind: 'elephant', coat: 'tusker', name: PETS.elephant.names[0], x: 184, z: -5, h: 3.3, roam: 1.6 },
  { kind: 'monkey', coat: 'rilawa', x: -76.5, z: -78, h: .6 }, { kind: 'monkey', coat: 'rilawa', x: -78.6, z: -76.8, h: 1.6 }, { kind: 'monkey', coat: 'rilawa', x: -75, z: -79.6, h: 5 },
];
// The buffalo with an egret on its back
export const RIDER = 11;
export const FLOCKS = [
  { kind: 'hen', coats: ['rooster', 'hen', 'whitehen', 'hen', 'blackhen'], x: -27, z: 118.5, r: 5 }, { kind: 'hen', coats: ['rooster', 'blackhen', 'hen', 'hen'], x: -141, z: 14.5, r: 5 }, { kind: 'hen', coats: ['rooster', 'whitehen', 'hen', 'hen', 'blackhen'], x: 137, z: -29.5, r: 5 }, { kind: 'hen', coats: ['hen', 'hen', 'rooster', 'whitehen'], x: 90, z: 9, r: 7 }, { kind: 'hen', coats: ['hen', 'blackhen', 'rooster'], x: -87, z: 45, r: 7 },
  { kind: 'crow', coats: ['crow'], n: 5, x: -21, z: 125, r: 6 }, { kind: 'crow', coats: ['crow'], n: 4, x: -92, z: 116, r: 8 }, { kind: 'crow', coats: ['crow'], n: 3, x: -66, z: -30, r: 12 }, { kind: 'crow', coats: ['crow'], n: 3, x: 4, z: 118, r: 10 },
  { kind: 'egret', coats: ['egret'], n: 5, x: -150, z: -22, r: 13 }, { kind: 'egret', coats: ['egret'], n: 4, x: 152, z: -52, r: 12 }, { kind: 'egret', coats: ['egret'], n: 3, x: 158, z: 4, r: 5 },
  { kind: 'peacock', coats: ['peacock'], n: 1, x: -150, z: 45, r: 9 }, { kind: 'peacock', coats: ['peacock'], n: 1, x: -139, z: -74, r: 6 },
];
// Room an animal takes up: circles along its body, as [forward, radius].
export const BULK = { elephant: [[-1.1, .75], [0, .85], [1, .7]], buffalo: [[-.5, .36], [.35, .38]] };
