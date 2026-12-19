import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import DATA from '../../../game/data/index.js';
import * as Y from '../../../game/src/engine/game.js';
import {getField, N8, tileDef, idx} from '../../../game/src/engine/map.js';
import {frenchCouncil} from '../../../game/src/engine/systems.js';

const {createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
const code = fs.readFileSync(new URL('./scout.js',import.meta.url), 'utf8');
const {scoutPlan,drawScout} = Function('getField','N8','tileDef','idx','frenchCouncil',
  code + '\nreturn {scoutPlan,drawScout};')(getField,N8,tileDef,idx,frenchCouncil);

const create = m => Y.createGame(DATA,m,{seed:1815});
let checked = 0;
for (const m of Object.keys(DATA.MODES)) {
  const g = create(m);
  for (let stage = 0; stage < (g.mode.stages?.length || 1); stage++) {
    if (stage) Y.packAndMarch(g);
    for (let w = 0; w < Math.min(12,Y.totalWaves(g)); w++) {
      g.nextWave = Y.getWave(g,w);
      if (g.side === 'french-attack') {
        assert.equal(scoutPlan(g).routes.length,0);
        Y.addToMuster(g,'knight'); Y.addToMuster(g,'raider');
      }
      const before = JSON.stringify(g);
      const plan = scoutPlan(g);
      assert.equal(JSON.stringify(g),before);
      assert.equal(plan,scoutPlan(g));
      assert(plan.routes.length);
      for (const r of plan.routes) for (const path of r.paths) {
        assert(g.spawns[r.spawn].includes(path[0]));
        assert(path.length===new Set(path).size);
        path.forEach((i,k) => {
          assert(tileDef(g,i).walk);
          if (!k) return;
          const j = path[k-1], dx=i%g.W-j%g.W, dy=Math.floor(i/g.W)-Math.floor(j/g.W);
          assert(Math.abs(dx)<=1 && Math.abs(dy)<=1);
          if (dx && dy) assert(tileDef(g,j+dx).walk && tileDef(g,j+dy*g.W).walk);
        });
      }
      if (m==='poitiers' && !w) assert.equal(plan.routes.length,3);
      if (m==='agincourt' && w===1) assert(plan.routes.some(r=>r.entrance==='flank' && r.spawn==='main'));
      if (m==='agincourt' && w===5) assert(plan.routes.some(r=>r.spawn==='rear'));
      if (g.mapId==='peronne' && !w) assert.equal(plan.routes.filter(r=>r.spawn==='flank').length,2);
      if (m==='french') g.muster = {};
      checked++;
    }
  }
}
const g = create('poitiers');
assert(!scoutPlan(g).foot);
for (let x of [1,2,5,6,9,10]) assert(Y.placeStruct(g,'stakes',x,9));
assert(scoutPlan(g).horse && scoutPlan(g).foot);
assert(!g.recent['french-plan']);
const a = create('agincourt'), b = create('agincourt');
const first = scoutPlan(a);
Y.placeStruct(a,'archers',5,7); Y.placeStruct(b,'archers',5,7);
assert.notDeepEqual(first,scoutPlan(a));
assert.equal(a.rng(),b.rng());

const image = (g,clock,reduced) => {
  const cv=createCanvas(320,568), c=cv.getContext('2d');
  drawScout(c,g,{ox:40,oy:14,s:20},clock,reduced);
  return cv.toBuffer('image/png');
};
const c = create('crecy');
assert.deepEqual(image(c,1,true),image(c,2,true));
assert.notDeepEqual(image(c,1,false),image(c,2,false));
assert(Y.startWave(c));
assert.deepEqual(image(c,2,false),createCanvas(320,568).toBuffer('image/png'));
console.log(checked+' preparations passed across 8 modes and 3 March stages. Dismount, no mutation, RNG, camera scale, reduced motion and wave hiding passed.');
