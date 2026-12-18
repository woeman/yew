# 05 · The watch

**[Open the standalone study](Yew-Title.html)** · [Watch the portrait camera move](Yew-The-Watch.mp4) · [Portrait](Watch-Portrait.png) · [Landscape](Watch-Landscape.png) · [Archer rig](../04-longbowman/)

Download the HTML and open it in a current browser. The file includes its scene, fonts, sound generator, paintings and controls. It needs no network, installation or build step. The short portrait film shows the environment with the interface hidden.

[![The English line waiting in the rain](Watch-Landscape.png)](Watch-Landscape.png)

## At the line

The archer rests with the bow in his right hand. His shoulders rise under the jack and he turns his head towards the French. The loose leaves, hanging cloth, pennons, crows and falling rain move at different rates. Looking to the side reveals the rows of sharpened stakes. The distant cavalry and cloud bank are a painting. The character, equipment, wet ground, trees, flags, birds and stakes have depth.

| Gesture | Result |
| --- | --- |
| Drag sideways or vertically | Orbit across the line or change eye height |
| Pinch or use the scroll wheel | Move closer or farther away |
| Double-click, Home or 0 | Return to the composed shot |
| Arrow keys | Rotate or change distance |
| M or the speaker | Toggle the wind and rain mix, initially muted |
| P or the pause button | Hold the scene, keeping camera controls available |
| Campaign | Open the painted war table and select a marker |
| March to Calais | Read the march orders directly |
| More ways to play | Read the other four mode briefings |

The war table is a selectable painting from [Batch 03](../03-direction/). Its markers and orders work independently of the 3D title. It is still awaiting the relief model and animated pavilion. No battle starts in this standalone study. No progress is written. Reduced motion starts with the scene held. Loss of WebGL support or missing gzip support falls back to the clean painting.

## For Claude

- Set `window.yewLaunch = id => startMode(id)` in the host scope if adapting the menu to the game. Wire up the game's own save state, briefings, history prompts and back stack. Check resource text against the current mode definitions. The prototype only reads the last valid main selection.
- Keep the text and touch controls in [menu.html](menu.html) separate from the canvas. On a phone, use the negative space above the helmet and keep the bow to the right of the wordmark. On a wide display the choices sit beside the archer. Don't run the existing rain layer over the new one.
- [character.py](character.py) derives an eight-second watch cycle from the Batch 04 geometry. The carrying pose remaps the grip to the right wrist. The shooting action remains in the GLB. The runtime interpolates 128 samples of an 85-joint palette with two influences per vertex.
- [world.js](world.js) and [land.js](land.js) provide the camera, shaders, field and animated geometry. [theatre.js](theatre.js) supplies WebGL, audio, touch and keyboard controls. The scene targets 30 fps and caps the drawing buffer at 1.55 million pixels. It suspends motion on the map and when the tab is hidden.
- The title uses 171,096 character triangles, 36,489 for the field and props, and 3,200 for rain. Measure GPU time, battery use and temperature on target phones before shipping. The first reduction should be a lighter mesh for the distant camera, then a reduced rain count and pixel budget.

## Rebuild and verification

From this directory, use Blender 5.3.1, Python with Pillow and Node. The packer reads the adjacent art and the three typefaces and notices under the repository's `game/assets/fonts/`.

```sh
blender -b --factory-startup --python-exit-code 9 -P character.py
python3 pack.py
node verify.cjs
```

The unit tests stub the menu data and exercise all eight choices, the direct March action, invalid and saved selections, reduced motion and the launch callback. The graphics were rendered separately in OpenGL ES 3.1 through ANGLE and SwiftShader in portrait, landscape and an oblique view. The stills and camera study exclude the HTML controls. The browser blocked access to the local file during review. The complete page and touch response still need a physical phone check.

The optional offline camera study uses the same shaders and skin data. On macOS set `ANGLE_LIB_DIR` to a directory containing the ANGLE EGL and GLESv2 dynamic libraries and SwiftShader Vulkan support, including its ICD manifest. Use these commands after generating the watch cycle.

```sh
node capture/camera.cjs
(cd capture && python3 reel.py)
python3 ../04-longbowman/encode.py capture/rushes Yew-The-Watch.mp4 --blender blender --fps 24 --crf 17
```
