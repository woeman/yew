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
