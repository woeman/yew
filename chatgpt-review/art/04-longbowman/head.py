"""Yew / Archer • head study. Millimetre sculpt in local coordinates above 1.5m."""
import bpy
from math import sin,cos,pi,exp,sqrt,atan2,tau
from mathutils import Vector as V
from random import Random
R=Random(47837)
r=R.random
def sat(v):return min(max(v,0.),1.)
def mix(a,b,t):
 t=sat(t);return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def sc(c,s):return tuple(i*s for i in c)
def G(x):return exp(-x*x) if abs(x)<3.7 else 0.
def interp(t,ks):
 if t<=ks[0][0]:return ks[0][1:]
 if t>=ks[-1][0]:return ks[-1][1:]
 for i,(a,b) in enumerate(zip(ks,ks[1:])):
  if t<=b[0]:
   p=ks[max(0,i-1)];q=ks[min(len(ks)-1,i+2)]
   u=(t-a[0])/(b[0]-a[0]);s=(b[0]-a[0])
   return tuple((1-u)**2*(1+2*u)*x+u*u*(3-2*u)*y+u*(1-u)*s*((1-u)*(y-a0)/(b[0]-p[0])-u*(b0-x)/(q[0]-a[0])) for a0,x,y,b0 in zip(p[1:],a[1:],b[1:],q[1:]))
class Part:
 def __init__(self,name,rough=.67,metal=0):
  self.name=name;self.rough=rough;self.metal=metal;self.v=[];self.f=[];self.c=[]
 def p(self,p,c):
  self.v.append(tuple(p));self.c.append((*[max(0.,a/255)**2.2 for a in c],1.));return len(self.v)-1
 def link(self,a,b,close=True,flip=False):
  if not a:return
  for i in range(0 if close else 1,len(a)):
   f=(a[i-1],a[i],b[i],b[i-1])
   self.f.append(f[::-1] if flip else f)
 def ball(self,o,radii,c,n=7,m=5):
  ox,oy,oz=o; rx,ry,rz=radii; row=[]
  for j in range(m+1):
   t=(j/m-.5)*pi*.986
   now=[self.p((ox+rx*cos(t)*sin(i*tau/n),oy-ry*cos(t)*cos(i*tau/n),oz+rz*sin(t)),c) for i in range(n)]
   self.link(row,now);row=now
 def tube(self,ps,rs,c,n=5):
  ps=[V(p) for p in ps];prev=[]; a=None
  for i,p in enumerate(ps):
   t=(ps[min(i+1,len(ps)-1)]-ps[max(i-1,0)]).normalized()
   if a is None:a=t.orthogonal().normalized()
   b=t.cross(a).normalized();a=b.cross(t).normalized()
   now=[self.p(p+rs[i]*(a*cos(tau*j/n)+b*sin(tau*j/n)),c) for j in range(n)]
   self.link(prev,now);prev=now
 def finish(self):
  me=bpy.data.meshes.new(self.name)
  me.from_pydata([(x*.001,y*.001,1.5+z*.001) for x,y,z in self.v],[],self.f);me.update()
  c=me.color_attributes.new(name='HeadPaint',type='FLOAT_COLOR',domain='POINT')
  c.data.foreach_set('color',[v for co in self.c for v in co])
  me.color_attributes.active_color=c
  me.polygons.foreach_set('use_smooth',[True]*len(self.f))
  ob=bpy.data.objects.new(self.name,me);bpy.context.collection.objects.link(ob)
  group=ob.vertex_groups.new(name='head')
  if self.name.endswith('Neck'):
   neck=ob.vertex_groups.new(name='neck')
   for i,(_,y,z) in enumerate(self.v):
    w=sat((z+8)/70)
    if w:group.add([i],w,'REPLACE')
    if w<1:neck.add([i],1-w,'REPLACE')
  elif self.name.endswith(('hair','face')):
   jaw=ob.vertex_groups.new(name='jaw')
   grp={}
   for i,(x,y,z) in enumerate(self.v):
    # jaw follows chin and lower lip, fading across masseter to cheekbone.
    t=sat((abs(x)-20)/33)
    w=sat((111-.13*abs(x)+19*t-z)/(10+30*t))*sat((-y+10)/41)
    grp.setdefault(round(w*60),[]).append(i)
   for j,indices in grp.items():
    if j>0:jaw.add(indices,j/60.,'REPLACE')
    if j<60:group.add(indices,1-j/60.,'REPLACE')
  else:group.add(list(range(len(self.v))),1.,'REPLACE')
  mat=bpy.data.materials.new(self.name);mat.use_nodes=True
  nodes=mat.node_tree.nodes;bs=nodes.get('Principled BSDF')
  vc=nodes.new('ShaderNodeVertexColor');vc.layer_name='HeadPaint';vc.location=(-260,130)
  mat.node_tree.links.new(vc.outputs['Color'],bs.inputs['Base Color'])
  bs.inputs['Roughness'].default_value=self.rough;bs.inputs['Metallic'].default_value=self.metal
  # Generated coordinates maintain the grain through armature deformation.
  if self.name.endswith(('iron','rivets','face')):
   iron=self.metal>.6
   n=nodes.new('ShaderNodeTexNoise');n.location=(-550,-215)
   n.inputs['Scale'].default_value=58 if iron else 102
   n.inputs['Detail'].default_value=2.7
   n.inputs['Roughness'].default_value=.63
   b=nodes.new('ShaderNodeBump');b.location=(-245,-290)
   b.inputs['Strength'].default_value=.36 if iron else .28
   b.inputs['Distance'].default_value=.00081 if iron else .00036
   mat.node_tree.links.new(n.outputs['Fac'],b.inputs['Height'])
   mat.node_tree.links.new(b.outputs['Normal'],bs.inputs['Normal'])
  me.materials.append(mat)
  return ob
