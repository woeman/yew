// Harfleur-to-Somme 1415 campaign maps (3D glTF .glb + Yew 12x26 tile grids).
// Matches the map contract in game/data/maps.js and stage format in game/data/modes.js.
import harfleurWalls from './01-harfleur-walls/map.js';
import cauxMarshMarch from './02-caux-marsh-march/map.js';
import sommeCrossings from './03-somme-crossings/map.js';

export const HARFLEUR_MAPS = {
  harfleur_walls: harfleurWalls,
  caux_marsh_march: cauxMarshMarch,
  somme_crossings: sommeCrossings,
};

// Ready-to-wire multi-battle campaign stages for game/data/modes.js (pre-Agincourt arc).
// Uses only existing enemy IDs (game/data/enemies.js) and history cards (game/data/history.js).
const W = (card, herald, groups, extra = {}) => ({ card, herald, groups, ...extra });

export const HARFLEUR_CAMPAIGN_STAGES = [
  {
    map: 'harfleur_walls',
    name: 'The Siege of Harfleur',
    date: '18 August – 22 September 1415',
    side: 'french',
    weather: 'overcast',
    waves: [
      W('harfleur-siege', 'English companies probe the outer approaches.', [
        ['engArcher', 8, 1.0, 0], ['engBillman', 6, 1.2, 4],
      ]),
      W('harfleur-flood', 'They wind around the flooded Lézarde toward the barbican.', [
        ['engBillman', 10, 0.9, 0], ['engArcher', 8, 1.0, 3], ['miner', 3, 2.0, 8],
      ]),
      W('harfleur-guns', 'The great guns open fire on the curtain walls!', [
        ['engArcher', 10, 0.9, 0], ['miner', 5, 1.5, 4], ['engManAtArms', 6, 1.3, 9],
      ], { events: [{ type: 'bombard', at: 2, every: 7, count: 2, damage: 80, say: 'Gunstones crash into the walls' }] }),
      W('harfleur-barbican', 'They storm across the drawbridge at the Porte de Montivilliers!', [
        ['engManAtArms', 14, 0.75, 0], ['engBillman', 12, 0.65, 3], ['miner', 5, 1.1, 5],
      ], { hpMul: 0.85, events: [{ type: 'bombard', at: 1, every: 5, count: 2, damage: 90 }] }),
    ],
  },
  {
    map: 'caux_marsh_march',
    name: 'The Marshes of Caux',
    date: '8 – 13 October 1415',
    side: 'english',
    days: 5,
    silver: 220,
    weather: 'drizzle',
    waves: [
      W('march-calais', 'French outriders shadow the column across the Pays de Caux.', [
        ['footman', 12, 0.9, 0], ['crossbowman', 6, 1.2, 4],
      ]),
      W('stakes', 'Horsemen press along the marsh causeway!', [
        ['knight', 8, 1.0, 0], ['footman', 12, 0.8, 4],
      ]),
      W('hunger', 'Men-at-arms advance through the flooded coastal fen.', [
        ['manAtArms', 12, 0.95, 0], ['crossbowman', 6, 1.1, 5], ['knight', 6, 1.1, 10],
      ]),
    ],
  },
  {
    map: 'somme_crossings',
    name: 'The Fords of the Somme',
    date: '13 – 19 October 1415',
    side: 'english',
    days: 6,
    silver: 240,
    weather: 'overcast',
    waves: [
      W('somme-fords', 'French foot push onto the patched causeway at Béthencourt.', [
        ['footman', 12, 0.9, 0], ['crossbowman', 6, 1.2, 3],
      ]),
      W('archers-pay', 'Mounted knights drive across the central marsh eyot!', [
        ['knight', 8, 0.95, 0], ['manAtArms', 10, 1.0, 5],
      ]),
      W('heralds', 'A final push across the Voyennes gravel ford.', [
        ['manAtArms', 16, 0.8, 0], ['knight', 8, 0.95, 6], ['banner', 1, 0, 8],
      ]),
    ],
  },
];

export default HARFLEUR_MAPS;
