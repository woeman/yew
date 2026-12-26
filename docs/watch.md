# Watch me play

The game plays itself, for real, and a camera goes about the field. Open `play.html?watch=1`, or press "Watch a battle" on the title.

| Address | What it does |
|---|---|
| `play.html?watch=1` | A different style each time |
| `&style=campaign` | The road to Agincourt: four battles in a row, about 22 minutes |
| `&style=ridge` | Crécy from late sun into the dark, a short line of well trained men, slow camera |
| `&style=storm` | The battle without end on the ridge, as many archers as the crowns will buy, quick cuts |
| `&style=bowman` | Agincourt from behind one man's bow |
| `&style=lords` | Agincourt from the French side |
| `&chapter=2` | One battle of a style by itself, from 1 |
| `&seed=7` | The same battle again |
| `&tv=1` | Inside the channel: keys and taps are ignored |

Outside the channel any key, tap or stick goes to the title.

## How it is made

- `watch/guard.js` runs before everything else. It turns off writing to the browser's storage, so a watched battle can never touch a player's army, scores or settings, and it keeps input from the game.
- `watch/styles.js` lists the styles, their chapters, and which waves are shown.
- `watch/bot.js` is the player. It places, buys, trains and orders through the same functions as the buttons, at the same prices. It has no page in it.
- `watch/shots.js` is the camera: each shot is a function from time to an eye and a target. `clear` lifts the eye over ranks, carts and woods.
- `watch/run.js` tells the chapter: painting, map, film, the army drawn up, waves, the end.
- `watch/shell.js` holds a style of several battles. Each battle is a frame of its own, thrown away when it is over.
- The army of a later battle on the road has really fought the earlier ones (`armyFor`), unseen.
- A wave that is not shown, or that drags on, is fought behind a dark screen at full speed.

`node tests/watch.test.mjs [style]` plays every chapter to its end without drawing.

## Talking to the channel page

The page sends to its parent, on `https://woeman.github.io` or its own origin: `{app:'watch', event:'ready', game:'yew', style, seconds}`, `{event:'chapter', title}`, `{event:'ended'}` (the last picture stays), `{event:'failed', reason}`. It listens for `{app:'watch', do:'play'|'pause'}` from the same places.

## Pictures for checking

A push to a `claude/` branch with `[shots]` in the message runs `.github/workflows/watch.yml`: it plays the stretches in `tools/watch/jobs.json` in a real browser on a clock of its own. `sh tools/watch/fetch.sh owner/repo branch folder` brings the sheets back.
