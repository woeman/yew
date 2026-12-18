// The King's Pavilion, brass and parchment over the live relief.
// Projected points, safe insets and the returned hit rectangles are in CSS pixels.
function drawInsignia(ctx,w,h,state={}){
 const c=ctx, hits={}, {safeTop=0,safeBottom=0,pressed,focus}=state;
 const battles={
   agincourt:['Agincourt','25 October 1415','Plant stakes and hold the gap between the woods.','England  ·  8 waves  ·  320 silver'],
   crecy:['Crécy','26 August 1346','Hold the ridge as the French climb the winding road.','England  ·  7 waves  ·  300 silver'],
   march:['The March to Calais','October 1415','Carry your archers and supplies through three stands.','England  ·  8 rations  ·  2 wagons'],
   harfleur:['Harfleur','August–September 1415','Defend the French walls against the English guns.','France  ·  6 waves  ·  500 bolts']
 };
 const selected=Object.hasOwn(battles,state.selected)?state.selected:'agincourt';
 const [place,date,order,supplies]=battles[selected];
 const t=state.moving===false?0:state.t||0, sin=Math.sin, PI=Math.PI;
 const span=h-safeTop-safeBottom,wide=w>=h||h<470;
 const clamp=(lo,v,hi)=>Math.max(lo,Math.min(v,hi));
 const scale=wide?clamp(.73,Math.min(w/880,span/525),2):clamp(.80,Math.min(w/390,span/780),2.6);
 const mapW=wide?w*.64:w,sideW=wide?w-mapW:w,sideX=wide?mapW:0,center=sideX+sideW/2;
 const header=wide?safeTop:safeTop+Math.max(54,55*scale,Math.min(106*scale,span*.114-safeTop*.72));
 const compact=!wide&&span<590;
 const deckHeight=compact?clamp(107,span*.266-18,134):Math.max(134,scale*170,span*.207);
 const footer=h-safeBottom-(wide?0:deckHeight);
 const cardH=h-safeBottom-footer;
 const cream='#ffedc6',gold='#edbc78',ink='#160d07';
 c.save();c.lineCap='round';c.lineJoin='round';c.textAlign='center';c.textBaseline='alphabetic';
 function ramp(g,colors){colors.forEach((p,i)=>g.addColorStop(i/(colors.length-1),p));return g}
 const grad=(x,y,a,b,...p)=>ramp(c.createLinearGradient(x,y,a,b),p);
 const glow=(x,y,r,...p)=>ramp(c.createRadialGradient(x,y,0,x,y,r),p);
 const rect=(x,y,a,b,f)=>{c.fillStyle=f;c.fillRect(x,y,a,b)};
 function stroke(col,size){c.strokeStyle=col;c.lineWidth=size;c.stroke()}
 function fill(col){c.fillStyle=col;c.fill()}
 function shadow(blur,y,color='#100805'){
   c.shadowBlur=blur;c.shadowOffsetY=y;c.shadowColor=color
 }
 function disk(x,y,r,f,line,width){
   c.beginPath();c.arc(x,y,r,0,2*PI);if(f)fill(f);if(line)stroke(line,width)
 }
 function cut(x,y,a,b,d){
   c.beginPath();c.moveTo(x+d,y);c.lineTo(x+a-d,y);c.lineTo(x+a,y+d);c.lineTo(x+a,y+b-d);
   c.lineTo(x+a-d,y+b);c.lineTo(x+d,y+b);c.lineTo(x,y+b-d);c.lineTo(x,y+d);c.closePath()
 }
 function rule(x,y,a,b,d,col){
   c.beginPath();c.moveTo(x,y);c.lineTo(a,b);stroke(col,d)
 }
 function text(str,x,y,size,color,max,style=''){
   c.font=style+size+'px Fell, Georgia, serif';c.fillStyle=color;c.fillText(str,x,y,max)
 }
 function diamond(x,y,a,b,col){
   c.beginPath();c.moveTo(x-a,y);c.lineTo(x,y-b);c.lineTo(x+a,y);c.lineTo(x,y+b);c.closePath();fill(col)
 }
 function arrow(x,y,s){
   c.save();c.translate(x,y);c.scale(s,s);
   rule(-42,0,39,0,1.15,gold);
   for(let f of [-1,1]){
     for(let j=-42;j<=-28;j+=3.55)rule(j-4,3.35*f,j,0,1.35,gold);
     c.beginPath();c.moveTo(46,0);c.lineTo(32,4*f);c.lineTo(35,0);c.closePath();fill(cream)
   }
   c.restore()
 }
 function nail(x,y,r){
   disk(x,y+.15*r,r*1.17,'#351906');
   disk(x,y,r,glow(x-.35*r,y-.51*r,1.38*r,'#fff3c1','#e5b569','#835427','#2e1b0e'),'#ffda8b',.13*r)
 }
 function frame(x,y,a,b){
   const pat=grad(x,y,x+a,y+b,'#8c5b2c','#f6d499','#ac7f45','#80562e','#f9da8c','#916438');
   rule(x,y,a+x,b+y,2*scale,'#170c07');rule(x,y,a+x,b+y,1.02*scale,pat)
 }
 // Keep the top of the side panel open to the tent and the falling rain.
 if(wide){
   rect(sideX,0,sideW,h,grad(0,0,0,h,'#130b0963','#130c0ba2','#140c09ec','#100a08f5','#090604f5'));
   rect(sideX,0,sideW,h,grad(sideX,0,w,0,'#13080399','#311b0a14','#72451c18','#180d0522','#100b0992'));
   rect(sideX-15*scale,0,15*scale,h,grad(sideX-15*scale,0,sideX,0,'#09070500','#09070591'));
   frame(sideX,0,0,h);frame(sideX+3*scale,0,0,h)
 }else{
   rect(0,footer,w,h-footer,grad(0,footer,0,h,'#1e110beb','#110c09eb','#0b0706f5'));
   rect(0,footer,w,h-footer,grad(0,0,w,0,'#08040278','#a1702f12','#08040278'));
   rect(0,footer-15*scale,w,15*scale,grad(0,footer-15*scale,0,footer,'#10080300','#10080393'));
   frame(0,footer,w,0);frame(0,footer+3*scale,w,0);
   rect(0,0,w,header,grad(0,0,0,header,'#100906d9','#120c08aa'));frame(0,header,w,0)
 }
 const backR=Math.max(22,23*scale),backX=backR+4*scale;
 const backY=wide?safeTop+backR+4*scale:header-backR-3*scale;
 hits.back=[backX-backR,backY-backR,2*backR,2*backR];
 c.save();c.translate(backX,backY);c.scale(scale,scale);
 if(wide||pressed==='back'||focus==='back')disk(0,0,19,pressed==='back'?'#663319e0':'#100b09ad',focus==='back'?cream:'#cb935e',1);
 shadow(3,1);c.beginPath();c.moveTo(4,-9);c.lineTo(-5,0);c.lineTo(4,9);stroke(cream,2.3);c.restore();
 const ty=wide?safeTop+span*.254:header-26*scale;
 const titleScale=Math.min(scale,(wide?sideW*.88:w-2*backX-2*backR)/183);
 c.save();c.translate(center,ty);c.scale(titleScale,titleScale);shadow(4,1.5);
 c.font='600 23px Cinzel, serif';
 const title='CAMPAIGN', widths=Array.from(title,k=>c.measureText(k).width+3);
 let pen=-widths.reduce((a,b)=>a+b)/2;
 c.fillStyle=grad(0,-18,0,1,'#ffefc8','#f3d79f','#d19b62');
 for(let i=0;i<title.length;i++){c.fillText(title[i],pen+(widths[i]-3)*.5,0);pen+=widths[i]}
 arrow(0,14,1);c.restore();
 function seal(s){
   c.save();c.scale(s,s);shadow(3,1.5);
   disk(0,0,15,'#461407','#301609',1.6);shadow(0,0,'transparent');
   disk(0,0,14.1,glow(-4,-8,24,'#b84424','#7d130e','#370905'),'#f1c074',1.4);
   disk(0,0,11.5,null,'#d37e45',.9);
   // Three broadheads stamped into red wax.
   for(let [a,b] of [[-4,-3],[4,-3],[0,4]]){
     c.beginPath();c.moveTo(a,b-3.3);c.lineTo(a-3.1,b+2.3);c.lineTo(a,b+.8);
     c.lineTo(a+3.1,b+2.3);c.closePath();fill(gold);rule(a,b,a,b+3.4,.8,gold)
   }
   c.restore()
 }
 // A won field has its own enamelled check. It remains visible under selection.
 function victory(x){
   c.save();c.translate(x,0);shadow(2,1);
   disk(0,0,10.8,'#34210e','#221108',1.1);shadow(0,0,'transparent');
   disk(0,0,9.7,glow(-3,-4,14,'#49604c','#21372e','#101f1a'),'#f3ca81',1.24);
   c.beginPath();c.moveTo(-5,0);c.lineTo(-1.62,3.53);c.lineTo(5.21,-4.01);stroke('#ffdf98',2.25);
   c.restore()
 }
 // Derive placement solely from the camera and viewport. The bigger seal fits
 // in the same target as a plain nail, so selecting a pin never moves the rest.
 const ms=Math.min((mapW-11)/267,clamp(.79,Math.min(scale,mapW/352),1.78));
 const top=header+3,bottom=footer-4,margin=Math.max(4,4*ms);
 const markers=state.points||{},fallback=wide?
  {calais:[340,143],agincourt:[383,243],crecy:[245,302],march:[389,385],harfleur:[170,435]}:
  {calais:[233,280],agincourt:[270,406],crecy:[126,456],march:[264,542],harfleur:[79,595]};
 function projection(key){
   const p=markers[key];
   if(p&&Number.isFinite(p[0])&&Number.isFinite(p[1]))return p;
   const [x,y]=fallback[key];
   return wide?[x*w/960,y*h/540]:[x*w/390,y*h/845];
 }
 const blocked=[hits.back];
 const dist=clamp(20,24*ms,28),gapPx=Math.max(2,2*ms);
 function placeBox(id,width,height){
   const [px,py]=projection(id),ox=px-width/2,oy=py+dist-height/2;
   const sx=[ox,margin,mapW-margin-width],sy=[oy,top,bottom-height];
   for(const [x,y,r,s] of blocked){
     sx.push(x-width-gapPx,x+r+gapPx);sy.push(y-height-gapPx,y+s+gapPx)
   }
   let out,best=Infinity;
   for(const cy of sy)for(const cx of sx){
     const x=clamp(margin,cx,mapW-margin-width),y=clamp(top,cy,bottom-height);
     let penalty=(x-ox)**2+1.6*(y-oy)**2;
     if(penalty>=best)continue;
     for(const [l,u,r,d] of blocked){
       const overlapX=Math.min(l+r,x+width)-Math.max(x,l);
       const overlapY=Math.min(u+d,y+height)-Math.max(y,u);
       if(overlapX>0&&overlapY>0)penalty+=1e7+1e3*overlapX*overlapY
     }
     if(penalty<best){out=[x,y,width,height];best=penalty}
   }
   blocked.push(out);
   return out
 }
 const labels=[['agincourt',137],['crecy',99],['march',143],['harfleur',124]];
 for(const [id,size] of labels){
   hits[id]=placeBox(id,Math.min(size*ms,mapW-2*margin),Math.max(44,44*ms))
 }
 const [lx,ly,lw,lh]=placeBox('calais',70*ms,23*ms);
 c.save();shadow(3,2);c.font='italic '+20*ms+'px Fell, Georgia, serif';
 c.lineWidth=3.4*ms;c.strokeStyle='#311c0cd9';c.strokeText('Calais',lx+lw/2,ly+lh/2+6*ms,lw);
 c.fillStyle=cream;c.fillText('Calais',lx+lw/2,ly+lh/2+6*ms,lw);c.restore();
 for(const [id] of labels){
   const [l,u,r,d]=hits[id],label=id==='march'?'The March':battles[id][0];
   const on=id===selected,won=!!state.won?.[id];
   c.save();c.translate(l+r/2,u+d/2);c.scale(ms,ms);
   if(pressed===id){c.translate(0,1.15);c.scale(.97,.97)}
   c.font='19px Fell, Georgia, serif';
   const head=on?22:15,tail=won?17:9;
   const len=Math.min(r/ms-17-(won?10:0),c.measureText(label).width+head+tail);
   const ox=-len/2+(won?2.4:5.8),tx=ox+(len+head-tail)/2;
   if(on){
     const radius=26+sin(2.41*t)*3;
     rect(ox-radius,-radius,2*radius,2*radius,glow(ox,0,radius,'#ffc76798','#ffbc3777','#ffbe4100'))
   }
   c.save();shadow(3.8,2.1);cut(ox,-13,len,27,3.3);fill(ink);stroke('#210f04',1.5);c.restore();
   cut(ox,-13,len,26,3.6);
   fill(grad(0,-13,0,13,'#dea86c','#ffeac2','#f5dcac','#e5c58e','#b98043'));
   stroke(focus===id?'#fff6c7':'#502907',focus===id?2:1);
   cut(ox+1.45,-11.6,len-3,23,3);stroke('#ffebaaae',.7);
   text(label,tx,6.15,19,'#321808',len-head-tail);
   if(won)victory(ox+len);
   c.translate(ox,0);if(on)seal(1);else nail(0,0,7.25);c.restore()
 }
 // Orders and the explicit launch action always sit outside the live map.
 const deck=wide?safeTop+span*.36:footer, dh=wide?span*.64:cardH;
 if(wide){
   const cx=center,sr=sideW*.45;
   const brass=grad(cx-sr,0,cx+sr,0,'#edbc7800','#b48149','#f8d590','#ab753e','#edbc7800');
   for(const sign of [-1,1]){
     rule(cx+sign*9,deck,cx+sign*sr,deck,.88*scale,brass);
     diamond(cx+sign*9,deck,3,1.2,gold)
   }
   diamond(cx,deck,4.4,2.6,gold)
 }
 const W=Math.min(sideW*.836,315*scale),H=Math.max(44,53*scale);
 const rideY=h-safeBottom-(wide?span*.081:compact?6:Math.max(dh*.087,6))-H/2;
 const gap=rideY-H/2-deck;
 const narrowSide=wide&&sideW<174;
 const maxText=sideW*.93, brief=wide&&gap<148*scale;
 text(date,center,deck+gap*(wide?.157:compact?.243:.284),Math.min(17.3*scale,gap*.2),gold,maxText,'italic ');
 if(narrowSide&&selected==='march'&&gap>144){
   text('The March',center,deck+gap*.311,18,cream,maxText);
   text('to Calais',center,deck+gap*.408,17,cream,maxText)
 }else text(place,center,deck+gap*(wide?.401:compact?.598:.626),Math.min(scale*(wide?32.5:29),gap*.353),cream,maxText);
 if(wide){
   // Break at a clause when two lines are needed. Keep the body copy centred on the plate.
   const size=Math.min(18*scale,Math.max(12,sideW*.068),gap*.146);
   c.font=size+'px Fell, Georgia, serif';
   const br={agincourt:'the gap',crecy:'climb',harfleur:'against',march:'and supplies'};
   const split=order.indexOf(br[selected]);
   const lines=c.measureText(order).width<=sideW*.84?[order]:[order.slice(0,split).trim(),order.slice(split)];
   if(narrowSide&&gap>144){
     lines.length=0;
     let part='';
     for(const word of order.split(' ')){
       const next=part?part+' '+word:word;
       if(c.measureText(next).width<maxText)part=next;
       else{lines.push(part);part=word}
     }
     lines.push(part)
   }
   const by=deck+gap*(brief ? 0.73:.637);
   for(let i=0;i<lines.length;i++)text(lines[i],center,by+(i-(lines.length-1)/2)*size*1.1,size,cream,maxText);
   if(!brief)text(supplies,center,deck+gap*.894,16*scale,gold,maxText,'italic ')
 }else text(order,center,deck+gap*.887,Math.min(16.5*scale,gap*.219),cream,maxText);
 hits.ride=[center-W/2,rideY-H/2,W,H];
 c.save();c.translate(center,rideY+(pressed==='ride'?2:0));c.scale(H/54,H/54);
 if(pressed==='ride')c.scale(.974,.974);
 const A=W*27/H;
 const brass=grad(-A,0,A,0,'#8a5530','#f8dca2','#996b39','#f4d094','#af834a','#f4d195','#936238');
 c.save();shadow(7,3);cut(-A,-27,2*A,54,9);fill(brass);stroke('#1d0904',1.8);c.restore();
 cut(-A+2,-25,2*A-4,50,8);
 fill(grad(0,-25,0,25,'#381009','#822419','#72180e','#58110b','#300b07'));stroke('#1d0805',1);
 cut(-A+4.6,-22.4,2*A-9.2,44.8,6.4);stroke('#d8a9618f',.8);
 if(!narrowSide)for(let f of [-1,1]){
   nail(f*(A-15),0,3.1);
   for(let s of [-1,1]){diamond(f*(A-15),s*9.4,2.45,4,'#bd935f');diamond(f*(A-15),s*9.4,1.55,2.9,'#4f130c')}
 }
 if(focus==='ride'){cut(-A-2.2,-29.2,2*A+4.4,58.4,10);stroke(cream,1.4)}
 shadow(3,1.5);text(state.rideLabel||(selected==='march'?'Begin the march':'Begin battle'),0,narrowSide?5:8,narrowSide?18:25,cream,2*A-(narrowSide?19:55));c.restore();
 c.restore();
 return hits
}
