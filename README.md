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
- `data/agincourt.js` holds every number: arrowheads against armour, archery rates and beaten zones, soil and mud, cavalry gaits, morale, the French and English units, the default deployment and the six waves.
- `render/battle3d.js` draws the simulation with the Arrowstorm assets: the rigged horses from `mount.js`, the longbowmen and billmen from `line.js` (now also used as free crowds), and the arrows from `salvo.js`.
- `render/fx.js` holds the mud, dust and sparks, and the soft shadows under men and horses.
- `fps/` is your own bow. `ballistics.js` is the flight, the aiming and the hit test; `stand.js` is the archer's eyes and hands. The player points at a man and the archer judges the height. Loosing within `BOW.perfectFor` seconds of full draw is a perfect shot: it flies true, hits hardest, and the player's company looses with it.
- `leaders` in each wave of `data/agincourt.js` names the men marked for the player's own bow. Bringing one down shakes the men behind him (`LEADERS`).
- `play.js` connects the simulation, the field, the sound (`audio.js`) and the HUD. `ACTS` and `wanted` decide which two orders the phone shows at any moment; the rest are in the tray.
- `node tests/watch.test.mjs` plays every chapter of Watch me play to its end. How it works: [docs/watch.md](docs/watch.md).
- `node tests/sim.test.mjs` plays the whole battle headless with two bots. A careless bot that looses at everything should lose; a bot that holds on armour, volleys horses and charges tired men should win.

### The campaign of 1415

`play.html#road` joins four battles into one march: Harfleur, Corbie, Béthencourt on the Somme, and Agincourt. Nine named companies carry their men, training, experience and arrows from one to the next. Agincourt can still be played on its own from the title screen.

- `data/battles.js` holds the three new battles in the same shape as `AGINCOURT`. `stakesPerMan`, `shop`, `arrivals`, `gate` and `look` are what sets them apart.
- `data/campaign.js` holds the roll of companies, the road between battles with its choices, and `CARRY`, the numbers for what carries over.
- `campaign.js` is the campaign's record and rules, with no page code: `hostOf` gives the simulation its army, `settle` takes back what is left. It is kept in this browser. A lost battle is fought again with the army as it was.
- `road.js` draws the map and the pages between battles. Each battle is a fresh page load.
- `render/scenery.js` gives each `look` its season, ground and landmarks: Harfleur's walls, guns and siege camp, Corbie's fields, the Somme and its broken causeway. Nothing tall is planted where the camera flies as a battle opens (`FLIGHTS`).
- `render/ground.js` paints each battlefield once, on the graphics chip, when the battle loads: field strips, roads and ruts from the tracks the French use, trampled ground, craters, and the shadows of everything with `userData.casts`. While you play it only adds grain, mud, puddles and light. The ground is flat (y = 0) wherever men fight.
- `render/plants.js` draws the trees, hedges, reeds and grass, and holds `Kit`, which builds a whole camp or wood as one mesh sharing one picture. `render/camp.js` uses it for tents, carts, wicker, fires, burnt houses and ships.
- `render/wind.js` is the one wind: gusts and cloud shadow are worked out once a frame into one small picture that the ground, grass, trees and water all read. It also blows leaves, chaff or ash across the field, and `stripAt` tells where the painted crop strips lie, so corn, sheaves and hedges stand where the paint says. If the strips in `ground.js` change, change `stripAt` too.
- `render/horizon.js` lays the country beyond the field, out to the skyline, and the rivers and floods.
- `assets/GroundGrain.webp` is the close grain of grass and earth. `python3 tools/grain.py` makes it.
- `data/choices.js` and `sim/choices.js` hold the decisions put to the player at Agincourt: walk forward or wait, and what becomes of the prisoners. `press` measures the breath the mud has left the French men-at-arms, which decides how a charge by the archers goes.
- `docs/campaign-history.md` says what is on record and what the game adds.
- `node tests/choices.test.mjs` checks the decisions at Agincourt.
- The other battles are chosen in `modes.js`. `data/crecy.js` is Crécy, `data/endless.js` makes the waves of the battle without end on either field, and `data/french.js` with `sim/french.js` and `french.js` is Agincourt from the French side. `render/crecy.js` draws the ridge and the light going; `render/ridge.js` bends everything drawn down the slope while the rules stay flat.
- `node tests/crecy.test.mjs`, `node tests/endless.test.mjs` and `node tests/french.test.mjs` play them headless.
- `node tests/campaign.test.mjs` marches the whole campaign headless with two bots.

Open `play.html?seed=7` to replay a particular battle.

### Installing on a phone

`play.html` is an installable web app. `manifest.webmanifest` names it and its icons, `install.js` runs the "Install on this phone" button, and `sw.js` keeps a copy of everything a visit loads so the game also opens without a signal. The network always comes first, so there is no cache version to change on release. The icon is an arrow planted in the mud, its feathers making the Y of Yew. `maskable-512.png` has the wider margins Android needs to cut the icon to a circle.

### Men, horses, walls and light

