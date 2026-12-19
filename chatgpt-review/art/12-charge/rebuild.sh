# Execute from the batch directory with the dependencies listed in README.md
set -eu
NODE=${NODE:-node}
BLENDER=${BLENDER:-/Applications/Blender.app/Contents/MacOS/Blender}
export NODE BLENDER
bash shots.sh
python3 -B cut.py
"$NODE" phone.cjs
python3 ../04-longbowman/encode.py wide Yew-The-First-Charge.mp4 --fps 24 --wav charge.wav --crf 25
python3 ../04-longbowman/encode.py phonefilm Yew-Hold-the-Line.mp4 --fps 24 --wav charge.wav --crf 24
"$BLENDER" -b --factory-startup -t 2 --python-exit-code 1 -P verify.py
