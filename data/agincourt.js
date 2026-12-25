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
  churn: { horse: .03, plate: .008, light: .003 },  // wetness added per crossing of a cell
  rainPerSec: { dry: 0, drizzle: .00005, heavy: .00015 },
  speed: { horse: [1, .9, .75, .5], plate: [1, .9, .7, .45], light: [1, .95, .9, .75] },
  stamina: [.18, .26, .38, .6],                    // stamina per metre for men in plate
  slog: .45,                                       // stamina already spent per metre of track a late-entering column skipped
};

export const CAVALRY = {
  gaits: [2, 4, 8, 12], gaitTime: 3,               // seconds per step up on firm ground
  cohesionLossPerRider: .06, cohesionLossPerSwerve: .03, breakAt: .5,
  stumble: { gallop: .3, trot: .1 },
  boltChance: .4, boltTime: 4, horseWounds: 2,
  stakeSpeed: 8, stakeHits: 2, refuseTime: [2, 4],
  contactKills: 1.5, contactShock: .05, contactPush: 4,
  thrownStand: 3, thrownStamina: 25, thrownWalkBack: 60,           // unhorsed further out than this go back
};

export const MELEE = {
  interval: .75, crowdDensity: 1.2, crowdDrain: 1.4, chargeUnlock: 40,
  staminaFloor: .33,
  // Archers who leave the line against men in plate who can still breathe: past `from` stamina, over `over` more,
  // the knight strikes harder and is harder to pull down.
  breath: { from: 22, over: 14, hits: 3, saves: .75 },
};

export const MORALE = {
  routAt: .2, deathShock: .07, deathRadius: 6, hitShock: .012, impaleShock: .08, impaleRadius: 15,
  bannerRally: .06, bannerRadius: 10, boggedPerSec: .02, divisionBroken: .1,
  waverAt: .4, breakAt: .12, waverRate: .67, standardRally: .12, standardRadius: 30, restRally: .03,
  casualtyToMorale: .9, armyBreakAt: .25,
  surrender: { radius: 25, staminaBelow: 30, chance: .25 },
  few: { men: 2, share: .07, after: 5, chance: .5 },   // the last handful of a wave turn back after this many seconds
  spent: { stamina: 6, chance: .12 },   // per second, for a spent man in plate floundering out of the fight
  raidLoot: 12,                       // seconds a baggage raider plunders before he makes off
};

// French soldiers. armour: what an arrow meets. guard: how much melee damage armour stops.
export const FRENCH = {
  mountedMaa: { name: 'Mounted men-at-arms', one: 'Mounted man-at-arms', mounted: true, armour: 'plate', barding: 'front', wounds: 3, skill: .2, guard: .7, weight: 'plate', ransom: 40, gallop: 12 },
  varlet:     { name: 'Varlets and squires', one: 'Squire', mounted: true, armour: 'jack', barding: 'none', wounds: 2, skill: .12, guard: .2, weight: 'light', ransom: 5, gallop: 11 },
  footMaa:    { name: 'Dismounted men-at-arms', one: 'Man-at-arms', mounted: false, armour: 'plate', wounds: 3, skill: .2, guard: .7, weight: 'plate', walk: 2.2, ransom: 30 },
  banner:     { name: 'Banner lord', one: 'Banner lord', mounted: false, armour: 'plate', wounds: 4, skill: .25, guard: .75, weight: 'plate', walk: 2.2, ransom: 150, rally: true },
  crossbow:   { name: 'Crossbowmen', one: 'Crossbowman', mounted: false, armour: 'jack', wounds: 2, skill: .1, guard: .25, weight: 'light', walk: 1.8, ransom: 2,
                shoot: { range: 125, reload: 6, killChance: .03, shots: 6 } },
  genoese:    { name: 'Genoese crossbowmen', one: 'Genoese crossbowman', mounted: false, armour: 'mail', wounds: 2, skill: .12, guard: .3, weight: 'light', walk: 1.9, ransom: 3,
                shoot: { range: 120, reload: 7, killChance: .025, shots: 5 } },
  archer:     { name: 'French archers', one: 'French archer', mounted: false, armour: 'jack', wounds: 2, skill: .1, guard: .15, weight: 'light', walk: 1.8, ransom: 2,
                shoot: { range: 145, reload: 7, killChance: .03, shots: 6 } },
  raider:     { name: 'Baggage raiders', one: 'Raider', mounted: false, armour: 'jack', wounds: 2, skill: .15, guard: .15, weight: 'light', walk: 2, ransom: 0, raid: true },
  torch:      { name: 'Men with fire', one: 'Man with fire', mounted: false, armour: 'jack', wounds: 2, skill: .14, guard: .2, weight: 'light', walk: 2.4, ransom: 4, burner: true },
  thrown:     { name: 'Unhorsed man-at-arms', one: 'Unhorsed man-at-arms', mounted: false, armour: 'plate', wounds: 3, skill: .2, guard: .7, weight: 'plate', walk: 1.3, ransom: 40 },
  risen:      { name: 'Risen prisoners', one: 'Risen prisoner', mounted: false, armour: 'mail', wounds: 2, skill: .15, guard: .35, weight: 'light', walk: 2, ransom: 0 },
  coutilier:  { name: 'Coutiliers', one: 'Coutilier', mounted: false, armour: 'jack', wounds: 2, skill: .14, guard: .2, weight: 'light', walk: 2.6, ransom: 4 },
  pavisier:   { name: 'Pavise-bearers', one: 'Pavise-bearer', mounted: false, armour: 'jack', pavise: .25, wounds: 2, skill: .12, guard: .35, weight: 'light', walk: 1.5, ransom: 6 },
};

