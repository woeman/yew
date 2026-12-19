// Exercise the actual engine and the game's original tap/pan handlers through a simulated pointer stream.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {createCanvas} = require('@napi-rs/canvas');
const Y = require('../../../game/src/engine/game.js');
const DATA = require('../../../game/data/index.js').default;
global.document={createElement:()=>createCanvas(1,1)};
global.window={matchMedia:()=>({matches:false})};
const {idx, tileDef} = require('../../../game/src/engine/map.js');
const {Renderer} = require('../../../game/src/render/canvas.js');
const aim = fs.readFileSync(path.join(__dirname,'aim.js'),'utf8');
const main = fs.readFileSync(path.join(__dirname,'../../../game/src/main.js'),'utf8');
const input = main.slice(main.indexOf('function bindInput()'),main.indexOf('function sheet('));

function battle(mode='agincourt',w=390,h=844,dpr=2) {
  const g = Y.createGame(DATA,mode,{seed:6});
  const canvas = createCanvas(w*dpr,h*dpr);
  const r = new Renderer(canvas,{});
  Object.assign(r,{w,h,dpr,pad:{top:51,bottom:151,side:0}});
  r.fit(g);
  const events = {};
  function listen(type,fn) { (events[type] ||= []).push(fn); }
  canvas.addEventListener = listen;
  canvas.getBoundingClientRect = () => ({left:34,top:15});
  canvas.setPointerCapture = () => {};
  const view = {screen:'battle',cam:'field',pan:{x:0,y:0}};
  const traces = [];
  const env = {G:g,R:r,Y,idx,tileDef,view,canvas,document:{},performance,addEventListener:listen,
    refreshTools(){},openUnit:s=>traces.push(s),toast:t=>traces.push(t)};
  vm.runInNewContext(aim + '\n' + input + '\nbindAim(); bindInput(); this.state=()=>aimTouch;',env);
  const fire = (type, x=0, y=0, extra={}) => {
    const p = r.toScreen(x,y);
    let stopped = false;
    const ev = {clientX:p.x+34,clientY:p.y+15,pointerId:4,button:0,stopImmediatePropagation(){stopped=true;},...extra};
    for (const fn of events[type]) { fn(ev); if(stopped) break; }
    return stopped;
  };
  const paint = () => {
    r.ctx.setTransform(dpr,0,0,dpr,0,0);
    r.ctx.fillStyle='#57472b';r.ctx.fillRect(0,0,w,h);
    env.drawAim(r.ctx,g,r);
  };
  r.ui.placing = g.mode.units[0];
  return {g,r,view,traces,env,paint,fire};
}
for (const [w,h,slip] of [[390,844,13],[375,667,11],[320,568,10],[530,960,14]]) {
  const {fire,paint,g,r,traces,env} = battle('agincourt',w,h);
  const money = g.silver;
  fire('pointerdown',4.5,12.5);
  fire('pointermove',4.5 + slip/r.s,12.5);
  assert.equal(env.state().x,4);
  paint();
  assert.equal(g.silver,money);
  assert.equal(g.structs.length,0);
  fire('pointerup',4.5+slip/r.s,12.5);
  assert.equal(g.silver,money - 50);
  assert.equal(g.sAt[idx(g,4,12)].unit,'archers');
  assert(!env.state());
  assert(!r.ui.ghost);
  fire('pointerdown',4.5,12.5); fire('pointerup',4.5,12.5);
  assert.equal(traces.at(-1),g.sAt[idx(g,4,12)]);
  r.ui.placing='stakes';
  fire('pointerdown',3.5,4.5); fire('pointermove',6.6,8.5);
  fire('pointermove',7.03,8.5); paint();
  assert.equal(env.state().x,6);
  fire('pointerup',7.03,8.5);
  assert.equal(g.sAt[idx(g,6,8)].unit,'stakes');
  assert.equal(g.silver,money-60);
  assert.equal(r.ui.placing,'stakes');
  fire('pointerdown',g.hero.x,g.hero.y); fire('pointerup',g.hero.x,g.hero.y);
  assert(r.ui.heroSel);
  assert(!fire('pointerdown',2.5,2.5));
}
for (const stop of ['pointercancel','lostpointercapture','blur','pagehide','resize','keydown','second','wave','move','away','jump','sheet']) {
  const {fire,g,view,paint,r} = battle();
  const money = g.silver;
  fire('pointerdown',4.5,10.5);paint();
  if(stop==='second')fire('pointerdown',5.5,10.5,{pointerId:7,isPrimary:false});
  else if(stop==='wave')g.phase='wave';
  else if(stop==='move')r.ui.moving={};
  else if(stop==='away'){fire('pointermove',-1,10.5);paint();}
  else if(stop==='sheet')view.sheet={};
  else if(stop!=='jump')fire(stop,4.5,10.5,{key:'Escape'});
  fire('pointerup',stop==='away' ? -1 : stop==='jump' ? 7.5 : 4.5,10.5);
  assert.equal(g.silver,money,stop);
}
{
  const {fire,g,r,view,paint,traces}=battle();
  fire('pointerdown',.5,8.5);paint();fire('pointerup',.5,8.5);
  assert.match(traces.at(-1),/wood/);
  g.silver=0;
  fire('pointerdown',5.5,8.5);fire('pointerup',5.5,8.5);
  assert.match(traces.at(-1),/silver/);
  assert.equal(g.structs.length,0);
  view.cam='line';
  assert(!fire('pointerdown',5.5,8.5));fire('pointermove',6.5,8.5);fire('pointerup',6.5,8.5);
  assert(Math.abs(view.pan.x+1)<.00001);
  view.cam='field';r.ui.aim=true;
  assert(!fire('pointerdown',5.5,8.5));
}
for (const mode of Object.keys(DATA.MODES)) {
  const {fire,env,g,r,paint}=battle(mode);
  if(mode==='french') {assert(!fire('pointerdown',4.5,4.5));continue;}
  const id=r.ui.placing;
  const index=g.tiles.findIndex((_,i)=>Y.canPlace(g,id,i%g.W,Math.floor(i/g.W)).ok);
  const x=index%g.W,y=Math.floor(index/g.W);
  assert(index>=0);
  g.reserve.push({unit:id,upgrades:{draw:1}});
  const range=env.aimRange(g,id,x,y,g.reserve[0]);
  const money=g.silver;
  fire('pointerdown',x+.5,y+.5);paint();fire('pointerup',x+.5,y+.5);
  assert.equal(g.silver,money);
  assert.equal(g.reserve.length,0);
  assert.equal(Y.structRange(g,g.sAt[index]),range);
}
console.log('Placement passed at 4 sizes, 12 cancellation cases, invalid ground and funds, pan, hero, volley, all 8 modes, reserve cost and range.');
