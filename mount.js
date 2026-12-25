import {loadAsset} from './assets.js';
// Yew — the Arrowstorm horse, rider, heraldry and five 48 Hz animations.
// All mounts share the same mesh, animation bank and PBR maps. The 43-bone
// skeleton is per rider, so a horse can check its stride or fall independently.
import * as T from './three.module.min.js';

const array = (n, get) => Array.from({length: n}, (_, i) => get(i));
const unit = t => Math.min(1, Math.max(0, t));
const fract = t => t - Math.floor(t);
const ease = x => x*x*(3 - 2*x);
const files = [
  'MountRig.bytes', 'MountGear.jpg', 'MountArms.jpg', 'StormBay.png',
  'StormBlaze.png', 'StormBayFace.png', 'StormGrey.png', 'StormGreyFace.png',
  'StormBayN.bytes', 'StormBlazeN.bytes'
];

// Unity's frame is left handed. Undo the X reflection from the source bake,
// including the quaternion axis and triangle winding. +Z is toward the player.
function rig(buffer) {
  const data = new DataView(buffer);
  let at = 0;
  function byte(){ return data.getUint8(at++); }
  function word(){ const x = data.getUint16(at,true); at+=2; return x; }
  function float(){ const x = data.getFloat32(at,true); at+=4; return x; }
  if(word() !== 1415) throw Error('Unexpected Yew horse rig format');
  const count=word(), size=word(), parts=word(), stride=count*7;
  const decode = new TextDecoder();
  const joints = array(count, () => {
    const n = byte(), name = decode.decode(new Uint8Array(buffer,at,n));
    at+=n;
    return {name, parent:byte()-1};
  });
  function readFrames(n){
    const a = new Float32Array(stride*n);
    for(let i=0; i<a.length; i+=7){
      a[i]=-float(); a[i+1]=float(); a[i+2]=float();
      a[i+3]=float(); a[i+4]=-float(); a[i+5]=-float(); a[i+6]=float();
    }
    return a;
  }
  const bind=readFrames(1), geometry=new T.BufferGeometry();
  const pos=new Float32Array(size*3), normals=new Float32Array(size*3), uv=new Float32Array(size*2);
  const bones=new Uint8Array(size*4), weights=new Uint8Array(size*4);
  const colors=new Float32Array(size*3), finish=new Uint8Array(size*3);
  for(let i=0; i<size; i++){
    pos[3*i]=-float(); pos[3*i+1]=float(); pos[3*i+2]=float();
    normals[3*i]=-float(); normals[3*i+1]=float(); normals[3*i+2]=float();
    uv[2*i]=float(); uv[2*i+1]=float();
    for(let j=i*4; j<i*4+4; j++) bones[j]=byte();
    for(let j=i*4; j<i*4+4; j++) weights[j]=byte();
  }
  const triangles=array(parts, () => {
    const f=new Uint16Array(word());
    for(let i=0; i<f.length; i+=3) {f[i]=word(); f[i+2]=word(); f[i+1]=word();}
    return f;
  });
  // Bake the steel, leather, mane, eyes, brass and highlights into one
  // draw group. Gear texture mask, roughness and metallic are vertex data.
  const surfaces=[
    [0,0xadb3c4,1,.39,.54], [2,0xe0dec2,0,.55,.10],
    [3,0xd1c0b8,1,.69,.06], [6,0x251d1f,0,.77,.01],
    [7,0x170f0d,0,.16,.09], [8,0xb8813c,0,.43,.52]
  ];
  const indices=[];
  for(const [group,tint,paint,rough,metal] of surfaces){
    const col=new T.Color(tint);
    for(const i of triangles[group]){
      col.toArray(colors,i*3);
      finish[3*i]=255*paint; finish[3*i+1]=255*rough; finish[3*i+2]=255*metal;
      indices.push(i);
    }
  }
  geometry.addGroup(0, indices.length, 0);
  for(const group of [1,4,5]){
    geometry.addGroup(indices.length,triangles[group].length,geometry.groups.length);
    indices.push(...triangles[group]);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',new T.BufferAttribute(pos,3));
  geometry.setAttribute('normal',new T.BufferAttribute(normals,3));
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
  geometry.setAttribute('skinIndex',new T.BufferAttribute(bones,4));
  geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4,true));
  geometry.setAttribute('color',new T.BufferAttribute(colors,3));
  geometry.setAttribute('finish',new T.BufferAttribute(finish,3,true));
  const clips=array(5, () => {
    const keys=word();
    return {data:readFrames(keys), last:keys-1};
  });
  if(at!==data.byteLength || count!==43) throw Error('Incomplete Arrowstorm horse');
  return {geometry,clips,joints,bind,stride};
}

