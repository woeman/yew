// The tutor's brain: checks data/advisors.js ADVICE rules and emits 'advice' { who, text, focus, id }.
// The UI shows the line; the camera can jump to `focus`.
import { dist2 } from './util.js';
import { volleyReady, structRange, getWave, emit } from './game.js';
import { lightRangeMul, commandRadius, quiverCap } from './systems.js';

export function advisorOf(g) {
  const id = g.mode.advisor || g.D.MODE_ADVISOR?.[g.modeId] || 'centenar';
  return { id, ...g.D.ADVISORS[id] };
}

function helpers(g) {
  const mine = g.structs.filter((s) => !s.dead && !s.ai && !s.def.hidden);
  const live = g.enemies.filter((e) => !e.dead && !e.routing);
  const next = g.nextWave;
  const groupsOf = (w) => (w?.groups || []).map((x) => (Array.isArray(x) ? x[0] : x.enemy));
  const h = {
    mine, live,
    count: (unit) => mine.filter((s) => s.unit === unit).length,
    nextHas: (enemy) => groupsOf(next).includes(enemy),
    nextLight: () => next?.light ?? g.light,
    waveNumber: () => g.waveIndex + 1,
    goalPoint: () => { const i = g.goals[(g.goals.length / 2) | 0] ?? 0; return { x: (i % g.W) + 0.5, y: ((i / g.W) | 0) - 3 }; },
    frontOf: (unit) => { const s = mine.find((s) => s.unit === unit); return s ? { x: s.x, y: s.y - 1.5 } : h.goalPoint(); },
    weakWing: () => ({ x: (g.frenchPlan?.weak === 'right' ? 0.75 : 0.25) * g.W, y: g.H * 0.6 }),
    volleyReady: () => volleyReady(g),
    weather: () => g.D.WEATHER[g.weather] || {},
    anyArrow: (a) => mine.some((s) => s.arrow === a && s.s.attack?.kind === 'bow'),
    nearestEnemy: (pred) => {
      const gp = h.goalPoint(); let best = null, bd = Infinity;
      for (const e of live) if (pred(e)) { const d = dist2(e.x, e.y, gp.x, gp.y); if (d < bd) { bd = d; best = e; } }
      return best;
    },
    bowsInRange: (e) => mine.some((s) => s.s.attack?.kind === 'bow' && dist2(s.x, s.y, e.x, e.y) < structRange(g, s) ** 2),
    // a tight crowd of at least n enemies inside some bow company's range
    bunch: (n) => {
      for (const e of live) {
        let c = 0; for (const o of live) if (dist2(o.x, o.y, e.x, e.y) < 2.25) c++;
        if (c >= n && h.bowsInRange(e)) return { x: e.x, y: e.y };
      }
      return null;
    },
    lowQuiver: () => mine.find((s) => s.quiver != null && s.quiver < quiverCap(g, s) * 0.2 && !s.runner) || null,
    tired: () => mine.find((s) => (s.fatigue || 0) > 0.75) || null,
    shaken: (below = 0.4) => mine.find((s) => s.morale != null && s.morale < below) || null,
    inCommand: (s) => g.hero && dist2(g.hero.x, g.hero.y, s.x, s.y) < commandRadius(g) ** 2,
    maxFallen: () => (g.fallen ? Math.max(0, ...g.fallen) : 0),
    fallenPeak: () => { let bi = 0; for (let i = 0; i < g.fallen.length; i++) if (g.fallen[i] > g.fallen[bi]) bi = i; return { x: (bi % g.W) + 0.5, y: ((bi / g.W) | 0) + 0.5 }; },
    lightRange: () => lightRangeMul(g),
    recent: (type, secs) => !!(g.recent?.[type] && g.t - g.recent[type].t < secs),
    recentData: (type, secs) => (h.recent(type, secs) ? g.recent[type].data : null),
  };
  return h;
}

export function advisorTick(g, dt) {
  if (g.tutor === false || g.mode.tutor === false) return;
  g.advisorT = (g.advisorT || 0) - dt;
  if (g.advisorT > 0) return;
  g.advisorT = 0.5;
  const said = (g.advisorSaid ||= {});
  if (g.lastAdviceAt != null && g.t - g.lastAdviceAt < 6) return; // let the last line be read
  const side = g.side;
  let best = null;
  const h = helpers(g);
  for (const r of g.D.ADVICE || []) {
    if (r.phase && r.phase !== g.phase) continue;
    if (r.side && r.side !== side) continue;
    const last = said[r.id];
    if (last != null && (r.once || g.t - last < (r.cooldown ?? 25))) continue;
    if (best && (r.priority || 0) <= (best.r.priority || 0)) continue;
    let out = null;
    try { out = r.when(g, h); } catch (err) { out = null; }
    if (out) best = { r, out };
  }
  if (!best) return;
  said[best.r.id] = g.t; g.lastAdviceAt = g.t;
  const f = best.out.focus;
  g.advice = { id: best.r.id, who: advisorOf(g), text: best.out.text, focus: f ? { x: f.x, y: f.y } : null, t: g.t };
  emit(g, 'advice', g.advice);
}
