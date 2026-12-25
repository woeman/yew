// The painted interface: every picture ui.css asks for is there, and the offline worker keeps the ones that come late.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MEDALS } from '../data/honours.js';
const at = f => new URL('../' + f, import.meta.url), read = f => fs.readFileSync(at(f), 'utf8');

test('every picture in ui.css is in the repository', () => {
  const urls = [...read('ui.css').matchAll(/url\(\.\/([^)]+)\)/g)].map(m => m[1]);
  assert.ok(urls.length > 20);
  for (const u of new Set(urls)) assert.ok(fs.existsSync(at(u)), u);
});
test('nothing painted for the interface goes unused', () => {
  const used = read('ui.css') + read('play.js');
  for (const f of fs.readdirSync(at('assets/ui'))) assert.ok(used.includes(f) || used.includes(`'${f.replace('.webp', '')}'`), f);
});
test('the offline worker names only pictures that exist', () => {
  const list = read('sw.js').match(/concat\(\[([^\]]+)\]/)[1].match(/[\w-]+/g);
  for (const n of list) assert.ok(fs.existsSync(at(`assets/ui/${n}.webp`)), n);
});
test('every medal has its place on the painted sheet', () => {
  const signs = read('halls.js').match(/const SIGNS = \[([^\]]+)\]/)[1];
  for (const m of MEDALS) assert.ok(signs.includes(`'${m.id}'`), m.id);
});
