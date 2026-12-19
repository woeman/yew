(async function(){
 const field=document.querySelector('#field'),ui=document.querySelector('#ink'),
       c=ui.getContext('2d'),status=document.querySelector('output');
 const state={phase:'intro',t:0,s:order(),mode:'watch',mute:false};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let w,h,prev=0,dirty=true,announced=false,pixelLimit=810000,slow=0;
 const buttons={},sound=signals(media);
 const keys=['begin','lane0','lane1','lane2','lane3','lane4','camera','pause','resume','sound','restart','back','film'];
 function command(id){
   if(id.startsWith('lane')&&state.phase==='play'){
     const shot=loose(state.s,state.t,Number(id.slice(-1)));
     if(shot&&!state.mute){
       sound.cue('release');
       sound.cue(shot.lane<2?'wheel':shot.block?'block':'hit',shot.flight)
     }
   }else if(id==='sound'){
     state.mute=!state.mute;sound.sync(state)
   }else if(id==='camera'&&state.phase==='play'){
     state.mode=state.mode==='watch'?'ridge':'watch';dirty=true
   }else if(id==='begin'||id==='restart'||id==='film'){
     const film=id==='film';
     state.t=0;state.s=film?rehearsal(0):order();state.phase=film?'film':'play';
     if(film)state.mode='film';
     announced=false;dirty=true;prev=0;sound.sync(state)
   }else if(id==='back'){
     state.phase='intro';state.mode='watch';state.t=0;state.s=order();dirty=true;sound.stop()
   }else if(id==='pause'&&state.phase==='play'){
     state.phase='pause';sound.stop();dirty=true
   }else if(id==='resume'&&state.phase==='pause'){
     state.phase='play';prev=0;sound.sync(state);dirty=true
   }
   hud()
 }
 for(const id of keys){
   const b=buttons[id]=document.createElement('button');
   b.hidden=true;b.type='button';document.body.appendChild(b);
   b.onclick=()=>{if(!b.hidden)command(id)}
 }
 function interrupt(){command(state.phase==='film'?'back':'pause')}
 window.addEventListener('keydown',e=>{
   if(e.repeat||e.metaKey||e.ctrlKey||e.altKey)return;
   if(e.key==='Escape'){if(state.phase==='pause')command('resume');else interrupt()}
   if(state.phase!=='play')return;
   if(['1','2','3'].includes(e.key)){
     const n=Number(e.key)-1,horse=cavalry(state.s,state.t);
     if(!horse||n<2)command('lane'+(horse?n:n+2))
   }
   if(e.key.toLowerCase()==='v')command('camera')
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
 window.addEventListener('blur',interrupt);
 function resize(){
   w=innerWidth;h=innerHeight;
   const ratio=Math.min(2,devicePixelRatio||1),d=Math.min(ratio,Math.sqrt(pixelLimit/(w*h)));
   field.width=Math.round(w*d);field.height=Math.round(h*d);
   ui.width=Math.round(w*ratio);ui.height=Math.round(h*ratio);
   c.setTransform(ui.width/w,0,0,ui.height/h,0,0);
   const safe=getComputedStyle(document.body);
   state.top=parseFloat(safe.paddingTop)||0;state.bottom=parseFloat(safe.paddingBottom)||0;
   state.left=parseFloat(safe.paddingLeft)||0;state.right=parseFloat(safe.paddingRight)||0;
   dirty=true
 }
 function hud(){
   if(!w)return;
   c.clearRect(0,0,w,h);
   const hits=orders(c,w,h,state);
   for(const id of keys){
     const b=buttons[id],rect=hits[id];
     if(!rect){if(!b.hidden)b.hidden=true;continue}
     if(b.hidden)b.hidden=false;
     const [x,y,W,H,label]=rect;
     const spec=x+','+y+','+W+','+H+','+label;
     if(b.dataset.rect!==spec){
       b.dataset.rect=spec;b.setAttribute('aria-label',label);
       b.style.cssText='left:'+x+'px;top:'+y+'px;width:'+W+'px;height:'+H+'px'
     }
   }
 }
 try{
   const [paint]=await Promise.all([painter(field,media),document.fonts.load('20px Cinzel'),document.fonts.load('18px Fell')]);
   field.addEventListener('webglcontextlost',e=>{e.preventDefault();interrupt();status.hidden=false;status.textContent='Graphics interrupted. Reload to restart.'});
   resize();window.addEventListener('resize',resize);
   function loop(ms){
     const dt=prev?Math.max(0,(ms-prev)*.001):0;prev=ms;
     if(state.phase==='play'||state.phase==='film'){
       if(dt>1.5)interrupt();
       else{
         const film=state.phase==='film';
         state.t=Math.min(film?24:21.6,state.t+dt);
         if(dt>.039&&pixelLimit>370000&&++slow>=11){
           pixelLimit=Math.round(pixelLimit*.66);slow=0;resize()
         }
         if(film){
           if(state.t>=24)command('back');
           else state.s=rehearsal(state.t)
         }else{
           if(state.t>=21&&!announced){
             announced=true;
             if(!state.mute)sound.cue(outcome(state.s,state.t).held?'victory':'breach')
           }
           if(state.t>=21.6)state.phase='end'
         }
         dirty=true
       }
     }
     if(dirty){
       if(state.phase==='intro')paint(state.s,.49,'entry',reduced);
       else paint(state.s,state.t,state.mode,reduced);
       hud();dirty=false
     }
     requestAnimationFrame(loop)
   }
   loop(0);status.hidden=true
 }catch(e){status.hidden=false;status.textContent=e.message||'Unable to open the field.';console.error(e)}
})();
