// A hoof that is down stays where it was put, at every speed, and never sinks or floats.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../three.module.min.js';
import { rig } from '../mount.js';
import { makeGait } from '../render/hooves.js';
const file = fs.readFileSync(new URL('../assets/MountRig.bytes', import.meta.url));
const bank = rig(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)), { joints, bind, stride } = bank;
const gait = makeGait(bank), now = new Float32Array(stride), world = joints.map(() => new T.Matrix4()), HOOF = [6, 10, 36, 40];
const p = new T.Vector3(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1);
function compose(d) { joints.forEach((J, j) => { world[j].compose(p.fromArray(d, 7 * j), q.fromArray(d, 7 * j + 3), one); if (J.parent >= 0) world[j].premultiply(world[J.parent]); }); }
compose(bind);
const TOE = HOOF.map(j => { const c = new T.Vector3().setFromMatrixPosition(world[j]); return new T.Vector3(c.x, .0095, c.z + .12).applyMatrix4(world[j].clone().invert()); });

// Rides one horse and reports the furthest any planted toe moved, in metres on a horse of natural size.
function ride(speed, { index = 0, size = 1, dt = 1 / 60, secs = 8, turn = 0, recoil = () => 0, fight = 0 } = {}) {
  const h = gait.makeHorse(index), at = [], out = { slip: 0, low: 0, high: 0, jump: 0, blows: 0 }, was = new Float32Array(stride);
  let x = 0, z = 0, yaw = 0, hit = 0;
  for (let t = 0, n = 0; t < secs; t += dt, n++) {
    const v = speed(t); x += Math.sin(yaw) * v * dt; z += Math.cos(yaw) * v * dt; yaw += turn * dt;
    gait.pose(now, h, x, z, yaw, size, t, v, recoil(t), false, fight); compose(now); out.blows += h.blow > .7 && !(hit > .7) ? 1 : 0; hit = h.blow;
    for (const k of now) assert.ok(Number.isFinite(k));
    // The barrel and the neck never jump from one frame to the next.
    if (n) for (const j of [1, 31, 32, 14]) { let c = 0; for (let k = 3; k < 7; k++) c += now[7 * j + k] * was[7 * j + k]; out.jump = Math.max(out.jump, 2 * Math.acos(Math.min(1, Math.abs(c)))); }
    was.set(now);
    HOOF.forEach((j, i) => {
      if (h.air[i]) { at[i] = null; return; }
      p.copy(TOE[i]).applyMatrix4(world[j]);
      const wx = x + (p.x * Math.cos(yaw) + p.z * Math.sin(yaw)) * size, wz = z + (p.z * Math.cos(yaw) - p.x * Math.sin(yaw)) * size, key = h.px[i] + h.pz[i] * 1e3;
      if (at[i]?.key === key) out.slip = Math.max(out.slip, Math.hypot(wx - at[i].x, wz - at[i].z) / size); else at[i] = { key, x: wx, z: wz };
      out.low = Math.min(out.low, p.y); out.high = Math.max(out.high, p.y);
    });
  }
  return { ...out, h };
}
const grips = (r, what, most = .02) => { assert.ok(r.slip < most, `${what}: slipped ${(r.slip * 100).toFixed(1)} cm`); assert.ok(r.low > -.02 && r.high < .03, `${what}: hoof at ${r.low.toFixed(3)} to ${r.high.toFixed(3)}`); };

test('hooves grip at every speed and size', () => {
  for (const size of [1, 1.4]) for (let v = 0; v <= 12; v += .6) for (const index of [0, 1, 2]) grips(ride(() => v, { index, size }), `${v.toFixed(1)} m/s, size ${size}`);
});
test('hooves grip through changes of pace, on a turn, and when few frames are drawn', () => {
  for (const index of [3, 4, 5, 6]) {
    grips(ride(t => 6 + 6 * Math.sin(t * .8 + index), { index, secs: 20 }), 'changing pace');
    for (const v of [2, 4, 8]) grips(ride(() => v, { index, turn: .5 }), 'turning at ' + v);
    for (const v of [2, 4, 8, 12]) grips(ride(() => v, { index, dt: 1 / 10 }), 'ten frames a second at ' + v);
    grips(ride(t => Math.max(0, 8 - Math.max(0, t - 2) * 6), { index, recoil: t => (t > 2 && t < 5 ? 1 : 0) }), 'refusing');
  }
});
test('each gait has its own footfall', () => {
  const beat = v => { const h = gait.makeHorse(1), landed = [[], [], [], []], air = [0, 0, 0, 0]; let none = 0, n = 0;
    for (let t = 0; t < 12; t += 1 / 120) { gait.pose(now, h, 0, v * t, 0, 1, t, v, 0); if (t < 3) { h.air.forEach((a, i) => { air[i] = a; }); continue; } n++; if (h.air.every(a => a)) none++; h.air.forEach((a, i) => { if (air[i] && !a) landed[i].push(h.phase); air[i] = a; }); }
    // The mean moment at which each hoof lands, after the near hind.
    const after = i => { let x = 0, y = 0; for (const f of landed[i]) { const base = landed[2].findLast(b => b <= f + 1e-9); if (base === undefined) continue; x += Math.cos((f - base) * 2 * Math.PI); y += Math.sin((f - base) * 2 * Math.PI); } return (Math.atan2(y, x) / 2 / Math.PI + 1) % 1; };
    return { nf: after(0), of: after(1), oh: after(3), none: none / n }; };
  const near = (a, b) => Math.abs(((a - b + 1.5) % 1) - .5) < .06;
  const walk = beat(1.8); assert.ok(near(walk.nf, .25) && near(walk.oh, .5) && near(walk.of, .75) && walk.none === 0, JSON.stringify(walk));
  const trot = beat(4); assert.ok(near(trot.of, 0) && near(trot.oh, .5) && near(trot.nf, .5), JSON.stringify(trot));
  assert.ok(beat(11).none > .1, 'a gallop has a moment with every hoof in the air');
});
test('a paused battle does not move a horse, and nothing jerks', () => {
  const h = gait.makeHorse(2); for (let t = 0; t < 3; t += 1 / 60) gait.pose(now, h, 0, 4 * t, 0, 1, t, 4, 0);
  const z = h.z, t = h.time; gait.pose(now, h, 0, z, 0, 1, t, 4, 0); const a = Float32Array.from(now); gait.pose(now, h, 0, z, 0, 1, t, 4, 0); assert.deepEqual(a, now);
  for (const index of [0, 7]) { const r = ride(u => Math.max(0, 12 - Math.max(0, u - 3) * 6), { index, recoil: u => (u > 3 ? 1 : 0) }); assert.ok(r.jump < .17, 'turned ' + r.jump); }
});
test('a rider in a hand fight strikes, in no fixed beat, on a horse that keeps its feet', () => {
  const counts = new Set();
  for (let index = 0; index < 12; index++) { const r = ride(() => 0, { index, fight: 1, secs: 20 }); grips(r, 'fighting'); assert.ok(r.blows > 5, r.blows + ' blows'); assert.ok(r.jump < .2, 'turned ' + r.jump); counts.add(r.blows); }
  assert.ok(counts.size > 2, 'all alike'); assert.equal(ride(() => 4).blows, 0);
});
