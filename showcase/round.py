#!/usr/bin/env python3
"""Integrator round: A/B arms interleaved (ABBA), n runs per arm, raw JSON lines appended to a log.

usage: python3 -I round.py <round-name> <n> <arm-spec>... > raw.jsonl
arm-spec: name=ENV1,ENV2:value|v8flag1,v8flag2   (either side may be empty; "stock" = no switches)
Environment: MM_IMG (inputs dir), MM_LUA (mandel.lua), MM_ITER, MM_TRACE_DIR (optional).
"""
import json, os, subprocess, sys, time

name, n = sys.argv[1], int(sys.argv[2])
arms = []
for spec in sys.argv[3:]:
    label, _, rest = spec.partition("=")
    envs, _, flags = rest.partition("|")
    arms.append((label, [e for e in envs.split(",") if e], [f for f in flags.split(",") if f]))

here = os.path.dirname(os.path.abspath(__file__))
img, lua, it = os.environ["MM_IMG"], os.environ["MM_LUA"], os.environ.get("MM_ITER", "500")
trace_dir = os.environ.get("MM_TRACE_DIR")
seq = 0
for i in range(n):
    order = arms if i % 2 == 0 else arms[::-1]  # ABBA: neither arm always runs first
    for label, envs, flags in order:
        env = {k: v for k, v in os.environ.items() if not k.startswith("MM_")}
        for e in envs:
            k, _, v = e.partition(":")
            env[k] = v or "1"
        args = ["node", *flags, os.path.join(here, "run.mjs"), img, lua, it]
        if trace_dir:
            args.append(os.path.join(trace_dir, f"{name}.{label}.{i}.json"))
        t0 = time.time()
        p = subprocess.run(args, env=env, capture_output=True, text=True, timeout=180)
        load1 = os.getloadavg()[0]
        try:
            rec = json.loads(p.stdout.strip().splitlines()[-1])
        except Exception:
            rec = {"error": "no-output", "rc": p.returncode}
        rec.update({"round": name, "arm": label, "run": i, "seq": seq, "load1": round(load1, 2),
                    "unix_s": round(t0, 1)})
        print(json.dumps(rec, sort_keys=True), flush=True)
        seq += 1
