# Harfleur-to-Somme 1415 — 3D Campaign Maps

Three realistic low-poly 3D battlefields tracing the 1415 campaign before Agincourt: the siege of Harfleur in late summer, the wet autumn march across the Pays de Caux coastal marshes, and the river crossings of the Somme at Béthencourt and Voyennes.

Built in realistic low-poly style (smooth sculpted organic terrain, continuous procedural PBR textures, angled medieval architecture and branching autumn woodland — no cubes, voxels, blocky terrain or pixel textures) and matched 1:1 to how Yew loads maps on `main` (`game/data/maps.js`, `game/data/tiles.js`, `game/src/engine/map.js`, `game/data/cameras.js`).

## Campaign Maps

| Stage | Map | Date (1415) | Route length | Archer tiles | 3D Model |
|---|---|---|---|---|---|
| 1 | [01 — The Siege of Harfleur](01-harfleur-walls/README.md) | 18 Aug – 22 Sep | 39.9 tiles (cost 47.7) | 75 (75 elevated) | `harfleur-walls.glb` (45.8k tris, 3.14 MB) |
| 2 | [02 — The Marshes of Caux](02-caux-marsh-march/README.md) | 8 – 13 Oct | 44.5 tiles (cost 52.3) | 127 (122 elevated) | `caux-marsh-march.glb` (56.0k tris, 4.38 MB) |
| 3 | [03 — The Fords of the Somme](03-somme-crossings/README.md) | 13 – 19 Oct | 42.2 tiles (cost 52.2) | 113 (112 elevated) | `somme-crossings.glb` (51.0k tris, 3.85 MB) |

| 01 — Harfleur | 02 — Marshes of Caux | 03 — Fords of the Somme |
|---|---|---|
| ![Harfleur](01-harfleur-walls/overview.jpg) | ![Caux](02-caux-marsh-march/overview.jpg) | ![Somme](03-somme-crossings/overview.jpg) |

## Matching Yew's Map Loader

- **12 × 26 portrait tile grid (`rows`):** Every map's `map.js` exports a `MAP` object with 26 strings of 12 characters using only valid tile definitions from `game/data/tiles.js`. `loadMap(g, mapId)` and `getField(g, move, 'goal')` in `game/src/engine/map.js` load and pathfind across all three maps with zero engine modifications.
- **2D fallback (`art`):** Each map ships an exact orthographic `topdown.jpg` cropped to `[0..12] × [0..26]`, matching how `game/data/maps.js` (`agincourt.art`) overlays gameplay onto painted terrain.
- **3D glTF 2.0 convention (`model`):** Matches the `.glb` asset convention referenced in `game/data/units.js` and `game/data/enemies.js` and camera framing in `game/data/cameras.js`:
  - Right-handed glTF Y-up, **1 world unit = 1 Yew tile**.
  - Playable battlefield spans `X ∈ [0, 12]`, `Z ∈ [0, 26]` (enemy entry `S` at `Z = 0`, defended line `E` at `Z = 26`, elevation along `+Y`, camera behind `E` looking toward `-Z` = `yaw: 0`).
  - Seamless sculpted countryside extends to `X ∈ [-13, 25]`, `Z ∈ [-14, 40]` so low-pitch cameras (`CAMERAS.line`, `pitch: 22°`) never clip to an empty edge.
  - Each `.glb` includes named Empty marker nodes (`Markers_Spawns`, `Markers_Goals`, `Markers_Route`, `Markers_ArcherSpots`, `Markers_Cameras`) and a matching `map.json`.
- **Drop-in bundle:** [`index.js`](index.js) exports `HARFLEUR_MAPS` (ready to spread into `game/data/maps.js`) and `HARFLEUR_CAMPAIGN_STAGES` (ready for `game/data/modes.js`).
