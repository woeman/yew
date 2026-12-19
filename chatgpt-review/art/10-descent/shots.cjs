// Output the same mesh, shader and camera matrices the web page uses.
const fs=require('node:fs');
process.chdir(__dirname);
const load=name=>fs.readFileSync(name+'.js','utf8');
eval(load('tableau'));const sources=['forge','coast','pavilion','lights','towns','maritime','armies','heirlooms','stage','camera','insignia','approach'].map(name=>load((['forge','pavilion','lights','heirlooms'].includes(name)?'../08-pavilion/':name==='approach'?'':'../09-campaign/')+name)).join('\n');
eval(load('tableau')+'\n'+orderBuilders(sources)+`
const {vertices,tex}=makePavilion(),sets={};
for(const id of Object.keys(approaches)){
 for(const wide of [false,true]){
  let w=wide?960:480,h=wide?540:1040;
  const moves=process.argv.includes('test')?[0,.5,1]:Array.from({length:95},(_,i)=>(i-16)/(flightTime*24));
  let frames=moves.map((p,i)=>p<0?pavilionCamera(w,h,3+i/24,1,true,id==='march'?1:-1):approachView(w,h,3+i/24,id,Math.min(p,1)));
  for(const f of frames)f.orders??=[-1,-1];
  sets[id+(wide?'Wide':'')]=frames
 }
}
fs.writeFileSync('scenes.json',JSON.stringify({vert:hallVert,frag:hallFrag,sets,n:vertices.byteLength}));
process.stdout.write(Buffer.from(vertices.buffer,vertices.byteOffset,vertices.byteLength));process.stdout.write(tex);
`)
