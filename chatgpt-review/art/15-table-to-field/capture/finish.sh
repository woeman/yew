#!/bin/bash
# Run from Batch 15 after room.sh has rendered all 207 campaign frames.
set -euo pipefail
V=$(pwd)
NODE=${NODE:-node}
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
B4="$V/../04-longbowman"
B14="$V/../14-agincourt"
ELEVEN="$V/../11-field/Yew-Take-the-Field.html"
if [ -f "$V/Yew-Take-the-Field.html" ]; then ELEVEN="$V/Yew-Take-the-Field.html"; fi
if [ -d "$V/../b14" ]; then B4="$V/../b04";B14="$V/../b14";fi
if [ -x "$V/../node" ]; then NODE="$V/../node"; fi
if [ ! -f "$B14/field.wav" ]; then (cd "$B14"; python3 -B sound.py); fi
if [ ! -s "$B14/Yew-Six-Volleys.mp4" ]; then (cd "$B14"; NODE="$NODE" BLENDER="$BLENDER" bash capture.sh phone); fi
if [ "${1:-}" != inspect ]; then
  "$NODE" capture/chrome.cjs
  python3 -B capture/mix.py "$ELEVEN" "$B14/field.wav"
  "$BLENDER" -b --factory-startup -t 2 --python-exit-code 1 -P capture/encode.py -- "$B14" "$B4" >render/movie.log 2>&1 || { tail -30 render/movie.log; exit 1; }
  tail -6 render/movie.log
fi
"$BLENDER" -b --factory-startup -t 2 --python-exit-code 1 -P capture/encode.py -- "$B14" "$B4" inspect >render/verify.log 2>&1 || { tail -30 render/verify.log;exit 1; }
grep 'Verified' render/verify.log
