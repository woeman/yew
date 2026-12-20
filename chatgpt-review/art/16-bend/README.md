# 16 · The Bend at Crécy

[Watch 28 seconds of play](Yew-The-Bend.mp4) · [Download the playable study](Yew-The-Bend.html)

The 3D armies now fight on the campaign maps. Place archers beside the double bend at Crécy, buy heavier bows and see how much earlier the company can open fire. When the knights arrive, watch the first horse reach the stakes. The timber breaks as its hit points fall.

| Plan the defence | Follow the charge | Loose on the crossing |
| --- | --- | --- |
| ![The projected road at Crécy](The-Double-Bend.jpg) | ![Knights turning at the far bend](Mounted-Charge.jpg) | ![Arrows meeting the lead horses](Forty-Eight-Arrows.jpg) |

## Try it

1. Download the HTML and open it in a browser. Choose **Campaign → Crécy → Begin battle**. The single file includes the earlier moving title, war table and sound. At Agincourt, **Tower defence** enters this renderer. **Six volleys** still opens the separate short encounter.
2. In **Field**, tap **Archers** and place companies on the grass between the two lowest stretches of road. Drag a placement to see the range before committing. Tap a company again to open its orders. A small gold diamond marks an upgrade. The pale bar shows quiver stock and turns orange when low.
3. Tap the eye to cycle **Field → Line → Pursuit → Commander**. Pursuit picks up an advancing enemy, preferring cavalry, and follows it around turns. Drag to pan. Return to Field to see every entry and plan the next defence.
4. In a wave, tap **Loose!** and choose a point on the road. Lead the front rank by the time the arrows take to arrive. A called volley can use two arrows per man. The quiver, range, moving and morale checks still apply.
5. Open **Pause → Battlefield** to switch between 3D and painted graphics in the same fight. The preference is saved when the browser permits storage. A missing WebGL 2 context or a lost context returns play to painted graphics.

## The film

The camera follows one seeded Crécy run. The edit condenses about 118 seconds into 28 seconds. It uses the campaign engine, shared meshes and shaders, a separately rendered stereo soundtrack, scripted camera positions and short captions. The cuts omit menus, travel and most of the second wave. The film ends during wave three. It shows a defence in progress.

| Time | Order and result |
| --- | --- |
| 0–6 s | Place four companies at the lower bend for 200 silver. Spend 80 on [two sets of heavier bows](Heavier-Bows.jpg). |
| 6–13 s | Follow [the Genoese advance](Genoese.jpg) and call a 24-arrow volley at the bend. Two companies are within reach. |
| 13–16 s | Buy Heavier bows II and Faster draw I. Fight through wave two and spend 40 silver on four stakes. |
| 16–21 s | Follow the lead knight through the turn at double speed. |
| 21–28 s | Call 48 arrows from all four companies. [Three of the four stakes are lost](The-Crossing.jpg). The last sampled state has 37 kills and 15 lives. |

## Handoff for Claude

Keep the existing game loop and data as the authority. The integration in [build.py](build.py) targets the packaged [Batch 15 game](../15-table-to-field/Yew-From-Table-to-Field.html). It checks each replacement point. Port the small renderer and input hooks against current main if the live interfaces have moved. Avoid transplanting the entire generated HTML into the production app.

- [scene.js](scene.js) projects game tiles, builds the shared mesh list and submits poses, projectiles and tile moisture. [web.js](web.js) manages WebGL buffers, reuses the Agincourt texture and rig payload, and adjusts resolution to frame cost. [prepare.py](prepare.py) shares the changes to the Batch 14 lighting shader between WebGL and offline capture.
- [land.js](land.js) and [terrain.glsl](terrain.glsl) derive earth, water, hedges, roads and cover from the map. [works.js](works.js) reads construction damage, pitch and upgrades. [actors.js](actors.js) animates the live roster, including unmarked English longbowmen, runners, mounted knights and commanders. [overlay.js](overlay.js) adds damage, morale and supply information.
- Keep the vertical scale from the current camera for picking, forecasts, panning and range rings. The inverse transform returns a point on the ground. Aim at the base of a tall model. The view uses an oblique orthographic projection. At very high crowd counts, units can share skeletal poses.
- [replay.cjs](replay.cjs) issues legal game orders on a fixed clock. [film.cjs](film.cjs), [hud.cjs](hud.cjs) and [finish.cjs](finish.cjs) render the edit. [cue.cjs](cue.cjs) and [score.py](score.py) synchronise the film mix with releases, hoof strikes and impacts. Live play keeps the existing audio.

## Verification

- The 390 × 844 browser check covered the route, placing a company, increasing range from 6.7 to 7.3, following the first enemy and switching graphics twice during wave one. Silver stayed at 210. The desktop check at 1280 × 720 placed three companies at Agincourt, switched to Line and called 36 arrows.
- [qa.cjs](qa.cjs) ran 27 waves across eight modes and six maps, including two ten-wave victories on the March to Calais. In the seeded comparison, adding eight rear companies **and** moving the commander to cover the baggage left 14 lives. The other defence kept 12. Fourteen of fifteen knights got through in the French opening. The sandbox ended in victory. Other modes received opening-wave checks.
- [test.cjs](test.cjs) checks that the packaged engine, data and short encounter are unchanged. It exercised 388 scene samples and 484,224 screen-to-tile round trips at four viewport sizes. Two replays agreed on 672 sampled states. These are scripted checks. Browser play was on a Mac. Physical phone performance and battery use remain unmeasured.

## Rebuild

From this folder, use Python 3 and Node 24. The game build uses Python's standard library. The tests require no additional Node modules.

```sh
python3 -B build.py
node test.cjs --compare
```

For the film, use NumPy, Pillow, @napi-rs/canvas 0.1.100, a local ANGLE build with SwiftShader on macOS and Blender 5.3. Set ANGLE_LIB_DIR to the directory with the ANGLE libraries if needed. NODE and BLENDER can point to alternate executable paths. Run `bash capture.sh` to regenerate and decode-check the H.264 and stereo AAC preview. Temporary outputs under tmp, frames and decoded, plus action.wav, are local build products.

The review branch contains the inputs under 04-longbowman, 13-shield-wall, 14-agincourt and 15-table-to-field. The Drive source archive includes the required subset in the same layout. Font licences are in game/assets/fonts.

## Next field test

Try the rear raid on a physical phone. Watch whether a player following cavalry in Pursuit notices the baggage attack in time. A useful next addition would be a small edge marker that points to an off-screen breach and takes the camera there with one tap. Measure sustained frame time through a crowded wave before choosing the default phone quality.
