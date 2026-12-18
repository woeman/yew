// Yew • drawn in local design units. No DOM, image or font loading here.
// Draw onto a transparent 2D surface. Returned rectangles use the same units as w and h.
function drawGilt(ctx,w,h,state={}){
 const c=ctx, {safeTop=0,safeBottom=0,focus=null,pressed=null,moving=true,sound=false}=state;
 const t=moving?(state.t||0):0, tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
 const wide=w>=h, axis=wide ? 0.74*w:w*.5, span=h-safeTop-safeBottom, hits={};
 const clamp=(a,x,b)=>Math.min(b,Math.max(a,x));
 let seed=1415;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function stops(g,a){for(let i=0;i<a.length;i++)g.addColorStop(i/(a.length-1),a[i]);return g}
 const grad=(x,y,u,v,...a)=>stops(c.createLinearGradient(x,y,u,v),a);
 const halo=(x,y,r,...a)=>stops(c.createRadialGradient(x,y,0,x,y,r),a);
 const stroke=(color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.stroke()};
 const fill=color=>{c.fillStyle=color;c.fill()};
 function poly(a){
   c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath()
 }
 function line(col,d,...a){
   c.beginPath();c.moveTo(a[0],a[1]);for(let i=2;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);stroke(col,d)
 }
 function circle(x,y,r,col,outline,width=1){
   c.beginPath();c.arc(x,y,r,0,tau);if(col)fill(col);if(outline)stroke(outline,width)
 }
 function shade(y,blur,opacity){
   c.shadowColor='rgba(9,5,3,'+opacity+')';c.shadowOffsetY=y;c.shadowBlur=blur
 }
 function rhomb(x,y,s,d,col){
   poly([x-s,y,x,y-d,x+s,y,x,y+d]);fill(col)
 }
 // Tiny tool marks, raised burrs and patches of dark varnish, fixed in object space.
 function patina(x,y,W,H,count){
   c.save();c.clip();
   for(const col of ['#41190066','#fff1b75a','#21130a49']){
     c.beginPath();
     for(let i=0;i<count;i++){
       let a=x+rand()*W,b=y+rand()*H, d=.24+rand()**3*3.2;
       c.moveTo(a,b);c.lineTo(a+d,b-d*.54);c.lineTo(a+d*.28,b+.4+rand()*.62);c.closePath()
     }
     fill(col)
   }
   for(const col of ['#2113075e','#ffdd9261']){
     c.beginPath();
     for(let i=0;i<25;i++){
       let a=x+rand()*W,b=y+rand()*H, d=rand()*15;
       c.moveTo(a,b);c.lineTo(a+d*.27,b-d*.16);c.lineTo(a+d*.43,b-d*.16-.38);c.lineTo(a+d,b-d*.31)
     }
     stroke(col,.4)
   }
   c.restore()
 }
 function boss(x,y,r){
   circle(x,y+.65,r*1.25,'#170d08','#af7d44',.6);
   circle(x,y,r,halo(x-r*.35,y-r*.43,r*1.35,'#fff7c5','#cea463','#81502a','#482613'));
   circle(x-.32*r,y-.52*r,.24*r,'#fff6cc')
 }
 function sprig(x,y,dir,scale){
   c.save();c.translate(x,y);c.scale(dir*scale,scale);
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(13,1,22,-5,45,-1.7);stroke('#c29a61',1.05);
   for(let j=0;j<7;j++)for(const side of [1,-1]){
     const a=3+4.85*j+(side===1?1.8:0),b=-1.9*sin(j*.33);
     const l=11.8-j*.62,d=side*(8.8-.65*j)*(.82+.20*cos(j));
     c.beginPath();c.moveTo(a,b);
     c.quadraticCurveTo(a+l*.35,b+d*.92,a+l,b+d-side*.62);
     c.quadraticCurveTo(a+l*.56,b+d*.31,a,b);
     fill(side<0?'#efd09b':'#af8249');
   }
   rhomb(45,-1.7,7.5,1.28,'#efcb89');
   for(const [a,b] of [[1.5,-4.8],[3.6,4.5],[9.5,6.5]]){
     circle(a,b,2.46,'#813023','#d8af69',.45);circle(a-.63,b-.76,.79,'#ffda9e')
   }
   c.restore()
 }
 function shaft(){
   const gold=grad(-127,0,121,0,'#bd9157','#f0d49d','#b6894a','#ffdea1','#b4864a');
   line('#27190f',2.9,-117,.9,114,.9);line(gold,1.7,-117,0,114,0);
   line('#ffebbd',.49,-117,-.57,114,-.57);
   for(const s of [-1,1]){
     for(let j=0;j<8;j++){
       const x=-119+j*3.67, y=s*(5+j*.20);
       poly([x,.85*s,x-7,y,x-3.84,y,x+3.02,.85*s]);fill(s===1?'#bb8b4e':'#f0cf90')
     }
     poly([103,0,99,s*5.7,124,0]);fill(s===1?'#b98e58':'#f9e2b1')
   }
   for(const a of [-89,-87,-85,95,97])line('#e9c887',1,a,-1.7,a,1.7);
   for(const a of [-1,1])rhomb(a*136,0,3.7,1.67,'#bc9359');
 }
 // Roman capitals cut with a broad chisel. The terminals and facets share an outline.
 function letters(){
   c.beginPath();
   const M=(x,y)=>c.moveTo(x,y),L=(x,y)=>c.lineTo(x,y),Q=(x,y,u,v)=>c.quadraticCurveTo(x,y,u,v);
   M(0,0);L(39,0);L(39,1.5);Q(29,2,34,10);L(53,42);L(72,10);Q(77,1.8,67,1.5);L(67,0);L(95,0);L(95,1.5);Q(86,1.6,79,11);
   L(55,49);L(55,76);Q(55,87,67,86.5);L(67,88);L(26,88);L(26,86.5);Q(39.8,87,39.5,76);L(39.5,50);L(14,11);Q(8,1.9,0,1.5);c.closePath();
   M(100,0);L(164,0);Q(168,0,171,-2);L(170,18);L(168.4,18);Q(167,5,155,5);L(127,5);
   L(127,40);L(151,40);Q(162,40,162,30);L(163.5,30);L(163.5,55);L(162,55);Q(161.6,45,151,45);L(127,45);
   L(127,83);L(151,83);Q(169,83,176,66);L(178,66);L(171,88);L(100,88);L(100,86.5);Q(112,86,112,76);L(112,11);Q(112,1.5,100,1.5);c.closePath();
   M(178,0);L(214,0);L(214,1.5);Q(206,1.6,209,10);L(230,65);L(247,22);L(243,11);Q(239,1.5,230,1.5);L(230,0);L(266,0);L(266,1.5);
   Q(256,1.6,259,10);L(279,65);L(298,11);Q(301,1.5,292,1.5);L(292,0);L(318,0);L(318,1.5);Q(308,1.7,305,11);
   L(278,83);L(275.5,92);L(274,92);L(250,30);L(228,83);L(225.5,92);L(224,92);L(192,12);Q(187,1.5,178,1.5);c.closePath()
 }
 function wordmark(scale){
   c.save();c.translate(-159,0);
   c.save();c.translate(0,2.6);letters();shade(5*scale,11*scale,.98);fill('#31190b');stroke('#1d1007',1.9);c.restore();
   c.save();c.translate(0,-1.1);letters();fill('#f7d998');c.restore();
   letters();fill(grad(0,0,13,92,'#f6dca2','#c69452','#c79a5a','#fad896','#e9c081','#ae773d','#e8c084'));
   stroke('#83512d',.56);
   c.save();c.clip();
   for(const facet of [
     [0,0,20,3,46.6,49,46.6,81,26,88,0,86],
     [100,0,119,4,120,81,100,89],
     [177,0,197,4,225,76,225,95,177,94],
     [230,0,248,4,275,76,275,95,230,95]
   ]){poly(facet);fill('#fff1b951')}
   for(const facet of [[46,48,61,29,56,76,69,88,47,82],[120,4,128,0,128,89,120,82],[197,4,208,4,231,66,225,76],[248,4,257,4,280,66,275,76]]){
     poly(facet);fill('#81401644')
   }
   for(const [a,b,d] of [[.8,0,39],[67,0,95],[101,0,171],[128,40,163],[128,83,171],[26,87,66],[179,0,214],[230,0,266],[292,0,318]]){
     line('#fff2c5b3',1,a,b+.47,d,b+.47)
   }
   const glint=-95+((t+2.8)%13)*47;
   c.fillStyle=grad(glint-41,0,glint+35,23,'#fff5ce00','#fff4c729','#fff4c776','#fff0a91e','#fff5ce00');c.fillRect(-2,-4,328,102);
   c.restore();letters();patina(0,0,320,90,550);c.restore()
 }
 function smallcaps(str,fontsize,tracking,y){
   c.font='600 '+fontsize+'px Cinzel, serif';c.textAlign='left';
   const widths=Array.from(str,ch=>c.measureText(ch).width+tracking);
   let x=(-widths.reduce((a,b)=>a+b,0)+tracking)/2;
   c.save();shade(1.5,3,.96);c.fillStyle='#ffe0af';
   for(let i=0;i<str.length;i++){c.fillText(str[i],x,y);x+=widths[i]}
   c.restore()
 }
 function title(x,y,s){
   c.save();c.translate(x,y);c.scale(s,s);
   wordmark(s);
   c.save();c.translate(0,112);shaft();c.restore();
   smallcaps('THE LONGBOW',21,4.4,149);
   for(const side of [-1,1])sprig(123*side,141,side,.87);
   c.restore()
 }
 function bevel(a,b,d){
   c.beginPath();c.moveTo(-a+d,-b);c.lineTo(a-d,-b);c.quadraticCurveTo(a-d*.67,-b+d*.7,a,-b+d);
   c.lineTo(a,b-d);c.quadraticCurveTo(a-d*.67,b-d*.7,a-d,b);c.lineTo(-a+d,b);c.quadraticCurveTo(-a+d*.67,b-d*.7,-a,b-d);
   c.lineTo(-a,-b+d);c.quadraticCurveTo(-a+d*.67,-b+d*.7,-a+d,-b);c.closePath()
 }
 function engraved(str,size,limit,y,col){
   c.font=size+'px Fell, Georgia, serif';c.textAlign='center';
   c.save();shade(1.8,2,.98);c.fillStyle='#1a0a03';c.fillText(str,0,y+1,limit);c.restore();
   c.fillStyle=col;c.fillText(str,0,y,limit)
 }
 function plate(id,label,y,W,H){
   const push=pressed===id, lit=focus===id, red=id==='campaign';
   hits[id]=[axis-W*.5,y-H*.5,W,H];
   const S=H/56, A=W/(2*S), B=28;
   c.save();c.translate(axis,y+(push?2*S:0));c.scale(S*(push ? 0.978:1),S*(push ? 0.978:1));
   const metal=grad(-A,-19,A,25,'#9b6839','#eccc8a','#9c6e3e','#f9dfaa','#b78747','#f6deaa','#895934','#d9ad70');
   c.save();shade(4*S,8*S,.95);bevel(A+1,B+1.5,10);fill('#150e09');stroke('#0b0807',1.35);c.restore();
   bevel(A,B,10);fill(metal);
   bevel(A-1.05,B-1.05,9.2);stroke('#6d4325',.67);
   bevel(A-2.5,B-2.5,8.4);stroke('#f7d699',.54);
   bevel(A-3,B-3,8);
   fill(red?grad(0,-25,0,25,'#280d0b','#80281d','#741d16','#651711','#4b100b','#2e0b0b'):grad(0,-25,0,25,'#0f1011','#26323a','#232e33','#19232a','#151e23','#090d10'));
   stroke('#180d08',1.6);
   c.save();c.clip();
   c.fillStyle=grad(-A,0,A,0,'#170e0aa9','#ffffff00','#ffcd8620','#ffffff00','#120708aa');c.fillRect(-A,-B,A*2,56);
   if(lit||push){c.fillStyle=push?'#170d08af':'#fca64426';c.fillRect(-A,-B,A*2,56)}
   c.restore();bevel(A,B,10);patina(-A,-B,2*A,2*B,321);
   bevel(A-5,B-5,7);stroke(lit?'#f6d088':'#d7a16180',.57);
   for(let side of [-1,1]){
     c.save();c.scale(side,1);c.translate(-A+16,0);
     for(let f of [1,-1]){
       line('#cf9a5a',.72,0,4.6*f,-3.85,9*f,0,14*f,0,17*f);
       line('#d7b275',.66,-3.85,9*f,0,6*f,3.85,9*f,0,14*f);
       rhomb(0,17*f,1,2.7,'#c69551');
       line('#b7874899',.7,1,20.5*f,10,20.5*f,13,18.5*f,25,18.5*f);
       rhomb(27,18.5*f,3.2,1.12,'#b88c56')
     }
     boss(0,0,3.2);
     c.restore()
   }
   engraved(label,26,2*A-62,8.8,grad(0,-12,0,13,'#fff2d7','#ffe8c1','#eac686'));
   if(lit){bevel(A+2.9,B+2.9,12);stroke('#ffde9d',1.25)}
   c.restore()
 }
 function settings(x,y,id,k){
   const lit=id===focus,active=id===pressed;
   hits[id]=[x-22*k,y-22*k,44*k,44*k];
   c.save();c.translate(x,y);c.scale(k*(active ? 0.92:1),k*(active ? 0.92:1));
   circle(0,0,16.8,active?'#7a5128bd':'#15141078',lit?'#ffdb94':'#ad8b5eae',lit?1.6:.94);
   const ink='#ebcf99';
   c.lineCap='round';c.lineJoin='round';
   if(id==='motion'){
     if(moving){for(let a of [-3,3])line(ink,2.4,a,-5.6,a,5.6)}
     else{poly([-3.7,-6.4,6,0,-3.7,6.4]);fill(ink)}
   }else{
     poly([-8,-2.7,-5.1,-2.7,-.7,-6.6,-.7,6.6,-5.1,2.7,-8,2.7]);stroke(ink,1.4);
     if(sound)for(let r of [5,8]){c.beginPath();c.arc(-.6,0,r,-.75,.75);stroke(ink,1.45)}
     else{line(ink,1.45,3,-2.6,8,2.6);line(ink,1.45,3,2.6,8,-2.6)}
   }
   c.restore()
 }
 c.save();
 c.lineJoin='round';c.lineCap='round';c.textBaseline='alphabetic';
 c.fillStyle=halo(w*(wide ? 0.32:.5),h*.495,Math.hypot(w,h)*.62,'#090a0b00','#090a0b00','#0806045e','#0707079e');c.fillRect(0,0,w,h);
 if(wide){
   c.fillStyle=grad(w*.36,0,w,0,'#0b090700','#100e0b34','#100c09a0','#0b0909c6');c.fillRect(0,0,w,h)
 }else{
   c.fillStyle=grad(0,0,0,h,'#090a0b58','#080a0c19','#080a0c00','#100a0700','#0d0a0850','#080603e3');c.fillRect(0,0,w,h)
 }
 const H=Math.max(44,Math.min(span*(wide ? 0.086:.064),w*(wide ? 0.087:.155))), gap=clamp(5,H*.17,16);
 const W=Math.min(wide?clamp(w*.406,218,w*.468):w*.78,H*6.45);
 const moreH=Math.max(44,H*.84);
 const base=h-safeBottom-(wide?Math.max(4,span*.15-Math.max(0,535-span)*.26):Math.max(6,span*.038-safeBottom*.72));
 const top=base-moreH-2*gap-2*H;
 const sz=Math.max(.12,Math.min((wide?clamp(w*.324,154,w*.396):w*.732)/318,span*(wide ? 0.165:.098)/90,(top-safeTop-22)/160));
 const y=wide?safeTop+(top-safeTop-150*sz)*.52:safeTop+Math.max(48,span*.082-safeTop*.52);
 // On very short displays preserve a gutter by the transport control.
 title(axis,y,wide&&y<safeTop+46?Math.min(sz,Math.max(.28,((w-axis)-52)/159)):sz);
 plate('campaign','Campaign',top+H/2,W,H);
 plate('march','March to Calais',top+H*1.5+gap,W,H);
 hits.more=[axis-W*.5,base-moreH,W,moreH];
 c.save();c.translate(axis,base-moreH*.5+(pressed==='more'?1:0));
 const s=Math.min(Math.max(.75,W/298),moreH/40);c.scale(s,s);
 const col=focus==='more'?'#fff3bb':'#fae2bc';
 engraved('More ways to play',20.7,187,6.2,col);
 for(let side of [1,-1]){
   c.save();c.scale(side,1);
   const end=Math.min(127,W/(2*s)-6);
   if(end>98){line('#c29458',.88,91,0,end-6,0);rhomb(end,0,6,1.9,'#d8b370')}
   c.restore()
 }
 if(focus==='more')line(col,.85,-76,13,76,13);
 c.restore();
 const k=clamp(1,Math.min(w/393,h/672),1.52);
 settings(29*k,safeTop+27*k,'sound',k);if(!state.still)settings(w-29*k,safeTop+27*k,'motion',k);
 c.restore();
 return hits
}
