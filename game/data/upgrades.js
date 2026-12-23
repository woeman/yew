// Per-unit upgrades bought on the unit's panel. `effects` change that unit's stats:
//   'attack.reload': ['*', 0.8]  multiplies; ['+', 2] adds; ['=', x] sets.
export const UPGRADES = {
  draw: { name: 'Faster draw', max: 2, cost: [35, 60], effects: { 'attack.reload': ['*', 0.8] },
    blurb: 'Drill until loosing is one motion.' },
  heavyBows: { name: 'Heavier bows', max: 2, cost: [40, 70], effects: { 'attack.range': ['+', 0.6], 'attack.damageMul': ['*', 1.2] },
    blurb: 'Yew staves of higher draw weight: further and harder.' },
  jacks: { name: 'Padded jacks', max: 1, cost: [40], effects: { hp: ['*', 1.6], armour: ['+', 0.2] },
    blurb: 'Quilted coats of many layers. Turn bolts and blunt blades.', card: 'padded-jacks' },
  veteran: { name: 'Veteran company', max: 2, cost: [50, 80], effects: { men: ['+', 2], 'attack.spread': ['*', 0.75] },
    blurb: 'More men who have done this before. More arrows, tighter groups.' },
  earthwork: { name: 'Earthwork', max: 1, cost: [45], effects: { height: ['+', 1] },
    blurb: 'Throw up a bank of earth. Height gives range.' },
  billDrill: { name: 'Drilled ranks', max: 2, cost: [40, 70], effects: { 'attack.damage': ['*', 1.35], hp: ['*', 1.2] },
    blurb: 'Hook, pull, strike.' },
  crankDraw: { name: 'Cranequins', max: 1, cost: [50], effects: { 'attack.reload': ['*', 0.7] },
    blurb: 'Geared winders to span the crossbow faster.' },
  pavise: { name: 'Pavises', max: 1, cost: [40], effects: { armour: ['+', 0.25], hp: ['*', 1.3] },
    blurb: 'Tall shields to shoot from behind.' },
  daleVolley: { name: 'Shooting the dale', max: 1, cost: [40], effects: { 'attack.range': ['+', 0.5], 'attack.spread': ['*', 0.85] },
    blurb: 'Loose together across a slope, as the archers did below Homildon.' },
  longMark: { name: 'Mark the ridge', max: 1, cost: [45], effects: { 'attack.range': ['+', 0.7] },
    blurb: 'Pick the far lip of the field. Useful when the other side also has bows.' },
  bracedBills: { name: 'Braced bills', max: 1, cost: [40], effects: { armour: ['+', 0.15], hp: ['*', 1.25] },
    blurb: 'Set the bills to receive horse when there has been no time for stakes.' },
  spareStrings: { name: 'Spare bowstrings', max: 1, cost: [30], effects: { 'attack.reload': ['*', 0.9] },
    blurb: 'A wet or snapped string ends a company’s shooting. Carry a spare under the cap.' },
  visoredHelm: { name: 'Visored helms', max: 1, cost: [45], effects: { armour: ['+', 0.18], hp: ['*', 1.15] },
    blurb: 'A closed helm for men who must walk into another English arrow storm.' },
  stakeMallets: { name: 'Stake mallets', max: 1, cost: [35], effects: { 'attack.reload': ['*', 0.92], men: ['+', 1] },
    blurb: 'Drive stakes faster, then take up the bow. One more man to the company.' },
};

