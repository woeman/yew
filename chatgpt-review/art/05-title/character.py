"""Bake a quiet title pose from the 04 rig. Compact, interleaved WebGL skin."""
import sys,math,bpy,struct,numpy as np,gzip
from pathlib import Path
BASE=Path(__file__).resolve().parent
source=BASE.parent/'04-longbowman'
if not source.exists():source=BASE.parent/'b04'
sys.path.insert(0,str(source))
import archer as a
from archer import X,Y,Z,V,T,M,axis,mat,pivot,cos,sin,pi,Rz,Ry,Rx,A,B
a.build()
# A relaxed stance. Sight down the line with the bow resting upright in his left hand.
def idle(t):
 k=2*pi*t/8
 breath=.5-.49*cos(3*k+.29*sin(k))+.08*sin(k)
 f=a.solve(.41)
 chest=V((0,0,1.23))
 f['hips']=pivot(Rz(.074+.018*sin(k)),V((0,0,.91)))
 f['spine']=T(.004*Z*breath)@pivot(Rz(.19+.034*sin(k))@Rx(.018),V((0,0,1)))
 f['chest']=T(Z*.016*breath-X*.008*sin(k))@pivot(Rz(.38+.035*sin(k))@Rx(.034-.038*breath),chest)
 neck=a.spec['neck'][1];head=a.spec['head'][1]
 f['neck']=T(f['chest']@neck)@Rz(.71+.08*sin(k))@T(-neck)
 f['head']=T(f['neck']@head)@Rz(.642+.12*sin(k-.55)+.045*sin(k*2))@Rx(.066-.046*breath+.021*sin(2*k))@Ry(.028*sin(k))@T(-head)
 f['jaw']=f['head']@pivot(Rx(.015+.024*breath),a.spec['jaw'][1])
 goal=V((.023,-.544,1.198+.011*breath))+.009*X*cos(k)
 q=Rz(-1.14+.04*sin(k))@Ry(-.082+.025*sin(2*k))@Rx(.068+.012*cos(3*k))
 for s,e in a.sides:
  upper='upper_arm'+e;lower='forearm'+e;hand='hand'+e;clav='clavicle'+e
  a0,b0,c0=[a.spec[key][1] for key in [upper,lower,hand]]
  sh=f['chest']@a0
  if s==-1:
   sh+=V((-.015,-.039,-.012));c=goal-q@a.holdL;pole=V((-.63,.15,-1));HQ=q
  else:
   c=V((.294,-.158,.973+.007*breath));pole=V((.76,.62,-.4));HQ=Rz(-.44)@Ry(1.06)
  U=axis(c-sh);D=(c-sh).length
  assert D<A+B,(e,D)
  p=axis(pole-U*pole.dot(U));u=(A*A+D*D-B*B)/(2*D)
  b=sh+U*u+p*math.sqrt(max(0,A*A-u*u));normal=axis(p.cross(U))*s
  f[clav]=T(sh)@Rz(.38)@T(-a0)
  for start,end,key,o in [(sh,b,upper,a0),(b,c,lower,b0)]:
   vx=axis(end-start)*s;vz=axis(vx.cross(normal));vy=vz.cross(vx)
   f[key]=T(start)@mat(vx,vy,vz)@T(-o)
  hand='hand.L' if s==-1 else 'hand.R'
  # Reuse the curled grip mesh on the right wrist in this carrying pose.
  f[hand]=T(c)@HQ@(M.Diagonal((1,-1,1,1)) if s==-1 else Rz(pi))@T(-a.spec[hand][1])
 for name,(hand,anc,ax,j,i) in a.digits.items():
  amount=.32 if hand.endswith('R') else .014*sin(k*3)
  if j==4:amount*=.32
  f[name]=f[a.spec[name][0]]@pivot(a.rot(amount,ax),anc)
 for key in a.spec:
  if key.startswith(('Bow','Yew.','String.')):f[key]=T(goal)@q@T(-a.gb)
 return f
keys=list(a.spec);verts=[];indices=[];base=0
for ob in bpy.context.scene.objects:
 if ob.type!='MESH' or ob.vertex_groups.get('Arrow'):continue
 me=ob.data;n=len(me.vertices);mat0=me.materials[0]
 m=mat0.name;kind=0
 if 'linen' in m:kind=1
 if 'wool' in m:kind=2
 if mat0.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value>.45 or 'beads' in m:kind=3
 if 'Yew' in m or 'Waxed' in m:kind=4
 col=me.color_attributes.active_color or me.color_attributes[0];assert col.domain=='POINT'
 rgb=np.zeros(n*4,np.float32);col.data.foreach_get('color',rgb)
 rgb=rgb.reshape(n,4)[:,:3].copy()
 if kind in (1,2):rgb*=np.array(mat0.diffuse_color[:3])
 rgb=np.round(np.power(np.clip(rgb,0,1),1/2.2)*255).astype('uint8')
 ids=[keys.index(g.name) for g in ob.vertex_groups]
 print(ob.name,n,kind,flush=True)
 for v,c in zip(me.vertices,rgb):
  w=sorted([(g.weight,ids[g.group]) for g in v.groups],reverse=True)
  if len(w)==1:w.append((0,0))
  alpha=round(255*w[0][0]/(w[0][0]+w[1][0]))
  verts.append(struct.pack('<3h3b4B3B',*(round(x*12500) for x in v.co),*(round(x*127) for x in v.normal),*c,kind,w[0][1],w[1][1],alpha))
 for face in me.loop_triangles:indices.extend(base+x for x in face.vertices)
 base+=n
poses=[]
for i in range(128):
 f=idle(i/16)
 poses.extend([list(f[k].transposed()) for k in keys])
with gzip.open(BASE/'watch.gz','wb',compresslevel=6) as fp:
 fp.write(struct.pack('<4I',base,len(indices),len(keys),128))
 fp.write(b''.join(verts));fp.write(np.array(indices,dtype='<u4').tobytes());fp.write(np.array(poses,dtype='<f4').tobytes())
print('vertices',base,'triangles',len(indices)//3)
