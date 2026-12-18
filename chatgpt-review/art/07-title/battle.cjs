// Four seconds of Agincourt from the same embedded modules that ship in the study.
// Run beside gamepack.py with Node, @napi-rs/canvas and Python 3.
const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createCanvas,Image,Path2D,GlobalFonts,loadImage}=require('@napi-rs/canvas')
process.chdir(__dirname)
const page=execFileSync('python3',['-B','-c','from gamepack import gamepack;print(gamepack())'],{maxBuffer:8<<20,encoding:'utf8'})
const js=page.split('<script>')[1].split('</script>')[0]
const env={document:{documentElement:{style:{setProperty(){}}},createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(v){super.src=Buffer.from(v.split(',')[1],'base64')}},
 Path2D,matchMedia:()=>({matches:false}),devicePixelRatio:1,console}
env.window=env
// Capture the frame modules rather than invoking the DOM HUD.
vm.runInNewContext(js.replace("loadModule('src/main.js');","globalThis.getModule=loadModule;"),env)
const mod=env.getModule,Y=mod('src/engine/game.js'),D=mod('data/index.js').DATA
const {Renderer,loadAssets,loadArt}=mod('src/render/canvas.js')
const {cameraTarget}=mod('src/engine/camera.js'),{ICONS}=mod('src/ui/icons.js')
const icons={},gold='#ddba7c',ivory='#fbecd1'
const W=480,H=1040,cv=Object.assign(createCanvas(W,H),{clientWidth:W,clientHeight:H}),ctx=cv.getContext('2d')
const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function text(str,x,y,size,c=ivory,font='Fell'){ctx.font=size+'px '+font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.fillText(String(str),x,y)}
function icon(n,x,y,size=24){ctx.drawImage(icons[n],x-size/2,y-size/2,size,size)}
function strip(y,height){
 let grad=ctx.createLinearGradient(0,y,W,y+height)
 for(let [f,c] of [[0,'#1a1916'],[.42,'#2a231a'],[1,'#171814']])grad.addColorStop(f,c)
 fill(0,y,W,height,grad)
}
function mini(A,n,x,y,size=44){
 const k=A.orders.width/4
 ctx.save();ctx.beginPath();ctx.roundRect(x-size/2,y-size/2,size,size,4);ctx.clip()
 ctx.drawImage(A.orders,n%4*k+2,Math.floor(n/4)*k+2,k-4,k-4,x-size/2,y-size/2,size,size);ctx.restore()
}
function hud(A,g,aim){
 ctx.save();ctx.resetTransform()
 strip(0,53);fill(0,52,W,1,gold);icon('pause',24,26,28)
 text('WAVE',80,17,11,gold,'Cinzel');text((g.waveIndex+1)+'/'+Y.totalWaves(g),80,35,20)
 icon('arrows',142,26);text(g.arrows|0,184,26,22)
 fill(131,42,77,3,'#0d0a07');fill(131,42,77*Math.min(1,g.arrows/1500),3,gold)
 icon('silver',253,26);text(g.silver|0,286,26,22)
 icon('lives',352,26);text(g.lives,382,26,22);icon(D.WEATHER[g.weather].icon,449,22)
 let wet=0;for(let i=0;i<g.mud.length;i+=3)wet+=g.mud[i];fill(435,40,28,3,'#0d0a07');fill(435,40,28*Math.min(1,wet/g.mud.length*160),3,'#b38059')
 strip(891,149);fill(0,891,W,1,gold)
 mini(A,15,53,909,27);text(g.hero.def.name.split(',')[0],53,938,15)
 for(let [name,caption,x] of [['eye','Line',152],['fast',g.speed+'×',236],['hold','Hold fire',318]]){
  icon(name,x,910,22);text(caption,x,938,15)
 }
 const cd=g.volley.cd
 ctx.beginPath();ctx.arc(430,921,25,0,Math.PI*2);ctx.fillStyle=cd?'#372923':'#7c1817';ctx.fill()
 ctx.strokeStyle=aim?'#ffeed8':cd?'#71533b':gold;ctx.lineWidth=aim?3:1.3;ctx.stroke()
 if(cd){ctx.beginPath();ctx.arc(430,921,26,-Math.PI/2,2*Math.PI*(1-cd/Y.volleyCooldown(g))-Math.PI/2);ctx.strokeStyle=gold;ctx.lineWidth=2;ctx.stroke()}
 text('Loose!',430,922,16,cd?'#c8b395':ivory)
 const tools=[...g.mode.units,'council']
 for(const [i,key] of tools.entries()){
  const x=45+i*78,name=D.UNITS[key]?.short||'Council',cost=key==='council'?null:Y.unitCost(g,key)
  fill(x-37,951,74,83,'#19160f');ctx.strokeStyle='#675234';ctx.lineWidth=.9;ctx.strokeRect(x-37,951,74,83)
  if(cost!==null&&g.silver<cost)ctx.filter='grayscale(.73) brightness(.7)'
  mini(A,[4,5,6,7,8,12][i],x,975);ctx.filter='none'
  text(name,x,1008,16)
  if(cost!==null){ctx.beginPath();ctx.arc(x-11,1025,3.25,0,7);ctx.fillStyle=gold;ctx.fill()}
  text(cost??'Orders',x+(cost?4:0),1026,13,cost>g.silver?'#ed9a82':gold)
 }
 ctx.restore()
}
async function main(){
 for(const [i,match] of [...page.matchAll(/data:font\/woff2;base64,([\w+/=]+)/g)].entries()){
  const family=['Fell','FellItalic','Cinzel'][i]
  if(!GlobalFonts.register(Buffer.from(match[1],'base64'),family)){
   const f='../'+['im-fell-english-latin-400-normal','im-fell-english-latin-400-italic','cinzel-latin-600-normal'][i]+'.ttf'
   if(fs.existsSync(f))GlobalFonts.registerFromPath(f,family)
  }
 }
 await Promise.all(Object.entries(ICONS).map(async ([name,data])=>{icons[name]=await loadImage(Buffer.from(data.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" ').replaceAll('currentColor',gold)))}))
 const A=await loadAssets(),r=new Renderer(cv,A),g=Y.createGame(D,'agincourt',{seed:1415})
 await loadArt(A,D.MAPS.agincourt.art)
 const dt=1/24,step=()=>Y.update(g,dt)
 for(const [x,y] of [[3,17],[4,17],[6,17],[8,17],[6,18]])assert(Y.placeStruct(g,'archers',x,y))
 for(let x=3;x<=8;x++)assert(Y.placeStruct(g,'stakes',x,15))
 assert(Y.startWave(g));for(let i=0;g.phase==='wave'&&i<5000;i++)step()
 assert.equal(g.phase,'build');for(const x of [5,7,4])if(g.silver>=50)assert(Y.placeStruct(g,'archers',x,18))
 assert(Y.startWave(g));assert.equal(g.waveIndex,1)
 for(let i=0;i<165;i++)step()
 Object.assign(r.pad,{top:53,bottom:149});r.resize(g)
 const cam=cameraTarget(g,'line',null,{x:0,y:-6.2})
 r.setCamera(g,cam,dt,true)
 fs.mkdirSync('battleframes',{recursive:true})
 let peak=0,first=g.stats.kills
 for(let i=0;i<96;i++){
  if(i===40)console.log('Volley',Y.callVolley(g,5.8,13.2))
  step();r.ui.aim=i>=33&&i<40
  r.setCamera(g,cam,dt);r.draw(g,dt);hud(A,g,r.ui.aim)
  peak=Math.max(g.shots.length,peak)
  if([0,39,50,60,95].includes(i)) console.log(i,g.waveT.toFixed(3),g.shots.length,g.enemies.length,g.stats.kills,g.lives,g.silver,g.arrows)
  fs.writeFileSync('battleframes/'+String(i).padStart(4,'0')+'.jpg',cv.toBuffer('image/jpeg',95))
 }
 console.log('Peak shots',peak,'kills',g.stats.kills-first,cam)
}
main().catch(e=>{console.error(e);process.exitCode=1})
