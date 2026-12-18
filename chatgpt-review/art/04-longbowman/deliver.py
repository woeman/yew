"""Build the editable, skin-bound performance, then export the same action to glTF."""
from pathlib import Path
import bpy,sys,math,struct,json
sys.path.insert(0,str(Path(__file__).resolve().parent))
import archer as a
from mathutils import Vector
a.build()
a.fit_guards()
sc=bpy.context.scene
out=a.BASE/'exports'
out.mkdir(exist_ok=True)
name='Yew-Longbowman'
sc.render.fps=96
sc.frame_start=1;sc.frame_end=711
for t,event in [(0,'Breathe'),(2.55,'Raise'),(3.26,'Pull'),(5.01,'Anchor'),(a.SHOT,'Loose'),(a.SHOT+.034,'Clear'),(6.015,'Lower')]:
 sc.timeline_markers.new(event,frame=round(t*96)+1)
# Dense sampling through the loose and recoil, lighter on the held poses.
frames=sorted(set(range(1,712,4))|set(range(525,569))|{711})
for fr in frames:
 t=(fr-1)/96
 a.pose(t,frame=fr)
 if fr in (1,521,541,543,689):
  p=a.arm.pose.bones
  string=p['String.top'].head
  arrow=p['Arrow'].head
  tn=p['Yew.top.13'].tail
  print('Check',fr,'endpoints',tuple(string),tuple(arrow),'string error',(tn-p['String.top'].tail).length,flush=True)
  assert (tn-p['String.top'].tail).length < .0002
  assert (p['String.foot'].tail-p['Yew.foot.13'].tail).length < .0002
  assert (p['String.foot'].head-string).length < .0002
  if fr<=541:assert (string-arrow).length < .0002
action=a.arm.animation_data.action
action.name='Breathe_Draw_Loose'
for l in action.layers:
 for strip in l.strips:
  for bag in strip.channelbags:
   for curve in bag.fcurves:
    for key in curve.keyframe_points:key.interpolation='LINEAR'
sc.frame_set(1);bpy.context.view_layer.update()
glb=out/(name+'.glb')
bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_animations=True,export_animation_mode='ACTIONS',export_frame_range=True,export_force_sampling=True,export_vertex_color='ACTIVE',export_skins=True,export_optimize_animation_size=True,export_yup=True)
with glb.open('rb') as d:
 assert d.read(4)==b'glTF';d.seek(12);n=struct.unpack('<I',d.read(4))[0];assert d.read(4)==b'JSON'
 j=json.loads(d.read(n))
assert len(j['skins'][0]['joints'])==len(a.spec)
assert len(j['animations'])==1 and len(j['animations'][0]['channels'])>40
for m in j['meshes']:
 for p in m['primitives']:
  assert {'POSITION','NORMAL','COLOR_0','JOINTS_0','WEIGHTS_0'}<=set(p['attributes']),m['name']
print('Export',len(j['meshes']),'meshes',len(j['materials']),'materials',len(j['animations'][0]['channels']),'channels',len(j.get('images',[])),'textures',flush=True)
a.studio(24,1440,denoise=True)
a.camera((1.2,-4.4,1.35),(.16,-.09,1.21),4.95)
sc.frame_set(530);bpy.context.view_layer.update()
for screen in bpy.data.screens:
 for ar in screen.areas:
  if ar.type=='VIEW_3D':
   ar.spaces.active.overlay.show_overlays=False
   ar.spaces.active.region_3d.view_perspective='CAMERA'
   ar.spaces.active.shading.color_type='VERTEX'
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
