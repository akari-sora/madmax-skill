#!/bin/sh
# Fetch every input listed in inputs.json into .cache/ and check its sha256. Re-running skips good files.
set -eu
cd "$(dirname "$0")"
mkdir -p .cache
python3 -I - <<'PY'
import hashlib, json, os, sys, urllib.request
m = json.load(open("inputs.json"))
bad = 0
for item in m["inputs"] + m["render_only"]:
    path = os.path.join(".cache", item["name"])
    def digest():
        h = hashlib.sha256()
        with open(path, "rb") as f:
            for block in iter(lambda: f.read(1 << 20), b""):
                h.update(block)
        return h.hexdigest()
    if not (os.path.exists(path) and digest() == item["sha256"]):
        print("fetch", item["name"])
        urllib.request.urlretrieve(item["url"], path)
    ok = digest() == item["sha256"]
    print(("ok   " if ok else "BAD  ") + item["name"])
    bad += not ok
sys.exit(1 if bad else 0)
PY
