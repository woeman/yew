/* Offline unit test for the standalone menu and its launch hook.
   Stub only the data shapes that the handlers need. No display or browser. */
const fs=require('node:fs'), vm=require('node:vm'),assert=require('node:assert/strict');
const page=fs.readFileSync('Yew-Title.html','utf8');
const scripts=[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
assert.equal(scripts.length,2);
for(const s of scripts)new vm.Script(s);
assert.ok(!/\b(?:href|src)=["']https?:/.test(page));
const modes=['agincourt','crecy','harfleur','march','poitiers','endless','french','sandbox'];
function test({motion=true,launch=false,saved='bad'}){
 const savedIds={},listeners={},calls=[],events=[];
 class Control{
  constructor(id){this.id=id;this.children=[];this.style={};this.dataset={};this.open=false;this.classList={toggle(){}};this.events={}}
  setAttribute(k,v){this[k]=v}
  addEventListener(k,f){this.events[k]=f}
  insertAdjacentHTML(){}
  append(b){this.children.push(b)}
  showModal(){this.open=true}
  close(){this.open=false;this.events.close?.()}
  querySelector(s){return s==='.room'?null:{cloneNode:()=>new Control()}}
  prepend(){}
 }
 for(const m of page.matchAll(/\bid="([^"]+)"/g)){assert.ok(!savedIds[m[1]]);savedIds[m[1]]=new Control(m[1])}
 const D={getElementById:id=>{assert.ok(savedIds[id],id);return savedIds[id]},createElement:()=>new Control(),querySelectorAll:()=>[],documentElement:new Control(),addEventListener(){},hidden:false};
 const W={matchMedia(){return {matches:!motion,addEventListener(){}}},addEventListener:(k,f)=>listeners[k]=f,yewMotion:on=>events.push(on)};
 if(launch)W.yewLaunch=id=>calls.push(id);
 vm.runInNewContext(scripts[0],{document:D,window:W,localStorage:{getItem:()=>JSON.stringify(saved)}});
 assert.equal(events[0],motion);
 const {campaign,war,markers,orders,begin,more,ways,others,brief,story,march}=savedIds;
 campaign.onclick();assert.ok(war.open);assert.equal(events.at(-1),false);
 assert.equal(war.dataset.choice,saved==='harfleur'?saved:'agincourt');
 assert.equal(markers.children.length,4);assert.equal(ways.children.length,4);
 for(const b of markers.children){
  b.onclick();assert.equal(war.dataset.choice,b.dataset.mode);assert.ok(orders.textContent.length>8);
  assert.equal(markers.children.filter(x=>x['aria-pressed']==='true').length,1);
  begin.onclick();
  if(!launch){assert.ok(brief.open&&story.textContent.length>20);brief.close()}
 }
 war.close();assert.equal(events.at(-1),motion);more.onclick();assert.ok(others.open);
 for(const b of ways.children){b.onclick();if(!launch){assert.ok(brief.open&&story.textContent.length>20);brief.close()}}
 others.close();march.onclick();if(launch)assert.deepEqual(calls,[...modes,'march']);else assert.ok(brief.open&&story.textContent.includes('Somme'));
 savedIds.motion.onclick();assert.equal(events.at(-1),!motion)
}
test({});test({motion:false,saved:'harfleur'});test({launch:true});
console.log('Menu unit tests passed for 8 modes, selection, direct March, saved and invalid IDs, reduced motion and launch hook.');
