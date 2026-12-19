# 03 — The Fords of the Somme

**Historical setting:** Béthencourt and Voyennes on the River Somme, Picardy — 13 to 19 October 1415.  
Finding the tidal ford of Blanchetaque held in strength, Henry V marched upstream along the marsh-braided Somme valley shadowed by the French across the water. On 19 October English scouts located two broken causeways and gravel fords near Béthencourt and Voyennes, which the army patched with timber beams and fascines to cross under threat of French attack (*Gesta Henrici Quinti*; Anne Curry, *Agincourt: A New History*; Juliet Barker, *Agincourt*).

![Fords of the Somme 3D overview](overview.jpg)

## Layout & Tactics

| Property | Value |
|---|---|
| Grid | `12 × 26` tiles (matches `game/data/maps.js`) |
| Winding route | **42.2 tiles** Euclidean (42 flow-field steps, cost 52.2) |
| Buildable archer spots | **113 tiles** (112 elevated `height ≥ 1`; 19 ridge `height = 2`) |
| 3D asset | [`somme-crossings.glb`](somme-crossings.glb) — 50,961 triangles, 3.85 MB |

- **Long winding enemy route:** Attackers enter on the northern Picardy autumn road (`S`), sweep west beneath chalk hedgerows, cross the northern Somme channel over the **patched stone-pier causeway** (`~`, `speed: 0.45`), trudge east across the **central Somme marshland eyot** (`x`, `speed: 0.5`), splash across the **shallow Voyennes gravel ford** (`~`, `speed: 0.45`), climb the muddy south bank ascent (`a`, `speed: 0.55`), and loop west and south-east around a riverside cottage (`h`) and chalk ridge into the English bridgehead (`E`).
- **Archer positions:** Commanding northern Picardy bluffs (`^`), an elevated dry willow knoll (`^`, height +2) directly on the central Somme marsh island overlooking both crossings, south-bank chalk cliffs (`^`, `H`) enfilading the Voyennes gravel ford, and the Voyennes cottage ridge plus open autumn bridgehead flanks (`,`).
- **Scenery:** Braided cold slate-teal Somme river channels, broken medieval limestone bridge piers with pointed triangular upstream cutwaters spanned by lashed oak beams and willow fascine bundles, a shallow cobble-and-gravel ford lined with angled wooden guide stakes and white-water riffles, reed-and-cattail river marshland, pollarded bankside willows, autumn Picardy ploughed slopes and hedgerows, a half-timbered riverside cottage and barn, planted oak stakes, and English supply carts.

| Top-down (`art:` compatible) | Low line view (`CAMERAS.line`) |
|---|---|
| ![Top-down view](topdown.jpg) | ![Line view](line-view.jpg) |

## Loading in Yew

- **2D / simulation engine (`game/data/maps.js`):** Import [`map.js`](map.js) — `MAP.rows` uses only standard tile characters from `game/data/tiles.js` (`,`, `/`, `^`, `H`, `T`, `w`, `~`, `x`, `=`, `v`, `a`, `h`, `S`, `E`), and `topdown.jpg` aligns 1:1 to `[0..12] × [0..26]` for the `art` field.
- **3D renderer (glTF 2.0 / Three.js):** Load `somme-crossings.glb` (Y-up, 1 world unit = 1 tile). Tile `(tx, ty)` maps to world `(tx + 0.5, elevation, ty + 0.5)` with named Empty marker nodes (`Markers_Spawns`, `Markers_Goals`, `Markers_Route`, `Markers_ArcherSpots`, `Markers_Cameras`) and structured coordinates in [`map.json`](map.json).
