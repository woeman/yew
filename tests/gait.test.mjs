// How men on foot go (render/gait.js): a foot that is down must not slide, nobody may jerk, and no two men march alike.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMan, tread, spar, shoot } from '../render/gait.js';

const calm = { run: 0, flee: false, fight: 0, tired: 0, mud: 0, duck: 0, ready: 0 };
// Marches a man for some seconds and gives what was seen of him. way(t) is his speed and heading.
function march(man, way, { secs = 12, fps = 60, size = 1, doing = calm, hurry = 1 } = {}) {
  let worst = '', x = 0, z = 0, slip = 0, steps = 0, both = 0, jerk = 0, sway = 0, deep = 0, n = 0, was = null;
  const dt = 1 / fps, down = [null, null];
  for (let t = 0; t < secs; t += dt) {
    const [v, yaw] = way(t); x += Math.sin(yaw) * v * dt; z += Math.cos(yaw) * v * dt;
    tread(man, x, z, yaw, size, t, hurry, doing);
    man.feet.forEach((f, i) => {
      if (f.down) { if (down[i]) slip = Math.max(slip, Math.hypot(f.x - down[i][0], f.z - down[i][1])); else steps++; down[i] = [f.x, f.z]; } else down[i] = null;
      deep = Math.min(deep, f.y - .092);
      for (const k of ['lx', 'lz', 'y', 'roll']) assert.ok(Number.isFinite(f[k]), k);
    });
    if (!man.feet[0].down && !man.feet[1].down) both++;
    const now = [man.hx, man.hy, man.hz, man.bend, man.twist, man.turn, man.neck, man.tip, man.arm];
    if (was && t > 1) { now.forEach((q, k) => { const d = Math.abs(q - was[k]); if (d > jerk) { jerk = d; worst = ['hx', 'hy', 'hz', 'bend', 'twist', 'turn', 'neck', 'tip', 'arm'][k] + ' at ' + t.toFixed(2); } }); sway = Math.max(sway, Math.abs(man.hx)); }
    was = now; n++;
  }
  return { slip, steps, air: both / n, jerk, worst, deep, pace: steps / secs * 60 };
}
const straight = v => () => [v, 0];

test('a planted foot stays where it is, at every pace and size', () => {
  for (const v of [.4, 1, 1.5, 2.2, 2.6]) for (const size of [1, 1.5]) for (const kind of ['plate', 'light']) for (let id = 0; id < 12; id++) {
    const m = march(makeMan(id, kind), straight(v), { size });
    assert.ok(m.slip < 1e-6, `slid ${m.slip} at ${v}`); assert.ok(m.steps > 8, 'he took steps'); assert.ok(m.deep > -.03, 'his foot sank ' + m.deep);
  }
});
test('a walk always has a foot on the ground', () => {
  for (let id = 0; id < 40; id++) assert.equal(march(makeMan(id), straight(1.3)).air, 0);
});
test('men step at the rate of men, and not in time with one another', () => {
  const paces = Array.from({ length: 40 }, (_, id) => march(makeMan(id), straight(1.4), { secs: 20 }).pace), low = Math.min(...paces), high = Math.max(...paces);
  assert.ok(low > 90 && high < 160, `${low} to ${high} steps a minute`); assert.ok(high - low > 15, 'too much alike');
});
test('nobody jerks when he starts, turns, stops, runs or tires', () => {
  const way = t => [t < 2 ? 0 : t < 6 ? Math.min(1.8, (t - 2) * 1.5) : t < 8 ? 2.6 : Math.max(0, 2.6 - (t - 8) * 4), t < 5 ? 0 : Math.sin(t) * .9];
  for (let id = 0; id < 40; id++) for (const doing of [calm, { ...calm, mud: 1, tired: 1, duck: 1 }, { ...calm, run: 1, flee: true }]) {
    const m = march(makeMan(id), way, { doing }); assert.ok(m.jerk < .145, `man ${id} jerked ${m.jerk} ${m.worst}`);
  }
});
test('at ten frames a second, or fast forward, he still keeps his feet', () => {
  for (let id = 0; id < 20; id++) assert.ok(march(makeMan(id), straight(4), { fps: 10, hurry: 1.4 }).slip < 1e-6);
});
test('standing men are never quite still, and settle after a jump in place', () => {
  const m = makeMan(3); march(m, straight(0), { secs: 5 }); tread(m, 50, 50, 1, 1, 5.02, 1, calm);
  for (const f of m.feet) assert.ok(Math.hypot(f.x - 50, f.z - 50) < .5);
  let far = 0; for (let t = 5; t < 40; t += .05) { tread(m, 50, 50, 1, 1, t, 1, calm); far = Math.max(far, Math.abs(m.hx)); }
  assert.ok(far > .01);
});
test('blows and shots come in no fixed beat', () => {
  const a = makeMan(1), gaps = []; let last = 0, from = 0;
  for (let t = 1; t < 60; t += .02) { spar(a, t); if (a.from !== from) { gaps.push(a.from - last); last = from = a.from; } }
  gaps.shift(); assert.ok(gaps.length > 12); assert.ok(Math.max(...gaps) > 1.6 * Math.min(...gaps));
  const b = makeMan(2); for (let t = 0; t < 30; t += .02) { shoot(b, t > 1, t, .02, 6); assert.ok(b.shot >= 0 && b.shot <= 1); }
  assert.ok(b.act > .99);
});
