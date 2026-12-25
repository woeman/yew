// The title fetches the first battlefield ahead, and the tutors point at buttons that exist.
import { TROOPS } from '../data/french.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FIRST_FIELD } from '../title.js';
import { TUTORS, LESSONS } from '../data/tutor.js';
import { BATTLES } from '../data/battles.js';
import { CRECY } from '../data/crecy.js';
import { FRENCH_DAY } from '../data/french.js';
import { AGINCOURT } from '../data/agincourt.js';
import { makeEndless } from '../data/endless.js';
import { dailyBattle } from '../data/levels.js';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('every file fetched ahead is there', () => {
  assert.ok(FIRST_FIELD.length > 10);
  for (const f of FIRST_FIELD) assert.ok(fs.existsSync(new URL('../assets/' + f, import.meta.url)), f);
});
test('every battle but the battle of the day has a tutor', async () => {
  globalThis.localStorage = { getItem: () => null, setItem() {} };
  const { lessonsFor, firstLesson } = await import('../tutor.js');
  for (const D of [...Object.values(BATTLES), CRECY, FRENCH_DAY, makeEndless(AGINCOURT, 1), makeEndless(CRECY, 1)]) assert.ok(TUTORS[lessonsFor(D)?.who], D.id);
  assert.equal(lessonsFor(dailyBattle(20000, { ...BATTLES, crecy: CRECY })), null);
  assert.equal(firstLesson(BATTLES.harfleur), true);
  assert.equal(firstLesson(BATTLES.corbie), false);
});
test('lessons light up real buttons, in few words', () => {
  const page = read('play.html') + read('french.js') + read('play.js');
  for (const { lessons } of Object.values(LESSONS)) for (const l of lessons) {
    const say = typeof l.say === 'function' ? l.say({ pits: true }) : l.say;
    assert.ok(say.length < 175, l.id + ' is too long: ' + say.length);
    if (typeof l.at !== 'string') continue;
    for (const [, id] of l.at.matchAll(/#([\w-]+)/g)) assert.ok(page.includes(`id="${id}"`) || page.includes(`id = '${id}'`), l.id + ' points at #' + id);
    for (const [, k] of l.at.matchAll(/data-act=(\w+)/g)) assert.ok(new RegExp(`^  ${k}: \\{ label`, 'm').test(page), l.id + ' waits for ' + k);
    for (const [, k, v] of l.at.matchAll(/\[(data-(?!act)\w+)=(\w+)\]/g)) assert.ok(k === 'data-troop' ? v in TROOPS : page.includes(`${k}="${v}"`), l.id + ' points at ' + v);
  }
});
