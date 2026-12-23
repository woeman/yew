// Things the player places. Everything here is data: add a unit, then add its id to a mode's `units` list.
//   cost      silver to place
//   place     'build' (needs a buildable tile) or 'walk' (any walkable tile, e.g. on a path)
//   solid     true = blocks everyone, { horse: true } = blocks only horses. Blocked enemies attack it.
//   pathCost  extra cost enemies' pathfinding gives this tile (per movement class or a number)
//   slow      speed multiplier for enemies passing through (per class)
//   men       how many figures are drawn; for archers it is also arrows per loose
//   attack    { kind: 'bow'|'melee', range, reload (s), arrow?, damage?, spread? }
//   sprite    image in assets/sprites/ (drawn `men` times in formation)
//   model     GLB for a future 3D renderer (from PR 1)
export const UNITS = {
  archers: {
    name: 'Archers', short: 'Archers', side: 'english', cost: 50, hp: 120, armour: 0.1,
    men: 6, solid: true, pathCost: 8, place: 'build', mobile: true, march: 1.3,
    attack: { kind: 'bow', range: 5.5, reload: 2.0, arrow: 'broadhead', spread: 0.55, vsHorse: 0.82 },
    arrowTypes: ['broadhead', 'bodkin', 'fire'],
    upgrades: ['draw', 'heavyBows', 'jacks', 'veteran', 'earthwork', 'daleVolley', 'longMark', 'spareStrings', 'stakeMallets'],
    tags: ['archers'], icon: 'bow',
    sprite: 'archer-back', model: 'assets/models/yew-model-archer.glb',
    blurb: 'A company of longbowmen. More men, more arrows: every man looses his own shaft.',
    card: 'longbow',
  },
  billmen: {
    name: 'Billmen', short: 'Billmen', side: 'english', cost: 60, hp: 240, armour: 0.35,
    men: 3, solid: true, pathCost: 14, place: 'build', mobile: true, march: 1.1,
    attack: { kind: 'melee', range: 1.3, reload: 1.0, damage: 14, pierce: 0.25 },
    upgrades: ['billDrill', 'jacks', 'bracedBills', 'visoredHelm'], tags: ['melee'], icon: 'bill',
    sprite: 'billman-back', model: 'assets/models/yew-model-billman.glb',
    blurb: 'Hold a gap. Enemies who walk into them must fight through.',
  },
  stakes: {
    name: 'Stakes', short: 'Stakes', side: 'english', cost: 10, hp: 70, armour: 0.2,
    men: 0, solid: { horse: true }, pathCost: { horse: 30, foot: 1.5 }, slow: { foot: 0.6 },
    impale: { damage: 40, self: 12 }, place: 'walk', upgrades: [], icon: 'stakes',
    sprite: 'stake-planted', model: 'assets/models/yew-model-stake.glb',
    blurb: 'Six feet of sharpened wood. Horses will not pass; men on foot are slowed.',
    card: 'stakes',
  },
  ditch: {
    name: 'Ditch', short: 'Ditch', side: 'english', cost: 15, hp: 0, men: 0, solid: false,
    pathCost: { horse: 3, foot: 1 }, slow: { foot: 0.65, horse: 0.45 }, place: 'walk', ground: true,
    upgrades: [], icon: 'ditch',
    blurb: 'A trench to trip horses and tire men. With pitch, fire arrows will set it alight.',
  },
  cart: {
    name: 'Arrow cart', short: 'Cart', side: 'english', cost: 70, hp: 80, armour: 0.1,
    men: 0, solid: true, pathCost: 6, place: 'build', produce: { arrows: 1.2 }, upgrades: [], icon: 'cart',
    blurb: 'Pages bring up fresh sheaves: a steady trickle of arrows during each wave.',
    card: 'arrow-supply',
  },
  // French garrison (Harfleur)
  crossbows: {
    name: 'Crossbowmen', short: 'Crossbows', side: 'french', cost: 55, hp: 80, armour: 0.3,
    men: 3, solid: true, pathCost: 8, place: 'build', mobile: true, march: 1.0,
    attack: { kind: 'bow', range: 5.2, reload: 3.4, arrow: 'bolt', spread: 0.3 },
    upgrades: ['crankDraw', 'pavise'], tags: ['archers'], icon: 'crossbow',
    sprite: 'knight-foot-back', tint: '#1d2f5c',
    blurb: 'Garrison crossbowmen. Fewer shots than a longbow, but each bolt hits hard.',
  },
  garrison: {
    name: 'Men-at-arms', short: 'Garrison', side: 'french', cost: 65, hp: 260, armour: 0.55,
    men: 2, solid: true, pathCost: 14, place: 'build', mobile: true, march: 0.9,
    attack: { kind: 'melee', range: 1.3, reload: 1.1, damage: 16, pierce: 0.3 },
    upgrades: ['billDrill'], tags: ['melee'], icon: 'helm', sprite: 'knight-foot-back',
    blurb: 'Armoured defenders to hold a breach or the gate.',
  },
  masons: {
    name: 'Masons', short: 'Masons', side: 'french', cost: 45, hp: 60, armour: 0.1,
    men: 2, solid: true, pathCost: 6, place: 'build', repair: { range: 1.6, rate: 9 },
    upgrades: [], icon: 'hammer', sprite: 'billman-back', tint: '#4a4030',
    blurb: 'Patch the walls with timber, earth and rubble, as Harfleur\'s defenders did at night.',
    card: 'harfleur-repairs',
  },
  // Auto-placed from the map (wall and gate tiles). Not buildable.
  wall: { name: 'Town wall', hidden: true, hp: 600, armour: 0.6, solid: true, pathCost: 22, men: 0, tags: ['wall'] },
  gate: { name: 'Gate', hidden: true, hp: 520, armour: 0.45, solid: true, pathCost: 10, men: 0, tags: ['wall'] },
};
