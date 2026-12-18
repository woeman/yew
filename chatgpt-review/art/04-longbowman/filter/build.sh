#!/bin/sh
set -e
cd "$(dirname "$0")"
libs=/Applications/Blender.app/Contents/Resources/lib
clang++ -std=c++17 -O3 -fobjc-arc -ffast-math -framework CoreGraphics -framework Foundation -framework ImageIO -L"$libs" -Wl,-rpath,"$libs" -lOpenImageDenoise clean.mm -o clean
