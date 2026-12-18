const fs=require('node:fs');
const source=['forge','coast','pavilion','lights','towns','maritime','armies','heirlooms','stage','camera'].map(f=>fs.readFileSync((fs.existsSync(f+'.js')?'':'../08-pavilion/')+f+'.js','utf8')).join('\n');
eval(source+`
const {vertices,tex}=makePavilion();
console.error(vertices.length/42,'triangles');
if(!vertices.every(Number.isFinite))throw Error('bad geometry');
let sets={};for(let [name,w,h,shot,steps] of [['portrait',480,1040,false,[1,6,11,15]],['wide',960,540,true,[0,3,6.47,8.95,12,15.9]],['phone',390,845,true,[1,6.41,9.61,13.55,15.9]],['small',320,568,false,[4]],['desktop',960,540,false,[4]],['compact',568,320,false,[4]],['film',864,486,true,Array.from({length:320},(_,i)=>i/20)],['live',432,936,false,Array.from({length:240},(_,i)=>i/20)]]){
 let frames=steps.map(t=>pavilionCamera(w,h,t,name==='live'?Math.min(1,t/2.24):1,!shot,shot?-1:name==='live'?(t>4&&t<8.5?Math.min(1,(t-4)/1.4):-1):1,shot));
 sets[name]=frames;
 if(!shot)console.error(name,JSON.stringify(projectedPlaces(frames.at(-1)),(k,v)=>typeof v==='number'?Math.round(v):v))
}
let m=JSON.stringify({vert:hallVert,frag:hallFrag,sets,n:vertices.byteLength});
fs.writeFileSync('check/scenes.json',m);
const out=process.stdout;out.write(Buffer.from(vertices.buffer,0,vertices.byteLength));out.write(tex);
`);
