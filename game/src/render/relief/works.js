// Local geometry in tiles. A defence is centred on its engine position, facing +Y.
// All variations are baked once. No decoration reads or advances the simulation RNG.
export function worksModels16(build){
 const mesh={}, oak='#8a5c35',grain='#b98851',heart='#613e24',iron='#454141',straw='#ebd294';
 const beam=(G,a,b,r,col=oak,m=1,n=5)=>G.tube(a,b,r,r,col,m,n,false);
 const register=(name,fn)=>mesh[name]=build(fn);
 function paling(G,hard,broken){
  const {tube,mix,ball,random:r}=G;
  const timbers=hard?7:5;
  for(let i=0;i<timbers;i++){
   const k=i/(timbers-1)-.5,x=k*.81,y=(i%2?-.34:-.18)+r()*.046;
   const h=.355+r()*.091+(hard?.072:0),l=.46+r()*.054;
   const p=t=>[x+t*(k*.083-.03),y+l*t,-.076+h*t];
   const skin=mix(hard?'#4f301d':oak,.79+r()*.43),snap=broken&&(i===1||i===timbers-1);
   ball([x,y+.08,.02],[.10,.15,.063],mix('#48311e',.74+r()*.39),0,5,2);
   tube(p(0),p(snap?.48:.99),.054,.044,skin,1,6,false);
   if(snap){
    tube(p(.48),p(.58),.044,.009,'#c39663',1,5,false);
    tube([x+.01,y+.16,.059],[x+.06,y+.53,.04],.043,.006,skin,1,5);
    continue
   }
   tube(p(.99),p(1.32),.046,.001,hard?'#ebbc77':'#f6d79a',1,6,false);
   if(hard)tube(p(.84),p(.93),.05,.048,'#462e20',1,6,false);
   if(hard)tube(p(.9),p(.97),.052,.05,straw,1,6,false);
   const a=p(.31),b=p(.39);tube(a,b,.057,.055,'#bf9765',1,6,false)
  }
  beam(G,[-.478,-.107,.064],[.478,-.087,.057],.032,heart);
  if(hard)beam(G,[-.478,-.204,.082],[.478,-.224,.074],.026,grain)
 }
 for(let hardened=0;hardened<2;hardened++)for(let broken=0;broken<2;broken++)
  register('stake16'+hardened+broken,G=>paling(G,hardened,broken));

 // The furrow sits between two lips and a mound of fresh spoil.
 function ditch(G,pitch){
  const {random:r,mix,quad,ball}=G;
  const colors=['#59432f','#886244','#443122','#2e2116',pitch?'#14131a':'#2f251e','#342317','#6d5033','#8b6642','#4d3523'];
  let prev;
  for(let i=0;i<=10;i++){
   const x=i*.098-.49,off=.03*r(),y=(x*x-.12)*.25;
   const v=[[-.408,-.056],[-.324,.097],[-.267,.126],[-.2,.056],[-.145,.039],[.13,.039],[.198,.054],[.25,.081],[.30,.062],[.365,-.05]]
    .map(([d,z],j)=>[x,y+d+off,z+((j===4||j===5)?0:r()*.046)]);
   if(prev)for(let j=0;j<v.length-1;j++)quad(prev[j],v[j],v[j+1],prev[j+1],mix(colors[j],.71+.49*r()),0);
   if(i%2)ball([x,-.317,.13],[.065,.06,.038+r()*.035],mix('#57422b',.8+.33*r()),0,4,2);
   prev=v
  }
  for(let i=0;i<4;i++){
   const x=r()*.84-.42;
   beam(G,[x-.04,-.39,.04],[x+.035,-.22,.115],.014,grain)
  }
  if(pitch)for(let x of [-.38,.37])G.box([x,-.08,.06],[.078,.045,.054],'#cc9231',0,.45);
 }
 register('trench16',G=>ditch(G,false));register('pitch16',G=>ditch(G,true));
 register('fire16',G=>{
  for(let i=0;i<7;i++){
   const x=-.36+i*.12,y=.15*(G.random()-.5),h=.21+G.random()*.29;
   const a=[x-.078,y,.05],b=[x+.076,y,.055],d=[x+.059,y-.018,h*.79],e=[x-.043,y+.035,h];
   G.tri(a,b,d,'#df4815',10);G.tri(a,d,e,'#ee6c1f',10);
   G.tri([x,y-.115,.058],[x,y+.081,.06],d,'#ffbf38',10);
   G.tri([x-.072,y-.026,.071],[x+.058,y-.021,.067],[x-.015,y-.062,h*.65],'#ffe19b',10)
  }
 });
 function wagon(G,broken){
  const {tube,box,mix,quad,random:r}=G;
  const q=(a,b,d,col,m=1)=>beam(G,a,b,d,col,m,5);
  for(const sign of [-1,1]){
   const x=sign*.324;
   q([sign*.21,-.31,.18],[sign*.246,.526,.113],.028,oak);
   for(let j=0;j<3;j++){
    const z=.25+j*.057;
    if(broken&&sign>0&&j===2)continue;
    box([sign*.245,-.066,z],[.029,.607,.052],j===1?oak:grain,1)
   }
   for(const y of [-.327,.175])box([sign*.266,y,.316],[.031,.05,.246],heart,1);
   const pt=(a,R)=>[x,-.119+R*Math.cos(a),.208+R*Math.sin(a)];
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,b=a+Math.PI/6;
    if(broken&&sign>0&&i===3)continue;
    q(pt(a,.193),pt(b,.193),.024,grain);
    q(pt(a,.215),pt(b,.215),.012,iron,3);
    if(i%3!==0)q(pt(a,0),pt(a,.181),.012,oak)
   }
   tube([x-sign*.039,-.119,.208],[x+sign*.043,-.119,.208],.058,.045,heart,1,7);
   tube([x+sign*.043,-.119,.208],[x+sign*.058,-.119,.208],.029,.025,iron,3,6)
  }
  box([0,-.07,.223],[.49,.582,.052],heart,1);
  for(let y of [-.369,.224]){
   box([0,y,.317],[.50,.035,.155],oak,1);
   box([0,y,.40],[.517,.042,.023],grain,1);
   for(let x of [-.164,.164])box([x,y+.022*Math.sign(y),.316],[.047,.02,.178],iron,3)
  }
  q([-.38,-.119,.208],[.38,-.119,.208],.032,heart);
  // Oiled sackcloth protects the rear sheaf. The remaining arrow heads sit low.
  G.ball([.014,-.238,.416],[.222,.132,.109],'#9e7a52',5,7,4);
  q([-.203,-.235,.453],[.203,-.241,.484],.019,heart);
  for(let b=0;b<(broken?1:2);b++){
   const x=b?.112:-.103,y=b?.034:.018;
   tube([x,y,.245],[x+.009,y+.035,.495],.082,.091,'#865832',1,7);
   tube([x+.007,y+.029,.43],[x+.009,y+.036,.468],.096,.096,'#a99b73',5,7,false);
   for(let i=0;i<8;i++){
    const a=i*.785,l=.64+.118*r(),dx=.104*Math.sin(a),dy=.09*Math.cos(a);
    const end=[x+dx,y+dy+.101,l],v=[x+dx*.83,y+dy*.83+.078,l-.087];
    q([x+dx*.58,y+dy*.63+.021,.453],end,.009,mix(straw,r()*.27+.61));
    quad(v,[v[0]+.024,v[1],v[2]+.022],[end[0]+.026,end[1],end[2]],end,i%4?'#f3dfaf':'#9d3c1f',5)
   }
  }
  if(broken)q([.203,-.437,.05],[.322,-.053,.06],.022,grain)
 }
 for(let i=0;i<2;i++)register('cart16'+i,G=>wagon(G,i));
 // Each gate leaf and each merlon can fail independently when its tile falls.
 function curtain(G,broken){
  const {box,random:r,mix}=G;
  box([0,0,.185],[1,.516,.48],'#4c443b');
  for(let row=0;row<4;row++){
   for(let i=0;i<4;i++){
    const split=row%2===0?.118:0,a=i*.25-.5-(i>0?split:0),b=a+.25+(i===0?-split:i===3?split:0);
    const c=mix('#978c75',.704+.47*r());
    const z=.024+.117*row;
    box([(a+b)*.5,0,z],[b-a-.005,.524+r()*.03,.112],c)
   }
  }
  box([0,0,.465],[.998,.537,.073],'#b4a78e');
  for(let i=0;i<3;i++){
   const x=(i-1)/3;
   if(!broken||i!==1){
    box([x,.192,.582],[.197,.186,.194],mix('#a89e87',.76+.27*r()));
    box([x,.192,.688],[.214,.198,.04],'#bdb09a')
   }else{
    box([x,.077,.534],[.149,.105,.057],'#655c50',0,.45);
    box([x-.031,-.126,.535],[.205,.092,.068],'#8f7d6d',0,-.51)
   }
  }
  if(broken){
    for(const x of [-.30,.225]){
     beam(G,[x,-.274,.41],[x+.067,-.278,.254],.019,'#2d251e',0);
     beam(G,[x+.067,-.278,.254],[x+.003,-.278,.177],.014,'#31281d',0)
    }
  }
 }
 function gate(G,direction,broken){
  const {box,tube,mix,random:r}=G;
  const jamb=-direction*.324;
  for(let j=0;j<5;j++)box([jamb,0,.076+j*.159],[.343,.658,.153],mix('#918875',.81+r()*.36));
  box([jamb,0,.82],[.373,.68,.061],'#c4b699');
  for(const y of [-.259,.259])box([jamb,y,.902],[.289,.149,.12],'#918777');
  const X=direction*.168;
  for(let j=0;j<6;j++){
   const x=direction*(-.112+j*.111),h=broken&&j%3===1?.411:.641;
   box([x,0,h*.5-.03],[.105,.174,h+.075],mix('#865733',.67+.38*r()),1)
  }
  for(const z of [.134,.491]){
   box([X,-.104,z],[.666,.035,.052],iron,3);
   for(let i=0;i<3;i++)G.ball([X+(i-1)*.251,-.126,z],[.018,.012,.018],grain,2,5,2)
  }
  beam(G,[X-direction*.263,-.129,.161],[X+direction*.234,-.129,.462],.031,heart);
  // A warm lamp marks either side of the entrance.
  box([jamb,-.342,.664],[.088,.081,.132],'#ffc569',10);
  for(let z of [.583,.732])box([jamb,-.344,z],[.107,.093,.027],iron,3);
  tube([jamb,-.348,.738],[jamb,-.348,.793],.076,.018,iron,3,4,false);
  if(broken)box([X,-.181,.067],[.404,.085,.065],heart,1,.25)
 }
 for(let i=0;i<2;i++){
  register('wall16'+i,G=>curtain(G,i));
  for(const sign of [-1,1])register('gate16'+sign+'_'+i,G=>gate(G,sign,i))
 }
 register('brace16',G=>{
  for(let i of [-1,1])beam(G,[i*.281,-.476,.01],[i*.281,-.156,.462],.055,oak,1,6);
  G.box([0,-.283,.349],[.881,.077,.094],grain,1)
 });
 register('bank16',G=>{
  for(let i=0;i<9;i++){
   const x=(i-4)*.102;
   G.ball([x,.369,.035],[.113,.11,.112+.052*G.random()],G.mix('#6a482c',.8+.37*G.random()),0,5,3);
   if(i%2===0)beam(G,[x,.288,.001],[x,.272,.187],.021,heart)
  }
  beam(G,[-.48,.282,.129],[.48,.281,.119],.035,grain)
 });
 register('pavise16',G=>{
  for(const x of [-.303,0,.303]){
   G.box([x,.365,.236],[.27,.047,.475],grain,1);
   G.box([x,.362,.246],[.238,.057,.431],'#204573',5);
   G.box([x,.363,.249],[.036,.087,.435],straw,5);
   G.box([x,.358,.488],[.251,.063,.034],grain,1);
   beam(G,[x,.188,.03],[x,.317,.325],.018,heart)
  }
 });
 return mesh
}
export function works16(M,g,t,sink){
 const hard=g.doctrine?.has('spikedStakes')?1:0,brace=g.doctrine?.has('stoneShot'),pitch=g.flags?.has('pitch');
 for(const s of g.structs){
  const {x,y,unit}=s;
  if(s.dead||!sink.visible(x,y,1.2))continue;
  const hp=s.s?.hp?s.hp/s.s.hp:1, broken=hp<=.52?1:0;
  const bright=(1+.45*Math.min(1,(s.hitFlash||0)/.15))*(.81+.19*Math.max(0,hp));
  const place=(id,yaw=0,scale=1,light=bright)=>sink.prop(M[id],x,y,yaw,scale,light);
  if(unit==='stakes'){
   sink.shade(x,y+.051,0,.555,.24,.85);
   place('stake16'+hard+broken,.057*Math.sin(x*313+y*127))
  }else if(unit==='ditch'){
   place(pitch||s.burning?'pitch16':'trench16');
   if(s.burning>0){
    const flicker=Math.sin(t*14.8+x*17)+Math.sin(t*25.3+y*3);
    place('fire16',.087*flicker,.92+.068*flicker,1.23+.141*flicker)
   }
  }else if(unit==='cart'){
   sink.shade(x,y+.051,-.37,.46,.528,.91);
   place('cart16'+broken,-.37)
  }else if(unit==='wall'||unit==='gate'){
   sink.shade(x,y+.193,0,.662,.296,.93);
   place(unit==='gate'?'gate16'+(x<g.W/2?1:-1)+'_'+broken:'wall16'+broken);
   if(brace)place('brace16')
  }else if(!s.moving){
   if(s.upgrades?.earthwork)place('bank16');
   if(s.upgrades?.pavise)place('pavise16')
  }
 }
}
