set -eu -o pipefail
NODE=${NODE:-node}
if ! command -v "$NODE" >/dev/null 2>&1 && [ -x ../node ]; then NODE=../node; fi
command -v "$NODE" >/dev/null 2>&1 || { echo 'Set NODE to the Node executable' >&2; exit 1; }
export FPS=24
if [ ! -f field.wav ]; then
  if [ -f sound.py ]; then python3 -B sound.py; else echo 'A stereo field.wav is needed' >&2; exit 1; fi
fi
if [ "${1:-film}" = film ]; then
  mode=film; w=960; h=540; out=Yew-Agincourt.mp4; edit=film; rate=3500000
else
  mode=watch; w=480; h=1040; out=Yew-Six-Volleys.mp4; edit=phone; rate=3100000
fi
"$NODE" film.cjs "$mode" "$w" "$h" | python3 -B render.py - | "$NODE" finish.cjs "$edit" | python3 -B pipe.py "$w" "$h" "$out" field.wav 24 576 "$rate"
