// Yew • the camera of "watch me play". Every shot is a small function from time to where the eye is and what it looks at,
// in metres, with heights above the ground at that place (as in data/openings.js). It reads the battle and never changes it,
// except that the volley shot may call for a volley, as a player would.
import * as S from '../sim/battle.js';
import { lift, slope } from '../render/ridge.js';

const { sin, cos, abs, min, max, hypot, atan2, exp, PI } = Math;
export const mix = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => max(a, min(b, v)), ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
// Starts and ends gently but never stands still.
const drift = u => .4 * clamp(u, 0, 1) + .6 * ease(u);

// sec: how long a shot lasts. pace: how fast the battle runs. more: which shots this temper loves (or not).
export const EYES = {
  steady: { sec: [6.5, 10], pace: 1.15, more: {} },
  dream: { sec: [10, 14], pace: .9, more: { crane: 2.5, wide: 1.8, calm: 1.6, chase: .3, top: .4, behind: 1.5, valley: 2.2, sun: 2 } },
  quick: { sec: [4, 6.5], pace: 1.25, more: { volley: 2.4, top: 2, escort: 2, under: 2, wide: 1.4, faces: 1.4 } },
  bow: { sec: [5, 7.5], pace: 1.1, more: { behind: 1.6, profile: 2.4, faces: 2, top: .3, wide: .5 } },
  french: { sec: [6.5, 10], pace: 1.2, more: { under: 3, chase: 2.6, escort: 1.8, walkers: 2, storm: 3, behind: .25, profile: .2, stakes: .4, faces: .5 } },
};

// What is going on, looked at a few times a second.
export function survey(b) {
  const act = [], horse = [], melee = [];
  for (const a of b.agents) {
    if (!S.isActive(a) || a.state === 'rout' || a.group.rear) continue;
    act.push(a); if (a.mounted && a.state !== 'refuse') horse.push(a); if (a.state === 'melee') melee.push(a);
  }
  const best = list => list.reduce((m, a) => (!m || a.z > m.z ? a : m), null);
  const round = (a, r) => { if (!a) return null; let x = 0, z = 0, n = 0, back = a.z; for (const o of act) if (hypot(o.x - a.x, o.z - a.z) < r) { x += o.x; z += o.z; back = min(back, o.z); n++; } return { x: x / n, z: z / n, n, back, front: a.z }; };
  const lead = best(act);
  // The biggest press of men hand to hand.
  let hot = null;
  for (let i = 0; i < melee.length; i += 1 + (melee.length >> 4)) { const g = round(melee[i], 9); let n = 0; for (const m of melee) if (hypot(m.x - melee[i].x, m.z - melee[i].z) < 9) n++; if (g && (!hot || n > hot.n)) hot = { x: melee[i].x, z: melee[i].z, n }; }
  const rider = best(horse), foot = best(act.filter(a => !a.mounted));
  return { act, horse, melee, lead, rider, foot, hot, near: lead ? -lead.z : 999, group: round(lead, 18), riders: round(rider, 20), walkers: round(foot, 20) };
}

