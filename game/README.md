# Yew: the game

A phone tower defence prototype. No build step: serve this folder and open `index.html`.

```
python3 -m http.server 8000      # then http://localhost:8000  (add ?mode=crecy etc. to jump in)
```

See `../docs/MODDING.md` for how it fits together and how to extend it.

## Art used

- `assets/art/title.jpg`, `campaign-map.jpg`, `field-agincourt.jpg`, `card-*.jpg`: ChatGPT concept art from the
  Yew Drive folder (title v2, campaign map UI concept, painted ground field, style and camera tests, history card concept).
- `assets/sprites/*.png`: cut from the ChatGPT unit turnaround sheets in Drive (archer, billman, foot knight,
  mounted knight, banner, stake).
- `assets/art/ground-tile.jpg`: `yew-ground-tile-v2.png` from branch `chatgpt/art-fixes-3`.
- The GLB models on `chatgpt/art-fixes-3` are referenced in `data/units.js` and `data/enemies.js` (`model:`) for a
  future 3D renderer; this prototype draws in 2D.
