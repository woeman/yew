# Yew · the title, campaign table and field

**Batch 16 · [The Bend at Crécy](16-bend/)** brings 3D troops, terrain and fortifications into the eight-mode tower defence study. [Watch the charge](16-bend/Yew-The-Bend.mp4) or [download the playable game](16-bend/Yew-The-Bend.html). The original painted view remains available in the pause menu.

**Batch 15 · [From Table to Field](15-table-to-field/)** connects the 3D Agincourt encounter to the campaign table. [Watch the portrait walkthrough](15-table-to-field/Yew-From-Table-to-Field.mp4) or [download the combined game](15-table-to-field/Yew-From-Table-to-Field.html). Select **Agincourt** and choose **Tower defence** or **Six volleys**. The two modes record results separately.

**Batch 14 · [The Battle of Agincourt](14-agincourt/)** puts the cavalry, infantry and longbowmen on one field. [Watch the cinematic](14-agincourt/Yew-Agincourt.mp4) or [see the six releases on a phone layout](14-agincourt/Yew-Six-Volleys.mp4). [Download the offline battle](14-agincourt/Yew-Agincourt.html), then choose **Take command** for the six-volley defence or **Watch the battle** for the 24-second replay.

**Batch 13 · [The Shield Wall](13-shield-wall/)** brings three French companies up to the stakes. [Watch the infantry](13-shield-wall/Yew-The-Shield-Wall.mp4), [see the phone run](13-shield-wall/Yew-Break-the-Line.mp4) or [play the four-volley drill](13-shield-wall/Yew-The-Shield-Wall.html). The [man-at-arms](13-shield-wall/Yew-Man-at-Arms.glb) ships with March, Brace, Stumble and Kneel clips.

**Batch 12 · [The First Charge](12-charge/)** is a separate 3D Agincourt encounter. [Watch the charge](12-charge/Yew-The-First-Charge.mp4), [see the phone controls](12-charge/Yew-Hold-the-Line.mp4) or [download the drill](12-charge/Yew-The-First-Charge.html). The [horse and rider](12-charge/Yew-Destrier.glb) include gallop and rear clips.

**[11 · Take the Field](11-field/)** preserves the eight-mode build before the short defence was added. [Play the full offline study](11-field/Yew-Take-the-Field.html) or [watch deployment and the second wave](11-field/Yew-Take-the-Field.mp4). This build includes the title, the working pavilion, four approaches and all eight game modes. It keeps saves separate.

[10 · The Descent](10-descent/) takes the camera from the selected landmark into a miniature battle. [See all four approaches](10-descent/Yew-The-Descent.mp4). [09 · The campaign in relief](09-campaign/) preserves the original [phone walkthrough](09-campaign/Yew-Campaign.mp4) and [close-up viewer](09-campaign/Yew-In-the-Round.html).

[08 · The King’s Pavilion](08-pavilion/) includes the room, light, sound and [tracking shot](08-pavilion/Yew-Pavilion.mp4). [07 · Before the volley](07-title/) preserves the earlier [title walkthrough](07-title/Yew-Title-Walkthrough.mp4) and painted campaign table.

[06 · The French line](06-weather/) includes the animated ranks, rigged longbowman, weather and sound. Watch the [portrait](06-weather/Yew-Dawn-Portrait.mp4) or [landscape](06-weather/Yew-Dawn-Landscape.mp4) film. [05 · The watch](05-title/) preserves the earlier camera study.

[04 · The longbowman](04-longbowman/) includes the skinned GLB, packed Blender source and [breathing, draw and release film](04-longbowman/Yew-Longbowman.mp4). [03 · Production references](03-direction/) covers costume, phone layouts, clean paintings and the proposed pavilion. [Exports](exports/) rebuilds the two PDFs and the concept ZIP.

These studies are isolated from the live game. The painted table remains available as a fallback when WebGL 2 is unavailable.

**Archer costume.** Keep every archer’s quilted linen unmarked on the chest, back, sleeves and hem. The cross of St George stays on English standards.

The boards below compare the eight concepts. Each letter links to the full PNG with its lettering baked in. The game and review remain in their original directories.

## 01   Title screens

[![Four title paintings](01-title/Yew-Title-Screens.jpg)](01-title/Yew-Title-Screens.jpg)

| Painting | What to carry into motion |
| --- | --- |
| [A · The Longbowman](01-title/01-A-The-Longbowman.png) | Let a breath lift the wet shoulder. The distant line appears as the mist thins between the stave and the helmet. |
| [B · The English Line](01-title/01-B-The-English-Line.png) | Stagger the release from one end of the formation to the other. The volley gives the distance scale. |
| [C · The Eve of Battle](01-title/01-C-The-Eve-of-Battle.png) | One man quietly binds a feather. Pick up the fire in puddles and on a few steel edges. |
| [D · The King’s Field](01-title/01-D-The-Kings-Field.png) | Shift the horse’s weight through the forelegs, then let a gust catch the standard. |

## 02   Campaign war tables

[![Four war table paintings](02-campaign/Yew-Campaign-War-Tables.jpg)](02-campaign/Yew-Campaign-War-Tables.jpg)

| Painting | What to carry into motion |
| --- | --- |
| [A · The Cartographer’s Table](02-campaign/02-A-The-Cartographers-Table.png) | An overhead itinerary keeps the route and names easy to follow. |
| [B · The King’s Pavilion](02-campaign/02-B-The-Kings-Pavilion.png) | The tent opening keeps the rain in sight. Candlelight catches the glove and helmet. |
| [C · The Carved Kingdom](02-campaign/02-C-The-Carved-Kingdom.png) | Give the ports, wooded ridges and cast armies shallow relief. Let one ship rock in the Channel. |
| [D · The March in the Rain](02-campaign/02-D-The-March-in-the-Rain.png) | Wagons follow the road. Let the damp at the edges creep into the paper. |

## Working direction

Start with **01A**. When the player chooses Campaign, carry the cold rain through the canvas opening of **02B** and settle on the modelled landscape of **02C**. Use the bright rim of the kettle hat and the curve of the yew stave to frame the distant riders. On the table, pick up the small English standard between the woods. This is a proposed pairing for the next pass. Will has seen all eight options.

These paintings predate the map layout check. The three names on the concept maps omit two playable choices. Keep **Agincourt, Crécy, Harfleur and The March** selectable. Calais is the destination. The 1415 itinerary bypasses Crécy. Keep Poitiers, The Long Afternoon, The French Advance and Sandbox under **More ways to play**. Retain the existing direct March shortcut when fitting the title.

The [menu handlers](../../game/src/main.js), [mode data](../../game/data/modes.js) and [review](../REVIEW.md) are the starting points for engineering. Keep the game’s real controls and text separate from the painting. Preserve saved wins, selection, back navigation and the distinction between beginning a battle and beginning the march.
