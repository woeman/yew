// Watch a battle: the same rules, played by a careful plan, with short captions.
import { tileDef } from './engine/map.js';
import { resolveDecision } from './engine/systems.js';

function tiles(g, pred) {
  const out = [];
  for (let i = 0; i < g.W * g.H; i++) if (pred(tileDef(g, i), i % g.W, (i / g.W) | 0)) out.push(i);
  return out;
}

function coverage(g, x, y, range = 5.5) {
  let n = 0;
  for (const i of tiles(g, (t) => t.walk && !t.goal && !t.spawn)) {
    const px = (i % g.W) + 0.5, py = ((i / g.W) | 0) + 0.5;
    if (Math.hypot(px - (x + 0.5), py - (y + 0.5)) <= range) n++;
  }
  return n;
}

function bestBuild(g, Y, unit, score) {
  let best = null, bs = -Infinity;
  for (let y = 1; y < g.H - 1; y++) for (let x = 0; x < g.W; x++) {
    if (!Y.canPlace(g, unit, x, y).ok) continue;
    const s = score(x, y);
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}

function placeBest(g, Y, unit, score) {
  const spot = bestBuild(g, Y, unit, score);
  return spot ? Y.placeStruct(g, unit, spot[0], spot[1]) : null;
}

function roadScore(g, x, y) {
  const goalY = Math.max(...g.goals.map((i) => (i / g.W) | 0));
  return coverage(g, x, y) * 2 - Math.abs(goalY - y) * 0.15;
}

function drill(g, Y, DATA) {
  for (const s of g.structs) {
    if (!DATA.DRILL[s.unit] || s.side !== 'player' || s.ai) continue;
    while (Y.nextDrill(g, s)?.kind === 'rank' && g.silver >= Y.nextDrill(g, s).cost) Y.buyDrill(g, s);
    const next = Y.nextDrill(g, s);
    if (next?.kind === 'form') {
      const horse = (g.nextWave?.groups || []).some((gr) => DATA.ENEMIES[Array.isArray(gr) ? gr[0] : gr.enemy]?.move === 'horse');
      const form = s.unit === 'archers' ? (horse ? 'quick' : 'heavy') : s.unit === 'billmen' ? (horse ? 'braced' : 'hooked') : null;
      if (form && next.forms[form] && g.silver >= next.forms[form].cost) Y.buyDrill(g, s, form);
    }
  }
}

function deployReserve(g, Y) {
  let guard = 0;
  while (g.reserve?.length && guard++ < 40) {
    const unit = g.reserve[0].unit;
    if (!placeBest(g, Y, unit, (x, y) => (unit === 'stakes' || unit === 'cart' ? y : roadScore(g, x, y)))) break;
  }
}

function build(g, Y, DATA) {
  if (g.side === 'french') {
    const wall = (x, y) => (tileDef(g, y * g.W + x).name === 'Rampart' ? 8 : 0) - Math.abs(x - 6);
    let guard = 0;
    while (guard++ < 6 && placeBest(g, Y, 'crossbows', wall)) {}
    guard = 0;
    while (guard++ < 3 && g.silver >= 65 && placeBest(g, Y, 'garrison', wall)) {}
    guard = 0;
    while (guard++ < 2 && g.silver >= 45 && placeBest(g, Y, 'masons', (x, y) => -Math.abs(y - 18))) {}
    return 'The garrison takes the wall.';
  }
  if (g.side === 'french-attack') {
    for (const id of g.mode.sendable || []) while (Y.addToMuster(g, id, 1) && g.silver > 40);
    return 'The companies form up to advance.';
  }
  deployReserve(g, Y);
  const units = g.mode.units;
  if (units.includes('archers')) {
    let guard = 0;
    while (g.silver >= 50 && guard++ < 7) {
      if (!placeBest(g, Y, 'archers', (x, y) => {
        const tile = tileDef(g, y * g.W + x);
        return roadScore(g, x, y) + (y > 6 && y < 21 ? 2 : 0) + (tile.height ? 6 : 0);
      })) break;
    }
  }
  if (units.includes('crossbows') && !units.includes('archers')) {
    let guard = 0;
    while (guard++ < 6 && placeBest(g, Y, 'crossbows', (x, y) => roadScore(g, x, y))) {}
  }
  if (units.includes('stakes')) {
    const goalY = Math.max(...g.goals.map((i) => (i / g.W) | 0));
    for (let n = 0; n < 6 && g.silver >= Y.placeCost(g, 'stakes'); n++) {
      const spot = bestBuild(g, Y, 'stakes', (x, y) => {
        const tile = tileDef(g, y * g.W + x);
        const lane = tile.name === 'Road' || tile.name === 'Ploughland' || tile.name === 'Grass';
        return (lane ? 8 : 0) + (goalY - y) * 0.3;
      });
      if (!spot || !Y.placeStruct(g, 'stakes', spot[0], spot[1])) break;
    }
  }
  if (units.includes('billmen')) {
    for (let n = 0; n < 2 && g.silver >= 60; n++) placeBest(g, Y, 'billmen', (x, y) => y + roadScore(g, x, y) * 0.15);
  }
  if (units.includes('cart') && g.silver >= 70) placeBest(g, Y, 'cart', (x, y) => y);
  drill(g, Y, DATA);
  if (g.mode.doctrine?.includes('bodkins') && g.silver >= 120) Y.buyDoctrine(g, 'bodkins');
  return units.includes('stakes') ? 'Archers take the bends. Stakes go on the road.' : 'The companies take their places.';
}

function scout(g, DATA) {
  const w = g.nextWave || g.currentWave;
  if (!w?.groups) return 'The field is quiet.';
  const bits = w.groups.map((gr) => {
    const id = Array.isArray(gr) ? gr[0] : gr.enemy;
    const count = Array.isArray(gr) ? gr[1] : gr.count;
    const spawn = Array.isArray(gr) ? (gr[4] || 'main') : (gr.spawn || 'main');
    const name = DATA.ENEMIES[id]?.name || id;
    const road = spawn === 'rear' ? 'baggage road' : spawn === 'flank' ? 'flank' : 'main road';
    return `${count} ${name} by the ${road}`;
  });
  return bits.join('. ') + '.';
}

// One watch step. Returns a caption, or '' if nothing changed.
export function stepWatch(g, Y, DATA, dt, mem) {
  mem.wait = (mem.wait || 0) + dt;
  if (g.phase === 'over') return g.result === 'victory' ? 'The line held.' : 'The line broke.';
  if (g.pendingDecision) {
    resolveDecision(g, g.pendingDecision.options[0].id);
    return 'A choice is made and the fight goes on.';
  }
  if (g.phase === 'pack') {
    Y.packAndMarch(g);
    mem.built = false;
    mem.wait = 0;
    return 'The army packs and marches on.';
  }
  if (g.phase === 'build') {
    if (g.campChoice) {
      const pick = g.arrows < 400 ? 'arrows' : g.silver < 40 ? 'silver' : 'ground';
      Y.takeCampChoice(g, pick);
      return pick === 'arrows' ? 'Arrows before the next wave.' : pick === 'silver' ? 'Silver before the next wave.' : 'Stakes and ditches before the next wave.';
    }
    // A failed French assault returns to the same wave index with an empty muster.
    const emptyMuster = g.side === 'french-attack' && !Object.values(g.muster || {}).some((n) => n > 0);
    if (!mem.built || mem.wave !== g.waveIndex || emptyMuster) {
      const line = build(g, Y, DATA);
      mem.built = true; mem.wave = g.waveIndex; mem.wait = 0;
      return line;
    }
    if (mem.wait > 1.4) {
      const line = scout(g, DATA);
      if (Y.startWave(g)) { mem.wait = 0; return line; }
    }
    return '';
  }
  if (g.phase === 'wave') {
    if (g.enemies.length > 3 && Y.volleyReady(g)) {
      const e = g.enemies.find((o) => !o.dead && !o.routing) || g.enemies[0];
      if (e && Y.callVolley(g, e.x, e.y)) return 'Loose!';
    }
    if (mem.wait > 4) { mem.wait = 0; return scout(g, DATA); }
  }
  return '';
}
