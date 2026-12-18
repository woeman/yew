"""Yew | Action study, metres. An analytic two-bone solver, coupled string and stave, baked to an FK rig."""
from pathlib import Path
import sys,os,random,time,math
import bpy
from mathutils import Matrix as M,Vector as V,Quaternion
from math import sin,cos,tau,pi,sqrt,exp
BASE=Path(__file__).resolve().parent
os.chdir(BASE)
sys.path.insert(0,str(BASE))
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1));O=V((0,0,0))
def T(v):return M.Translation(V(v))
def rot(d,a):return M.Rotation(d,4,a)
def mat(x,y,z):return M((x,y,z)).transposed().to_4x4()
def Rx(d):return rot(d,'X')
def Ry(d):return rot(d,'Y')
def Rz(d):return rot(d,'Z')
def mix(a,b,t):return a+(b-a)*t
def sat(t):return min(1,max(0,t))
def ss(a,b,t):
 u=sat((t-a)/(b-a));return u*u*(3-2*u)
def seg(a,b,t):return sat((t-a)/(b-a))
def axis(v):return v.normalized()
def pivot(q,p):return T(p)@q@T(-p)
def dye(col,s):return tuple(s*k for k in col)
rnd=random.Random(835)
arm=None
spec={}
rest={}
digits={}
mats={}
def material(name,rough=.65,metal=0):
 if name in mats:return mats[name]
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;shader=n.get('Principled BSDF')
 shader.inputs['Metallic'].default_value=metal;shader.inputs['Roughness'].default_value=rough
 v=n.new('ShaderNodeVertexColor');v.layer_name='Paint';v.location=(-280,275)
 m.node_tree.links.new(v.outputs[0],shader.inputs['Base Color']);mats[name]=m;return m
class Geo:
 def __init__(self):
  self.v=[];self.faces=[];self.c=[];self.w=[];self.uv=[]
 def pt(self,p,c,w,uv=(0.,0.)):
  self.v.append(tuple(p));self.c.append(c);self.w.append(w);self.uv.append(uv);return len(self.v)-1
 def strip(self,a,b,closed=True,rev=False):
  if not a:return
  for j in range(0 if closed else 1,len(b)):
   f=(a[j-1],a[j],b[j],b[j-1]);self.faces.append(f[::-1] if rev else f)
 def tube(self,pts,r,c,w,n=9,aspect=1,ref=None):
  pts=[V(x) for x in pts];a=None;u=ref
  for i,o in enumerate(pts):
   d=axis(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])
   if u==None:u=d.orthogonal()
   v=axis(d.cross(u));u=axis(v.cross(d));R=r[i] if isinstance(r,list) else r
   b=[]
   for j in range(n):
    t=j*tau/n;P=o+R*(cos(t)*u+sin(t)*aspect*v)
    cc=c(i,j,t) if callable(c) else c
    b.append(self.pt(P,cc,w[i] if isinstance(w,list) else w))
   self.strip(a,b)
   if i==0:self.faces.append(tuple(reversed(b)))
   a=b
  self.faces.append(tuple(a))
 def oval(self,o,ex,ey,ez,c,w,n=10,K=6):
  a=[]
  for k in range(K+1):
   u=pi*(k/K-.5)*.993
   b=[self.pt(o+ez*sin(u)+(ex*cos(j*tau/n)+ey*sin(j*tau/n))*cos(u),dye(c,rnd.uniform(.92,1.065)),w) for j in range(n)]
   self.strip(a,b);a=b
 def end(self,name,m,linen=False):
  me=bpy.data.meshes.new(name);me.from_pydata(self.v,[],self.faces);me.update()
  me.polygons.foreach_set('use_smooth',[True]*len(self.faces))
  ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);me.materials.append(m)
  if linen:
   import jack
   uv=me.uv_layers.new(name='Weave');uv.data.foreach_set('uv',[x for l in me.loops for x in self.uv[l.vertex_index]])
   jack.colorize(ob,self.c)
  else:
   attr=me.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
   attr.data.foreach_set('color',[x for c in self.c for x in (*c,1.)]);me.color_attributes.active_color=attr
  groups={}
  for i,val in enumerate(self.w):
   weights=[(val,1)] if isinstance(val,str) else val.items()
   for key,wt in weights:
    if wt>.00001:groups.setdefault((key,round(wt,6)),[]).append(i)
  for (key,wt),indices in groups.items():
   vg=ob.vertex_groups.get(key) or ob.vertex_groups.new(name=key);vg.add(indices,wt,'REPLACE')
  return ob
