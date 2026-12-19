// Offline capture uses the production camera, headers and campaign controls.
const {createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');
const fs=require('fs');
process.chdir(__dirname);
for(const [f,n] of [['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell'],['im-fell-english-latin-400-italic','Fell']]){
 if(process.env.YEW_FONT_DIR)GlobalFonts.registerFromPath(process.env.YEW_FONT_DIR+'/'+f+'.ttf',n);
 else GlobalFonts.registerFromPath('../../../game/assets/fonts/'+f+'.woff2',n)
}
eval(['../09-campaign/insignia','../09-campaign/camera','approach'].map(s=>fs.readFileSync(s+'.js','utf8')).join('\n'));
const num=i=>String(i).padStart(4,'0')+'.jpg';
async function render(){
 const test=process.argv.includes('test');
 for(const wide of [true,false]){
  let n=0,folder=wide?'tour':'preamble';
  fs.mkdirSync(folder,{recursive:true});
  const w=wide?960:390,h=wide?540:845,cv=createCanvas(wide?960:480,wide?540:1040);
  const c=cv.getContext('2d');c.scale(cv.width/w,cv.height/h);
  for(const id of wide?['crecy','harfleur','march','agincourt']:['agincourt']){
   for(const j of test?[5,64,83]:Array.from({length:95},(_,i)=>i)){
    const img=await loadImage((process.env.FRAMES||'frames')+'/'+id+(wide?'Wide':'')+'/'+num(j));
    c.drawImage(img,0,0,w,h);
    if(j<16){
     const hits=drawInsignia(c,w,h,{points:projectedPlaces(pavilionCamera(w,h,1)),t:3+j/24,selected:id,pressed:j>10?'ride':''});
     if(j>=10){
      const [x,y,a,b]=hits.ride;
      c.beginPath();c.arc(x+a*.67,y+b*.55,6+2*(j-10),0,7);
      c.strokeStyle='#ffeab8';c.lineWidth=1;c.fillStyle='#ffdd8c52';c.fill();c.stroke()
     }
    }else{
     locationInk(c,w,h,id,Math.min(1,(j-16)/(24*2.85)),0);
     if(!wide){
      c.fillStyle='#140d09bf';c.fillRect(w-104,15,86,44);c.strokeStyle='#c29857';c.lineWidth=1;c.strokeRect(w-104,15,86,44);
      c.font='italic 17px Fell, Georgia, serif';c.fillStyle='#f3d69b';c.textAlign='center';c.fillText('Skip',w-61,43)
     }
    }
    if(wide&&j>=87){c.fillStyle='rgba(8,5,3,'+((j-87)/8)+')';c.fillRect(0,0,w,h)}
    const out=cv.toBuffer('image/jpeg',96);
    fs.writeFileSync(folder+'/'+num(n++),out);
    if(wide&&id==='agincourt'&&j===64)fs.writeFileSync('Agincourt-Volley.jpg',out)
   }
  }
 }
}
render().catch(e=>{console.error(e);process.exitCode=1})
