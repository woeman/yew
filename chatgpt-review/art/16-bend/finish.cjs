'use strict';
const fs=require('node:fs'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const {project}=require('./film.cjs'),replay=require('./replay.cjs'),makeHUD=require('./hud.cjs');
const marks=Function(fs.readFileSync('overlay.js','utf8')+';return marks16')();
const stills={64:'The-Double-Bend',128:'Heavier-Bows',216:'Genoese',438:'Mounted-Charge',532:'Forty-Eight-Arrows',613:'The-Crossing'};
async function finish(){
 const w=480,h=1040,canvas=createCanvas(w,h),c=canvas.getContext('2d'),hud=await makeHUD();
 const proof=process.argv.includes('--stills');
 let i=0;
 for(const frame of replay()){
   const n=i++,{g,focus}=frame,p=project(frame);
   if(proof&&!stills[n]){hud.track(frame,n);continue}
   const image=await loadImage('frames/'+String(n).padStart(4,'0')+'.jpg');
   if(image.width!==w||image.height!==h)throw Error('Check frame size');
   c.save();c.drawImage(image,0,0);c.scale(w/p.w,h/p.h);
   marks(c,g,p,{select:g.structs.find(o=>o.id===focus)},n/replay.FPS);
   hud(c,frame,p,n);c.restore();
   if(stills[n])fs.writeFileSync(stills[n]+'.jpg',canvas.toBuffer('image/jpeg',95));
   if(!proof&&!process.stdout.write(canvas.data()))await new Promise(f=>process.stdout.once('drain',f))
 }
 if(i!==replay.COUNT)throw Error(i+' frames')
}
finish().catch(e=>{console.error(e);process.exitCode=1})
