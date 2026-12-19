# Execute in a clean copy of this directory with the tools listed in README.md.
set -eu -o pipefail
NODE=${NODE:-node}
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
export NODE BLENDER
export FPS=24
"$NODE" film.cjs film 960 540 | python3 -B render.py rush
python3 -B cut.py
cp wide/0078.jpg Gilded-Lilies.jpg
cp wide/0143.jpg The-Longbow.jpg
cp wide/0180.jpg The-Centre-Breaks.jpg
python3 -B ../04-longbowman/encode.py wide Yew-The-Shield-Wall.mp4 --fps 24 --wav iron.wav --crf 25
"$NODE" film.cjs watch 480 1040 $(python3 -c "print(*[i/24 for i in range(376)])") | python3 -B render.py phone
"$NODE" phone.cjs
cp phonefilm/0230.jpg Four-Volleys.jpg
python3 -B ../04-longbowman/encode.py phonefilm Yew-Break-the-Line.mp4 --fps 24 --wav iron.wav --crf 24
"$BLENDER" -b --factory-startup -t 2 --python-exit-code 1 -P verify.py
