# 06 · Before the volley

**[Portrait film](Yew-Dawn-Portrait.mp4) · [Landscape film](Yew-Dawn-Landscape.mp4) · [Playable title](../07-title/Yew-Before-the-Volley.html)**

Both films run for 20 seconds at 24 fps. Listen with sound. At about nine seconds the longbowman looks across the line just as the light breaks through. The controls appear in the final six seconds. The interactive study opens on the settled composition and lets you move the camera immediately.

[![The line at dawn](../07-title/Dawn-Landscape.jpg)](Yew-Dawn-Landscape.mp4)

## The shot

The English longbowman carries a yew stave and wears an unmarked quilted jack. The 85-bone character shifts his weight without sliding either boot. His breathing lifts the shoulder under the hood. Small changes of grip and a sideways glance interrupt the idle. The same Batch 04 rig supplies the mesh and palette. This shot ends before he shoots.

The French front holds its ground. The horse bodies rock, forelegs lift, heads move, lances lean and blue standards ripple at different phases. The 78 mounted figures and 150 infantry use simplified geometry for their distance in the frame. They are scenery, with no effect on combat.

The moving cloud layers sample the earlier painted sky. The army is built from geometry. Changes in light catch the metal, wet leather and puddles. Gusts move the branches and loose leaves, carry rain diagonally and change the ground mist. The helmet beads follow the head. The reflections, mist and water are shader effects.

The sound is original synthesis. Wind and rain sit over distant voices, horses, metal, thunder and crows. The stereo master goes into the films. The mobile version uses a mono mix, with a separate oak and brass press.

## Source

| File | Role |
| --- | --- |
| [character.py](character.py) and [watch.gz](watch.gz) | Build the 320 samples of the 20-second idle at 16 poses per second. The renderer interpolates between poses. |
| [world.js](world.js) | Skin interpolation, camera, layer order, rain, leaves, light, material and atmospheric shading |
| [land.js](land.js), [ranks.js](ranks.js) and [water.js](water.js) | Terrain, trees, crows, stakes, French formations and helmet droplets |
| [sound.py](sound.py) | Regenerate weather.wav, title.wav and press.wav with Python and NumPy |
| [movie.cjs](movie.cjs) and [check/film.py](check/film.py) | Export two camera paths and render with the same shaders under ANGLE |

The checked-in motion cache and sound files are ready to use. To rebake, run Blender 5.3 with the Batch 04 sources present. To render, use Node and Python 3 with Pillow, an ANGLE build with EGL, GLES and SwiftShader on macOS, and set ANGLE_LIB_DIR to the directory containing these libraries and vk_swiftshader_icd.json. Use a clean check directory for new captures or move the old numbered frame folders aside first. The capture resumes at missing frames.

```sh
blender -b --factory-startup --python-exit-code 1 --python character.py
python3 sound.py
node movie.cjs
(cd check && python3 film.py portrait landscape)
```

The [next folder](../07-title/) contains the menu compositor, walkthrough and encoding instructions.
