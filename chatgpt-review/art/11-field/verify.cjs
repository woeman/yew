// Execute the packed title, simulated modal controls and eight frame launches.
// Native canvas for the UI. WebGL is exercised separately with Mesa OpenGL ES.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
process.chdir(__dirname);
const html=fs.readFileSync('Yew-Take-the-Field.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
const game=JSON.parse(html.split('id="game">')[1].split('</script>')[0]);
new vm.Script(code);new vm.Script(game.split('<script>')[1].split('</script>')[0]);
assert(!/\b(?:src|href)="https?:/.test(html));
assert(!game.includes("name === 'archer-back'"));
assert(game.includes("'yew:study:' + k"));
const choices=['agincourt','crecy','harfleur','march','poitiers','endless','french','sandbox'];
async function check(width,height,three=false){
 let now=100,serial=0,uniforms={},slow=false;
 const queue=new Map();
 const step=dt=>{now+=dt;const a=Array.from(queue.values());queue.clear();for(const fn of a)fn(now)};
 const gl=new Proxy({NO_ERROR:0,getError:()=>0,getShaderParameter:()=>true,getProgramParameter:()=>true,
 getUniformLocation:(_,k)=>k},{get(t,k){return t[k]??(k.startsWith('uniform')?((key,u)=>{assert(typeof u==='number'?Number.isFinite(u):u.every(Number.isFinite));uniforms[key]=u}):()=>{})}});

 const ids={},frames=[],calls=[];
 class El{
  constructor(tag='div'){this.tag=tag;this.classList={toggle(){}};this.listeners={};this.style={};this.dataset={};this.children=[];this.open=false;this.clientWidth=width;this.clientHeight=height}
  setAttribute(k,v){this[k]=v}
  getAttribute(k){return this[k]}
  addEventListener(k,f){(this.listeners[k]??=[]).push(f)}
  emit(k,data){for(const f of this.listeners[k]||[])f(data)}
  showModal(){this.open=true}
  close(){this.open=false;this.emit('close')}
  focus(){}
  remove(){frames.pop()}
  append(b){this.children.push(b);if(b.id)ids[b.id]=b;if(b.tag==='iframe'){frames.push(b);b.contentWindow={Yew:true};if(!slow)b.emit('load')}}
  getContext(k){if(k==='webgl2')return this.id==='hall'&&three?gl:null;return (this.canvas??=createCanvas(this.width,this.height)).getContext(k)}
 }
 const doc=new El(),env=new El();
 for(const m of html.split('id="game">')[0].matchAll(/\bid="([^"]+)"/g)){
  const b=new El();b.id=m[1];ids[b.id]=b
 }
 ids.motion['aria-pressed']='true';
 ids.game=new El();ids.game.textContent=JSON.stringify(game);
 ids.painting=await loadImage(Buffer.from(html.match(/<img id="painting".+?base64,([^"]+)/)[1],'base64'));
 Object.defineProperty(ids.painting,'addEventListener',{value:()=>{}});
 Object.assign(doc,{fonts:{load:()=>Promise.resolve()},getElementById:id=>ids[id],body:new El(),querySelector:()=>null,querySelectorAll:()=>[],createElement:tag=>new El(tag)});
 Object.assign(env,{document:doc,performance,console:{warn(...args){if(three)console.warn(...args)},log:console.log},devicePixelRatio:1,matchMedia:()=>({matches:false,addEventListener(){}}),
 getComputedStyle:()=>({paddingTop:'0',paddingBottom:'0'}),requestAnimationFrame:()=>1,cancelAnimationFrame(){},localStorage:{getItem:()=>null}});
 env.window=env;
 if(three)Object.assign(env,{performance:{now:()=>now},requestAnimationFrame:fn=>{queue.set(++serial,fn);return serial},cancelAnimationFrame:id=>queue.delete(id)});
 // The live table test omits the unrelated gzip title boot.
 vm.runInNewContext(three?code.replaceAll('start().catch(posterOnly);',''):code,env);
 await new Promise(r=>setImmediate(r));
 for(const id of ['campaign','march','sound','more'])assert(parseFloat(ids[id].style.height)>=40,id);
 ids.sound.onclick();assert.equal(ids.sound['aria-pressed'],'true');
 const verify=id=>{
  const child=frames[0];assert.equal(child.srcdoc,game.replace('__YEW_MODE__',id));assert(ids.loading.hidden);
  env.emit('message',{data:{type:'yew-exit'},source:{}});assert.equal(frames.length,1);
  env.emit('message',{data:{type:'yew-exit',screen:choices.indexOf(id)<4?'map':'title',mode:id},source:child.contentWindow});
  assert.equal(frames.length,0);calls.push(id);
 };
 ids.campaign.onclick();
 if(three){step(40);step(2300);assert(ids.skip.hidden);assert(uniforms.eye)}
 for(const id of choices.slice(0,4)){
  assert(ids.war.open);
  assert(parseFloat(ids['pin-'+id].style.height)>=40);
  slow=three&&id==='harfleur';
  ids['pin-'+id].onclick();ids.ride.onclick();
  if(three){
   const child=frames[0];assert(ids.war.open&&child.inert);
   assert(!ids.skip.hidden);step(700);assert(!ids.skip.hidden);
   if(id==='crecy')ids.skip.onclick();
   else{
    step(1280);
    assert(uniforms.eye.every(Number.isFinite));
    if(id==='agincourt')assert(uniforms.orders[0]>.58&&uniforms.orders[0]<.85);
    if(id==='march')assert(uniforms.orders[1]>.58&&uniforms.orders[1]<.85);
    step(1080)
   }
   assert(!ids.war.open&&!child.inert);
   if(slow){assert(!ids.loading.hidden);child.emit('load');slow=false}
  }
  verify(id);if(three)step(40)
 }
 if(three){
  ids.motion.onclick();ids.ride.onclick();assert(!ids.war.open);verify('march');
 }
 ids.war.close();ids.march.onclick();verify('march');ids.war.close();
 for(const b of ids.ways.children){ids.more.onclick();assert(ids.others.open);b.onclick();verify(b.dataset.mode)}
 assert.equal(new Set(calls).size,8);
 console.log(width,height,'OK',calls.join(' '));
}
(async()=>{for(const size of [[390,845],[960,540],[320,568],[568,320]])await check(...size);await check(390,845,true);await check(960,540,true)})().catch(e=>{console.error(e.stack.slice(-800));process.exitCode=1});
