"""Bake the longbowman as a two-influence skin for the field renderer.

Run with Blender --background --factory-startup -P quiver.py. The rig, surface
colour and nock trajectory come from Batch 04. Coordinates in metres, Z up.
"""
from pathlib import Path
import gzip
import struct
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Matrix

OUT = Path(__file__).resolve().parent
src = OUT.parent / "04-longbowman"
if not src.exists():
    src = OUT.parent / "b04"
sys.path.insert(0, str(src))
import archer as a

a.build()
a.fit_guards()
keys = list(a.spec)
assert len(keys) == 85
# Keep the facial profile, kettle silhouette, bent stave and string readable.
# Minuscule loose stitches and beads of water disappear at this distance.
budgets = {
    "Jack | quilted": (1930, 5),
    "Hood": (720, 5),
    "Hose": (600, 4),
    "Oiled hide": (420, 4),
    "Belt purse": (200, 4),
    "Sheaf": (415, 1),
    "Longbowman • Weathered": (1360, 0),
    "Longbowman • Neck": (95, 0),
    "Longbowman • Damp": (725, 0),
    "Longbowman • Eyes": (105, 0),
    "Kettle • Hammered": (680, 3),
    "Kettle • Banded": (445, 3),
    "Padded shoulder": (385, 5),
    "Creased sleeve": (665, 5),
    "Bracer": (135, 4),
    "Bow hand": (485, 0),
    "String hand": (485, 0),
    "English yew": (540, 1),
    "Horn nocks": (205, 4),
    "Waxed bowstring": (1000, 1),
    "Goose-feathered": (220, 1),
    "Forged bodkin": (100, 3),
}
verts = []
indices = []
for ob in bpy.context.scene.objects:
    if ob.type != "MESH":
        continue
    budget, kind = next((v for k, v in budgets.items() if ob.name.startswith(k)), (0, 0))
    if not budget:
        continue
    if ob.name.endswith("Damp hair"):
        # Leave the mass and outline of the hair intact. Decimation alone
        # retains a separate tiny shell for every strand of facial hair.
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        seen, remove = set(), []
        number = 0
        for root in bm.verts:
            if root in seen:
                continue
            group, stack = [], [root]
            while stack:
                v = stack.pop()
                if v in seen:
                    continue
                seen.add(v)
                group.append(v)
                stack.extend(e.other_vert(v) for e in v.link_edges)
            if len(group) < 64 and number % (3 if len(group) >= 32 else 12):
                remove.extend(group)
            number += 1
        bmesh.ops.delete(bm, geom=remove, context='VERTS')
        bm.to_mesh(ob.data)
        bm.free()
    count = len(ob.data.loop_triangles)
    ob.modifiers.clear()
    if count > budget:
        modifier = ob.modifiers.new("Screen size", "DECIMATE")
        modifier.ratio = budget / count
        modifier.use_collapse_triangulate = True
    obj = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = obj.data
    m = me.materials[0]
    col = me.color_attributes.active_color or me.color_attributes[0]
    assert col.domain == "POINT"
    rgb = np.zeros(len(me.vertices) * 4, np.float32)
    col.data.foreach_get("color", rgb)
    rgb = rgb.reshape(-1,4)[:, :3].copy()
    if kind == 5:
        rgb *= np.array(m.diffuse_color[:3])
    if "Weathered" in ob.name or "hand" in ob.name or "Neck" in ob.name:
        rgb *= [1.24, 1.25, 1.24]
    rgb = np.round(np.power(np.clip(rgb, 0, 1), 1/2.2) * 255).astype("uint8")
    bones = [keys.index(g.name) for g in ob.vertex_groups]
    base = len(verts)
    for v, c in zip(me.vertices, rgb):
        w = sorted([(g.weight, bones[g.group]) for g in v.groups], reverse=True)
        if len(w) == 1:
            w.append((0,0))
        alpha = round(255 * w[0][0] / (w[0][0] + w[1][0]))
        p = [round(x * 10000) for x in v.co]
        n = [round(x * 127) for x in v.normal]
        verts.append(struct.pack("<3h3b4B3B", *p, *n, *c, kind, w[0][1], w[1][1], alpha))
    for face in me.loop_triangles:
        indices.extend(base + x for x in face.vertices)
    print(ob.name, count, "→", len(me.loop_triangles), "#", kind, rgb.mean(axis=0).astype(int))

fps = 30
release = 69
rest = a.solve(1.87)
nock, direction = a.solve_launch()
print("Shot", list(nock), "direction", list(direction @ a.X))
def action(i):
    if i < release:
        # Rest, raise, draw and settle, with the last acceleration on the string.
        t = float(np.interp(i, [0, 12, 49, 60, 68], [1.87, 2.60, 4.64, 5.02, a.SHOT]))
        return a.solve(t)
    elapsed = i - release
    t = a.SHOT + float(np.interp(elapsed, [0, 3, 14, 21], [.033999, .193, 1.36, 1.77]))
    f = a.solve(t)
    # Rejoin rest for the following cycle, interpolating each joint about
    # its own attachment so the string, grip and limbs move together.
    if elapsed >= 7:
        blend = a.ss(7, 21, elapsed)
        for k, (_, origin, _) in a.spec.items():
            A, B = f[k], rest[k]
            pt = (A @ origin).lerp(B @ origin, blend)
            f[k] = a.T(pt) @ A.lerp(B, blend).to_3x3().to_4x4() @ a.T(-origin)
    if elapsed > 0:
        # After hand-off a separate, ballistic arrow is drawn. Shrink the
        # nocked mesh at its tail until the next shaft enters the grip.
        grow = max(1e-5, a.ss(15, 21, elapsed))
        point = nock.lerp(rest["Arrow"] @ a.nb, a.ss(1,15,elapsed))
        f["Arrow"] = a.T(point) @ rest["Arrow"].to_3x3().to_4x4() @ Matrix.Scale(grow,4) @ a.T(-a.nb)
    return f

frames = 3 * fps + 1
poses = []
for frame in range(frames):
    pose = action(frame)
    poses.append([list(pose[key].transposed()) for key in keys])
poses = np.asarray(poses, dtype="<f4")
assert np.isfinite(poses).all()
assert np.allclose(poses[0], poses[-1], atol=1e-5)
assert max(indices) < len(verts) and len(indices) % 3 == 0
with (OUT / "quiver.gz").open("wb") as stream, gzip.GzipFile(fileobj=stream, mode="wb", mtime=0, compresslevel=8) as fp:
    fp.write(struct.pack("<4I", len(verts), len(indices), len(keys), frames))
    fp.write(b"".join(verts))
    fp.write(np.array(indices, dtype="<u4").tobytes())
    fp.write(poses.tobytes())
print("vertices", len(verts), "triangles", len(indices)//3, "bones", len(keys), "frames", frames)
