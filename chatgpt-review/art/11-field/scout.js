// Included in the battle module by the study packer. No timers or simulation writes.
// A forecast follows tile centres until the first solid defence. Actual units can
// spread, stop to shoot, turn to fight or choose another route after a breach.
const scoutCache = new WeakMap();

function scoutPlan(g) {
  const reverse = g.side === 'french-attack';
  const muster = reverse ? JSON.stringify(g.muster) : '';
  const saved = scoutCache.get(g);
  if (saved && saved.wave === g.nextWave && saved.version === g.fieldsVersion &&
      saved.muster === muster && saved.stats.length === g.structs.length &&
      g.structs.every((s, i) => saved.stats[i] === s.s)) return saved.plan;

  // frenchCouncil may emit events or cache a threat field. Its copy has no live
  // observers. Plan for every eligible entrance without advancing the game RNG.
  const board = { ...g, fields: {}, threat: null, listeners: {}, recent: {}, mode: { ...g.mode, on: {} } };
  const groups = reverse
    ? Object.entries(g.muster).map(([enemy, count]) => ({enemy, count,
        spawn: g.D.ENEMIES[enemy]?.behaviour === 'hunt' && g.spawns.rear ? 'rear' : 'main'}))
    : frenchCouncil(board, g.nextWave)?.groups || [];
  const plan = {routes: [], foot: false, horse: false, flank: false, rear: false};
  const seen = new Set();

  function trace(i, move, target) {
    const field = getField(board, move, target);
    const path = [];
    while (i >= 0 && Number.isFinite(field[i])) {
      const x = i % g.W, y = Math.floor(i / g.W);
      path.push(i);
      const s = g.sAt[i];
      if (tileDef(g, i).goal || (s?.side === 'player' && s.s.hp &&
          (s.s.solid === true || s.s.solid?.[move]))) break;
      // Keep the same strict downhill comparison and tie order as updateEnemies.
      let next = -1, cost = field[i];
      for (const [dx, dy] of N8) {
        const j = idx(g, x + dx, y + dy);
        if (j < 0 || field[j] >= cost) continue;
        if (dx && dy && (!tileDef(g, i + dx).walk || !tileDef(g, i + dy * g.W).walk)) continue;
        cost = field[j]; next = j;
      }
      i = next;
    }
    return path;
  }

  for (const group of groups) {
    const [id, count, entrance = 'main'] = Array.isArray(group)
      ? [group[0], group[1], group[4]] : [group.enemy, group.count, group.spawn];
    const def = g.D.ENEMIES[id];
    if (!def || !count) continue;
    const move = def.move || 'foot';
    const target = def.behaviour === 'hunt' ? 'units' : def.behaviour === 'sap' ? 'walls' : 'goal';
    const spawn = g.spawns[entrance]?.length ? entrance : 'main';
    const key = move + ':' + target + ':' + entrance;
    if (seen.has(key)) continue;
    seen.add(key);
    const starts = g.spawns[spawn] || [];
    const lanes = [];
    for (const i of starts) {
      const last = lanes.at(-1), prev = last?.at(-1);
      if (i !== prev + 1 || Math.floor(i / g.W) !== Math.floor(prev / g.W)) lanes.push([]);
      lanes.at(-1).push(i);
    }
    for (const lane of lanes) {
      const paths = lane.map(i => trace(i, move, target)).filter(p => p.length > 1);
      if (!paths.length) continue;
      plan.routes.push({move, target, entrance, spawn, paths});
      plan[move] = true;
      if (entrance !== 'main') plan[entrance] = true;
    }
  }
  scoutCache.set(g, {wave: g.nextWave, version: g.fieldsVersion, muster, stats: g.structs.map(s => s.s), plan});
  return plan;
}