// Ranks an archer company can buy between waves. Rank 3 is a choice of two.
export const RANKS = {
  archer:  { name: 'Archers', interval: 1, pen: 1, quiver: 48, skill: .2, range: 220 },
  yeoman:  { name: 'Yeomen', cost: 60, from: 'archer', interval: .85, pen: 1.2, quiver: 60, skill: .25, range: 230,
             blurb: 'A sixth faster, hit harder, and carry 12 more arrows each. Lasts for good.' },
  warbow:  { name: 'Heavy bowmen', cost: 120, from: 'yeoman', interval: .95, pen: 1.9, quiver: 60, skill: .25, range: 250,
             blurb: 'Best against plate: punch through mail and poorer armour up close. A little slower than yeomen.' },
  quick:   { name: 'Quick bowmen', cost: 120, from: 'yeoman', interval: .6, pen: 1.15, quiver: 72, skill: .25, range: 220,
             blurb: 'Best against horses and light men: nearly twice as fast as plain archers.' },
};

// What campaigning makes of a company, by battles come through and Frenchmen brought down.
// interval: time between shots. nerve: how hard its losses shake it.
export const SEASONS = [
  { name: 'Untried', at: 0, interval: 1, nerve: 1 },
  { name: 'Steady', at: 1, interval: .96, nerve: .9 },
  { name: 'Seasoned', at: 3, interval: .92, nerve: .8 },
  { name: 'Veteran', at: 5, interval: .87, nerve: .65 },
];

// The men who lead each attack, marked for the player's own bow (sim/battle.js, callLeader).
export const LEADERS = {
  from: 165, tooClose: 28,     // marked between these distances from the line, in metres
  extraWounds: 1, household: .15,   // his own wounds, and the share of volley arrows that get through to him
  shock: .3, cohesion: .2,     // what his men lose when the player brings him down
  near: 9, far: .3,            // those within this many metres see him fall; the rest feel only this share of it
  bounty: 25, cheer: .06,      // crowns for him; heart your company takes from each man you bring down
};

