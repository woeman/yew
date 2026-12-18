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

a.fit_guards()
duration,fps=20,16
frames=duration*fps
mirror=M.Diagonal((1,-1,1,1))
def leg_pose(f,s,e):
 # Solve the knee in the plane between its two planted endpoints. This
 # keeps the lower legs at their authored length when the pelvis sways.
 th,sh='thigh'+e,'shin'+e
 h,k=a.spec[th][1],a.spec[sh][1]
 ankle=a.spec[sh][2]
 hip=f['hips']@h
 U=axis(ankle-hip);D=(ankle-hip).length
 L1,L2=(h-k).length,(ankle-k).length
 assert D<L1+L2,(D,L1+L2)
 pole=-Y+s*.18*X
 u=(D*D+L1*L1-L2*L2)/(2*D)
 knee=hip+U*u+axis(pole-U*U.dot(pole))*math.sqrt(max(0.,L1*L1-u*u))
 for name,p,q,A0,B0 in [(th,h,k,hip,knee),(sh,k,ankle,knee,ankle)]:
  r=(q-p).rotation_difference(B0-A0).to_matrix().to_4x4()
  f[name]=T(A0)@r@T(-p)
 f['foot'+e]=M.Identity(4);f['toe'+e]=M.Identity(4)
def idle(t):
 t=t%duration
 k=2*pi*t/duration
 wave=2*pi*5*t/duration+.49*sin(2*k)-.22*sin(k)
 breath=.5-.48*cos(wave)+.085*sin(2*wave)
 def passby(start,peak,leave,end):
  return a.ss(start,peak,t)*(1-a.ss(leave,end,t))
 glance=passby(7.76,8.98,10.11,11.74)
 turn=passby(7.95,9.18,10.36,11.98)
 watch=passby(1.36,2.44,3.58,5.59)+passby(14.98,16.53,17.33,18.9)
 # The fingers loosen in succession before taking up the load again.
 def adjust(u):
  return passby(u-.42,u-.02,u+.04,u+.57)-.21*passby(u+.37,u+.63,u+.69,u+1.05)
 grip=adjust(4.5)+adjust(13.5)
 lean=.72*sin(2*k+.45)+.23*sin(3*k-.25)+.08*sin(5*k)
 shift=V((.017*lean,.005*sin(k),-.0055-.002*lean*lean))
 f={key:M.Identity(4) for key in a.spec}
 chest=V((0,0,1.23))
 f['hips']=T(shift)@pivot(Rz(.074+.024*sin(k)-.046*turn)@Ry(.018*lean),V((0,0,.91)))
 for s,e in a.sides:leg_pose(f,s,e)
 twist=.38+.04*sin(k)-.22*turn+.044*watch
 f['spine']=T(shift+.006*Z*breath)@pivot(Rz(.49*twist)@Rx(.021-.019*breath)@Ry(.018*lean),V((0,0,1)))
 rise=.019*breath
 off=shift+V((.007*lean-.011*turn,-.009*breath+.006*turn,rise))
 f['chest']=T(off)@pivot(Rz(twist)@Rx(.036-.052*breath)@Ry(.027*lean-.021*grip),chest)
 neck=a.spec['neck'][1];head=a.spec['head'][1]
 yaw=.746+.097*sin(2*k-.55)+.035*sin(4*k)+.225*watch-1.42*glance
 nod=.054-.032*breath+.024*sin(3*k)+.044*grip+.026*glance-.042*watch+.068*passby(7.6,7.96,8.04,8.8)
 f['neck']=T(f['chest']@neck)@Rz(.48*yaw+.52*twist)@Rx(.43*nod)@T(-neck)
 f['head']=T(f['neck']@head)@Rz(yaw)@Rx(nod)@Ry(.026*sin(k)-.049*glance)@T(-head)
 f['jaw']=f['head']@pivot(Rx(.012+.023*breath+.007*sin(wave-.5)),a.spec['jaw'][1])
 goal=V((.024+.016*sin(2*k)+.011*grip-.015*turn,-.54-.012*breath+.023*turn,1.196+.011*breath+.018*grip-.009*turn))
 q=Rz(-1.14+.048*sin(k)-.053*turn)@Ry(-.082+.023*sin(2*k)+.043*grip)@Rx(.067+.011*cos(wave-.52)-.047*grip)
 for s,e in a.sides:
  upper='upper_arm'+e;lower='forearm'+e;clav='clavicle'+e
  a0,b0=[a.spec[key][1] for key in [upper,lower]]
  sh=f['chest']@a0
  if s==-1:
   sh+=V((-.015,-.039-.006*grip,-.012+.009*grip))
   # Use the authored finger wrap in the right hand. Mirror the wrist
   # offset as well as the digit axes, keeping the grip axis concentric.
   hand='hand.L'
   HQ=q@Rz(.042*grip)@mirror
   c=goal-HQ@a.holdL+.006*grip*(q@Z)
   pole=V((-.63,.15,-1))
  else:
   hand='hand.R'
   c=V((.302,-.144,.956+.011*breath))+shift+V((.003*lean,-.015*turn,.007*turn))
   pole=V((.76,.62,-.4))
   HQ=Rz(-.44+.064*lean)@Ry(1.13+.024*breath)@Rx(.91-.12*turn)@mirror@Rz(pi)
  U=axis(c-sh);D=(c-sh).length
  assert D<A+B,(e,D,t)
  p=axis(pole-U*pole.dot(U));u=(A*A+D*D-B*B)/(2*D)
  b=sh+U*u+p*math.sqrt(max(0,A*A-u*u));normal=axis(p.cross(U))*s
  f[clav]=T(sh)@Rz(twist)@T(-a0)
  for start,end,key,o in [(sh,b,upper,a0),(b,c,lower,b0)]:
   vx=axis(end-start)*s;vz=axis(vx.cross(normal));vy=vz.cross(vx)
   f[key]=T(start)@mat(vx,vy,vz)@T(-o)
  f[hand]=T(c)@HQ@T(-a.spec[hand][1])
 for name,(hand,anc,ax,j,i) in a.digits.items():
  amount=.41+.038*sin(wave-.2*j) if hand.endswith('R') else .009*sin(wave)+(.058+.034*j)*(adjust(4.45+.053*j)+adjust(13.45+.053*j))
  if j==4:amount*=.29
  f[name]=f[a.spec[name][0]]@pivot(a.rot(amount,ax),anc)
 for key in a.spec:
  if key.startswith(('Bow','Yew.','String.')):f[key]=T(goal)@q@T(-a.gb)
 return f
assert len(a.spec)==85 and list(a.spec).index('head')==5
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
for i in range(frames):
 f=idle(i/fps)
 poses.extend([list(f[k].transposed()) for k in keys])
with gzip.open(BASE/'watch.gz','wb',compresslevel=6) as fp:
 fp.write(struct.pack('<4I',base,len(indices),len(keys),frames))
 fp.write(b''.join(verts));fp.write(np.array(indices,dtype='<u4').tobytes());fp.write(np.array(poses,dtype='<f4').tobytes())
print('vertices',base,'triangles',len(indices)//3)
