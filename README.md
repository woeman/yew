# Yew • Arrowstorm

[Play in a browser](https://woeman.github.io/yew/)

Hold the English line through three mounted charges under a black sun. This branch contains a standalone WebGL 2 edition of Arrowstorm, with the rigged characters, painted textures, animation clips and sound bank adapted from the Yew Unity project. The campaign on main is separate.

## Controls

- Choose two reinforcements before each wave. Unspent orders are assigned when the horn sounds.
- Hold anywhere on the battlefield or hold Space to keep shooting. Drag to prioritise a knight. Release in the violet band for a perfect shot. Every third consecutive perfect draw can follow an arrow in flight.
- Tap Volley or press V to call the longbows. By default a strong draw also calls the line if ready.
- Switch between first-person and overhead views with the camera button or C. Pause with the pause button or Escape to adjust automatic volleys, sound and arrow camera.
- Six breaches end a run. Best score and preferences stay in this browser.

## Running locally

Serve this directory using `python3 -m http.server 8000` and open http://localhost:8000/ in a recent browser with WebGL 2 enabled. No dependency installation, build step, remote fonts or API keys are needed. On GitHub Pages the source is this branch at the root. Keep .nojekyll in place.

The entry point is main.js. World rendering, animated cavalry, the English line, the bow, projectile simulation and audio are split into world.js, mount.js, line.js, bow.js, salvo.js and audio.js. Units use metres. Positive Z points towards the defenders.

Three.js is distributed under the MIT licence, see THREE-LICENSE.txt. Font licences for Cinzel and IM Fell English are in assets/.

## Tower defence build (in development)

`play.html` is the new top-down tower defence game: you command the English army at Agincourt from a three-quarter camera above a full 3D field, and Arrowstorm stays in `index.html` as the arcade mode. It is a development build and is not linked from the title screen yet.

- `sim/battle.js` is the whole battle simulation in plain JavaScript, with no drawing. Metres and seconds; the English line is at z = 0 and the French start at z = -260.
- `data/agincourt.js` holds every number: arrowheads against armour, archery rates and beaten zones, soil and mud, cavalry gaits, morale, the French and English units, the default deployment and the five waves.
- `render/battle3d.js` draws the simulation with the Arrowstorm assets: the rigged horses from `mount.js`, the longbowmen and billmen from `line.js` (now also used as free crowds), and the arrows from `salvo.js`.
- `play.js` connects the simulation, the field and the HUD.
- `node tests/sim.test.mjs` plays the whole battle headless with two bots. A careless bot that looses at everything should lose; a bot that holds on armour, volleys horses and charges tired men should win.

Open `play.html?seed=7` to replay a particular battle.
