#!/usr/bin/env python3
"""Independent verifier: recompute every number in a summary from the raw lines, with separate code.

usage: python3 -I verify.py <raw.jsonl> <summary.json> [control-arm, default "stock"]
Exits 1 on any mismatch. Definitions: median (mean of the two middle values for even n),
p-th percentile by nearest rank, two-sided Mann-Whitney U (normal approximation, tie and
continuity corrections), speedup = stock median / arm median.
"""
import json, math, sys
from collections import defaultdict

raw = [json.loads(l) for l in open(sys.argv[1]) if l.strip()]
summary = json.load(open(sys.argv[2]))
CONTROL = sys.argv[3] if len(sys.argv) > 3 else "stock"

def med(xs):
    s = sorted(xs); n = len(s)
    return s[n // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2

def nearest_rank(xs, q):
    s = sorted(xs)
    return s[max(0, math.ceil(q / 100 * len(s)) - 1)]

def mann_whitney_p(a, b):
    pooled = sorted([(v, 0) for v in a] + [(v, 1) for v in b])
    rank_sum_a, tie_term, i = 0.0, 0.0, 0
    while i < len(pooled):
        j = i
        while j + 1 < len(pooled) and pooled[j + 1][0] == pooled[i][0]:
            j += 1
        avg = (i + j + 2) / 2.0
        t = j - i + 1
        tie_term += t ** 3 - t
        rank_sum_a += sum(avg for k in range(i, j + 1) if pooled[k][1] == 0)
        i = j + 1
    n1, n2 = len(a), len(b); n = n1 + n2
    u = rank_sum_a - n1 * (n1 + 1) / 2
    sd = math.sqrt(n1 * n2 / 12 * (n + 1 - tie_term / (n * (n - 1))))
    z = (abs(u - n1 * n2 / 2) - 0.5) / sd
    return math.erfc(z / math.sqrt(2))  # two-sided, exact erf rather than the polynomial

arms = defaultdict(list)
for r in raw:
    arms[r["arm"]].append(r)
stock = [r for r in arms[CONTROL] if "error" not in r]
stock_total = [r["ms_total"] for r in stock]
problems = []
for arm, rs in arms.items():
    ok = [r for r in rs if "error" not in r]
    tot = [r["ms_total"] for r in ok]
    s = summary["arms"][arm]
    checks = {
        "n": (len(ok), s["n"]),
        "median": (round(med(tot), 2), s["ms_total"]["median"]),
        "p95": (nearest_rank(tot, 95), s["ms_total"]["p95"]),
        "p25": (nearest_rank(tot, 25), s["ms_total"]["p25"]),
        "p75": (nearest_rank(tot, 75), s["ms_total"]["p75"]),
        "shell_median": (round(med([r["ms_to_shell"] for r in ok]), 2), s["ms_to_shell"]["median"]),
        "hash_equal": (all(r["output_sha256"] == stock[0]["output_sha256"] for r in ok), s["output_hash_equal_to_stock"]),
    }
    if arm != CONTROL:
        checks["speedup"] = (round(med(stock_total) / med(tot), 2), s["vs_stock"]["speedup"])
        p = mann_whitney_p(tot, stock_total)
        # the summary rounds p to 3 significant digits and uses a polynomial erf: compare the decision, not the digits
        checks["mwu_p<0.01"] = (p < 0.01, s["vs_stock"]["mwu_p"] < 0.01)
    for k, (mine, theirs) in checks.items():
        ok_ = abs(mine - theirs) <= 0.011 if isinstance(mine, float) and not isinstance(mine, bool) else mine == theirs
        if not ok_:
            problems.append(f"{arm}.{k}: recomputed {mine} vs summary {theirs}")
    line = f"{arm:10s} n={len(ok):2d} median={med(tot):8.1f} p95={nearest_rank(tot, 95):8.1f}"
    if arm != CONTROL:
        line += f"  x{med(stock_total) / med(tot):.2f}  p={mann_whitney_p(tot, stock_total):.2g}  verdict={s.get('verdict')}"
    print(line)
print("VERIFIED: all numbers match" if not problems else "MISMATCH:\n" + "\n".join(problems))
sys.exit(1 if problems else 0)
