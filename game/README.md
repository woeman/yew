# Yew: the game

A phone tower defence prototype. No build step: serve this folder and open `index.html`.

```
python3 -m http.server 8000      # then http://localhost:8000  (add ?mode=crecy etc. to jump in)
```

See `../docs/MODDING.md` for how it fits together and how to extend it.

## Art used

- `assets/art/title.jpg`, `field-agincourt.jpg`, `card-*.jpg`: ChatGPT concept art from the
  Yew Drive folder (title v2, painted ground field, style and camera tests, history card concept).
- `assets/sprites/*.png`: cut from the ChatGPT unit turnaround sheets in Drive (archer, billman, foot knight,
  mounted knight, banner, stake).
- `assets/art/ground-tile.jpg`: `yew-ground-tile-v2.png` from branch `chatgpt/art-fixes-3`.
- The GLB models on `chatgpt/art-fixes-3` are referenced in `data/units.js` and `data/enemies.js` (`model:`) for a
  future 3D renderer; this prototype draws in 2D.

## Painted campaign

The opening screen uses the original archer painting. The rain, arrow and gold fittings are drawn separately. The new map, landscapes, scenes, portraits and equipment are original AI-generated paintings for Yew.

- The interactive map uses `campaign-vellum.webp`. The mode pins in `data/modes.js` have fractional positions. Both the map and its marker layer follow the same bounds.
- The four `chronicle-*.webp` paintings are assigned in `data/history.js`. The existing sources and historical text are unchanged.
- The order icons and adviser portraits share `orders.webp`. See `src/ui/paint.js` for the four-by-four layout. The battlefield also uses the cart and crown from this sheet.
- `src/render/terrain.js` uses the painted tiles in `landscape.webp` to follow the map data. The camera, atmospheric layers and volleys use the simulation's coordinates. No external build step is needed.
- Cinzel and IM Fell English are bundled in `assets/fonts` with their SIL Open Font Licences.

Run `node tests/art.test.mjs` from the project root to check the art references. The simulation tests are in `tests/sim.test.mjs`.