def bone(key,parent,a,b):
 spec[key]=(parent,V(a),V(b))
def paired(a,b,t):return {a:1-t,b:t}
A=.319;B=.271;S=.195;H=1.425
sides=[(1,'.L'),(-1,'.R')]
def bodybones():
 bone('root',None,O,.13*Y)
 bone('hips','root',(0,0,.897),(0,0,1.01))
 bone('spine','hips',(0,0,1.01),(0,0,1.235))
 bone('chest','spine',(0,0,1.235),(0,0,1.48))
 bone('neck','chest',(0,0,1.48),(0,0,1.53))
 bone('head','neck',(0,0,1.53),(0,0,1.754))
 for s,e in sides:
  a=V((s*.096,0,.90));b=V((s*.161,-.034,.492));c=V((s*.228,0,.094));d=V((s*.28,-.20,.032))
  bone('thigh'+e,'hips',a,b);bone('shin'+e,'thigh'+e,b,c);bone('foot'+e,'shin'+e,c,c.lerp(d,.74));bone('toe'+e,'foot'+e,c.lerp(d,.74),d)
  shoulder=V((s*S,0,H));elbow=shoulder+X*s*A;wrist=elbow+X*s*B
  bone('clavicle'+e,'chest',(s*.032,0,1.422),shoulder)
  bone('upper_arm'+e,'clavicle'+e,shoulder,elbow);bone('forearm'+e,'upper_arm'+e,elbow,wrist)
  bone('hand'+e,'forearm'+e,wrist,wrist+X*s*.08)
def sleeve(s,e):
 import jack
 ukey='upper_arm'+e;fkey='forearm'+e
 def world(u,y,z):return V((s*(S+u),s*y,H+z))
 def weights(u):
  if u<0:return paired('clavicle'+e,ukey,ss(-.063,0,u))
  return paired(ukey,fkey,ss(A-.052,A+.055,u))
 def fabric(knots,start,end,count,m,n,desc):
  geo=Geo();prev=[];j=0;NN=n*6
  for i in range(count+1):
   u=mix(start,end,i/count)
   while u>knots[j+1][0] and j<len(knots)-2:j+=1
   a,b=knots[j:j+2];rad=mix(a[1],b[1],seg(a[0],b[0],u));row=[]
   for k in range(NN+1):
    ang=k*tau/NN
    seam=((cos(ang*n+sin(u*23)*.27+sin(ang*4-u*23)*.3)+1)*.5)**3.5
    rip=sin(91*u+2.6*sin(ang*2+u*11)+.48*sin(ang*5))+.48*sin(157*u+sin(ang*2+1)*2.3)
    r=rad+(.0023+.0025*ss(.22,.30,u))*rip+.0024*sin(ang*3+u*14)+.0014*sin(ang*7+u*37)-seam*.005
    if i==0 or i==count:r-=.002
    fray=.006*sin(4*ang+u*2)+.002*sin(ang*23)+rnd.uniform(-.004,.004) if i==count else 0
    shade=(.96+.06*rip-.26*seam+.05*cos(ang*3+u*17))*rnd.uniform(.88,1.09)
    if i==count or i==0:shade*=.64
    row.append(geo.pt(world(u+fray,r*cos(ang),r*sin(ang)*1.09),shade,weights(u),(.84*k/NN,(u-start)*2)))
   geo.strip(prev,row,False);prev=row
  geo.faces.append(tuple(prev[:-1]))
  geo.end(desc+e,m,True)
 fabric([(-.062,.035),(-.041,.068),(.0,.087),(.055,.088),(.105,.079),(.170,.073),(.186,.076),(.198,.071)],-.062,.198,26,jack.linen(),12,'Padded shoulder')
 fabric([(.092,.054),(.2,.062),(.26,.058),(.302,.055),(.323,.059),(.352,.055),(.405,.057),(.452,.047),(.495,.046),(.548,.036),(.573,.037),(.589,.032)],.092,.589,58,jack.linen(),11,'Creased sleeve')
 # Arm guard with rolled edges, two thong bindings and studs
 g=Geo();hide=(.105,.045,.018);l=.433 if s==1 else .52
 def guard(u):return .039+.0155*sat((.58-u)/.142)
 ts=[l,l+.004,l+.009,.557,.574,.579];ts=sorted(ts)
 g.tube([world(x,0,0) for x in ts],[guard(x)+(.002 if i in (1,len(ts)-2) else 0) for i,x in enumerate(ts)],lambda i,j,t:dye(hide,(1.04+.13*cos(t*8)+rnd.uniform(-.23,.18))*(1.4 if i in (0,len(ts)-1) else .9)),fkey,20,1.06,Y)
 for q in (l+.014,.562):
  g.tube([world(q+d,0,0) for d in (-.006,-.004,.004,.006)],[guard(q)+d for d in (.001,.004,.004,.001)],(.044,.021,.012),fkey,20,1.06,Y)
  for sign in (-1,1):g.oval(world(q,sign*(guard(q)+.003),.004),.0035*X,.0035*Y,.0035*Z,(.31,.156,.062),fkey,7,4)
 g.end('Bracer'+e,material('Oil-tanned bracer',.49))