profile=[(49,5,-79,-68),(52,18,-91,-49),(57,30,-99,-27),(64,39,-101,1),(75,51,-98,27),(87,60,-95,47),(106,65,-94,68),(124,67,-92,83),(145,71,-89,93),(166,76,-88,100),(187,78,-91,103),(210,79,-91,100),(240,75,-83,96),(265,60,-70,81),(280,20,-31,47),(282,1,6,8)]
def face(x,z,pr=None):
 a=abs(x);w,lo,hi=pr or interp(z,profile)
 y=(lo+hi)*.5-(hi-lo)*.5*max(0,1-(a/w)**2.37)**.51
 eye=abs(a-32)
 c=(163,109,79)
 def g(a,b):return G(a)*G(b)
 # bony orbit, glabella and cheekbones
 y+=8*g(eye/21,(z-175)/13)+1.8*g((a-16)/10,(z-165)/10)
 y-=2.6*g((a-32)/14,(z-166)/5)
 y-=10*g((a-27)/24,(z-180-.21*a)/8.2)+3*g(a/9,(z-186)/15)
 y-=8*g((a-45)/19,(z-157)/14)
 y+=3*g((a-46)/13,(z-127)/17)
 y+=1.8*g((a-4)/1.5,(z-195)/10)
 y+=1.95*g(a/3,(z-70)/8)
 y+=.95*g((a-48)/14,(z-169+.48*(a-46))/1.8)
 y+=.7*g((a-47)/14,(z-172+.18*(a-46))/1.4)
 y+=.75*g(a/32,(z-196-.003*a*a)/1.9)
 y+=.8*g(a/33,(z-204-.002*a*a)/1.7)
 y-=1.8*g((a-21)/8,(z-126)/6)
 # Nasal bridge, tip, alae, nostril shadow
 y-=(18*G((z-145)/27)+7*G((z-170)/22))*G(a/(9+4*G((z-141)/14)))
 y-=12*g(a/11,(z-140)/7)+10*g((a-13)/7,(z-137)/7)+8*g(a/6,(z-131)/5)
 n=g((a-9)/5,(z-132-a*.21)/2.0);y+=4*n
 y+=2*g((a-19-.52*(134-z))/2.6,(z-121)/17)
 # Mouth
 l=z-108+.15*a+1.5*G(a/4)
 y-=3*g((a-4)/4,(z-121)/8)
 y-=(4*G((l-3)/3)+4.7*G((l+4)/3.5)-2*G(l/1.4))*G(a/22)
 y+=2.9*g(a/15,(z-94)/4)
 y+=3*g((a-24)/3,l/4)
 c=mix(c,(126,61,47),.6*G(l/6)*G(a/22)+.32*g((a-44)/13,(z-149)/12)+.38*g(a/18,(z-140)/9))
 c=mix(c,(108,63,40),.46*g((a-48)/14,(z-169+.48*(a-46))/1.8)+.6*g((a-47)/14,(z-172+.18*(a-46))/1.4)+.46*g((a-19-.52*(134-z))/2.8,(z-121)/18))
 c=mix(c,(57,33,25),.7*g(eye/24,(z-176)/10)+.26*g(eye/24,(z-164)/6))
 brow=g((a-31)/22,(z-181-.145*a+3*((a-34)/20)**2)/3.7)
 c=mix(c,(32,21,14),brow*1.7+1.5*n+.9*g(l/1.4,a/24))
 # Stubble and beard growth
 beard=sat((91+.68*a-z+3*sin(a*.34)+2*sin(x*.53))/24)+.84*g(a/10,(z-94)/7)+g(a/33,(z-117+.19*a)/6)*1.2+g((a-26)/5,(z-101)/10)
 c=mix(c,(46,32,23),beard*(.49+r()*.40))
 c=sc(c,(.88+r()*.20)*(1-.27*g(a/55,(z-209)/19)))
 return y,c
