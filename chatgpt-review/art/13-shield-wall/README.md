# 13 · The Shield Wall

[Watch the advance](Yew-The-Shield-Wall.mp4) · [Watch the phone run](Yew-Break-the-Line.mp4) · [Play offline](Yew-The-Shield-Wall.html) · [Import the man-at-arms](Yew-Man-at-Arms.glb)

![The blue company braces for the first volley](Gilded-Lilies.jpg)

## Take command

Download the HTML and open it in a current browser with WebGL 2 and gzip DecompressionStream support. Tap **Take command**. Watch the three crests at the foot of the screen. When a company shows **Open**, tap its button to loose a volley. **Closing** gives you a final short chance. **Guarded** means the shields will catch the arrows. The cues allow for time in flight.

You have four volleys. Break all three companies before they reach the stakes. One wasted shot is recoverable. The gold line under each company shows how far the archers have drawn. Tap the eye to switch between the line and the ridge. Use the speaker for sound, the pause button to stop and **Withdraw** to return to the title. Keyboard controls are **1**, **2** and **3** for left, centre and right, **V** for the camera and **Esc** for pause or resume.

This is a standalone art and timing prototype. It makes no network requests and leaves campaign saves alone. [Take the Field](../11-field/) has the eight-mode game. [The First Charge](../12-charge/) has the cavalry drill.

## What to watch

| From the English line | The centre breaks |
| --- | --- |
| ![Unmarked padded coat on the English longbowman](The-Longbow.jpg) | ![French men-at-arms dropping to one knee](The-Centre-Breaks.jpg) |

Both 18-second films use the model, poses, shaders and events from the drill. The landscape cut moves between the French ranks and the English line. The portrait cut replays the same sequence with the touch controls. It is a scripted run rendered at 480 × 1040. It carries no claim about frame rate on a handset.

| Time of release | Target | Result |
| --- | --- | --- |
| 3.10 s | Blue, left | The shields recoil. The shafts stay in the boards as the men march. |
| 6.30 s | Red, centre | The front rank buckles and the men behind close up. |
| 9.70 s | Blue, left | The exposed line breaks. The survivors turn away. |
| 13.00 s | Black, right | The last company gives ground just short of the stakes. |

## Using the assets

- **Infantry.** The GLB is one blue-and-gold man-at-arms with 6,251 triangles, two materials, vertex colours and a 17-joint skin. Import in metres, Y up, facing +X. Keep vertex colours enabled. March, Brace and Stumble each return to their starting pose. Kneel plays once and holds. March covers two 1.44 m strides in 1.77 s. Advance the root along +X at about 1.63 m/s. The web renderer uses Z up. The export converts axes.
- **Formation.** `harness.js`, `visor.js`, `shield.js` and `march.js` build the variants and poses. The field has 27 men including three standard bearers. Standards and the other liveries live in the scene code. The designs distinguish the companies in play. They are illustrative heraldry.
- **Impacts.** `line.js` predicts the guard state at arrival. A blocked shaft follows the shield through its joint transform. A successful volley staggers the front rank into a kneel. The rear ranks compress, turn and retreat. `lens.js` supplies both playable cameras and the film cuts. The drill uses fixed guard windows and formation-level results. A future campaign integration should take casualties, damage and routes from the game's simulation. There is no per-soldier collision solver. Some equipment can overlap during the turn.
- **Archers.** The 18 longbowmen use the unmarked Batch 04 rig. No English cross appears on their clothing. They share an 85-joint, 13,262-triangle source mesh. The hand resets for the next draw. A full reach to the belt and a lower-detail field mesh are still needed. The infantry meet the 8,000-triangle unit target.
- **Sound.** `tread.py` synthesises the stereo film mix and the smaller browser cues. In play, the release, wooden block, hit and outcome follow the player’s timing. The background march is a pre-mixed bed.

## Checks

In the desktop browser I held fire and lost all three lanes. At 390 × 845 I fired at centre, right and left, held the line with three volleys and returned to the title. Test on physical phones before integrating, especially for sustained frame rate, heat and the balance between footsteps and impacts.

`test.cjs` checks 4,080 release cases, three- and four-shot wins, blocked shots, loss conditions, embedded arrows, 100 interface layouts, 325 sets of draw commands and simulated control events. The Blender comparison covers all 388 sampled poses across the four clips. Maximum vertex error was below 0.000001 m. `verify.py` checks video dimensions, 432 frames per film, 24 fps and stereo audio, then decodes selected frames.

The full-resolution originals are in the Drive folder and the source archive. A second H.264 encode keeps large GitHub previews inside the transfer limit. It keeps the same dimensions, frame count and stereo soundtrack. To create the smaller landscape preview, use `blender -b --factory-startup --python-exit-code 1 -P webcopy.py -- Yew-The-Shield-Wall.mp4`. The preview goes in `web/`.

## Rebuild

Run the following commands from this directory. The source archive includes the shared Batch 04 files and the game fonts. Python 3 repacks the offline page using the supplied assets. Node 24 exports the GLB. The test suite and portrait compositor also need `@napi-rs/canvas`.

```sh
python3 pack.py
node export.cjs
node test.cjs
```

For the optional rig comparison, run `node qaexport.cjs`, then `blender -b --factory-startup --python-exit-code 1 -P qaexport.py`. To rebuild the shared archer, terrain, sky and sound, use the commands below with Blender 5.3.1, NumPy and Pillow. Repack after changing any input.

```sh
blender -b --factory-startup --python-exit-code 1 -P quiver.py
python3 loam.py
python3 materials.py
python3 tread.py
python3 pack.py
```

Run `bash rebuild.sh` in a clean working copy for the films. Capture uses local ANGLE GLES 3 libraries on macOS. Set `ANGLE_LIB_DIR` to the ANGLE library directory with a SwiftShader ICD. Set `NODE` and `BLENDER` to the executables if needed. Keep temporary frame directories and `qaexport.json` out of version control. Cinzel and IM FELL English licences are in `game/assets/fonts`.