# Relative to the centre of grip and to the arrow nock, respectively
holdL=V((.082,-.013,0));holdR=V((.102,.032,-.019))
def hand(s,e):
 key='hand'+e
 wrist=spec[key][1];F=T(wrist)@Rz(0 if s==1 else pi)
 org=holdL if s==1 else holdR
 def pt(x,y,z):return F@(V((x,y,z))+org)
 g=Geo();skin=(.285,.134,.074);dark=(.16,.063,.032)
 palm=[(-.107,.015,-.001,.026,.031),(-.079,.017,-.002,.027,.034),(-.049,.024,0,.023,.042),(-.018,.026,.001,.018,.043),(-.002,.022,.002,.015,.038)] if s==1 else [(-.124,-.032,.017,.023,.029),(-.097,-.032,.017,.025,.031),(-.072,-.029,.018,.023,.039),(-.043,-.024,.019,.017,.043),(-.032,-.021,.018,.01,.037)]
 prev=[]
 for i,(x,y,z,w,h) in enumerate(palm):
  row=[]
  for j in range(16):
   a=j*tau/16;row.append(g.pt(pt(x,y+w*math.copysign(abs(cos(a))**.76,cos(a)),z+h*math.copysign(abs(sin(a))**.8,sin(a))),dye(skin,rnd.uniform(.82,1.04)),key))
  g.strip(prev,row);prev=row
 g.faces.append(tuple(prev))
 for finger in range(5):
  fname=['index','middle','ring','little','thumb'][finger]
  scale=[1,1.02,.95,.84,1.19][finger]
  if s==1:
   z=.033-.021*finger
   pts=[(-.018,.025,z),(.012,.021,z),(.024,-.005,z-.003),(.007,-.021,z-.004),(-.009,-.019,z-.006)]
   if finger==4:pts=[(-.06,.007,.004),(-.039,-.012,.016),(-.022,-.027,.023),(-.006,-.031,.018),(.004,-.029,.005)]
  else:
   z=[.014,-.014,-.035,-.053,0][finger]
   pts=[(-.055,-.024,z),(-.031,-.017,z),(.002,-.011,z),(.011,.003,z),(-.003,.011,z)]
   if finger==3:pts=[(-.056,-.023,-.015),(-.04,-.021,-.023),(-.027,-.012,-.03),(-.029,.003,-.025),(-.045,.002,-.015)]
   if finger==4:pts=[(-.089,-.022,.034),(-.066,-.012,.045),(-.046,.001,.04),(-.034,.004,.025),(-.03,.003,.015)]
  paths=[pt(*x) for x in pts];last=key;keys=[]
  for i in range(3):
   name=f'{fname}.{i+1:02}'+e;bone(name,last,paths[i+1],paths[i+2]);last=name;keys.append(name)
   pivotaxis=-Z
   if finger==4:pivotaxis=Y
   digits[name]=(key,paths[i+1],pivotaxis,finger,i)
  radii=[.013,.0116,.0099,.0087,.0073];ks=[key,*keys,keys[-1]]
  for i,p in enumerate(paths):
   r=radii[i]*scale;g.oval(p,r*X,r*Y,r*Z,dye(skin,1.04 if i==1 else .99),ks[i],9,6)
   if i<4:
    q=paths[i+1];g.tube([p,p.lerp(q,.42),q],[r,r*.945,radii[i+1]*scale],lambda i,j,t:dye(skin,rnd.uniform(.85,1.04)),ks[i],9)
  if finger<4:
   p=paths[1];q=paths[0]
   g.tube([q,p],[.003,.002],dye(skin,.98),key,5)
 g.end('Bow hand' if s==1 else 'String hand',material('Cold skin',.63))