- `ManAtArms*`: the man-at-arms of 1415, made for Yew with Meshy: a visored bascinet, plate to the feet and no shield. The pale cloth in his paint is dyed for each man in the shader (`dye` in `line.js`), so one model serves every French house and the English cross of St George.
- `render/arms.js` holds weapons, coats of arms, horse cloths and pavises, all drawn in code. The French wear their lord's arms or plain wool. The English wear the red cross.
- `mount.js` dresses horses. Knights' horses have a steel plate on the head only, as was usual in 1415. Squires' horses have none.
- `render/arms1346.js` dresses the battles at Crécy: the lords' arms in full colour, banners, shields, bare-headed horses, the Genoese and King John's tied reins. Agincourt and the campaign do not use it.
- `render/folk.js` makes the plain men differ: each has a number, and from it come the dye of his clothes, his headgear, face, beard and build. It adds no draws beyond the kinds of headgear and downloads nothing.
- `render/helms1346.js` gives the men at Crécy open bascinets, kettle hats and a few great helms in place of their models' own heads. The faces are the archer's. Nothing extra is downloaded.
- `data/loading.js` picks the loading painting and fact. Crécy has its own set.
- `render/harfleur.js` builds the town: wall and towers, gate with drawbridge and portcullis, wet moat, timber bulwark, patched breaches and St Martin's church. The guns break the wall where they strike.
- `render/mood.js` sets the light. Each battle has two or three moments, and moves between them wave by wave.
- `assets/TownWall.jpg` was painted in code for Yew.

### Models from the Meshy community library

These models come from the Meshy community library, where shared models are CC0 (public domain), so they can ship in a paid game without credit. We thank their makers here all the same.

- `Stake.bytes`, `StakePaint.webp`, `StakeNormal.jpg`: "piquet" (meshy.ai/posts/01a25293-f757-7135-8d7f-cfeae9f39897), cut from 172k to 1k triangles.
- `Billman*.{bytes,jpg,png}`: the kettle-hat billman by Zion-Zangar (meshy.ai/posts/01a20a98-92b9-740c-aa1e-2dea6dfae194).

The billman and the man-at-arms below were fitted to the Arrowstorm `Bill` skeleton, so they use its idle, walking and fighting clips. Each has a full-detail mesh with a normal map for close views, and a distant mesh of about 3k triangles that `palette` paints one colour per triangle from `*FarPaint.png`.

## The title and the tutors

- `title.js` and `title.css` are the painted title. It does not build the battlefield; while the player reads it, `fetchAhead()` quietly loads the files the first battle needs. That list is `FIRST_FIELD`, so keep it true when a model or texture is renamed.
- `tutor.js` teaches while you play: one line at a time, with the right button lit and the battle slowed while it waits. What is taught, and when, is all in `data/tutor.js`. Each lesson is given once. The whole of the first battle at Harfleur is set out for a new player.
- Adam Hayward, Robert Ashdown and Jean Vasseur are invented. Their jobs are real ones: a centenar led a hundred archers.
- `node tests/title.test.mjs` checks the lessons and the files.

## Keeping it quick on phones

- `tools/lighten.mjs` makes the light files: `*Mini.bytes` (men seen from high up, about 450 triangles), `StakeFar.bytes`, `MountFar.bytes`, and the `.webp` pictures. After changing or adding a man, horse or stake, run `npm i --no-save meshoptimizer sharp && node tools/lighten.mjs`. A crowd drawn with `palette` needs its `Mini` file.
- `render/view.js` decides, for each man, horse and stake, whether the camera sees him and which model suits his size on screen. The camera is placed before anything is posed, and `place` must come before `animate`.
- `render/gait.js` makes every man on foot walk. `makeMan` gives him his own stride, sway, limp and habits from his number. `tread` works out each step from the ground he really covered: a foot that is down stays on its spot until he lifts it. It also runs, tires, stumbles in mud, strikes (`spar`) and shoots (`shoot`). `line.js` bends the leg to reach the foot. No walk is stored anywhere, so a new kind of soldier needs only a skeleton with the same joint names.
- `render/legs.js` gives the plain men proper hose and shoes, and hangs coats and skirts so that they follow the thighs.
- `render/hooves.js` does the same for horses: walk, trot, canter and gallop, with hooves that grip and riders who move with them. `strike` is the rider in a hand fight: he thrusts down with the lance while the horse shoulders and sidles.
- `render/horses.js` draws all horses together. `loadMounts` in `mount.js` is now only for Arrowstorm.
- The dead share one pose (`still`), so a field full of them costs little.
- `render/pace.js` watches the frame time. If it stays under 40 frames a second, the 3D picture is drawn with fewer pixels, and it goes back if that did not help. It also builds every shader before the loading screen lifts.
- `play.html` lists every module for early loading. `tests/preload.test.mjs` fails if the list falls behind the imports.

## Levels, medals and the chronicle

- `data/levels.js` makes a harder or easier copy of any battle's data, and the battle of the day. Fair hands back the battle untouched, so balance is tuned there.
- `data/honours.js` lists the medals and challenges. No challenge may ask for or reward the killing of the prisoners.
- `data/chronicle.js` gathers the history already in the battles, the road and `data/history.js` into pages to collect. Correct a fact where it lives, not there.
- `honours.js` keeps the record in the browser (`yew-honours-1`); `halls.js` and `halls.css` draw it.
- `node tests/honours.test.mjs` plays the rules through.
