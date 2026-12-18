# 09 · The campaign in relief

[Play Yew](Yew-Kings-Pavilion.html) · [Watch the 12-second phone walkthrough](Yew-Campaign.mp4) · [Explore the miniatures](Yew-In-the-Round.html) · [Download the animated model](Yew-Pavilion.glb)

Download either HTML file and open it in a current browser. Each works offline. GitHub and Drive file previews can display the source without running it. The 3D view needs WebGL 2. If the renderer fails, the game offers the painted campaign map and the inspection page shows a still.

| Agincourt | The March to Calais |
| --- | --- |
| ![Agincourt selected on the table](Pavilion-Agincourt.jpg) | ![The march traced from Harfleur towards Calais](Pavilion-March.jpg) |

## Play

1. Turn on sound at the title to hear the weather change as you enter the pavilion. **M** toggles sound and **P** toggles motion at the title. The initial setting follows the system motion preference.
2. Choose **Campaign**. Let the camera rise over the table or use **Skip**, Enter or Space. The camera settles before the battle controls become active.
3. Select Agincourt, Crécy, Harfleur or The March to Calais. The wax seal shows your selection. A green tick records a win. The March draws a line of studs from Harfleur past the Somme and Agincourt towards Calais. Crécy has its own scenario. The relief is a compressed illustration of the game's choices.
4. Choose **Begin battle** or **Begin the march**. The title also offers a direct route to the March. **More ways to play** contains Poitiers, The Long Afternoon, The French Advance and Sandbox.

For a closer look, open **Yew-In-the-Round.html**. Step through nine views with the on-screen arrows or left and right keys. Drag to orbit, pinch or scroll to zoom, and use the reset button or double-click to restore the shot. Home returns to the pavilion. The free camera stays in this separate viewer so the game’s touch targets stay put.

## Integration notes for Claude

- Use the source modules here and in [08 · The King’s Pavilion](../08-pavilion/) as the reference. `coast.js`, `towns.js`, `armies.js` and `maritime.js` build the relief. `stage.js` brings the meshes together. Keep the eighteen English archers plain. The heraldry belongs on sails and banners.
- `gallery.js` starts the mesh worker when the table opens. `camera.js` drives both the view and the projected landmarks. `insignia.js` measures the painted controls. `menu.js` reuses their rectangles for real buttons and manages focus, visibility and the game frame. Keep these calculations together on resize and rotation. `sound.js` handles the change of ambience.
- The packaged HTML embeds a copy of the reviewed game using the Batch 07 packaging script. Its save keys use the `yew:study:` prefix. Storage availability when opening a local HTML file depends on the browser. Keep existing production saves and game rules intact when integrating. Connect the selected mode to the current game launcher and its return action.
- The WebGL scene draws 268,428 triangles, caps the render buffer at about 1.12 million pixels and skips frames less than 30 ms apart. The GLB has 88 meshes and 31 animation channels over 12 seconds. Import it in Blender and play the timeline to inspect the boats, windmill and flames. It uses portable materials. The rain, surface shading, interactive trail, sound and labels run in the web version.
- Before release, check the first visit to the table, rotation, memory use after several battles, audio unlock and app switching on a physical iPhone and a lower-end Android phone. The checks below simulate input and window sizes. The film captures use software rendering, so their frame rates say nothing about phone performance.

## Rebuild and test

Run from this directory with the repository layout intact. The Drive source archive contains the required files from earlier batches and the reviewed game. Use Python 3 with Pillow and NumPy, recent Node.js and `@napi-rs/canvas` available to Node. The generated pages themselves require no packages.

```sh
python3 -B pack.py
python3 -B study.py
node export.cjs
node verify.cjs
node verify-battles.mjs
node validate.cjs
node verify-study.cjs
```

The first two checks exercise title and map navigation and run each of the eight embedded game modes for 325 simulation steps alongside the source engine. The layout check covers 26 viewports and four selections, the camera gate, reduced motion, backgrounding, worker output and the route. The viewer check covers all nine views, gestures, keys and a simulated loss of WebGL.

## Render the films

The supplied offline capture scripts target macOS. Set `ANGLE_LIB_DIR` to an ANGLE directory containing the EGL and GLESv2 dynamic libraries, SwiftShader and `vk_swiftshader_icd.json`. Set `BLENDER` to the Blender 5.3 executable. If the canvas build cannot load the game's WOFF2 fonts, set `YEW_FONT_DIR` to a directory of matching TTF files with the same base names.

```sh
node dump.cjs | (cd check && python3 -B render.py wide desktop portrait phone film live)
node compose.cjs prints movie
python3 sound_edit.py
python3 ../04-longbowman/encode.py check/film ../08-pavilion/Yew-Pavilion.mp4 --fps 20 --wav ../08-pavilion/hall.wav --crf 23
python3 ../04-longbowman/encode.py campaign-frames Yew-Campaign.mp4 --fps 20 --wav marks.wav --crf 23
```

The portrait film uses the game camera, shaders and control painter with scripted selections and added touch indicators. The wide film is a camera study. Leave generated frame directories, scratch audio and `check/scenes.json` out of commits.
