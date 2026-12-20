# 14 · The Battle of Agincourt

[Download the playable battle](Yew-Agincourt.html) · [Watch the cinematic](Yew-Agincourt.mp4) · [Watch the portrait run](Yew-Six-Volleys.mp4)

![The army advancing through the rain](The-French-Host.jpg)

Choose **Watch the battle** on the title screen for the full 24-second cinematic. The film runs in the game engine. The portrait film shows exactly when the player fires and what happens when the centre raises its shields. The source archive includes the rebuild tools. The films and stills are separate downloads.

## Six volleys

Open the downloaded HTML in a browser with WebGL 2 and gzip DecompressionStream support. Choose **Take command** to defend the stakes or **Watch the battle** for a 24-second real-time replay. The battle runs locally. No server or network request is needed after download.

Two wings of cavalry come first. Tap **Left** or **Right** to fire when the bowmen are ready. Once the mounted wings have turned or reached the stakes, you can hit the three foot companies. Tap a company marked **Open**. **Closing** is a last chance. **Guarded** spends a volley on raised shields. The cue accounts for the time the arrows will spend in flight.

Break all five companies to hold. You can waste one volley and still recover. A wing that has already reached the stakes counts as a breach even if you drive off all the infantry. Tap the eye to change the camera. Use **1** and **2** for the two wings, then **1**, **2** and **3** for the infantry. **V** switches the camera. **Esc** pauses, resumes or exits the film.

## Inside the replay

| The left wing | English volley |
| --- | --- |
| ![Mounted charge](The-Left-Wing.jpg) | ![The view behind the unmarked longbowmen](English-Volley.jpg) |

The camera moves between the infantry ranks, the mounted wings and the English line, then pulls back above the stakes. The capture scripts support the landscape camera sequence with a closing Yew title and a portrait run showing the same six releases with phone controls.

| Release | Target | What to look for |
| --- | --- | --- |
| 2.25 s | Mounted left | The first horses rear and turn beside the French reserves. |
| 5.15 s | Mounted right | The charge passes the foot soldiers. The English redirect fire. |
| 8.10 s | Centre | The shields take the volley. The shafts stay in the boards. |
| 11.20 s | Foot left | A view over the archers gives way to the collapsing blue company. |
| 14.46 s | Foot right | The black and gold company folds under the next volley. |
| 17.80 s | Centre | The last exposed front rank drops to its knees. The standards turn back. |

## Art and integration

This is a separate encounter on the review branch. It never touches campaign saves or the live build. For a campaign version, use the original game's lane, enemy, hit and damage state to drive the poses and break events.

- **Cast.** 24 unmarked English longbowmen, 12 mounted French knights and 45 foot soldiers share the same clock and depth buffer. Behind them, 168 low-detail reserve figures in three bodies carry nine standards. The reserve figures form a backdrop. Only the standards and pennants in that layer move with the wind.
- **Reusable rigs.** The [longbowman](../04-longbowman/Yew-Longbowman.glb), [horse and rider](../12-charge/Yew-Destrier.glb) and [man-at-arms](../13-shield-wall/Yew-Man-at-Arms.glb) are available separately. The web scene uses the baked archer in `quiver.gz` and builds the mounted and foot models from code. The English wear plain padded coats without crosses. The French colours help distinguish targets on a small screen. The staging, numbers and heraldry are illustrative.
- **Simulation.** `battle.js` owns release timing, flight, shield windows and deadlines. It drives turning horses, staggered bow releases and front ranks giving way to the second and third ranks. Hits are resolved by company. Arrow paths, blocked shafts, thrown clods, rippling cloth and wet highlights provide visual feedback. There is no individual damage or rigid-body collision solver. Riders and equipment can overlap on turns. The ground uses surface shading and airborne mud particles. It does not retain permanent footprints.
- **Rendering.** `lens.js` supplies the interactive views and eleven camera setups. `field.js`, `host.js`, `copse.js` and `light.js` build the village, forest edges, reserves, rain and mud. A 96-row floating-point pose texture accommodates the 81 active characters. Visibility tests cull off-camera actors. Test battery life, sustained frame rate and memory on real phones before integrating. The longbowman still needs a cheaper distant mesh.
- **Sound.** `sound.py` creates the stereo field mix, the mono replay and the individual bow, shield, hit, wheel, victory and breach cues. Live shots use the player's timing. The ambient bed is pre-mixed.

## Rebuild and verification

Use Python 3 to pack the HTML with the supplied audio, archer mesh, textures and game fonts. Node 24 with `@napi-rs/canvas` runs the checks and film compositor. Use a checkout of this branch. The packer reads the original WOFF2 fonts in game/assets/fonts. The capture scripts use the fonts in Batch 13 and the fast-start helper in Batch 04. Optional sound regeneration uses NumPy. The optional film rebuild also needs Pillow, Blender 5.3 and a local ANGLE GLES 3 build on macOS.

```sh
python3 sound.py
python3 pack.py
node test.cjs
bash capture.sh film
bash capture.sh phone
blender -b --factory-startup -t 2 --python-exit-code 1 -P verify.py
```

Run from this directory. Set `NODE`, `BLENDER` and `ANGLE_LIB_DIR` as needed. The capture streams frames to Blender through a small rolling buffer. The two movies use H.264 with stereo AAC at 24 fps for 24 seconds. The portrait run is scripted. Physical device performance needs separate testing.

`test.cjs` checks 5,132 timing and lane combinations, 130 layouts and 182 sets of draw commands. It exercises a perfect defence, recovery after a block, a missed mounted wing, late shots, exhaustion, pause, retry, mute, film playback and exit. The test uses simulated input. The source modules and embedded assets were recovered from the complete Drive file, then reassembled and compared with the original. Its SHA-256 is `dfeb7a0f4082b542ea278e9fd1db05814b551568494c1fa48b3520105068c9bf`. `verify.py` checks the decoded dimensions, duration and audio and reads selected frames from both films.


### Recovering the standalone file

The original HTML is also a copy of the web assets. For recovery, put `unpack.py` and the original `Yew-Agincourt.html` in a fresh directory and run `python3 unpack.py`. The helper checks the hash before creating a new Yew-14 folder. It extracts the scripts, media, fonts and HTML template. The sound generator, tests and capture tools live alongside the original on this branch. The extraction offsets were checked against all 16 scripts and the original template. We extracted the source with the helper and reran the packer. The output was byte-identical to the original game. Regenerating the sound reproduced all nine WAV files.
