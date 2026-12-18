const $=id=>document.getElementById(id);
const war=$('war'),other=$('others'),painting=$('painting'),base=$('gold'),map=$('map');
const choices={
 agincourt:['Agincourt','Plant stakes and hold the gap between the woods.'],
 crecy:['Crécy','Hold the ridge as the French climb the winding road.'],
 harfleur:['Harfleur','Defend the French walls against the English guns.'],
 march:['The March to Calais','Carry your archers and supplies through three stands.'],
 poitiers:['Poitiers','Hold three lanes between the hedges.'],
 endless:['The Long Afternoon','Survive as many waves as you can.'],
 french:['The French Advance','Lead the French attack.'],
 sandbox:['Sandbox','Try any field, enemy or weather.']
};
const campaign=['agincourt','crecy','harfleur','march'];
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const room=installHall(drawControls);
let won={},instant=false;
let moving=!reduced.matches, sound=false, selected='agincourt', pressed=null, focus=null;
let frame=null, loop=0, still=false, lastDraw=-Infinity;
try{const last=JSON.parse(localStorage.getItem('yew:study:lastMode'));if(campaign.includes(last))selected=last}catch{}
function drawControls(){
 if(document.hidden||frame)return;
 const table=war.open,el=table?map:base;
 const w=el.clientWidth,h=el.clientHeight;
 if(w<1||h<1)return;
 const d=Math.min(devicePixelRatio||1,2.5,Math.sqrt(3100000/(w*h)));
 if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){el.width=Math.round(w*d);el.height=Math.round(h*d)}
 const c=el.getContext('2d');
 c.setTransform(el.width/w,0,0,el.height/h,0,0);c.clearRect(0,0,w,h);
 const inset=getComputedStyle($('insets'));
 const opts={safeTop:parseFloat(inset.paddingTop)||0,safeBottom:parseFloat(inset.paddingBottom)||0,
   moving:moving&&!still,sound,t:performance.now()/1000,pressed,focus,selected,still};
 if(table&&room.pan())return;
 if(table&&!room.available()&&(!painting.complete||!painting.naturalWidth))return;
 let hits;
 if(!table)hits=drawGilt(c,w,h,opts);
 else if(room.available()){
  opts.won=won;opts.points=projectedPlaces(pavilionCamera(w,h,0));
  hits=drawInsignia(c,w,h,opts)
 }else hits=drawTable(c,w,h,painting,opts);
 for(const [key,box] of Object.entries(hits)){
  const id=table&&campaign.includes(key)?'pin-'+key:key;
  const b=$(id);
  if(!b)continue;
  const [x,y,a,r]=box;
  Object.assign(b.style,{left:x+'px',top:y+'px',width:a+'px',height:r+'px'});
 }
}
function tick(now){
 loop=0;
 if(!moving||still||document.hidden||frame||other.open)return;
 if(now-lastDraw>130){drawControls();lastDraw=now}
 loop=requestAnimationFrame(tick)
}
function sync(){
 const active=moving&&!document.hidden&&!war.open&&!other.open&&!frame&&!still;
 $('motion').setAttribute('aria-pressed',String(moving));
 $('motion').title=moving?'Pause animation':'Resume animation';
 $('sound').setAttribute('aria-pressed',String(sound));
 $('sound').title=sound?'Mute sound':'Turn sound on';
 window.yewMotion(active);
 room.sync(war.open&&!frame,selected,!moving,instant);
 window.yewSound(sound&&!frame,war.open&&!frame);
 if(loop)cancelAnimationFrame(loop);
 drawControls();loop=requestAnimationFrame(tick);
}
window.yewStill=()=>{still=true;$('motion').hidden=true;sync()};
function mute(){sound=!sound;sync()}
function pause(){if(!still){moving=!moving;sync()}}
$('motion').onclick=pause;$('sound').onclick=mute;
reduced.addEventListener('change',e=>{moving=!e.matches;sync()});
document.addEventListener('visibilitychange',sync);
window.addEventListener('pageshow',sync);
window.addEventListener('resize',drawControls);
painting.addEventListener('load',drawControls);
Promise.all(['600 48px Cinzel','18px Fell','italic 18px Fell'].map(s=>document.fonts.load(s))).then(drawControls,drawControls);
window.addEventListener('keydown',e=>{
 if(!frame&&war.open&&room.pan()&&['Space','Enter'].includes(e.code)){e.preventDefault();room.jump();return}
 if(frame||e.altKey||e.ctrlKey||e.metaKey||e.repeat||war.open||other.open)return;
 if(e.code==='KeyM')mute();
 if(e.code==='KeyP'||(e.code==='Space'&&document.activeElement===document.body)){e.preventDefault();pause()}
});
function choose(id){
 selected=id;room.choose(id);
 const [name,line]=choices[id];
 for(const b of $('markers').children)b.setAttribute('aria-pressed',String(b.dataset.mode===id));
 $('battle').textContent=name+'. '+line;
 $('ride').textContent=id==='march'?'Begin the march':'Begin battle';
 drawControls()
}
function campaignMap(back=false){
 instant=back===true;
 try{won=JSON.parse(localStorage.getItem('yew:study:won'))||{}}catch{won={}}
 for(const b of $('markers').children)b.setAttribute('aria-label',choices[b.dataset.mode][0]+(won[b.dataset.mode]?', won':''));
 choose(selected);war.showModal();sync()
}
function leave(screen='title',id=''){
 if(!frame)return;
 frame.remove();frame=null;window.yewPlaying=false;
 $('loading').hidden=true;$('titles').inert=false;
 if(screen==='map'){
  if(campaign.includes(id))selected=id;room.choose(id);
  campaignMap(true);
 }else{sync();$('campaign').focus({preventScroll:true})}
}
$('cancel').onclick=()=>leave();
window.addEventListener('message',e=>{
 if(!frame||e.source!==frame.contentWindow||e.data?.type!=='yew-exit')return;
 leave(e.data.screen,e.data.mode);
});
let source;
window.yewLaunch=id=>{
 if(frame||!Object.hasOwn(choices,id))return;
 if(other.open)other.close();if(war.open)war.close();
 $('loading').hidden=false;$('status').textContent='Taking the field…';
 $('titles').inert=true;window.yewPlaying=true;
 const child=document.createElement('iframe');
 frame=child;sync();
 child.title=choices[id][0];
 child.addEventListener('load',()=>{
  if(frame!==child)return;
  if(!child.contentWindow.Yew){
   $('status').textContent='The field could not load in this browser.';return;
  }
  $('loading').hidden=true;child.focus();
 });
 source??=JSON.parse($('game').textContent);
 child.srcdoc=source.replace('__YEW_MODE__',id);
 document.body.append(child)
};
for(const [id,[name,line]] of Object.entries(choices)){
 const b=document.createElement('button');b.dataset.mode=id;
 if(campaign.includes(id)){
  b.id='pin-'+id;b.textContent=name;
  b.onclick=()=>choose(id);$('markers').append(b);
 }else{
  b.className='way';b.textContent=name;
  const caption=document.createElement('small');caption.textContent=line;b.append(caption);
  b.onclick=()=>window.yewLaunch(id);$('ways').append(b);
 }
}
$('campaign').onclick=campaignMap;
$('march').onclick=()=>window.yewLaunch('march');
$('more').onclick=()=>{other.showModal();sync()};
$('ride').onclick=()=>window.yewLaunch(selected);
for(const d of [war,other])d.addEventListener('close',sync);
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
other.addEventListener('click',e=>{
 if(e.target!==other)return;
 const b=other.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)other.close()
});
for(const b of document.querySelectorAll('#titles button,#war button')){
 const name=b.dataset.mode||b.id;
 b.addEventListener('pointerdown',()=>{pressed=name;drawControls()});
 b.addEventListener('focus',()=>{if(b.matches(':focus-visible')){focus=name;drawControls()}});
 b.addEventListener('blur',()=>{focus=null;drawControls()});
 b.addEventListener('keydown',e=>{if([' ','Enter'].includes(e.key)){pressed=name;drawControls()}});
}
function release(){if(pressed){pressed=null;drawControls()}}
for(const event of ['pointerup','pointercancel','keyup','blur'])window.addEventListener(event,release);
sync();
