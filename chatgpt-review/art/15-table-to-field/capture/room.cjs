// The Batch 11 glass, terrain and approach are unchanged in the campaign build.
const fs=require('node:fs'),path=require('node:path'),p=require('./plan.cjs');
const input=fs.readFileSync(process.argv[2],'utf8');
const geometry=input.slice(input.indexOf('function shafts(G)'),input.indexOf('function installHall(ui)'));
const {makePavilion,approachView,pavilionCamera,hallVert,hallFrag,flightTime}=Function(geometry+';return {makePavilion,approachView,pavilionCamera,hallVert,hallFrag,flightTime}')();
const {vertices,tex}=makePavilion();
if(!vertices.every(Number.isFinite))throw Error('invalid pavilion');
let cam=Array.from({length:p.land},(_,i)=>{
 const t=i/p.fps;
 const u=i>=p.launch?approachView(p.w,p.h,t,'agincourt',(i-p.launch)/p.fps/flightTime):
    pavilionCamera(p.w,p.h,t,Math.min(1,t/2.24),true,-1);
 u.orders??=[-1,-1];u.screen=[p.W,p.H];return u
});
fs.writeFileSync('scenes.json',JSON.stringify({vert:hallVert,frag:hallFrag,sets:{room:cam},n:vertices.byteLength}));
process.stdout.write(Buffer.from(vertices.buffer,vertices.byteOffset,vertices.byteLength));process.stdout.write(tex);
