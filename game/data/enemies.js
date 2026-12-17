// Everything that walks toward your line.
//   move      'foot' or 'horse' (separate pathfinding; stakes block horses)
//   speed     tiles per second
//   armour    0..0.9, reduced by arrow pierce; halved when bogged in mud
//   mudSens   how much mud slows them (heavy plate sinks)
//   weight    how fast they churn the ground into mud
//   behaviour 'advance' (go for your line), 'hunt' (go for your nearest unit), 'sap' (go for walls)
//   ranged    stops to shoot at units in range
//   leak      lives lost if they reach your line
//   sprite    image in assets/sprites/; tint is a fallback colour
export const ENEMIES = {
  // ---- French, 1346-1415 ----
  footman: {
    name: 'Foot soldier', side: 'french', hp: 34, armour: 0.15, speed: 1.0, move: 'foot',
    mudSens: 0.7, weight: 1, leak: 1, bounty: 4, size: 0.24, tags: ['unarmoured'], morale: 0.75,
    melee: { damage: 5, reload: 1 }, sprite: 'billman-front', tint: '#2c3f73', scale: 0.85,
  },
  crossbowman: {
    name: 'Crossbowman', side: 'french', hp: 30, armour: 0.15, speed: 0.95, move: 'foot',
    mudSens: 0.7, weight: 1, leak: 1, bounty: 6, size: 0.24, tags: ['unarmoured'],
    ranged: { range: 5.8, reload: 3.5, arrow: 'bolt', damageMul: 0.4, shots: 6 }, pavise: 0.3,
    melee: { damage: 4, reload: 1 }, sprite: 'billman-front', tint: '#6b2a2a', scale: 0.85,
    card: 'crossbow',
  },
  genoese: {
    name: 'Genoese crossbowman', side: 'french', hp: 34, armour: 0.2, speed: 0.9, move: 'foot',
    mudSens: 0.7, weight: 1, leak: 1, bounty: 7, size: 0.24, tags: ['unarmoured'],
    ranged: { range: 5.9, reload: 3.3, arrow: 'bolt', damageMul: 0.4, shots: 6 }, pavise: 0,
    melee: { damage: 4, reload: 1 }, sprite: 'billman-front', tint: '#a33', scale: 0.85, card: 'genoese',
  },
  manAtArms: {
    name: 'Man-at-arms', side: 'french', hp: 110, armour: 0.55, speed: 0.62, move: 'foot',
    mudSens: 1.5, weight: 3, heavy: true, leak: 2, bounty: 12, size: 0.27, tags: ['armoured'], ransom: 20, morale: 1.1,
    melee: { damage: 16, reload: 1.2 }, sprite: 'knight-foot-front', model: 'assets/models/yew-model-knight-foot.glb',
  },
  knight: {
    name: 'Mounted knight', side: 'french', hp: 140, armour: 0.45, speed: 1.9, move: 'horse',
    mudSens: 1.7, weight: 5, heavy: true, leak: 2, bounty: 16, size: 0.36, tags: ['horse', 'armoured'], ransom: 35, morale: 1.2,
    charge: { damage: 55 }, melee: { damage: 18, reload: 1.1 },
    sprite: 'knight-mounted-front', model: 'assets/models/yew-model-knight-mounted.glb', scale: 1.15,
  },
  flankRider: {
    name: 'Flanking horse', side: 'french', hp: 100, armour: 0.35, speed: 2.1, move: 'horse',
    behaviour: 'hunt', mudSens: 1.5, weight: 4, leak: 1, bounty: 14, size: 0.34, tags: ['horse'],
    charge: { damage: 50 }, melee: { damage: 14, reload: 1 },
    sprite: 'knight-mounted-front', scale: 1.05, card: 'cavalry-wings',
  },
  raider: {
    name: 'Baggage raider', side: 'french', hp: 45, armour: 0.2, speed: 1.4, move: 'foot',
    behaviour: 'hunt', mudSens: 0.7, weight: 1, leak: 1, bounty: 8, size: 0.25, tags: ['unarmoured'],
    melee: { damage: 8, reload: 0.9 }, sprite: 'billman-front', tint: '#3b3b55', scale: 0.85, card: 'baggage-raid',
  },
  banner: {
    name: 'Banner lord', side: 'french', hp: 220, armour: 0.6, speed: 0.55, move: 'foot',
    mudSens: 1.4, weight: 3, heavy: true, leak: 3, bounty: 40, size: 0.3, tags: ['armoured'], ransom: 100, morale: 1.6, steady: true,
    aura: { radius: 2.2, speed: 1.25 }, melee: { damage: 20, reload: 1.2 },
    sprite: 'knight-foot-front', flag: true,
  },
  // ---- English, for the Harfleur siege (you hold the walls) ----
  engArcher: {
    name: 'English archer', side: 'english', hp: 34, armour: 0.12, speed: 0.95, move: 'foot',
    mudSens: 0.7, weight: 1, leak: 1, bounty: 6, size: 0.24, tags: ['unarmoured'],
    ranged: { range: 5.2, reload: 2.4, arrow: 'broadhead', damageMul: 0.6 }, melee: { damage: 5, reload: 1 },
    sprite: 'archer-front',
  },
  engBillman: {
    name: 'English billman', side: 'english', hp: 70, armour: 0.3, speed: 0.85, move: 'foot',
    mudSens: 0.9, weight: 2, leak: 1, bounty: 8, size: 0.25, tags: [],
    melee: { damage: 12, reload: 1 }, sprite: 'billman-front',
  },
  engManAtArms: {
    name: 'English man-at-arms', side: 'english', hp: 120, armour: 0.55, speed: 0.65, move: 'foot',
    mudSens: 1.3, weight: 3, heavy: true, leak: 2, bounty: 14, size: 0.27, tags: ['armoured'], ransom: 20,
    melee: { damage: 18, reload: 1.2 }, sprite: 'knight-foot-front', tint: '#8a1f1f',
  },
  miner: {
    name: 'Miner', side: 'english', hp: 60, armour: 0.2, speed: 0.8, move: 'foot', behaviour: 'sap',
    mudSens: 0.8, weight: 1, leak: 1, bounty: 10, size: 0.24, tags: ['unarmoured'],
    melee: { damage: 22, reload: 1, vs: { wall: 2.5 } }, sprite: 'billman-front', tint: '#4b3a2a', scale: 0.85,
  },
};
