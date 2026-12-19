// The interactive build and portrait film draw the same controls in CSS pixels.
// A returned rectangle has the form [left, top, width, height, accessible name].
function orders(c,w,h,state){
 const {s,t,phase,mode,mute}=state;
 const T=state.top||0,B=state.bottom||0,L=state.left||0,R=state.right||0;
 const W=w-L-R,H=h-T-B,cx=L+W/2,compact=H<470,small=W<360;
 const top=T+8,bottom=h-B-(compact?9:21),left=L+8,right=w-R-52;
 const cream='#faecd1',gold='#dfbc7b',ink='#141614',muted='#c9bda5',hits={};
 function text(v,x,y,size,font='Cinzel',colour=cream,limit=W-20){
   c.font=size+'px '+font+', serif';c.textAlign='center';c.textBaseline='middle';
   c.fillStyle=colour;c.shadowColor='#000e';c.shadowBlur=4;c.fillText(v,x,y,limit);c.shadowBlur=0
 }
 function path(pts,fill,stroke,line=1){
   c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
   if(fill){c.closePath();c.fillStyle=fill;c.fill()}
   if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
 }
 function scroll(x,y,a,b,k=7){
   return [[x+k,y],[x+a-k,y],[x+a,y+k],[x+a,y+b-k],[x+a-k,y+b],[x+k,y+b],[x,y+b-k],[x,y+k]]
 }
 function diamond(x,y,r,col=gold){path([[x-r,y],[x,y-r],[x+r,y],[x,y+r]],col,gold)}
 function rule(y,u,v){
   for(const k of [-1,1]){
     path([[cx+u*k,y],[cx+v*k,y]],null,'#d9b270be',1);
     diamond(cx+k*u,y,1.7)
   }
 }
 function shade(y,z,opacity){
   const f=c.createLinearGradient(0,y,0,z);
   f.addColorStop(0,'rgba(7,10,12,'+opacity+')');f.addColorStop(.5,'rgba(8,10,11,'+(opacity*.64)+')');f.addColorStop(1,'#08090800');
   c.fillStyle=f;c.fillRect(0,y,w,z-y)
 }
 function control(id,label,x,y,a,b,lit=0,hint=label){
   hits[id]=[x,y,a,b,hint];
   const f=c.createLinearGradient(x,y,x,y+b);
   f.addColorStop(0,lit===1?'#973d26fc':lit===2?'#4f3720fa':'#30322dfa');
   f.addColorStop(.54,lit===1?'#692319fa':lit===2?'#342417fa':'#1c1c19fa');
   f.addColorStop(1,lit===1?'#42120dfc':'#0e0e0dfc');
   path(scroll(x,y,a,b),f,'#100d08',3);
   path(scroll(x+.7,y+.7,a-1.4,b-1.4),'#00000000',lit===1?'#f3ce89':lit===3?'#867153':gold,1.15);
   path(scroll(x+4,y+4,a-8,b-8,5),'#00000000',lit===1?'#e7c08d88':'#98774694',.8);
   if(label){
     text(label,x+a/2,y+b/2+1,b>48?18:14,'Cinzel',cream,a-34);
     if(a>154){diamond(x+14,y+b/2,2.3);diamond(x+a-14,y+b/2,2.3)}
   }
 }
 function crest(x,y,i){
   const point=arr=>arr.map(([u,v])=>[x+u*(i===1?-1:1),y+v]);
   if(i<2){
     // Paired horses face inwards. The eye and reins stay dark against the brass.
     path(point([[-10,10],[-8,3],[-5,-3],[1,-8],[3,-12],[5,-7],[10,1],[8,4],[5,3],[2,0],[1,5],[4,10]]),gold,'#3e2a14');
     path(point([[2,-9],[-4,-8],[-9,-4],[-11,3],[-6,-3]]),cream);
     path(point([[3,-5],[5,-5],[4,-3]]),ink);
     path(point([[-2,5],[3,-2],[7,-3]]),null,'#643e20',1.15);
   }else{
     path(point([[-10,-10],[10,-10],[9,1],[5,7],[0,11],[-5,7],[-9,1]]),['#123864','#841e21','#1b1919'][i-2],gold,1.2);
     if(i===2)for(const [u,v] of [[-4,-5],[4,-5],[0,2]])diamond(x+u,y+v,1.65);
     if(i===3)path(point([[-9,-9],[-4,-9],[8,0],[6,4]]),cream);
     if(i===4)for(const z of [-6,-1,4])path(point([[-6,z+2],[0,z-1],[6,z+2]]),null,gold,1.4)
   }
 }
 if(phase!=='film'){
   shade(0,T+(compact?108:178),.91);
   shade(h,h-B-(compact?117:212),.93)
 }
 control('sound','',left,top,44,44,0,mute?'Turn sound on':'Mute');
 const a=left+21,b=top+22;
 path([[a-10,b-4],[a-6,b-4],[a+1,b-10],[a+1,b+10],[a-6,b+4],[a-10,b+4]],cream);
 if(mute){for(let i of [-1,1])path([[a+5,b-4*i],[a+12,b+4*i]],null,gold,1.7)}
 else for(let i of [6,10])path([[a+i*.74,b-i*.64],[a+i,b],[a+i*.74,b+i*.64]],null,gold,1.4);
 if(phase==='film'){
   control('back','',right,top,44,44,0,'Exit film');
   for(const j of [-1,1])path([[right+14,top+22-8*j],[right+30,top+22+8*j]],null,cream,1.6)
 }else if(phase==='intro'){
   const sz=compact?Math.min(35,W*.105):Math.min(65,W*.126);
   const y=T+(compact?27:Math.min(97,H*.118)),span=Math.min(W*.35,189);
   const titleY=y+sz*.72+10,under=titleY+sz*.70;
   shade(0,under+67,.44);
   text('T H E   B A T T L E   O F',cx,y,compact?11:13,'Cinzel',gold,W-120);
   if(W>=445)rule(y,100,span);
   const gilt=c.createLinearGradient(0,titleY-sz*.52,0,titleY+sz*.52);
   gilt.addColorStop(0,'#f4d28d');gilt.addColorStop(.34,'#fff4dc');gilt.addColorStop(1,'#d3ac6c');
   text('AGINCOURT',cx,titleY,sz,'Cinzel',gilt,W-34);
   if(!compact){rule(under,38,span);text('1 4 1 5',cx,under,14,'Cinzel',gold)}
   const pair=compact&&W>=426;
   shade(h,bottom-(pair?105:209),.87);
   if(pair){
     text('Six volleys. Turn both wings, then stop the infantry.',cx,bottom-68,17,'Fell');
     control('begin','Take command',cx-204,bottom-48,199,48,1);
     control('film','Watch the battle',cx+5,bottom-48,199,48)
   }else{
     if(!compact)text('Break five companies with six volleys.',cx,bottom-157,small?18:21,'Fell');
     text(compact?'Six volleys. Break all five companies.':'Tap a company marked Open to fire.',cx,bottom-132,small?16:17,'Fell',gold);
     control('begin','Take command',cx-113,bottom-108,226,54,1);
     control('film','Watch the battle',cx-104,bottom-45,208,45)
   }
 }else if(phase==='end'||phase==='pause'){
   const end=phase==='end',o=outcome(s,t),y=T+(end&&H>W?Math.min(H-123,Math.max(H*.71,H*.5+116)):H*.5);
   const size=Math.min(354,W-26);
   shade(y,y-236,.55);shade(y,y+228,.55);
   path(scroll(cx-size/2,y-114,size,228,14),'#111310f5',gold,1.2);
   path(scroll(cx-size/2+5,y-109,size-10,218,10),'#00000000','#ad8b5866');
   text(!end?'Orders':o.held?'The line held':'Line broken',cx,y-75,26,'Cinzel',cream,size-20);
   rule(y-53,10,size*.38);diamond(cx,y-53,3.6);
   text(end?o.broken+' of 5 broken   ·   '+s.shots.length+' of 6 volleys':'Tap an open company to fire.',cx,y-28,17,'Fell',cream,size-22);
   control(end?'restart':'resume',end?'Try again':'Resume',cx-99,y-4,198,49,1);
   control('back','Withdraw',cx-80,y+53,160,44)
 }else{
   control('pause','',right,top,44,44,0,'Pause');
   c.fillStyle=cream;for(let off of [-5,2])c.fillRect(right+22+off,top+14,3.4,16);
   const ey=top+51;
   control('camera','',right,ey,44,44,0,mode==='watch'?'View from ridge':'View from line');
   path([[right+10,ey+22],[right+17,ey+16],[right+26,ey+16],[right+34,ey+22],[right+26,ey+28],[right+17,ey+28],[right+10,ey+22]],null,cream,1.4);
   diamond(right+22,ey+22,4);
   const o=outcome(s,t),horse=cavalry(s,t),remaining=6-s.shots.length,ready=t>=s.ready;
   const lanes=horse?[0,1]:[2,3,4],statuses=lanes.map(i=>outlook(s,t,i));
   const finished=o.done;
   const chapter=finished?(o.held?'The line held':'Line broken'):horse?'I   ·   Cavalry':'II   ·   Infantry';
   text(chapter,cx,top+12,small?15:18,'Cinzel',cream,W-118);
   const details=remaining+(remaining===1?' volley':' volleys')+' left   ·   '+o.broken+' of 5 broken';
   text(details,cx,top+34,small?14:16,'Fell',cream,W-116);
   const edge=top+51;
   for(let i=0;i<6;i++)diamond(cx+(i-2.5)*17,edge,3.05,i<remaining?gold:ink);
   if(W>355)rule(edge,59,Math.min(99,(W-124)*.5));
   const n=lanes.length,gap=7,A=Math.min(164,(W-20-(n-1)*gap)/n),D=compact?52:77,Y=bottom-D;
   const last=s.shots.at(-1);
   const recent=last&&t>=last.at&&t<last.at+1.06;
   const flying=last&&t<last.at;
   const clear=statuses.some(q=>q==='Open'||q==='Closing');
   let tip=finished?(o.held?'The French fall back':'The French have broken through'):
    !horse&&o.through&&t<pass+1.18?'Cavalry through. Stop the infantry.':
    recent?(last.block?names[last.lane]+' shields held':names[last.lane]+(last.lane<2?' wing turned':' company broken')):
    flying?'Arrows in flight':!remaining?'Out of arrows':!ready?'Drawing…':
    statuses.includes('Too late')&&!clear?'Too late to fire':clear?(horse?'Tap an open wing':'Tap an open company'):'Shields up. Wait for a gap.';
   text(tip,cx,Y-(compact?16:20),small||compact?16:19,'Fell',recent&&last.block?'#ffbf9b':cream);
   for(let j=0;j<n;j++){
     const lane=lanes[j],q=statuses[j],x=cx-A*.5+(j-(n-1)*.5)*(A+gap),mid=x+A/2;
     const out=['Broken','Flying','Too late','Through'].includes(q);
     const lit=ready&&remaining>0&&!out&&!finished,active=lit&&(q==='Open'||q==='Closing');
     const id='lane'+lane;
     control(id,'',x,Y,A,D,active?1:lit?2:3,names[lane]+' · '+q);
     if(!lit)delete hits[id];
     if(!compact)crest(mid,Y+18,lane);
     text(names[lane],mid,Y+(compact?16:41),small?14:16,'Cinzel',lit?cream:muted,A-10);
     text(q,mid,Y+D-16,small?14:16,'Fell',active?'#ffe2a7':out?muted:gold,A-12);
     if(!ready&&!out&&remaining){
       const p=sat(1-(s.ready-t)/(last?2.28:1.53));
       c.fillStyle='#4c402c';c.fillRect(x+10,Y+D-7,A-20,1.8);
       c.fillStyle=gold;c.fillRect(x+10,Y+D-7,(A-20)*p,1.8)
     }
   }
 }
 return hits
}
