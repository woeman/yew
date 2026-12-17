// Projectile types. pierce is subtracted from the target's armour.
// vs: damage multipliers against targets with that tag.
export const ARROWS = {
  broadhead: {
    name: 'Broadhead', damage: 12, pierce: 0, speed: 13,
    vs: { horse: 2.2, unarmoured: 1.4 },
    blurb: 'Wide barbed head. Terrible against horses and unarmoured men, weak against plate.',
  },
  bodkin: {
    name: 'Bodkin', damage: 11, pierce: 0.35, speed: 14,
    vs: {}, unlock: 'bodkins',
    blurb: 'Narrow square point for punching through mail and finding gaps in plate.',
  },
  fire: {
    name: 'Fire arrow', damage: 6, pierce: 0, speed: 11, cost: 2,
    burn: { dps: 5, time: 3 }, embers: 2.5, ignites: true, rainFizzle: 0.8,
    vs: { horse: 1.5 }, unlock: 'fireArrows',
    blurb: 'Pitch-soaked tow. Burns, leaves embers, lights pitch ditches. Fizzles in rain. Costs 2 arrows.',
  },
  bolt: {
    name: 'Crossbow bolt', damage: 15, pierce: 0.3, speed: 16, vs: {},
    blurb: 'Short heavy quarrel. Hits hard, reloads slowly.',
  },
  gunstone: {
    name: 'Gunstone', damage: 70, pierce: 0.6, speed: 9, vs: { wall: 2 }, splash: 0.9,
  },
};
