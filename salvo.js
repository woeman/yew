// Arrowstorm • analytic ballistics, short tapered wakes and embedded shafts.
import * as T from './three.module.min.js';
import {delay} from './line.js?v=5';

const gravity=9.81, V=()=>new T.Vector3(), axis=new T.Vector3(0,0,1);
const lodgedCount=80;
const {min,max,abs,random}=Math;

function shape(wake,plain=false){
  const p=[],rgba=[],index=[];
  function point(x,y,z,c,a=1){
    p.push(x,y,z);
    const colour=new T.Color(c);
    rgba.push(colour.r,colour.g,colour.b,a);
  }
  function band(z1,z2,r1,r2,n,c){
    const start=p.length/3;
    for(let i=0;i<n;i++){
      const angle=2*Math.PI*i/n,x=Math.cos(angle),y=Math.sin(angle);
      point(x*r1,y*r1,z1,c);
      point(x*r2,y*r2,z2,c);
      const a=start+i*2,b=start+((i+1)%n)*2;
      index.push(a,b,a+1,b,b+1,a+1);
    }
  }
  if(plain&&!wake){
    band(-.86,-.04,.010,.011,3,0x7d5836);
    band(-.05,0,.019,0,3,0xb3b9ba);
  }else if(!wake){
    band(-.86,-.06,.009,.011,6,0x654226);
    band(-.075,-.04,.012,.017,5,0xa59172);
    band(-.04,0,.018,0,4,0xb3b9ba);
    band(-.843,-.817,.012,.012,5,0xd9bd84);
    band(-.658,-.649,.012,.012,5,0xe7c796);
  }
  for(let i=0;i<3;i++){
    const a=i*2*Math.PI/3,x=Math.cos(a),y=Math.sin(a),j=p.length/3;
    if(wake){
      point(0,0,-.67,0xffffff,.32);
      point(.033*x,.033*y,-.86,0xffffff,.86);
      point(.009*x,.009*y,-2.15,0xecd8bb,.28);
      point(0,0,-3.05,0xc8bda7,0);
    }else{
      const col=i?0xe4d4b5:0x9a3123;
      point(.006*x,.006*y,-.83,col);
      point(.039*x,.039*y,-.808,col);
      point(.011*x,.011*y,-.662,col);
      point(.006*x,.006*y,-.662,col);
    }
    index.push(j,j+1,j+2,j,j+2,j+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// opts, for the tower defence view: capacity (arrows in the air), ground (shafts left standing), plain (a shaft
// with fewer corners) and landed(x,z), called as each one strikes the earth.
export function makeSalvo(scene,line,impact,opts={}){
  const capacity=opts.capacity||420, groundCount=opts.ground||220;
  const active=[], stuck=[], dirt=[], dir=V(), delta=V(), contact=V(), prev=V(), spread=V();
  const rot=new T.Quaternion(), scale=V(), mat=new T.Matrix4(), inv=new T.Matrix4();
  const gold=new T.Color(0xffd09a), bright=new T.Color(0xfff3da), perfect=new T.Color(0xffad61);
  let cursor=0, carry=0;
  function batch(name,geometry,material,n){
    const mesh=new T.InstancedMesh(geometry,material,n);
    mesh.name=name;
    mesh.frustumCulled=false;
    mesh.count=0;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  }
  const arrows=batch('Yew • ash war arrows',shape(false,opts.plain),new T.MeshLambertMaterial({
    side:T.DoubleSide,vertexColors:true,emissive:0x150e09
  }),capacity+groundCount+lodgedCount);
  const trails=batch('Yew • flight wakes',shape(true),new T.MeshBasicMaterial({
    side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,forceSinglePass:true
  }),capacity);
  function reset(){
    for(const s of active)s.alive=false;
    active.length=stuck.length=dirt.length=cursor=carry=arrows.count=trails.count=0;
  }
  function launch(origin,end,t,wait,hero,focus,power,mark){
    const v=V().subVectors(end,origin).multiplyScalar(1/t);
    v.y+=gravity*t*.5;
    const shot={p:origin.clone(),v,alive:true,wait,t,hero,focus,power,mark,id:mark?.id};
    active.push(shot);
    return shot;
  }
  function fire(from,rider,strength01,perfectBool){
    const speed=36+strength01*28;
    const aim=rider?rider.anchor.clone():from.clone().add(new T.Vector3(0,0,-48));
    const t=max(.095,from.distanceTo(aim)/(speed+(rider?.speed||0)));
    if(rider)aim.z+=rider.speed*t;
    return launch(from,aim,t,0,true,perfectBool,strength01,rider);
  }
  function volley(archerCount,flights,riders){
    if(!riders.length)return;
    const limit=min(archerCount*flights,capacity-active.length-12);
    for(let j=0;j<limit;j++){
      const i=j%archerCount, f=Math.floor(j/archerCount),wait=delay(i)+f*.155;
      const origin=line.origin(i), rider=riders[Math.floor(random()*riders.length)];
      const end=rider.anchor.clone(), range=max(0,origin.z-end.z);
      const t=min(2.48,.68+range*.024+random()*.52+f*.04);
      end.z=min(origin.z-2.2,end.z+rider.speed*(wait+t));
      // An occasional well-ranged shaft amid broad dispersion. Swept contacts
      // below can catch a passing horseman anywhere along a stray arrow's path.
      if(random()<max(.006,.058-.0058*riders.length)){
        end.x+=random()*.18-.09;
        end.y+=random()*.24-.12;
      }else{
        end.x+=random()*18-9;
        end.z+=(random()-.5)*10;
        end.y=random()*1.85-.6;
      }
      launch(origin,end,t,wait,false,false,1,null);
    }
  }
  function matrix(s,inflate=1){
    dir.copy(s.v).normalize();
    rot.setFromUnitVectors(axis,dir);
    scale.set(inflate,inflate,1);
    return mat.compose(s.p,rot,scale);
  }
  function embed(s,r,kind){
    s.alive=false;
    matrix(s,opts.plain?1.35:1);
    mat.setPosition(contact.copy(s.p).addScaledVector(dir,r?.045:.09));
    if(r){
      const parent=kind===1?r.shield:r.root;
      parent.updateWorldMatrix(true,false);
      inv.copy(parent.matrixWorld).invert();
      if(stuck.length===lodgedCount)stuck.shift();
      stuck.push({r,id:r.id,parent,local:new T.Matrix4().multiplyMatrices(inv,mat)});
    }else{
      if(!dirt[cursor])dirt[cursor]=new T.Matrix4();
      dirt[cursor].copy(mat);
      cursor=(cursor+1)%groundCount;
      if(opts.landed)opts.landed(s.p.x,s.p.z);
    }
    impact(r,s.p,kind,s.hero,s.focus,s.power);
  }
  function advance(s,h,riders){
    const r=s.mark;
    prev.copy(s.p);
    if(r&&r.hp>0&&s.id===r.id&&riders.includes(r)){
      // Correct only for the gallop, deflection and moving shield arm. Solve
      // the remaining parabola from the current point, even on long frames.
      if(s.t<=h){s.p.copy(r.anchor);embed(s,r,1);return;}
      s.v.subVectors(r.anchor,s.p);
      s.v.z+=r.speed*(s.t-h);
      s.v.multiplyScalar(1/s.t);
      s.v.y+=gravity*s.t*.5;
    }else s.mark=null;
    s.t-=h;
    s.p.addScaledVector(s.v,h);
    s.p.y-=gravity*h*h*.5;
    s.v.y-=gravity*h;
    if(s.mark)return;
    delta.subVectors(s.p,prev);
    // Sweep the shaft tip over the whole time step so it cannot tunnel
    // through the front rank on a phone at 30 frames per second.
    let first=2,hit=null,kind=0;
    if(min(prev.y,s.p.y)<3.25){
      for(const m of riders){
        if(m.hp<=0||m.anchor.z>max(prev.z,s.p.z)+.9||m.anchor.z<min(prev.z,s.p.z)-.9)continue;
        const dz=delta.z-m.speed*h;
        if(abs(dz)<1e-7)continue;
        const t=(m.anchor.z-m.speed*h-prev.z)/dz;
        if(t<0||t>1||t>=first)continue;
        spread.copy(prev).addScaledVector(delta,t).sub(m.anchor);
        const x=spread.x,y=spread.y;
        if((x*x/.0784+y*y/.1444)<1)kind=1;
        else if(abs(x+.39)<.205&&y>.08&&y<.62)kind=2;
        else if(abs(x+.39)<.27&&y<-.18&&y>-.83)kind=5;
        else continue;
        first=t;hit=m;
      }
    }
    if(hit){
      s.p.copy(prev).addScaledVector(delta,first);
      s.p.z+=hit.speed*h*(1-first);
      embed(s,hit,kind);
    }else if(s.p.y<=0){
      s.p.copy(prev).addScaledVector(delta,prev.y/max(1e-7,-delta.y));
      s.p.y=0;
      embed(s,null,0);
    }
  }
  function tick(dt,riders){
    let live=0;
    arrows.count=trails.count=0;
    for(const s of active){
      const h=dt-s.wait;
      s.wait=max(0,-h);
      if(h>0)advance(s,h,riders);
      if(!s.alive)continue;
      active[live++]=s;
      if(s.wait>0)continue;
      arrows.setMatrixAt(arrows.count++,matrix(s,s.hero?1.12:api.fat));
      if(opts.plain)scale.set(api.wake,api.wake,1.5);else scale.setScalar(s.focus?1.5:s.hero?1.18:1);
      trails.setMatrixAt(trails.count,mat.compose(s.p,rot,scale));
      trails.setColorAt(trails.count++,s.focus?perfect:s.hero?bright:gold);
    }
    active.length=live;
    for(const m of dirt)arrows.setMatrixAt(arrows.count++,m);
    carry=0;
    for(const a of stuck){
      if(a.id!==a.r.id||!a.r.root.visible)continue;
      a.parent.updateWorldMatrix(true,false);
      arrows.setMatrixAt(arrows.count++,mat.multiplyMatrices(a.parent.matrixWorld,a.local));
      stuck[carry++]=a;
    }
    stuck.length=carry;
    arrows.instanceMatrix.needsUpdate=trails.instanceMatrix.needsUpdate=true;
    if(trails.instanceColor)trails.instanceColor.needsUpdate=true;
  }
  // Tower defence view: a flight of arrows from given origins to given landing points.
  function shower(origins,ends,t){
    const n=min(origins.length,ends.length,capacity-active.length-12);
    for(let i=0;i<n;i++)launch(origins[i],ends[i],t*(.94+random()*.12),random()*.35,false,false,1,null);
    return n;
  }
  // fat: how much thicker than life an arrow is drawn, so it can be seen from a distance.
  // A shaft standing in a fallen man or horse: height up from the ground, leaning back the way it came.
  function plant(x,y,z){
    dir.set(random()*.7-.35,-.8,.35+random()*.5).normalize();rot.setFromUnitVectors(axis,dir);
    if(!dirt[cursor])dirt[cursor]=new T.Matrix4();
    dirt[cursor].compose(contact.set(x,y,z),rot,scale.set(1.35,1.35,1));
    cursor=(cursor+1)%groundCount;
  }
  // wake: how much wider than life the pale streak behind an arrow is drawn.
  // day: how much light there is for the streaks to catch.
  const api={reset,tick,fire,volley,shower,plant,fat:1.65,wake:1,day(k){trails.material.color.setScalar(k);}};
  return api;
}
