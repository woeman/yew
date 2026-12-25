import {loadAsset} from './assets.js';
// Yew • the English line. Both levels of detail share the original Arrowstorm
// joint tracks. Each warrior has a row in a palette texture, so an entire rank
// can be drawn in a handful of calls without making everyone move in unison.
import * as T from './three.module.min.js';

const frac = v => v - Math.floor(v);
const noise = (i, salt) => frac(Math.sin((i+1)*52.127 + salt*31.19)*2381.07);
const clamp = v => Math.min(1, Math.max(0, v));
function ease(v) { v = clamp(v); return v*v*(3-2*v); }

export function delay(i) {
  return .0031 * (i >> 1) + .152 * noise(i,77) + ((i & 2) ? .038 : 0);
}

async function reader(file) {
  const url = './assets/' + file + '.bytes';
  const res = await fetch(url);
  if (!res.ok) throw Error(file + ' could not be read (' + res.status + ')');
  const data = new DataView(await res.arrayBuffer());
  let offset = 0;
  const byte = () => data.getUint8(offset++);
  const short = () => { offset+=2; return data.getUint16(offset-2,true); };
  const f = () => { offset+=4; return data.getFloat32(offset-4,true); };
  if (short() !== 1415) throw Error('Unknown rig header in ' + file);
  const end = () => {
    if (offset !== data.byteLength) throw Error('Incorrect rig length in ' + file);
  };
  return {byte,short,f,end};
}

function geometry({byte,short,f}, size, parts) {
  const g = new T.BufferGeometry();
  const p = new Float32Array(3*size), n = new Float32Array(p.length);
  const uv = new Float32Array(2*size), index = new Uint8Array(4*size);
  const weight = new Uint8Array(4*size);
  for (let i=0;i<size;i++) {
    // Reflect Z from Unity's field coordinates. Keep the UVs in their native
    // bottom-left convention since the texture loader flips JPEGs on upload.
    for (const a of [p,n]) {
      a[i*3]=f(); a[i*3+1]=f(); a[i*3+2]=-f();
    }
    uv[2*i]=f(); uv[2*i+1]=f();
    for (let j=0;j<4;j++) index[4*i+j]=byte();
    for (let j=0;j<4;j++) weight[4*i+j]=byte();
  }
  g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setAttribute('normal',new T.BufferAttribute(n,3));
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('jointId',new T.BufferAttribute(index,4));
  g.setAttribute('influence',new T.BufferAttribute(weight,4,true));
  const indices=[];
  for (let part=0;part<parts;part++) {
    const count=short();
    if (parts>1) g.addGroup(indices.length,count,part);
    for (let j=0;j<count;j+=3) {
      const a=short(),b=short(),c=short();
      indices.push(a,c,b);
    }
  }
  g.setIndex(indices);
  // The animated bow, bill and limbs can leave the rest-pose bounds.
  g.boundingSphere=new T.Sphere(new T.Vector3(0,1.2,-.38),2.3);
  return g;
}

function track(f,count) {
  const a=new Float32Array(10*count);
  for(let i=0;i<a.length;i+=10) {
    a[i]=f(); a[i+1]=f(); a[i+2]=-f();
    a[i+3]=-f(); a[i+4]=-f(); a[i+5]=f(); a[i+6]=f();
    a[i+7]=f(); a[i+8]=f(); a[i+9]=f();
  }
  return a;
}

// Quaternion nlerp with hemisphere correction. Always write into preallocated
// pose storage. Scale tracks include the shaft hiding at the instant of release.
function mix(out,d,a,i,b,j,t) {
  const u=1-t;
  const q=a[i+3]*b[j+3]+a[i+4]*b[j+4]+a[i+5]*b[j+5]+a[i+6]*b[j+6] < 0 ? -t : t;
  let len=0;
  for(let k=0;k<10;k++) {
    const rotation=k>=3 && k<=6;
    const v=u*a[i+k]+(rotation?q:t)*b[j+k];
    out[d+k]=v;
    if (rotation) len+=v*v;
  }
  const inv=1/Math.sqrt(Math.max(1e-8,len));
  for(let k=3;k<=6;k++) out[d+k]*=inv;
}
function sample(move,phase,out) {
  const t=clamp(phase)*move.intervals, row=Math.min(t|0,move.intervals-1);
  for(let i=0;i<out.length;i+=10) {
    const a=i+row*out.length;
    mix(out,i,move.keys,a,move.keys,a+out.length,t-row);
  }
}

