// Run with Node and @napi-rs/canvas. No game or save state is changed.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas}=require('@napi-rs/canvas');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
const dir=fs.existsSync(__dirname+'/../14-agincourt/battle.js')?'../14-agincourt':'../b14';
const {dispatch,order,rehearsal,loose}=vm.runInNewContext(read(dir+'/battle.js')+'\n'+read('dispatch.js')+'\n;({dispatch,order,rehearsal,loose})');
function run(drill){
 const s=order();
 for(const [at,lane] of drill)assert(loose(s,at,lane));
 return s
}
const perfect=[[2.25,0],[5.15,1],[11.2,2],[14.46,4],[17.8,3]];
const exhausted=rehearsal(8.2);
for(const [at,lane] of [[10.6,4],[13.1,2],[15.47,3]])assert(loose(exhausted,at,lane).block);
const records=[
 [rehearsal(),6,'The line held','5 of 5 stopped   ·   Best 6 volleys'],
 [run(perfect),5,'The line held','5 of 5 stopped   ·   Best 5 volleys'],
 [run(perfect.slice(1)),5,'Line broken','4 of 5 stopped   ·   Best 5 volleys'],
 [exhausted,null,'Line broken','2 of 5 stopped   ·   6 volleys fired'],
 [order(),null,'Line broken','0 of 5 stopped   ·   0 volleys fired'],
 [rehearsal(3),null,'Line broken','1 of 5 stopped   ·   1 volley fired']
];
const cases=[[320,480],[320,480,47,34],[360,740],[390,844,47,34],[430,932,59,34],[844,390,0,21,47,47],[480,320,44,34,44,44],[568,320,0,21,44,44],[640,360,0,0,44,0],[1024,768,47,34],[1440,900],[320,270]];
for(const [w,h,top=0,bottom=0,left=0,right=0] of cases){
 const c=createCanvas(w,h).getContext('2d'),texts=[],put=c.fillText.bind(c);
 c.fillText=(str,...rest)=>{texts.push(str);put(str,...rest)};
 for(const [s,best,title,summary] of records){
  const state={s,t:21.6,phase:'end',top,bottom,left,right},before=JSON.stringify(state);
  texts.length=0;
  const hits=dispatch(c,w,h,state,best);
  assert.equal(JSON.stringify(state),before);
  assert.deepEqual(Object.keys(hits).sort(),['back','continue','restart']);
  assert(texts.includes(title)&&texts.includes(summary));
  assert.equal(texts.filter(t=>t==='Blocked').length,s.shots.filter(q=>q.block).length);
  assert.equal(texts.filter(t=>t==='Spare').length,6-s.shots.length);
  if(h-top-bottom>=390)assert.deepEqual(texts.filter(t=>/^\d+\.\d s$/.test(t)),s.shots.map(q=>q.t.toFixed(1)+' s').join('|').split('|').filter(Boolean));
  const labels={back:'War table',continue:'Play tower defence',restart:'Try again'};
  const boxes=Object.entries(hits);
  for(const [i,[id,[x,y,a,b,label]]] of boxes.entries()){
   assert.equal(label,labels[id]);assert(texts.includes(label));
   assert(a>=44&&b>=44&&x>=left&&y>=top&&x+a<=w-right&&y+b<=h-bottom,[label,x,y,a,b,w,h].join());
   for(const [,[u,v,r,d]] of boxes.slice(i+1))assert(x+a<=u||u+r<=x||v+d<=y||y+b<=v)
  }
 }
}
console.log(cases.length*records.length,'dispatch layouts, receipts and touch bounds passed');
