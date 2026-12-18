# Yew field notes

[Ranked review](REVIEW.md) · [Run log](PLAYTHROUGH.md) · [All 23 captures](screenshots/)

**Build** — [woeman/yew at 5d24aac](https://github.com/woeman/yew/tree/5d24aacc72d7bf234447f017260f5b3313c2b8ac/game), 18 December 2026 review. The root README and game README point to the game directory. Neither links a deployment. The public [Yew page](https://woeman.github.io/yew/) opened a different game, *Arrowstorm*, with three cavalry charges. The hosted game subdirectory returned 404. All gameplay findings here concern the eight-mode repository version, *The Longbow*.

## What was tested

| Mode | Runs | Furthest result |
|---|---:|---|
| Agincourt | 84 | Won 8/8, including phone and desktop layouts |
| Crécy | 5 | Won 7/7, full lives |
| Harfleur | 2 | Won 6/6, five lives |
| March to Calais | 3 | Won 3 + 3 + 4, best 16 lives |
| Poitiers | 4 | Won 5/5, full lives |
| The French Advance | 79 | Won 3/3, including a 12.05-second raider run |
| Sandbox | 7 | All six fields, every enemy type and all six weather settings |
| The Long Afternoon | 4 | Cleared 63, lost on 64 |
| **Total** | **188** | **All eight modes** |

### Test conditions and limits

The environment blocked the local HTTP listener, and the browser would not open local files. I ran the downloaded JavaScript directly in Node 24. The test harness lived outside the game. I checked the downloaded runtime files against the Git blob IDs at the commit above. I also ran the repository’s simulation and art tests separately. The art check passed and the simulation produced outcomes for all eight modes. Those smoke tests do not establish balance.

- **Six control runs** used the original `src/main.js` screen, menu, sheet, canvas pointer and animation callbacks. A small in-memory DOM supplied the elements, events, storage, bounds and timer clock. Button actions used the game’s handlers. Field actions used pointer-down, move and release in screen coordinates. The device tests used the CSS dimensions below, a 50 ms frame step and the game’s own 1×, 2× or 3× speeds. Only selected frames were painted. This preserved gameplay updates while skipping intermediate drawing. The rain and temporary visual markers can therefore appear at different points in their animation.
- **182 accelerated runs** called the engine with its own map, budgets, action checks, spawn queues, damage and victory conditions. The run log gives the strategies and seeds. Automated aiming, especially a timed shot at the rear in Endless, can be more precise than a thumb. Seeds control gameplay, while cosmetic randomness can differ. Replays for diagnostics and pictures are excluded from the counts. The Endless capture replay matched all 64 wave records.
- **Screenshots** are direct crops of the live battlefield canvas, rendered by Yew’s own Canvas 2D renderer through `@napi-rs/canvas`. I removed the regions reserved for the HTML controls and saved indexed PNGs. The opening title, map, buttons and result sheets are HTML and absent from these images. There are no reconstructed menus or annotated mock-ups.
- **Limits** — No physical handset, browser CSS layout, safe-area insets, OS gestures, frame-rate, battery or speaker measurements. Screen-size findings cover the field, camera and input logic. Comments on HTML control layout come from the CSS and handler behaviour. I found no audio playback implementation or sound assets in this build. The separate Arrowstorm sound toggle was outside this review.

| Test surface | Game width | Top / bottom reserved | Field tile in CSS pixels |
|---|---:|---:|---:|
| 390 × 844, 2× pixel density | 390 | 53 / 149 | 24.69 |
| 375 × 667, 2× | 375 | 45 / 126 | 19.08 |
| 320 × 568, 2× | 320 | 45 / 126 | 15.27 |
| 1440 × 900, 1× | 530 centred | 53 / 149 | 26.85 |

These values follow [the layout rules](../game/css/yew.css) and [Renderer.fit](../game/src/render/canvas.js). The 12-by-26 field is height-limited in every test above. Line and Commander zoom to spans of eight and six and a half tiles. At 390 px wide those give 48.75 and 60 px tiles.

## Screenshot index

Times begin at the start of the indicated wave. The entries follow the run log, then the extended survival attempt.

| Capture | Run | What to look for |
|---|---|---|
| [01-deployment.png](screenshots/01-deployment.png) | A1 · build | Four companies and the placement grid before the stake line. |
| [02-first-wave.png](screenshots/02-first-wave.png) | A1 · W1 | 9.05 s. The approach favours the right edge of the field. |
| [03-cavalry.png](screenshots/03-cavalry.png) | A1 · W2 | 6.15 s. Mounted and dismounted troops meet the six-stake formation. |
| [04-line-view.png](screenshots/04-line-view.png) | A2 · build | Panned Line camera on desktop, Henry above two stake positions. |
| [05-rolling-barrage.png](screenshots/05-rolling-barrage.png) | A2 · W4 | 28.70 s. The second commanded volley of the wave. |
| [06-final-wave.png](screenshots/06-final-wave.png) | A2 · W8 | 34.60 s. All 71 entrants are on the field, with two rear companies. |
| [07-commander.png](screenshots/07-commander.png) | A3 · W2 | 9.15 s. Close view of Henry and the approaching horse. |
| [08-massed-bows.png](screenshots/08-massed-bows.png) | A3 · W8 | 18.90 s. A 204-arrow order, shortly before the right side collapses. |
| [09-crecy-entry.png](screenshots/09-crecy-entry.png) | C4 · W6 | 6.03 s. All six companies up by the entry. The valley below is empty. |
| [10-winding-valley.png](screenshots/10-winding-valley.png) | C5 · W3 | 15.03 s. A ridge defence lets the column wind down the road. |
| [11-last-charge.png](screenshots/11-last-charge.png) | C5 · W7 | 18.00 s. Fog and failing light reduce contrast. |
| [12-hedged-lanes.png](screenshots/12-hedged-lanes.png) | P3 · W5 | 10.03 s. The three lanes, hedges and gaps in the stake line. |
| [13-harfleur-night.png](screenshots/13-harfleur-night.png) | H1 · W4 | 19.00 s. A lamp beside the gate draws the eye in the dark. |
| [14-breached-walls.png](screenshots/14-breached-walls.png) | H1 · W6 | 25.00 s. No wall or gate survives. The defenders fight in the open. |
| [15-somme-fords.png](screenshots/15-somme-fords.png) | M1 · Somme W2 | 7.03 s. The river channels the attack into two fords. |
| [16-peronne.png](screenshots/16-peronne.png) | M1 · Péronne W2 | 6.33 s. Archers cover the road from either side. |
| [17-baggage-raid.png](screenshots/17-baggage-raid.png) | M1 · Agincourt W3 | 5.23 s. The first man has just entered behind the rear guard. |
| [18-french-advance.png](screenshots/18-french-advance.png) | F9 · W3 | 0.20 s. Look at the bottom edge for the first attacker. The entire English defence is upfield. |
| [19-burning-pitch.png](screenshots/19-burning-pitch.png) | S7 · custom | 7.25 s. Clear weather, fire arrows and two pitch ditches. |
| [20-endless-wave-48.png](screenshots/20-endless-wave-48.png) | E3 · W48 | 116.70 s. A forward volley from the left wing in Line view. |
| [21-endless-wave-52.png](screenshots/21-endless-wave-52.png) | E3 · W52 | 6.45 s. Of 540 ordered arrows, 528 are airborne at the rear. |
| [22-endless-wave-60.png](screenshots/22-endless-wave-60.png) | E3 · W60 | 50.65 s. The peak of 221 enemies at once, with one life left. |
| [23-last-life.png](screenshots/23-last-life.png) | E3 · W64 | 18.25 s. Right corner, one simulation step before defeat. |

## Checks for the next build

1. Replay F9 and M1. A rear attacker should have to reach the baggage, and the garrison should have enough time to intercept. Verify that front attackers still count when they cross the line.
2. Repeat C1, C4 and C5 on seed 1346. Record the first incoming bolt, first return shot, how many enemies round each bend and W1 losses. A successful fix leaves a reason to cover the ascent.
3. In A3, keep a company sheet open during the approach and watch its quiver. Test one dry, one moving, one broken and one healthy company against the same aim point. Compare the predicted and actual count.
4. On a real small phone, buy on a cell boundary with a slow thumb release, cancel a pan and rotate with the unit panel open. Check that the panel, pause and history card return to the right state. Try scrolling all ten Sandbox tools.
5. Record actual frame times during the W52 rear volley and W60 crowd on a mid-range phone. Profile targeting, morale scans, projectile landing and canvas painting separately before changing the art. Use the same wave and formation after optimisation.