function rig(stream,bow) {
  const {byte,short,f,end}=stream;
  const size=short(),count=byte(),parent=new Int16Array(count);
  for(let i=0;i<count;i++) {
    parent[i]=byte()-1;
    if(parent[i]>=i) throw Error('Invalid English joint order');
    for(let n=byte();n;n--) byte(); // joint names
  }
  const bind=track(f,count);
  const near=geometry(stream,size,2), clips=[];
  for(let i=0;i<8;i++) {
    const intervals=short(),seconds=f(),keys=track(f,(intervals+1)*count);
    const loose=bow && i>=5 ? new T.Vector3(f(),f(),-f()) : null;
    clips.push({intervals,seconds,keys,loose});
  }
  end();
  const pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
  const bones=Array.from(parent,()=>new T.Matrix4());
  function compose(a) {
    for(let j=0;j<count;j++) {
      const offset=10*j;
      const m=bones[j];
      m.compose(pos.fromArray(a,offset),rot.fromArray(a,offset+3),scale.fromArray(a,offset+7));
      if(parent[j]>=0) m.premultiply(bones[parent[j]]);
    }
  }
  compose(bind);
  const inverse=bones.map(m=>m.clone().invert());
  const local=new Float32Array(bind.length),other=new Float32Array(bind.length);
  function evaluate(dst,row,idle,phase,move,action,blend) {
    if(blend>=1) sample(clips[move],action,local);
    else {
      sample(clips[idle],phase,local);
      if(blend>0) {
        sample(clips[move],action,other);
        for(let i=0;i<local.length;i+=10) mix(local,i,local,i,other,i,blend);
      }
    }
    compose(local);
    for(let i=0;i<count;i++) {
      bones[i].multiply(inverse[i]).toArray(dst,16*(row*count+i));
    }
  }
  return {near,count,clips,evaluate};
}

function skin(material,texture) {
  // This is a normal standard/depth material with just the skinning stage
  // replaced. Keeping the same transform on both prevents detached shadows.
  material.customProgramCacheKey=()=>'yew-line-v1';
  material.onBeforeCompile=shader=>{
    shader.uniforms.lineBones={value:texture};
    shader.vertexShader=shader.vertexShader
      .replace('#include <skinning_pars_vertex>',`
        uniform highp sampler2D lineBones;
        attribute float warrior;
        attribute vec4 jointId;
        attribute vec4 influence;
        mat4 boneAt(float id) {
          ivec2 p=ivec2(int(id)*4,int(warrior));
          return mat4(texelFetch(lineBones,p,0),
            texelFetch(lineBones,p+ivec2(1,0),0),
            texelFetch(lineBones,p+ivec2(2,0),0),
            texelFetch(lineBones,p+ivec2(3,0),0));
        }`)
      .replace('#include <skinbase_vertex>',`
        mat4 deform=boneAt(jointId.x)*influence.x;
        if(influence.y>0.) deform+=boneAt(jointId.y)*influence.y;
        if(influence.z>0.) deform+=boneAt(jointId.z)*influence.z;
        if(influence.w>0.) deform+=boneAt(jointId.w)*influence.w;`)
      .replace('#include <skinnormal_vertex>','objectNormal=mat3(deform)*objectNormal;')
      .replace('#include <skinning_vertex>','transformed=(deform*vec4(transformed,1.)).xyz;');
  };
  return material;
}

const washes=[0xd7ccb7,0xa7afbf,0xf8e2c7,0xb2917e].map(value=>new T.Color(value));
function soldier(i,bow,clips) {
  const seed=noise(i,1),offset=noise(i,3), second=bow && (i&2)!==0;
  const slot=bow ? i>>2 : i>>1;
  const action=bow ? (second ? 5 : 5+Math.floor(noise(i,4)*3)) : 6+(((i>>1)+i)%2);
  const x=(i&1?1:-1)*((bow ? 1.99+.98*slot+(second?.49:0) : 2.32+2.14*slot)+.1*(offset-.5));
  const z=(bow ? (second?.65:-1.55) : -3.3)-.21*(seed-.5);
  const yaw=Math.atan2(x,bow?31:42)-5*Math.PI/180*(noise(i,15)-.5);
  const matrix=new T.Matrix4().makeRotationY(yaw);
  matrix.scale(new T.Vector3().setScalar(.961+.093*noise(i,7)));
  matrix.setPosition(x,-.011,z);
  return {matrix,seed,offset,action,lag:delay(i),tempo:.88+.27*noise(i,2),
    idle:Math.floor(noise(i,5)*5), wash:washes[Math.floor(noise(i,19)*4)],
    loose:bow ? clips[action].loose.clone().applyMatrix4(matrix) : null,
    next:-1,previous:-1,draw:-1,volley:99};
}

