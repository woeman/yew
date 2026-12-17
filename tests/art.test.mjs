// Run with node tests/art.test.mjs. No browser or dependencies required.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import DATA from '../game/data/index.js';
import { painting } from '../game/src/ui/paint.js';

const file = name => readFileSync(new URL('../game/' + name, import.meta.url));
const pictures = new Set(['assets/art/title.jpg', 'assets/art/campaign-vellum.webp', 'assets/art/ground-tile.jpg']);
for (const card of Object.values(DATA.HISTORY)) if (card.image) pictures.add('assets/art/' + card.image);
for (const map of Object.values(DATA.MAPS)) if (map.art) pictures.add(map.art);
for (const def of [...Object.values(DATA.UNITS), ...Object.values(DATA.ENEMIES), ...Object.values(DATA.HEROES)]) {
  if (def.sprite) pictures.add('assets/sprites/' + def.sprite + '.png');
}
for (const url of file('css/yew.css').toString().matchAll(/url\(\.\.\/([^)]+)\)/g)) pictures.add(url[1]);
for (const name of pictures) assert.ok(file(name).length, name);
for (const [id, mode] of Object.entries(DATA.MODES)) {
  if (mode.main) assert.ok(mode.pin.x > 0 && mode.pin.x < 1 && mode.pin.y > 0 && mode.pin.y < 1, id);
  for (const unit of mode.units) assert.ok(painting(unit), unit);
}
for (const id of Object.keys(DATA.ADVISORS)) assert.ok(painting(id), id);
// Both atlases use pixel coordinates for extracting objects in the renderer.
for (const [name, size] of [['orders',768], ['landscape',1254]]) {
  const b = file('assets/art/' + name + '.webp');
  assert.equal(b.toString('ascii', 12, 16), 'VP8 ');
  assert.equal(b.readUInt16LE(26) & 0x3fff, size, name);
  assert.equal(b.readUInt16LE(28) & 0x3fff, size, name);
}
console.log('Checked all history pictures, landscapes, equipment, adviser portraits, fonts and campaign pins.');
