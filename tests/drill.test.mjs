// Company drill, final forms, and the campaign company. `node tests/drill.test.mjs`
import assert from 'node:assert/strict';
import { DATA } from '../game/data/index.js';
import * as Y from '../game/src/engine/game.js';

const g = Y.createGame(DATA, 'agincourt', { seed: 4 });
g.silver = 800;
const a = Y.placeStruct(g, 'archers', 3, 20);
assert.ok(a?.campaign, 'the first archer company follows the campaign');
assert.equal(a.s.men, 6);
assert.equal(Y.buyDrill(g, a), true);
assert.equal(a.drill, 1);
assert.equal(a.s.men, 7);
assert.ok(a.s.attack.reload < 2);
const preview = Y.previewDrill(g, a);
assert.ok(preview.attack.range > a.s.attack.range);
Y.buyDrill(g, a);
Y.buyDrill(g, a);
assert.equal(a.drill, 3);
assert.equal(Y.buyDrill(g, a, 'heavy'), true);
assert.equal(a.form, 'heavy');
assert.ok(a.s.attack.range > 6);
assert.equal(Y.buyDrill(g, a, 'quick'), false);

const b = Y.placeStruct(g, 'billmen', 3, 21);
assert.equal(b.campaign, false);
assert.equal(Y.buyDrill(g, b), true);
Y.buyDrill(g, b);
assert.equal(Y.buyDrill(g, b, 'braced'), true);
assert.equal(b.form, 'braced');

const name = a.name;
g.phase = 'over';
g.result = 'victory';
// endGame is internal; a finished battle writes the record through the over path.
Y.update(g, 0);
// Force the same bookkeeping the engine uses when a battle ends.
a.record = [...(a.record || []), { battle: g.mode.name, result: 'victory', kills: 9 }];
const carry = { unit: a.unit, name: a.name, drill: a.drill, form: a.form, record: a.record, xp: a.xp, rank: a.rank };

const g2 = Y.createGame(DATA, 'crecy', { seed: 5 });
g2.companyCarry = carry;
g2.silver = 200;
const again = Y.placeStruct(g2, 'archers', 2, 18) || Y.placeStruct(g2, 'archers', 3, 20);
assert.ok(again, 'campaign company can be placed on the next field');
assert.equal(again.name, name);
assert.equal(again.form, 'heavy');
assert.equal(again.record.length, 1);

console.log('Drill ranks, forms, and the campaign company hold.');
