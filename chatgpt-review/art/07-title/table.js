// The King's Pavilion. The map, the road and its touch targets all use one projection.
// Units are CSS pixels for the interactive edition, video pixels for the film.
function drawTable(ctx,w,h,tableImage,state={}){
 const c=ctx, hits={}, {safeTop=0,safeBottom=0,pressed,focus}=state;
 const battles={
   agincourt:['Agincourt','25 October 1415','Plant stakes and hold the gap between the woods.','England  ·  8 waves  ·  320 silver',281,426,134],
   crecy:['Crécy','26 August 1346','Hold the ridge as the French climb the winding road.','England  ·  7 waves  ·  300 silver',119,477,100],
   march:['The March to Calais','October 1415','Carry your archers and supplies through three stands.','England  ·  8 rations  ·  2 wagons',301,563,140],
   harfleur:['Harfleur','August–September 1415','Defend the French walls against the English guns.','France  ·  6 waves  ·  500 bolts',88,632,122]
 };
 const selected=Object.hasOwn(battles,state.selected)?state.selected:'agincourt';
 const [place,date,order,supplies]=battles[selected];
 const t=state.moving===false?0:state.t||0, sin=Math.sin, PI=Math.PI;
 const wide=w>=h||h<470, span=h-safeTop-safeBottom;
 const clamp=(lo,v,hi)=>Math.max(lo,Math.min(v,hi));
 const scale=wide?clamp(.78,Math.min(w/880,span/525),2):clamp(.80,Math.min(w/390,span/780),2.6);
 const body=wide?Math.min(w,span*1.96):Math.min(w,h*.645);
 const left=(w-body)/2, mapW=wide?body*.543:body;
 const sideW=wide?body-mapW:body, sideX=wide?left+mapW:left, center=sideX+sideW/2;
 const footer=wide?h-safeBottom:h-safeBottom-Math.max(132,scale*170,span*.207);
 const header=safeTop+(wide?0:Math.max(53*scale,span*.114-safeTop*.72));
 const cardH=h-safeBottom-footer;
 const fromY=wide?Math.max(114,682-Math.max(503,390*h/mapW)):0;
 const bottomY=wide?682:663;
 const top=wide?safeTop:0, dy=(footer-top)/(bottomY-fromY);
 const X=a=>left+a*mapW/390,Y=b=>top+(b-fromY)*dy;
 const sw=tableImage.naturalWidth||tableImage.width,sh=tableImage.naturalHeight||tableImage.height;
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
 function motion(x,y,W,H){
   c.save();c.beginPath();c.rect(x,y,W,H);c.clip();
   c.translate(x,y);c.scale(W/390,H/845);
   for(const [a,b,k] of [[23,68,1],[58,109,.66],[46,157,.54]]){
     const flicker=.76+.11*sin(6*t+k*13)+.07*sin(14*t+k*53)+.05*sin(19*t+k*8);
     c.save();c.globalAlpha=flicker;
     const flame=a+1.42*sin(15*t+b);
     rect(a-81,b-81,162,162,glow(flame,b,80*k,'#ffef9bbc','#ffa41d36','#ff8c1409','#ff790000'));
     c.beginPath();c.moveTo(a-1.75,b+5);c.quadraticCurveTo(a-4.1,b,flame,b-11*flicker);
     c.quadraticCurveTo(a+5,b,a+1.3,b+5);c.closePath();fill('#fffdd8');
     c.restore()
   }
   c.beginPath();c.moveTo(228,39);c.lineTo(180,150);c.lineTo(281,144);c.closePath();c.clip();
   for(let j=0;j<37;j++){
     const b=(j*13.34+t*(170+j%8*17))%135+21, a=185+(j*28.12)%116-(b-23)*.22;
     rule(a,b,a-2.2,b+10,.42,'#adc6e363')
   }
   c.restore()
 }
 // Use the same painting on both screens. Reframe the pavilion above the orders in landscape.
 const bg=Math.max(w/390,h/845);
 c.drawImage(tableImage,(w-bg*390)/2,(h-bg*845)/2,bg*390,bg*845);
 rect(0,0,w,h,'#130b08de');
 if(wide){
   c.drawImage(tableImage,0,sh*.845,sw,sh*.155,sideX,0,sideW,h);
   const tall=sideW*845/390;
   c.save();c.beginPath();c.rect(sideX,0,sideW,sideW*.51);c.clip();
   c.drawImage(tableImage,sideX,0,sideW,tall);
   motion(sideX,0,sideW,tall);
   rect(sideX,0,sideW,sideW*.51,grad(0,0,0,sideW*.51,'#120b0900','#120b0900','#120b0945','#120b09ff'));c.restore();
   rect(sideX,0,sideW,h,grad(0,0,0,h,'#140c0b13','#120b099e','#130b09c9','#0e0808df'))
 }
 c.save();c.beginPath();c.rect(left,0,mapW,wide?h:footer);c.clip();
 c.drawImage(tableImage,left,Y(0),mapW,845*dy);
 motion(left,Y(0),mapW,845*dy);
 const r=Math.hypot(mapW,footer)*.62;
 rect(left,0,mapW,footer,glow(X(198),Y(400),r,'#150c0600','#150c0600','#130b052b','#090604c1'));
 // The sea catches the candlelight in small, broken reflections.
 for(let j=0;j<33;j++){
   const a=22+(j*41.53)%82,b=308+(j*32.2)%57;
   const u=sin(j*14.9+t*1.7);
   rule(X(a+u*2),Y(b),X(a+2+u*4),Y(b-.7),.65*scale,'rgba(255,222,169,'+(.18+.14*u)+')')
 }
 c.restore();
 if(!wide){
   c.drawImage(tableImage,0,sh*.848,sw,sh*.152,left,footer,sideW,h-footer);
   rect(left,footer,sideW,h-footer,grad(0,footer,0,h,'#110d09d0','#120d0bcd','#0c0806e0'));
   frame(left,footer,sideW,0);frame(left,footer+3*scale,sideW,0);
   rect(left,0,sideW,header,grad(0,0,0,header,'#120a0aeb','#0e0c0cb8'));frame(left,header,sideW,0)
 }else{
   frame(sideX,0,0,h);frame(sideX+3*scale,0,0,h)
 }
 if(left>0){frame(left,0,0,h);frame(w-left,0,0,h)}
 const backR=Math.max(22,23*scale),backX=left+backR+4*scale;
 const backY=wide?safeTop+backR+4*scale:header-backR-3*scale;
 hits.back=[backX-backR,backY-backR,2*backR,2*backR];
 c.save();c.translate(backX,backY);c.scale(scale,scale);
 if(wide||pressed==='back'||focus==='back')disk(0,0,19,pressed==='back'?'#663319e0':'#100b09ad',focus==='back'?cream:'#cb935e',1);
 shadow(3,1);c.beginPath();c.moveTo(4,-9);c.lineTo(-5,0);c.lineTo(4,9);stroke(cream,2.3);c.restore();
 const ty=wide?safeTop+span*.264:header-26*scale;
 c.save();c.translate(center,ty);c.scale(scale,scale);shadow(4,1.5);
 c.font='600 23px Cinzel, serif';
 const title='CAMPAIGN', widths=Array.from(title,k=>c.measureText(k).width+3);
 let pen=-widths.reduce((a,b)=>a+b)/2;
 c.fillStyle=grad(0,-18,0,1,'#ffefc8','#f3d79f','#d19b62');
 for(let i=0;i<title.length;i++){c.fillText(title[i],pen+(widths[i]-3)*.5,0);pen+=widths[i]}
 arrow(0,14,1);c.restore();
 // Only the 1415 march follows the road from Harfleur to Calais.
 if(selected==='march'){
   c.save();c.beginPath();c.moveTo(X(89),Y(629));
   for(let [a,b,d,e,f,g] of [[145,598,185,630,218,600],[247,574,277,571,294,558],[321,535,322,485,288,432],[267,398,274,368,289,331],[305,287,263,285,247,265]]){
     c.bezierCurveTo(X(a),Y(b),X(d),Y(e),X(f),Y(g))
   }
   c.setLineDash([4.35*scale,5.65*scale]);c.lineDashOffset=-t*5*scale;
   shadow(2,1);stroke('#ffe0a2',4.3*scale);shadow(0,0,'transparent');stroke('#791313',2.54*scale);c.restore()
 }
 c.save();shadow(3,2);c.font='italic '+20*scale+'px Fell, Georgia, serif';
 c.lineWidth=3.5*scale;c.strokeStyle='#371b0ac2';c.strokeText('Calais',X(248),Y(287)+5*scale);
 c.fillStyle=cream;c.fillText('Calais',X(248),Y(287)+5*scale);c.restore();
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
 const ms=Math.min(Math.max(.82,scale),mapW/324);
 for(const [id,[name,,,,a,b,d]] of Object.entries(battles)){
   const on=id===selected,label=id==='march'?'The March':name;
   const x=X(a),hh=Math.max(44,44*ms),y=Math.min(Y(b),footer-hh/2-3*scale);
   hits[id]=[x-d*ms/2,y-hh/2,d*ms,hh];
   c.save();c.translate(x,y);c.scale(ms,ms);
   if(pressed===id){c.translate(0,1.1);c.scale(.97,.97)}
   c.font='19px Fell, Georgia, serif';
   const len=Math.min(d-17,c.measureText(label).width+(on?27:23)), ox=-len/2;
   if(on){
     const radius=26+sin(2.41*t)*3;
     rect(ox-radius,-radius,2*radius,2*radius,glow(ox,0,radius,'#ffc76798','#ffbc3777','#ffbe4100'))
   }
   c.save();shadow(3.8,2.1);cut(ox,-13,len,27,3.3);fill(ink);stroke('#210f04',1.5);c.restore();
   cut(ox,-13,len,26,3.6);
   fill(grad(0,-13,0,13,'#dea86c','#ffeac2','#f5dcac','#e5c58e','#b98043'));
   stroke(focus===id?'#fff6c7':'#502907',focus===id?2:1);
   cut(ox+1.45,-11.6,len-3,23,3);stroke('#ffebaaae',.7);
   text(label,on?5:3,6.15,19,'#321808',len-(on?25:19));
   c.translate(ox,0);if(on)seal(1);else nail(0,0,7.25);c.restore()
 }
 // Orders and the explicit launch action always sit outside the painted map.
 const deck=wide?safeTop+span*.39:footer, dh=wide?span*.61:cardH;
 if(wide){
   const cx=center,sr=sideW*.45;
   const brass=grad(cx-sr,0,cx+sr,0,'#edbc7800','#b48149','#f8d590','#ab753e','#edbc7800');
   for(const sign of [-1,1]){
     rule(cx+sign*9,deck,cx+sign*sr,deck,.88*scale,brass);
     diamond(cx+sign*9,deck,3,1.2,gold)
   }
   diamond(cx,deck,4.4,2.6,gold)
 }
 const W=Math.min(sideW*.762,315*scale),H=Math.max(44,53*scale);
 const rideY=h-safeBottom-(wide?span*.103:Math.max(dh*.087,6))-H/2;
 const gap=rideY-H/2-deck;
 const maxText=sideW*.93, brief=wide&&gap<120*scale;
 text(date,center,deck+gap*(wide ? 0.157:.284),17.3*scale,gold,maxText,'italic ');
 text(place,center,deck+gap*(wide ? 0.401:.626),scale*(wide?32.5:29),cream,maxText);
 if(wide){
   // Break at a clause when two lines are needed. Keep the body copy centred on the plate.
   const size=Math.min(18*scale,sideW*.068,gap*.146);
   c.font=size+'px Fell, Georgia, serif';
   const br={agincourt:'the gap',crecy:'climb',harfleur:'against',march:'and supplies'};
   const split=order.indexOf(br[selected]);
   const lines=c.measureText(order).width<=sideW*.84?[order]:[order.slice(0,split).trim(),order.slice(split)];
   const by=deck+gap*(brief ? 0.73:.637);
   for(let i=0;i<lines.length;i++)text(lines[i],center,by+(i-(lines.length-1)/2)*size*1.1,size,cream,maxText);
   if(!brief)text(supplies,center,deck+gap*.894,16*scale,gold,maxText,'italic ')
 }else text(order,center,deck+gap*.887,16.5*scale,cream,maxText);
 hits.ride=[center-W/2,rideY-H/2,W,H];
 c.save();c.translate(center,rideY+(pressed==='ride'?2:0));c.scale(H/54,H/54);
 if(pressed==='ride')c.scale(.974,.974);
 const A=W*27/H;
 const brass=grad(-A,0,A,0,'#8a5530','#f8dca2','#996b39','#f4d094','#af834a','#f4d195','#936238');
 c.save();shadow(7,3);cut(-A,-27,2*A,54,9);fill(brass);stroke('#1d0904',1.8);c.restore();
 cut(-A+2,-25,2*A-4,50,8);
 fill(grad(0,-25,0,25,'#381009','#822419','#72180e','#58110b','#300b07'));stroke('#1d0805',1);
 cut(-A+4.6,-22.4,2*A-9.2,44.8,6.4);stroke('#d8a9618f',.8);
 for(let f of [-1,1]){
   nail(f*(A-15),0,3.1);
   for(let s of [-1,1]){diamond(f*(A-15),s*9.4,2.45,4,'#bd935f');diamond(f*(A-15),s*9.4,1.55,2.9,'#4f130c')}
 }
 if(focus==='ride'){cut(-A-2.2,-29.2,2*A+4.4,58.4,10);stroke(cream,1.4)}
 shadow(3,1.5);text(state.rideLabel||(selected==='march'?'Begin the march':'Begin battle'),0,8,25,cream,2*A-55);c.restore();
 c.restore();
 return hits
}
