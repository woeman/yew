// Shared accessible hit targets and canvas artwork. Units are CSS pixels.
function orders(c,w,h,state) {
 const {s,t,phase,mode,mute}=state;
 const T=state.top||0,B=state.bottom||0;
 const H=h-T-B,compact=H<470,cx=w/2,cream='#f6ead3',gold='#d6b373',ink='#141614',hits={};
 const left=8,button=44,top=T+8,bottom=h-B-(compact?9:23);
 const small=w<360;
 const text=(v,x,y,size,font='Cinzel',colour=cream,align='center')=>{
  c.font=size+'px '+font+', serif';c.textAlign=align;c.textBaseline='middle';
  c.fillStyle=colour;c.shadowColor='#000d';c.shadowBlur=4;c.fillText(v,x,y);c.shadowBlur=0
 };
 const path=(pts,fill,stroke,l=1)=>{
  c.beginPath();for(const p of pts)c.lineTo(...p);if(fill)c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
 };
 function scroll(x,y,W,D,k=7){
   return [[x+k,y],[x+W-k,y],[x+W,y+k],[x+W,y+D-k],[x+W-k,y+D],[x+k,y+D],[x,y+D-k],[x,y+k]]
 }
 function diamond(x,y,r,col){path([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],col,gold)}
 function shade(y,z,opacity){
  let f=c.createLinearGradient(0,y,0,z);f.addColorStop(0,'rgba(7,10,12,'+opacity+')');f.addColorStop(.47,'rgba(8,10,11,'+(opacity*.62)+')');f.addColorStop(1,'#08090800');
  c.fillStyle=f;c.fillRect(0,y,w,z-y)
 }
 function control(id,label,x,y,W,D,lit=0,hint=label){
   hits[id]=[x,y,W,D,hint];
   const f=c.createLinearGradient(x,y,x,y+D);
   f.addColorStop(0,lit===1?'#903a28fc':lit===2?'#4f3720fa':'#30322df2');
   f.addColorStop(1,lit===1?'#3f120efa':'#0f1010fa');
   path(scroll(x,y,W,D),f,'#15100c',3);
   path(scroll(x+.7,y+.7,W-1.4,D-1.4),null,gold,1.3);
   path(scroll(x+4,y+4,W-8,D-8,5),null,lit===1?'#e7c08d88':'#987746a2',.8);
   if(label){
     text(label,x+W/2,y+D/2+1,D>48?18:14,'Cinzel',lit===3?'#cdc0a7':cream);
     if(W>154){diamond(x+14,y+D/2,2.4,gold);diamond(x+W-14,y+D/2,2.4,gold)}
   }
 }
 function title(label,y,size){
   text(label,cx,y,size);
   let m=Math.min(w*.33,133);
   for(let s of [1,-1])path([[cx+s*8,y+size*.79],[cx+s*m,y+size*.79]],null,gold);
   diamond(cx,y+size*.79,3.5,gold)
 }
 shade(0,T+(compact?100:163),.88);
 shade(h,h-B-(compact?114:215),.94);
 control('sound','',left,top,button,button,0,mute?'Turn sound on':'Mute');
 const a=left+21,b=top+22;
 path([[a-10,b-4],[a-6,b-4],[a+1,b-10],[a+1,b+10],[a-6,b+4],[a-10,b+4]],cream);
 if(mute){for(let i of [-1,1])path([[a+5,b-4*i],[a+12,b+4*i]],null,gold,1.7)}
 else for(let i of [6,10])path([[a+i*.74,b-i*.64],[a+i,b],[a+i*.74,b+i*.64]],null,gold,1.4)
 if(phase==='intro'){
   let y=T+(compact?32:Math.min(H*.15,116));
   text('A G I N C O U R T    ·    1 4 1 5',cx,y,small?10:12,'Cinzel',gold);
   title('The First Charge',y+(compact?29:42),compact?24:Math.min(37,w/12.1));
   shade(h,bottom-(compact?86:173),.84);
   if(!compact)text('Sixteen riders. Three volleys.',cx,bottom-135,20,'Fell');
   text('The stakes can stop two. Turn the rest.',cx,bottom-(compact?66:107),small?15:17,'Fell');
   let D=compact?46:56;
   control('begin','Take command',cx-109,bottom-D-(compact?0:25),218,D,1);
   if(!compact)text('Hold to draw. Release when in range.',cx,bottom-3,15,'Fell',gold)
 }else if(phase==='end'||phase==='pause'){
   const end=phase==='end',o=outcome(s,t),y=T+H*.5;
   shade(y-149,y+149,.33);
   let W=Math.min(356,w-24);
   path(scroll(cx-W/2,y-114,W,228,16),'#121412ef',gold);
   title(!end?'Orders':o.held?'The line held':'Line broken',y-73,26);
   text(end?o.broken+' turned   ·   '+o.checked+' stopped   ·   '+o.through+' through':'Hold to draw. Release when in range.',cx,y-27,16,'Fell');
   control(end?'restart':'resume',end?'Ride again':'Resume',cx-99,y-4,198,49,1);
   control('back','Withdraw',cx-80,y+53,160,44);
 }else{
   control('pause','',w-left-44,top,44,44,0,'Pause');
   c.fillStyle=cream;for(let off of [-5,2])c.fillRect(w-left-22+off,top+14,3.4,16);
   let o=outcome(s,t),count=ranks-o.broken-o.checked-o.through;
   text(o.done?(o.held?'The line held':'Line broken'):count+' RIDER'+(count!==1?'S':'')+'   ·   '+distance(s,t)+' m',cx,top+15,small?15:17);
   text(o.done?(o.through?o.through+' through':o.checked+' stopped by stakes'):'Volleys remaining',cx,top+37,15,'Fell',gold);
   if(!o.done)for(let i=0;i<3;i++){
    let x=cx+(i-1)*26,y=top+54,col=i<3-s.shots.length?gold:'#332c22';
    diamond(x,y,4.7,col)
   }
   const W=Math.min(244,w-104),D=compact?49:60,y=bottom-D;
   const active=s.draw!==null,progress=active?sat((t-s.draw)/1.18):0;
   const range=distance(s,t)<=66,loaded=t>=s.ready;
   const truth=progress>=1&&range;
   const leftShots=3-s.shots.length;
   let word=o.done?(o.held?'Hold fast':'Overrun'):!leftShots?'Out of arrows':!loaded?'Nocking…':!active?'Hold to draw':progress<1?'Drawing…':range?'Loose!':'Hold…';
   if(!o.done&&leftShots&&loaded)control('fire',word,cx-W/2,y,W,D,truth?1:active?2:0,'Hold to draw, release to shoot');
   else {text(word,cx,y+D/2,18,'Cinzel',gold)}
   if(active){
    let xx=cx-W/2+11;
    c.fillStyle=gold;c.fillRect(xx,y+D-8,(W-22)*progress,2.4)
   }
   let last=s.shots.filter(v=>t>=v.t+v.flight).at(-1),feedback=last&&t-last.t-last.flight<.89;
   const tip=o.done?'':feedback?(last.targets.length?last.targets.length+' riders turned':'The arrows fell short'):!leftShots?'Watch the stakes':!range?'Wait until 66 m':truth?'Release now':!loaded?'Prepare the next volley':!active?'Hold until the bow is drawn':'Keep holding';
   if(tip)text(tip,cx,y-16,17,'Fell',truth?gold:cream);
   let X=Math.min(w-52,cx+W/2+8),Y=y+(D-44)/2;
   control('camera','',X,Y,44,44,0,mode==='watch'?'View from ridge':'View from line');
   path([[X+10,Y+22],[X+17,Y+16],[X+26,Y+16],[X+34,Y+22],[X+26,Y+28],[X+17,Y+28],[X+10,Y+22]],null,cream,1.45);
   diamond(X+22,Y+22,4.4,gold)
 }
 return hits
}
