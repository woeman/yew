# 11 · Take the Field

[Play the offline game](Yew-Take-the-Field.html) · [Watch the portrait film](Yew-Take-the-Field.mp4) · [See every campaign approach](../10-descent/Yew-The-Descent.mp4)

Download the HTML and open it in a modern browser. It includes the game, art, fonts and audio. Sound starts off. Enable it at the title or in the pause menu. The 3D scenes require WebGL 2. The campaign has a painted fallback.

| Crécy · read the bends | Agincourt · place a company | Agincourt · loose a volley |
| --- | --- | --- |
| ![Winding route in gold](Crecy-Routes.jpg) | ![Brass sight, price, position and range](Archer-Placement.jpg) | ![Incoming cavalry and arrows](First-Volley.jpg) |

## Try it

1. Enter **Campaign** and select **Crécy**. Begin, dismiss the history card and look at the route down the ridge. Tap **Hide routes** to compare the unmarked terrain. On compact layouts and in Sandbox, use the route setting in the pause menu.
2. Return to the table through **Leave the field**. At Agincourt, choose Archers and hold a buildable tile. The sight shows your tile, price and effective range. Slide to another square, then release to place. Drag off the field to cancel. On a keyboard, Escape also cancels a held placement. The sight is for the Field camera during preparation. Other views retain panning.
3. Compare the first two waves. Single gold chevrons mean foot. Paired red chevrons mean horse. Forked flags mark entry points for special groups. Paths end at a goal or the first solid defence. Recheck after placing stakes. The forecast disappears when the wave starts.
4. Turn on sound and listen for the horn, hoofbeats and strings. Hit **Loose!** and tap the field within bow range. A concentrated volley temporarily softens individual shot sounds.

## How to read the forecast

The overlay samples the engine’s movement costs and likely targets on a copy of the board. A wide front can admit several routes. The translucent wash shows the possible lanes and the lines show representative paths. Enemies can deviate, stop to shoot or move after a defence falls. A flank order uses the main entrance if the map has no flank spawn. The flag stays at the actual entry. In The French Advance, muster troops first. Sandbox can spawn enemies outside the wave schedule.

## Integration notes

- `build.py` assembles a single offline page. It reads the same game files and Batch 07 packer as the previous build. It keeps the study’s save prefix and removes the old painted cross from the archer sprite overlay. The production game files, simulation, balance, purchases and sale values are unchanged.
- `brass.js` calculates button rectangles and draws the field interface. Real buttons remain over their painted targets. The header and orders stay the same height across a wave change. The compact fallback and scrolling Sandbox keep the previous controls. `field.css` places the native elements. Keep keyboard focus, names and active states when porting.
- `scout.js` reads the next formation, terrain, structures, adaptive decisions and flow fields. `aim.js` uses the existing cost and range functions with a temporary unit. It routes a valid release through the original placement handler exactly once. A small slip stays on the initial square. An intentional drag tracks the selection with a narrow margin at shared edges.
- `signals.js` observes the shot list, moving horses and game events. `foley.js` limits overlapping notes on the existing sound bus. `python3 foley.py` regenerates the seven original PCM cues with NumPy. The browser uses the same mute setting at the title and in battle.

## Checks

Run from this directory with the repository or source archive layout intact. The build uses Python 3, Pillow and Node. The tests use Node 24 and `@napi-rs/canvas`. [Capture instructions](../10-descent/README.md#recreate-the-films) cover the videos.

```sh
python3 -B build.py
node verify.cjs
node validate.cjs
node scout-test.mjs
node aim-test.cjs
node verify-battles.mjs
node record.mjs test
```

The menu tests cover approach, skip, a delayed frame, return, motion settings, direct March and the four secondary modes. The map tests cover 104 selections across 26 viewport configurations. Forecast tests cover 52 preparations across the eight modes. Gesture tests include 11 px and 13 px slips, cancel events, invalid ground, low funds, reserves, repeated stakes, panning, hero and volley. Engine comparisons use 325 seeded steps per mode.

The capture starts with six archer companies. Five survive the first wave with 20 lives remaining. The input script places another company and four sets of stakes, starts wave two, changes speed and calls a volley. The recording uses the embedded engine and canvas with simulated input. The films are offline renders at 24 fps. Physical iPhone and Android checks of latency, safe areas, speaker balance and battery use remain open.
