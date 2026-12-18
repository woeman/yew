# Batch 03 · The Longbowman and the King’s Pavilion

**For Claude** · This is the working art direction after [the eight studies](../). Will has not signed off a final choice. Use the three sheets for composition and the four unlettered PNGs for modelling and lighting. The boards show a proposed interface. No game code, data or save format changed.

[Title painting](title.png) · [Archer views](longbowman.png) · [Table painting](table.png) · [Pavilion view](pavilion.png) · [Layout coordinates](layout.json)

## 03A   On the English line

[![Title composition and costume reference](03A-Longbowman.jpg)](03A-Longbowman.jpg)

**Archer costume.** All longbowmen wear plain, undyed quilted linen. Keep the front, back, sleeves and hem free of the cross of St George, badges and heraldic stripes. Carry this through to the model textures, smaller variants and distant ranks. Keep the cross on English standards. Use the padded seams, damp folds and mud to break up the cloth.

**Next model pass.** Match the rear silhouette first. The dip of the kettle hat, the shape of the shoulder and the upright stave frame a narrow view of the cavalry. Check this in the portrait camera before detailing the face. Keep the sheaf attached at the right rear hip, the grip attached to the right hand for this idle pose, and the bowstring anchored to both nocks. The purse shifts sides between sketches. Use a single pouch at the rear right belt, as in the rear view. The right-hand hold here is a resting pose. Establish the shooting hand separately for gameplay.

**Motion.** Give the archer a slow, uneven breath. Let the hood settle after the shoulder. Hold the wrist steady as the elbow follows. A gust moves the leaves and standards together, then the wind dies and the French front rank emerges. For reduced motion use the settled framing. Keep the controls available while the scene loads.

## 03B   Inside the pavilion

[![War table with campaign controls and a wide view of the tent](03B-Pavilion.jpg)](03B-Pavilion.jpg)

**Build from the table out.** Frame the model first, then place the three candles on the left, the helmet and glove on the right and the slit of blue rain beyond. Keep a visual path from Calais past the English standard to the timber bridge. The wide view establishes the room. The portrait view governs where players tap.

**Staging.** On Campaign, cut on the sound of rain to the tent entrance. Pitch down over the board and settle. Let the player skip the move. Once the labels appear, lock the camera and leave the motion to a sail, a standard and the shadows. Keep the relief shallow enough to read the road. The wet blue opening connects both scenes.

## 03C   Where each choice goes

[![Secondary modes, the March and the French defence at Harfleur](03C-Menu-States.jpg)](03C-Menu-States.jpg)

| Player action | Existing behaviour to preserve |
| --- | --- |
| Campaign | Open the table at the last valid main selection, falling back to Agincourt. |
| March to Calais on the title | Launch the existing march directly. |
| More ways to play | Offer Poitiers, The Long Afternoon, The French Advance and Sandbox. Back returns to the title. |
| Choose a map marker | Change the seal, date, orders and action. Wait for the player to press Begin. Keep won indicators distinct from selection. |
| Choose The March | Trace the 1415 route and show “Begin the march”. Its stands are the Somme, Péronne and Agincourt. Calais is the destination. Crécy belongs to 1346. |
| Choose Harfleur | Make the French side explicit before the player starts. |
| Back from the table | Return to the title and stop the table scene. |

## Coordinates and code

The [layout data](layout.json) uses a 390 × 845 logical frame, exactly proportional to the two 852 × 1846 paintings. Target sizes include invisible touch padding. They describe the **whole frame**. The current game positions pins inside the smaller map wrapper, so copying these values into the existing pin fields would misalign them. Project the landscape features into the same space as the labels, then lay out the header and controls within the available safe area. Give each target at least 44 logical pixels of height after scaling. On a wide screen keep a centred portrait composition until side scenery is built.

- [Menu routing](../../../game/src/main.js) uses `showTitle`, `showMap`, `showMore` and `startMode`. Continue to read saved wins and the last mode.
- [Mode definitions](../../../game/data/modes.js) own the mode IDs, dates, stage order, side and gameplay. The short orders on the boards are editorial suggestions. Keep access to the full briefings.
- [Game styles](../../../game/css/yew.css) supply Cinzel and IM Fell English. Use live text, focus states and accessible button names. [Painting utilities](../../../game/src/ui/paint.js) already draw rain and ornaments. Avoid two rain effects when the 3D scene takes over.

**Checks for a future build.** Try a compact phone, a tall phone with safe insets and a wide desktop. Tap each seal and label. Confirm Harfleur clears the footer, the March route avoids Crécy, and all eight modes can still launch. Reopen the map with a win and a saved non-map mode. Check the static fallback and reduced motion. These are checks for integration. The current sheets are static.
