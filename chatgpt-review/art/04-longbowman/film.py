"""Agincourt, before dawn. Performance and high-speed detail of the release."""
import os,sys,math,random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import archer as a,field,bpy
from archer import V,X,Y,Z,ss,mix,link,axis,sin,cos
def mesh(name,v,f):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 obj=link(bpy.data.objects.new(name,me));obj.visible_shadow=obj.visible_glossy=obj.visible_diffuse=obj.visible_transmission=False
 m=bpy.data.materials.new(name);m.use_nodes=True;m.cycles.emission_sampling='NONE';me.materials.append(m)
 n=m.node_tree.nodes;n.clear();out=n.new('ShaderNodeOutputMaterial');em=n.new('ShaderNodeEmission');m.node_tree.links.new(em.outputs[0],out.inputs[0])
 return obj,em,m
def sky():
 global bg
 bg,em,m=mesh('Beyond the stakes',[(-.5,0,-.34),(.5,0,-.34),(.5,0,.66),(-.5,0,.66)],[(0,1,2,3)])
 uv=bg.data.uv_layers.new();uv.data.foreach_set('uv',[0,0,1,0,1,1,0,1])
 src=m.node_tree.nodes.new('ShaderNodeTexImage');src.image=bpy.data.images.load(str(a.BASE/'horizon.png'))
 m.node_tree.links.new(src.outputs[0],em.inputs['Color']);em.inputs[1].default_value=1.22
def weather():
 rng=random.Random(159)
 for i in range(3):
  v=[];f=[]
  for j in range(3100):
   o=V((rng.uniform(-4,4),rng.uniform(-2.2,5),rng.uniform(-3,6)))
   length=rng.uniform(.024,.079)
   w=rng.uniform(.00028,.00074)
   A=o+length*(Z+X*rng.uniform(.15,.295)-.13*Y)
   v+=[o,o.lerp(A,.45)+X*w,A,o.lerp(A,.53)-X*w]
   f.append([j*4+k for k in range(4)])
  obj,em,m=mesh('Cold rain %d'%i,v,f)
  em.inputs[0].default_value=(.42,.49,.57,1);em.inputs[1].default_value=[.39,.65,.88][i]
  rain.append(obj)
rain=[]
def setup(n,width,d=False):
 a.build();a.studio(n,width,denoise=d)
 sc=bpy.context.scene;sc.world.color=(.23,.265,.312);sc.cycles.sample_clamp_direct=3.0;sc.cycles.sample_clamp_indirect=1.4
 sc.cycles.max_bounces=0;sc.cycles.use_light_tree=True
 for ob in sc.objects:
  if ob.type=='LIGHT':
   if ob.location.y>0:ob.data.energy=564;ob.data.color=(1,.83,.65)
   elif ob.location.x>0:ob.data.energy=184;ob.data.color=(.87,.915,1)
   else:ob.data.energy=97
 field.build();sky();weather()
def stage(v):
 if v<2.625:
  t=v
  angle=.477-.27*v/2.625
  eye=V((math.sin(angle)*3.12,-math.cos(angle)*3.12,1.535+.07*v))
  target=V((.099,-.065,1.414+.023*v));w=1.77-.122*v;plane=.35;bgw=13.8
 elif v<7.25:
  t=v;u=(v-2.625)/4.625
  eye=V((.29+1.44*u,-4.02,1.14+.29*u))
  target=V((.18+.055*u,-.067,1.112+.13*ss(2.62,4.85,v)));w=4.50+.59*ss(2.62,4.85,v)-.19*u;plane=.255;bgw=26
 else:
  # 12.5x replay. Smoothly ramp into real time as the right hand drops.
  x=v-9.625; t=5.625+x*.08-.38*max(0,-x-.55)**2+.38*max(0,x-.45)**2
  u=(v-7.25)/4.75
  eye=V((2.68-.98*u,-2.63-.6*u,1.755-.22*u))
  target=V((.225,-.104,1.538-.065*ss(.18,2.38,x)));w=1.654-.25*u+.39*ss(.26,2.31,x);plane=.576;bgw=14
 a.pose(t);a.camera(eye,target,w)
 d=V((sin(plane),-cos(plane),0));bg.location=-d*11+1.42*Z;bg.scale=(bgw,1,bgw*941/1672);bg.rotation_euler.z=plane
 sc=bpy.context.scene;c=sc.camera.data;c.dof.use_dof=True;c.dof.focus_distance=(target-eye).length;c.dof.aperture_fstop=21 if w<2 else 10
 for i,ob in enumerate(rain):
  p=(t*(5.5+i*.5)+i*1.97)%2.3;ob.location=V((p*.23,p*.13,-p))
if __name__=='__main__':
 args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
 if 'film' in args:
  setup(5,960)
  (a.BASE/'shots').mkdir(exist_ok=True)
  for i in range(288):
   fname='shots/%04d.jpg'%(i+1)
   if (a.BASE/fname).is_file():continue
   stage(i/24);a.snap(fname)
 elif 'still' in args:
  setup(16,1680,False);a.fit_guards();stage(9.5);a.snap('Yew-Full-Draw.jpg')
 else:
  setup(5,960)
  for i,v in enumerate([.2,4.94,9.5,3.38,5.93,11.9]):
   stage(v);a.snap('plate%d.jpg'%i)
