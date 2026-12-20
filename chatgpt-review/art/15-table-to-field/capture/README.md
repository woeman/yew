# From Table to Field | Portrait capture

This is a scripted 390 × 845 layout rendered at 480 × 1040. The output runs for 39.5 seconds at 24 fps. The rings show taps in this film only.

- The camera enters the pavilion and stops above Agincourt. It follows **Six volleys** down to the model on the table.
- At 8.625 seconds, the field opens. At 10.625 seconds, the player takes command. The six shots include a blocked centre volley.
- At 32.25 seconds, the dispatch records the result. The player returns to the table at 36.92 seconds with a personal best of six.

## Rebuild

Use a working checkout of the review branch. Start in the Batch 15 directory beside the built HTML. The commands use the same macOS ANGLE libraries, Node 24, @napi-rs/canvas, Python 3, Pillow, NumPy and Blender 5.3 as the earlier studies. Set NODE, ANGLE_LIB_DIR or BLENDER to override the defaults. Run these in order.

```sh
python3 -B build.py
bash capture/room.sh
bash capture/finish.sh
```

The scripts create a render directory and write Yew-From-Table-to-Field.mp4 next to the game. To check an existing export, run `bash capture/finish.sh inspect` with the render directory intact. The last step verifies frame count, dimensions, frame rate and four intervals of stereo audio. It also decodes 15 samples as JPEGs.

The room uses the Batch 11 meshes, camera functions and shaders. The moving buttons, brief, dispatch and final record come from the Batch 15 HTML. Batch 14 provides the entry and closing 3D poses, the first 519 gameplay frames of Yew-Six-Volleys.mp4 and the original uncompressed stereo soundtrack. The other cues come from the campaign page. The closing map uses the settled section of the camera render again. Timing and sound levels are authored for the film. Hardware performance and audio latency will vary.
