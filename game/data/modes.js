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
  W('agincourt-field', 'The French host forms beyond the ploughland.', [
    ['footman', 10, 1.0, 0], ['crossbowman', 5, 1.4, 4],
  ], { weather: 'drizzle' }),
  W('stakes', 'Horsemen gather on their wings!', [
    ['knight', 7, 1.1, 0], ['footman', 8, 0.9, 6], ['flankRider', 3, 1.5, 4, 'flank'],
  ]),
  W('mud', 'Dismounted men-at-arms come on through the mud.', [
    ['manAtArms', 10, 1.2, 0], ['footman', 10, 0.8, 3],
  ], { weather: 'rain' }),
  W('longbow', 'Cavalry and foot together!', [
    ['knight', 8, 0.9, 0], ['manAtArms', 12, 1.0, 5], ['crossbowman', 6, 1.2, 10], ['flankRider', 4, 1.2, 3, 'flank'],
  ]),
  W('bodkins', 'Their vanguard closes in plate.', [
    ['manAtArms', 22, 0.8, 0], ['banner', 1, 0, 8],
  ]),
  W('baggage-raid', 'Riders behind us! The baggage!', [
    ['manAtArms', 16, 0.9, 0], ['raider', 8, 0.7, 6, 'rear'],
  ]),
  W('the-press', 'The main battle advances, packed shoulder to shoulder.', [
    ['manAtArms', 30, 0.6, 0], ['banner', 2, 6, 4], ['knight', 6, 1, 14],
  ]),
  W('french-command', 'The rearguard comes on. Hold the line!', [
    ['manAtArms', 34, 0.55, 0], ['banner', 3, 5, 2], ['crossbowman', 10, 1, 6], ['footman', 20, 0.5, 12],
  ], { bonus: 0, light: 0.8 }),
];

const CRECY_WAVES = [
  W('crecy-ridge', 'The French come up the valley as evening falls.', [
    ['genoese', 12, 1.0, 0],
  ], { weather: 'shower', light: 1 }),
  W('genoese', 'The crossbowmen advance again, shouting.', [
    ['genoese', 12, 0.9, 0], ['footman', 8, 0.9, 6],
  ], { weather: 'overcast', light: 0.95 }),
  W('crecy-charges', 'Knights ride down their own crossbowmen to reach us!', [
    ['genoese', 6, 0.6, 0], ['knight', 10, 0.9, 3], ['flankRider', 3, 1.4, 5, 'flank'],
  ], { light: 0.85 }),
  W('crecy-pits', 'Another charge up the slope!', [
    ['knight', 14, 0.8, 0], ['footman', 8, 0.8, 5],
  ], { light: 0.75 }),
  W('black-prince', 'They press the Prince\'s division hard.', [
    ['knight', 16, 0.7, 0], ['manAtArms', 8, 1, 6], ['flankRider', 4, 1.2, 2, 'flank'],
  ], { hpMul: 1.2, light: 0.6 }),
  W('crecy-guns', 'Charge after charge into the dusk.', [
    ['knight', 20, 0.6, 0], ['banner', 1, 0, 8],
  ], { hpMul: 1.3, light: 0.45 }),
  W('blind-king', 'The last great charge, in the dark.', [
    ['knight', 26, 0.5, 0], ['banner', 2, 5, 4], ['manAtArms', 10, 0.8, 10],
  ], { hpMul: 1.4, weather: 'fog', light: 0.3 }),
];