async function rank(file,bow,max,root) {
  const [stream,lod,map]=await Promise.all([loadAsset(()=>reader(file)),loadAsset(()=>reader(file+'Far')),
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Paint.jpg'))]);
  const {near,count,clips,evaluate}=rig(stream,bow);
  const far=geometry(lod,lod.short(),1);lod.end();
  map.colorSpace=T.SRGBColorSpace;
  const palette=new Float32Array(max*count*16);
  const texture=new T.DataTexture(palette,count*4,max,T.RGBAFormat,T.FloatType);
  texture.needsUpdate=true;
  const cloth=skin(new T.MeshStandardMaterial({map,metalness:.035,roughness:.78}),texture);
  const steel=skin(new T.MeshStandardMaterial({map,metalness:.47,roughness:.38,color:0xd9e2f1}),texture);
  const depth=skin(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),texture);
  function batch(g,materials,level) {
    const mesh=new T.InstancedMesh(g,materials,max);
    mesh.customDepthMaterial=depth;
    mesh.receiveShadow=true;
    mesh.castShadow=level==='near';
    mesh.name=file+' • '+level;
    g.setAttribute('warrior',new T.InstancedBufferAttribute(new Float32Array(max),1));
    root.add(mesh);
    return mesh;
  }
  const detail=batch(near,[cloth,steel],'near'),crowd=batch(far,cloth,'distance');
  const men=Array.from({length:max},(_,i)=>soldier(i,bow,clips));
  let active=max,cutoff=-1;
  function layout(total,limit) {
    active=total;cutoff=limit;
    detail.count=crowd.count=0;
    for(let i=0;i<total;i++) {
      const m=i<cutoff?detail:crowd,slot=m.count++,man=men[i];
      m.setMatrixAt(slot,man.matrix);
      m.setColorAt(slot,man.wash);
      m.geometry.attributes.warrior.setX(slot,i);
      man.next=-1;
    }
    for(const m of [detail,crowd]) {
      m.visible=m.count>0;
      if(!m.visible)continue;
      m.geometry.attributes.warrior.needsUpdate=true;
      m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true;
      m.computeBoundingSphere();
    }
  }
  function pose(time,draw,volley,incoming,tactical) {
    const high=tactical ? 0 : bow ? 12 : 6;
    if(high!==cutoff)layout(active,high);
    let dirty=false;
    for(let i=0;i<active;i++) {
      const m=men[i],since=volley-m.lag,loose=bow && since<.66;
      if(time>=m.previous && time<m.next && !loose && m.volley<=volley && Math.abs(m.draw-draw)<.025)continue;
      m.previous=time;m.volley=volley;m.draw=draw;
      m.next=time+(i>=cutoff ? (draw>.01?.033:.057) : .016);
      let idle=m.idle,move=m.action,phase=0,blend=0;
      if(bow) {
        const strength=clamp((draw-.09*m.offset)*(.98+.15*m.seed));
        phase=Math.min(.585,strength*.626);
        blend=ease(strength*5);
        if(loose) {
          const t=Math.max(0,since),recovery=ease((t-.089)/(.49+.076*m.offset));
          const release=.584+Math.min(.10,t)*1.31+.285*recovery;
          phase=release+(phase-release)*recovery;
          blend=Math.max(blend,1-ease((t-.355)/.29));
        }
      } else {
        const cycle=frac(m.offset+time*m.tempo*.67);
        if(incoming>.77 && cycle<.76) {
          idle=5;phase=cycle/.76;
          blend=ease((incoming-.77)/.17)*ease(phase*3.6)*ease((1-phase)*3.5);
        }else{
          move=5;phase=frac(m.seed+time*m.tempo/clips[move].seconds);
          blend=ease((incoming-.18-.18*m.seed)/.49);
        }
      }
      evaluate(palette,i,idle,frac(m.seed+time*m.tempo/clips[idle].seconds),move,phase,blend);
      dirty=true;
    }
    if(dirty) texture.needsUpdate=true;
  }
  return {
    pose,men,
    set(n){n=Math.max(0,Math.min(max,n|0)); if(n!==active)layout(n,cutoff);},
    dispose(){
      for (const mesh of [detail,crowd]) {mesh.dispose();mesh.geometry.dispose();}
      for (const res of [map,texture,cloth,steel,depth]) res.dispose();
    }
  };
}

export async function loadLine() {
  const root=new T.Group();root.name='The English line';
  const [bows,bills]=await Promise.all([rank('Longbow',true,50,root),rank('Bill',false,12,root)]);
  function pose(time,draw,sinceVolley,incoming,tactical=false) {
    bows.pose(time,draw,sinceVolley,incoming,tactical);
    bills.pose(time,draw,sinceVolley,incoming,tactical);
  }
  pose(0,0,99,0);
  return {root,pose,
    setRanks(archers,guards) {bows.set(archers);bills.set(guards);},
    origin(i) {
      const pos=bows.men[Math.max(0,Math.min(49,i|0))].loose.clone();
      return root.localToWorld(pos);
    },
    dispose(){root.removeFromParent();bows.dispose();bills.dispose();}
  };
}

// A free crowd for the tower defence view: any number of men, each placed and
// animated by the caller. Uses the distant level of detail and one palette row per man.
export async function loadCrowd(file,bow,max,{near:useNear=false,tint=null,normal=false,palette=false}={}) {
  // palette: the distant mesh is painted one colour per triangle from a small swatch texture.
  const [stream,lod,map,normalMap]=await Promise.all([loadAsset(()=>reader(file)),loadAsset(()=>reader(file+'Far')),
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+(palette&&!useNear?'FarPaint.png':'Paint.jpg'))),
    normal?loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Normal.jpg')):null]);
  const {near,count,clips,evaluate}=rig(stream,bow);
  const far=geometry(lod,lod.short(),1);lod.end();
  map.colorSpace=T.SRGBColorSpace;
  if(palette&&!useNear){map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;}
  const bones=new Float32Array(max*count*16);
  const texture=new T.DataTexture(bones,count*4,max,T.RGBAFormat,T.FloatType);
  texture.needsUpdate=true;
  // Models from Meshy carry a baked normal map; the paint keeps the folds and rivets readable at a distance.
  const extra=normalMap&&useNear?{normalMap,normalScale:new T.Vector2(.8,-.8)}:{};
  const cloth=skin(new T.MeshStandardMaterial({map,metalness:.05,roughness:.78,...extra}),texture);
  const steel=skin(new T.MeshStandardMaterial({map,metalness:normalMap?.6:.47,roughness:normalMap?.42:.38,color:normalMap?0xffffff:0xd9e2f1,...extra}),texture);
  const depth=skin(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),texture);
  // The simplified distant mesh has a few open seams; draw both faces so they never show as holes.
  if(palette&&!useNear)cloth.side=T.DoubleSide;
  const g=useNear?near:far;
  const mesh=new T.InstancedMesh(g,useNear?[cloth,steel]:cloth,max);
  mesh.customDepthMaterial=depth;
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;
  mesh.name=file+' • crowd';
  const warrior=new Float32Array(max);
  for(let i=0;i<max;i++)warrior[i]=i;
  g.setAttribute('warrior',new T.InstancedBufferAttribute(warrior,1));
  const white=new T.Color(1,1,1);
  for(let i=0;i<max;i++)mesh.setColorAt(i,tint||white);
  mesh.count=0;
  const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0),side=new T.Vector3(1,0,0);
  const lie=new T.Quaternion();
  return {
    mesh,clips,max,
    // Place man i. yaw 0 faces +z. lying tips him over for the dead.
    place(i,x,y,z,yaw,size=1,lying=0) {
      q.setFromAxisAngle(up,yaw+Math.PI); // the shared skeleton looks towards -z
      if(lying){lie.setFromAxisAngle(side,-Math.PI/2*lying);q.multiply(lie);}
      m.compose(p.set(x,y,z),q,s.setScalar(size));
      mesh.setMatrixAt(i,m);
    },
    colour(i,c){mesh.setColorAt(i,c);},
    animate(i,idle,idlePhase,move,phase,blend){evaluate(bones,i,idle,frac(idlePhase),move,phase,blend);},
    commit(n){
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
      texture.needsUpdate=true;
    },
  };
}

// A plain textured prop (no skeleton) in the same binary layout, such as the stake.
export async function loadProp(file) {
  const [stream,map,normalMap]=await Promise.all([loadAsset(()=>reader(file)),
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Paint.jpg')),
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Normal.jpg'))]);
  const g=geometry(stream,stream.short(),1);stream.end();
  g.deleteAttribute('jointId');g.deleteAttribute('influence');
  g.computeBoundingSphere();
  map.colorSpace=T.SRGBColorSpace;
  return {geometry:g,material:new T.MeshStandardMaterial({map,normalMap,roughness:.9,metalness:0})};
}
