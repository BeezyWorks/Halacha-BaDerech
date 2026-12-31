#!/bin/zsh
# stills.sh t1,t2,... [cols]   Draws those moments and tiles them into out/sheet.png
cd ${0:h}; rm -f out/film-*.png(N); node film.mjs $1 || exit 1; n=$(ls out/film-*.png | wc -l); c=${2:-6}
ffmpeg -y -loglevel error -i out/film-%02d.png -vf "scale=320:-1,tile=${c}x$(((n+c-1)/c)):padding=6:color=gray" -frames:v 1 out/sheet.png
