// Share the production map and hit targets with the contact prints and the phone walkthrough.
const fs=require('node:fs'),path=require('node:path'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');
process.chdir(__dirname);
eval(['insignia','camera'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n'));
const fonts=process.env.YEW_FONT_DIR||'..';
const game=fs.existsSync('../game')?'../game':'../../../game';
for(const [f,name] of [['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell'],['im-fell-english-latin-400-italic','Fell']]){
 const ttf=path.join(fonts,f+'.ttf');
 if(fs.existsSync(ttf))GlobalFonts.registerFromPath(ttf,name);
 else GlobalFonts.registerFromPath(game+'/assets/fonts/'+f+'.woff2',name)
}
const out=(cv,file)=>fs.writeFileSync(file,cv.toBuffer('image/jpeg',96));
const num=j=>String(j).padStart(4,'0')+'.jpg';
async function contact(input,file,mode,w,h,d=1){
 const img=await loadImage(input),cv=createCanvas(Math.round(w*d),Math.round(h*d)),c=cv.getContext('2d');
 c.scale(cv.width/w,cv.height/h);c.drawImage(img,0,0,w,h);
 const points=projectedPlaces(pavilionCamera(w,h,1,1,true,mode==='march'?1:-1));
 const hits=drawInsignia(c,w,h,{t:1,selected:mode,points});
 for(const [id,[x,y,W,H]] of Object.entries(hits)){
  if(x<-.5||y<-.5||x+W>w+.5||y+H>h+.5||H<43.99||W<43.99)throw Error('Layout '+id)
 }
 out(cv,file);
}
async function walkthrough(){
 fs.mkdirSync('campaign-frames',{recursive:true});
 const w=390,h=845,d=432/390,cv=createCanvas(432,936),c=cv.getContext('2d');
 c.scale(d,d);
 const taps=[['march',4],['harfleur',8.5],['crecy',9.76],['agincourt',10.96]];
 const points=projectedPlaces(pavilionCamera(w,h,1));
 for(let i=0;i<240;i++){
  const t=i/20,src='check/live/'+num(i),image=await loadImage(src);
  c.drawImage(image,0,0,w,h);
  const tap=taps.find(([,at])=>Math.abs(t-at)<.25),pressed=tap&&t<tap[1]&&t>=tap[1]-.15?tap[0]:null;
  const selected=[...taps].reverse().find(([,at])=>t>=at)?.[0]||'agincourt';
  if(t>=2.24){
   const hits=drawInsignia(c,w,h,{t,selected,points,pressed});
   if(tap){
    const [x,y,W,H]=hits[tap[0]],s=(t-tap[1]+.25)*2;
    c.save();c.globalAlpha=.9*Math.sin(Math.PI*s);c.fillStyle='#ffeac94d';c.strokeStyle='#ffdfa3';c.lineWidth=1.4;c.beginPath();c.arc(x+W*.66,y+H*.5,7+17*s,0,Math.PI*2);c.fill();c.stroke();c.restore()
   }
  }else{
   c.save(); c.font='italic 17px Fell, Georgia, serif';c.fillStyle='#100b07bf';c.fillRect(w-104,h-62,86,44);
   c.strokeStyle='#c69c5f99';c.strokeRect(w-104,h-62,86,44);c.textAlign='center';c.fillStyle='#f5dfad';c.fillText('Skip',w-61,h-34);c.restore()
  }
  out(cv,'campaign-frames/'+num(i))
 }
}
async function start(){
 if(process.argv.includes('prints')){
  await contact('check/portrait/0000.jpg','Pavilion-March.jpg','march',390,845,480/390);
  await contact('check/desktop/0000.jpg','Pavilion-Wide.jpg','march',960,540);
  await contact('check/phone/0004.jpg','Pavilion-Agincourt.jpg','agincourt',390,845);
 }
 if(process.argv.includes('movie'))await walkthrough();
}
start().catch(e=>{console.error(e);process.exitCode=1});
