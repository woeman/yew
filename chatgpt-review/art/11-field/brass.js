// Field chrome shares its measurements with the native buttons. The board stays
// the same size between preparation and the wave. Distances are CSS pixels.
let showTrail=save.get('scout',true),activeButton='',focusButton='';
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)');
let fieldCache=null,geometry=null;
const supplyAtlas=['centenar','masterBowman','sergeant','squire','archers','stakes','billmen','ditch','cart','crossbows','garrison','masons','council','spawn','muster','crown'];
function fieldLayout(g,w,h,insetT=0,insetB=0){
 const compact=h-insetT-insetB<680,reverse=g.side==='french-attack';
 const top=insetT+92,bottom=insetB+(compact?119:141),unitY=h-bottom+54;
 const hits={pause:[0,insetT,46,47],route:[0,insetT+47,w,45]};
 let tools=reverse?['muster']:[...g.mode.units];
 if(g.mode.doctrine?.length)tools.push('council');
 const tw=Math.min(w/tools.length,122);
 tools.forEach((k,i)=>hits[k]=[(w-tw*tools.length)/2+tw*i,unitY,tw,h-insetB-unitY]);
 const controls=[];
 if(g.hero)controls.push('hero');
 controls.push('cam','speed');
 if(!reverse && g.mode.units.some(k=>['archers','crossbows'].includes(k)))controls.push('hold');
 const action=g.phase==='build'?'go':g.phase==='wave'&&controls.includes('hold')?'loose':'';
 const W=action?(reverse?w*.5:Math.min(178,w*.369,w-44*controls.length)):0;
 const aw=(w-W)/controls.length;
 controls.forEach((k,i)=>hits[k]=[i*aw,h-bottom,aw,54]);
 if(action)hits[action]=[w-W,h-bottom,W,54];
 return {w,h,top,bottom,insetT,insetB,hits,tools,controls,action,unitY,compact,reverse};
}
function fitField(g,hud,orders,bar,row){
 fieldCache=null;geometry=null;
 if(g.mode.sandbox||R.w<280||R.h<440||!A.orders)return;
 const safe=typeof getComputedStyle==='function'?getComputedStyle(document.getElementById('safe')):null;
 let l=fieldLayout(g,R.w,R.h,parseFloat(safe?.paddingTop)||0,parseFloat(safe?.paddingBottom)||0);
 if(l.h-l.top-l.bottom<212)return;
 const route=h('<button class="scout" aria-label="Show likely routes"></button>');
 const refresh=()=>{route.setAttribute('aria-pressed',String(showTrail));route.setAttribute('aria-label',showTrail?'Hide likely routes':'Show likely routes')};
 route.onclick=()=>{showTrail=!showTrail;save.set('scout',showTrail);refresh()};
 refresh();if(g.phase==='build')hud.append(route);
 for(const [el,height] of [[hud,l.top],[orders,l.bottom]]){
  el.classList.add('engraved');el.style.height=height+'px';
 }
 function target(el,name,offset){
  if(!el||!l.hits[name])return;
  const [x,y,w,h]=l.hits[name];
  Object.assign(el.style,{left:x+'px',top:(y-offset)+'px',width:w+'px',height:h+'px'});
  el.addEventListener('pointerdown',()=>{activeButton=name});
  el.addEventListener('focus',()=>{if(el.matches?.(':focus-visible'))focusButton=name});
  el.addEventListener('blur',()=>{focusButton=''});
 }
 target(hud.querySelector('[data-a=menu]'),'pause',0);
 target(route,'route',0);
 const start=l.h-l.bottom;
 for(const k of l.controls)target(row.querySelector(k==='hold'?'[aria-label="Hold fire"]':'.'+k),k,start);
 if(l.action)target(row.querySelector('.'+l.action),l.action,start);
 l.tools.forEach((k,i)=>target(bar.children[i],k,start));
 geometry=l;focusButton=activeButton='';
 R.pad.top=l.top;R.pad.bottom=l.bottom;R.fit(g)
}
for(const name of ['blur','pointerup','pointercancel'])addEventListener(name,()=>{activeButton=''});
document.fonts?.ready?.then(()=>{fieldCache=null});
function engrave(c,l,g,r){
 const {w,h,top,bottom,unitY,compact,hits,insetT,tools,controls,action,reverse}=l;
 const gold='#e7c184',cream='#fff0cf',line='#ad844f',rust='#ef9771';
 const draw=(t,x,y,size,max,col=cream,font='Fell',style='')=>{
  c.fillStyle=col;c.font=(style?style+' ':'')+size+'px '+font+',Georgia,serif';c.fillText(t,x,y,max)
 };
 const rect=(x,y,a,b,fill)=>{c.fillStyle=fill;c.fillRect(x,y,a,b)};
 function grad(y,h,...cols){const g=c.createLinearGradient(0,y,0,y+h);cols.forEach((s,i)=>g.addColorStop(i/(cols.length-1),s));return g}
 function trace(pts,color,t=1.3,fill=false){
  c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  c.strokeStyle=color;c.lineWidth=t;c.stroke()
 }
 function button(box,on=false){
  const [x,y,W,H]=box,xx=x+W,b=y+H;
  const edge=on?'#f7c980':'#886137';
  trace([x+8,y+4,xx-8,y+4,xx-3,y+9,xx-3,b-9,xx-8,b-4,x+8,b-4,x+3,b-9,x+3,y+9,x+8,y+4],edge,1.1,grad(y,H,...(on?['#ae4936','#791e15','#4b110d']:['#3c2a1c','#1c1612','#100d0b'])));
  rect(x+9,y+6,W-18,.8,on?'#f2c37e99':'#f2c37e45')
 }
 function illustration(id,x,y,size){
  const n=supplyAtlas.indexOf(id),s=A.orders.width/4;
  if(n<0)return;
  c.save();c.beginPath();c.arc(x,y,size/2,0,Math.PI*2);c.clip();
  c.drawImage(A.orders,n%4*s+2,Math.floor(n/4)*s+2,s-4,s-4,x-size/2,y-size/2,size,size);
  c.restore();c.lineWidth=.9;c.strokeStyle='#be995f';c.stroke()
 }
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.lineCap='round';
 const rim=c.createLinearGradient(0,0,w,0);
 ['#74522d','#e8c180','#946c44','#f6d79e','#846438'].forEach((v,i)=>rim.addColorStop(i*.25,v));
 for(const [y,a] of [[0,top],[h-bottom,bottom]]){
  rect(0,y,w,a,grad(y,a,'#382a20','#1c1610','#211a13','#0f0b08'));
  c.save();c.globalAlpha=.125;
  if(A.art.ground)c.drawImage(A.art.ground,0,y,w,a);c.restore();
  rect(0,y,w,1.3,rim);rect(0,y+a-1,w,1,rim)
 }
 const y=insetT+23.5;
 for(const x of [18,25])rect(x,y-7,3.6,15,gold);
 rect(44,insetT+10,1,27,'#cc9a6052');
 const n=Math.max(1,g.waveIndex+1+(g.phase==='build'?1:0)),total=Y.totalWaves(g);
 const stats=[['Wave',Math.min(n,total)+(isFinite(total)?' / '+total:'')]];
 if(!reverse)stats.push([g.mode.resource||'Arrows',g.infiniteArrows?'∞':Math.floor(g.arrows)]);
 stats.push(['Silver',Math.floor(g.silver)],[reverse?'Through':'Lives',reverse?g.through+'/'+((g.currentWave||g.nextWave)?.need??'?'):g.lives]);
 const col=(w-90)/stats.length;
 for(let i=0;i<stats.length;i++){
  let x=45+col*(i+.5); const [k,v]=stats[i];
  draw(k.toUpperCase(),x,y-9,10,col-2,gold,'Cinzel','600');draw(v,x,y+9,16,col-3,cream,'Cinzel','600')
 }
 const wx=w-22;
 c.save();c.translate(wx,y-4);
 const ico=DATA.WEATHER[g.weather].icon;
 if(ico==='sun'){c.beginPath();c.arc(0,0,6,0,7);c.strokeStyle=gold;c.stroke();for(let i=0;i<8;i++){trace([0,9,0,11],gold);c.rotate(Math.PI/4)}}
 else {
  c.beginPath();c.moveTo(-7,2);c.bezierCurveTo(-14,2,-12,-6,-6,-6);c.bezierCurveTo(-5,-14,6,-14,7,-6);c.bezierCurveTo(14,-6,14,2,7,2);c.closePath();c.strokeStyle='#deded5';c.lineWidth=1.5;c.stroke();
  if(ico==='rain')for(let j=-1;j<=1;j++)trace([j*6,5,j*6-2,9],'#b6d5de');
  if(ico==='fog')for(let j of [5,8])trace([-9,j,9,j],'#b6d5de');
 }
 let mud=g.mud.reduce((a,b)=>a+b,0)/g.mud.length;
 rect(-13,13,26,3,'#090704');rect(-13,13,26*Math.min(1,1.6*mud),3,'#b88455');c.restore();
 rect(0,top-45,w,1,rim);
 const yc=top-22;
 if(g.phase==='build'){
  const plan=scoutPlan(g),left=w*.39;
  button([3,top-45,left,44],showTrail);
  draw(showTrail?'Hide routes':'Show routes',left*.5+3,yc+1,17,left-16,cream);
  let legend=[];
  if(plan.foot)legend.push(['Foot',gold]);if(plan.horse)legend.push(['Horse',rust]);
  if(plan.flank||plan.rear)legend.push([plan.rear?'Rear':plan.routes.some(r=>r.spawn==='flank')?'Flank':'Riders',cream]);
  if(!legend.length||!showTrail)draw(reverse?'Muster troops':g.mode.name,(w+left)/2,yc+1,17,w-left-13,gold,'Fell','italic');
  else {
   const dx=(w-left-10)/legend.length;
   legend.forEach(([label,color],i)=>{
    const x=left+7+dx*(i+.5),shift=Math.min(24,dx*.33);
    if(label==='Foot'||label==='Horse'){
     for(let v of label==='Horse'?[-4,1]:[0])trace([x-shift-4+v,yc-5,x-shift+1+v,yc,x-shift-4+v,yc+5],color,2.2)
    }else trace([x-shift-4,yc+6,x-shift-4,yc-7,x-shift+4,yc-7,x-shift+1,yc-4,x-shift+4,yc-1,x-shift-4,yc-1],color,1.2);
    draw(label,x+7,yc+1,17,Math.min(90,dx-16),color)
   })
  }
 }else{
  draw(g.mode.stages?g.mode.stages[g.stageIndex].name:g.mode.name,w*.27,yc+1,17,w*.49,cream,'Fell','italic');
  draw(g.enemies.length+g.spawnQueue.length+' advancing',w*.765,yc+1,16,w*.44,gold);
 }
 for(const k of controls){
  const [x,b,a,j]=hits[k],cx=x+a/2,cy=b+18;
  const on=k==='hero'?r.ui.heroSel:k==='hold'?g.holdFire:false;
  if(on)button(hits[k],true);
  if(x>0)rect(x,b+12,1,29,'#a978454e');
  let name='';
  if(k==='hero'){illustration('crown',cx,cy,23);name=g.hero.def.name.split(',')[0].replace(/^King /,'')}
  if(k==='cam'){
   c.beginPath();c.moveTo(cx-12,cy);c.quadraticCurveTo(cx,cy-14,cx+12,cy);c.quadraticCurveTo(cx,cy+14,cx-12,cy);c.strokeStyle=gold;c.stroke();
   c.beginPath();c.arc(cx,cy,4,0,7);c.fillStyle=gold;c.fill();
   name=cameraViews(g).find(v=>v.id===view.cam)?.name||'Field'
  }
  if(k==='speed'){
   for(const i of [-9,1])trace([cx+i,cy-6,cx+i+8,cy,cx+i,cy+6,cx+i,cy-6],gold,1.1,gold);
   name=g.speed+'×'
  }
  if(k==='hold'){
   trace([cx-6,cy+10,cx+5,cy-9,cx+6,cy-3,cx+1,cy-6,cx+5,cy-9],gold,1.7);
   trace([cx-9,cy+5,cx+8,cy+5],gold,2.6);
   name=on?'Held':'Hold fire'
  }
  draw(name,cx,b+40,14,a-5,cream,k==='speed'?'Cinzel':'Fell',k==='speed'?'600':'')
 }
 if(action){
  const [x,b,a,j]=hits[action],loose=action==='loose',waiting=loose&&g.volley.cd>0;
  button(hits[action],!waiting);
  const text=loose?(waiting?Math.ceil(g.volley.cd)+' s':r.ui.aim?'Aim volley':'Loose!'):reverse?'Sound advance':'Begin wave '+n;
  draw(text,x+a/2,b+j/2+1,18,a-18,cream,waiting?'Cinzel':'Fell',waiting?'600':'')
 }
 for(const id of tools){
  const box=hits[id],[x,y,a,j]=box,cx=x+a/2,b=y+j-3,on=r.ui.placing===id;
  button(box,on);
  const u=g.D.UNITS[id],res=g.reserve.filter(s=>s.unit===id).length;
  const price=id==='council'?'Orders':id==='muster'?'Troops':res?res+' free':Y.unitCost(g,id);
  const name=g.mode.unitNames?.[id]||u?.short||u?.name||(id==='council'?'Council':'Muster');
  const size=Math.min(j-41,a-12,43);
  illustration(id,cx,y+8+size/2,size);
  draw(name,cx,b-25,15,a-9,on?'#ffedbb':cream);
  const metallic=typeof price==='number',shift=metallic?5:0;
  draw(price,cx+shift,b-10.5,metallic?12:13,a-14,metallic&&price>g.silver?'#ff9486':gold,metallic?'Cinzel':'Fell',metallic?'600':'');
  if(metallic){c.beginPath();c.arc(cx-9,b-11.5,3,0,7);c.fillStyle=gold;c.fill()}
 }
 for(const [k,col] of [[focusButton,'#ffe09c'],[activeButton,'#fff0cc66']]){
  if(!hits[k])continue;
  const [x,y,a,b]=hits[k];c.strokeStyle=col;c.lineWidth=2;c.strokeRect(x+2,y+2,a-4,b-4)
 }
 c.restore()
}
function fieldChrome(g,r){
 const l=geometry;if(!l)return;
 const forecast=g.phase==='build'?scoutPlan(g):{};
 const key=[g.modeId,g.stageIndex,g.weather,g.phase,g.waveIndex,Math.floor(g.arrows),g.lives,g.through,g.silver,g.speed,g.holdFire,g.enemies.length+g.spawnQueue.length,Math.ceil(g.volley.cd),g.structs.length,r.ui.placing,r.ui.heroSel,r.ui.aim,view.cam,showTrail,forecast.foot,forecast.horse,forecast.rear,forecast.flank,activeButton,focusButton,g.reserve.length,Math.floor(r.time*2)].join('/');
 const d=r.dpr;
 if(!fieldCache||fieldCache.key!==key){
  const cv=fieldCache?.cv||document.createElement('canvas');cv.width=r.c.width;cv.height=Math.ceil(d*(l.top+l.bottom+3));
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);
  c.save();c.beginPath();c.rect(0,0,l.w,l.top);c.clip();engrave(c,l,g,r);c.restore();
  c.save();c.translate(0,l.top+2-l.h+l.bottom);c.beginPath();c.rect(0,l.h-l.bottom,l.w,l.bottom);c.clip();engrave(c,l,g,r);c.restore();
  fieldCache={cv,key}
 }
 r.ctx.save();r.ctx.setTransform(1,0,0,1,0,0);
 const cv=fieldCache.cv,H=Math.round(l.top*d),B=Math.round(l.bottom*d);
 r.ctx.drawImage(cv,0,0,cv.width,H,0,0,cv.width,H);
 r.ctx.drawImage(cv,0,Math.round((l.top+2)*d),cv.width,B,0,r.c.height-B,cv.width,B);
 r.ctx.restore()
}
