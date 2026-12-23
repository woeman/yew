import { Heap } from './util.js';

const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export { N8 };

export function loadMap(g, mapId) {
  const D = g.D, m = D.MAPS[mapId];
  if (!m) throw new Error('Unknown map ' + mapId);
  g.mapId = mapId; g.map = m;
  g.H = m.rows.length; g.W = m.rows[0].length;
  g.tiles = [];
  for (const row of m.rows) {
    if (row.length !== g.W) throw new Error(`Map ${mapId}: row "${row}" is not ${g.W} wide`);
    for (const ch of row) { if (!D.TILES[ch]) throw new Error(`Map ${mapId}: unknown tile "${ch}"`); g.tiles.push(ch); }
  }
  const n = g.W * g.H;
  g.mud = new Float32Array(n);
  g.sAt = new Array(n).fill(null);
  g.spawns = {}; g.goals = [];
  for (let i = 0; i < n; i++) {
    const t = D.TILES[g.tiles[i]];
    if (t.spawn) (g.spawns[t.spawn] ||= []).push(i);
    if (t.goal) g.goals.push(i);
  }
  g.fields = {}; g.fieldsVersion = (g.fieldsVersion || 0) + 1;
  g.terrainVersion = (g.terrainVersion || 0) + 1;
}

export const tileDef = (g, i) => g.D.TILES[g.tiles[i]];
export const idx = (g, x, y) => (x < 0 || y < 0 || x >= g.W || y >= g.H ? -1 : y * g.W + x);
export const tileAt = (g, x, y) => idx(g, Math.floor(x), Math.floor(y));

export function setTile(g, i, ch) { g.tiles[i] = ch; g.terrainVersion++; invalidateFields(g); }
export function invalidateFields(g) { g.fields = {}; g.fieldsVersion++; }

function structCost(s, move) {
  const pc = s.s.pathCost;
  if (pc == null) return 0;
  return typeof pc === 'number' ? pc : (pc[move] ?? 0);
}

// Dijkstra flow field. target: 'goal' | 'units' | 'walls'
export function getField(g, move, target = 'goal') {
  const key = move + ':' + target;
  if (g.fields[key]) return g.fields[key];
  const n = g.W * g.H, dist = new Float32Array(n).fill(Infinity);
  const heap = new Heap();
  let seeds = [];
  if (target === 'goal') seeds = g.goals;
  else if (target === 'spawn') seeds = [...(g.spawns.main || []), ...(g.spawns.flank || []), ...(g.spawns.rear || [])];
  else {
    for (const s of g.structs) {
      if (s.dead || !s.s.hp || s.def.ground || s.side !== 'player') continue;
      if (target === 'baggage') { if (s.unit === 'cart') seeds.push(s.i); continue; }
      if (target === 'walls' ? s.s.tags?.includes('wall') : !s.def.hidden && s.def.solid) seeds.push(s.i);
    }
    if (!seeds.length && target === 'baggage') {
      // No cart: the baggage sits on the line itself, several rows below the rear road.
      seeds = g.goals;
    }
    if (!seeds.length) return (g.fields[key] = getField(g, move, 'goal'));
  }
  for (const i of seeds) { dist[i] = 0; heap.push(i, 0); }
  const W = g.W;
  while (heap.size) {
    const i = heap.pop(); const d = dist[i];
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= g.H) continue;
      const j = ny * W + nx; const t = tileDef(g, j);
      if (!t.walk) continue;
      if (dx && dy) { // no corner cutting
        if (!tileDef(g, y * W + nx).walk || !tileDef(g, ny * W + x).walk) continue;
      }
      // cost of moving from j to i (enemies travel j -> i)
      let c = (dx && dy ? 1.414 : 1) / (tileDef(g, i).speed || 1);
      const s = g.sAt[i];
      if (s && !(target !== 'goal' && dist[i] === 0)) c += structCost(s, move);
      // the fallen: heaps of dead men and horses are slow, ugly ground to cross
      if (g.fallen && target !== 'spawn') c += (g.fallen[i] || 0) * (move === 'horse' ? g.D.RULES.fallen.pathHorse : g.D.RULES.fallen.pathFoot);
      // the French commander steers foot around your killing grounds (threat map is set each wave)
      if (g.threat && target === 'goal' && move === 'foot') c += g.threat[i] * g.D.RULES.adaptive.threatWeight;
      const nd = d + c;
      if (nd < dist[j]) { dist[j] = nd; heap.push(j, nd); }
    }
  }
  return (g.fields[key] = dist);
}
