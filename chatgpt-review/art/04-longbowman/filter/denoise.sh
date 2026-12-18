#!/bin/sh
# Run once after Cycles finishes writing a frame sequence.
# Example: sh work/b04/filter/denoise.sh work/b04/frames work/b04/clean -4
set -eu
if [ "$#" -lt 2 ]; then echo 'usage: denoise.sh IN_DIR OUT_DIR [-4|4|0|-5]' >&2; exit 1; fi
mode=${3:--4}
case "$mode" in 0|-4|4|5|-5) ;; *) echo 'unknown filter mode' >&2; exit 1;; esac
tool=$(cd "$(dirname "$0")" && pwd -P)
if [ ! -x "$tool/clean" ]; then sh "$tool/build.sh"; fi
indir=$(cd "$1" && pwd -P)
mkdir -p "$2"
outdir=$(cd "$2" && pwd -P)
if [ "$indir" = "$outdir" ]; then echo 'Choose separate input and output directories.' >&2; exit 1; fi
set -- "$indir"/*.jpg
[ -f "$1" ] || set -- "$indir"/*.png
[ -f "$1" ] || { echo 'No .jpg or .png frames.' >&2; exit 1; }
exec "$tool/clean" "$mode" "$outdir" "$@"