const HARFLEUR_WAVES = [
  W('harfleur-siege', 'English companies probe the walls.', [
    ['engArcher', 8, 1.0, 0], ['engBillman', 6, 1.2, 4],
  ]),
  W('harfleur-flood', 'They come at the dry side of the town.', [
    ['engBillman', 10, 0.9, 0], ['engArcher', 8, 1, 3], ['miner', 3, 2, 8],
  ]),
  W('harfleur-guns', 'The great guns open fire!', [
    ['engArcher', 10, 0.9, 0], ['miner', 5, 1.5, 4], ['engManAtArms', 4, 1.5, 10],
  ], { events: [{ type: 'bombard', at: 2, every: 7, count: 2, damage: 80, say: 'Gunstones crash into the walls' }] }),
  W('harfleur-repairs', 'A night assault on the breaches.', [
    ['engBillman', 14, 0.7, 0], ['engManAtArms', 6, 1.2, 6], ['miner', 4, 1.5, 3],
  ], { light: 0.45, events: [{ type: 'bombard', at: 1, every: 6, count: 2, damage: 80 }] }),
  W('dysentery', 'Fewer of them now. The flux is in their camp.', [
    ['engArcher', 12, 0.8, 0], ['engManAtArms', 10, 1, 4],
  ], { hpMul: 0.8, events: [{ type: 'bombard', at: 1, every: 5, count: 3, damage: 90 }] }),
  W('harfleur-barbican', 'They storm the gate with fire!', [
    ['engManAtArms', 16, 0.7, 0], ['engBillman', 14, 0.6, 3], ['miner', 6, 1, 5],
  ], { hpMul: 0.85, events: [{ type: 'bombard', at: 1, every: 4, count: 3, damage: 100 }] }),
];

const POITIERS_WAVES = [
  W('poitiers-lane', 'Mounted men-at-arms ride for the lanes!', [
    ['knight', 8, 1, 0],
  ]),
  W('poitiers-flank', 'More horse, and foot behind them.', [
    ['knight', 10, 0.8, 0], ['footman', 10, 0.7, 4], ['flankRider', 3, 1.4, 3, 'flank'],
  ]),
  W('archery-law', 'The Dauphin\'s division advances on foot.', [
    ['manAtArms', 18, 0.7, 0], ['crossbowman', 6, 1, 4],
  ]),
  W('archers-pay', 'A second division, fresh and heavy.', [
    ['manAtArms', 24, 0.6, 0], ['banner', 1, 0, 6],
  ]),
  W('king-captured', 'The king\'s own division comes on!', [
    ['manAtArms', 30, 0.5, 0], ['banner', 2, 4, 3], ['knight', 8, 0.8, 12],
  ]),
];

