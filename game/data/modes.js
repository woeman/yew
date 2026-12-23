// Game modes. A mode picks a map (or several stages), which units you may build,
// the starting purse, weather, hero, and its waves.
//
// Wave format:
//   { card: 'history-id', herald: 'line shown as the wave starts', weather: 'rain',
//     groups: [ [enemyId, count, every(s), at(s), spawn('main'|'flank'|'rear')], ... ],
//     events: [ { type: 'bombard', every: 8 } ], bonus: silver }
//
// `main: true` puts the mode on the campaign map; `pin` is where (fractions of the map image).

const W = (card, herald, groups, extra = {}) => ({ card, herald, groups, ...extra });

const AGINCOURT_WAVES = [
  W('agincourt-field', 'Foot soldiers come on across the ploughland.', [
    ['footman', 12, 0.7, 0],
  ], { weather: 'drizzle' }),
  W('crossbow', 'Crossbowmen follow on the main road.', [
    ['crossbowman', 8, 1.0, 0], ['footman', 6, 0.8, 4],
  ]),
  W('mud', 'Men-at-arms come on through the mud.', [
    ['manAtArms', 10, 0.9, 0], ['footman', 8, 0.7, 3],
  ], { weather: 'rain' }),
  W('stakes', 'Horsemen come at the archers.', [
    ['knight', 8, 0.85, 0], ['footman', 6, 0.7, 4],
  ]),
  W('cavalry-wings', 'Horse on the main road, and more horse from the flank.', [
    ['knight', 7, 0.8, 0], ['flankRider', 5, 0.9, 2, 'flank'],
  ]),
  W('baggage-raid', 'Men behind us, toward the baggage.', [
    ['footman', 8, 0.7, 0], ['raider', 8, 0.65, 3, 'rear'],
  ]),
  W('longbow', 'Crossbows on the main road, foot from the flank.', [
    ['crossbowman', 8, 0.9, 0], ['footman', 10, 0.6, 2, 'flank'], ['manAtArms', 6, 0.9, 6],
  ]),
  W('bodkins', 'Plate comes on, packed on the road.', [
    ['manAtArms', 18, 0.65, 0], ['banner', 1, 0, 6],
  ]),
  W('padded-jacks', 'Crossbows shoot while men-at-arms close.', [
    ['crossbowman', 10, 0.8, 0], ['manAtArms', 12, 0.7, 3],
  ]),
  W('the-press', 'The main battle fills the road. Horse come from the flank.', [
    ['manAtArms', 22, 0.55, 0], ['knight', 8, 0.7, 4], ['flankRider', 5, 0.8, 2, 'flank'],
  ]),
  W('baggage-raid', 'The front is full, and raiders come from behind.', [
    ['manAtArms', 18, 0.55, 0], ['knight', 6, 0.7, 3], ['raider', 10, 0.55, 5, 'rear'],
  ]),
  W('french-command', 'The last companies come on together. Hold the line.', [
    ['manAtArms', 28, 0.45, 0], ['banner', 2, 4, 2], ['knight', 10, 0.6, 5], ['crossbowman', 8, 0.8, 1], ['flankRider', 4, 0.8, 3, 'flank'], ['raider', 6, 0.6, 8, 'rear'],
  ], { bonus: 0, light: 0.8 }),
];

