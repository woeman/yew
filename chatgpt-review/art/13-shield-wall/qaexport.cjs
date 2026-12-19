const fs=require('node:fs');
const code=fs.readFileSync('export.cjs','utf8');
eval(code+`
const poses={};
for(const clip of gltf.animations){
 const name=clip.name;
 let samples={};
 for(let index=0;index<=96;index++){
   const pose=action(name,index/96);
   const m=march(...pose.slice(0,4),0,pose[4]);
   samples[index]=m;
 }
 poses[name]=samples;
}
fs.writeFileSync('qaexport.json',JSON.stringify({poses,duration,joints,vertices,triangles:data.length/42}));
`)
