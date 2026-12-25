// The picture is only softened when that really makes frames quicker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makePacer } from '../render/pace.js';
const run = (cost, seconds) => { let sizes = 0; const p = makePacer(() => sizes++); for (let t = 0; t < seconds;) { const dt = cost(p.sharpness); p.tick(dt); t += dt; } return { p, sizes }; };
test('a quick phone keeps the full picture', () => { const { p, sizes } = run(() => 1 / 60, 60); assert.equal(p.sharpness, 1); assert.equal(sizes, 0); });
test('a phone short of pixels gets fewer of them', () => { const { p } = run(s => .045 * s * s, 30); assert.ok(p.sharpness < .8); assert.ok(.045 * p.sharpness ** 2 <= 1 / 40); });
test('if fewer pixels do not help, the full picture comes back and stays', () => { const { p, sizes } = run(() => .04, 60); assert.equal(p.sharpness, 1); assert.equal(sizes, 2); });
test('a pause or a single hitch is not slowness', () => { const { p } = run((() => { let n = 0; return () => ++n % 50 ? 1 / 60 : .1; })(), 60); assert.equal(p.sharpness, 1); });
