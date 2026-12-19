// Use the embedded engine, the field renderer and the registered input handlers.
// This fixture supplies a canvas and minimal DOM. No recording hooks ship in the game.
import {createCanvas,GlobalFonts,Image,Path2D} from '@napi-rs/canvas'
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const folder='../10-descent/preamble'
const page=fs.readFileSync('Yew-Take-the-Field.html','utf8')
const js=JSON.parse(page.split('id="game">')[1].split('</script>')[0]).split('<script>')[1].split('</script>')[0]
for(const [f,n] of [['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell'],['im-fell-english-latin-400-italic','Fell']]){
 GlobalFonts.registerFromPath('../../../game/assets/fonts/'+f+'.woff2',n)
}
class Element {
 constructor(html=''){
  this.html=html;this.children=[];this.map={};this.style={setProperty(){}};this.dataset={};
  this.classList={add(){},toggle(){},contains:k=>html.includes('class="'+k+'"')};this.offsetHeight=56
 }
 set innerHTML(s){this.children=[];this.content={firstElementChild:new Element(s)}}
 querySelector(s){return this.map[s]??=new Element(s)}
 querySelectorAll(s){return s==='.res'?[new Element()]:[]}
 setAttribute(k,v){this[k]=v}
 append(...els){this.children.push(...els);for(let e of els)e.root=this}
 prepend(...els){this.children.unshift(...els)}
 addEventListener(){}
 remove(){if(this.root)this.root.children=this.root.children.filter(x=>x!==this)}
}
const cues=[];let j=-1;
async function field(mode){
 const ui=new Element(),ptr={},queue=[];
 const cv=Object.assign(createCanvas(480,1040),{clientWidth:390,clientHeight:845,getBoundingClientRect:()=>({left:0,top:0}),
 addEventListener:(name,fn)=>{(ptr[name]??=[]).push(fn)}});
 const sandbox={Path2D,Image:class extends Image{
  set src(s){super.src=Buffer.from(s.split(',')[1],'base64')}
 },Date:class extends Date{static now(){return 66}},
 document:{getElementById:k=>k==='view'?cv:ui,createElement:k=>k==='canvas'?createCanvas(1,1):new Element(),documentElement:new Element()},
 devicePixelRatio:480/390,matchMedia:()=>({matches:false}),console,performance,
 localStorage:{getItem:k=>k.endsWith(':tutor')||k.endsWith(':cards')?'false':null,setItem(){}},
 parent:{postMessage(){},fieldSound:()=>true,playField:(k,v,pan)=>{if(j>=0)cues.push([j,k,v,pan])}},
 addEventListener(){},requestAnimationFrame:f=>queue.push(f),clearTimeout(){},setTimeout(){}};
 sandbox.window=sandbox;
 vm.runInNewContext(js.replace('__YEW_MODE__',mode).replace('window.Yew = {','window.Yew = { get h(){return {R,view,Y,geometry,hudEls,refreshTools,showCard,scoutPlan}} ,'),sandbox)
 for(let i=0;i<300&&!queue.length;i++)await new Promise(r=>setTimeout(r,25));
 assert(queue.length);const {Yew}=sandbox,g=Yew.game;
 const card=ui.children.find(e=>e.classList.contains('card-back'));
 if(card)card.querySelector('.btn').onclick();
 const draw=()=>queue.shift()(1000+(Math.max(0,j)+1)*1000/24);
 draw()
 const {R,Y}=Yew.h;
 const touch=(key,x,y,drift=0)=>{
  let p=R.toScreen(x,y),stop=false;
  const ev={pointerId:39,clientX:p.x+drift,clientY:p.y,button:0,isPrimary:true,stopImmediatePropagation(){stop=true}};
  for(let fn of ptr[key]){fn(ev);if(stop)break}
 };
 const tool=id=>Yew.h.hudEls.bar.children[g.mode.units.indexOf(id)].onclick();
 const row=()=>ui.children.find(e=>e.classList.contains('orders')).children[0];
 const button=pattern=>row().children.flatMap(e=>e.children).find(e=>e.html.includes(pattern)).onclick()
 const still=name=>fs.writeFileSync(name+'.jpg',cv.toBuffer('image/jpeg',97));
 return {cv,g,Yew,Y,R,touch,tool,draw,button,still}
}
let test=process.argv.includes('test')
const ridge=await field('crecy');ridge.still('Crecy-Routes');
const {g,Yew,Y,R,touch,tool,draw,button,still,cv}=await field('agincourt');
const down=(...a)=>touch('pointerdown',...a),up=(...a)=>touch('pointerup',...a);
const tap=(...a)=>{down(...a);up(...a)}
// Win the first wave through the real engine with a double line.
tool('archers');for(const [x,y] of [[2,9],[9,9],[3,10],[8,10],[5,12],[6,12]])tap(x+.5,y+.5);
assert.equal(g.structs.length,6);button('Begin wave');
for(let n=0;n<1600&&g.phase==='wave';n++)Y.update(g,.05);
assert.equal(g.phase,'build');assert.equal(g.waveIndex,0);assert.equal(g.lives,20);
console.log('First wave',JSON.stringify(g.stats),g.silver,g.structs.length);
const survivors=g.structs.length;

const events=new Map([
 [19,()=>tool('archers')],[25,()=>down(4.5,13.5)],
 [71,()=>{up(4.5,13.5,13);assert.equal(g.sAt[13*g.W+4].unit,'archers')}],
 [78,()=>tool('stakes')],[85,()=>down(10.5,10.5)],
 [98,()=>touch('pointermove',9.5,8.5)],[99,()=>touch('pointermove',8.5,8.5)],
 [109,()=>up(8.5,8.5)],[115,()=>tap(7.5,8.5)],[120,()=>tap(4.5,8.5)],[125,()=>tap(3.5,8.5)],
 [137,()=>{assert.equal(g.structs.length,survivors+5);assert.equal(g.structs.filter(s=>s.unit==='stakes').length,4);button('Begin wave');button('Game speed')}],
 [218,()=>button('Loose volley')],
 [231,()=>{tap(6.2,8.2);assert.equal(g.stats.volleys,1)}],
 [274,()=>button('Game speed')],[275,()=>button('Game speed')]
]);
for(j=0;j<384;j++){
 if(test&&!events.has(j)&&![0,42,91,105,129,146,217,247,297,383].includes(j)){
  Y.update(g,1/24);continue
 }
 events.get(j)?.();draw();
 if(j===0)still('Agincourt-Routes');
 if(j===42)still('Archer-Placement');
 if(j===91)still('Blocked-Tile');
 if(j===129)still('Stakes');
 if(j===247)still('First-Volley');
 if(j===297)still('Mounted-Charge');
 if(!test){
   const image=cv.toBuffer('image/jpeg',96);
   fs.writeFileSync(folder+'/'+String(j+95).padStart(4,'0')+'.jpg',image)
 }
}
console.log('Wave',g.waveIndex+1,JSON.stringify(g.stats),'cues',new Set(cues.map(e=>e[1])));
if(!test)fs.writeFileSync('cues.json',JSON.stringify(cues))

