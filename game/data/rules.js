// Tuning numbers for the deeper systems (src/engine/systems.js). Change freely.
export const RULES = {
  morale: {
    enemyDefault: 1,          // enemies start here (override per enemy with `morale`)
    routAt: 0.2,              // below this an enemy breaks and runs back
    routShock: 0.05,          // a man breaking shakes those near him
    deathShock: 0.07,         // a comrade falling within 2 tiles
    impaleShock: 0.12,        // a horse impaled on stakes
    hitShock: 0.012,          // every arrow that hits
    boggedPerSec: 0.02,       // stuck in mud under the arrows
    bannerRallyPerSec: 0.06,
    panicPerSec: 0.08,        // routers running back through the ranks
    // your companies
    damageToMorale: 0.9,      // fraction of hp lost turns into morale lost
    friendLost: 0.25,         // a company near them destroyed
    heroFell: 0.2,
    flankedPerSec: 0.07,
    heroRallyPerSec: 0.12,    // inside the hero's command radius
    restRallyPerSec: 0.03,    // no enemy within 3 tiles
    waverAt: 0.4, breakAt: 0.12, recoverAt: 0.45,
    waverReload: 1.5, waverMelee: 0.7,
  },
  fatigue: { perLoose: 0.035, reloadPenalty: 0.9, restAfter: 1.5, recover: 0.05, recoverHold: 0.12 },
  quiver: { perMan: 24, callAt: 0.35, bundle: 48, runnerSpeed: 2.2, runnerHp: 1 },
  fallen: { horse: 1, heavy: 0.6, light: 0.35, max: 4, slowFoot: 0.1, slowHorse: 0.18, maxSlowFoot: 0.5, maxSlowHorse: 0.7, pathFoot: 0.35, pathHorse: 0.8, repathEvery: 6 },
  adaptive: { dismountAtStakes: 6, dismountShare: 0.6, crossbowsAtArchers: 8, crossbowsPerArcher: 0.5, wingGap: 0.15, wingBias: 0.65, threatWeight: 0.05 },
  light: { minRange: 0.55 },
  prisoners: { captureRange: 1.6, chanceNearMen: 0.35, chanceBogged: 0.15, chanceRouting: 0.25, paidPerWave: 0.25, burdenEach: 0.03, maxBurden: 0.3 },
};
