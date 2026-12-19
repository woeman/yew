# 10 · The Descent

[Watch the four approaches](Yew-The-Descent.mp4) · [Play the combined study](../11-field/Yew-Take-the-Field.html) · [Field controls](../11-field/)

![A miniature volley above the gap between the two armies](Agincourt-Volley.jpg)

## From the table into battle

Choosing a marker moves the seal. Pressing **Begin** starts the field loading beneath the table. The camera pitches from the exact current map pose towards the landmark over 2.85 seconds. The name, date and side appear just before the game takes over.

| Destination | What moves |
| --- | --- |
| Crécy | Windmill sails turn over the ridge. |
| Harfleur | Boats rock at the quay. The title identifies the French garrison. |
| The March to Calais | A covered wagon crosses the arched bridge towards the north bank of the Somme. |
| Agincourt | Eighteen shafts leave the English line in staggered flight. Each shaft follows the tangent of its arc. The longbowmen wear unmarked coats. |

Tap the view, click **Skip** or press Enter, Space or Escape to finish the approach. Reduced motion and the painted fallback go straight to the field. The direct March shortcut still bypasses the table. The introductory history cards are available in the game.

## Source

- `approach.js` shares a camera path and caption painter between the app and capture. The camera ends on a different subject for each battle.
- `tableau.js` adds arrow geometry to the worker and tags one wagon in the existing mesh. The vertex shader uses a pair of progress values. The small volley has no gameplay effects.
- `depart.js` owns the approach and handoff. It handles either order of completion, keeps the battle frame inert during the move and restores focus on arrival.
- [The builder](../11-field/build.py) combines these modules with the previous title and pavilion. Batch 09’s portable model remains the earlier scene. The new motion runs in the WebGL study.

## Recreate the films

Run from this directory in a disposable copy. The renderer targets Linux Mesa with EGL, GLES 3 and a surfaceless context. It runs the same shaders as the web page. Use Python 3 with Pillow and NumPy, Node 24 with `@napi-rs/canvas`, and FFmpeg with H.264 and AAC. A font directory of matching TTFs can be supplied through `YEW_FONT_DIR` to the wide caption renderer if needed.

```sh
python3 -B ../11-field/build.py
node shots.cjs | python3 -u render.py agincourtWide crecyWide harfleurWide marchWide agincourt
node print.cjs
python3 compose.py
node ../11-field/record.mjs
python3 compose.py field
```

The wide edit cuts between four selections. It omits the skip control, shortens the wait at each marker and mixes the horn selectively. The phone edit moves from the Agincourt approach to preparation for wave two. The input script dismisses the first briefing and completes wave one between those shots. The interface and field in that edit come from the playable code. Keep the temporary image sequences, `mix.wav`, `scenes.json` and `cues.json` out of commits.
