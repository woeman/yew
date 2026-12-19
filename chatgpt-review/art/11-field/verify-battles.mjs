import fs from 'node:fs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import * as Engine from '../../../game/src/engine/game.js'
import DATA from '../../../game/data/index.js'
import {createCanvas,Image,Path2D} from '@napi-rs/canvas'
const page=fs.readFileSync(new URL('./Yew-Take-the-Field.html', import.meta.url),'utf8')
const js=JSON.parse(page.split('id="game">')[1].split('</script>')[0]).split('<script>')[1].split('</script>')[0]
const testSeed=456
class El{
 constructor(html=''){this.html=html;this.children=[];this.map={};this.classList={toggle(){},contains:n=>html.includes('class="'+n+'"'),add(){}};this.style={setProperty(){}};this.offsetHeight=56;this.dataset={};if(html.includes('<img'))assert(html.includes('<img src="data:image/'))}
 set innerHTML(s){this.children=[];this.content={firstElementChild:new El(s)}}
 querySelector(s){return this.map[s]??=new El(s)}
 querySelectorAll(s){return s==='.res'?[new El()]:[]}
 remove(){if(this.root)this.root.children=this.root.children.filter(x=>x!==this)}
 append(...els){this.children.push(...els);for(let e of els)e.root=this}
 prepend(...els){this.children.unshift(...els)}
 setAttribute(){}
 addEventListener(){}
}
function trial(y,d,id){
 const g=y.createGame(d,id,{seed:testSeed})
 if (id==='french') y.addToMuster(g,'footman',3)
 else {
  let u=g.mode.units[0]
  outer:for(let k=1;k<g.W-1;k++)for(let h=1;h<g.H-1;h++)if(y.placeStruct(g,u,k,h))break outer
 }
 if(id==='sandbox')y.spawnEnemy(g,'knight')
 y.startWave(g)
 for(let i=0;i<325;i++)y.update(g,.05)
 return JSON.stringify([g.t,g.lives,g.silver,g.arrows,g.waveIndex,g.stats,g.weather,g.phase,g.enemies.map(e=>[e.x,e.y,e.hp]),g.structs.map(s=>[s.tx,s.ty,s.hp])])
}
for(const [id,m] of Object.entries(DATA.MODES)){
 const ui = new El(), cv=Object.assign(createCanvas(390,844),{clientWidth:390,clientHeight:844,addEventListener(){}})
 let frames=[],messages=[],store={},imgs=[]
 const env={Path2D,Image:class extends Image{
   set src(s){assert.match(s,/^data:image\//);imgs.push(this);super.src=Buffer.from(s.split(',')[1],'base64')}
  },matchMedia:()=>({matches:false}),document:{getElementById:x=>x==='view'?cv:ui,createElement:t=>t==='canvas'?createCanvas(1,1):new El(),documentElement:new El()},
  setTimeout(){},clearTimeout(){},requestAnimationFrame:f=>frames.push(f),addEventListener(){},console,performance,parent:{postMessage:m=>messages.push(m)},
  localStorage:{setItem(k,v){assert(k.startsWith('yew:study:'));store[k]=v},getItem(k){assert(k.startsWith('yew:study:'));return store[k]}}}
 env.window=env
 vm.runInNewContext(js.replace('__YEW_MODE__',id),env)
 for(let n=0;n<180&&!frames.length;n++)await new Promise(r=>setTimeout(r,20))
 assert.equal(frames.length,1)
 assert.equal(env.Yew.game.modeId,id)
 assert.equal(store['yew:study:lastMode'],JSON.stringify(id))
 assert(imgs.every(im=>im.width>0))
 let hud=ui.children.find(x=>x.classList.contains('hud'))
 const card=ui.children.find(x=>x.classList.contains('card-back'))
 if(card) card.querySelector('.btn').onclick()
 frames.shift()(16)
 assert(cv.getContext('2d').getImageData(195,422,1,1).data[3]>0)
 assert.equal(trial(env.Yew,env.Yew.DATA,id),trial(Engine,DATA,id))
 hud.querySelector('[data-a=menu]').onclick()
 let sheet=ui.children.find(x=>x.classList.contains('sheet-back'))
 sheet.querySelector('[data-a=paths]').onclick()
 assert.equal(store['yew:study:scout'],'false')
 sheet=ui.children.find(x=>x.classList.contains('sheet-back'))
 sheet.querySelector('[data-a=cards]').onclick()
 assert.equal(store['yew:study:cards'],'false')
 sheet=ui.children.find(x=>x.classList.contains('sheet-back'))
 sheet.querySelector('[data-a=map]').onclick()
 assert.equal(JSON.stringify(messages),JSON.stringify([{type:'yew-exit',screen:m.main?'map':'title',mode:id}]))
 console.log(id,'OK',imgs.length,'images decoded',m.main?'map':'title')
}
