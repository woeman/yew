// Stream top-down RGBA frames, applying the live orders or the closing title.
const fs=require('node:fs'),{createCanvas,GlobalFonts}=require('@napi-rs/canvas');
const phone=process.argv[2]==='phone',w=phone?480:960,h=phone?1040:540;
const source=['battle','orders'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n');
const {orders,rehearsal}=eval('(()=>{'+source+';return {orders,rehearsal}})()');
for(const [f,family] of [['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell']])
 GlobalFonts.registerFromPath(fs.existsSync(f+'.ttf')?f+'.ttf':'../13-shield-wall/'+f+'.ttf',family);
const canvas=createCanvas(w,h),c=canvas.getContext('2d'),pixels=c.createImageData(w,h);
const length=w*h*4,buffer=Buffer.from(pixels.data.buffer,pixels.data.byteOffset,length);
const write=async b=>{if(!process.stdout.write(b))await new Promise(f=>process.stdout.once('drain',f))};
const stills=phone?{284:'The-Five-Companies.jpg',468:'The-Line-Held.jpg'}:{31:'The-French-Host.jpg',80:'The-Left-Wing.jpg',269:'English-Volley.jpg',442:'The-Last-Standard.jpg'};
const smooth=x=>{let y=Math.max(0,Math.min(1,x));return y*y*(3-2*y)};
function paint(i){
 let t=i/24;
 c.putImageData(pixels,0,0);
 c.save();
 if(phone){
  c.scale(w/390,h/845);t=Math.min(21.6,t);
  orders(c,390,845,{phase:t>=21.6?'end':'play',t,mode:'watch',s:rehearsal(t)});
 }else{
  if(t>20.82){
   const d=smooth((t-20.82)/1.17);c.globalAlpha=d*.67;c.fillStyle='#050709';c.fillRect(0,0,w,h);
   c.globalAlpha=d;c.textBaseline='middle';c.textAlign='center';
   c.shadowColor='#030505';c.shadowBlur=10;c.fillStyle='#f5e3b6';c.font='88px Cinzel';
   c.fillText('Y E W',480,235);
   c.font='19px Cinzel';c.fillStyle='#edcf97';c.fillText('A G I N C O U R T    ·    1 4 1 5',480,328);
   c.lineWidth=1;c.strokeStyle='#d5af69';c.beginPath();
   for(let side of [-1,1]){c.moveTo(480+side*9,296);c.lineTo(480+side*(9+149*d),296)}c.stroke();
   c.save();c.translate(480,296);c.rotate(Math.PI/4);c.fillRect(-3,-3,6,6);c.restore()
  }
  if(i<7||i>565){c.globalAlpha=1-Math.min((i+2)/9,(576-i)/11);c.fillStyle='#050709';c.fillRect(0,0,w,h)}
 }
 c.restore();
 if(stills[i])fs.writeFileSync(stills[i],canvas.toBuffer('image/jpeg',95));
 return canvas.data()
}
(async()=>{
 let size=0,i=0;
 for await(const part of process.stdin){
  let k=0;
  while(k<part.length){
    const n=Math.min(length-size,part.length-k);part.copy(buffer,size,k,k+n);k+=n;size+=n;
    if(size===length){await write(paint(i++));size=0}
  }
 }
 if(size||i!==+(process.env.FRAMES||576))throw Error('Unexpected frame count '+i+' bytes left '+size)
})().catch(e=>{console.error(e);process.exitCode=1})