function gearMaterial(map) {
  const m = new T.MeshStandardMaterial({name:'Plate, bridle and tack',map,vertexColors:true});
  m.onBeforeCompile = s => {
    s.vertexShader = 'attribute vec3 finish; varying vec3 vFinish;\n'+s.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\n vFinish=finish;');
    s.fragmentShader = 'varying vec3 vFinish;\n'+s.fragmentShader
      .replace('#include <map_fragment>','diffuseColor.rgb *= mix(vec3(1.),texture2D(map,vMapUv).rgb,vFinish.x);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=vFinish.y;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vFinish.z;');
  };
  return m;
}

function coat(map,normalMap,color,scale) {
  const m = new T.MeshStandardMaterial({name:map.name,map,normalMap,
    normalScale:new T.Vector2(scale,scale),color,metalness:0});
  // Alpha in the painted horse maps stores local wetness, not transparency.
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>',
        'float roughnessFactor=clamp(1.-.96*sampledDiffuseColor.a,.18,.96);');
  };
  return m;
}

async function load(name) {
  const uri = new URL('./assets/'+name, import.meta.url);
  const r = await fetch(uri);
  if(!r.ok) throw Error('Could not load '+name+' (HTTP '+r.status+')');
  if(name==='MountRig.bytes') return rig(await r.arrayBuffer());
  const normal=name.endsWith('.bytes');
  const url=URL.createObjectURL(new Blob([await r.arrayBuffer()], {
    type:name.endsWith('.jpg')?'image/jpeg':'image/png'
  }));
  try {
    const texture=await new T.TextureLoader().loadAsync(url);
    texture.name=name;
    if(!normal) texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=2;
    return texture;
  } finally { URL.revokeObjectURL(url); }
}

