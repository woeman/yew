// Keep the modal and its WebGL canvas mounted until the field behind it is ready.
// A tap skips the remaining animation. The frame may finish loading in either order.
let passage=null;
function settle(){
 if(!passage)return;
 const go=passage;
 passage=null;
 war.classList.toggle('descending',false);
 $('skip').hidden=true;
 $('skip').setAttribute('aria-label','Skip the camera move');
 if(war.open)war.close();
 if(frame===go.child){
  go.child.inert=false;
  if(go.ready){$('loading').hidden=true;go.child.focus()}
 }
 sync()
}
function passTo(id,child){
 const go={child,id,start:performance.now(),progress:0,ready:false,fired:false};
 passage=go;
 war.classList.toggle('descending',true);
 $('skip').hidden=false;$('skip').setAttribute('aria-label','Skip the approach to '+choices[id][0]);
 $('skip').focus({preventScroll:true});
 $('map').getContext('2d').clearRect(0,0,map.width,map.height);
 if(sound)window.playField?.('horn',.78);
 return go
}
function approachFrame(now,w,h){
 if(!passage)return;
 const go=passage,p=go.progress=Math.min(1,(now-go.start)/(flightTime*1000));
 const c=map.getContext('2d');
 const d=Math.min(2,devicePixelRatio||1);
 if(map.width!==Math.round(w*d)||map.height!==Math.round(h*d)){
  map.width=Math.round(w*d);map.height=Math.round(h*d)
 }
 c.setTransform(map.width/w,0,0,map.height/h,0,0);c.clearRect(0,0,w,h);
 locationInk(c,w,h,go.id,p,parseFloat(getComputedStyle($('insets')).paddingBottom)||0);
 if(!go.fired&&p>=.55&&go.id==='agincourt'){
  go.fired=true;if(sound)window.playField?.('volley',.69)
 }
 if(p>=1)settle()
}
war.addEventListener('cancel',e=>{if(passage){e.preventDefault();settle()}});
window.addEventListener('keydown',e=>{
 if(passage&&['Enter','Space'].includes(e.code)){e.preventDefault();e.stopImmediatePropagation();settle()}
},true);
window.fieldSound=(toggle=false)=>{
 if(toggle){sound=!sound;sync();if(!sound)window.playField?.stop()}
 return sound
};
let source;
window.yewLaunch=id=>{
 if(frame||!Object.hasOwn(choices,id))return;
 const travel=war.open&&moving&&!still&&room.available()&&!!approaches[id];
 if(other.open)other.close();
 if(war.open&&!travel)war.close();
 $('loading').hidden=false;$('status').textContent='Taking the field…';
 $('titles').inert=true;window.yewPlaying=true;
 const child=document.createElement('iframe');
 child.title=choices[id][0];child.inert=travel;
 const go=travel?passTo(id,child):null;
 frame=child;sync();
 child.addEventListener('load',()=>{
  if(frame!==child)return;
  if(!child.contentWindow.Yew){
   $('status').textContent='The field could not load in this browser.';settle();return
  }
  if(go&&passage===go){go.ready=true;return}
  $('loading').hidden=true;child.focus()
 });
 source??=JSON.parse($('game').textContent);
 child.srcdoc=source.replace('__YEW_MODE__',id);
 document.body.append(child)
};
