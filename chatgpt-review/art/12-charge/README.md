# 12 · The First Charge

[Watch the charge](Yew-The-First-Charge.mp4) · [Watch the phone run](Yew-Hold-the-Line.mp4) · [Download the drill](Yew-The-First-Charge.html) · [Import the rider](Yew-Destrier.glb)

![French cavalry advancing in the early light](French-Vanguard.jpg)

## Play

Open the downloaded HTML in a modern browser with WebGL 2 and gzip DecompressionStream support. Everything runs locally. Sound starts with **Take command** unless you tap the speaker first.

Sixteen mounted men are closing on the line. You have three volleys. The stakes can stop two more riders. Hold **Hold to draw** until the bar fills. When the riders are within 66 metres and **Loose!** appears, let go. Repeat after the next arrow is nocked. A short draw loses power and a very late volley can arrive after the horses have crossed. Tap the eye to see the formation from the ridge. Space draws and releases. Escape pauses or resumes.

This is a standalone timing drill with its own rules. The [eight-mode build](../11-field/) remains available. The drill never reads campaign saves or writes to them.

| Archer at draw | Last approach |
| --- | --- |
| ![Unmarked coats](The-Draw.jpg) | ![Riders at the stakes](At-the-Stakes.jpg) |

## What to reuse

- **Horse and rider.** The GLB contains one blue-and-gold lancer with 14,113 triangles, two materials and 48 joints. Gallop runs in place for four strides. Advance the root along local +X at 9 metres per second. Rear starts and returns to the same pose. The model is in metres, Y up. The web scene also has oxblood and silver-blue variants. See `destrier.js` and `livery.cjs`.
- **English line.** Eighteen independently phased copies of the unmarked Batch 04 archer use the same 85-joint, 13,262-triangle mesh. The three-second clip hands off to a separate projectile at sample 69 of 90 intervals. Recovery brings the next arrow into the hand. A full reach into the belt is still to be animated.
- **Ground.** The renderer combines a height field with churned soil, hoofprints, rain, wet highlights, thrown clods, a split timber line and two wooded edges. A village and church give the riders a sense of scale. The sky comes from the approved Batch 04 horizon. The setting and heraldry are illustrative.
- **Timing.** `charge.js` decides how many riders turn based on range, draw time and time of arrival. Arrows then travel towards their assigned targets. The simulation uses a two-rider allowance for the stakes. It has no per-stake destruction or rigid-body collisions. Turning mounts can overlap, especially in the back rank. Keep campaign damage, paths and unit counts authoritative in any future integration.
- **Audio.** The stereo film mix follows one timed win. The browser layers mono cues on the charge bed in response to actual releases and impacts. It uses its own mute setting for the session.

## Checks

A desktop browser run with one late shot ended with five turned, two stopped and nine through. A second run in a 390 × 845 browser viewport ended with fourteen turned, two stopped and zero through. Both recordings were also played through Google Drive. The portrait preview is a scripted render from the game code. The landscape film has authored camera cuts. Both use the same meshes, shaders, timelines and poses as the interactive study.

The tests cover 80 interface layouts, 387 draw lists, 240 release timings, success, defeat, pointer cancellation, pause, camera switching, replay and focus loss. Blender imported the GLB and decoded both 384-frame H.264 movies with stereo sound. Actual phone frame rate, battery use, thermal load and speaker balance still need hardware testing. The current archers exceed the intended 8,000-triangle field budget. Reduce distant meshes and profile the tree lines before using this scene for a full round.

## Build and capture

Run in this folder. The source pack includes the necessary game fonts and Batch 04 files. For just the HTML, use Python 3 with the supplied meshes and audio. For tests and the optional phone edit, use Node 24 with `@napi-rs/canvas`. Other tools for the optional asset and film rebuild are Python with Pillow and NumPy, Blender 5.3.1 and local ANGLE GLES 3 libraries on macOS.

```sh
python3 pack.py
node test.cjs
node livery.cjs
```

To regenerate the archer, ground, sky conversion and Foley use the following commands. Then rerun the packer.

```sh
blender -b --factory-startup --python-exit-code 1 -P quiver.py
python3 loam.py
python3 materials.py
python3 soundtrack.py
```

For both films run `bash rebuild.sh` in a clean copy. Set ANGLE_LIB_DIR to the folder containing your ANGLE libraries and SwiftShader ICD, BLENDER to the Blender executable and NODE to Node if needed. The capture uses the JS draw lists, a 1280 × 720 render reduced to 960 × 540 for the landscape cut, and a 480 × 1040 portrait render. It writes temporary image sequences. Keep them out of version control. Cinzel and IM FELL English are covered by the licences under `game/assets/fonts`.
