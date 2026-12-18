// Yew • Agincourt, 25 October 1415. Every number the battle uses lives here.
// Units are metres and seconds. The English line stands at z = 0 and the
// French start at z = -depth. Positive x is the English right.

export const ARROWHEADS = {
  // Chance that one hit wounds, by what it strikes. Plate depends on range.
  broadhead: { horseFlank: .85, horseFront: .30, plateFar: .01, plateNear: .03, mail: .25, jack: .50 },
  bodkin:    { horseFlank: .60, horseFront: .40, plateFar: .03, plateNear: .10, mail: .45, jack: .45 },
};

export const ARCHERY = {
  maxRange: 220, nearRange: 60, farRange: 120,
  interval: { atWill: 6, rapid: 4 },          // seconds between shots, per man
  stamina: { max: 30, cost: { atWill: 1, rapid: 2, volley: 3 }, tiredBelow: 10, tiredRate: .7, tiredSpread: 1.4, recoverPerSec: 1 / 3 },
  volleyRecover: 8,
  flightTime: r => .71 + .0214 * r,            // 2 s at 60 m, 5 s at 200 m
  zoneDepth: r => 8 + .06 * r,                 // beaten zone, full length along the shot
  zoneWidth: (front, r) => front + .03 * r,    // full width across it
  aimedDepth: r => 3 + .045 * r,               // loosing at will: each man aims at a man
  aimedWidth: r => 2 + .02 * r,
  targetArea: { horse: 2.0, man: .5 },
  riderShare: .3,                              // share of hits on a mounted man that strike the rider
  suppressRadius: 2, suppressPerArrow: .02, suppressDecay: .08, // decay per second
  drift: .35,                                  // sideways push, m/s per unit of suppression
};

export const SOIL = {
  cell: 2,
  mudAt: .4, deepAt: .8, softAt: .2,
  churn: { horse: .08, plate: .03, light: .012 },  // wetness added per crossing of a cell
  rainPerSec: { dry: 0, drizzle: .00005, heavy: .00015 },
  speed: { horse: [1, .9, .75, .5], plate: [1, .9, .7, .45], light: [1, .95, .9, .75] },
  stamina: [.12, .17, .25, .4],                    // stamina per metre for men in plate
};

export const CAVALRY = {
  gaits: [2, 4, 8, 12], gaitTime: 3,               // seconds per step up on firm ground
  cohesionLossPerRider: .06, cohesionLossPerSwerve: .03, breakAt: .5,
  stumble: { gallop: .3, trot: .1 },
  boltChance: .4, boltTime: 4, horseWounds: 2,
  stakeSpeed: 8, stakeHits: 2, refuseTime: [2, 4],
  contactKills: 1.5, contactShock: .05, contactPush: 4,
  thrownStand: 3, thrownStamina: 25,
};

export const MELEE = {
  interval: 2, crowdDensity: 1.2, crowdDrain: 1, chargeUnlock: 40,
  staminaFloor: .33,
};

export const MORALE = {
  routAt: .2, deathShock: .07, deathRadius: 6, hitShock: .012, impaleShock: .08, impaleRadius: 15,
  bannerRally: .06, bannerRadius: 10, boggedPerSec: .02, divisionBroken: .1,
  waverAt: .4, breakAt: .12, waverRate: .67, standardRally: .12, standardRadius: 30, restRally: .03,
  casualtyToMorale: .9, armyBreakAt: .25,
  surrender: { radius: 25, staminaBelow: 30, chance: .25 },
};

// French soldiers. armour: what an arrow meets. guard: how much melee damage armour stops.
export const FRENCH = {
  mountedMaa: { name: 'Mounted men-at-arms', mounted: true, armour: 'plate', barding: 'front', wounds: 3, skill: .2, guard: .7, weight: 'plate', ransom: 40, gallop: 12 },
  varlet:     { name: 'Varlets and squires', mounted: true, armour: 'jack', barding: 'none', wounds: 2, skill: .12, guard: .2, weight: 'light', ransom: 5, gallop: 11 },
  footMaa:    { name: 'Dismounted men-at-arms', mounted: false, armour: 'plate', wounds: 3, skill: .2, guard: .7, weight: 'plate', walk: 1.5, ransom: 30 },
  banner:     { name: 'Banner lord', mounted: false, armour: 'plate', wounds: 4, skill: .25, guard: .75, weight: 'plate', walk: 1.5, ransom: 150, rally: true },
  crossbow:   { name: 'Crossbowmen', mounted: false, armour: 'jack', wounds: 2, skill: .1, guard: .25, weight: 'light', walk: 1.4, ransom: 2,
                shoot: { range: 150, reload: 6, killChance: .03 } },
  archer:     { name: 'French archers', mounted: false, armour: 'jack', wounds: 2, skill: .1, guard: .15, weight: 'light', walk: 1.4, ransom: 2,
                shoot: { range: 170, reload: 7, killChance: .03 } },
  raider:     { name: 'Baggage raiders', mounted: false, armour: 'jack', wounds: 2, skill: .15, guard: .15, weight: 'light', walk: 2, ransom: 0, raid: true },
  thrown:     { name: 'Unhorsed man-at-arms', mounted: false, armour: 'plate', wounds: 3, skill: .2, guard: .7, weight: 'plate', walk: 1.3, ransom: 40 },
};

