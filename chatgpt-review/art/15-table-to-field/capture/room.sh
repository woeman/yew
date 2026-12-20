#!/bin/bash
# Run from Batch 15. Requires the same ANGLE installation as Batch 14.
set -euo pipefail
V=$(pwd)
NINE=${NINE:-$V/../09-campaign}
ELEVEN=${ELEVEN:-$V/../11-field/Yew-Take-the-Field.html}
FOURTEEN=${FOURTEEN:-$V/../14-agincourt}
NODE=${NODE:-node}
if [ -f "$V/Yew-Take-the-Field.html" ]; then ELEVEN="$V/Yew-Take-the-Field.html"; fi
if [ -d "$V/../b14" ];then FOURTEEN="$V/../b14"; NINE="$V/../art/09-campaign"; fi
if [ -x "$V/../node" ]; then NODE="$V/../node"; fi
if [ -z "${ANGLE_LIB_DIR:-}" ];then
  export ANGLE_LIB_DIR=$(cd "$FOURTEEN"; python3 -B -c 'import backend;print(backend.library_dir())')
fi
mkdir -p render
cd render
"$NODE" "$V/capture/room.cjs" "$ELEVEN" | python3 -B "$NINE/check/render.py" room
cd "$FOURTEEN"
"$NODE" film.cjs entry 480 1040 .49 | python3 -B render.py "$V/render/entry"
"$NODE" film.cjs watch 480 1040 21.6 | python3 -B render.py "$V/render/end"