// Company drill. Archers take three ranks, then one of two final forms.
// Billmen take two ranks, then one of two final forms.
// `effects` change the company's stats. `field` changes how it fights, not only a number.
export const DRILL = {
  archers: {
    ranks: [
      { name: 'Rank I · Sheaf drill', cost: 30, effects: { men: ['+', 1], 'attack.reload': ['*', 0.94] },
        look: 'One more bow in the rank, and a slightly quicker nock.',
        field: 'Seven shafts a loose instead of six. Reload 2.0 s becomes 1.88 s.' },
      { name: 'Rank II · War bows', cost: 45, effects: { 'attack.range': ['+', 0.35], 'attack.damageMul': ['*', 1.08] },
        look: 'Longer staves. The company stands a little deeper.',
        field: 'Range +0.35 tiles. Each shaft hits 8% harder.' },
      { name: 'Rank III · Livery', cost: 60, effects: { hp: ['*', 1.18], armour: ['+', 0.06], 'attack.spread': ['*', 0.9] },
        look: 'A shared livery coat. The men stand closer.',
        field: 'The company is harder to break. Arrows group 10% tighter.' },
    ],
    forms: {
      heavy: { name: 'Heavy bows', cost: 80, effects: { 'attack.range': ['+', 0.5], 'attack.reload': ['*', 1.18], 'attack.damageMul': ['*', 1.12] },
        look: 'Thick yew staves, slower to the ear.',
        field: 'Slower loose, longer reach. Plate takes 28% more from each shaft, and armour counts for less. Horses take no extra hurt.',
        vsArmour: 1.28, pierce: 0.12, vsHorse: 0.92 },
      quick: { name: 'Quick bows', cost: 80, effects: { 'attack.reload': ['*', 0.72], 'attack.spread': ['*', 1.12], men: ['+', 1] },
        look: 'Lighter staves and a shorter coat, so the rank can loose again sooner.',
        field: 'Reload falls by about a quarter. Horses take 30% more and are more likely to break. Plate takes 12% less.',
        vsHorse: 1.3, vsArmour: 0.88, horseShock: 0.08 },
    },
  },
  billmen: {
    ranks: [
      { name: 'Rank I · Close order', cost: 35, effects: { hp: ['*', 1.15], 'attack.damage': ['*', 1.12] },
        look: 'The bills dress into a tighter rank.',
        field: 'More health, and each blow hits 12% harder.' },
      { name: 'Rank II · Mail scraps', cost: 50, effects: { armour: ['+', 0.08], hp: ['*', 1.1] },
        look: 'Odd pieces of mail over the jack.',
        field: 'Blows that land do less. The company holds longer.' },
    ],
    forms: {
      braced: { name: 'Braced bills', cost: 70, effects: { armour: ['+', 0.1], 'attack.reload': ['*', 1.08] },
        look: 'Bills set low, butts in the mud, to receive a horse.',
        field: 'A charge does 40% less to this company. Horses take 25% more from the bill. Foot take no extra.',
        vsHorse: 1.25, chargeMul: 0.6 },
      hooked: { name: 'Hooked bills', cost: 70, effects: { 'attack.damage': ['*', 1.18], 'attack.reload': ['*', 0.9] },
        look: 'The hook is kept bright, for pulling a man out of the press.',
        field: 'Men on foot take 22% more and are easier to break. Horses take no extra.',
        vsFoot: 1.22, footShock: 0.06 },
    },
  },
};

// Doctrine: army-wide changes bought at the Council of War between waves.
// `unitEffects` apply to every unit of that id; `flags` switch on rules the engine checks.
export const DOCTRINE = {
  bodkins: { name: 'Bodkin points', cost: 60, flags: ['bodkins'], side: 'english',
    blurb: 'Issue bodkins. Archers can switch to armour-piercing heads.', card: 'bodkins' },
  fireArrows: { name: 'Fire arrows', cost: 70, flags: ['fireArrows'], side: 'english',
    blurb: 'Braziers and pitch. Archers can loose fire arrows.' },
  spikedStakes: { name: 'Hardened stakes', cost: 50, unitEffects: { stakes: { 'impale.damage': ['*', 2], hp: ['*', 1.5] } }, side: 'english',
    blurb: 'Fire-harden the points and drive them deeper.' },
  pitchDitches: { name: 'Pitch ditches', cost: 50, flags: ['pitch'], side: 'english',
    blurb: 'Ditches are lined with pitch. A fire arrow sets them burning.' },
  rollingBarrage: { name: 'Rolling barrage', cost: 80, flags: ['rolling'],
    blurb: 'The volley walks toward the enemy line instead of falling in one place.' },
  commandersVolley: { name: 'Commander\'s volley', cost: 60, flags: ['bigVolley'],
    blurb: 'Volleys loose three arrows a man and recharge faster.' },
  baggageTrain: { name: 'Baggage train', cost: 50, flags: ['baggage'],
    blurb: 'More arrows come up after each wave.' },
  mallets: { name: 'Lead mallets', cost: 40, unitEffects: { archers: { meleeDamage: ['+', 8] } }, side: 'english',
    blurb: 'Archers who run out of arrows fight with mallets and knives.' },
  stoneShot: { name: 'Stockpiled stones', cost: 50, unitEffects: { wall: { hp: ['*', 1.3] }, gate: { hp: ['*', 1.3] } }, side: 'french',
    blurb: 'Brace the walls with timber and earth.' },
};
