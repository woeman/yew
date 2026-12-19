(async function(){
 const field=document.querySelector('#field'),ui=document.querySelector('#ink'),
       c=ui.getContext('2d'),status=document.querySelector('output');
 let state={phase:'intro',t:0,s:order(),mode:'watch',mute:false};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w,h,down=null,prev=0,dirty=true,breach=false,won=false,pixelLimit=810000,slow=0;
 const buttons={},sound=signals(media);
 const keys=['begin','fire','camera','pause','resume','sound','restart','back'];
 function command(id){
  if(id==='sound'){state.mute=!state.mute;sound.sync(state)}
  if(id==='camera'){state.mode=state.mode==='watch'?'ridge':'watch';dirty=true}
  if(id==='begin'||id==='restart'){
   state.s=order();state.t=0;state.phase='play';breach=won=false;
   dirty=true;prev=0;sound.sync(state)
  }
  if(id==='back'){state.phase='intro';state.t=0;state.s=order();dirty=true;sound.stop()}
  if(id==='pause'&&state.phase==='play'){
   cancel();state.phase='pause';sound.stop();dirty=true
  }else if(id==='resume'&&state.phase==='pause'){
   state.phase='play';prev=0;sound.sync(state);dirty=true
  }
  hud()
 }
 function draw(id){
  if(state.phase==='play'&&down===null&&nock(state.s,state.t))down=id
 }
 function cancel(){state.s.draw=null;down=null}
 function shoot(id){
   if(id===null||down!==id)return;
   down=null;
   let shot=loose(state.s,state.t);
   if(shot&&!state.mute){
    sound.cue('release');
    if(shot.targets.length)sound.cue('hit',shot.flight,[.61,.86,1.1][state.s.shots.length-1])
   }
 }
 for(let id of keys){
   let b=buttons[id]=document.createElement('button');
   b.hidden=true;document.body.appendChild(b);
   if(id!=='fire')b.onclick=()=>command(id);
   else{
    b.onpointerdown=e=>{
      if(e.button!==0||down!==null)return;
      draw(e.pointerId);
      if(down===e.pointerId)b.setPointerCapture(e.pointerId)
    };
    b.onpointerup=e=>shoot(e.pointerId);
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointercancel=b.onlostpointercapture=e=>{if(e.pointerId===down)cancel()};
    b.onkeydown=e=>{if(e.code==='Enter'){e.preventDefault();draw('enter')}};
    b.onkeyup=e=>{if(e.code==='Enter')shoot('enter')};
   }
 }
 window.addEventListener('keydown',e=>{
   if(e.repeat)return;
   if(e.key==='Escape')command(state.phase==='pause'?'resume':'pause');
   if(e.code==='Space'){
     if(e.target instanceof HTMLButtonElement&&e.target!==buttons.fire&&e.target.matches(':focus-visible'))return;
     e.preventDefault();draw('key')
   }
 });
 window.addEventListener('keyup',e=>{if(e.code==='Space')shoot('key')});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)command('pause')});
 window.addEventListener('blur',()=>command('pause'));
 function resize(){
  w=innerWidth;h=innerHeight;
  let ratio=Math.min(2,devicePixelRatio||1),d=Math.min(ratio,Math.sqrt(pixelLimit/(w*h)));
  field.width=Math.round(w*d);field.height=Math.round(h*d);
  ui.width=Math.round(w*ratio);ui.height=Math.round(h*ratio);
  c.setTransform(ui.width/w,0,0,ui.height/h,0,0);
  let safe=getComputedStyle(document.body);
  state.top=parseFloat(safe.paddingTop)||0;state.bottom=parseFloat(safe.paddingBottom)||0;
  dirty=true
 }
 function hud(){
  if(!w)return;
  c.clearRect(0,0,w,h);
  const hits=orders(c,w,h,state);
  for(let [id,b] of Object.entries(buttons)){
    let rect=hits[id];b.hidden=!rect;
    if(!rect)continue;
    const [x,y,W,H,label]=rect;
    const spec=x+','+y+','+W+','+H+','+label;
    if(b.dataset.rect!==spec){
      b.dataset.rect=spec;b.setAttribute('aria-label',label);
      b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+W+'px;height:'+H+'px'
    }
  }
 }
 try{
  let [paint]=await Promise.all([painter(field,media),document.fonts.load('20px Cinzel'),document.fonts.load('18px Fell')]);
  field.addEventListener('webglcontextlost',e=>{e.preventDefault();command('pause');status.hidden=false;status.textContent='Graphics interrupted. Reload to restart.'});
  resize();window.addEventListener('resize',resize);
  function loop(ms){
    const dt=prev?Math.max(0,(ms-prev)*.001):0;prev=ms;
    if(state.phase==='play'){
      if(dt>1.5){command('pause')}
      else{
       state.t=Math.min(16,state.t+dt);
       if(dt>.039&&pixelLimit>370000&&++slow>=11){
        pixelLimit=Math.round(pixelLimit*.66);slow=0;resize()
       }
       const outcomeNow=outcome(state.s,state.t);
       if(!breach&&(outcomeNow.checked||outcomeNow.through)){
        breach=true;if(!state.mute)sound.cue('breach')
       }
       if(state.t>=12.43&&!won&&outcomeNow.held){
        won=true;if(!state.mute)sound.cue('victory')
       }
       if(state.t>=13.3)state.phase='end';
       // Release late holds once no riders remain. A completed shot cannot fire a second time.
       if(outcomeNow.done&&down!==null)cancel();
       dirty=true
      }
    }
    if(dirty){
     if(state.phase==='intro')paint(state.s,.49,'ride',reduced);
     else paint(state.s,state.t,state.mode,reduced);
     hud();dirty=false
    }
    requestAnimationFrame(loop)
  }
  loop(0);status.hidden=true
 }catch(e){status.hidden=false;status.textContent=e.message||'Unable to open the field.';console.error(e)}
})();
