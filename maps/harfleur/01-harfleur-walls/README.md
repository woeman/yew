# 01 — The Siege of Harfleur

**Historical setting:** Harfleur, Normandy — 18 August to 22 September 1415.  
Henry V landed at the mouth of the Seine and invested the walled port of Harfleur. The French garrison dammed the river Lézarde to flood the western valley, forcing the English approaches onto dry eastern ground, across timber siege causeways, and against the battered limestone curtain walls and twin-towered gatehouse before the town fell on 22 September (*Gesta Henrici Quinti*; Anne Curry, *Agincourt: A New History*).

![Harfleur 3D overview](overview.jpg)

## Layout & Tactics

| Property | Value |
|---|---|
| Grid | `12 × 26` tiles (matches `game/data/maps.js`) |
| Winding route | **39.9 tiles** Euclidean (38 flow-field steps, cost 47.7) |
| Buildable archer spots | **75 tiles** (all elevated `height ≥ 1`; 8 ridge `height = 2`) |
| 3D asset | [`harfleur-walls.glb`](harfleur-walls.glb) — 45,795 triangles, 3.14 MB |

- **Long winding enemy route:** Attackers enter at the north-east siege camp (`S`), wind west around the flooded Lézarde marshland, double south and east around the outer barbican bastion, cross the eastern timber siege causeway, march west along the exposed counterscarp beneath the curtain walls, cross the oak drawbridge into the twin-towered gatehouse (`G`), and weave through cobblestone town streets (`_`) around half-timbered houses (`h`) to the inner square (`E`).
- **Archer & garrison positions:** Four stacked firing tiers — the north siege glacis (`/`), the raised outer barbican (`^`, `+1.2` range bonus), the stone curtain ramparts (`r`, positioned behind `#` for crossbows and wall-repairing masons), and inner town terraces (`/` and `^`) overlooking the cobblestone switchback.
- **Scenery:** Battered Norman limestone curtain walls with chamfered crenellations and wall-walk hoardings, corbelled cylindrical drum towers with conical slate roofs, the Gothic pointed-arch Porte de Montivilliers gatehouse with portcullis and chains, bombard damage rubble, English bombards with wicker gabions and canvas siege pavilions, flooded Lézarde marsh reeds, half-timbered Normandy town houses, and the spire of Église Saint-Martin.

| Top-down (`art:` compatible) | Low line view (`CAMERAS.line`) |
|---|---|
| ![Top-down view](topdown.jpg) | ![Line view](line-view.jpg) |

## Loading in Yew

- **2D / simulation engine (`game/data/maps.js`):** Import [`map.js`](map.js) — `MAP.rows` uses only standard tile characters from `game/data/tiles.js` (`#`, `G`, `r`, `_`, `h`, `w`, `x`, `=`, `v`, `/`, `^`, `T`, `S`, `E`), and `topdown.jpg` is cropped 1:1 to `[0..12] × [0..26]` for the `art` field.
- **3D renderer (glTF 2.0 / Three.js):** Load `harfleur-walls.glb` (Y-up, 1 world unit = 1 tile). Tile `(tx, ty)` maps to world `(tx + 0.5, elevation, ty + 0.5)` with named Empty marker nodes (`Markers_Spawns`, `Markers_Goals`, `Markers_Route`, `Markers_ArcherSpots`, `Markers_Cameras`) and structured coordinates in [`map.json`](map.json).