def anatomy(skin,neck,hair,eye):
 last=[]
 for z in [49,52,55,60,66,71,76,80,85,90,94,97,*range(99,141,2),143,146,151,155,159,162,165,168,170,172,174,176,178,180,182,184,186,188,190,192,195,199,205,211,222,240,258,270,278,282]:
  pr=interp(z,profile);w,lo,hi=pr;row=[]
  for i in range(65):
   x=w*sin((i-32)*pi/64);y,c=face(x,z,pr)
   row.append(skin.p((x,y,z),c))
  for i in range(1,20):
   t=pi*i/20
   row.append(skin.p((w*cos(t),.5*(lo+hi)+.5*(hi-lo)*sin(t),z),(113,71,46)))
  skin.link(last,row);last=row
 last=[]
 for z,w,dep,y in [(-61,98,76,2),(-28,78,67,6),(0,62,59,6),(38,53,53,4),(77,56,53,6),(104,58,49,8)]:
  row=[]
  for j in range(48):
   t=j*tau/48; d=w+5*G((abs(atan2(sin(t),cos(t)))-.6-z*.008)/.18)
   row.append(neck.p((sin(t)*d,y-dep*cos(t)-G(t/.2)*6*G((z-35)/25),z),sc((137,86,59),.85+.07*cos(5*t))))
  neck.link(last,row);last=row
 for s in (-1,1):
  # sculpted ears
  prev=[]
  for dep,xx in [(.02,74),(.44,74),(.68,80),(.77,78),(.88,82),(1,80),(1.02,76),(.80,68),(.1,63)]:
   row=[]
   for i in range(20):
    t=i*tau/20; z=29*sin(t)*dep
    row.append(skin.p((s*(xx+z*.11),1+cos(t)*(14+z*.09)*dep+z*.17,146+z),sc((151,87,55),.7+.3*(xx-73)/9)))
   skin.link(prev,row,True,s>0);prev=row
  skin.tube([(s*76,-6,129),(s*76,0,138),(s*79,2,148),(s*80,4,160),(s*78,1,165)],[1,2.3,2,2.3,.2],(129,76,52),5)
  skin.tube([(s*76,-7,137),(s*77,-9,144),(s*78,-10,154)],[1,3,.5],(155,92,62),5)
  # curved corneal opening and close-set lids
  def eyep(u,v):
   x=s*(32+13.3*u);z=173.6+1.1*u+(.48 if v>0 else .7)*v*(1-u*u)
   y=-86+4*u+6*u*u+.023*(z-175)**2+4*u**8
   return (x,y,z)
  prev=[]
  for v in [-4.5,-3.8,-2,0,2,4,5]:
   row=[]
   for i in range(21):
    u=i/10-1;x,y,z=eyep(u,v);d=sqrt((u*14)**2+(z-174.3)**2)
    col=(116,101,85) if d>6.25 else ((51,55,43) if d>3.25 else (10,9,8))
    row.append(eye.p((x,y,z),sc(col,.81-.074*v)))
   eye.link(prev,row,False,s==-1);prev=row
  eye.ball((s*30.5,-86.5,174.9),(.41,.35,.38),(217,210,188),6,4)
  for h in [-1,1]:
   prev=[]
   for j,(dt,dy,cc) in enumerate([(0,0,(61,33,24)),(.7,-.16,(101,65,49)),(1.7,-.32,(147,93,66)),(3.4,-.2,(136,90,66)),(5.4,.2,(108,67,49)),(9,0,(133,81,57))]):
    row=[]
    for i in range(21):
     u=i/10-1;x,y,z=eyep(u,5 if h==1 else -4.5);z+=h*dt*(1-.67*u*u)
     y=y+dy+(face(x,z)[0]-y)*((dt/9)**1.05)
     row.append(skin.p((x,y,z),cc))
    skin.link(prev,row,False,h*s<0);prev=row
  # Upper lash line, shading the small exposed rim of the eye.
  hair.tube([eyep(i/9.,5) for i in range(-9,10)],[.18+.53*(1-(i/9.)**2) for i in range(-9,10)],(39,24,17),4)
  # wet brow, mouth, moustache, stubble
  def lineon(path,rad,col,bias=.9):
   hair.tube([(s*x,face(x,z)[0]-bias,z) for x,z in path],rad,col,4)
  lineon([(i,108-.15*i-1.5*G(i/4)) for i in range(0,28,3)],[.64]*9+[.08],(54,27,22),.8)
  for i in range(27):
   x=11+r()*34;z=181+.145*x-3*((x-34)/20)**2+3*r()-1.5
   lineon([(x,z),(x+4,z+1),(x+8,z+.6)],[.38,.58,.05],sc((55,34,20),.7+r()*.7))
  for i in range(54):
   x=1+r()*25;z=120-.23*x+r()*5
   lineon([(x,z),(x+2,z-4),(x+5,z-8),(x+8,z-12-5*x/25)],[.1,.85,.67,.04],sc((58,39,25),.55+r()*.79),1.2)
  for i in range(147):
   x=1+r()*52;z=58+x*.51+r()*(26+x*.12);length=5+r()*9
   lineon([(x,z),(x*.97+sin(x),z-4),(x*.86+1.4*cos(x),z-length)],[.29,.67,.045],sc((58,40,27),.56+r()*.92),1.28)
  for i in range(67):
   # tangled tufts below the lower border of the mandible
   x=2+r()*53;z=55+.53*x+r()*8
   y=face(x,z)[0];length=8+r()*11
   hair.tube([(s*x,y+1,z),(s*(x+2.1*sin(x)),y-2,z-5),(s*(x*.94-1.6*sin(x)),y+1,z-.8*length),(s*(x*.91+sin(x)),y+2,z-length)],[.26,1.06,.65,.04],sc((57,39,28),.58+r()*.81),4)
  for i in range(28):
   x=r()*10;z=94+r()*4
   lineon([(x,z),(x+1,z-4),(x+2,z-r()*4-9)],[.25,.48,.03],(68,43,33),.6)