// For the tower defence field. Sources for 1415 give the horses armour on the head, and good plate had
// made the knight's shield rare, so: a steel chanfron, no shield, and a second horse for squires with
// neither cloth nor chanfron. All three index the same vertices, so nothing is stored twice.
const SHIELD_ARM=19, CLOTHS=[2,11], MUZZLE=32;
function outfits(geometry){
  const P=geometry.attributes.position,N=geometry.attributes.normal,J=geometry.attributes.skinIndex,ix=geometry.index.array,[gear,cloth,body,face]=geometry.groups;
  const tris=(g,keep)=>{const out=[];for(let i=g.start;i<g.start+g.count;i+=3)if(keep(ix[i],ix[i+1],ix[i+2]))out.push(ix[i],ix[i+1],ix[i+2]);return out;};
  // The chanfron is the front of the horse's own face, raised a finger's breadth and turned to steel.
  const eye=v=>Math.hypot(Math.abs(P.getX(v))-.105,P.getY(v)-1.80,P.getZ(v)-1.09)<.05;
  const plate=tris(face,(a,b,c)=>[a,b,c].every(v=>J.getX(v)===MUZZLE&&N.getZ(v)>.22&&P.getY(v)>1.47&&P.getY(v)<1.97&&!eye(v)));
  const base=P.count,map=new Map();
  for(const v of plate)if(!map.has(v))map.set(v,base+map.size);
  // Under the cloth the model has only a lining. On a squire's horse that lining is the horse's own back,
  // so it takes the hide, laid on from the side.
  const lining=v=>J.getX(v)===1&&P.getY(v)>1.02&&P.getY(v)<1.64&&(Math.abs(P.getZ(v))>.36||P.getY(v)<1.5);
  const isBack=(a,b,c)=>lining(a)&&lining(b)&&lining(c)&&span(a,b,c)>.0016;
  const span=(a,b,c)=>{const u=[0,1,2].map(k=>P.array[3*b+k]-P.array[3*a+k]),w=[0,1,2].map(k=>P.array[3*c+k]-P.array[3*a+k]);
    return Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2;};
  const back=tris(gear,isBack),hide=new Map();
  for(const v of back)if(!hide.has(v))hide.set(v,base+map.size+hide.size);
  const total=base+map.size+hide.size, wide={};
  for(const [name,a] of Object.entries(geometry.attributes)){
    const n=a.itemSize,arr=new a.array.constructor(total*n);arr.set(a.array);
    for(const part of [map,hide])for(const [v,w] of part)for(let k=0;k<n;k++)arr[w*n+k]=a.array[v*n+k];
    wide[name]=new T.BufferAttribute(arr,n,a.normalized);
  }
  const steel=new T.Color(0x8d929c);
  for(const [v,w] of map){
    for(let k=0;k<3;k++)wide.position.array[3*w+k]+=N.array[3*v+k]*.016;
    steel.toArray(wide.color.array,3*w);wide.finish.array.set([0,95,150],3*w);
  }
  for(const [v,w] of hide)wide.uv.array.set([.12+.3*(P.getZ(v)+1.05),.60+.5*(P.getY(v)-1.05)],2*w);
  const make=(...parts)=>{const g=new T.BufferGeometry(),all=[];
    for(const [name,a] of Object.entries(wide))g.setAttribute(name,a);
    parts.forEach((p,i)=>{g.addGroup(all.length,p.length,i);for(const v of p)all.push(v);});g.setIndex(all);return g;};
  const trapper=(a)=>CLOTHS.includes(J.getX(a));
  // The straps and rim of the shield hang outside the forearm.
  const shield=(a)=>J.getX(a)===SHIELD_ARM&&(P.getX(a)>.42||P.getY(a)>2.03||P.getY(a)<1.84);
  const noShield=(a,b,c)=>!shield(a)&&!shield(b)&&!shield(c);
  return {
    knight:make([...tris(gear,noShield),...plate.map(v=>map.get(v))],tris(cloth,a=>J.getX(a)!==SHIELD_ARM),tris(body,()=>true),tris(face,()=>true)),
    squire:make(tris(gear,(a,b,c)=>noShield(a,b,c)&&!trapper(a)&&!isBack(a,b,c)&&!(J.getX(a)===1&&P.getY(a)<1.02&&P.getY(b)<1.02)),tris(cloth,a=>J.getX(a)!==SHIELD_ARM&&J.getX(a)!==1&&!trapper(a)),[...tris(body,()=>true),...back.map(v=>hide.get(v))],tris(face,()=>true)),
  };
}

