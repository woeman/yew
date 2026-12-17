// Timed events inside a wave: { type, at: seconds, every?: seconds, ...params }.
// Add a new type here and use it from any wave or mode (mode.waveEvents runs every wave).
export const EVENTS = {
  // Great guns hurl stones at the walls (Harfleur).
  bombard(g, ev, api) {
    const walls = g.structs.filter((s) => s.def.tags?.includes('wall') && !s.dead);
    if (!walls.length) return;
    const n = ev.count || 1;
    for (let k = 0; k < n; k++) {
      const s = g.rng.pick(walls);
      // The guns sit off the top of the map.
      const sx = g.rng.range(2, g.W - 2), sy = -1.5;
      g.shots.push({ x0: sx, y0: sy, tx: s.x, ty: s.y, t: 0, T: 1.6, a: { ...g.D.ARROWS.gunstone, damage: ev.damage || 70 },
        arrowId: 'gunstone', peak: 2.2, x: sx, y: sy, h: 0, side: 'enemy', target: s });
    }
    if (ev.say) api.emit(g, 'toast', ev.say);
  },
  weather(g, ev, api) { api.setWeather(g, ev.to); if (ev.say) api.emit(g, 'toast', ev.say); },
  toast(g, ev, api) { api.emit(g, 'toast', ev.text); },
  spawn(g, ev, api) { for (let i = 0; i < (ev.count || 1); i++) api.spawnEnemy(g, ev.enemy, ev.spawn || 'main'); },
  // The flux weakens the English besiegers each wave (Harfleur).
  sickness(g, ev, api) {
    for (const e of g.enemies) if (e.def.side === 'english') { e.hp *= 1 - (ev.amount || 0.1); e.maxHp *= 1 - (ev.amount || 0.1); }
    if (ev.say) api.emit(g, 'toast', ev.say);
  },
};
