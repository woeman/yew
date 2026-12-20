'use strict';
// Offline compositor. Use the game's own forecast, buttons, counters and supply art.
// The caption and fading contact ring are film annotations only.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas,GlobalFonts,loadImage}=require('@napi-rs/canvas');
const {loadEngine,FPS}=require('./replay.cjs');

function locate(...names){
 const file=names.map(name=>path.join(__dirname,name)).find(f=>fs.existsSync(f));
 if(!file)throw Error('Missing '+names.join(' or '));
 return file
}
function legend(c,text,x,y){
 c.save();
 c.translate(x,y);c.textAlign='center';c.textBaseline='middle';c.font='18px Fell, Georgia, serif';
 const width=Math.min(286,Math.ceil(c.measureText(text).width)),edge=width/2+19;
 const wash=c.createLinearGradient(-edge-31,0,edge+31,0);
 for(const [k,v] of [[0,0],[.12,.78],[.5,.88],[.88,.78],[1,0]])wash.addColorStop(k,'rgba(18,12,9,'+v+')');
 c.fillStyle=wash;c.fillRect(-edge-31,-16,2*edge+62,32);
 const rule=c.createLinearGradient(-edge,0,edge,0);
 for(const [k,v] of [[0,'#98623000'],[.5,'#e9bb79'],[1,'#98623000']])rule.addColorStop(k,v);
 c.fillStyle=rule;
 for(const h of [-16,15])c.fillRect(-edge,h,2*edge,1);
 c.fillStyle='#deb074';
 for(const k of [-1,1]){
  c.save();c.translate((edge-6)*k,0);c.rotate(Math.PI/4);c.fillRect(-2,-2,4,4);c.restore()
 }
 c.fillStyle='#fff1d1';c.fillText(text,0,1,width);c.restore()
}
module.exports=async function makeHUD(){
 const html=fs.readFileSync(locate('orig.html','../15-table-to-field/Yew-From-Table-to-Field.html','../b15/Yew-From-Table-to-Field.html'),'utf8');
 const source=html.includes('id="game">')?JSON.parse(html.split('id="game">')[1].split('</script>')[0]):html;
 function section(from,to){
  const a=source.indexOf(from),b=source.indexOf(to,a);
  if(a<0||b<a)throw Error('Missing game source near '+from);
  return source.slice(a,b)
 }
 for(const [family,ttf] of [['Fell','im-fell-english-latin-400-normal.ttf'],['Cinzel','cinzel-latin-600-normal.ttf']]){
  if(!GlobalFonts.registerFromPath(locate('../13-shield-wall/'+ttf,'../'+ttf),family))throw Error('Cannot register '+ttf)
 }
 const images=JSON.parse(section('const bundledImages = ',';\n').slice('const bundledImages = '.length));
 const image=name=>loadImage(Buffer.from(images['assets/art/'+name].split(',')[1],'base64'));
 const [orders,ground]=await Promise.all([image('orders.webp'),image('ground-tile.jpg')]);
 const {Y,D,A,S,camera}=loadEngine();
 // Preserve forecast pathing. Only tile-row positions and their clipping change with pitch.
 const scout=section('const scoutCache =','// Preparation aid')
  .replace('(Math.floor(i / g.W) + .5) * scale','(Math.floor(i / g.W) + .5) * R.sy')
  .replace('scale * g.W, scale * g.H','scale * g.W, R.sy * g.H');
 const draw=vm.runInNewContext(`
  'use strict';
  const {tileDef,idx,getField,N8}=maps,{frenchCouncil}=systems,{cameraViews}=camera;
  let fieldCache=null,geometry=null;
  const view={},showTrail=true,activeButton='',focusButton='';
  ${scout}
  ${section('const supplyAtlas=', 'function fitField(')}
  ${section('function engrave(', '\nboot();')}
  (function draw(g,r,cam){
   view.cam=cam;geometry=fieldLayout(g,r.w,r.h);
   const c=r.ctx,{w,h,top,bottom}=geometry;
   c.save();c.beginPath();c.rect(0,top,w,h-top-bottom);c.clip();
   drawScout(c,g,r,r.time,false);c.restore();
   fieldChrome(g,r);
   return geometry
  })`,{Y,DATA:D,maps:A,systems:S,camera,A:{orders,art:{ground}},document:{createElement:()=>createCanvas(1,1)}});
 let last='',down=0;
 function track({tap,view,g},index){
  const key=tap?[...tap,view,g.waveIndex].join('/'):'';
  if(key!==last){last=key;down=index}
 }
 function hud(c,frame,p,index){
  const {g,view,caption,tap,focus}=frame;
  const focused=g.structs.find(s=>s.id===focus);
  const placing=g.phase==='build'?(view==='field'?'archers':focused?.unit==='stakes'?'stakes':null):null;
  const ui={placing,heroSel:false,aim:!!tap&&g.phase==='wave'&&g.volley.cd<=0};
  const r={...p,ctx:c,c:c.canvas,dpr:c.canvas.width/p.w,time:index/FPS,ui};
  // The replay advances more fixed steps during the two accelerated approaches.
  const speed=index>=144&&index<240?3:index>=384&&index<504?2:1;
  const {w,h,top,bottom}=draw(speed===g.speed?g:{...g,speed},r,view);
  track(frame,index);
  c.save();c.beginPath();c.rect(0,top,w,h-top-bottom);c.clip();
  if(tap){
   const t=Math.max(0,Math.min(1,(index-down)/9));
   c.save();c.globalAlpha=1-t*t;
   c.beginPath();c.arc(p.ox+tap[0]*p.s,p.oy+tap[1]*p.sy,10+16*t,0,2*Math.PI);
   c.strokeStyle='#2915018a';c.lineWidth=3.6;c.stroke();
   c.strokeStyle='#ffe2a0';c.lineWidth=1.65;c.stroke();c.restore()
  }
  if(caption)legend(c,caption,w/2,h-bottom-29);
  c.restore()
 }
 hud.track=track;return hud
};