export async function loadMounts({field=null}={}){
  const [bank,gear,arms,bay,blaze,dark,grey,greyFace,normal,faceNormal]=await Promise.all(files.map(name=>loadAsset(()=>load(name))));
  const {geometry,joints,bind,clips,stride}=bank;
  const [charge,drive,idle,brace,death]=clips;
  const equipment=gearMaterial(gear);
  const devices=array(8,i=>{
    const map=arms.clone();
    map.repeat.set(.246,.492);
    map.offset.set(.002+.25*(i%4),i<4?.504:.004);
    return new T.MeshStandardMaterial({name:'Household '+(i+1),map,
      side:T.DoubleSide,metalness:.02,roughness:.79});
  });
  const coats=[0xf4efea,0xa3acc6,0xffffff,0xd4c4c9,0xfbfdff,0x8997b7].map((c,i)=>[
    coat(i===2?grey:bay,normal,c,.96),
    coat(i===2?greyFace:i===0||i===3?blaze:dark,faceNormal,c,.86)
  ]);

  // field: a painted sheet of eight household cloths in the same layout as MountArms.jpg.
  const wear=field&&outfits(geometry);
  if(field)for(const d of devices){const m=d.map;d.map=field.clone();d.map.repeat.copy(m.repeat);d.map.offset.copy(m.offset);d.map.needsUpdate=true;d.roughness=.9;m.dispose();}
  const leather=field&&gearMaterial(gear);
  if(leather){leather.name='Leather and dull iron';leather.color.set(0xc9b8a4);leather.metalness=.2;}
  const wool=field&&[0x6e5a44,0x5b4a48,0x54583f,0x4d5564].map(c=>new T.MeshStandardMaterial({name:'Squire’s coat',color:c,roughness:.95,metalness:0,side:T.DoubleSide}));

  return function createMount(index=0){
    const root=new T.Group();
    root.name='Household lance '+(index+1);
    const bones=joints.map((j,i)=>{
      const b=new T.Bone();
      b.name=j.name; b.position.fromArray(bind,i*7); b.quaternion.fromArray(bind,i*7+3);
      return b;
    });
    joints.forEach((j,i)=>(j.parent<0?root:bones[j.parent]).add(bones[i]));
    const mesh=new T.SkinnedMesh(geometry,[equipment,devices[index%8],...coats[index%6]]);
    mesh.name='Destrier, rider and couched lance';
    root.add(mesh);
    root.updateMatrixWorld(true);
    const skeleton=new T.Skeleton(bones);
    mesh.bind(skeleton,new T.Matrix4());
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.4,0),3.8);
    mesh.castShadow=mesh.receiveShadow=true;

    // The anchor follows the exact animated forearm used by the shield.
    const shield=new T.Object3D();
    shield.name='Heater face';
    shield.position.set(.444,1.981,.425).applyMatrix4(skeleton.boneInverses[19]);
    shield.quaternion.setFromRotationMatrix(skeleton.boneInverses[19])
      .multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),54*Math.PI/180));
    bones[19].add(shield);

    const alternate=index%3===1, seed=fract(index*.618034);
    const gait=alternate?drive:charge, step=alternate?4:4.5;
    const p=new T.Vector3(), q=new T.Quaternion(), sample=new Float32Array(4);
    function mix(bone,j,clip,phase,w) {
      const exact=phase*clip.last, row=Math.min(clip.last-1,Math.floor(exact)), u=exact-row;
      const a=row*stride+7*j, b=a+stride, f=clip.data;
      p.set(f[a]+(f[b]-f[a])*u, f[a+1]+(f[b+1]-f[a+1])*u, f[a+2]+(f[b+2]-f[a+2])*u);
      T.Quaternion.slerpFlat(sample,0,f,a+3,f,b+3,u);
      q.fromArray(sample);
      if(w===1) {bone.position.copy(p);bone.quaternion.copy(q);}
      else {bone.position.lerp(p,w);bone.quaternion.slerp(q,w);}
    }
    function pose(distanceM=0,timeS=0,speed=0,recoil=0,fall=0){
      const phase=fract(distanceM/step+seed), breath=fract(timeS/2.8+seed);
      const pace=ease(unit(speed/3.25)), weight=unit(recoil);
      const collapse=unit(fall), blend=ease(unit(collapse/.19));
      for(let j=0;j<bones.length;j++){
        const bone=bones[j];
        if(blend<1){
          if(pace<1) mix(bone,j,idle,breath,1);
          if(pace>0) mix(bone,j,gait,phase,pace);
          if(weight>0&&(j<3||(j>=11&&j<=32)||j>=41)) mix(bone,j,brace,.49,weight*.87);
        }
        if(blend>0) mix(bone,j,death,collapse,blend);
      }
    }
    pose();
    // Dress a horse that is being used again: a household's cloth, or a squire's plain gear.
    function dress(house,squire){
      if(!field)return;
      mesh.geometry=squire?wear.squire:wear.knight;
      mesh.material=[squire?leather:equipment,squire?wool[house%4]:devices[house%8],...coats[index%6]];
    }
    dress(index,false);
    return {root,shield,pose,dress};
  };
}
