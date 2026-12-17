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
