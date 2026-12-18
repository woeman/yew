# 08 · The King’s Pavilion

[Watch the 16-second tracking shot](Yew-Pavilion.mp4) · [Explore nine views](../09-campaign/Yew-In-the-Round.html) · [Play the campaign](../09-campaign/Yew-Kings-Pavilion.html)

![The war table and the route to Calais](../09-campaign/Pavilion-Wide.jpg)

## What to look for

Start at table height. The candles pick out the brass, the ridges of the sea and the rolled rim of the kettle hat. Look through the opening in the tent for the rain and the flags outside. The warm light inside and the blue daylight outside tie this room to the battlefield at dawn.

The small ships, English line, windmill and bridge belong to the [campaign relief](../09-campaign/). Every longbowman wears unmarked cloth. Keep English crosses on standards and sails.

## Building the room

- `forge.js` builds the geometry. `pavilion.js` sets the table, tent and camp. `heirlooms.js` supplies the objects on the table. `lights.js` provides the shaders.
- The campaign assembles the scene in `stage.js`. Its WebGL renderer, camera and portable [GLB](../09-campaign/Yew-Pavilion.glb) exporter live with [Batch 09](../09-campaign/). Edit those source files and rebuild both HTML files to keep the same room in the game and the viewer.
- Run `python3 pavilion_audio.py` here with NumPy to regenerate the original 16-second seamless rain, canvas, candle and distant camp mix. The film uses stereo `hall.wav`. The interactive pages use mono `hall-mobile.wav`. The short `enter.wav` marks the change of space.
- The film follows a separate camera path through the scene at 864 × 486 and 20 fps. The game uses a shorter approach so a player can choose a battle quickly. See [replay instructions](../09-campaign/README.md#render-the-films) for the full capture process.
