// Run beside the single-file build. No browser, imports from the game, or writes to a user profile.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const html=read('Yew-From-Table-to-Field.html');
const earlier=read(fs.existsSync(__dirname+'/../11-field/Yew-Take-the-Field.html')?'../11-field/Yew-Take-the-Field.html':'Yew-Take-the-Field.html');
const payload=(page,id)=>JSON.parse(page.split('id="'+id+'">')[1].split('</script>')[0]);
assert.equal(payload(html,'game'),payload(earlier,'game'),'Campaign game changed');
const drill=payload(html,'six'),js=drill.split('<script>')[1].split('</script>')[0],parentJS=html.split('<script>')[1].split('</script>')[0];
new vm.Script(js);new vm.Script(parentJS);
for(const f of ['plates.js','bridge.js','dispatch.js'])assert((f==='dispatch.js'?js:parentJS).includes(read(f)));
const segment=(a,b)=>parentJS.slice(parentJS.indexOf(a),parentJS.indexOf(b,parentJS.indexOf(a)));
const lib=segment('function pavilionCamera(','function installHall(ui)')+segment('function twinOrders(','function makeFoley(');
const {pavilionCamera,projectedPlaces,drawInsignia}=Function(lib+';return {pavilionCamera,projectedPlaces,drawInsignia}')();
const c=createCanvas(2,2).getContext('2d');
let count=0;
for(const [w,h,safeTop=0,safeBottom=0] of [[320,480],[360,640],[390,844,47,34],[430,932,59,34],[568,320],[844,390,0,21],[1024,768],[768,1024],[1440,900],[1920,1080]]){
 const points=projectedPlaces(pavilionCamera(w,h,0));
 for(const selected of ['agincourt','crecy','harfleur','march'])for(const best of [null,6,5]){
  const rects=drawInsignia(c,w,h,{points,selected,best,safeTop,safeBottom});
  assert.equal(!!rects.sortie,selected==='agincourt');
  const active=rects.sortie?[rects.ride,rects.sortie]:[rects.ride];
  for(const [x,y,a,b] of active)assert(x>=0&&y>=safeTop&&x+a<=w+.01&&y+b<=h-safeBottom+.01&&a>=44&&b>=44);
  if(rects.sortie)assert(rects.ride[0]+rects.ride[2]<rects.sortie[0]);
  count++
 }
}
console.log(count,'campaign configurations, unchanged tower defence source, both script syntax checks passed');
function session(saved,locked=false){
 const storage={getItem(k){if(locked)throw Error('readonly');return saved[k]},setItem(k,v){assert(!locked);saved[k]=v}};
 const win={},child={},s={localStorage:storage,window:win,sound:false,moving:true,still:false,sync(){},frame:{isSortie:true,contentWindow:child,remove(){s.removed=true}},passage:null,leave(screen,id){s.dest=[screen,id]},$(){return {focus(){}}}};
 win.yewLaunch=id=>s.dest=['field',id];
 vm.runInNewContext(read('bridge.js'),s);
 return {host:win.yewSortie,s,child}
}
const store={'yew:study:won':'{"march":true}'};
const {host,s,child}=session(store);
assert.equal(host.best(),null);
assert.equal(host.record({},5),null);
assert.equal(host.record(child,4),null);
assert.equal(host.record(child,6),6);assert.equal(host.record(child,5),5);
assert.equal(host.record(child,6),5);
assert.equal(session(store).host.best(),5);
assert.equal(store['yew:study:won'],'{"march":true}');
assert.equal(Object.keys(store).length,2);
const blocked=session(store,true);assert.equal(blocked.host.record(blocked.child,6),6);
host.exit({},false);assert(!s.dest);
host.exit(child,false);assert.deepEqual(s.dest,['map','agincourt']);
host.exit(child,true);assert(s.removed);assert.equal(s.frame,null);assert.deepEqual(s.dest,['field','agincourt']);
host.audio(true);assert.equal(host.audible(),true);
console.log('Separate best, stale frame, read-only storage, sound, return and tower defence passed')
