#!/bin/zsh
# make.sh   Renders the whole film from cap/ into halacha-promo.mp4 (upright) and halacha-promo-wide.mp4 (16:9).
# Refresh cap/ first if the app changed: capture.mjs, then shrink v1-v3 and a1 to 1170 wide and copy the app icon to cap/icon.png.
# ZEN_PORT picks the Zen to draw in: a second, headless one keeps your own browser free:
#   zen --headless --no-remote --profile <empty dir> --remote-debugging-port 9333
set -e; cd ${0:h}
node sound.mjs & snd=$!; node film.mjs; WIDE=1 node film.mjs; wait $snd
for p in "" w; do
 for i in 0 1 2; do echo "file '${p}part$i.mp4'"; done > out/${p}list.txt
 ffmpeg -y -loglevel error -f concat -safe 0 -i out/${p}list.txt -i out/sound.wav -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af volume=1.6dB,alimiter=limit=0.78:level=disabled -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart out/new.mp4
 mv out/new.mp4 halacha-promo${p:+-wide}.mp4
done
