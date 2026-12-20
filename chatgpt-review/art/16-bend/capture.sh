#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export NODE=${NODE:-node}
B=../14-agincourt
if [ ! -e "$B/pipe.py" ]; then B=../b14; fi
python3 -B build.py
"$NODE" test.cjs
python3 -B score.py
"$NODE" film.cjs 480 1040 | python3 -B tmp/render.py frames
"$NODE" finish.cjs | python3 -B "$B/pipe.py" 480 1040 Yew-The-Bend.mp4 action.wav 24 672 3110000
"${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}" -b --factory-startup -t 2 --python-exit-code 1 -P verify.py
