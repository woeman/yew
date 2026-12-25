import {loadAsset} from './assets.js';
// Yew • the English line. Both levels of detail share the original Arrowstorm
// joint tracks. Each warrior has a row in a palette texture, so an entire rank
// can be drawn in a handful of calls without making everyone move in unison.
import * as T from './three.module.min.js';
import {view,level,UNSEEN,SMALL,SMALL_STEP} from './render/view.js';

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
  // A pose made by hand: from the first idle, each [joint, x, y, z] turns that joint and all it carries, in the
  // model's own axes (it looks towards -z).
  function posture(dst,row,turns) {
    sample(clips[0],0,local);compose(local);
    const at=new T.Vector3(),turn=new T.Matrix4(),e=new T.Euler();
    for(const [joint,x,y,z] of turns) {
      at.setFromMatrixPosition(bones[joint]);
      turn.makeRotationFromEuler(e.set(x,y,z)).setPosition(at).multiply(new T.Matrix4().makeTranslation(-at.x,-at.y,-at.z));
      for(let k=joint;k<count;k++) {
        let up=k;while(up>joint)up=parent[up];
        if(up===joint)bones[k].premultiply(turn);
      }
    }
    for(let i=0;i<count;i++)bones[i].multiply(inverse[i]).toArray(dst,16*(row*count+i));
  }
  return {near,count,clips,evaluate,posture};
}

