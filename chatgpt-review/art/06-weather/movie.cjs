// Produce offline capture inputs with the prototype's mesh builder and vertex palettes.
const fs=require('fs'),zlib=require('zlib');
const data=zlib.gunzipSync(fs.readFileSync('watch.gz'));
fs.mkdirSync('check',{recursive:true});
const run=`
const scene=meshes(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
const draws=scene.layers.map(({layer,vertices,indices})=>{
 const stem='layer'+layer;fs.writeFileSync('check/'+stem+'.bin',Buffer.from(vertices.buffer));fs.writeFileSync('check/'+stem+'.idx',Buffer.from(indices.buffer));return {layer,vertices:stem+'.bin',indices:stem+'.idx'};
});
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
for(let [name,width,height] of [['portrait',480,1040],['landscape',960,540]]){
 const frames=[];
 for(let j=0;j<480;j++){
  let t=j/24,wide=name==='landscape';
  let a=ease(t/9.3),b=ease((t-9.3)/7.45),c=ease((t-13)/6.8);
  const yaw=(wide?.215:.177)*(1-a)-(wide?.22:.18)*(a-b)+.046*(b-c);
  const zoom=1-(wide?.283:.237)*(1-a)-.125*(a-b);
  const e=.055*(1-a)-.042*(a-b);
  const u=uniforms(scene,width,height,t,yaw,e,zoom);
  u['uBones[0]']=Array.from(u['uBones[0]']);
  frames.push(u);
 }
 fs.writeFileSync('check/'+name+'.json',JSON.stringify({vert,frag,width,height,draws,frames}));
}
`;
eval(['ranks.js','water.js','land.js','world.js'].map(name=>fs.readFileSync(name,'utf8')).join('\n')+run);