function drawScout(ctx, g, R, clock, reduced) {
  if (g.phase !== 'build' || !g.nextWave || !(R.s > 0)) return;
  const plan = scoutPlan(g);
  if (!plan.routes.length) return;
  const scale = R.s, size = Math.max(.72, Math.min(1.6, scale / 24));
  const x = i => R.ox + (i % g.W + .5) * scale;
  const y = i => R.oy + (Math.floor(i / g.W) + .5) * scale;
  const mixed = plan.horse && plan.foot;
  const coal = '#251606';
  ctx.save();
  ctx.beginPath();
  ctx.rect(R.ox, R.oy, scale * g.W, scale * g.H);
  ctx.clip();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.setLineDash([]);
  const stroke = (ink, width) => { ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke(); };
  const flags = new Map();

  for (const move of ['foot', 'horse']) {
    const routes = plan.routes.filter(r => r.move === move);
    if (!routes.length) continue;
    const horse = move === 'horse';
    const ink = horse ? '#ed7660' : '#edc172';
    const light = horse ? '#ffb39a' : '#ffe3a0';
    const offset = mixed ? (horse ? 1 : -1) * size * 3.2 : 0;

    // A single translucent wash over all possible spawn paths keeps shared
    // bottlenecks light, even where eight columns converge at the same gate.
    ctx.beginPath();
    for (const r of routes) for (const p of r.paths) {
      ctx.moveTo(x(p[0]), y(p[0]));
      for (let i = 1; i < p.length; i++) ctx.lineTo(x(p[i]), y(p[i]));
    }
    stroke(horse ? '#b5302725' : '#f3c67220', scale * 1.03);

    const used = new Set();
    for (const r of routes) {
      const n = r.paths.length;
      // A narrow pass gets one thread. On an open front, sample both wings.
      const examples = n >= 6 ? [r.paths[Math.floor(n/4)], r.paths[n-1-Math.floor(n/4)]]
        : [r.paths[Math.floor((n - 1) / 2)]];
      for (const path of examples) {
        if (r.entrance !== 'main') flags.set(path[0], ink);
        const hash = path.join(',');
        if (used.has(hash)) continue;
        used.add(hash);
        const pts = path.map((i, j) => {
          const a = path[Math.max(0,j-1)], b = path[Math.min(path.length-1,j+1)];
          const angle = Math.atan2(y(b)-y(a), x(b)-x(a));
          return [x(i) + Math.sin(angle)*offset, y(i) - Math.cos(angle)*offset];
        });
        ctx.beginPath(); ctx.moveTo(...pts[0]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(...pts[i]);
        stroke('#24140685', size * 3.4);
        ctx.setLineDash([size * 5, size * 4]);
        stroke(ink, size * 1.45); ctx.setLineDash([]);

        // Single barbs mark infantry. Paired barbs mark mounted companies.
        const spacing = Math.max(42 * size, scale * 3.55);
        const drift = reduced ? .19 : ((clock || 0) * (horse ? .285 : .18)) % 1;
        let distance = spacing * drift;
        for (let j = 1; j < pts.length; j++) {
          const [ax, ay] = pts[j-1], dx = pts[j][0]-ax, dy = pts[j][1]-ay;
          const len = Math.hypot(dx,dy);
          if (distance < len) {
            ctx.save();
            ctx.translate(ax + dx*distance/len, ay + dy*distance/len);
            ctx.rotate(Math.atan2(dy,dx)); ctx.scale(size,size);
            ctx.beginPath();
            for (const v of horse ? [3,-2] : [1]) {
              ctx.moveTo(v-3.8,-3.7); ctx.lineTo(v,0); ctx.lineTo(v-3.8,3.7);
            }
            stroke(coal,4.2); stroke(light,2.15);
            ctx.restore();
            distance += spacing;
          }
          distance -= len;
        }
        ctx.beginPath();
        ctx.arc(...pts[0], 2.8*size, 0, Math.PI*2);
        ctx.fillStyle = light; ctx.fill(); stroke(coal, 1.35*size);
      }
    }
  }
  for (const [start, ink] of flags) {
    ctx.save(); ctx.translate(x(start),y(start));
    const face = start % g.W < g.W/2 ? 1 : -1;
    ctx.scale(size * face, size);
    ctx.beginPath(); ctx.moveTo(-4,8); ctx.lineTo(-4,-8); ctx.lineTo(9,-8);
    ctx.lineTo(4,-3); ctx.lineTo(9,1); ctx.lineTo(-4,1);
    ctx.fillStyle = ink; ctx.fill(); stroke(coal, 2.5); stroke('#ffe3b3',1);
    ctx.restore();
  }
  ctx.restore();
}