export const MODES = {
  // ======== The main battles ========
  agincourt: {
    name: 'Agincourt', subtitle: 'Field of Stakes', year: '25 October 1415', main: true, pin: { x: 0.74, y: 0.445 },
    blurb: 'Open ploughland between two woods. Plant stakes, dig ditches and place your archers to shape the French advance. It has rained all night.',
    map: 'agincourt', side: 'english', hero: 'henry', weather: 'drizzle',
    units: ['archers', 'stakes', 'billmen', 'ditch', 'cart'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'pitchDitches', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 320, arrows: 1200, lives: 20 }, arrowsPerWave: 550,
    waves: AGINCOURT_WAVES, outro: 'agincourt-end',
  },
  crecy: {
    name: 'Crécy', subtitle: 'Hold the Ridge', year: '26 August 1346', main: true, pin: { x: 0.32, y: 0.56 },
    blurb: 'A winding valley climbs to your ridge. Height gives your archers range; the climb slows the French. Dig pits on the path.',
    map: 'crecy', side: 'english', hero: 'edward', weather: 'overcast',
    units: ['archers', 'stakes', 'ditch', 'billmen', 'cart'], unitNames: { ditch: 'Pits' },
    doctrine: ['bodkins', 'fireArrows', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 300, arrows: 1200, lives: 15 }, arrowsPerWave: 550,
    waves: CRECY_WAVES, outro: 'crecy-charges',
  },
  harfleur: {
    name: 'Harfleur', subtitle: 'The Siege', year: 'August-September 1415', main: true, pin: { x: 0.18, y: 0.81 },
    blurb: 'Play the French garrison. Hold the walls while English guns batter them; send masons to patch breaches.',
    map: 'harfleur', side: 'french', weather: 'overcast',
    units: ['crossbows', 'garrison', 'masons'],
    doctrine: ['stoneShot', 'rollingBarrage', 'commandersVolley', 'baggageTrain'],
    start: { silver: 280, arrows: 500, lives: 15 }, arrowsPerWave: 220,
    waveEvents: [{ type: 'sickness', at: 20, every: 20, amount: 0.06 }],
    waves: HARFLEUR_WAVES, outro: 'harfleur-after', resource: 'Bolts',
  },
  march: {
    name: 'The March to Calais', subtitle: 'Fighting retreat', year: 'October 1415', main: true, campaign: true, pin: { x: 0.75, y: 0.71 },
    blurb: 'Three stands on the road from Harfleur. Between battles you pack up: archers carry their own stakes, and wagons carry the carts. Food runs short.',
    side: 'english', hero: 'henry', units: ['archers', 'stakes', 'billmen', 'ditch', 'cart'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'pitchDitches', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 300, arrows: 1000, lives: 20 }, arrowsPerWave: 400, rations: 8, wagons: 2,
    stages: [
      { map: 'somme', name: 'The fords of the Somme', days: 6, weather: 'overcast', waves: [
        W('march-calais', 'French horsemen shadow us across the river.', [['footman', 10, 1, 0], ['crossbowman', 6, 1.2, 3]]),
        W('somme-fords', 'They try to stop the crossing!', [['knight', 6, 1, 0], ['footman', 12, 0.8, 4]]),
        W('hunger', 'A last attack at the ford.', [['manAtArms', 8, 1, 0], ['knight', 6, 1, 6]]),
      ] },
      { map: 'peronne', name: 'The road beyond Péronne', days: 5, silver: 220, weather: 'drizzle', waves: [
        W('heralds', 'French riders on both flanks!', [['flankRider', 6, 1.2, 0, 'flank'], ['footman', 12, 0.8, 2]]),
        W('stakes', 'Cavalry down the road!', [['knight', 12, 0.8, 0], ['flankRider', 4, 1.5, 5, 'flank']]),
        W('archers-pay', 'Men-at-arms block the road ahead.', [['manAtArms', 12, 1.0, 0], ['crossbowman', 5, 1.2, 4]]),
      ] },
      { map: 'agincourt', name: 'Agincourt', silver: 260, weather: 'rain', waves: [
        W('mud', 'The French host advances.', [['knight', 8, 0.9, 0], ['manAtArms', 16, 0.8, 4]]),
        W('the-press', 'The main battle, packed tight.', [['manAtArms', 28, 0.6, 0], ['banner', 2, 5, 3]]),
        W('baggage-raid', 'The baggage is attacked!', [['manAtArms', 20, 0.7, 0], ['raider', 8, 0.7, 5, 'rear']]),
        W('ransom', 'The last of them come on.', [['manAtArms', 34, 0.55, 0], ['banner', 3, 5, 2], ['knight', 8, 1, 10]]),
      ] },
    ],
    outro: 'agincourt-end',
  },

  // ======== More ways to play ========
  poitiers: {
    name: 'Poitiers', subtitle: 'The Hedged Lane', year: '19 September 1356', pin: null,
    blurb: 'Lane defence. Three lanes between thick hedges. Archers in the hedges get height; stakes and billmen hold the lanes.',
    map: 'poitiers', side: 'english', hero: 'edward', weather: 'clear',
    units: ['archers', 'stakes', 'billmen', 'ditch'],
    doctrine: ['bodkins', 'fireArrows', 'spikedStakes', 'commandersVolley', 'baggageTrain'],
    start: { silver: 340, arrows: 1000, lives: 15 }, arrowsPerWave: 450,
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
        defences: [['archers', 2, 20], ['archers', 9, 20], ['stakes', 3, 19], ['stakes', 4, 19], ['stakes', 7, 19], ['stakes', 8, 19]] },
      { card: 'cavalry-wings', funds: 520, need: 8,
        defences: [['archers', 2, 20], ['archers', 9, 20], ['archers', 5, 22], ['stakes', 2, 18], ['stakes', 3, 18], ['stakes', 4, 18], ['stakes', 7, 18], ['stakes', 8, 18], ['stakes', 9, 18], ['billmen', 6, 21]] },
      { card: 'french-command', funds: 640, need: 10,
        defences: [['archers', 2, 19], ['archers', 9, 19], ['archers', 3, 22], ['archers', 8, 22], ['stakes', 2, 17], ['stakes', 3, 17], ['stakes', 4, 17], ['stakes', 5, 17], ['stakes', 6, 17], ['stakes', 7, 17], ['stakes', 8, 17], ['stakes', 9, 17], ['billmen', 5, 21], ['billmen', 6, 21]] },
    ],
    outro: 'ransom',
  },
  homildon: {
    name: 'Homildon Hill', subtitle: 'Shoot across the dale', year: '14 September 1402', pin: null,
    blurb: 'Scots come down a winding dale from the hill. Height on the slopes gives your archers range. There are no stakes: this fight was won by shooting, and the chronicles disagree on what the charge cost.',
    map: 'homildon', side: 'english', weather: 'overcast', adaptive: false,
    units: ['archers', 'billmen', 'cart', 'ditch'],
    doctrine: ['bodkins', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 230, arrows: 850, lives: 12 }, arrowsPerWave: 340,
    waves: [
      W('homildon-hill', 'The Scottish host stands on the hill.', [
        ['scotSpear', 18, 0.7, 0], ['scotArcher', 10, 1.0, 3],
      ], { hpMul: 1.15 }),
      W('homildon-dale', 'They come down into the dale.', [
        ['scotSpear', 22, 0.6, 0], ['scotsFoot', 12, 0.9, 4], ['scotArcher', 10, 0.9, 2],
      ], { hpMul: 1.2 }),
      W('homildon-scot-bows', 'Scottish archers shoot back across the slope.', [
        ['scotArcher', 16, 0.7, 0], ['scotSpear', 18, 0.65, 3],
      ], { hpMul: 1.25 }),
      W('homildon-charge', 'Horse come down the hill at the archers!', [
        ['knight', 14, 0.75, 0], ['scotSpear', 16, 0.65, 4], ['scotsFoot', 12, 0.85, 6],
      ], { hpMul: 1.3 }),
      W('homildon-douglas', 'Douglas’s men press the descent.', [
        ['scotsFoot', 24, 0.55, 0], ['banner', 2, 5, 6], ['knight', 10, 0.9, 8],
      ], { hpMul: 1.22 }),
      W('homildon-end', 'The last of them try the dale.', [
        ['scotsFoot', 24, 0.55, 0], ['scotSpear', 20, 0.5, 4], ['banner', 2, 5, 3], ['knight', 7, 0.95, 10],
      ], { bonus: 0, hpMul: 1.25 }),
    ],
    outro: 'homildon-end',
  },
  shrewsbury: {
    name: 'Shrewsbury', subtitle: 'Bows against bows', year: '21 July 1403', pin: null,
    blurb: 'A winding climb through pea-fields toward the rebel ridge. Cheshire archers shoot your companies. Place your own bows where they can answer, and keep billmen close: this is English against English.',
    map: 'shrewsbury', side: 'english', hero: 'princeHenry', weather: 'clear', adaptive: false,
    units: ['archers', 'billmen', 'cart', 'ditch'],
    doctrine: ['bodkins', 'rollingBarrage', 'commandersVolley', 'baggageTrain', 'mallets'],
    start: { silver: 400, arrows: 1600, lives: 22 }, arrowsPerWave: 600,
    waves: [
      W('shrewsbury-field', 'The rebel host holds the higher ground.', [
        ['cheshireArcher', 6, 1.1, 0], ['engBillman', 6, 1.1, 4],
      ], { light: 0.95 }),
      W('shrewsbury-peas', 'Men come on through the tangled peas.', [
        ['engBillman', 10, 0.9, 0], ['cheshireArcher', 6, 1.1, 2],
      ], { light: 0.9 }),
      W('shrewsbury-archery', 'Arrows come from both sides.', [
        ['cheshireArcher', 10, 0.85, 0], ['engManAtArms', 6, 1.2, 5],
      ], { light: 0.82 }),
      W('shrewsbury-prince', 'The press closes. Hold the companies.', [
        ['engManAtArms', 8, 1.0, 0], ['cheshireArcher', 6, 1.05, 3], ['engBillman', 5, 1.1, 6],
      ], { light: 0.72 }),
      W('shrewsbury-hotspur', 'Hotspur’s household rides for the banners!', [
        ['knight', 3, 1.2, 0], ['engManAtArms', 6, 1.05, 3], ['cheshireArcher', 4, 1.2, 6],
      ], { light: 0.62 }),
      W('shrewsbury-end', 'The last rebel companies come down the field.', [
        ['engManAtArms', 10, 0.9, 0], ['cheshireArcher', 6, 0.95, 2], ['banner', 1, 0, 5],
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
    start: { silver: 400, arrows: 1500, lives: 20 }, arrowsPerWave: 580,
    waves: [
      W('verneuil-plain', 'The allied host forms on the plain.', [
        ['scotSpear', 10, 1.0, 0], ['crossbowman', 4, 1.3, 4],
      ]),
      W('verneuil-archery', 'Scottish archers shoot against ours.', [
        ['scotArcher', 10, 0.9, 0], ['scotSpear', 10, 0.85, 3],
      ]),
      W('verneuil-stakes', 'Heavy horse come at the stakes!', [
        ['lombardHorse', 8, 0.85, 0], ['manAtArms', 8, 1.0, 5],
      ]),
      W('verneuil-lombards', 'Riders break for the baggage!', [
        ['lombardHorse', 8, 0.8, 0], ['flankRider', 4, 1.1, 2, 'rear'], ['raider', 6, 0.8, 6, 'rear'],
      ]),
      W('verneuil-scots', 'The Scottish foot come on in a mass.', [
        ['scotsFoot', 12, 0.85, 0], ['scotSpear', 10, 0.75, 3], ['banner', 1, 0, 6],
      ]),
      W('verneuil-end', 'The last allied ranks close.', [
        ['manAtArms', 10, 0.8, 0], ['scotsFoot', 6, 0.9, 2], ['banner', 1, 0, 4],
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
    start: { silver: 300, arrows: 1100, lives: 14 }, arrowsPerWave: 400,
    waves: [
      W('patay-march', 'Riders are already on the road.', [
        ['frenchVanguard', 6, 0.9, 0], ['footman', 8, 0.85, 3],
      ]),
      W('patay-stag', 'The shout has given the position away.', [
        ['frenchVanguard', 8, 0.8, 0], ['flankRider', 3, 1.2, 2, 'rear'], ['footman', 8, 0.8, 4],
      ]),
      W('patay-stakes', 'They charge before any stakes are in!', [
        ['frenchVanguard', 9, 0.75, 0], ['manAtArms', 8, 0.95, 4],
      ]),
      W('patay-charge', 'The vanguard does not wait.', [
        ['frenchVanguard', 10, 0.7, 0], ['flankRider', 4, 1.0, 2, 'rear'], ['footman', 8, 0.7, 5],
      ], { hpMul: 1.08 }),
      W('patay-talbot', 'More horse, and men-at-arms behind them.', [
        ['frenchVanguard', 10, 0.7, 0], ['manAtArms', 10, 0.85, 3], ['banner', 1, 0, 6],
      ], { hpMul: 1.1 }),
      W('patay-end', 'Hold what is left of the line.', [
        ['frenchVanguard', 10, 0.65, 0], ['manAtArms', 12, 0.75, 3], ['banner', 1, 0, 5],
      ], { bonus: 0, hpMul: 1.12 }),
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
