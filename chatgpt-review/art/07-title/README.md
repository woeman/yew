# 07 · Yew, The Longbow

**[Download the playable HTML](Yew-Before-the-Volley.html) · [Watch the 16-second walkthrough](Yew-Title-Walkthrough.mp4) · [See both cinematics](../06-weather/)**

Download the HTML and open it in a current browser with JavaScript enabled. The file works offline. A GitHub or Drive file preview may display the source or a download prompt. The MP4 previews play directly in Drive.

| The longbowman | The campaign table |
| --- | --- |
| [![Portrait title](Dawn-Portrait.jpg)](Dawn-Portrait.jpg) | [![Campaign at Agincourt](The-Pavilion.jpg)](The-Pavilion.jpg) |

## Play

Drag over the battlefield to look across the line. Pinch or use the scroll wheel for distance. Double-click or press Home to reset. The top left control enables sound. The top right pauses motion. M and P do the same from the title. The initial sound setting is off. The title respects the system preference for reduced motion. A still painting takes over if the browser cannot load the 3D scene.

| Route | Choices |
| --- | --- |
| Campaign | Choose Agincourt, Crécy, Harfleur or The March to Calais, then press the red button. |
| March to Calais | Go straight to the travelling campaign. |
| More ways to play | Choose Poitiers, The Long Afternoon, The French Advance or Sandbox. |

The battle pause menu returns to the map or title. The study stores its own progress under `yew:study:` when local storage is available. The campaign uses the approved painting with an animated surface, clickable pins, route, water, firelight and rain. A fully modelled pavilion and miniature landscape remain a future batch.

## Handoff for Claude

The title renders the 3D scene from [06](../06-weather/) and paints the interface on a separate canvas. [gilt.js](gilt.js) and [table.js](table.js) return the bounds for matching native buttons, including focus and pressed states. [theatre.js](theatre.js) owns WebGL 2 and pointer motion. [menu.js](menu.js) handles dialogs, mode selection, the sound toggle and transitions. [sound.js](sound.js) starts audio following a gesture. The scene pauses while the embedded game runs.

[gamepack.py](gamepack.py) reads the reviewed game sources and embeds them in a same-origin frame. The adapter replaces title and map navigation, rewrites asset references, separates save keys and omits the archer cross drawn by the original sprite renderer. It leaves the billman's insignia alone. No original game files or combat rules were edited. For integration, use the title's mode choice to call the existing startMode function. Route battle exits back to the appropriate menu and remove the offline frame. Port the archer sprite adjustment separately. Keep the jacket, back, sleeves and hem unmarked.

## Rebuild and test

From this directory, use Python 3 with Pillow, Node 22 or newer and @napi-rs/canvas. The build expects the reviewed game directory at the repository root, the Batch 03 paintings, the Batch 04 horizon and the Batch 06 files alongside this directory. The source archive preserves these paths.

```sh
python3 pack.py
node verify.cjs
node verify-battles.mjs
```

The first test runs the packed menu with a simulated document and native canvas at 390 × 845, 960 × 540, 320 × 568 and 568 × 320. It checks the menu paths, separate save keys, iframe source and return messages. The second loads the bundled engine and images in all eight modes, renders a field, checks the pause menu and compares 325 seeded simulation steps per mode with the original source.

The walkthrough is a scripted capture. Its first twelve seconds use the title renderer and campaign controls. It then cuts ahead to wave two at Agincourt. [battle.cjs](battle.cjs) renders the game's battle state with the original canvas renderer and a canvas recreation of the HTML HUD. The volley is issued on frame 40 of that sequence. This is desktop offscreen rendering. Actual touch behaviour, GPU memory, frame rate and audio unlock still need a physical phone check.

## Reproduce the previews

Generate the two camera sequences as described in [06](../06-weather/). If the native font loader lacks WOFF2 support, convert the three game font files to TTF without changing their base names and put them one directory above this one. Keep their license files with any redistribution. These commands use Blender's video sequencer, Python with NumPy and the Batch 04 encoder. Set BLENDER to the executable path if needed.

```sh
node battle.cjs
node overlay.cjs portrait landscape walk
python3 walk_audio.py
python3 ../04-longbowman/encode.py portrait-frames ../06-weather/Yew-Dawn-Portrait.mp4 --fps 24 --wav ../06-weather/weather.wav --crf 26
python3 ../04-longbowman/encode.py landscape-frames ../06-weather/Yew-Dawn-Landscape.mp4 --fps 24 --wav ../06-weather/weather.wav --crf 26
python3 ../04-longbowman/encode.py walk-frames Yew-Title-Walkthrough.mp4 --fps 24 --wav walk.wav --crf 23
```