export function skin(material,texture) {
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
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Paint.webp'))]);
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
// animated by the caller, with one palette row per man. Seen from high up they use a lighter mesh still
// (*Mini.bytes, made by tools/lighten.mjs), and men out of sight cost nothing.
// still: nobody moves, as with the dead, so all of them share one pose.
// coat: an atlas of charges; the pale cloth in the paint is dyed per man (see dress). bare: leave out the bill
// that is part of the billman's mesh. kit: weapons to load, {name: geometry or {geometry, map}}.
// mail: before about 1350 plate covered little but the knees and elbows, so the bare steel of the limbs is drawn as mail.
function dye(material,atlas,mail=false) {
  const before=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'yew-coat-v2'+mail;
  material.onBeforeCompile=shader=>{
    before(shader);
    shader.uniforms.charges={value:atlas};
    shader.vertexShader='attribute vec4 field; attribute vec3 charge; varying vec4 vField; varying vec3 vCharge,vRest;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vField=field; vCharge=charge; vRest=position;');
    shader.fragmentShader='uniform sampler2D charges; varying vec4 vField; varying vec3 vCharge,vRest; float yewCloth,yewHide,yewMail=0.;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
        yewCloth=smoothstep(.28,.42,lum);
        yewHide=smoothstep(.10,.32,(diffuseColor.r-diffuseColor.b)/max(lum,.01))*(1.-yewCloth);
        vec2 at=clamp(vec2(vRest.x/.36+.5,(1.40-vRest.y)/.42),vec2(.02),vec2(.98));
        float cell=floor(vField.a+.5);
        vec3 drawn=texture2D(charges,vec2((mod(cell,4.)+at.x)*.25,1.-(floor(cell/4.)+at.y)*.5)).rgb;
        diffuseColor.rgb=mix(diffuseColor.rgb*1.25,diffuseColor.rgb*1.4*mix(vField.rgb,vCharge,drawn),yewCloth);
${mail?`float limb=smoothstep(.17,.21,abs(vRest.x))*smoothstep(.8,.86,vRest.y)*(1.-smoothstep(.03,.05,abs(vRest.y-1.12)));
        limb=max(limb,smoothstep(.54,.60,vRest.y)*(1.-smoothstep(.88,.94,vRest.y)));
        limb=max(limb,smoothstep(1.40,1.43,vRest.y)*(1.-smoothstep(1.50,1.53,vRest.y)))*(1.-max(yewCloth,yewHide));
        vec2 link=vec2(vRest.y,vRest.x+vRest.z)*430.;
        float rings=sin(link.x)*sin(link.y)*(1.-smoothstep(.5,1.3,max(fwidth(link.x),fwidth(link.y))));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.12,.13)*(1.+.8*rings),limb*.95); yewMail=limb;`:''}
        // Plough mud, thickest on the feet and splashed to the thigh.
        float splash=sin(vRest.x*61.+vField.r*40.)*sin(vRest.y*47.+vRest.z*53.)*.5+.5;
        float mud=smoothstep(.95,.05,vRest.y+.42*splash)*.86;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.052,.032),mud);
        yewHide=max(yewHide,mud);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.36,.86,max(max(yewCloth,yewHide),yewMail*.7));')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=.62*(1.-max(max(yewCloth,yewHide),yewMail*.5));');
  };
  return material;
}
// A shield's face shows its bearer's arms, from the same atlas as his coat; the back is bare wood.
function blazon(material,atlas) {
  const before=material.onBeforeCompile;
  material.customProgramCacheKey=()=>'yew-shield-v1';
  material.onBeforeCompile=shader=>{
    before(shader);
    shader.uniforms.charges={value:atlas};
    shader.vertexShader='attribute vec4 field; attribute vec3 charge; attribute vec2 face; varying vec4 vField; varying vec3 vCharge; varying vec2 vFace;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vField=field; vCharge=charge; vFace=face;');
    shader.fragmentShader='uniform sampler2D charges; varying vec4 vField; varying vec3 vCharge; varying vec2 vFace;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`float cell=floor(vField.a+.5); vec2 at=clamp(vFace,vec2(.02),vec2(.98));
        vec3 drawn=texture2D(charges,vec2((mod(cell,4.)+at.x)*.25,1.-(floor(cell/4.)+at.y)*.5)).rgb;
        diffuseColor.rgb=gl_FrontFacing?mix(vField.rgb,vCharge,drawn):vec3(.16,.10,.06);`);
  };
  return material;
}
// The billman's own bill, taken off so that the man can carry something else.
// drop: the joint whose triangles go: the bill is on 8, and a head to be replaced is on 14.
// Scraps of a hood that hang from the neck or chest go with the head.
function without(g,drop) {
  const id=g.attributes.jointId,w=g.attributes.influence,at=g.attributes.position,from=g.index.array,keep=[],groups=g.groups.length?g.groups:[{start:0,count:from.length,materialIndex:0}];
  const out=[];
  for(const part of groups){
    const start=keep.length;
    for(let j=part.start;j<part.start+part.count;j+=3){const v=from[j];if(!(id.getX(v)===drop&&w.getX(v)>.5)&&!(drop===14&&at.getY(v)>1.5&&Math.abs(at.getX(v))<.11))keep.push(from[j],from[j+1],from[j+2]);}
    out.push([start,keep.length-start,part.materialIndex]);
  }
  g.setIndex(keep);
  if(g.groups.length){g.clearGroups();for(const p of out)g.addGroup(...p);}
  return g;
}
// Several crowds are cut from the same model, so each file is read once and its buffers are shared.
const files=new Map();
const once=(name,read)=>{if(!files.has(name))files.set(name,loadAsset(read));return files.get(name);};
const picture=(name,ready)=>once(name,async()=>{const t=await new T.TextureLoader().loadAsync('./assets/'+name);ready?.(t);return t;});
const mesh=name=>once(name,async()=>{const r=await reader(name),g=geometry(r,r.short(),1);r.end();return g;});
const bodyOf=(file,bow)=>once(file,async()=>rig(await reader(file),bow));
const paint=t=>{t.colorSpace=T.SRGBColorSpace;};
const swatch=t=>{paint(t);t.magFilter=t.minFilter=T.NearestFilter;t.generateMipmaps=false;};
function parts(file,bow,{near=false,normal=false,palette=false}) {
  return Promise.all([bodyOf(file,bow),near?null:mesh(file+'Far'),!near&&palette?mesh(file+'Mini'):null,
    !near&&palette?picture(file+'FarPaint.png',swatch):picture(file+'Paint.webp',paint),normal&&near?picture(file+'Normal.jpg'):null]);
}
// A model's own shapes and paint, for a part to be cut from (render/helms1346.js).
export async function modelOf(file,bow) {
  const [body,far,,map]=await parts(file,bow,{});
  return {near:body.near,far,map};
}
// Begins the downloads before anything else on the field is ready for them.
export function fetchCrowd(file,bow,options={}) { parts(file,bow,options).catch(()=>{ /* loadCrowd reports it */ }); }
// The same buffers under a geometry of its own, which can then have its own men and triangles.
function share(g) {
  const s=new T.BufferGeometry();
  for(const [name,a] of Object.entries(g.attributes))s.setAttribute(name,a);
  s.setIndex(g.index);for(const p of g.groups)s.addGroup(p.start,p.count,p.materialIndex);
  s.boundingSphere=g.boundingSphere;
  return s;
}
// A palette texture that sends only the rows in use. The first upload must be whole, to claim the space.
export function boneRows(count,max) {
  const bones=new Float32Array(max*count*16),texture=new T.DataTexture(bones,count*4,max,T.RGBAFormat,T.FloatType);
  let claimed=false;
  texture.onUpdate=()=>{claimed=true;};texture.needsUpdate=true;
  return {bones,texture,send(rows){if(claimed)texture.image.height=Math.max(1,Math.min(max,rows));texture.needsUpdate=true;}};
}
// How the dead lie: arms flung out or folded under, a knee drawn up, the head to one side.
const SPRAWL=[
  [[5,0,0,-1.1],[6,0,0,-.5],[10,0,0,.5],[11,0,0,.9],[15,0,0,-.35],[18,0,0,.12],[14,0,.7,0]],
  [[5,0,0,-2.1],[6,0,0,.7],[10,0,0,.9],[15,0,0,-.1],[18,0,0,.6],[19,0,0,-1.1],[14,0,-.8,.2]],
  [[2,0,0,.25],[5,0,0,-.4],[6,0,0,-1.2],[10,0,0,1.7],[11,0,0,.4],[15,0,0,-.6],[16,0,0,1],[14,0,.5,.3]],
  [[2,0,0,-.3],[5,0,0,-1.5],[10,0,0,2.3],[11,0,0,-.6],[15,0,0,-.2],[18,0,0,.3],[13,0,0,-.35]],
  [[1,0,0,.2],[5,0,0,.2],[6,0,0,.9],[10,0,0,.2],[11,0,0,-1],[15,0,0,-.5],[16,0,0,.9],[18,0,0,-.2],[19,0,0,.8],[13,0,0,.4]],
];
export const SPRAWLS=SPRAWL.length;
const TALL=1.8, SMALL_MAN=58;   // metres, and the height in pixels below which a man is drawn light
export async function loadCrowd(file,bow,max,{near:useNear=false,tint=null,normal=false,palette=false,coat=null,bare=false,kit=null,still=false,mail=false,folk=null}={}) {
  // palette: the distant mesh is painted one colour per triangle from a small swatch texture.
  const [body,far,mini,map,normalMap]=await parts(file,bow,{near:useNear,normal,palette});
  const {near,count,clips,evaluate,posture}=body;
  const {bones,texture,send}=boneRows(count,still?SPRAWLS:max);
  // Models from Meshy carry a baked normal map; the paint keeps the folds and rivets readable at a distance.
  const extra=normalMap?{normalMap,normalScale:new T.Vector2(.8,-.8)}:{};
  const cloth=skin(new T.MeshStandardMaterial({map,metalness:.05,roughness:.78,...extra}),texture);
  const steel=skin(new T.MeshStandardMaterial({map,metalness:normal?.6:.47,roughness:normal?.42:.38,color:normal?0xffffff:0xd9e2f1,...extra}),texture);
  // The simplified distant mesh has a few open seams; draw both faces so they never show as holes.
  if(palette&&!useNear)cloth.side=T.DoubleSide;
  if(coat){dye(cloth,coat,mail);dye(steel,coat,mail);}
  if(folk?.clothe)folk.clothe(cloth);
  const root=new T.Group();root.name=file+' • crowd';
  // What each man is given. commit copies the men in sight into the mesh that suits their size.
  const matrix=new Float32Array(16*max),colour=new Float32Array(3*max),field=coat&&new Float32Array(4*max),charge=coat&&new Float32Array(3*max);
  const seen=new Uint8Array(max),posed=new Float64Array(max).fill(-1e9),held=new Array(max).fill(null),lies=new Uint8Array(max),helm=new Array(max).fill(null);
  // folk: every man has four numbers of his own, from which the shaders dress him (render/folk.js).
  const who=folk&&new Float32Array(4*max),named=new Int32Array(max).fill(-1),wide=new Float32Array(max).fill(1);
  for(let i=0;i<max;i++)(tint||white).toArray(colour,3*i);
  const slots=(g,name,n)=>{const a=new T.InstancedBufferAttribute(new Float32Array(max*n),n).setUsage(T.DynamicDrawUsage);g.setAttribute(name,a);return a;};
  function batch(g,material,name,dyed,people=false) {
    const w=new T.InstancedMesh(g,material,max);
    w.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const own={mesh:w,k:0,put:[[matrix,w.instanceMatrix,16]],row:slots(g,'warrior',1)};
    own.sent=[[w.instanceMatrix,16],[own.row,1]];
    if(dyed) {
      w.instanceColor=new T.InstancedBufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage);
      own.put.push([colour,w.instanceColor,3]);
      if(coat)own.put.push([field,slots(g,'field',4),4],[charge,slots(g,'charge',3),3]);
      own.sent.push(...own.put.slice(1).map(([,a,n])=>[a,n]));
    }
    if(people){const a=slots(g,'who',4);own.put.push([who,a,4]);own.sent.push([a,4]);}
    w.count=0;w.visible=false;w.frustumCulled=false;w.name=name;w.matrixAutoUpdate=false;
    root.add(w);
    return own;
  }
  // A kit with helmets in it brings its own heads, so the model's is left out.
  const heads=Object.values(kit||{}).some(k=>k.helm);
  const model=g=>{let s=share(g);if(bare)s=without(s,8);return heads?without(s,bow?35:14):s;};
  const full=batch(model(useNear?near:far),useNear?[cloth,steel]:cloth,file+(useNear?' • near':' • far'),true,!!folk?.clothe);
  const small=mini?batch(model(mini),cloth,file+' • small',true,!!folk?.clothe):full;
  // Weapons ride on the same joint palette: one small mesh for each kind.
  const arms=Object.entries(kit||{}).flatMap(([name,made])=>{
    if(made.helm){
      const hm=made.material(texture),one=(g,size)=>({helm:made.helm,size,sized:!!made.small,...batch(share(g),hm,file+' • '+name+(size===SMALL?' • small':''),false,!!made.folk)});
      return made.small?[one(made.geometry,0),one(made.small,SMALL)]:[one(made.geometry,0)];
    }
    const wm=skin(new T.MeshStandardMaterial({vertexColors:true,map:made.map||null,roughness:.55,metalness:made.map?0:.25,side:T.DoubleSide}),texture);
    if(made.map){wm.emissive.set(0xffffff);wm.emissiveMap=made.map;wm.emissiveIntensity=.28;}   // painted cloth lets the light through
    if(made.arms){wm.vertexColors=false;wm.roughness=.7;wm.metalness=0;blazon(wm,coat);}
    return [{held:made.held||name,...batch(share(made.geometry||made),wm,file+' • '+name,!!made.arms)}];
  });
  const batches=[...new Set([full,small,...arms])];
  function add(own,i) {
    const k=own.k++;
    own.row.array[k]=still?lies[i]:i;
    for(const [from,to,n] of own.put)for(let j=0,a=i*n,b=k*n;j<n;j++)to.array[b+j]=from[a+j];
  }
  const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),up=new T.Vector3(0,1,0),side=new T.Vector3(1,0,0),ahead=new T.Vector3(0,0,1);
  const lie=new T.Quaternion();
  if(still)SPRAWL.forEach((turns,k)=>posture(bones,k,turns));
  return {
    mesh:root,clips,max,
    dress(i,c){c.field.toArray(field,4*i);field[4*i+3]=c.device;c.charge.toArray(charge,3*i);},
    arm(i,name){held[i]=name;},
    cap(i,name){helm[i]=name;},
    // Man i is the one with this number.
    is(i,id){if(!folk||named[i]===id)return;named[i]=id;who.set(folk.numbers(id),4*i);wide[i]=folk.girth(id);},
    // Which way a dead man sprawls.
    sprawl(i,k){lies[i]=k%SPRAWLS;},
    // Place man i. yaw 0 faces +z. lying tips him over: 1 flat on his face,
    // -1 on his back, and a little of either is a lean. roll sways him to the side.
    place(i,x,y,z,yaw,size=1,lying=0,roll=0) {
      seen[i]=level(x,y,z,TALL*size,2.4*size,SMALL_MAN);
      if(seen[i]===UNSEEN)return;
      q.setFromAxisAngle(up,yaw+Math.PI); // the shared skeleton looks towards -z
      if(lying){lie.setFromAxisAngle(side,-Math.PI/2*lying);q.multiply(lie);}
      if(roll){lie.setFromAxisAngle(ahead,roll);q.multiply(lie);}
      m.compose(p.set(x,y,z),q,s.set(size*wide[i],size,size*wide[i])).toArray(matrix,16*i);
    },
    colour(i,c){c.toArray(colour,3*i);},
    // Call after place: a man out of sight is not posed, and a small one no more than thirty times a second.
    animate(i,idle,idlePhase,move,phase,blend){
      if(still||seen[i]===UNSEEN||(seen[i]===SMALL&&view.now-posed[i]<SMALL_STEP))return;
      posed[i]=view.now;evaluate(bones,i,idle,frac(idlePhase),move,phase,blend);
    },
    commit(n){
      for(const b of batches)b.k=0;
      let last=-1;
      for(let i=0;i<n;i++){
        if(seen[i]===UNSEEN)continue;
        last=i;add(seen[i]===SMALL?small:full,i);
        if(arms.length)for(const w of arms){
          if(w.helm){if(w.helm===helm[i]&&(!w.sized||(w.size===SMALL)===(seen[i]===SMALL)))add(w,i);}
          else if(w.held===held[i]||w.held==='all')add(w,i);
        }
      }
      for(const {mesh:w,k,sent} of batches){
        w.count=k;w.visible=k>0;
        if(k)for(const [a,n] of sent){a.clearUpdateRanges();a.addUpdateRange(0,k*n);a.needsUpdate=true;}
      }
      if(!still&&last>=0)send(last+1);
    },
  };
}
const white=new T.Color(1,1,1);

// A plain textured prop (no skeleton) in the same binary layout, such as the stake.
export async function loadProp(file) {
  const [stream,lod,map,normalMap]=await Promise.all([loadAsset(()=>reader(file)),mesh(file+'Far'),
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Paint.webp')),
    loadAsset(()=>new T.TextureLoader().loadAsync('./assets/'+file+'Normal.jpg'))]);
  const g=geometry(stream,stream.short(),1);stream.end();
  g.deleteAttribute('jointId');g.deleteAttribute('influence');
  g.computeBoundingSphere();
  map.colorSpace=T.SRGBColorSpace;
  return {geometry:g,far:lod,material:new T.MeshStandardMaterial({map,normalMap,roughness:.9,metalness:0})};
}