// English pieces. Men fight in two ranks, about 0.9 m a man along the front.
export const ENGLISH = {
  archers:   { name: 'Archer company', men: 20, cost: 60, skill: .2, guard: .15, arrows: 48, spacing: .9, ranks: 2, stakesPerMan: 1 },
  menAtArms: { name: 'Men-at-arms', men: 12, cost: 90, skill: .25, guard: .7, spacing: .9, ranks: 2 },
  cart:      { name: 'Arrow cart', arrows: 2000, pages: 4, cost: 50 },
  page:      { speed: 5, bundle: 96, callBelow: .3, gather: .25 },
  standard:  { wounds: 8, guard: .7, household: 10 },
};

export const AGINCOURT = {
  id: 'agincourt', name: 'Agincourt', date: '25 October 1415',
  field: { depth: 260, behind: 70, halfWidthNear: 62, halfWidthFar: 80, wetBase: .28, wetNoise: .18, centreWet: .12 },
  weather: ['drizzle', 'drizzle', 'heavy', 'heavy', 'heavy'],
  // A good default deployment, also used by tests. x is the company centre.
  army: [
    { unit: 'archers', x: -54, z: -3, face: -.28 }, { unit: 'archers', x: -38, z: -1, face: -.18 }, { unit: 'archers', x: -21, z: 1, face: -.08 },
    { unit: 'menAtArms', x: -9, z: 0 }, { unit: 'archers', x: 0, z: 2 }, { unit: 'menAtArms', x: 9, z: 0 },
    { unit: 'archers', x: 21, z: 1, face: .08 }, { unit: 'archers', x: 38, z: -1, face: .18 }, { unit: 'archers', x: 54, z: -3, face: .28 },
  ],
  carts: [{ x: -30, z: 30 }, { x: 30, z: 30 }],
  standard: { x: 0, z: 16 },
  baggage: { x: 0, z: 55 },
  stakeGap: 5,
  deploy: { pool: { archers: 7, menAtArms: 2, cart: 2 }, zone: [-40, 60], stakeZone: [-60, 5], gap: 1.5, stakeSpacing: 1.1 },                       // stakes stand this far in front of each archer company
  waves: [
    { name: 'The provocation', herald: 'Crossbowmen and archers come forward to shoot. Their arrows cannot do much at long range, and neither can ours.',
      groups: [{ type: 'crossbow', count: 30, x: -10, delay: 0, start: 220 }, { type: 'archer', count: 20, x: 15, delay: 4, start: 230 }] },
    { name: 'The wing charges', herald: 'Two groups of mounted men-at-arms, one on each wing. They mean to ride down the archers.',
      groups: [{ type: 'mountedMaa', count: 24, x: -45, delay: 0, aim: 'left' }, { type: 'mountedMaa', count: 24, x: 45, delay: 3, aim: 'right' }] },
    { name: 'The vanguard on foot', herald: 'The vanguard comes on foot, in full plate, through the mud. Arrows will not stop them. Wear them out.',
      groups: [{ type: 'footMaa', count: 117, x: 0, delay: 0, aim: 'centre', start: 210 }, { type: 'banner', count: 3, x: 0, delay: 0, attach: 0 }] },
    { name: 'The main battle', herald: 'The second division follows on foot. Riders are reported behind our line, near the baggage.',
      groups: [{ type: 'footMaa', count: 98, x: 0, delay: 0, aim: 'centre', start: 210 }, { type: 'banner', count: 2, x: 0, delay: 0, attach: 0 },
               { type: 'raider', count: 15, x: 0, delay: 60, rear: true }] },
    { name: 'The rearguard', herald: 'The last of the French: squires and servants on horseback, and every man who has rallied.',
      groups: [{ type: 'varlet', count: 30, x: -25, delay: 0, aim: 'centre' }, { type: 'varlet', count: 30, x: 25, delay: 2, aim: 'centre' }] },
  ],
};
