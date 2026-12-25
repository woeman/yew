import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFury } from '../sim/fury.js';

const field = (agents, more = {}) => ({ agents, companies: [], flights: [], march: null, ...more });
const horse = (x, z, speed = 9) => ({ mounted: true, state: 'advance', speed, x, z });
const ear = { x: 0, z: 0, reach: 40 };
const settle = (b, at = ear) => { const f = makeFury(b); for (let i = 0; i < 90; i++) f.tick(1 / 30, at); return f; };

test('an empty field is still', () => { const f = settle(field([])); assert.equal(f.level, 0); assert.equal(f.ground, 0); });

test('more horses, nearer and faster, shake the ground harder', () => {
  const line = (n, z, v) => Array.from({ length: n }, (_, i) => horse(i - n / 2, z, v)), at = (...a) => settle(field(line(...a))).ground;
  assert.ok(at(30, -30, 9) > at(8, -30, 9)); assert.ok(at(30, -20, 9) > at(30, -120, 9)); assert.ok(at(30, -30, 9) > at(30, -30, 2));
  assert.ok(at(30, -20, 9) > .6);
});

test('it comes on fast, dies away slowly, and stays within bounds', () => {
  const b = field(Array.from({ length: 400 }, (_, i) => horse(i % 20, -i % 10))), f = makeFury(b);
  for (let i = 0; i < 15; i++) f.tick(1 / 30, ear);
  const up = f.hooves; assert.ok(up > .8 && f.level <= 1 && f.ground <= 1);
  b.agents.length = 0; for (let i = 0; i < 15; i++) f.tick(1 / 30, ear);
  assert.ok(f.hooves > up * .4); for (let i = 0; i < 150; i++) f.tick(1 / 30, ear); assert.ok(f.level < .02);
});

test('a blow is felt at once and soon over', () => {
  const f = makeFury(field([])); for (let i = 0; i < 9; i++) f.event({ type: 'guns' });
  assert.ok(f.blow > .7 && f.blow <= 1); for (let i = 0; i < 30; i++) f.tick(1 / 30, ear); assert.ok(f.blow < .02);
});