const CRECY_WAVES = [
  W('crecy-ridge', 'The French come up the valley as evening falls.', [
    ['footman', 12, 0.7, 0],
  ], { weather: 'shower', light: 1 }),
  W('genoese', 'Genoese crossbowmen open the attack.', [
    ['genoese', 12, 0.8, 0],
  ], { weather: 'overcast', light: 0.95 }),
  W('genoese', 'The crossbowmen come on again, with foot behind them.', [
    ['genoese', 10, 0.75, 0], ['footman', 8, 0.7, 4],
  ], { light: 0.9 }),
  W('crecy-charges', 'Knights ride up the slope.', [
    ['knight', 10, 0.8, 0], ['genoese', 6, 0.8, 3],
  ], { light: 0.85 }),
  W('crecy-pits', 'Another charge, with foot on the valley floor.', [
    ['knight', 10, 0.7, 0], ['footman', 10, 0.65, 3], ['flankRider', 4, 0.9, 2, 'flank'],
  ], { light: 0.78 }),
  W('bowstring-weather', 'Crossbows and horse come up together.', [
    ['genoese', 10, 0.7, 0], ['knight', 8, 0.75, 3],
  ], { light: 0.7 }),
  W('black-prince', 'They press the forward division.', [
    ['knight', 12, 0.65, 0], ['manAtArms', 8, 0.8, 4], ['flankRider', 4, 0.85, 2, 'flank'],
  ], { hpMul: 1.1, light: 0.62 }),
  W('crecy-guns', 'Horse come again up the same slope.', [
    ['knight', 14, 0.6, 0], ['banner', 1, 0, 6],
  ], { hpMul: 1.15, light: 0.55 }),
  W('crecy-charges', 'Men-at-arms follow the horse.', [
    ['manAtArms', 14, 0.65, 0], ['knight', 8, 0.7, 3], ['genoese', 6, 0.8, 1],
  ], { hpMul: 1.2, light: 0.48 }),
  W('blind-king', 'A further charge, later in the fight.', [
    ['knight', 16, 0.55, 0], ['manAtArms', 10, 0.7, 4], ['flankRider', 5, 0.75, 2, 'flank'],
  ], { hpMul: 1.25, light: 0.4 }),
  W('crecy-charges', 'The valley fills with horse and foot.', [
    ['knight', 16, 0.5, 0], ['manAtArms', 12, 0.6, 2], ['footman', 12, 0.5, 4], ['flankRider', 4, 0.7, 1, 'flank'],
  ], { hpMul: 1.3, weather: 'fog', light: 0.34 }),
  W('blind-king', 'The last charge comes on in the dark.', [
    ['knight', 20, 0.45, 0], ['banner', 2, 4, 3], ['manAtArms', 12, 0.55, 5], ['genoese', 8, 0.7, 1],
  ], { hpMul: 1.35, weather: 'fog', light: 0.3, bonus: 0 }),
];

const HARFLEUR_WAVES = [
  W('harfleur-siege', 'English companies probe the walls.', [
    ['engArcher', 8, 0.8, 0], ['engBillman', 6, 0.9, 3],
  ]),
  W('harfleur-flood', 'They come at the dry side of the town.', [
    ['engBillman', 10, 0.7, 0], ['engArcher', 8, 0.8, 2],
  ]),
  W('harfleur-guns', 'The great guns open fire.', [
    ['engArcher', 10, 0.75, 0], ['miner', 4, 1.2, 3],
  ], { events: [{ type: 'bombard', at: 2, every: 7, count: 2, damage: 70, say: 'Gunstones crash into the walls' }] }),
  W('harfleur-siege', 'Archers shoot while billmen come up the dry ground.', [
    ['engArcher', 10, 0.7, 0], ['engBillman', 8, 0.7, 2, 'flank'],
  ]),
  W('harfleur-repairs', 'A night assault on the breaches.', [
    ['engBillman', 12, 0.6, 0], ['miner', 5, 1.0, 2], ['engManAtArms', 4, 1.0, 5],
  ], { light: 0.45, events: [{ type: 'bombard', at: 1, every: 6, count: 2, damage: 75 }] }),
  W('dysentery', 'The flux is in their camp. They still come on.', [
    ['engArcher', 10, 0.7, 0], ['engManAtArms', 8, 0.85, 3],
  ], { hpMul: 0.85, events: [{ type: 'bombard', at: 1, every: 6, count: 2, damage: 80 }] }),
  W('harfleur-guns', 'Guns, miners, and men-at-arms together.', [
    ['engManAtArms', 8, 0.8, 0], ['miner', 6, 0.9, 2], ['engArcher', 8, 0.7, 1, 'flank'],
  ], { events: [{ type: 'bombard', at: 1, every: 5, count: 2, damage: 85 }] }),
  W('harfleur-repairs', 'They come again at the patched walls.', [
    ['engBillman', 14, 0.55, 0], ['engManAtArms', 8, 0.8, 3], ['miner', 4, 1.0, 4],
  ], { light: 0.5 }),
  W('harfleur-flood', 'The dry side fills with archers and billmen.', [
    ['engArcher', 12, 0.55, 0], ['engBillman', 12, 0.55, 2], ['engManAtArms', 6, 0.8, 5],
  ]),
  W('dysentery', 'Fewer fresh men, but the assault does not stop.', [
    ['engManAtArms', 10, 0.7, 0], ['engBillman', 12, 0.55, 2], ['miner', 5, 0.9, 3, 'flank'],
  ], { hpMul: 0.9 }),
  W('harfleur-barbican', 'They storm toward the gate.', [
    ['engManAtArms', 14, 0.55, 0], ['engBillman', 14, 0.5, 2], ['miner', 6, 0.8, 4], ['engArcher', 8, 0.6, 1, 'flank'],
  ], { hpMul: 0.9, events: [{ type: 'bombard', at: 1, every: 4, count: 3, damage: 95 }], bonus: 0 }),
];

