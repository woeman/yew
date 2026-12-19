from pathlib import Path
import bpy,json,numpy as np
p=Path(__file__).absolute().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(p/'Yew-Man-at-Arms.glb'))
sc=bpy.context.scene
rig=next(o for o in sc.objects if o.type=='ARMATURE')
mesh=next(o for o in sc.objects if o.type=='MESH')
expected=json.loads((p/'qaexport.json').read_text())
print('Geometry',len(mesh.data.vertices),len(mesh.data.loop_triangles),len(rig.data.bones),len(mesh.data.materials),len(mesh.data.color_attributes),flush=True)
assert len(mesh.data.vertices)==expected['vertices']
assert len(mesh.data.loop_triangles)==expected['triangles']
assert len(rig.data.bones)==17 and len(mesh.data.materials)==2 and len(mesh.data.color_attributes)>0
for a in bpy.data.actions:print(a.name,a.frame_range, len(a.slots))
ad=rig.animation_data
ad.use_nla=False
v=np.empty((len(mesh.data.vertices),3),dtype='f')
mesh.data.vertices.foreach_get('co',v.reshape(-1))
lookup={j['name']:i for i,j in enumerate(expected['joints'])}
groups=np.array([lookup[mesh.vertex_groups[v.groups[0].group].name] for v in mesh.data.vertices])
rest=np.column_stack([v,np.ones(len(v))])
errors=[]
for name,samples in expected['poses'].items():
    a=next(a for a in bpy.data.actions if a.name.startswith(name))
    ad.action=a
    ad.action_slot=a.slots[0]
    print('Clip',name)
    for index,m in samples.items():
        t=(float(index)/96)
        f=a.frame_range[0]*(1-t)+a.frame_range[1]*t
        sc.frame_set(int(f),subframe=f-int(f))
        dg=bpy.context.evaluated_depsgraph_get()
        m=np.array(m).reshape(-1,3,4)
        ref=(m[groups]@rest[:,:,None]).squeeze(-1)
        measured=np.empty_like(v)
        obj=mesh.evaluated_get(dg)
        obj.data.vertices.foreach_get('co',measured.reshape(-1))
        error=np.linalg.norm(measured-ref,axis=1)
        if index=='0': init=measured.copy()
        if index=='96':
            closed=np.linalg.norm(measured-init,axis=1).max()
            if name!='Kneel':assert closed<1e-4
            else:assert closed>.25
            print('  endpoint',closed)
        print(' ',index,'max err',error.max(),'z range',measured[:,2].min(),measured[:,2].max())
        assert np.isfinite(error).all()
        errors.append(error.max())
print('Max err',max(errors),flush=True)
assert max(errors)<.0001
