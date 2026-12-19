const fs=require('node:fs'),path=require('node:path'),{createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');
const src=['charge','orders'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n');
const {orders,order,nock,loose}=eval('(()=>{'+src+';return {orders,order,nock,loose}})()');
const fonts=process.env.YEW_FONT_DIR||'.';
const game=fs.existsSync('../game')?'../game':'../../../game';
for(const [f,name] of [['cinzel-latin-600-normal','Cinzel'],['im-fell-english-latin-400-normal','Fell']]){
 const ttf=path.join(fonts,f+'.ttf');
 if(fs.existsSync(ttf))GlobalFonts.registerFromPath(ttf,name);
 else GlobalFonts.registerFromPath(game+'/assets/fonts/'+f+'.woff2',name)
}
const frame=i=>String(i).padStart(4,'0')+'.jpg';
const state=t=>{
 const s=order();
 for(let end of [3.35,6.35,8.95]){
   if(t>=end-1.68)nock(s,end-1.68);
   if(t>=end)loose(s,end)
 }
 return {phase:t<13.3?'play':'end',s,t,mode:'watch'}
};
async function render(){
 const samples=process.argv.slice(2);
 const all=samples.length===0;
 let target=all?'phonefilm':'sample';
 fs.mkdirSync(target,{recursive:true});
 const w=390,h=845,canvas=createCanvas(480,1040),c=canvas.getContext('2d');
 c.scale(480/w,1040/h);
 for(const i of all?Array.from({length:384},(_,i)=>i):samples.map(Number)){
   let p=all?frame(Math.min(i,319)):frame(i);
   let im=await loadImage('phone/'+p);
   c.drawImage(im,0,0,w,h);
   orders(c,w,h,state(i/24));
   fs.writeFileSync(target+'/'+frame(i),canvas.toBuffer('image/jpeg',96));
 }
}
render();
