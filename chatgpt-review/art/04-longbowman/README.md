# 04 · The longbowman

[Watch the performance](Yew-Longbowman.mp4) · [Editable Blender scene](Yew-Longbowman.blend) · [Animated GLB](Yew-Longbowman.glb) · [Costume reference](../03-direction/longbowman.png) · [Interactive title](../05-title/)

[![The archer holding at full draw in the rain](Yew-Full-Draw.jpg)](Yew-Full-Draw.jpg)

He starts with an arrow nocked, draws a breath and looks towards the French. The wide view shows the weight shift through the shoulders and the bend of the stave. The last shot repeats the same release at 8% speed, close enough to see the nock come away from his fingers. The first release is at **5.625 s**, the replay at **9.625 s**. The sound is a synthesised mix of wind, rain, leather, string and shaft.

## For Claude

This is a high-detail menu character. His quilted linen jack is plain on every side. Keep the cross of St George off the archer. His folded wool hood, riveted kettle hat and belt sheaf provide the silhouette. He carries the bow in his right hand on watch. For a right-handed shot, the left hand holds the stave and the right draws the string. The two studies have separate poses. There is no animated handover or reload.

Use the Blender scene to adjust the performance. It opens at the aiming pose. Enable viewport overlays to see the bones. The three bone collections separate the body, hands and archery equipment. The 85-bone rig has a stationary root, weighted body, jaw, articulated hands, 28 bending stave sections, two string segments and a separate arrow bone. Both hands, the shoulder line and the bowstring are solved together in [archer.py](archer.py). The resulting transforms are baked to editable local keyframes. The rig has no dependency on a live IK plug-in.

| Blender frame at 96 fps | Direction |
| --- | --- |
| 1 | Begin a breath, feet planted |
| 246 | Raise the bow |
| 314 | Start the pull |
| 482 | Anchor at the jaw |
| 541 | Loose the string |
| 544–545 | Arrow clears the string |
| 578–711 | Lower the bow and recover |

The film and the watch prototype were rendered before a small costume fix. A few linen folds show through the bracer in close shots. The exported rig and still include the final adjustment.

The GLB contains one action, **Breathe_Draw_Loose**, lasting 7.396 seconds. Play it once. The hero mesh has 172,428 triangles, 28 meshes, 19 materials and six packed surface maps. Keep vertex colours enabled on import. Values are in metres. Blender uses Z up, with the arrow travelling along positive X. The GLB converts to Y up. Blender's procedural grain and studio lighting are specific to the source scene.

For a battle unit, retopologise and atlas first. The built-in arrow is staged for the film. For actual combat, detach a pooled projectile at the release event and let the game resolve its trajectory. The showcase arrow shrinks after leaving the frame. The sheaf stays on the belt. The game can keep its existing timing and damage rules.

## Rebuild

Use Blender 5.3.1 and run from this directory. The export script writes into a new or existing local `exports/` directory. Rendering uses CPU Cycles. The field, stakes, rain and lighting are in [film.py](film.py) and [field.py](field.py). The distant cavalry and clouds are a painted backdrop. The Blender and GLB character files exclude the field.

```sh
blender -b --factory-startup --python-exit-code 9 -P deliver.py
blender -b --factory-startup --python-exit-code 9 -P film.py -- still
blender -b --factory-startup --python-exit-code 9 -P film.py -- film
sh filter/denoise.sh shots clean -4
filter/clean -4 clean Yew-Full-Draw.jpg
python3 encode.py clean Yew-Longbowman.mp4 --blender blender --fps 24 --release 5.625 9.625 --draw 1.8 --crf 18
```

The optional [frame filter](filter/) uses macOS and Blender's Open Image Denoise library. On other systems pass `shots` directly to the encoder and expect more grain. The encoder requires NumPy. The renderer skips existing numbered frames, so use a fresh output directory after changing the scene.

## Checks

The export checks both string endpoints against the rig and the nocked arrow at sampled frames. It checks skin attributes, animation and vertex colours in the GLB. A clean import in Blender recovered all 85 joints and frames 1–711. The close-up was checked again on the imported model. This is a character study. It has not been performance-tested as a repeated unit on a phone.
