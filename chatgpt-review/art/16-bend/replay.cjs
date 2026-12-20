'use strict';
// Replay the unmodified embedded engine against a fixed sequence of legal orders.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
function loadEngine(){
 const sources=['orig.html','../15-table-to-field/Yew-From-Table-to-Field.html','../b15/Yew-From-Table-to-Field.html'];
 const file=sources.map(n=>path.join(__dirname,n)).find(n=>fs.existsSync(n));
 const html=fs.readFileSync(file,'utf8');
 const game=html.includes('id="game">')?JSON.parse(html.split('id="game">')[1].split('</script>')[0]):html;
 const begin=game.indexOf('const modules = {'),end=game.lastIndexOf("loadModule('src/main.js');");
 assert(begin>0&&end>begin);
 const load=vm.runInNewContext("'use strict';\n"+game.slice(begin,end)+'\n;loadModule',{structuredClone});
 return {Y:load('src/engine/game.js'),D:load('data/index.js').default,A:load('src/engine/map.js'),S:load('src/engine/systems.js'),camera:load('src/engine/camera.js')}
}

const FPS=24,COUNT=28*FPS;
const mix=(a,b,t)=>a+(b-a)*t;
const shot=(x,y,span)=>({x,y,span});

// One continuous Crécy game. Each frame borrows g until the next next() call.
// Omitted time runs through exactly the same update loop as photographed time.
function* replay(){
 const {Y,D}=loadEngine();
 const g=Y.createGame(D,'crecy',{seed:1346});
 const advance=n=>{for(let k=0;k<n;k++)Y.update(g,1/48)};
 const frame=(view,caption,focus=null,tap=null,camera=null)=>({g,view,caption,focus:focus?.id??null,tap,camera});
 const start=()=>assert(Y.startWave(g));
 const finish=()=>{while(g.phase==='wave'&&g.waveT<150)advance(1);assert.equal(g.phase,'build')};
 const add=(unit,x,y)=>{
  assert(g.mode.units.includes(unit));
  const s=Y.placeStruct(g,unit,x,y);assert(s);return s
 };
 function train(s,upgrade){assert(s.def.upgrades.includes(upgrade));assert(Y.upgradeStruct(g,s,upgrade))}
 const companies=[],stakes=[];
 Y.moveHero(g,4.5,17.5);

 // 00:00–00:06. Four companies across the rear of the lower bend.
 for(let i=0;i<144;i++){
  if([12,28,44,60].includes(i))companies.push(add('archers',[5,6,4,7][companies.length],19));
  if(i<72){
   const s=companies.at(-1);
   yield frame('field','Crécy  ·  Four companies',s,s&&(i-12)%16<9?[s.x,s.y]:null);
  }else{
   const s=companies[i<108?0:1],j=(i-72)%36;
   if(j===11)train(s,'heavyBows');
   yield frame('line','Heavier bows',s,j>=11&&j<21?[s.x,s.y]:null,shot(mix(5.8,6.2,(i-72)/72),19,5.3-(i-72)/72));
  }
  advance(2)
 }
 start();advance(10*48);
 // 00:06–00:10. A threefold march through the hairpin.
 for(let i=0;i<96;i++){
  const t=i/96;
  yield frame('line','The Genoese advance',null,null,shot(4.4+2.65*Math.sin(Math.PI*.72*t),5.9+3.8*t,7.6-2.4*t));
  advance(6)
 }
 // 00:10–00:13. First aimed volley, at the original pace.
 for(let i=0;i<72;i++){
  if(i===48)assert.equal(Y.callVolley(g,5.5,11.5),24);
  yield frame('line','Loose on the bend',null,i>=44&&i<58?[5.5,11.5]:null,shot(5.9,14.7,7.3-i/72));
  advance(2)
 }
 finish();
 // 00:13–00:16. Spend earnings in each build phase and play out the intervening wave.
 for(let i=0;i<36;i++){
  const s=companies[i<18?0:1],j=i%18;
  if(j===3)train(s,i<18?'heavyBows':'draw');
  yield frame('line','Heavier bows II  ·  Faster draw I',s,j>=3&&j<13?[s.x,s.y]:null,shot(5.75+i/72,19,3.9));
  advance(2)
 }
 advance(216);start();advance(24*48);assert.equal(Y.callVolley(g,5.5,11.5),24);finish();
 for(let i=0;i<36;i++){
  if(i%9===1)stakes.push(add('stakes',2+stakes.length%2,14+Math.floor(stakes.length/2)));
  const s=stakes.at(-1);
  yield frame('line','Stake the crossing',s,s?[s.x,s.y]:null,shot(3.6,15.1,5.4+i/36));
  advance(2)
 }
 advance(216);start();advance(5*48);

 // 00:16–00:21. Keep the first mounted knight in shot at double pace.
 let x=1.6,y=4.5;
 for(let i=0;i<120;i++){
  const lead=g.enemies.find(e=>e.def.move==='horse'&&!e.dead);assert(lead);
  x+=(lead.x-x)*.19;y+=(lead.y-y)*.19;
  yield frame('line','The mounted charge',null,null,shot(x,y-.3,4.45+.6*Math.sin(Math.PI*i/120)));
  advance(4)
 }
 // 00:21–00:28. Real time. Show both ends of the volley, then its impact.
 for(let i=0;i<168;i++){
  if(i===12)assert.equal(Y.callVolley(g,3.5,13.25),48);
  const camera=i<54?shot(5.05,15.2,6.8-i/60):shot(3.55,13.2+.4*(i-54)/114,4.7-.9*(i-54)/114);
  yield frame('line',i<54?'Forty-eight arrows':'Hold the line',null,i>=6&&i<21?[3.5,13.25]:null,camera);
  advance(2)
 }
}
module.exports=replay;
Object.assign(replay,{replay,loadEngine,FPS,COUNT});
