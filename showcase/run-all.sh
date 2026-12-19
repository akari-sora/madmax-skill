#!/bin/sh
# Reproduce the whole run: inputs, saved state, four rounds, aggregation, verifier, receipts, assets.
# About 25 minutes on a Mac mini. Results land in out/; compare them with raw/ and receipts/.
set -eu
cd "$(dirname "$0")"
./fetch.sh
npm ci --no-audit --no-fund
export MM_IMG="$PWD/.cache" MM_LUA="$PWD/mandel.lua" MM_ITER=500
ST="$PWD/.cache/stock-shell.state"
node mkstate.mjs .cache "$ST"     # lane/prewarm: one cold boot, saved at the stock shell prompt
mkdir -p out/traces
export MM_TRACE_DIR="$PWD/out/traces"
python3 -I round.py r1 20 "stock=|" "pty=MM_PTY|" "quiet=MM_QUIET|" "liftoff=|--liftoff-only" \
  "lazy=|--wasm-lazy-compilation" "restore=MM_RESTORE:$ST|" > out/round1.jsonl          # each lane vs stock
python3 -I round.py r2 25 "stock=|" "liftoff=|--liftoff-only" "madmax=MM_RESTORE:$ST|--liftoff-only" > out/round2.jsonl
python3 -I round.py r3 25 "restore=MM_RESTORE:$ST|" "restore_liftoff=MM_RESTORE:$ST|--liftoff-only" > out/round3.jsonl
python3 -I round.py r4 25 "stock=|" "liftoff=|--liftoff-only" "madmax=MM_RESTORE:$ST|" \
  "madmax_liftoff=MM_RESTORE:$ST|--liftoff-only" > out/round4.jsonl                    # the final session
for r in 1 2 4; do
  node analyze.mjs out/round$r.jsonl > out/round$r.summary.json
  python3 -I verify.py out/round$r.jsonl out/round$r.summary.json
done
node analyze.mjs out/round3.jsonl restore > out/round3.summary.json
python3 -I verify.py out/round3.jsonl out/round3.summary.json restore
echo "Compare out/*.summary.json with raw/. ./render.sh rebuilds the assets from raw/ and traces/."