def locks(hair):
 # weather-darkened irregular waves behind the ear and hanging wisps
 def locus(a,f,k=0,extra=0,phase=0):
  end=94+14*cos(a)+9*sin(7*a)+5*sin(17*a)
  z=226+(end-226)*f
  t=a+.044*sin(f*7+2*a+phase)+.05*sin(12*f+phase)*f**2
  w=84+5*G((f-.24)/.31)-12*f*f+3*sin(16*a+7*f+phase)+2*cos(28*a-6*f)+extra
  if z>167: w=min(w,85+3*sin(12*a)-.17*(z-167))
  w-=20*G((abs(atan2(sin(t),cos(t)))-1.53)/.23)*G((z-144)/35)
  if z<163: w+=2*sin(8*a)*G((z-137)/20)
  return (w*sin(t),3-(w+12)*cos(t)+k,z)
 prev=[]
 for j in range(12):
  row=[]
  for i in range(64):
   t=.88+(tau-1.76)*i/63
   row.append(hair.p(locus(t,.94-j*.095),sc((49,32,21),.63+.3*r()+.13*sin(23*t+1.1*j))))
  hair.link(prev,row,False);prev=row
 for i in range(92):
  t=.87+(tau-1.74)*r(); phase=r()*4; l=.82+r()*.35
  w=.7+r()**2*3.3
  if 1.35<abs(atan2(sin(t),cos(t)))<1.81:l*=.56
  p=[locus(t,l*j/10,extra=4,phase=phase) for j in range(11)]
  hair.tube(p,[w*(1.1-(j/10)**2) for j in range(11)],sc((51,34,22),.62+r()*.72),5)
 for s in (-1,1):
  for i in range(8):
   kk=r();t=i/8
   hair.tube([(s*(57+10*t+3*sin(7*j/9+kk*4)),-56+12*j/9+9*kk-11*sin(j/4.1),222-(62+35*kk)*j/9) for j in range(10)],[min(.1+j*.43,1.35*(1.03-j/9)) for j in range(10)],(46,28,17),4)
  for i in range(7):
   kk=r()
   hair.tube([(s*(57+9*kk+7*sin(j*.75+kk*4)+j*.85),-64+4*sin(j*.95+kk*2)+22.5*kk,214-(85+27*kk)*j/12) for j in range(13)],[.91*(1.03-j/12) for j in range(13)],(46,29,19),4)

