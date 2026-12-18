const fs=require('fs'),zlib=require('zlib');
const data=zlib.gunzipSync(fs.readFileSync('watch.gz'));
eval(fs.readFileSync('land.js','utf8')+'\n'+fs.readFileSync('world.js','utf8')+`
const scene=meshes(data.buffer.slice(data.byteOffset,data.byteOffset+data.length));
const draws=scene.layers.map(({layer,vertices,indices})=>{
 const stem='layer'+layer;fs.writeFileSync('capture/'+stem+'.bin',Buffer.from(vertices.buffer));fs.writeFileSync('capture/'+stem+'.idx',Buffer.from(indices.buffer));return {layer,vertices:stem+'.bin',indices:stem+'.idx'};
});
fs.writeFileSync('capture/mobile.json',JSON.stringify({vert,frag,draws}));
let frames=[];
for(let i=0;i<144;i++){
 const k=i/144,t=i/24;
 const yaw=-.13+.49*Math.pow(Math.sin(k*Math.PI),2);
 const u=uniforms(scene,420,910,t,yaw,.073*Math.sin(k*Math.PI*2),1.08-.15*Math.sin(k*Math.PI));
 u['uBones[0]']=Array.from(u['uBones[0]']);frames.push(u)
}
fs.writeFileSync('capture/move.json',JSON.stringify(frames))`)
