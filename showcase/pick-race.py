#!/usr/bin/env python3
"""Pick the run nearest each arm's median ms_total (ties: lowest run index) for the race replay.

usage: python3 -I pick-race.py <round.jsonl> <round.summary.json> <out-dir>
Writes <out-dir>/race.pick.json and <out-dir>/race.<arm>.line.json for the stock and madmax arms.
"""
import json, os, sys

raw = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
summary = json.load(open(sys.argv[2]))
out = sys.argv[3]
pick = {}
for arm in ("stock", "madmax"):
    med = summary["arms"][arm]["ms_total"]["median"]
    run = min((r for r in raw if r["arm"] == arm), key=lambda r: (abs(r["ms_total"] - med), r["run"]))
    pick[arm] = f"{run['round']}.{arm}.{run['run']}.json"
    with open(os.path.join(out, f"race.{arm}.line.json"), "w") as f:
        json.dump(run, f)
with open(os.path.join(out, "race.pick.json"), "w") as f:
    json.dump(pick, f)
print(json.dumps(pick))