def kettle(steel,trim,rain):
 # brim flares down rearward with a modest uplift over the eyes
 def shell(a,w,h):
  t=cos(a)
  return V((w*sin(a),5-1.12*w*t,211+h+(.17*w)*t+.05*w*max(0,t)**4+(.49*t-.62)*max(0,w-97)))
 def shade(a,w,h):
  v=sin(10*a+h*.06)*.5+cos(15*a-w*.09)*.25+sin(18*a+h*.09)*.38+.14*sin(86*a-3*w)
  return sc(mix((105,107,115),(108,67,42),.13+v*.41+r()*.29),.84+v*.16+.28*r()-.13*(h<5)-.25*(r()<.026))
 # generate shell externally from outside rim to crest
 prev=[]
 for w,h in [(150,-2.6),(150,0),(148,1),(139,1.3),(128,1),(112,.4),(104,.2),(102,1),(101,2),(100.5,4),(100,11),(99,20),(97,35),(94,45),(90,57),(85,68),(77,80),(68,90),(56,99),(46,105),(34,110),(23,114),(11,116),(1,117)]:
  row=[]
  for i in range(122):
   a=i*tau/122
   row.append(steel.p(shell(a,w,h)+(V((r(),r(),r()))-V((.5,.5,.5)))*.95,shade(a,w,h)))
  steel.link(prev,row);prev=row
 # dark inside, underside, edge cap and base rim of bowl
 prev=[]
 for w,h in [(84,30),(96,-3),(103,-2.5),(118,-2),(146,-2),(150,-2.5)]:
  row=[steel.p(shell(i*tau/72,w,h),(61,47,34)) for i in range(72)]
  steel.link(prev,row);prev=row
 for w,h,rad,col in [(150,-.6,2.2,(148,143,135)),(102,1,1.35,(75,61,53)),(101,2.3,1.1,(122,121,118)),(100,16,1.2,(82,71,60))]:
  trim.tube([shell(tau*i/96,w,h) for i in range(97)],[rad]*97,col,6)
 def nail(p,rad):
  trim.ball(p,(rad,rad,rad),sc((137,120,98),.9+r()*.22),7,4)
 for i in range(28):
  a=tau*i/28
  nail(shell(a,100,10),4.3)
  if i%2==1:nail(shell(a,113,3),3.)
 # banded reinforcing ribs and flush rivets
 for j in range(4):
  t=j*pi*.5
  prev=[]
  for k,(w,h) in enumerate([(100,1),(100,10),(98,29),(94,45),(90,57),(85,68),(77,80),(68,90),(56,99),(46,105),(34,110),(23,114),(11,116)]):
   row=[]
   for a in [-1.1,-1,-.68,.68,1,1.1]:
    f=1-sat((h-20)/110)
    A=t+a*min(.68,8.8/w);d=2.2 if abs(a)<=1 else -.4
    row.append(steel.p(shell(A,w+d*f,h+d*(1-f)),sc((125,119,113),(.61 if abs(a)>1 else .97)+.1*r())))
   steel.link(prev,row,False);prev=row
   if k in [2,4,6,8,10]:nail(shell(t,w+3*f,h+3*(1-f)),3.45)
  # subtle seam in each quarter
  p=[shell(t+pi/4,w,h) for w,h in [(100,1),(100,10),(98,29),(94,45),(90,57),(85,68),(77,80),(68,90),(56,99),(46,105),(34,110),(23,114),(11,116)]]
  steel.tube(p,[.8]*len(p),(64,56,48),4)
 trim.ball((0,5,329),(13,14,4),(117,108,97),16,5);nail(V((0,5,334)),4.3)
 # scattered raindrops
 for j in range(117):
  t=tau*r();u=r()
  if j%3:
   w,h=interp(u,[(0,100,2),(.2,97,35),(.4,88,61),(.6,71,87),(.8,46,105),(1,12,116)])
   p=shell(t,w,h)
  else:p=shell(t,105+r()*44,1)
  d=.72+r()**2*2.
  rain.ball(p,(d,d,d*1.25),(135,140,148),5,3)
 for j in range(18):
  t=tau*r();p=shell(t,149,-1);h=r()*12+2
  rain.tube([p,p-V((0,0,h*.56)),p-V((0,0,h))],[1.7,.65,1.5],(106,103,99),4)
  rain.ball(p-V((0,0,h)),(1.7,1.7,2.5),(127,125,121),5,3)
def build():
 R.seed(47837)
 skin=Part("Longbowman • Weathered face",.57)
 neck=Part("Longbowman • Neck",.68)
 hair=Part("Longbowman • Damp hair",.54)
 eye=Part("Longbowman • Eyes",.42)
 steel=Part("Kettle • Hammered iron",.395,.79)
 trim=Part("Kettle • Banded rim & rivets",.27,.82)
 rain=Part("Kettle • Beaded rain",.12,.47)
 anatomy(skin,neck,hair,eye);locks(hair);kettle(steel,trim,rain)
 return [pt.finish() for pt in (skin,neck,hair,eye,steel,trim,rain)]
