#!/bin/sh
# Rebuild assets/race.gif and assets/results.svg from the committed traces and summaries.
# Needs: ./fetch.sh (fonts in .cache), npm ci (for @resvg/resvg-js), ffmpeg on PATH.
set -eu
cd "$(dirname "$0")"
mkdir -p out/frames
python3 -I pick-race.py raw/round4.jsonl raw/round4.summary.json out
node render-race.mjs .cache "traces/$(python3 -I -c 'import json;print(json.load(open("out/race.pick.json"))["stock"])')" out/race.stock.line.json \
  "traces/$(python3 -I -c 'import json;print(json.load(open("out/race.pick.json"))["madmax"])')" out/race.madmax.line.json \
  raw/round4.summary.json out/frames
ffmpeg -v error -y -framerate 15 -i out/frames/f%04d.png -vf "palettegen=max_colors=64:stats_mode=full" out/palette.png
ffmpeg -v error -y -framerate 15 -i out/frames/f%04d.png -i out/palette.png -lavfi "paletteuse=dither=none:diff_mode=rectangle" -loop 0 out/race.gif
node render-chart.mjs raw/round1.summary.json raw/round3.summary.json raw/round4.summary.json raw/env.json raw/round4.jsonl > out/results.svg
echo "built out/race.gif and out/results.svg (compare with ../assets/)"
