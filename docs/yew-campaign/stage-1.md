# Stage 1 — 3D armies

The campaign renderer from `chatgpt/yew-review` study 16, The Bend at Crécy, is now a set of modules under `game/src/render/relief/`. The generated HTML, films and capture tools were left behind. The game loop and `game/data` still decide every rule.

## What landed

- `scene.js`, `land.js`, `terrain.glsl`, `works.js`, `actors.js`, `overlay.js`, `web.js`
- Supporting mesh builders the study concatenated: `forge.js`, `infantry.js`, `harness.js`, `visor.js`, `march.js`, `shield.js`, `destrier.js`, plus the patched lighting in `shaders.js`
- Assets: `game/assets/relief/quiver.gz`, `sky.jpg`, `loam.jpg`
- Painted canvas remains the fallback when WebGL 2 is missing or the context is lost. Pause → Battlefield switches views and remembers the choice.

## Choices

- 3D is on by default. The painted field is the fallback, matching the study.
- Pursuit is added to the camera cycle only while 3D is active.
- On a wide screen the battle uses the full width, up to 1280 px, so a desktop check is not a phone strip. Menus still sit in the same frame.
- Scottish archers, Cheshire archers, spearmen and Scottish men-at-arms use the existing bow, levy and harness skins. Horse types already share the destrier.
- `forge()` no longer returns the short-encounter `ground` helper. The campaign land builds its own height from the map.

## Maps checked

Headless Chrome at 390×844, WebGL 2 via SwiftShader. Each map drew its ground, cover and the commander or line. Crécy also showed two archer companies and Edward after a wave began.

Agincourt, Crécy, Harfleur, Poitiers, the Somme, Homildon, Shrewsbury, Verneuil, Patay.

Péronne uses the same renderer; it was not shot in this pass.