const POITIERS_WAVES = [
  W('poitiers-lane', 'Mounted men-at-arms ride for the lanes.', [
    ['knight', 8, 0.8, 0],
  ]),
  W('poitiers-flank', 'Horse come down a side lane.', [
    ['flankRider', 6, 0.8, 0, 'flank'], ['footman', 8, 0.7, 3],
  ]),
  W('archery-law', 'Crossbows come up the middle lane.', [
    ['crossbowman', 8, 0.85, 0], ['footman', 8, 0.7, 3],
  ]),
  W('poitiers-lane', 'Men-at-arms advance on foot.', [
    ['manAtArms', 12, 0.7, 0],
  ]),
  W('poitiers-flank', 'Horse on a side lane, foot in the middle.', [
    ['knight', 8, 0.7, 0], ['flankRider', 5, 0.8, 2, 'flank'], ['footman', 8, 0.6, 3],
  ]),
  W('archery-law', 'A heavier division comes on foot.', [
    ['manAtArms', 16, 0.6, 0], ['crossbowman', 6, 0.8, 3],
  ]),
  W('archers-pay', 'Men-at-arms fill the lanes.', [
    ['manAtArms', 18, 0.55, 0], ['banner', 1, 0, 5],
  ]),
  W('poitiers-flank', 'Horse again from the side, while the middle is busy.', [
    ['manAtArms', 12, 0.6, 0], ['knight', 8, 0.7, 2], ['flankRider', 5, 0.75, 1, 'flank'],
  ]),
  W('king-captured', 'The king\'s division comes on.', [
    ['manAtArms', 20, 0.5, 0], ['banner', 1, 0, 4], ['crossbowman', 6, 0.8, 2],
  ]),
  W('poitiers-lane', 'Horse and foot press the lane.', [
    ['knight', 10, 0.55, 0], ['manAtArms', 14, 0.55, 2], ['flankRider', 6, 0.7, 1, 'flank'], ['footman', 10, 0.5, 4],
  ]),
  W('king-captured', 'The last of the king\'s division.', [
    ['manAtArms', 24, 0.45, 0], ['banner', 2, 4, 2], ['knight', 8, 0.6, 5], ['crossbowman', 6, 0.75, 1],
  ], { bonus: 0 }),
];

