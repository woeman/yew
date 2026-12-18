// Draw the very same two control surfaces on the GL capture in CSS units.
const fs=require('node:fs'),path=require('node:path');
const {createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
process.chdir(__dirname);
eval(fs.readFileSync('gilt.js','utf8')+'\n'+fs.readFileSync('table.js','utf8'));
const project=fs.existsSync('../03-direction')?'../':'../art/';
const raw=fs.existsSync('../06-weather')?'../06-weather/check/':'check/';
const game=fs.existsSync('../game')?'../game':'../../../game';
for(const [f,name] of [['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell'],['im-fell-english-latin-400-italic','Fell']]){
 const ttf=path.join(process.env.YEW_FONT_DIR||'..',f+'.ttf');
 if(fs.existsSync(ttf))GlobalFonts.registerFromPath(ttf,name);
 else GlobalFonts.registerFromPath(game+'/assets/fonts/'+f+'.woff2',name)
}
const num=j=>String(j).padStart(4,'0')+'.jpg';
const ease=x=>x<0?0:x>1?1:x*x*(3-2*x);
function write(c,file){fs.writeFileSync(file,c.toBuffer('image/jpeg',96))}
async function build(name){
 const title=name==='walk',wide=name==='landscape',w=wide?960:390,h=wide?540:845,d=wide?1:480/390;
 const frame=createCanvas(w*d,h*d),c=frame.getContext('2d'),glass=createCanvas(frame.width,frame.height),ui=glass.getContext('2d');
 c.scale(d,d);ui.scale(d,d);
 const table=title?await loadImage(project+'03-direction/table.png'):null;
 const dest=name+'-frames/';
 fs.mkdirSync(dest,{recursive:true});
 const taps=[['sound',1.04],['campaign',5.83],['crecy',7.66],['agincourt',9.54],['ride',11.78]];
 for(let j=0;j<(title?384:480);j++){
  const t=j/24, out=dest+num(j),current=title?'portrait':name;
  if(!title&&j<336){
   if(!fs.existsSync(out))fs.linkSync(raw+name+'/'+num(j),out);
   continue;
  }
  ui.clearRect(0,0,w,h);
  const tap=taps.find(([,at])=>Math.abs(t-at)<.27),pressed=tap&&t<tap[1]&&t>tap[1]-.18?tap[0]:null;
  let hits;
  if(title&&t>=12){
   const image=await loadImage('battleframes/'+num(j-288));
   c.drawImage(image,0,0,w,h)
  }else if(title&&t>=6){
   hits=drawTable(c,w,h,table,{t,selected:t>=7.66&&t<9.54?'crecy':'agincourt',pressed});
   if(j===257)write(frame,'The-Pavilion.jpg')
  }else{
   const image=await loadImage(raw+current+'/'+num(title?j+150:j));
   c.drawImage(image,0,0,w,h);
   hits=drawGilt(ui,w,h,{t,pressed:title?pressed:null,sound:title&&t>1.04,moving:true});
   c.globalAlpha=title?1:ease((t-14)/1.62);c.drawImage(glass,0,0,w,h);c.globalAlpha=1;
   if(!title&&j===436)write(frame,wide?'Dawn-Landscape.jpg':'Dawn-Portrait.jpg')
  }
  if(title&&tap&&hits?.[tap[0]]){
   const [x,y,a,b]=hits[tap[0]],v=(t-tap[1]+.27)/.54;
   c.save();c.globalAlpha=.89*Math.sin(v*Math.PI);
   c.strokeStyle='#ffe6ae';c.lineWidth=1.5;c.fillStyle='#f8c87748';c.beginPath();
   c.arc(x+a*(a>160?.82:.5),y+b*.5,7+v*v*25,0,2*Math.PI);c.fill();c.stroke();c.restore()
  }
  if(title){
   const alpha=Math.max(1-ease(Math.abs(t-6)/.27),1-ease(Math.abs(t-12)/.31),ease((t-15.55)/.45));
   c.fillStyle='rgba(12,10,8,'+alpha+')';c.fillRect(0,0,w,h)
  }
  write(frame,out);
 }
 console.log('Composed',name,frame.width,frame.height)
}
(async()=>{for(const name of process.argv.slice(2))await build(name)})().catch(e=>{console.error(e);process.exitCode=1});
