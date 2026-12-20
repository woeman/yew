// The marks are chronological. A slashed shield is a blocked volley.
// Times are the player's releases, before arrow flight. Empty slots are unspent.
function dispatch(c,w,h,state,best){
 const {shots,defeated}=state.s,held=defeated.every(t=>t!==null);
 const stopped=defeated.filter(t=>t!==null).length;
 const blocked=shots.filter(q=>q.block).length;
 const T=state.top||0,L=state.left||0,W=w-L-(state.right||0),H=h-T-(state.bottom||0);
 const low=H<390,flat=low&&(W>=385||H<272),side=W>720&&W>H*1.18;
 const a=Math.min(W-16,flat?468:382),pad=a<340?14:19;
 const height=low?(flat?212:263):311;
 const x=Math.round(L+(side?W-a-Math.min(64,W*.04):(W-a)/2));
 const y=Math.round(T+(side?(H-height)/2:Math.max(2,H-height-Math.min(42,H*.036))));
 const hits={},ink='#2f2116',wine='#722817',faint='#695034',paper='#f9eac1';
 const labels=['Left','Right','Left','Centre','Right'];
 function words(s,x,y,size,font,col=ink,limit=a-2*pad,align='center'){
  c.font=size+'px '+font+',serif';c.textAlign=align;c.textBaseline='middle';
  c.fillStyle=col;c.fillText(s,x,y,limit)
 }
 function line(pts,col,r=1,fill=false){
  c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);
  if(fill){c.closePath();c.fillStyle=col;c.fill()}
  else{c.strokeStyle=col;c.lineWidth=r;c.stroke()}
 }
 function box(u,v,b,d,m,fill,edge){
  c.beginPath();c.moveTo(u+m,v);
  for(const p of [[u+b-m,v],[u+b,v+m],[u+b,v+d-m],[u+b-m,v+d],[u+m,v+d],[u,v+d-m],[u,v+m]])c.lineTo(...p);
  c.closePath();
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=1;c.stroke()}
 }
 function gradient(x,y,x2,y2,...cols){
  const g=c.createLinearGradient(x,y,x2,y2);
  cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g
 }
 function rule(y){
  line([[pad,y],[a-pad,y]],'#6940198c',.8);
  for(const x of [pad,a-pad])line([[x-2.6,y],[x,y-2.6],[x+2.6,y],[x,y+2.6]],faint,1,true)
 }
 // The uneven wax rim, recessed die and engraved arrow sheaf share one light.
 function seal(x,y,r){
  c.save();c.translate(x,y);c.scale(r/25,r/25);c.rotate(-.15);
  c.shadowColor='#25100598';c.shadowBlur=4;c.shadowOffsetY=3;
  c.beginPath();
  for(let i=0;i<112;i++){
   const t=i*2*Math.PI/112,z=23.8+.94*Math.cos(6*t)+.63*Math.sin(11*t)+.46*Math.sin(19*t);
   c.lineTo(Math.cos(t)*z,Math.sin(t)*z)
  }
  c.closePath();c.fillStyle=gradient(-8,-23,6,23,'#e68a56','#8e2715','#5a100b','#972718','#4c150e');c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;c.shadowColor='transparent';
  c.strokeStyle='#682211';c.lineWidth=.7;c.stroke();
  for(const [r,col] of [[20,'#641911'],[19,'#d37745'],[18,'#47100a'],[16,'#95311f']]){
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fillStyle=col;c.fill()
  }
  for(let i=0;i<32;i++){
   const t=i*Math.PI/16;
   c.beginPath();c.arc(16.5*Math.cos(t),16.5*Math.sin(t),.65,0,Math.PI*2);
   c.fillStyle='#e09356';c.fill()
  }
  for(let dy of [1.2,0]){
   c.save();c.translate(0,dy);
   const col=dy?'#4a1006':'#edb66b';
   for(const i of [-1,0,1]){
    const u=i*4.9,v=-13+Math.abs(i)*3.4;
    line([[u,v+2],[u,10]],col,1.2);
    line([[u,v],[u-2.2,v+6],[u,v+4.8],[u+2.2,v+6]],col,1,true);
    for(let k=5;k<=8;k+=3)line([[u-1.8,k+2],[u,k],[u+1.8,k+2]],col,1.2)
   }
   c.restore()
  }
  c.restore()
 }
 function crest(i){
  if(i<2){
   c.scale(i===0?1:-1,1);
   line([[-10,10],[-8,2],[-5,-4],[0,-9],[3,-12],[5,-7],[10,1],[8,4],[5,3],[1,0],[2,5],[5,10]],ink,1,true);
   line([[-10,4],[-9,-4],[-4,-9],[0,-9],[-6,-3]],wine,1,true);
   line([[3,-5],[5,-5],[4,-3]],paper,1,true);
   line([[-3,6],[2,-2],[7,-3]],'#d6b576',1.2)
  }else{
   const p=[[-10,-10],[10,-10],[9,1],[5,7],[0,11],[-5,7],[-9,1],[-10,-10]];
   line(p,['#1c3e59','#86261b','#1e1a14'][i-2],1,true);line(p,ink,1);
   if(i===2)for(const [u,v] of [[-4,-5],[4,-5],[0,3]])line([[u-2,v],[u,v-2.5],[u+2,v],[u,v+2.5]],'#efc167',1,true);
   if(i===3)line([[-9,-9],[-4,-9],[8,0],[6,4]],paper,1,true);
   if(i===4)for(let j of [-6,-1,4])line([[-6,j+2],[0,j-1],[6,j+2]],'#deb058',1.4)
  }
 }
 function action(id,label,u,v,b,d,primary){
  hits[id]=[x+u,y+v,b,d,label];
  const fill=primary?gradient(u,v,u,v+d,'#973622','#722113','#48140d'):gradient(u,v,u,v+d,'#fff1c43d','#5c300e25');
  box(u,v,b,d,6,fill,primary?'#361509':'#76532d');
  box(u+3,v+3,b-6,d-6,4,null,primary?'#d5a364ad':'#88613272');
  words(label,u+b/2,v+d/2+1,primary&&b>205?18:15,'Cinzel',primary?paper:ink,b-17)
 }
 c.save();c.translate(x,y);c.lineJoin='round';
 c.shadowColor='#0a0908be';c.shadowBlur=19;c.shadowOffsetY=6;
 box(0,0,a,height,13,gradient(0,0,a,height,'#ad8249','#e6c78d','#f1d9a4','#d7b57c','#b99153'),'#50351a');
 c.shadowOffsetY=0;c.shadowBlur=0;c.shadowColor='transparent';
 box(3,3,a-6,height-6,11,null,'#6e4926');box(6,6,a-12,height-12,9,null,'#86592491');
 // A small repeatable paper grain never consumes game randomness.
 let seed=1415;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<1250;i++){
  c.fillStyle=i%3?'#6f451317':'#fff1bc48';
  c.fillRect(8+rand()*(a-19),8+rand()*(height-16),rand()*2.6+.3,rand()+.22)
 }
 const mid=low?35:42,tx=pad+(low?52:63);
 seal(pad+(low?21:26),mid,low?21:25);
 words(held?'The line held':'Line broken',tx,mid-9,low?23:27,'Cinzel',held?ink:wine,a-tx-pad,'left');
 const count=shots.length+' '+(shots.length===1?'volley':'volleys');
 words(stopped+' of 5 stopped   ·   '+(best?'Best '+best+' volleys':count+' fired'),tx,mid+14,16,'Fell',ink,a-tx-pad,'left');
 const edge=low?62:77,step=(a-2*pad)/6;
 rule(edge);rule(edge+(low?57:74));
 for(let j=0;j<6;j++){
  const q=shots[j],u=pad+(j+.5)*step;
  if(j)line([[u-step/2,edge+6],[u-step/2,edge+(low?51:68)]],'#76532d50',.8);
  if(!q){
   words('—',u,edge+(low?20:31),18,'Fell',faint,step-3);
   words('Spare',u,edge+(low?41:58),13,'Fell',faint,step-3);continue
  }
  c.save();c.translate(u,edge+(low?19:33));crest(q.lane);
  if(q.block){
   for(const [col,size] of [[paper,4.2],['#ac210f',2.3]])line([[-12,10],[12,-11]],col,size)
  }
  c.restore();
  if(!low)words(q.t.toFixed(1)+' s',u,edge+11,14,'Fell',faint,step-4);
  words(q.block?'Blocked':labels[q.lane],u,edge+(low?41:58),14,'Fell',q.block?wine:ink,step-3)
 }
 const tip=!shots.length?'Tap an open wing when the bows are ready.':
   held&&!blocked?'Five clean volleys. One held in reserve.':
   held?'One blocked. The last volley struck home.':
   defeated[0]===null&&defeated[1]===null?'Turn both wings before the infantry arrive.':
   defeated[0]===null||defeated[1]===null?'The '+(defeated[0]===null?'left':'right')+' wing got through. Stop it early.':
   blocked?'Wait for Open before loosing a volley.':
   'Fire as soon as a company opens up.';
 words(tip,a/2,edge+(low?73:95),low?15:16,'Fell',ink,a-2*pad);
 const row=height-pad-45,g=7,z=a-pad*2,primary=held?'continue':'restart';
 if(flat){
  const b=Math.floor((z-2*g)*.27);
  action('continue','Play tower defence',pad,row,z-2*b-2*g,45,held);
  action('restart','Try again',a-pad-2*b-g,row,b,45,!held);
  action('back','War table',a-pad-b,row,b,45,false)
 }else{
  const b=(z-g)/2;
  action('continue','Play tower defence',pad,row-53,z,46,primary==='continue');
  action('restart','Try again',pad,row,b,45,primary==='restart');
  action('back','War table',pad+b+g,row,b,45,false)
 }
 c.restore();
 return hits
}