export const MODES = {
  // ======== The main battles ========
  agincourt: {
    name: 'Agincourt', subtitle: 'Field of Stakes', year: '25 October 1415', main: true, pin: { x: 0.74, y: 0.445 },
    blurb: 'Open ploughland between two woods. Plant stakes, dig ditches and place your archers to shape the French advance. It has rained all night.',
    map: 'agincourt', side: 'english', hero: 'henry', weather: 'drizzle',
    units: ['archers', 'stakes', 'billmen', 'ditch', 'cart'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'pitchDitches', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 250, arrows: 1000, lives: 20 }, arrowsPerWave: 480,
    waves: AGINCOURT_WAVES, outro: 'agincourt-end',
  },
  crecy: {
    name: 'Crécy', subtitle: 'Hold the Ridge', year: '26 August 1346', main: true, pin: { x: 0.32, y: 0.56 },
    blurb: 'A winding valley climbs to your ridge. Height gives your archers range; the climb slows the French. Dig pits on the path.',
    map: 'crecy', side: 'english', hero: 'edward', weather: 'overcast',
    units: ['archers', 'stakes', 'ditch', 'billmen', 'cart'], unitNames: { ditch: 'Pits' },
    doctrine: ['bodkins', 'fireArrows', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 240, arrows: 1000, lives: 15 }, arrowsPerWave: 480,
    waves: CRECY_WAVES, outro: 'crecy-charges',
  },
  harfleur: {
    name: 'Harfleur', subtitle: 'The Siege', year: 'August-September 1415', main: true, pin: { x: 0.18, y: 0.81 },
    blurb: 'Play the French garrison. Hold the walls while English guns batter them; send masons to patch breaches.',
    map: 'harfleur', side: 'french', weather: 'overcast',
    units: ['crossbows', 'garrison', 'masons'],
    doctrine: ['stoneShot', 'rollingBarrage', 'commandersVolley', 'baggageTrain'],
    start: { silver: 280, arrows: 500, lives: 15 }, arrowsPerWave: 220, pace: 1.25, echo: 14,
    waveEvents: [{ type: 'sickness', at: 20, every: 20, amount: 0.06 }],
    waves: HARFLEUR_WAVES, outro: 'harfleur-after', resource: 'Bolts',
  },
  march: {
    name: 'The March to Calais', subtitle: 'Fighting retreat', year: 'October 1415', main: true, campaign: true, pin: { x: 0.75, y: 0.71 },
    blurb: 'Three stands on the road from Harfleur. Between battles you pack up: archers carry their own stakes, and wagons carry the carts. Food runs short.',
    side: 'english', hero: 'henry', units: ['archers', 'stakes', 'billmen', 'ditch', 'cart'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'pitchDitches', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 270, arrows: 950, lives: 20 }, arrowsPerWave: 400, pace: 1.15, rations: 8, wagons: 2,
    stages: [
      { map: 'somme', name: 'The fords of the Somme', days: 6, weather: 'overcast', waves: [
        W('march-calais', 'French foot shadow the march.', [['footman', 10, 0.7, 0]]),
        W('somme-fords', 'Crossbows try the crossing.', [['crossbowman', 8, 0.8, 0], ['footman', 8, 0.7, 3]]),
        W('somme-fords', 'Horse come at the ford.', [['knight', 7, 0.75, 0], ['footman', 8, 0.65, 3]]),
        W('hunger', 'Men-at-arms press the last of the crossing.', [['manAtArms', 10, 0.7, 0], ['knight', 5, 0.8, 4]]),
      ] },
      { map: 'peronne', name: 'The road beyond Péronne', days: 5, silver: 220, weather: 'drizzle', waves: [
        W('heralds', 'Riders come from the flanks.', [['flankRider', 6, 0.8, 0, 'flank'], ['footman', 8, 0.7, 2]]),
        W('stakes', 'Cavalry come down the road.', [['knight', 10, 0.7, 0], ['flankRider', 4, 0.8, 3, 'flank']]),
        W('crossbow', 'Crossbows and foot block the road.', [['crossbowman', 8, 0.8, 0], ['footman', 10, 0.6, 2]]),
        W('archers-pay', 'Men-at-arms hold the road ahead.', [['manAtArms', 12, 0.65, 0], ['knight', 6, 0.75, 4], ['flankRider', 3, 0.8, 2, 'flank']]),
      ] },
      { map: 'agincourt', name: 'Agincourt', silver: 260, weather: 'rain', waves: [
        W('mud', 'The French host advances through the mud.', [['manAtArms', 12, 0.7, 0], ['footman', 8, 0.6, 3]]),
        W('cavalry-wings', 'Horse come from the flank.', [['knight', 8, 0.7, 0], ['flankRider', 5, 0.75, 2, 'flank']]),
        W('the-press', 'The main battle fills the road.', [['manAtArms', 22, 0.5, 0], ['banner', 1, 0, 4], ['knight', 6, 0.7, 5]]),
        W('baggage-raid', 'Raiders come from behind while the road is full.', [['manAtArms', 16, 0.55, 0], ['raider', 8, 0.6, 3, 'rear'], ['knight', 6, 0.7, 5]]),
        W('ransom', 'The last companies come on.', [['manAtArms', 26, 0.45, 0], ['banner', 2, 4, 2], ['knight', 8, 0.6, 4], ['crossbowman', 6, 0.75, 1]]),
      ] },
    ],
    outro: 'agincourt-end',
  },

  // ======== More ways to play ========
  poitiers: {
    name: 'Poitiers', subtitle: 'The Hedged Lane', year: '19 September 1356', pin: null,
    blurb: 'One hedged lane that doubles back through the fields. Archers in the hedges get height; stakes and billmen hold the bends.',
    map: 'poitiers', side: 'english', hero: 'edward', weather: 'clear',
    units: ['archers', 'stakes', 'billmen', 'ditch'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'commandersVolley', 'baggageTrain'],
    start: { silver: 290, arrows: 950, lives: 15 }, arrowsPerWave: 420, pace: 1.4, echo: 16,
    waves: POITIERS_WAVES, outro: 'king-captured',
  },
  endless: {
    name: 'The Long Afternoon', subtitle: 'Endless', year: 'Agincourt field',
    blurb: 'How long can you hold? Waves grow without end and the weather turns.',
    map: 'agincourt', side: 'english', hero: 'henry', weather: 'drizzle', endless: true,
    units: ['archers', 'stakes', 'billmen', 'ditch', 'cart'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'pitchDitches', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 320, arrows: 1200, lives: 20 }, arrowsPerWave: 500,
    generateWave(n, g) {
      const cards = ['agincourt-field', 'stakes', 'mud', 'longbow', 'archer-numbers', 'cavalry-wings', 'the-press', 'crossbow', 'bodkins', 'padded-jacks', 'arrow-supply', 'archers-pay', 'baggage-raid', 'henry', 'french-command', 'ransom'];
      const k = 1 + n * 0.35;
      const groups = [
        ['footman', Math.round(6 * k), 0.7, 0],
        ['manAtArms', Math.round(n * 2.2), 0.7, 3],
      ];
      if (n % 2 === 1) groups.push(['knight', Math.round(3 + n * 0.8), 0.8, 1]);
      if (n % 3 === 2) groups.push(['crossbowman', Math.round(4 + n * 0.5), 1, 5]);
      if (n % 4 === 3) groups.push(['raider', Math.round(3 + n * 0.4), 0.8, 6, 'rear']);
      if (n >= 4) groups.push(['banner', Math.floor(n / 4), 5, 4]);
      const weathers = ['drizzle', 'rain', 'overcast', 'rain', 'fog', 'clear'];
      return { card: cards[n % cards.length], herald: `Wave ${n + 1}`, groups, weather: weathers[n % weathers.length], hpMul: 1 + n * 0.04 };
    },
  },
  french: {
    name: 'The French Advance', subtitle: 'Play the French', year: '25 October 1415',
    blurb: 'Reverse tower defence. Spend your funds on a muster and send it at the English line. Get enough men through to win the day.',
    map: 'agincourt', side: 'french-attack', weather: 'rain', infiniteArrows: true,
    units: [], doctrine: [],
    start: { silver: 0, arrows: 0, lives: 0 },
    sendCosts: { footman: 8, crossbowman: 10, manAtArms: 22, knight: 28, flankRider: 24, raider: 14, banner: 60 },
    sendable: ['footman', 'crossbowman', 'manAtArms', 'knight', 'raider', 'banner'],
    waves: [
      { card: 'french-plan', funds: 420, need: 6, herald: 'Forward, for France!',
        defences: [['archers', 3, 18], ['archers', 8, 18], ['stakes', 4, 19], ['stakes', 5, 19], ['stakes', 3, 20], ['stakes', 4, 20]] },
      { card: 'cavalry-wings', funds: 520, need: 8,
        defences: [['archers', 3, 18], ['archers', 8, 18], ['archers', 3, 23], ['stakes', 4, 19], ['stakes', 5, 19], ['stakes', 3, 20], ['stakes', 4, 20], ['stakes', 5, 20], ['stakes', 6, 20], ['billmen', 6, 21]] },
      { card: 'french-command', funds: 640, need: 10,
        defences: [['archers', 3, 19], ['archers', 8, 18], ['archers', 3, 23], ['archers', 8, 23], ['stakes', 4, 16], ['stakes', 5, 16], ['stakes', 6, 16], ['stakes', 7, 16], ['stakes', 8, 16], ['stakes', 6, 17], ['stakes', 7, 17], ['stakes', 8, 17], ['billmen', 5, 21], ['billmen', 6, 21]] },
    ],
    outro: 'ransom',
  },
  homildon: {
    name: 'Homildon Hill', subtitle: 'Shoot across the dale', year: '14 September 1402', pin: null,
    blurb: 'Scots come down a winding dale from the hill. Height on the slopes gives your archers range. There are no stakes: this fight was won by shooting, and the chronicles disagree on what the charge cost.',
    map: 'homildon', side: 'english', weather: 'overcast', adaptive: false,
    units: ['archers', 'billmen', 'cart', 'ditch'],
    doctrine: ['bodkins', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 200, arrows: 750, lives: 12 }, arrowsPerWave: 300, pace: 0.78,
    waves: [
      W('homildon-hill', 'Scottish spearmen come down from the hill.', [
        ['scotSpear', 14, 0.6, 0],
      ], { hpMul: 1.05 }),
      W('scottish-spear', 'The spears come on in a close body.', [
        ['scotSpear', 16, 0.55, 0], ['scotArcher', 6, 0.8, 3],
      ], { hpMul: 1.08 }),
      W('homildon-scot-bows', 'Scottish archers shoot across the slope.', [
        ['scotArcher', 12, 0.7, 0], ['scotSpear', 10, 0.6, 3],
      ], { hpMul: 1.1 }),
      W('homildon-dale', 'They come down into the dale.', [
        ['scotSpear', 16, 0.55, 0], ['scotsFoot', 8, 0.75, 3],
      ], { hpMul: 1.12 }),
      W('plunder-homildon', 'More spearmen, and archers from the flank.', [
        ['scotSpear', 14, 0.55, 0], ['scotArcher', 8, 0.7, 2, 'flank'],
      ], { hpMul: 1.12 }),
      W('homildon-charge', 'Horse come down at the archers.', [
        ['knight', 10, 0.7, 0], ['scotSpear', 10, 0.6, 3],
      ], { hpMul: 1.15 }),
      W('george-dunbar', 'Spears and horse come down together.', [
        ['scotSpear', 14, 0.55, 0], ['knight', 8, 0.7, 2], ['scotArcher', 6, 0.75, 1, 'flank'],
      ], { hpMul: 1.15 }),
      W('douglas-1402', 'Men-at-arms press the descent.', [
        ['scotsFoot', 14, 0.6, 0], ['scotSpear', 12, 0.55, 3], ['banner', 1, 0, 5],
      ], { hpMul: 1.18 }),
      W('homildon-douglas', 'The press fills the dale. Some come from behind.', [
        ['scotsFoot', 16, 0.5, 0], ['scotSpear', 14, 0.5, 2], ['knight', 6, 0.7, 4], ['scotArcher', 6, 0.7, 3, 'rear'],
      ], { hpMul: 1.18 }),
      W('september-wooler', 'Archers and spears come down both sides of the dale.', [
        ['scotArcher', 8, 0.6, 0], ['scotSpear', 12, 0.5, 1], ['knight', 5, 0.7, 3, 'flank'],
      ], { hpMul: 1.2 }),
      W('homildon-end', 'The last of them try the dale.', [
        ['scotsFoot', 10, 0.55, 0], ['scotSpear', 12, 0.5, 2], ['banner', 1, 0, 3], ['knight', 5, 0.7, 4], ['scotArcher', 4, 0.75, 1, 'flank'],
      ], { bonus: 0, hpMul: 1.15 }),
    ],
    outro: 'homildon-end',
  },
  shrewsbury: {
    name: 'Shrewsbury', subtitle: 'Bows against bows', year: '21 July 1403', pin: null,
    blurb: 'A winding climb through pea-fields toward the rebel ridge. Cheshire archers shoot your companies. Place your own bows where they can answer, and keep billmen close: this is English against English.',
    map: 'shrewsbury', side: 'english', hero: 'princeHenry', weather: 'clear', adaptive: false,
    units: ['archers', 'billmen', 'cart', 'ditch'],
    doctrine: ['bodkins', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 280, arrows: 1200, lives: 18 }, arrowsPerWave: 460, pace: 1.35, echo: 20,
    waves: [
      W('shrewsbury-field', 'Rebel billmen come down from the higher ground.', [
        ['engBillman', 8, 0.7, 0],
      ], { light: 0.95 }),
      W('cheshire-bows', 'Cheshire archers open the shooting.', [
        ['cheshireArcher', 8, 0.8, 0],
      ], { light: 0.92 }),
      W('shrewsbury-peas', 'Men come on through the peas.', [
        ['engBillman', 10, 0.65, 0], ['cheshireArcher', 6, 0.8, 2],
      ], { light: 0.88 }),
      W('shrewsbury-archery', 'Arrows come from the main road.', [
        ['cheshireArcher', 10, 0.7, 0], ['engManAtArms', 4, 0.9, 4],
      ], { light: 0.84 }),
      W('henry-iv', 'Billmen and archers come on together.', [
        ['engBillman', 10, 0.6, 0], ['cheshireArcher', 6, 0.75, 2, 'flank'], ['engManAtArms', 4, 0.9, 4],
      ], { light: 0.8 }),
      W('worcester', 'Men-at-arms come down the road.', [
        ['engManAtArms', 8, 0.75, 0], ['cheshireArcher', 6, 0.8, 2],
      ], { light: 0.76 }),
      W('shrewsbury-prince', 'The press closes.', [
        ['engManAtArms', 8, 0.7, 0], ['engBillman', 8, 0.6, 2], ['cheshireArcher', 6, 0.75, 1, 'flank'],
      ], { light: 0.72 }),
      W('july-evening', 'Archers shoot while the press comes on.', [
        ['cheshireArcher', 10, 0.65, 0], ['engManAtArms', 8, 0.7, 3],
      ], { light: 0.68 }),
      W('shrewsbury-hotspur', 'Horse ride for the banners.', [
        ['knight', 4, 0.9, 0], ['engManAtArms', 8, 0.7, 2], ['cheshireArcher', 6, 0.75, 1],
      ], { light: 0.62 }),
      W('hotspur', 'The road fills with billmen, bows, and horse.', [
        ['engBillman', 12, 0.5, 0], ['cheshireArcher', 8, 0.65, 1], ['knight', 3, 0.9, 3], ['engManAtArms', 6, 0.7, 4, 'flank'],
      ], { light: 0.58 }),
      W('shrewsbury-end', 'The last rebel companies come down the field.', [
        ['engManAtArms', 12, 0.55, 0], ['cheshireArcher', 8, 0.65, 1], ['banner', 1, 0, 4], ['engBillman', 10, 0.5, 2], ['knight', 3, 0.85, 6],
      ], { light: 0.55, bonus: 0 }),
    ],
    outro: 'shrewsbury-end',
  },
  verneuil: {
    name: 'Verneuil', subtitle: 'Stakes on hard ground', year: '17 August 1424', pin: null,
    blurb: 'An open plain, with marsh that bends the road. Plant stakes, but expect heavy horse. Scottish bows open the fight, and riders may go for the baggage behind you.',
    map: 'verneuil', side: 'english', weather: 'clear',
    units: ['archers', 'stakes', 'billmen', 'cart', 'ditch'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 310, arrows: 1250, lives: 18 }, arrowsPerWave: 500, pace: 1.4, echo: 18,
    waves: [
      W('verneuil-plain', 'Allied spearmen come on across the plain.', [
        ['scotSpear', 10, 0.7, 0],
      ]),
      W('verneuil-archery', 'Scottish archers shoot against ours.', [
        ['scotArcher', 10, 0.75, 0], ['scotSpear', 8, 0.7, 3],
      ]),
      W('august-plain', 'Crossbows come up the road.', [
        ['crossbowman', 8, 0.8, 0], ['scotSpear', 8, 0.65, 2],
      ]),
      W('verneuil-stakes', 'Heavy horse come at the line.', [
        ['lombardHorse', 7, 0.75, 0], ['manAtArms', 6, 0.8, 4],
      ]),
      W('lombard-harness', 'Lombard horse on the road, riders from the flank.', [
        ['lombardHorse', 6, 0.7, 0], ['flankRider', 4, 0.8, 2, 'flank'],
      ]),
      W('verneuil-lombards', 'Riders break for the baggage.', [
        ['lombardHorse', 6, 0.7, 0], ['raider', 6, 0.65, 3, 'rear'],
      ]),
      W('bedford', 'Men-at-arms come on behind the horse.', [
        ['manAtArms', 10, 0.65, 0], ['lombardHorse', 5, 0.75, 3], ['scotArcher', 6, 0.75, 1],
      ]),
      W('verneuil-scots', 'Scottish foot come on in a mass.', [
        ['scotsFoot', 12, 0.6, 0], ['scotSpear', 10, 0.55, 2], ['banner', 1, 0, 5],
      ]),
      W('buchan', 'Scottish foot, with horse from behind.', [
        ['scotsFoot', 10, 0.6, 0], ['scotSpear', 10, 0.55, 2], ['flankRider', 4, 0.75, 3, 'rear'],
      ]),
      W('verneuil-wages', 'The plain fills with horse and foot.', [
        ['lombardHorse', 8, 0.6, 0], ['manAtArms', 10, 0.6, 2], ['scotSpear', 10, 0.5, 3], ['raider', 5, 0.6, 4, 'rear'],
      ]),
      W('verneuil-end', 'The last allied ranks close.', [
        ['manAtArms', 12, 0.55, 0], ['scotsFoot', 10, 0.55, 1], ['banner', 1, 0, 3], ['lombardHorse', 6, 0.65, 4], ['flankRider', 4, 0.7, 2, 'flank'],
      ], { bonus: 0 }),
    ],
    outro: 'verneuil-end',
  },
  patay: {
    name: 'Patay', subtitle: 'No time for stakes', year: '18 June 1429', pin: null,
    blurb: 'The French are already close. There is no time to plant stakes. Hedges twist the road. Hold with bows and billmen, and do not let the horse reach the line.',
    map: 'patay', side: 'english', weather: 'clear',
    units: ['archers', 'billmen', 'cart'],
    doctrine: ['bodkins', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 270, arrows: 1000, lives: 14 }, arrowsPerWave: 380, pace: 1.5, echo: 18,
    waves: [
      W('patay-march', 'Riders are already on the road.', [
        ['frenchVanguard', 6, 0.7, 0], ['footman', 6, 0.7, 2],
      ]),
      W('june-patay', 'Foot come up behind the first riders.', [
        ['footman', 10, 0.6, 0], ['frenchVanguard', 4, 0.75, 2],
      ]),
      W('patay-stag', 'The shout has given the position away. Riders come from behind.', [
        ['frenchVanguard', 6, 0.7, 0], ['flankRider', 4, 0.8, 1, 'rear'],
      ]),
      W('la-hire', 'The vanguard comes on again.', [
        ['frenchVanguard', 8, 0.65, 0], ['footman', 8, 0.6, 2],
      ]),
      W('patay-stakes', 'They charge before the line is ready.', [
        ['frenchVanguard', 8, 0.65, 0], ['manAtArms', 6, 0.75, 3],
      ]),
      W('patay-charge', 'Horse from the road, and more from behind.', [
        ['frenchVanguard', 8, 0.6, 0], ['flankRider', 4, 0.75, 1, 'rear'], ['footman', 8, 0.55, 3],
      ], { hpMul: 1.04 }),
      W('crossbow', 'Crossbows come up while the horse are still close.', [
        ['crossbowman', 8, 0.75, 0], ['frenchVanguard', 6, 0.65, 2],
      ], { hpMul: 1.04 }),
      W('talbot', 'Men-at-arms follow the vanguard.', [
        ['manAtArms', 10, 0.65, 0], ['frenchVanguard', 6, 0.65, 2], ['banner', 1, 0, 5],
      ], { hpMul: 1.06 }),
      W('patay-talbot', 'More horse, and men-at-arms behind them.', [
        ['frenchVanguard', 10, 0.55, 0], ['manAtArms', 10, 0.6, 2], ['flankRider', 4, 0.7, 1, 'rear'],
      ], { hpMul: 1.06 }),
      W('fastolf', 'The road fills with horse and foot.', [
        ['frenchVanguard', 10, 0.5, 0], ['manAtArms', 10, 0.55, 2], ['footman', 10, 0.5, 3], ['flankRider', 4, 0.7, 1, 'flank'],
      ], { hpMul: 1.08 }),
      W('patay-end', 'Hold what is left of the line.', [
        ['frenchVanguard', 12, 0.45, 0], ['manAtArms', 12, 0.5, 2], ['banner', 1, 0, 4], ['crossbowman', 6, 0.7, 1], ['flankRider', 4, 0.65, 3, 'rear'],
      ], { bonus: 0, hpMul: 1.08 }),
    ],
    outro: 'patay-end',
  },
  sandbox: {
    name: 'Sandbox', subtitle: 'Free play', year: 'Any field',
    blurb: 'Endless silver and arrows. Spawn anything, change the weather, try every map. For testing ideas.',
    map: 'agincourt', side: 'english', hero: 'henry', weather: 'rain', sandbox: true, infiniteArrows: true,
    units: ['archers', 'stakes', 'billmen', 'ditch', 'cart', 'crossbows', 'garrison', 'masons'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'pitchDitches', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 99999, arrows: 99999, lives: 999 },
    waves: [W(null, 'Endless test wave', [['manAtArms', 10, 1, 0], ['knight', 6, 1, 3]])],
  },
};

// Campaign battles are tuned so a careful first plan is a real fight.
const TOUGH = { agincourt: 2.8, crecy: 2.5, harfleur: 2.7, march: 0.94, poitiers: 1.24, homildon: 3.08, shrewsbury: 1.78, verneuil: 1.6, patay: 1.36 };
for (const [id, n] of Object.entries(TOUGH)) MODES[id].hpMul = () => n;
