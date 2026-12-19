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
   const y=T+(compact?27:Math.min(H*.128,114));
   text('A G I N C O U R T    ·    1 4 1 5',cx,y,small?10:12,'Cinzel',gold);
   title('The Shield Wall',y+(compact?28:41),compact?24:Math.min(38,w/11.3));
   shade(h,bottom-(compact?98:173),.83);
   if(!compact)text('Break all three companies.',cx,bottom-135,21,'Fell');
   text(compact?'Break all three. Tap when open.':'Four volleys before they reach the stakes.',cx,bottom-(compact?65:108),small?15:17,'Fell');
   const D=compact?46:56;
   control('begin','Take command',cx-109,bottom-D-(compact?0:25),218,D,1);
   if(!compact)text('Tap a company when its shields drop.',cx,bottom-3,15,'Fell',gold)
 }else if(phase==='end'||phase==='pause'){
   const end=phase==='end',o=outcome(s,t),y=T+H*.5+(end&&h>w?Math.min(H*.215,Math.max(0,H*.5-135)):0);
   shade(y,y-236,.55);shade(y,y+228,.55);
   let W=Math.min(356,w-24);
   path(scroll(cx-W/2,y-114,W,228,16),'#121412ef',gold);
   title(!end?'Orders':o.held?'The line held':'Line broken',y-73,26);
   text(end?o.broken+' of 3 broken   ·   '+s.shots.length+' of 4 volleys':'Tap a company marked Open.',cx,y-27,16,'Fell');
   control(end?'restart':'resume',end?'Try again':'Resume',cx-99,y-4,198,49,1);
   control('back','Withdraw',cx-80,y+53,160,44);
 }else{
   function crest(x,y,i,d){
    const points=[[-10,-11],[10,-11],[9,1],[5,7],[0,11],[-5,7],[-9,1]];
    const pos=pts=>pts.map(([u,v])=>[x+u*d,y+v*d]);
    path(pos(points),['#153967','#792822','#1b1919'][i],gold,1);
    if(i===0)for(let [u,v] of [[-4,-5],[4,-5],[0,2]])diamond(x+u*d,y+v*d,1.7*d,gold);
    if(i===1)path(pos([[-9,-10],[-4,-10],[8,0],[7,4]]),cream);
    if(i===2)for(let z of [-7,-2,3])path(pos([[-6,z+3],[0,z],[6,z+3]]),null,gold,1.4)
   }
   control('pause','',w-left-44,top,44,44,0,'Pause');
   c.fillStyle=cream;for(let off of [-5,2])c.fillRect(w-left-22+off,top+14,3.4,16);
   const o=outcome(s,t),ready=t>=s.ready,remaining=4-s.shots.length;
   const distance=Math.ceil(Math.max(0,speed*(deadline-t)));
   text(o.done?(o.held?'The line held':'Line broken'):distance+' m to the stakes',cx,top+14,small?15:17);
   text(remaining+(remaining===1?' volley left':' volleys left'),cx,top+35,15,'Fell',gold);
   for(let i=0;i<4;i++)diamond(cx+(i-1.5)*19,top+52,3.3,i<remaining?gold:ink);
   const ex=w-left-44,ey=top+51;
   control('camera','',ex,ey,44,44,0,mode==='watch'?'View from ridge':'View from line');
   path([[ex+10,ey+22],[ex+17,ey+16],[ex+26,ey+16],[ex+34,ey+22],[ex+26,ey+28],[ex+17,ey+28],[ex+10,ey+22]],null,cream,1.4);
   diamond(ex+22,ey+22,4,gold);
   const W=Math.min(158,(w-34)/3),D=compact?51:72,Y=bottom-D;
   const last=s.shots.at(-1),lead=t+(flight(t)),status=[0,1,2].map(i=>outlook(s,t,i));
   const recent=last&&t>=last.at&&t<last.at+1.08;
   let tip=o.done?(o.held?'The French are falling back':'The stakes have fallen'):recent?
    (last.block?names[last.lane]+' blocked the volley':names[last.lane]+' company broken'):
    !remaining?'Out of arrows':!ready?'Drawing…':lead>=deadline?'Too late to shoot':status.some(a=>['Open','Closing'].includes(a))?'Tap an open company':'Shields up. Wait for a gap.';
   text(tip,cx,Y-20,small?16:18,'Fell',recent&&last.block?'#ffbf9b':cream);
   for(let lane=0;lane<3;lane++){
    const q=status[lane],x=cx-W*.5+(lane-1)*(W+6),mid=x+W/2;
    const out=['Broken','Flying','Too late'].includes(q);
    let lit=ready&&remaining&&!out;
    const clear=q==='Open'||q==='Closing';
    let active=lit&&clear;
    control('lane'+lane,'',x,Y,W,D,active?1:lit?2:0,names[lane]+' · '+q);
    if(!lit)delete hits['lane'+lane];
    if(!compact)crest(mid,Y+18,lane,.91);
    text(names[lane],mid,Y+(compact?17:40),small?14:15,'Cinzel',out?'#b6ad9f':cream);
    text(q,mid,Y+D-15,small?14:15,'Fell',active?'#ffdf9f':out?'#bcb7aa':gold);
    if(!ready&&!out&&remaining){
      const p=sat((t-(s.ready-(last?2.53:1.61)))/(last?2.53:1.61));
      c.fillStyle=gold;c.fillRect(x+10,Y+D-6,(W-20)*p,1.8)
    }
   }
 }
 return hits
}

