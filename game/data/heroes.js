// Controllable commanders. Tap the hero, then tap the ground to move him.
// aura: archers within radius loose faster. respawn: seconds after falling back wounded.
export const HEROES = {
  henry: {
    name: 'King Henry', hp: 320, armour: 0.6, speed: 1.6, size: 0.32,
    melee: { damage: 26, reload: 0.9, range: 0.9 },
    aura: { radius: 3, reloadMul: 0.8 }, respawn: 18,
    sprite: 'knight-foot-back', crown: true, card: 'henry',
    // Art note: Henry's scar (an arrow wound from Shrewsbury, 1403) is on his LEFT cheek.
  },
  princeHenry: {
    name: 'Henry, Prince of Wales', hp: 260, armour: 0.55, speed: 1.65, size: 0.32,
    melee: { damage: 22, reload: 0.9, range: 0.9 },
    aura: { radius: 3, reloadMul: 0.82 }, respawn: 18,
    sprite: 'knight-foot-back', crown: true, card: 'shrewsbury-prince',
    // Art note: the prince's arrow scar from this battle is on his LEFT cheek.
  },
  edward: {
    name: 'Edward, Prince of Wales', hp: 280, armour: 0.6, speed: 1.7, size: 0.32,
    melee: { damage: 24, reload: 0.85, range: 0.9 },
    // Plays as a bowman who hangs back behind a screen of bills (a game choice, not a historical claim).
    ranged: { range: 6, reload: 1.1, arrow: 'bodkin', shots: 2, damageMul: 1.6 },
    aura: { radius: 3, reloadMul: 0.82 }, respawn: 16,
    sprite: 'knight-foot-back', crown: true, card: 'black-prince',
  },
};