// Keeps the eye out of the ground, the woods, the ranks and the carts, by lifting it over them.
export function clear(b, p) {
  const f = b.field, out = abs(p[0]) - (f.halfWidth(p[2]) - 4);
  let y = max(1.05, p[1]);
  if (out > 0) y = max(y, 2 + min(17, out * 2.1));
  for (const c of b.companies) {
    if (c.men <= 0 || y > 2.9) continue;
    const dx = p[0] - c.x, dz = p[2] - c.z, ca = cos(c.face), sa = sin(c.face), u = abs(dx * ca - dz * sa), v = dx * sa + dz * ca, d = max(u - c.front / 2 - .3, v > 0 ? v - 2.6 : -v - .7);
    if (d < .8) y = max(y, mix(2.95, 1.05, clamp(d / .8, 0, 1)));
  }
  for (const k of b.carts) { const d = hypot(p[0] - k.x, p[2] - k.z); if (d < 5) y = max(y, mix(3.6, 1, clamp((d - 2.5) / 2.5, 0, 1))); }
  // A banner pole right before the lens would hide the field: the eye steps aside.
  const pole = (x, z) => { const dx = p[0] - x, dz = p[2] - z, d = hypot(dx, dz); if (d < 4 && y < 9) { p[0] = x + (dx || .1) / (d || .1) * 4; p[2] = z + dz / (d || .1) * 4; } };
  pole(b.standard.x, b.standard.z);
  // Each body of men has its banner over its middle (render/banners.js).
  for (const g of b.groups) if (g.alive > 0 && !g.broken) { let x = 0, z = 0, n = 0; for (const a of g.agents) if (S.isActive(a) && a.state !== 'rout') { x += a.x; z += a.z; n++; } if (n) pole(x / n, z / n); }
  for (const a of b.agents) if (S.isActive(a) && y < 2.9 && hypot(p[0] - a.x, p[2] - a.z) < (a.mounted ? 2.2 : 1.1)) y = 2.95;
  p[1] = y; return p;
}
// Eye and target to the set shot of render/battle3d.js.
export function aim(e, a, fov, roll = 0) {
  const dx = a[0] - e[0], dz = a[2] - e[2], yaw = atan2(-dx, -dz);
  return { x: e[0], y: e[1], z: e[2], yaw, pitch: atan2(a[1] + lift(a[2]) - e[1] - lift(e[2]), hypot(dx, dz)) - slope(e[2]) * cos(yaw), fov, roll };
}

// How many living men a set shot has before it, near enough to be made out.
export function seen(b, act, q, wide) {
  const half = Math.atan(Math.tan(q.fov * PI / 360) * wide) * .92, far = q.y > 9 ? 150 : 95; let n = 0;
  const look = (x, z, k) => { const dx = x - q.x, dz = z - q.z, d = hypot(dx, dz); if (d > far || d < 1.5) return; let a = atan2(-dx, -dz) - q.yaw; a = atan2(sin(a), cos(a)); if (abs(a) < half) n += k; };
  for (const a of act) look(a.x, a.z, 1);
  for (const c of b.companies) if (c.men > 0) look(c.x, c.z, c.men);
  return n;
}

