// Yew · Arrowstorm. World units are metres. The English face down -Z.
import * as T from './three.module.min.js';
import {loadMounts} from './mount.js?v=3';
import {makeBow} from './bow.js';
import {loadLine} from './line.js?v=3';
import {makeWorld} from './world.js?v=3';
import {Sound} from './audio.js?v=3';
import {makeSalvo} from './salvo.js?v=3';

const $ = id => document.getElementById(id);
const V = T.Vector3, clamp = T.MathUtils.clamp;
const set = (id,str) => {if($(id).textContent!==str) $(id).textContent=str;};
const waves = [
  ['The vanguard',7,'Seven lances ride out of the mist.'],
  ['The main battle',12,'Twelve riders. The second rank wears heavier plate.'],
  ['The last charge',17,'Seventeen riders. Hold until the last lance falls.']
];
const supplies = [
  ['bow','Longbows','6 archers · faster volleys'],
  ['bill','Billmen','3 guards · stop breaches'],
  ['stake','Stakes','Slow and wound horses']
];
const lanes=[0,-2.55,2.55,-5,5,-7.4,7.4,-1.22,1.22,6.15];
const read=(key,alt)=>{try{return JSON.parse(localStorage.getItem('yew.storm.'+key))??alt;}catch{return alt;}};
const save=(key,val)=>{try{localStorage.setItem('yew.storm.'+key,JSON.stringify(val));}catch{}};
let best=read('best',0), muted=read('muted',false), automatic=read('automatic',true);
let chaseOn=read('chase',!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const game=$('game'), canvas=$('view'), sound=new Sound(), scene=new T.Scene();
const camera=new T.PerspectiveCamera(52,1,.024,196);
scene.add(camera);
let renderer,world,line,bow,salvo,shadow;
const lances=[],live=[];
let page='load',mode='title',wave=0,health=6,score=0,stopped=0,spawned=0,ranks=[0,0,0],orders=[];
let width,height,portrait,field=false,timer=0,clock=0,ending=0,stage=0,shake=0;
let charge=0,cooldown=0,releaseTime=9,volleyTime=99,tipTime=0,alertTime=0,streak=0,perfects=0;
let pressing=false,pointer=null,aimX=0,aimY=0,manual=false,lock=null,flight=null,camX=0,camZ=0;
let last=0,pixelLimit=1.75;
const archerCount=()=>32+6*ranks[0];
const reload=()=>3.65-ranks[0]*.31;
const ready=()=>live.length && volleyTime>=reload();
const hot=()=>charge>=.6 && charge<=.87;
function show(name){
  page=name;
  for(const s of ['load','title','orders','combat','dialog']) $(s).hidden=name!==s;
  $('audio').hidden=name==='combat'||name==='load';
  $('audio').querySelector('use').setAttribute('href',muted?'#mute':'#volume');
  $('audio').setAttribute('aria-pressed',String(!muted));
  sound.mute(muted);
  sound.pause(name==='dialog'&&mode==='combat');
  if(name!=='combat')cancelDraw();
}
function toggleSound(){
  muted=!muted;save('muted',muted);show(page);
  if(!muted){sound.unlock();sound.cue(0);}
}
function size(){
  width=game.clientWidth||innerWidth;height=game.clientHeight||innerHeight;
  portrait=width/height<.9;
  camera.aspect=width/height;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelLimit,Math.sqrt(2450000/(width*height))));
  renderer.setSize(width,height,false);camera.updateProjectionMatrix();
}
function cancelDraw(){pointer=null;pressing=false;manual=false;charge=0;}
function flash(text,t=1.2){set('alert',text);alertTime=t;}
function note(text,t=.78){set('note',text);tipTime=t;}
function menu(){
  mode='title';show(mode);salvo.reset();live.length=0;
  line.setRanks(0,0);world.stakes(0);flight=null;shake=0;
  set('best',best?'Best score  ·  '+best.toLocaleString():'Hold the line against three cavalry charges.');
  lances.forEach((m,i)=>{
    m.root.visible=i<7;
    m.root.position.set([0,-2.25,2.6,-4.7,5.4,-1.4,1.5][i]||0,0,-11-[0,4,3,5,6,9,10,0,0,0][i]);
    m.root.rotation.y=i===0?-.19:.12*Math.sin(i);
    m.hp=0;m.death=0;
  });
}
function dialog(heading,html,action,callback,back='Main menu'){
  show('dialog');set('heading',heading);$('message').innerHTML=html;
  set('resume',action);$('resume').onclick=callback;set('back',back);
}
function help(){
  dialog('Hold the line','<p>Choose two reinforcements before each charge. Six breaches will break your line.</p>'+
    '<p><b>Hold the field</b> to shoot repeatedly at the nearest threat. Drag to aim at another knight. Release in the violet band for a perfect shot.</p>'+
    '<p><b>Volley</b> calls the whole line. Switch to <b>Field</b> for a view above the archers. Three perfect draws in a row send the camera after your arrow.</p>'+
    '<p>Space to draw · V to volley · C for camera · Esc to pause</p>','Muster the line',start);
}
function pause(){
  if(page!=='combat')return;
  dialog('Battle paused','<p>Wave '+(wave+1)+' of 3 · '+score.toLocaleString()+' points</p>'+
    '<button id="auto"></button><button id="chase"></button><button id="restart">Restart battle</button>',
    'Resume',()=>{sound.unlock();show('combat');last=performance.now();});
  const labels=()=>{set('auto','Automatic volleys · '+(automatic?'On':'Off'));set('chase','Arrow camera · '+(chaseOn?'On':'Off'));};
  $('auto').onclick=()=>{automatic=!automatic;save('automatic',automatic);labels();};
  $('chase').onclick=()=>{chaseOn=!chaseOn;if(!chaseOn)flight=null;save('chase',chaseOn);labels();};
  $('restart').onclick=start;labels();
}
function start(){
  sound.unlock();wave=0;health=6;score=stopped=perfects=streak=0;
  field=false;ranks=[0,0,0];muster();
}
function muster(){
  mode='orders';show(mode);stage=0;orders=[];salvo.reset();flight=null;shake=0;
  live.length=0;lances.forEach(m=>{m.root.visible=false;m.hp=m.death=0;});
  set('campaign','Wave '+(wave+1)+' of 3  ·  Line '+health+'/6');
  set('battle',waves[wave][0]);set('threat',waves[wave][2]);
  $('choices').innerHTML=supplies.map(([icon,name,detail])=>
    '<button class="pick"><svg><use href="#'+icon+'"/></svg><strong>'+name+'<em>'+detail+'</em></strong><span class="rank"><i></i><i></i><i></i></span></button>').join('');
  [...$('choices').children].forEach((button,i)=>button.onclick=()=>pick(i));
  updateOrders();sound.cue(0);
}
function updateOrders(){
  line.setRanks(archerCount(),3+ranks[1]*3);world.stakes(ranks[2]);
  $('undo').disabled=!orders.length;
  set('remaining',['Choose two reinforcements','Choose one more','Line ready'][orders.length]);
  set('hint',orders.length<2?'Unspent orders are assigned automatically.':'Hold to fire. Release on violet for a perfect draw.');
  [...$('choices').children].forEach((button,i)=>{
    button.disabled=orders.length>=2||ranks[i]>=3;
    button.setAttribute('aria-label',supplies[i][1]+', rank '+ranks[i]+' of 3');
    button.querySelectorAll('i').forEach((pip,j)=>pip.classList.toggle('on',j<ranks[i]));
  });
}
function pick(i){if(orders.length>=2||ranks[i]===3)return;ranks[i]++;orders.push(i);sound.cue(0);updateOrders();}
function spawn(m){
  const n=spawned++,i=n%10;
  m.id=wave*100+n;m.hp=3+Number(wave>0&&n%3!==1)+Number(wave===2&&n%2===0);
  m.base=lanes[i]*(wave===1?-1:1);m.dist=0;m.age=0;m.speed=2.15;
  m.startZ=-(34+Math.abs(m.base)*.88+(i>6?13:0)+(n>=10?3.2:0)+Math.sin(n*9)*1.8);
  m.root.position.set(m.base,0,m.startZ);m.root.rotation.y=0;
  m.root.visible=true;m.death=0;m.recoil=m.slow=m.stun=0;m.spiked=m.blocked=false;
  m.pose(0,clock,2);m.shield.getWorldPosition(m.anchor);live.push(m);
}
function fight(){
  if(page!=='orders')return;
  for(const i of [0,2,1,0,2,1])if(orders.length<2)pick(i);
  mode='combat';show(mode);releaseTime=9;volleyTime=99;tipTime=cooldown=ending=stage=spawned=0;
  camX=camZ=0;lock=null;flight=null;
  for(const m of lances)if(spawned<waves[wave][1])spawn(m);
  flash(waves[wave][0],1.65);
  set('wave','Wave '+(wave+1)+' / 3');sound.cue(1);cameraLabel();hud();
}
function finish(win){
  mode='end';flight=null;
  const record=score>best;if(record){best=score;save('best',score);}
  sound.cue(win?2:3);
  dialog(win?'The line holds':'The line breaks','<p>'+(win?'The last charge is spent.':'The French have broken through in wave '+(wave+1)+'.')+'</p>'+
    '<p><b>'+score.toLocaleString()+' points</b>'+(record?' · New best':'')+'</p><p>'+stopped+' stopped · '+perfects+' perfect draws<br>'+health+' of 6 defences intact</p>','Fight again',start);
}
function down(m,breach=false){
  if(m.death)return;
  m.hp=0;m.death=.001;
  const i=live.indexOf(m);if(i!==-1)live.splice(i,1);
  if(lock===m)lock=null;
  if(breach){
    health=Math.max(0,health-1);m.root.visible=false;
    flash('Breach · '+health+' left');shake=.082;sound.hit(m.base,4,true);
  }else{
    stopped++;score+=100;shake=Math.max(shake,.031);
    world.splash(m.root.position,6);
  }
}
function impact(m,pos,kind,hero,perfect,strength){
  if(m&&m.hp>0){
    const damage=hero?(perfect?5:strength<.58?2:3):1;
    m.hp-=damage;score+=hero?(perfect?60:25):5;
    m.recoil=hero?1:.56;m.stun=hero?.22:.07;
    if(!m.hp||m.hp<0){kind=kind===1?3:kind;down(m);}
    if(hero)shake=Math.max(shake,perfect?.045:.022);
  }
  if(perfect&&hero)world.splash(pos,7);
  world.splash(pos,kind);sound.hit(pos.x,kind,hero);
}
function advance(dt){
  for(const m of lances){
    if(m.death>0){
      m.death+=dt;
      if(m.death>1.62){
        m.root.visible=false;m.death=0;
        if(spawned<waves[wave][1]&&health>0)spawn(m);
      }else if(m.root.visible){
        m.root.position.z+=m.speed*Math.exp(-m.death*5)*dt;
        m.pose(m.dist,clock,0,0,clamp(m.death/1.3,0,1));
      }
      continue;
    }
    if(!m.hp)continue;
    const p=m.root.position;
    m.age+=dt;m.slow=Math.max(0,m.slow-dt);m.stun=Math.max(0,m.stun-dt);m.recoil=Math.max(0,m.recoil-dt*3.6);
    const speed=2.25+Math.min(3.35,m.age*.84)+.29*wave+.4*Math.sin(m.id*11);
    m.speed=m.stun>0?.16:speed*(m.slow>0?.33:1);
    m.dist+=m.speed*dt;p.z=m.startZ+m.dist;
    p.x=m.base*(1-.12*m.dist/40)+.23*Math.sin(m.dist*.34+m.id);
    m.root.rotation.y=-.003*m.base+.064*Math.cos(m.dist*.34+m.id);
    if(Math.floor((m.dist+m.id)/1.8)!==m.hoof){
      m.hoof=Math.floor((m.dist+m.id)/1.8);world.splash(p,6);
      if(p.z>-14)shake=Math.max(shake,.012*(1+p.z/16));
    }
    if(!m.spiked&&ranks[2]&&p.z>-5.8){
      m.spiked=true;m.slow=.52+.22*ranks[2];m.stun=.14;m.recoil=1;
      m.hp-=ranks[2]===3?2:1;world.splash(p,4);sound.hit(p.x,4,true);
      if(m.hp<=0){down(m);continue;}
    }
    if(!m.blocked&&p.z>-3.75){
      m.blocked=true;
      if((m.id*7+wave)%5<ranks[1]+1){
        m.hp-=1+ranks[1];m.stun=.47;m.recoil=.9;
        world.splash(m.anchor,2);sound.hit(p.x,2,true);
        if(m.hp<=0){down(m);continue;}
      }
    }
    if(p.z>-2.75){down(m,true);continue;}
    m.pose(m.dist,clock,m.speed,m.recoil,0);
    m.shield.getWorldPosition(m.anchor);
  }
}
function volley(perfect=false){
  if(!ready()||page!=='combat')return 0;
  const flights=perfect||ranks[0]===3?4:3, count=flights*archerCount();
  salvo.volley(archerCount(),flights,live);volleyTime=0;
  note(count+' arrows',.96);shake=.046;return count;
}
function loose(){
  if(!lock||lock.hp<=0||cooldown>0||charge<.15||flight)return;
  const perfect=hot();
  if(perfect){streak++;perfects++;}else streak=0;
  const start=field?new V(0,1.55,-.4):bow.tip();
  const shot=salvo.fire(start,lock,charge,perfect);
  const support=automatic&&charge>=.57?volley(perfect):0;
  sound.release(perfect,support);
  if(perfect){
    note('Perfect'+(streak>1?' × '+streak:'')+(support?' · '+support+' arrows':''),.94);
    if(streak%3===0&&chaseOn&&lock.root.position.z<-12)flight=shot;
  }
  cooldown=.18;charge=0;releaseTime=0;shake=Math.max(shake,.026);
}
const projection=new V();
function target(){
  let cheapest=Infinity,chosen=null;
  for(const m of live){
    const p=projection.copy(m.anchor).project(camera);
    const x=(p.x+1)*width*.5,y=(1-p.y)*height*.5;
    const priority=manual?Math.hypot(x-aimX,y-aimY):-m.root.position.z+.03*Math.abs(m.base);
    if(priority<cheapest){cheapest=priority;chosen=m;}
  }
  lock=chosen;
}
function battle(dt){
  cooldown=Math.max(0,cooldown-dt);volleyTime+=dt;releaseTime+=dt;
  tipTime-=dt;alertTime-=dt;
  advance(dt);salvo.tick(dt,live);
  if(flight&&(!flight.alive||flight.t<-.03||!flight.mark))flight=null;
  target();
  if(pressing&&lock&&cooldown<=0&&!flight){
    if(!charge)sound.cue(4);
    charge=Math.min(1,charge+dt/.79);if(charge>=1)loose();
  }
  if(!health||(!live.length&&spawned>=waves[wave][1])){
    ending+=dt;cancelDraw();
    if(ending>1.48){
      if(health&&wave<2){wave++;muster();}else finish(health>0);
    }
  }
}
function cameraLabel(){
  $('camicon').setAttribute('href',field?'#lens':'#field');
  $('camera').querySelector('span').textContent=field?'Bow':'Field';
}
function toggleField(){if(page!=='combat')return;field=!field;flight=null;cameraLabel();sound.cue(0);}
function hud(){
  set('score',score.toLocaleString());
  set('riders',(live.length+waves[wave][1]-spawned)+' riding');
  if($('integrity').dataset.n!==String(health)){
    $('integrity').innerHTML='<i class="on"></i>'.repeat(health)+'<i></i>'.repeat(6-health);
    $('integrity').dataset.n=health;
  }
  $('meter').querySelector('i').style.transform='scaleX('+charge+')';
  $('meter').classList.toggle('hot',hot());
  set('how',flight?'Arrow in flight':hot()?'Release now':pressing?'Drawing…':'Hold to shoot');
  $('loose').disabled=!ready();
  $('loose').querySelector('span').textContent=volleyTime<reload()?(reload()-volleyTime).toFixed(1)+'s':'Volley';
  $('alert').hidden=alertTime<=0;$('note').hidden=tipTime<=0;
  const sight=$('sight');
  sight.hidden=!lock||!!flight;
  if(lock&&!flight){
    const p=projection.copy(lock.anchor).project(camera);
    const x=clamp((p.x+1)*width/2,20,width-20),y=clamp((1-p.y)*height/2,80,height-75);
    sight.style.transform='translate('+x+'px,'+y+'px)';
    if(sight.dataset.n!==String(lock.hp)){sight.querySelector('span').innerHTML='<i></i>'.repeat(lock.hp);sight.dataset.n=lock.hp;}
  }
}
function cameraPose(dt){
  let fov;
  const eye=camera.position,at=new V(), drift=Math.sin(clock*.16);
  if(mode==='title'){
    fov=portrait?54:41;
    if(portrait){
      eye.set(-1.19+.075*drift,1.08,-5.55);at.set(-.09,1.69,-11);
    }else{
      eye.set(-1.82+.28*drift,.96,-5.84);
      at.set(-Math.min(1.66,camera.aspect*.84),1.42,-11);
    }
  }else if(mode==='orders'){
    fov=portrait?52:43;
    if(portrait){
      eye.set(7.4+drift*.24,1.86,-4.3);at.set(3.5,.74,-1.55);
    }else{
      eye.set(7.4+drift*.36,1.97,-4.3);at.set(3.26,1.23,-2.32);
    }
  }else if(flight){
    fov=64;
    const axis=flight.v.clone().normalize();
    eye.copy(flight.p).addScaledVector(axis,-1.52);eye.x+=.19;eye.y+=.21;
    at.copy(flight.p).addScaledVector(axis,3.8);
  }else if(field){
    fov=portrait?64:55;
    const far=live.reduce((v,m)=>Math.min(v,m.root.position.z),-20);
    const centre=clamp(far*.34,-16,-7);
    camZ=T.MathUtils.damp(camZ,centre,4,dt);
    if(camZ>-4)camZ=centre;
    eye.set(portrait?2:6,portrait?21:19,portrait?11:12);at.set(0,0,camZ);
  }else{
    const desired=lock?Math.atan2(lock.anchor.x,Math.max(2,-lock.anchor.z)):0;
    camX=T.MathUtils.damp(camX,desired,9,dt);
    fov=(portrait?65:49)-charge*4;
    eye.set(0,1.61+.013*Math.sin(clock*2.65),.26);
    at.set(15*Math.sin(camX),1.58+charge*.29,-15*Math.cos(camX));
  }
  if(shake>0&&mode==='combat'){
    eye.y+=shake*Math.sin(clock*91);eye.x+=shake*.6*Math.cos(clock*73);shake=Math.max(0,shake-dt*.31);
  }
  scene.fog.near=field&&mode==='combat'&&!flight?23:13;
  scene.fog.far=field&&mode==='combat'&&!flight?92:77;
  camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(at);camera.updateMatrixWorld();
  bow.pose(charge,releaseTime,mode==='combat'&&!field&&!flight);
}
// One translucent draw grounds the cavalry and the ranks, even on small GPUs.
function contactShadows(){
  const map=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const r=Math.hypot(x-31.5,y-31.5)/32;
    map[(y*64+x)*4+3]=Math.floor(164*Math.pow(Math.max(0,1-r*r),2));
  }
  const texture=new T.DataTexture(map,64,64);texture.needsUpdate=true;
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}),80);
  mesh.frustumCulled=false;scene.add(mesh);
  const mat=new T.Matrix4();
  return ()=>{
    let n=0;
    const add=(x,z,w,d)=>mesh.setMatrixAt(n++,mat.makeScale(w,1,d).setPosition(x,.024,z));
    for(const m of lances)if(m.root.visible)add(m.root.position.x,m.root.position.z,2.6,4.5);
    if(mode!=='title'){
      for(let i=0;i<archerCount();i++)add((i&1?1:-1)*(1.99+.98*(i>>2)+(i&2?.49:0)),i&2?.65:-1.55,1.5,1.15);
      for(let i=0;i<3+3*ranks[1];i++)add((i&1?1:-1)*(2.32+2.14*(i>>1)),-3.3,1.45,1.12);
    }
    mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
  };
}
function bind(){
  $('start').onclick=start;$('help').onclick=help;$('audio').onclick=toggleSound;$('back').onclick=menu;
  $('fight').onclick=fight;$('pause').onclick=pause;$('camera').onclick=toggleField;
  $('undo').onclick=()=>{if(orders.length){ranks[orders.pop()]--;updateOrders();sound.cue(0);}};
  function manualVolley(){const n=volley();if(n)sound.release(false,n);}
  $('loose').onclick=manualVolley;
  function press(){if(page==='combat'&&!ending){pressing=true;sound.unlock();}}
  function lift(){if(pressing&&page==='combat')loose();cancelDraw();}
  canvas.addEventListener('pointerdown',e=>{
    if(page!=='combat'||pointer!==null||e.button>0)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    pointer=e.pointerId;aimX=e.clientX;aimY=e.clientY;press();
  });
  canvas.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return;
    if(manual||Math.hypot(e.clientX-aimX,e.clientY-aimY)>12){manual=true;aimX=e.clientX;aimY=e.clientY;}
  });
  canvas.addEventListener('pointerup',e=>{if(e.pointerId===pointer)lift();});
  canvas.addEventListener('pointercancel',cancelDraw);
  window.addEventListener('keydown',e=>{
    if(e.code==='Space'&&page==='combat')e.preventDefault();
    if(e.repeat)return;
    if(e.code==='Escape'){
      if(page==='combat')pause();else if(page==='dialog'&&mode==='combat')$('resume').click();
    }else if(page==='combat'){
      if(e.code==='Space')press();
      if(e.code==='KeyV')manualVolley();
      if(e.code==='KeyC')toggleField();
    }
  });
  window.addEventListener('keyup',e=>{if(e.code==='Space')lift();});
  window.addEventListener('blur',pause);
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)pause();});
  window.addEventListener('resize',size);
}
let frames=0,elapsed=0;
function frame(now){
  if(document.hidden){requestAnimationFrame(frame);return;}
  const delta=last?Math.min(.09,Math.max(0,(now-last)/1000)):1/60;last=now;
  if(page!=='dialog'){
    const dt=delta*(flight?.32:1);
    clock+=dt;stage+=dt;
    if(mode==='title'){
      for(const m of lances)if(m.root.visible)m.pose(0,clock,0);
    }else if(page==='combat')battle(dt);
    const incoming=live.reduce((a,m)=>Math.max(a,1+m.root.position.z/39),0);
    sound.tick(delta,incoming,live.length,charge);
    if(mode!=='title')line.pose(clock,charge,mode==='orders'?99:volleyTime,incoming,field&&mode==='combat');
    cameraPose(dt);shadow();world.tick(clock,dt,camera);
    if(page==='combat')hud();
    renderer.render(scene,camera);
    if(stage>1){
      frames++;elapsed+=delta;
      if(elapsed>3){
        if(frames/elapsed<26&&pixelLimit>.85){pixelLimit=Math.max(.85,Math.min(pixelLimit-.18,renderer.getPixelRatio()*.86));size();}
        frames=elapsed=0;
      }
    }
  }
  requestAnimationFrame(frame);
}
function fatal(error){
  console.error(error);show('load');
  set('loading',/webgl/i.test(String(error))?'Enable WebGL 2 in a current browser to play.':'Could not load the battlefield. Please reload.');
  $('reload').hidden=false;
}
async function boot(){
  $('reload').onclick=()=>location.reload();
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();});
  size();let mount;
  [world,line,mount]=await Promise.all([makeWorld(scene,renderer),loadLine(),loadMounts()]);
  scene.add(line.root);bow=makeBow(camera);salvo=makeSalvo(scene,line,impact);
  for(let i=0;i<10;i++){
    const m=mount(i);m.anchor=new V();lances.push(m);scene.add(m.root);
  }
  shadow=contactShadows();bind();menu();frame(performance.now());
}
boot().catch(fatal);
