# 02 — The Marshes of Caux

**Historical setting:** The Pays de Caux and Normandy coastal valleys — 8 to 13 October 1415.  
After taking Harfleur, Henry V marched north-east toward English-held Calais with around eight days' rations, crossing rain-soaked autumn fields, hedged sunken lanes, and flooded coastal valleys between Fécamp, Arques and the Bresle while French outriders shadowed the column (*Gesta Henrici Quinti*; Anne Curry, *Agincourt: A New History*).

![Marshes of Caux 3D overview](overview.jpg)

## Layout & Tactics

| Property | Value |
|---|---|
| Grid | `12 × 26` tiles (matches `game/data/maps.js`) |
| Winding route | **44.5 tiles** Euclidean (43 flow-field steps, cost 52.3) |
| Buildable archer spots | **127 tiles** (122 elevated `height ≥ 1`; 19 ridge `height = 2`) |
| 3D asset | [`caux-marsh-march.glb`](caux-marsh-march.glb) — 56,005 triangles, 4.38 MB |

- **Long winding enemy route:** French forces enter in the north-west autumn woodland (`S`), follow the upper hedged farm road east, descend into a broad waterlogged coastal fen (`x`, `speed: 0.5`) along two split-log corduroy causeways (`===`), cross a pegged timber footbridge over a marsh brook (`~`, `speed: 0.45`), climb a muddy ascent (`a`, `speed: 0.55`) onto southern autumn farmland, and wind west and south past a Norman stone barn (`h`) to the English camp line (`E`).
- **Archer positions:** Every switchback encloses an elevated firing terrace — the northern orchard ridge (`^`), upper Normandy hedgerow bluff (`H`, `^`), the **central elevated fen knoll** (`^`, height +2, commanding both corduroy causeways and the brook bridge), the south marsh escarpment (`^`, `H`), the farmstead ridge, and open autumn field flanks (`.`, `,`) beside the camp line.
- **Scenery:** Wet autumn ploughland furrows and harvest stubble fields, Normandy *bocage* hawthorn hedgerows, deep reflective marshland pools choked with reeds and cattails, half-sunken corduroy log causeways, a timber trestle footbridge, conical autumn hayricks, a carved stone wayside cross (*calvaire*), a half-timbered stone farmhouse and barn, planted oak stakes, arrow supply carts, and branching autumn oak, beech and willow woodland.

| Top-down (`art:` compatible) | Low line view (`CAMERAS.line`) |
|---|---|
| ![Top-down view](topdown.jpg) | ![Line view](line-view.jpg) |

## Loading in Yew

- **2D / simulation engine (`game/data/maps.js`):** Import [`map.js`](map.js) — `MAP.rows` uses only standard tile characters from `game/data/tiles.js` (`.`, `,`, `/`, `^`, `H`, `T`, `x`, `w`, `~`, `=`, `v`, `a`, `h`, `S`, `E`), and `topdown.jpg` aligns 1:1 to `[0..12] × [0..26]` for the `art` field.
- **3D renderer (glTF 2.0 / Three.js):** Load `caux-marsh-march.glb` (Y-up, 1 world unit = 1 tile). Tile `(tx, ty)` maps to world `(tx + 0.5, elevation, ty + 0.5)` with named Empty marker nodes (`Markers_Spawns`, `Markers_Goals`, `Markers_Route`, `Markers_ArcherSpots`, `Markers_Cameras`) and structured coordinates in [`map.json`](map.json).
