// Use the actual compiled map, challenge controls and dispatch. The fading tap rings
// show the scripted input in the film only. Coordinates come from real hit targets.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');
const p=require('./plan.cjs'),{w,h,W,H}=p;
const file=fs.readFileSync('Yew-From-Table-to-Field.html','utf8');
const page=file.slice(file.indexOf('<script>'));
const drill=JSON.parse(file.split('id="six">')[1].split('</script>')[0]);
function segment(text,a,b){
 const i=text.indexOf(a),j=text.indexOf(b,i);
 if(i<0||j<i)throw Error('source markers not found '+a+' '+b);
 return text.slice(i,j)
}
const table=segment(page,'function pavilionCamera(','function installHall(ui)')+
            segment(page,'function twinOrders(','function makeFoley(');
const {drawInsignia,locationInk,projectedPlaces,pavilionCamera,flightTime}=Function(table+';return {drawInsignia,locationInk,projectedPlaces,pavilionCamera,flightTime}')();
const scene=segment(drill,'// The field runs in metres','function signals(media)')+
   segment(drill,'function dispatch(','window.Yew=true;');
const {orders,dispatch,order,rehearsal}=Function(scene+';return {orders,dispatch,order,rehearsal}')();
const family=[['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell'],['im-fell-english-latin-400-italic','Fell']];
for(const [font,name] of family){
 const choices=['..','../13-shield-wall','../14-agincourt','../b14','../../../game/assets/fonts'].flatMap(d=>['.ttf','.woff2'].map(e=>path.join(d,font+e)));
 const ref=choices.find(v=>fs.existsSync(v));
 if(ref)GlobalFonts.registerFromPath(ref,name);
 else throw Error('Missing '+font);
}
const cv=createCanvas(W,H),c=cv.getContext('2d'),num=i=>String(i).padStart(4,'0');
c.scale(W/w,H/h);
for(const d of ['frames','rings'])fs.mkdirSync('render/'+d,{recursive:true});
function store(i,folder='frames'){fs.writeFileSync('render/'+folder+'/'+num(i)+'.png',cv.toBuffer('image/png'))}
function clear(){c.clearRect(0,0,w,h)}
function dark(a){c.fillStyle='rgba(10,8,6,'+a+')';c.fillRect(0,0,w,h)}
function touch(i,at,rect){
 if(!rect)throw Error('Missing tap target at '+at);
 if(i<at-8||i>=at+5)return;
 const [x,y,width,height]=rect,s=(i-at+8)/13;
 c.save();c.translate(x+width*.77,y+height*.4);
 c.globalAlpha=.92*Math.sin(s*Math.PI);c.lineWidth=1.9;
 c.strokeStyle='#ffdd98';c.fillStyle='#ffecba54';
 c.shadowColor='#120b04';c.shadowBlur=5;
 c.beginPath();c.arc(0,0,5+22*s,0,Math.PI*2);c.fill();c.stroke();
 c.restore()
}
function skip(top){
 const y=top?15:h-62;
 c.save();c.font='italic 17px Fell, Georgia, serif';
 c.fillStyle='#100b07bf';c.fillRect(w-104,y,86,44);
 c.lineWidth=1;c.strokeStyle='#c69c5f99';c.strokeRect(w-104,y,86,44);
 c.textAlign='center';c.fillStyle='#f5dfad';c.fillText('Skip',w-61,y+28);c.restore()
}
const points=projectedPlaces(pavilionCamera(w,h,1));
const shots=rehearsal().shots;
async function edit(){
 p.touches=[];
 for(const shot of shots){
   const at=Math.round(shot.t*p.fps)+p.start;
   const state={phase:'play',mode:'watch',t:shot.t-.01,s:rehearsal(shot.t-.01)};
   clear();const button=orders(c,w,h,state)['lane'+shot.lane];
   p.touches.push([at-8,at+5]);
   for(let i=at-8;i<at+5;i++){clear();touch(i,at,button);store(i,'rings')}
 }
 fs.writeFileSync('render/plan.json',JSON.stringify(p));
 const mapFrames=Array.from({length:p.land},(_,i)=>i).concat(Array.from({length:p.length-p.returnAt},(_,i)=>p.returnAt+i));
 for(const i of mapFrames){
   const returning=i>=p.returnAt,src=returning?p.table+i-p.returnAt:i,t=src/p.fps;
   const img=await loadImage('render/room/'+num(src)+'.jpg');clear();c.drawImage(img,0,0,w,h);
   if(src<p.table)skip(false);
   else if(src<p.launch){
     const hits=drawInsignia(c,w,h,{points,selected:'agincourt',t,best:returning?6:null,pressed:src>=p.launch-3?'sortie':null});
     if(!returning)touch(i,p.launch,hits.sortie)
   }else{
     locationInk(c,w,h,'agincourt',(src-p.launch)/p.fps/flightTime,0);
     skip(true)
   }
   if(i<8)dark(1-(i+1)/8);
   if(i>=p.length-17)dark((i-p.length+18)/17);
   store(i)
 }
 const entry=await loadImage('render/entry/0000.jpg'),end=await loadImage('render/end/0000.jpg');
 for(let i=p.land;i<p.start;i++){
   clear();c.drawImage(entry,0,0,w,h);
   const hit=orders(c,w,h,{phase:'intro',mode:'watch',s:order(),t:0,mute:false});
   touch(i,p.start,hit.begin);store(i)
 }
 for(let i=p.end;i<p.returnAt;i++){
   clear();c.drawImage(end,0,0,w,h);
   const hit=dispatch(c,w,h,{phase:'end',mode:'watch',t:21.6,s:rehearsal()},6);
   touch(i,p.returnAt,hit.back);store(i)
 }
}
edit().catch(e=>{console.error(e);process.exitCode=1});
