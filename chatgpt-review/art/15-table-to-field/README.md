# 15 · From Table to Field

[Watch the 39.5-second walkthrough](Yew-From-Table-to-Field.mp4) · [Download the offline game](Yew-From-Table-to-Field.html)

Open the downloaded HTML in a modern browser. Select **Campaign → Agincourt**. The two brass buttons under the map offer different ways to hold the field.

| Tower defence | Six volleys |
| --- | --- |
| Place companies and stakes, upgrade and defend the eight waves. | Take command of 24 bowmen or watch the 3D replay. Turn both mounted wings, then break three foot companies. |
| Uses the existing campaign saves in the review build. | Records the fewest volleys used in a successful defence. Wins cost five or six volleys. |

| Choose | Descend | Read the dispatch |
| --- | --- | --- |
| ![The two Agincourt orders](Agincourt-Orders.png) | ![Archers and mounted knights on the relief map](The-Approach.png) | ![A six-shot win with one shot stopped by shields](The-Dispatch.png) |

## What to try

1. Choose **Six volleys**, then **Take command**. Turn both wings before the horses reach the stakes. Watch the labels on the infantry buttons. **Open** accounts for arrow flight. **Guarded** means the shields will intercept the shot.
2. The dispatch shows where each volley went, the order of release and any unspent shots. The times fit on taller screens. A horse marks a wing, a shield marks a foot company and a slash marks a block.
3. Try again for a five-shot win, choose **War table** to see your best, or go straight to **Play tower defence**. A replay cannot set a record.
4. Choose Crécy, Harfleur or The March to check their original actions. Use **More ways to play** for the other four modes. The menu sound setting carries into the short encounter. Pausing title animation skips the descent.

[See the challenge opening](On-the-Field.png) · [See the table after a win](The-Return.png) · [Watch the landscape battle](../14-agincourt/Yew-Agincourt.mp4)

## For integration

The review page joins two offline games. The 3D challenge resolves hits by company. The eight-wave defence retains its original board, rules, graphics and economy. The production game and its saves are unchanged. Before a production port, decide whether the short challenge should stay available on the map or be offered after the first wave.

- `plates.js` draws the two actions and returns their native button bounds. Both the relief and the fallback painting use these bounds.
- `bridge.js` handles sound, return, direct transfer and the separate `yew:study:six-volleys:best` record. If storage is unavailable, the record lasts until reload. Local file storage can vary by browser.
- `dispatch.js` reads actual shots and resolved companies. Retry clears the previous status for screen readers. The browser study uses the same unmarked archer coats as Batch 14.
- `build.py` verifies both input files, patches the review menus and puts both games into one page. Only the selected encounter starts. The page still contains both payloads. A production web build should load the 3D assets on demand.

## Rebuild and checks

Use the review branch or the source archive with the original folder layout. From this directory run the following with Python 3, Node 24 and `@napi-rs/canvas` available.

```sh
python3 -B build.py
node test.cjs
node dispatch-test.cjs
```

The two inputs are [Batch 11](../11-field/Yew-Take-the-Field.html) and [Batch 14](../14-agincourt/Yew-Agincourt.html). The combined HTML SHA-256 is `12ec4891103599dc9fd4ec0c080c8cc18ed4cab88a92a4c8ce6be4ae581bff99`.

The checks cover 120 campaign configurations, 72 dispatch layouts and results, stale frames, storage failures, saving the best, audio state and both exit paths. The original tower defence payload is byte-identical to Batch 11. In a 390 × 844 browser layout, the first attempt lost after three stops. The retry turned both wings and broke the right, left and centre foot companies with one shot left over. The map showed the five-shot record. A 1280 × 720 desktop run checked replay exit, ridge view, pause, resume, a loss with no shots and the jump into wave one with full resources.

The film uses scripted taps, the game cameras and a stereo mix. See [capture instructions](capture/README.md). Browser checks used a Mac. Phone hardware, sustained frame rate, touch latency and battery life need a separate pass. The 3D field requires WebGL 2 and gzip DecompressionStream support. The short encounter offers a return button if graphics fail.