// Crowns: ransom and plunder pay for the army between waves.
export const ECONOMY = {
  start: 120, perKill: .08, perCapture: .12, waveBonus: 35, earlyBonus: 25, minKill: 1,
  shop: {
    arrows:    { name: 'Sheaves of arrows', cost: 40, arrows: 1000, blurb: '1,000 arrows into the carts.' },
    stakes:    { name: 'Stakes', cost: 30, stakes: 30, blurb: '30 more stakes to plant.' },
    archers:   { name: 'Archer company', cost: 150, blurb: 'A fresh company of 20 archers to place.' },
    reinforce: { name: 'Fill the ranks', cost: 5, blurb: 'Replace fallen men, per man.' },
  },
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
  id: 'agincourt', name: 'Agincourt', title: 'Field of Stakes', date: '25 October 1415', place: 'between the woods',
  hint: 'The French will come down the three tracks marked with arrows.',
  won: 'On the real day the English lost a few hundred men at most. The French lost several thousand, among them the dukes of Alençon, Bar and Brabant.',
  field: { depth: 260, behind: 70, halfWidthNear: 62, halfWidthFar: 80, wetBase: .28, wetNoise: .18, centreWet: .12 },
  weather: ['drizzle', 'drizzle', 'heavy', 'heavy', 'heavy', 'heavy'],
  // A good default deployment, also used by tests. x is the company centre.
  army: [
    { unit: 'archers', x: -54, z: -3, face: -.28 }, { unit: 'archers', x: -38, z: -1, face: -.18 }, { unit: 'archers', x: -21, z: 1, face: -.08 },
    { unit: 'menAtArms', x: -9, z: 0 }, { unit: 'archers', x: 0, z: 2 }, { unit: 'menAtArms', x: 9, z: 0 },
    { unit: 'archers', x: 21, z: 1, face: .08 }, { unit: 'archers', x: 38, z: -1, face: .18 }, { unit: 'archers', x: 54, z: -3, face: .28 },
  ],
  carts: [{ x: -30, z: 30 }, { x: 30, z: 30 }],
  standard: { x: 0, z: 16, label: 'The royal standard and the king\'s household', fell: 'The royal standard has fallen.' },
  baggage: { x: 0, z: 55 },
  contactKills: 2.2,                // picked riders on the best horses: a charge that gets past the stakes goes deep
  mud: true,                        // the breath of men in plate is shown as they cross it (sim/choices.js, press)
  stakeGap: 5,
  deploy: { pool: { archers: 7, menAtArms: 2, cart: 2 }, zone: [-40, 60], stakeZone: [-60, 5], gap: 1.5, stakeSpacing: 1.1 },                       // stakes stand this far in front of each archer company
  // The French come down three winding tracks of firmer ground. Either side the ploughland
  // is flooded and deep; men pushed off a track by the arrows flounder in it.
  routes: {
    centre: { width: 16, points: [[0, -165], [-26, -149], [-36, -130], [-12, -112], [24, -100], [34, -84], [14, -68], [-4, -54], [0, -38]] },
    left:   { width: 12, points: [[-52, -165], [-62, -144], [-40, -127], [-58, -105], [-46, -85], [-60, -67], [-50, -40]] },
    right:  { width: 12, points: [[52, -165], [42, -146], [62, -126], [44, -105], [60, -86], [46, -68], [52, -40]] },
  },
  // Six waves, one for each stage of the day. Each is kept small and enters partway down its
  // track (`from`, metres along it), so the whole battle runs 8 to 12 minutes at normal speed.
  // The French still cross open ploughland under the arrows: where they enter, the foot are
  // about 100 m from our line or more, beyond the range at which plate is worth shooting, and
  // men in plate who enter further down have already spent stamina getting there (SOIL.slog).
  waves: [
    { name: 'The provocation', history: 'From the chronicles: for hours that morning neither army moved. Then Henry ordered the line forward into bowshot to provoke the French. The archers probably carried at least some of their stakes with them, though one chronicler says they left them behind.', herald: 'Crossbowmen and archers come down the middle track to shoot at us, and lightly armed coutiliers with long knives run down both side tracks. Their arrows do little at long range, and neither do ours. Broadheads cut down men without armour.',
      leaders: [{ type: 'crossbow', name: 'Captain of crossbows', why: 'Drop him and his men lose heart.' }],
      groups: [{ type: 'crossbow', count: 26, route: 'centre', from: 52, delay: 0 }, { type: 'archer', count: 20, route: 'centre', from: 52, delay: 5 },
               { type: 'coutilier', count: 22, route: 'left', from: 40, delay: 6 }, { type: 'coutilier', count: 22, route: 'right', from: 40, delay: 9 }] },
    { name: 'The wing charges', history: 'From the chronicles: on the march from Harfleur, Henry heard that the French meant to ride down his archers with horsemen. He ordered every archer to cut a stake about six feet long, sharpened at both ends.', herald: 'Mounted men-at-arms on both wings. They mean to ride down the archers. Trust the stakes.',
      leaders: [{ type: 'mountedMaa', route: 'left', name: 'Lead rider', why: 'Drop him and the charge falters.' }, { type: 'mountedMaa', route: 'right', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'mountedMaa', count: 22, route: 'left', delay: 0, aim: 'left' }, { type: 'mountedMaa', count: 22, route: 'right', delay: 3, aim: 'right' }] },
    { name: 'The vanguard on foot', history: 'From the chronicles: rain had fallen for most of the night on newly sown ploughland. The French men-at-arms walked to the English line through mud their own horses had churned, and arrived exhausted.', herald: 'The vanguard comes on foot, in full plate, through the mud. Arrows will not stop them. Wear them out, then charge.',
      leaders: [{ type: 'banner', name: 'Banner lord', why: 'While his banner flies, his men will not break.' }, { type: 'banner', name: 'Banner lord', why: 'Another lord takes up the advance.' }],
      groups: [{ type: 'footMaa', count: 80, route: 'centre', from: 95, delay: 0, aim: 'centre' }, { type: 'banner', count: 3, delay: 0, attach: 0 },
               { type: 'coutilier', count: 22, route: 'right', from: 30, delay: 8 }] },
    { name: 'Riders behind the line', history: "From the chronicles: local lords, among them Isambard d'Azincourt, led a raid on the English baggage and carried off royal treasures. The king’s chaplain, who was with the baggage, says it came as the fighting began.", herald: 'Horsemen on the left, and men-at-arms down the centre. Riders are reported behind us, near the baggage.',
      leaders: [{ type: 'mountedMaa', route: 'left', name: 'Lead rider', why: 'Drop him and the charge falters.' }, { type: 'banner', name: 'Banner lord', why: 'While his banner flies, his men will not break.' }],
      groups: [{ type: 'mountedMaa', count: 18, route: 'left', delay: 0, aim: 'left' }, { type: 'footMaa', count: 62, route: 'centre', from: 124, delay: 5, aim: 'centre' },
               { type: 'banner', count: 2, delay: 5, attach: 0 }, { type: 'raider', count: 14, delay: 20, rear: true }] },
    { name: 'The main battle', history: 'From the chronicles: the field narrowed between the woods of Agincourt and Tramecourt. The French pressed in so tightly that many men in the press could hardly raise their weapons.', herald: 'The second division: men-at-arms on every track, then pavise-bearers carrying great shields with crossbowmen sheltering behind them. Shoot at the flanks of the pavises, or wait until they are close.',
      leaders: [{ type: 'banner', name: 'Banner lord', why: 'While his banner flies, his men will not break.' }, { type: 'banner', name: 'Banner lord', why: 'Another lord takes up the advance.' }],
      groups: [{ type: 'footMaa', count: 70, route: 'centre', from: 124, delay: 0, aim: 'centre' }, { type: 'banner', count: 2, delay: 0, attach: 0 },
               { type: 'footMaa', count: 25, route: 'left', from: 95, delay: 4 }, { type: 'footMaa', count: 25, route: 'right', from: 95, delay: 4 },
               { type: 'pavisier', count: 22, route: 'centre', from: 82, delay: 6 }, { type: 'crossbow', count: 28, route: 'centre', from: 82, delay: 10 }] },
    { name: 'The rearguard', history: 'From the chronicles: late in the battle, fearing a fresh French attack while many prisoners were still on the field, Henry ordered them killed. French writers called it pitiful, but blamed the Frenchmen who had rallied, not Henry.', herald: 'The last of the French: squires and servants on horseback, and every man who has rallied. Hold, and the day is ours.',
      leaders: [{ type: 'varlet', name: 'Lead rider', why: 'Drop him and the riders scatter.' }, { type: 'banner', name: 'Banner lord', why: 'The last lord still leading men forward.' }],
      groups: [{ type: 'varlet', count: 28, route: 'left', delay: 0 }, { type: 'varlet', count: 28, route: 'right', delay: 2 },
               { type: 'footMaa', count: 55, route: 'centre', from: 124, delay: 4, aim: 'centre' }, { type: 'banner', count: 2, delay: 4, attach: 2 },
               { type: 'coutilier', count: 28, route: 'centre', from: 52, delay: 10 }] },
  ],
};