# Symmetric flexible limbs with a short stiff handle. The string length is
# conserved as the nocking point is drawn away from the grip.
N=14;L=.924;STEP=L/N;ZNOCK=.054;BRACE=.166
def profile(a):
 # integrating the local changes of direction conserves the stave length
 ang=[a*max(0,(i-.58)/(N-1.2))**1.12 for i in range(N)]
 return ang,STEP*sum(sin(t) for t in ang),STEP*sum(cos(t) for t in ang)
def bend(d):
 lo,hi=.05,1.94
 for _ in range(19):
  q=(lo+hi)/2
  aa,dx,h=profile(q)
  if (dx < d if d==BRACE else h*h+(d-dx)**2>clen**2):lo=q
  else:hi=q
 return aa,h
initial,clen=bend(BRACE)
gb=V((S+A+B,0,H))+holdL
nb=gb-X*BRACE+Z*ZNOCK
def bowpoints(angles,sign):
 pts=[V((0,0,0))]
 for a in angles:pts.append(pts[-1]+STEP*V((-sin(a),0,sign*cos(a))))
 return pts
def archery():
 bone('Bow','hand.L',gb,gb+Z*.055)
 bone('Arrow','root',nb,nb+X*.88)
 wood=Geo();bindings=Geo();line=Geo()
 for sign,lbl in [(1,'top'),(-1,'foot')]:
  pts=bowpoints(initial,sign);keys=[]
  for i in range(N):
   k=f'Yew.{lbl}.{i:02}';bone(k,keys[-1] if keys else 'Bow',gb+pts[i],gb+pts[i+1]);keys.append(k)
  prev=None
  for j in range(N*4+1):
   i=min(j//4,N-1);u=j/4-i;g=j/(N*4)
   center=gb+pts[i].lerp(pts[i+1],u);a=mix(initial[i],initial[min(i+1,N-1)],u)
   r=.0158-.0091*g**1.23+.0006*sin(g*6)
   row=[];wt=paired(keys[i],keys[i+1],ss(.65,1,u)) if i<N-1 else keys[i]
   for h in range(18):
    t=h*tau/18;co=cos(t)
    p=center+r*(V((cos(a),0,sign*sin(a)))*co+Y*sin(t)*1.12)
    col=(.55,.31,.119) if co>.61 else (.281,.105,.036)
    color=dye(col,rnd.uniform(.91,1.11)*(1+.165*cos(11*t+1.6*sin(g*4))))
    row.append(wood.pt(p,color,wt))
   wood.strip(prev,row,rev=sign==-1);prev=row
  end=gb+pts[-1];d=axis(pts[-1]-pts[-2]);horn=(.121,.076,.044)
  bindings.tube([end+d*r for r in [-.027,-.023,-.006,.0,.007,.021,.031]],[.0075,.009,.008,.006,.008,.005,.0014],horn,keys[-1],12)
  for i in range(5):bindings.tube([end+d*r for r in [-.032+i*.002,-.031+i*.002]],[.00845,.00845],(.44,.297,.144),keys[-1],10)
  name='String.'+lbl;bone(name,'Bow',nb,end)
  line.tube([nb,end],.00158,(.28,.182,.089),name,7)
  line.tube([nb,nb.lerp(end,.087)],.00215,(.048,.021,.014),name,7)
 for j in range(22):
  z=-.059+j*.005
  bindings.tube([gb+(z+d)*Z for d in [-.003,-.002,.002,.003]],[.018,.0194,.0194,.018],dye((.066,.026,.012),rnd.uniform(.72,1.29)),'Bow',14,1.02)
 for val in [-.063,.049]:
  bindings.tube([gb+(val+d)*Z for d in [-.002,.002]],.019,(.325,.194,.07),'Bow',16)
 wood.end('English yew • heartwood and sapwood',material('Yew stave',.4));bindings.end('Horn nocks and hide grip',material('Waxed leather',.48))
 line.end('Waxed bowstring',material('Flax',.63))
 shaft=Geo()
 shaft.tube([nb+d*X for d in (-.005,0,.017,.035,.68,.815,.84)],[.004,.0058,.005,.005,.0063,.006,.005],(.38,.19,.073),'Arrow',10)
 for i in [.02,.046,.145,.15,.815]:
  shaft.tube([nb+d*X for d in (i-.003,i+.002)],.0066,(.12,.049,.025),'Arrow',9)
 for j in range(3):
  vert=Ry(0)@Rx(j*tau/3+.12)@Z;perp=X.cross(vert)
  for i in range(28):
   h=1-i/28;p=nb+X*(.044+i*.0036)
   shaft.tube([p+.004*vert,p+.006*X+vert*(.007+h*.018)],[.00236,.00194],dye((.81,.68,.495),rnd.uniform(.64,1)),'Arrow',4,.33,X)
 shaft.end('Goose-feathered ash arrow',material('Ash and feathers',.61))
 metal=Geo();metal.tube([nb+X*v for v in [.821,.841,.849,.886]],[.0073,.0078,.012,.00035],(.13,.115,.102),'Arrow',4)
 metal.end('Forged bodkin point',material('Forged iron',.32,.83))
def rig():
 global arm
 bpy.ops.object.select_all(action='DESELECT')
 ar=bpy.data.armatures.new('Yew • longbowman');arm=bpy.data.objects.new('Archer',ar);bpy.context.collection.objects.link(arm);bpy.context.view_layer.objects.active=arm;arm.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 for k,(pa,a,b) in spec.items():
  eb=ar.edit_bones.new(k);eb.head=a;eb.tail=b
  if pa:eb.parent=ar.edit_bones[pa]
 bpy.ops.object.mode_set(mode='OBJECT')
 ar.display_type='STICK';arm.show_in_front=False
 for k,b in ar.bones.items():rest[k]=b.matrix_local.copy()
 sets={k:ar.collections.new(k) for k in ('Body','Hands','Bow and arrow')}
 for key,(parent,a,b) in spec.items():
  sets['Hands' if key in digits else ('Bow and arrow' if key.startswith(('Bow','String','Yew','Arrow')) else 'Body')].assign(ar.bones[key])
 for ob in list(bpy.context.scene.objects):
  if ob.type!='MESH':continue
  assert len(ob.vertex_groups)>0,ob.name
  assert all(g.name in spec for g in ob.vertex_groups),ob.name+str([g.name for g in ob.vertex_groups])
  ob.parent=arm;mod=ob.modifiers.new('Skeletal deformation','ARMATURE');mod.object=arm
  for m in ob.data.materials:
   if m:m.use_backface_culling=False
 return arm
# pose time in seconds, shot at t=5.625
SHOT=5.625
def solve(t):
 f={key:M.Identity(4) for key in spec}
 dt=t-SHOT;lift=ss(2.55,4.36,t);pull=ss(3.26,5.01,t);hold=ss(4.75,5.55,t);fall=ss(.39,1.72,dt)
 breath=(.5-.5*cos(2*pi*t/2.76))*(1-ss(2.76,4.76,t))+.47*lift-.41*ss(.17,.91,dt)+.12*sin(4*t-.4)
 attach=1-ss(.0,.013,dt)
 twist=.33-.33*pull+.065*fall
 sway=.014*sin(2.3*t)
 f['hips']=pivot(Rz(twist*.2),V((0,0,.90)))
 f['spine']=T(Z*(.004*breath))@pivot(Rz(twist*.47)@Rx(.028-.016*breath),V((0,0,1.01)))
 f['chest']=T(V((-.014*pull+.006*fall,-.006*breath,.014*breath)))@pivot(Rz(twist)@Ry(-.019*pull)@Rx(.035-.035*breath),V((0,0,1.24)))
 neck=spec['neck'][1];hp=spec['head'][1]
 aim=.97+.53*ss(1.42,3.58,t)+.022*sin(2*t)-.08*fall
 nod=-.165+.16*ss(1.6,3.07,t)+.018*breath-.014*pull-.029*fall
 f['neck']=T(f['chest']@neck)@Rz(aim*.47)@Rx(-nod*.46)@T(-neck)
 f['head']=T(f['neck']@hp)@Rz(aim)@Rx(-nod)@Ry(.085*pull-.036*fall)@T(-hp)
 if 'jaw' in f:f['jaw']=f['head']@pivot(Rx(.007+.025*breath+.019*ss(.03,.2,dt)-.012*fall),spec['jaw'][1])
 # Bow arm pushes through the draw. Keep the wrist and leather grip aligned.
 liftP=V((.387,-.47,1.025)).lerp(V((.585,-.377,1.474)),lift)
 goal=liftP.lerp(V((.819,-.149,1.534)),pull)+V((-.084,-.106,-.273))*fall
 recoil=0 if dt<0 else sin(dt*42)*exp(-dt*11)
 goal+=V((.014*recoil,-.008*breath,.022*breath+.008*recoil-.007*hold))
 yaw=-.337+.337*pull-.16*fall
 pitch=.26*(1-lift)-.013*pull+.315*fall+(0 if dt<0 else .031*ss(.02,.16,dt))
 q=Rz(yaw)@Ry(pitch)@Rx(-.135+.095*pull+.031*recoil)
 W=goal-q@holdL
 sh=f['chest']@spec['upper_arm.L'][1]+V((.007*pull,-.015,.005))
 if (W-sh).length>A+B-.005:W=sh+axis(W-sh)*(A+B-.005);goal=W+q@holdL
 dist=.183+.097*lift+.512*pull+.016*hold
 launchTime=.034
 if dt>=0:
  dist=BRACE+(.808-BRACE)*cos(min(1,dt/launchTime)*pi*.5) if dt<launchTime else BRACE-.032*sin((dt-launchTime)*155)*exp(-28*(dt-launchTime))
 nock=goal+q@V((-dist,0,ZNOCK))
 # The fingers open before the recoil of the hand, which slides past the jaw.
 hr=nock if dt<0 else V((.011,-.156,1.59))+V((-.168,-.057,.018))*ss(0,.19,dt)+V((-.062,-.145,-.45))*ss(.28,1.67,dt)
 qr=Rz(-.17+.17*pull+.25*ss(0,.26,dt))@Ry(.34*(1-lift)+.045*pull-.3*fall)@Rx(.114*(1-lift)+.2*ss(.035,.23,dt))
 for s,e in sides:
  upper='upper_arm'+e;lower='forearm'+e;handkey='hand'+e;clav='clavicle'+e
  a0=spec[upper][1];b0=spec[lower][1];c0=spec[handkey][1]
  if s==1:
   a=sh;c=W;pole=V((-.25,.62,-1.0));HQ=q
  else:
   a=f['chest']@a0+V((.024*(1-pull),-.046*(1-pull)+.014*pull,.011*pull))
   c=hr-qr@holdR;pole=V((-.65,-.24,-1.0)).lerp(V((-1,-.18,.21)),ss(2.75,4.94,t)).lerp(V((-.85,.55,-.68)),ss(.24,1.48,dt));HQ=qr@Rz(pi)
  armv=c-a;D=armv.length
  if D>A+B+.002:print('IK reach',round(t,3),e,round(D,4))
  U=axis(armv);D=min(D,A+B-.003);p=axis(pole-U*pole.dot(U));u=(A*A+D*D-B*B)/(2*D)
  b=a+U*u+p*sqrt(max(0,A*A-u*u))
  # A common plane normal keeps the elbow seam stable through flexion.
  normal=axis(p.cross(U))*s
  f[clav]=T(a)@Rz(twist)@T(-a0)
  for start,end,key,o,L0 in [(a,b,upper,a0,A),(b,c,lower,b0,B)]:
   vx=axis(end-start)*s
   vz=axis(vx.cross(normal));vy=vz.cross(vx)
   f[key]=T(start)@mat(vx*(end-start).length/L0,vy,vz)@T(-o)
  f[handkey]=T(c)@HQ@T(-c0)
 for k,(handkey,anchor,ax,j,i) in digits.items():
  amount=(1-attach)*(.66 if i else .28)*(1-.59*ss(.28,1.15,dt)) if handkey.endswith('R') else .039*sin(t*2)*(.95-pull)
  if j==4:amount*=.24
  f[k]=f[spec[k][0]]@pivot(rot(amount,ax),anchor)
 f['Bow']=T(goal)@q@T(-gb)
 # At brace and at full draw both tips are computed from a single constrained profile.
 ang,h=bend(dist) if dist>BRACE+.000005 else (initial,clen)
 for s,lab in [(1,'top'),(-1,'foot')]:
  pts=bowpoints(ang,s);old=bowpoints(initial,s)
  for i in range(N):
   k=f'Yew.{lab}.{i:02}'
   f[k]=T(goal+q@pts[i])@q@Ry(-s*(ang[i]-initial[i]))@T(-(gb+old[i]))
  k='String.'+lab;end=goal+q@pts[-1];v=end-nock
  straight=axis(v);across=axis((q@Y).cross(straight));cross=straight.cross(across)
  size=v.length/(spec[k][2]-spec[k][1]).length
  # directly compute the delta from the original string direction
  base=axis(spec[k][2]-nb);ref=mat(axis(Y.cross(base)),Y,base)
  f[k]=T(nock)@mat(across,cross,straight*size)@ref.inverted()@T(-nb)
 aq=q@Rz(-math.atan2(.023,max(.18,dist)) if dt<0 else -.0285)
 pos=nock
 if dt>launchTime:
  fire=solve_launch()
  flight=min(.235,dt-launchTime);pos=fire[0]+fire[1]@X*(29.6*flight)-Z*4.905*flight*flight
  aq=fire[1]@Ry(.33*flight)@Rx(10*flight)
 scale=1.0-.9999*ss(.213,.255,dt)
 if dt>.255:pos=pos.lerp(V((0,0,1.1)),ss(.255,.3,dt))
 f['Arrow']=T(pos)@aq@M.Scale(scale,4)@T(-nb)
 return f
launch=None
def solve_launch():
 global launch
 if launch is None:
  g=solve(SHOT+.033999)['Arrow'];launch=(g@nb,g.to_quaternion().to_matrix().to_4x4())
 return launch
def fit_guards():
 # Final costume fit. Constrain the sleeve under each continuous hide guard,
 # preserving loose folds up to the rolled edge and just beyond the cuff.
 for side,start in [('.L',.433),('.R',.520)]:
  sleeve=bpy.data.objects['Creased sleeve'+side].data
  for v in sleeve.vertices:
   u=abs(v.co.x)-S
   fade=ss(start-.012,start+.002,u)*(1-ss(.575,.586,u))
   radius=.039+.0155*sat((.58-u)/.142)
   dv=v.co.z-H
   actual=math.hypot(v.co.y,dv/1.06)
   scale=1-fade*(1-min(1,(radius-.003)/max(.0001,actual)))
   v.co.y*=scale
   v.co.z=H+dv*scale
  sleeve.update()
def build():
 import head,leather,jack
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bodybones();bone('jaw','head',(0,.006,1.624),(0,-.087,1.572))
 jack.build();leather.build();head.build()
 for s,e in sides:
  sleeve(s,e);hand(s,e)
 archery();rig()
 print('RIG',len(spec),'BONES',sum(len(x.data.loop_triangles) for x in bpy.context.scene.objects if x.type=='MESH'),'TRIANGLES',flush=True)
last={}
def pose(t,frame=None):
 f=solve(t)
 for key,(parent,a,b) in spec.items():
  p=arm.pose.bones[key];q=rest[key]
  m=q.inverted()@(f[parent].inverted() if parent else M.Identity(4))@f[key]@q
  if parent is None:m=M.Identity(4)
  loc,r,scale=m.decompose()
  if key in last and r.dot(last[key])<0:r.negate()
  last[key]=r.copy()
  p.rotation_mode='QUATERNION';p.rotation_quaternion=r
  p.location=loc;p.scale=scale
  if frame!=None:
   for field in ('location','rotation_quaternion','scale'):
    p.keyframe_insert(data_path=field,frame=frame,group=key)
 bpy.context.view_layer.update()
def link(x):bpy.context.collection.objects.link(x);return x
def studio(n=4,w=960,aspect=16/9,denoise=False):
 sc=bpy.context.scene; sc.render.engine='CYCLES';sc.cycles.samples=n;sc.cycles.max_bounces=1
 sc.cycles.use_denoising=denoise;sc.cycles.use_adaptive_sampling=False;sc.render.use_persistent_data=True
 sc.render.resolution_percentage=100;sc.render.resolution_x=w;sc.render.resolution_y=round(w/aspect)
 sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=97
 sc.world=bpy.data.worlds.new('Agincourt • Pewter dawn');sc.world.color=(.255,.275,.322)
 sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast'
 for pt,energy,col,size in [((2.4,-3.1,4.4),268,(1,.86,.7),2.8),((.6,2.7,3.25),468,(.77,.856,1),1.45),((-3,-.7,3.65),161,(.80,.86,1.),2.)]:
  lamp=bpy.data.lights.new('Soft box','AREA');ob=link(bpy.data.objects.new('Cloud gap',lamp));ob.location=pt;ob.rotation_euler=(V((0,0,1.24))-V(pt)).to_track_quat('-Z','Y').to_euler()
  lamp.energy=energy;lamp.color=col;lamp.size=size;lamp.shape='DISK'
 cd=bpy.data.cameras.new('Portrait lens');cam=link(bpy.data.objects.new('Review camera',cd));sc.camera=cam
def camera(eye,focus,width):
 sc=bpy.context.scene;c=sc.camera;c.location=eye;delta=V(focus)-V(eye)
 c.rotation_euler=delta.to_track_quat('-Z','Y').to_euler();c.data.lens=36*delta.length/width
def snap(name):
 sc=bpy.context.scene;sc.render.filepath=str(BASE/name)
 T0=time.monotonic()
 bpy.ops.render.render(write_still=True)
 print('SHOT',name,round(time.monotonic()-T0,3),flush=True)
if __name__=='__main__':
 build();studio(4,960)
 for i,t in enumerate((4.98,0.,3.65,5.83,7.1,4.98)):
  pose(t);camera((1.20,-3.8,1.78) if i!=5 else (2.78,-2.3,1.81),(.18,-.09,1.25) if i!=5 else (.26,-.1,1.54),2.05 if i!=5 else 1.33)
  snap('proof%d.jpg'%i)
