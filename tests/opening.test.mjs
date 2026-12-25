// The films before each battle: every battle has one, the camera stays over the field, and the armies on show can be drawn.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OPENINGS } from '../data/openings.js';
import { openingFor, lengthOf, shotAt } from '../opening.js';
import { BATTLES } from '../data/battles.js';
import { CRECY } from '../data/crecy.js';
import { FRENCH_DAY } from '../data/french.js';
import { AGINCOURT, FRENCH } from '../data/agincourt.js';
import { makeEndless } from '../data/endless.js';
import { dailyBattle } from '../data/levels.js';

const FULL = [...Object.values(BATTLES), CRECY, FRENCH_DAY];
test('every battle opens with a film of its own, short enough to sit through', () => {
  for (const D of FULL) {
    const film = openingFor(D), sec = lengthOf(film.shots);
    assert.ok(OPENINGS[D.id], D.id); assert.ok(sec > 10 && sec < 22, `${D.id}: ${sec} s`);
    for (const s of film.shots) assert.ok(s.say.length > 20 && s.say.length < 105, s.say);
  }
});
test('battles that never happened show the field and tell no history', () => {
  for (const D of [makeEndless(AGINCOURT, 1), makeEndless(CRECY, 1), ...[0, 1, 2, 3].map(i => dailyBattle(20000 + i, { ...BATTLES, crecy: CRECY }))]) {
    const film = openingFor(D);
    assert.equal(film.shots.length, 1, D.id); assert.equal(film.shots[0].say, '');
  }
});
test('the camera moves smoothly, above the ground and inside the field', () => {
  for (const D of FULL) for (const [k, s] of openingFor(D).shots.entries()) {
    let last = null;
    for (let u = 0; u <= 1.0001; u += .01) {
      const p = shotAt(s, u, true), at = `${D.id} shot ${k + 1} at ${u.toFixed(2)}`;
      assert.ok(Object.values(p).every(Number.isFinite), at);
      assert.ok(p.y > 1.8 && p.y < 45, `${at}: ${p.y} m up`);
      assert.ok(Math.abs(p.x) < 100 && p.z < 110 && p.z > -D.field.depth - 120, at);
      if (last) {
        assert.ok(Math.hypot(p.x - last.x, p.y - last.y, p.z - last.z) < 2.6, at + ' jumps');
        const turn = Math.atan2(Math.sin(p.yaw - last.yaw), Math.cos(p.yaw - last.yaw));
        assert.ok(Math.abs(turn) * 100 / s.sec < 1.4, `${at} turns too fast`);
      }
      last = p;
    }
  }
});
// render/battle3d.js can draw 420 men in plate, 320 lighter men and 80 horses.
test('the French on show are no more than the field can draw', () => {
  for (const D of FULL) {
    const n = { horse: 0, plate: 0, light: 0 };
    for (const c of openingFor(D).cast) { assert.ok(FRENCH[c.type], c.type); n[FRENCH[c.type].mounted ? 'horse' : c.type === 'footMaa' ? 'plate' : 'light'] += c.n; n.plate += c.banners || 0; }
    assert.ok(n.horse <= 80 && n.plate <= 420 && n.light <= 320, D.id + JSON.stringify(n));
  }
});
