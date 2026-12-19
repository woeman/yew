set -e -o pipefail
NODE=${NODE:-node}
"$NODE" film.cjs film 1280 720 | python3 -B render.py rush
echo Wide
"$NODE" film.cjs watch 480 1040 | python3 -B render.py phone
echo Portrait
