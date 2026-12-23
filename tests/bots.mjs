// Careful, careless, and single-company bots. `node tests/bots.mjs`
import { DATA } from '../game/data/index.js';
import * as Y from '../game/src/engine/game.js';
import { tileDef } from '../game/src/engine/map.js';
import { resolveDecision } from '../game/src/engine/systems.js';

const BATTLES = (process.env.BATTLE ? [process.env.BATTLE] : ['agincourt', 'crecy', 'harfleur', 'march', 'poitiers', 'homildon', 'shrewsbury', 'verneuil', 'patay']);

function tiles(g, pred) {
  const out = [];
  for (let i = 0; i < g.W * g.H; i++) if (pred(tileDef(g, i), i % g.W, (i / g.W) | 0, i)) out.push(i);
  return out;
}

function pathTiles(g) {
  return tiles(g, (t) => t.walk && !t.goal && !t.spawn);
}

function coverage(g, x, y, range = 5.5) {
  let n = 0;
  for (const i of pathTiles(g)) {
    const px = (i % g.W) + 0.5, py = ((i / g.W) | 0) + 0.5;
    if (Math.hypot(px - (x + 0.5), py - (y + 0.5)) <= range) n++;
  }
  return n;
}

function bestBuild(g, unit, score) {
  let best = null, bs = -Infinity;
  for (let y = 1; y < g.H - 1; y++) for (let x = 0; x < g.W; x++) {
    if (!Y.canPlace(g, unit, x, y).ok) continue;
    const s = score(x, y);
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}

function placeBest(g, unit, score) {
  const spot = bestBuild(g, unit, score);
  return spot ? Y.placeStruct(g, unit, spot[0], spot[1]) : null;
}

function roadScore(g, x, y) {
  const goalY = Math.max(...g.goals.map((i) => (i / g.W) | 0));
  return coverage(g, x, y) * 2 - Math.abs(goalY - y) * 0.15;
}

function nextHas(g, pred) {
  const w = g.nextWave;
  if (!w?.groups) return false;
  return w.groups.some((gr) => pred(Array.isArray(gr) ? gr[0] : gr.enemy));
}

function chooseForm(g, s) {
  const horse = nextHas(g, (id) => DATA.ENEMIES[id]?.move === 'horse');
  if (s.unit === 'archers') return horse ? 'quick' : 'heavy';
  if (s.unit === 'billmen') return horse ? 'braced' : 'hooked';
  return null;
}

function drillAll(g, forceForm = null) {
  for (const s of g.structs) {
    if (!DATA.DRILL[s.unit] || s.side !== 'player' || s.ai) continue;
    while (Y.nextDrill(g, s)?.kind === 'rank' && g.silver >= Y.nextDrill(g, s).cost) Y.buyDrill(g, s);
    const next = Y.nextDrill(g, s);
    if (next?.kind === 'form') {
      const form = forceForm && next.forms[forceForm] ? forceForm : chooseForm(g, s);
      if (form && g.silver >= next.forms[form].cost) Y.buyDrill(g, s, form);
    }
  }
}

function camp(g, style) {
  if (!g.campChoice) return;
  if (style === 'careless') return Y.takeCampChoice(g, ['silver', 'arrows', 'ground'][(g.rng() * 3) | 0]);
  if (g.arrows < 400) return Y.takeCampChoice(g, 'arrows');
  if (g.silver < 40) return Y.takeCampChoice(g, 'silver');
  return Y.takeCampChoice(g, g.waveIndex % 2 ? 'ground' : 'silver');
}

function carefulBuild(g) {
  if (g.side === 'french') {
    let guard = 0;
    while (guard++ < 6 && placeBest(g, 'crossbows', (x, y) => (tileDef(g, y * g.W + x).name === 'Rampart' ? 6 : 0) - Math.abs(x - 6))) {}
    guard = 0;
    while (guard++ < 3 && g.silver >= 65 && placeBest(g, 'garrison', (x, y) => (tileDef(g, y * g.W + x).name === 'Rampart' ? 4 : 0) - Math.abs(x - 6))) {}
    guard = 0;
    while (guard++ < 2 && g.silver >= 45 && placeBest(g, 'masons', (x, y) => -Math.abs(y - 18))) {}
    return;
  }
  const units = g.mode.units;
  if (units.includes('archers')) {
    let guard = 0;
    while (g.silver >= 50 && guard++ < 7) {
      if (!placeBest(g, 'archers', (x, y) => {
        const tile = tileDef(g, y * g.W + x);
        return roadScore(g, x, y) + (y > 6 && y < 21 ? 2 : 0) + (tile.height ? 6 : 0);
      })) break;
    }
  }
  if (units.includes('stakes')) {
    const goalY = Math.max(...g.goals.map((i) => (i / g.W) | 0));
    for (let n = 0; n < 6 && g.silver >= Y.placeCost(g, 'stakes'); n++) {
      const spot = bestBuild(g, 'stakes', (x, y) => {
        const tile = tileDef(g, y * g.W + x);
        const lane = tile.name === 'Road' || tile.name === 'Ploughland' || tile.name === 'Grass';
        return (lane ? 8 : 0) + (goalY - y) * 0.3;
      });
      if (!spot || !Y.placeStruct(g, 'stakes', spot[0], spot[1])) break;
    }
  }
  if (units.includes('billmen')) {
    for (let n = 0; n < 2 && g.silver >= 60; n++) placeBest(g, 'billmen', (x, y) => y + roadScore(g, x, y) * 0.15);
  }
  if (units.includes('cart') && g.silver >= 70) placeBest(g, 'cart', (x, y) => y);
  drillAll(g);
  if (g.silver >= 120) Y.buyDoctrine(g, 'bodkins');
}

function carelessBuild(g) {
  const units = g.mode.units;
  if (!units.length) return;
  let tries = 0;
  while (g.silver > 40 && tries++ < 6) {
    const u = units[(g.rng() * units.length) | 0];
    const x = (g.rng() * g.W) | 0, y = 2 + ((g.rng() * (g.H - 4)) | 0);
    Y.placeStruct(g, u, x, y);
  }
}

function monoBuild(g, unit, form) {
  if (!g.mode.units.includes(unit)) return;
  let guard = 0;
  while (guard++ < 10) {
    if (!placeBest(g, unit, (x, y) => unit === 'billmen' ? y : roadScore(g, x, y))) break;
  }
  if (DATA.DRILL[unit]) drillAll(g, form);
}

export function play(modeId, seed, kind, form = null) {
  const g = Y.createGame(DATA, modeId, { seed });
  let t = 0, planned = false;
  while (g.phase !== 'over' && t < 2200) {
    if (g.pendingDecision) resolveDecision(g, g.pendingDecision.options[0].id);
    if (g.phase === 'pack') Y.packAndMarch(g);
    if (g.phase === 'build') {
      camp(g, kind === 'careless' ? 'careless' : 'careful');
      if (kind === 'careful') carefulBuild(g);
      else if (kind === 'careless') { if (!planned) carelessBuild(g); }
      else monoBuild(g, kind, form);
      planned = true;
      if (!Y.startWave(g)) break;
    }
    if (g.phase === 'wave' && kind !== 'careless' && g.enemies.length > 4 && Y.volleyReady(g)) {
      const e = g.enemies.find((o) => !o.dead && !o.routing) || g.enemies[0];
      if (e) Y.callVolley(g, e.x, e.y);
    }
    Y.update(g, 1 / 20);
    t += 1 / 20;
  }
  return g.result === 'victory';
}

function rate(kind, form, seeds) {
  let wins = 0, n = 0;
  const by = {};
  for (const id of BATTLES) {
    let w = 0;
    for (const seed of seeds) {
      const won = play(id, seed, kind, form);
      w += won ? 1 : 0; wins += won ? 1 : 0; n++;
    }
    by[id] = `${w}/${seeds.length}`;
  }
  return { kind: form ? `${kind}:${form}` : kind, wins, n, pct: Math.round((1000 * wins) / n) / 10, by };
}

const ranDirectly = process.argv[1] && process.argv[1].endsWith('bots.mjs');
if (!ranDirectly) {
  // Imported by other checks. The tables below run only as a script.
} else {
const seeds = (process.env.SEEDS || '3,7,11,19,23,29').split(',').map(Number);
const only = process.env.BOT;
const rows = [];
if (!only || only === 'careful') rows.push(rate('careful', null, seeds));
if (!only || only === 'careless') rows.push(rate('careless', null, seeds));
if (!only || only === 'heavy') rows.push(rate('archers', 'heavy', seeds));
if (!only || only === 'quick') rows.push(rate('archers', 'quick', seeds));
if (!only || only === 'braced') rows.push(rate('billmen', 'braced', seeds));
if (!only || only === 'hooked') rows.push(rate('billmen', 'hooked', seeds));
for (const r of rows) console.log(JSON.stringify(r));
if (!only) {
  const careful = rows.find((r) => r.kind === 'careful').pct;
  const careless = rows.find((r) => r.kind === 'careless').pct;
  const mono = Math.max(...rows.filter((r) => r.kind.includes(':')).map((r) => r.pct));
  if (careful < 50 || careful > 65 || careless >= 15 || mono > 70) process.exitCode = 2;
}
}
