// Headless run of every mode with a simple bot. `node tests/sim.test.mjs`
import { DATA } from '../game/data/index.js';
import * as Y from '../game/src/engine/game.js';
import { tileDef } from '../game/src/engine/map.js';
import { resolveDecision } from '../game/src/engine/systems.js';

function bot(g) {
  // spend silver: archers on buildable tiles near the goal, stakes in front, a few billmen
  const units = g.mode.units;
  if (!units.length) return;
  const goalY = Math.max(...g.goals.map((i) => (i / g.W) | 0));
  let tries = 0;
  while (g.silver > 20 && tries++ < 400) {
    const r = g.rng();
    const u = r < 0.55 ? units[0] : r < 0.8 ? units[1] : units[2] || units[0];
    const y = Math.max(1, goalY - 2 - Math.floor(g.rng() * 9)), x = Math.floor(g.rng() * g.W);
    Y.placeStruct(g, u, x, y);
  }
  for (const s of g.structs) for (const up of s.def.upgrades || []) Y.upgradeStruct(g, s, up);
  for (const d of g.mode.doctrine) Y.buyDoctrine(g, d);
  for (const s of g.structs) if (s.def.arrowTypes) Y.setArrow(g, s, 'bodkin');
}

function run(modeId, seed = 7) {
  const g = Y.createGame(DATA, modeId, { seed });
  let t = 0, waves = 0, volleys = 0;
  const ev = {};
  Y.on(g, '*', ({ type }) => { ev[type] = (ev[type] || 0) + 1; });
  while (g.phase !== 'over' && t < 3000) {
    if (g.pendingDecision) resolveDecision(g, g.pendingDecision.options[seed % 2].id);
    if (g.phase === 'pack') Y.packAndMarch(g);
    if (g.phase === 'build') {
      if (g.campChoice) Y.takeCampChoice(g, ['silver', 'arrows', 'ground'][seed % 3]);
      if (g.side === 'french-attack') {
        for (const id of g.mode.sendable) while (Y.addToMuster(g, id, 1) && g.rng() < 0.7);
        while (Y.addToMuster(g, 'manAtArms', 1));
        while (Y.addToMuster(g, 'footman', 1));
      } else bot(g);
      if (!Y.startWave(g)) break;
      waves++;
      if (g.mode.sandbox && waves > 2) break;
      if (g.mode.endless && waves > 12) break;
    }
    if (g.phase === 'wave' && g.enemies.length > 5 && Y.volleyReady(g)) {
      const e = g.enemies[(g.rng() * g.enemies.length) | 0];
      if (Y.callVolley(g, e.x, e.y)) volleys++;
    }
    Y.update(g, 1 / 30); t += 1 / 30;
  }
  return { modeId, phase: g.phase, result: g.result, stage: g.stageIndex, wave: g.waveIndex + 1, lives: g.lives, through: g.through,
    arrows: g.stats.arrows, hits: g.stats.hits, kills: g.stats.kills, leaks: g.stats.leaks, structs: g.structs.length, t: Math.round(t),
    ev: ['advice', 'rout', 'fled', 'captured', 'ransom', 'promoted', 'resupplied', 'runner-lost', 'company-state', 'french-plan', 'decision'].map((k) => `${k}:${ev[k] || 0}`).join(' '),
    prisoners: g.prisoners.length, ransom: g.ransomPaid, maxFallen: Math.max(0, ...g.fallen).toFixed(1), light: g.light.toFixed(2) };
}

let fail = 0;
for (const id of Object.keys(DATA.MODES)) {
  try { console.log(JSON.stringify(run(id))); } catch (e) { fail++; console.error(id, e.stack); }
}
// sanity: every map row width, every card referenced exists
for (const [id, m] of Object.entries(DATA.MODES)) {
  const waves = (m.stages || [{ waves: m.waves || [] }]).flatMap((s) => s.waves);
  for (const w of waves) if (w.card && !DATA.HISTORY[w.card]) { fail++; console.error(`${id}: missing card ${w.card}`); }
  if (m.outro && !DATA.HISTORY[m.outro]) { fail++; console.error(`${id}: missing outro ${m.outro}`); }
}
for (const u of Object.values(DATA.UNITS)) if (u.card && !DATA.HISTORY[u.card]) { fail++; console.error('unit card missing', u.card); }
process.exit(fail ? 1 : 0);