// fallen: where men have lately gone down, newest last.
export function makeShots({ b, tall, r, eye, fallen = [] }) {
  const T = EYES[eye], side = () => (r() < .5 ? -1 : 1), lens = f => (tall() ? min(70, f * 1.36) : f);
  const archers = () => b.companies.filter(c => c.unit === 'archers' && c.men > 6 && c.state === 'line');
  const by = (list, x) => [...list].sort((p, q) => abs(p.x - x) - abs(q.x - x));
  const pick = (x, spread = 3) => { const l = by(archers(), x); return l[Math.floor(r() * min(spread, l.length))]; };
  // From a company's own place: along its front, and out before it.
  const from = (c, right, ahead, y) => [c.x + right * cos(c.face) - ahead * sin(c.face), y, c.z - right * sin(c.face) - ahead * cos(c.face)];
  // Something that moves, followed without a jerk.
  const trail = (x, z, rate = 2.2) => { const o = { x, z, to(p, dt) { if (p) { const k = 1 - exp(-dt * rate); o.x += (p.x - o.x) * k; o.z += (p.z - o.z) * k; } return o; } }; return o; };
  const long = (k = 1) => (T.sec[0] + r() * (T.sec[1] - T.sec[0])) * k;
  const m3 = (a, c, u) => a.map((v, i) => mix(v, c[i], u));

  // ---------------------------------------------------------------- each returns { sec, pace, pose(t, dt, now) } or null
  const MAKE = {
    // Low behind the archers, over their shoulders, arrows going up into the sky.
    behind(s) {
      const c = pick(s.lead?.x ?? 0); if (!c) return null; const d = side(), sec = long(), to = trail(s.lead?.x ?? c.x, -60, .8);
      return { sec, pose: (t, dt, n) => { const u = drift(t / sec); to.to(n.lead && { x: n.lead.x, z: -60 }, dt); return [from(c, d * mix(4.2, -2.2, u), mix(-7.5, -5.6, u), mix(2.3, 3.2, u)), [mix(c.x, to.x, .55), mix(4.2, 2, u), c.z - 48], lens(42)]; } };
    },
    // Down the front of a company, bows bending one after another.
    profile(s) {
      const c = pick(s.lead?.x ?? 0); if (!c) return null; const d = abs(c.x) > 45 ? -Math.sign(c.x) : side(), sec = long(.9), w = c.front / 2;
      return { sec, pace: .85, pose: t => { const u = drift(t / sec); return [from(c, d * mix(w + 3.4, w + 1.2, u), mix(3.4, 2.3, u), mix(1.45, 1.75, u)), from(c, -d * mix(1.5, 4, u), mix(-.4, .6, u), 1.65), lens(35)]; } };
    },
    // Their faces, seen over the points of the stakes.
    faces(s) {
      const c = pick(s.lead?.x ?? 0); if (!c || s.near < 26) return null; const d = side(), sec = long(.9);
      return { sec, pace: .85, pose: t => { const u = drift(t / sec); return [from(c, d * mix(8, 1.5, u), mix(11.5, 8.6, u), mix(1.3, 1.9, u)), from(c, d * mix(1.5, -1, u), 0, mix(2.1, 1.8, u)), lens(33)]; } };
    },
    // From behind the stakes as the horses come.
    stakes(s) {
      if (!s.riders || s.riders.front < -78) return null; const c = by(archers(), s.riders.x)[0]; if (!c) return null; const d = -Math.sign(c.x || 1), sec = long(1.15), to = trail(s.riders.x, s.riders.front, 3);
      return { sec, hold: true, pose: (t, dt, n) => { const u = drift(t / sec); to.to(n.riders && { x: n.riders.x, z: n.riders.front }, dt); return [from(c, d * mix(6.2, 4.6, u), mix(1.7, 2.4, u), mix(1.25, 1.5, u)), [to.x, 1.7, min(to.z, c.z - 9)], lens(44)]; } };
    },
    // Along the line of points, for the crash.
    crash(s) {
      if (!s.riders || s.riders.front < -46 || s.riders.front > -7) return null; const c = by(archers(), s.riders.x)[0]; if (!c) return null; const d = -Math.sign(c.x || 1), g = b.data.stakeGap, sec = 5.5;
      const to = trail(s.riders.x, s.riders.front, 4), x0 = s.riders.x, z0 = c.z - g;
      return { sec, hold: true, pace: .75, pose: (t, dt, n) => { const u = drift(t / sec); to.to(n.rider, dt); return [[x0 + d * mix(14, 10.5, u), mix(1.4, 1.95, u), z0 - mix(4.5, 1.5, u)], [mix(x0, to.x, .7), 1.35, clamp(to.z, z0 - 16, z0 + 5)], lens(40)]; } };
    },
    // Riding with them.
    escort(s) {
      if (!s.riders || s.riders.front > -26 || s.riders.n < 3) return null; const o = trail(s.rider.x, s.rider.z, 5), d = -Math.sign(s.rider.x || 1) * (r() < .75 ? 1 : -1), sec = min(long(), 7.5);
      return { sec, pace: .8, pose: (t, dt, n) => { const u = drift(t / sec); o.to(n.rider, dt); return [[o.x + d * mix(9.5, 7, u), mix(1.5, 2.1, u), min(-9, o.z + mix(7.5, 1.5, u))], [o.x - d * .5, 1.7, o.z - 1.5], lens(35)]; } };
    },
    // Behind the riders, the English line rising ahead.
    chase(s) {
      const g = s.riders || s.group; if (!g || g.front > -34) return null; const o = trail(g.x, g.back, 2.5), to = trail(g.x, 0, 1), sec = long(.9), d = side();
      return { sec, pose: (t, dt, n) => { const u = drift(t / sec), q = n.riders || n.group; o.to(q && { x: q.x, z: q.back }, dt); to.to(q && { x: q.x * .8, z: 0 }, dt); return [[o.x + d * mix(6.5, 4, u), mix(3.4, 4.6, u), o.z - mix(6, 9, u)], [to.x, 3, min(0, o.z + 55)], lens(38)]; } };
    },
    // Before the men on foot, giving ground as they come.
    walkers(s) {
      const g = s.walkers; if (!g || g.front > -30 || g.n < 4) return null; const o = trail(s.foot.x, s.foot.z, 1.6), d = -Math.sign(s.foot.x || 1), sec = long(), pl = s.foot.def.armour === 'plate';
      return { sec, pace: pl ? 1 : .85, pose: (t, dt, n) => { const u = drift(t / sec); o.to(n.foot, dt); return [[o.x + d * mix(6.5, 3.4, u), mix(1.35, 1.95, u), min(-6, o.z + mix(12.5, 9, u))], [o.x - d * .8, 1.45, o.z - 3], lens(33)]; } };
    },
    // Among the French, the arrows coming down.
    under(s) {
      const g = s.walkers || s.group; if (!g || g.front > -30 || g.n < 5 || g.front < -170) return null; const o = trail(g.x, g.back, 1.4), sec = long(), d = side();
      return { sec, pose: (t, dt, n) => { const u = drift(t / sec), q = n.walkers || n.group; o.to(q && { x: q.x, z: q.back }, dt); return [[o.x + d * mix(5, 2, u), mix(2.5, 3.6, u), o.z - mix(5.5, 7.5, u)], [o.x * .85 - d * 2, mix(8, 3.2, u), o.z + 40], lens(44)]; } };
    },
    // The arrow storm from beneath, looking back up at the line that sends it.
    storm(s) {
      if (s.near < 45 || !s.lead) return null; const x = s.lead.x * .7, sec = long(.9), d = side();
      return { sec, pace: .9, pose: t => { const u = drift(t / sec); return [[x + d * mix(7, 2, u), mix(1.3, 2, u), mix(-34, -30, u)], [x * .8 - d * 2, mix(9, 5, u), 0], lens(46)]; } };
    },
    // One volley, from the string to the ground.
    volley(s) {
      const c = pick(s.lead?.x ?? 0, 2); if (!c || !s.lead || s.near < 48 || s.near > 175) return null;
      let f = null, t0 = 0, sent = false; const sec = 9, base = from(c, 2, -6, 2.6);
      return { sec, hold: true, pose: (t, dt, n) => {
        if (!f) {
          if (!sent && t > .5 && S.volleyReady(b)) { const p = S.volleyTarget(b); if (p) { S.volleyAt(b, p.x, p.z); sent = true; } }
          f = b.flights.filter(o => o.from === c.id && o.land - b.t > 1.2).sort((p, q) => q.n - p.n)[0] || null; t0 = b.t;
          return [base, [mix(c.x, n.lead?.x ?? c.x, .5), 6, c.z - 45], lens(44)];
        }
        const all = max(1, f.land - t0), u = clamp((b.t - t0) / all, 0, 1.6), k = ease(u) * .9, h = 1.226 * f.t * f.t;      // how high the shafts climb
        const dx = f.x - f.sx, dz = f.z - f.sz, L = max(1, hypot(dx, dz)), ax = dx / L, az = dz / L, w = clamp((b.t - t0) / 1.1, 0, 1);
        const e = [f.sx + dx * k - ax * 7, 3 + 4 * h * k * (1 - k) + .6 * u, f.sz + dz * k - az * 7], a = [f.x, 1.2, f.z];
        return [m3(base, e, ease(w)), m3([mix(c.x, f.x, .5), 6, c.z - 45], [mix(e[0] + ax * 30, a[0], ease(u)), mix(e[1] + 3, 1.2, ease(u * 1.15)), mix(e[2] + az * 30, a[2], ease(u))], ease(w)), lens(46)];
      } };
    },
    // Close on the hand to hand fight, going slowly round it.
    duel(s) {
      if (!s.hot || s.hot.n < 3) return null; const o = trail(s.hot.x, s.hot.z, 1.2), d = s.hot.x > 25 ? -1 : s.hot.x < -25 ? 1 : side(), q = -.35 + r() * .5, sec = long(1.05), way = side();
      return { sec, pace: .8, pose: (t, dt, n) => { const u = drift(t / sec), g = q + way * mix(-.25, .3, u); o.to(n.hot && hypot(n.hot.x - o.x, n.hot.z - o.z) < 16 ? n.hot : null, dt); const R = mix(11.5, 8.8, u); return [[o.x + d * cos(g) * R, mix(1.9, 2.7, u), o.z + sin(g) * R - 2], [o.x, 1.25, o.z - .5], lens(36)]; } };
    },
    over(s) {
      if (!s.hot || s.hot.n < 5) return null; const o = trail(s.hot.x, s.hot.z, 1), d = side(), sec = long();
      return { sec, pose: (t, dt, n) => { const u = drift(t / sec); o.to(n.hot && hypot(n.hot.x - o.x, n.hot.z - o.z) < 20 ? n.hot : null, dt); return [[o.x + d * mix(16, 9, u), mix(15, 9.5, u), o.z + mix(17, 15, u)], [o.x, .8, o.z - 3], lens(38)]; } };
    },
    // The whole field.
    wide(s) {
      const d = side(), sec = long(1.1), x = (s.lead?.x ?? 0) * .3;
      return { sec, far: true, pose: t => { const u = drift(t / sec); return [[d * mix(50, 34, u), mix(20, 15, u), mix(27, 17, u)], [x - d * 9, 0, mix(-28, -34, u)], lens(39)]; } };
    },
    // Straight down on the crossing arrows.
    top(s) {
      if (!s.lead || s.near > 105) return null;
      // Over the nearest of them while they are far off, then between them and the men they are coming for; never the tops of the trees.
      const at = q => { const z = clamp(q.z * mix(.52, .92, clamp((-q.z - 24) / 26, 0, 1)), -95, -8), w = b.field.halfWidth(z) - 16; return { x: clamp(q.x * .93, -w, w), z }; }, a0 = at(s.lead), to = trail(a0.x, a0.z, .7), sec = long(), d = side(), high = clamp(s.near * .5 + 20, 30, 62);
      return { sec, far: s.near > 60, pose: (t, dt, n) => { const u = drift(t / sec); to.to(n.lead && at(n.lead), dt); return [[to.x + d * mix(9, -5, u), (tall() ? 1.25 : 1) * mix(high, high * .86, u), to.z + mix(high * .42, high * .34, u)], [to.x, 0, to.z], lens(40), d * mix(.05, -.03, u)]; } };
    },
    // Up from the banner until the whole line lies below.
    crane() {
      const d = side(), sec = long(1.25), st = b.standard;
      return { sec, far: true, pose: t => { const u = ease(t / sec) * .8 + .2 * t / sec; return [[st.x + d * mix(7, 13, u), mix(3.2, 24, u), st.z + mix(9, 27, u)], [st.x - d * mix(1, 5, u), mix(4.2, 0, u), mix(st.z - 12, -46, u)], lens(mix(38, 42, u))]; } };
    },
    // From over the French side, the thin line far off.
    valley() {
      const d = side(), sec = long(1.15);
      return { sec, far: true, pose: t => { const u = drift(t / sec); return [[d * mix(38, 22, u), mix(20, 13, u), mix(-128, -104, u)], [d * -4, 1, -8], lens(34)]; } };
    },
    // ---- when nothing presses
    // The ground where they fell, arrows standing in it, and the light behind.
    sun() {
      // Where most of them lie, of a few places looked at.
      let p = { x: (r() - .5) * 40, z: -24 }, most = 0;
      for (let i = 0; i < 9 && fallen.length; i++) { const q = fallen[Math.floor(r() * fallen.length)]; let n = r(); for (const o of fallen) if (hypot(o.x - q.x, o.z - q.z) < 7) n++; if (n > most && q.z < 4) { most = n; p = q; } }
      const d = p.x > 20 ? 1 : p.x < -20 ? -1 : side(), sec = long(1.1);
      return { sec, calm: true, pose: t => { const u = drift(t / sec); return [[p.x + d * mix(-4.5, 3.5, u), mix(1.7, 2.7, u), p.z + mix(11, 8.5, u)], [p.x + d * mix(1.5, -2, u), mix(1.2, 2.2, u), p.z - 26], lens(34)]; } };
    },
    calm() {
      const d = side(), sec = long(1.1);
      return { sec, calm: true, pose: t => { const u = drift(t / sec); return [[d * mix(40, 24, u), mix(2.2, 3.4, u), mix(-31, -26, u)], [d * mix(4, -4, u), 2, 1], lens(32)]; } };
    },
    banner() {
      const d = side(), sec = long(), st = b.standard;
      return { sec, calm: true, pose: t => { const u = drift(t / sec); return [[st.x + d * mix(8.5, 5.5, u), mix(1.6, 2.4, u), st.z + mix(8, 9.5, u)], [st.x - d * .5, mix(3.9, 4.6, u), st.z - 3], lens(35)]; } };
    },
    // A company as it stands, for the council.
    company(s, c = pick(0, 7)) {
      if (!c || c.men <= 0) return null; const d = abs(c.x) > 45 ? -Math.sign(c.x) : side(), sec = min(long(.7), 7);
      return { sec, calm: true, pose: t => { const u = drift(t / sec); return [from(c, d * mix(7.5, 4.2, u), mix(7.4, 5.6, u), mix(1.5, 1.8, u)), from(c, 0, 0, 1.5), lens(34)]; } };
    },
  };

  // ---------------------------------------------------------------- which one now
  const past = [], FAR = new Set(['wide', 'crane', 'valley', 'top']);
  const LISTS = {
    melee: { duel: 5, over: 2.2, profile: .7, top: .7, behind: .8, wide: .5 },
    crash: { crash: 6, stakes: 3 },
    horse: { stakes: 3, escort: 3.4, volley: 2, storm: 1, chase: 1.4, top: .8, behind: 1.4 },
    close: { behind: 2.4, profile: 1.4, under: 2, walkers: 1.6, stakes: 1, top: .8, faces: 1, duel: 1, wide: .6 },
    mid: { volley: 3, behind: 2, under: 2, storm: 1.6, faces: 1.6, profile: 1.4, walkers: 1.4, top: 1, wide: .8, valley: .5 },
    far: { walkers: 2.4, wide: 1.2, crane: 1, valley: 1, chase: 1, behind: 1.2, faces: .8, escort: 2 },
    calm: { sun: 2, calm: 2, banner: 1.4, crane: 1, wide: .5, company: 1 },
  };
  const mood = s => {
    if (!s.lead) return 'calm';
    if (s.hot && s.hot.n >= 4) return 'melee';
    if (s.riders && s.riders.front > -42 && s.riders.n > 2) return 'crash';
    if (s.riders && s.riders.front > -120 && s.riders.n > 2) return 'horse';
    return s.near < 48 ? 'close' : s.near < 135 ? 'mid' : 'far';
  };
  function next(s, want = null, ...more) {
    if (want) { const m = MAKE[want](s, ...more); if (m) { past.push(want); return { name: want, pace: 1, ...m }; } }
    const list = Object.entries(LISTS[mood(s)]).map(([k, w]) => [k, w * (T.more[k] ?? 1) * (past.at(-1) === k ? .02 : past.slice(-3).includes(k) ? .25 : past.slice(-6).includes(k) ? .7 : 1) * (FAR.has(k) && FAR.has(past.at(-1)) ? .2 : 1) * (.4 + r())]).sort((p, q) => q[1] - p[1]);
    for (const [k] of [...list, ['wide', 0]]) { const m = MAKE[k](s); if (m) { past.push(k); if (past.length > 12) past.shift(); return { name: k, pace: 1, ...m }; } }
  }
  return { next, mood, temper: T };
}
