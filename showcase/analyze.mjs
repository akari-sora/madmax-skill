#!/usr/bin/env node
// Aggregate one round's raw lines into per-arm stats and verdicts against the stock arm of the same round.
// Rule (fixed before the rounds): adopt when the median of ms_total improves by >= 3 %, the Mann-Whitney U
// test gives p < 0.01, p95 does not get worse, and every run's output hash equals stock's.
// usage: node analyze.mjs <raw.jsonl> [control-arm, default "stock"] > summary.json
import fs from "node:fs";

const lines = fs.readFileSync(process.argv[2], "utf8").trim().split("\n").map((l) => JSON.parse(l));
const median = (a) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.max(0, Math.ceil((q / 100) * s.length) - 1)]; };
const r2 = (x) => Math.round(x * 100) / 100;

// Two-sided Mann-Whitney U, normal approximation with tie correction and continuity correction.
function mwu(a, b) {
  const all = [...a.map((v) => [v, 0]), ...b.map((v) => [v, 1])].sort((x, y) => x[0] - y[0]);
  const ranks = new Array(all.length);
  let tie = 0;
  for (let i = 0; i < all.length;) {
    let j = i; while (j + 1 < all.length && all[j + 1][0] === all[i][0]) j++;
    const r = (i + j + 2) / 2, t = j - i + 1; tie += t * t * t - t;
    for (let k = i; k <= j; k++) ranks[k] = r;
    i = j + 1;
  }
  const n1 = a.length, n2 = b.length, n = n1 + n2;
  let r1 = 0; all.forEach((e, i) => { if (e[1] === 0) r1 += ranks[i]; });
  const u1 = r1 - (n1 * (n1 + 1)) / 2, mu = (n1 * n2) / 2;
  const sd = Math.sqrt(((n1 * n2) / 12) * (n + 1 - tie / (n * (n - 1))));
  const z = (Math.abs(u1 - mu) - 0.5) / sd;
  const p = 2 * (1 - phi(z));
  return { u: u1, z: r2(z), p: Number(p.toPrecision(3)) };
}
function phi(z) { // standard normal CDF (Abramowitz-Stegun 7.1.26 on erf)
  const t = 1 / (1 + 0.3275911 * (z / Math.SQRT2));
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-(z * z) / 2);
  return 0.5 * (1 + y);
}

const CONTROL = process.argv[3] || "stock";
const byArm = {};
for (const r of lines) (byArm[r.arm] ||= []).push(r);
const stock = byArm[CONTROL];
if (!stock) throw new Error(`no ${CONTROL} arm`);
const stockTotal = stock.map((r) => r.ms_total), stockHash = stock[0].output_sha256;
const out = { round: lines[0].round, ...(CONTROL !== "stock" ? { control: CONTROL } : {}), rule: "adopt if median ms_total improves >= 3%, Mann-Whitney p < 0.01, p95 not worse, output hash equal", arms: {} };
for (const [arm, rs] of Object.entries(byArm)) {
  const errors = rs.filter((r) => r.error).length;
  const ok = rs.filter((r) => !r.error);
  const tot = ok.map((r) => r.ms_total), shell = ok.map((r) => r.ms_to_shell), job = ok.map((r) => r.ms_job);
  const a = {
    n: ok.length, errors,
    ms_total: { median: r2(median(tot)), p25: pct(tot, 25), p75: pct(tot, 75), p95: pct(tot, 95), min: Math.min(...tot), max: Math.max(...tot) },
    ms_to_shell: { median: r2(median(shell)), p95: pct(shell, 95) },
    ms_job: { median: r2(median(job)), p95: pct(job, 95) },
    output_hash_equal_to_stock: ok.every((r) => r.output_sha256 === stockHash),
    switches: ok[0]?.switches, v8_flags: ok[0]?.v8_flags, cmdline: ok[0]?.cmdline,
  };
  if (arm !== CONTROL) {
    const s = mwu(tot, stockTotal);
    const gain = (median(stockTotal) - median(tot)) / median(stockTotal);
    a.vs_stock = { median_gain_pct: r2(gain * 100), speedup: r2(median(stockTotal) / median(tot)), mwu_p: s.p, mwu_z: s.z,
      p95_not_worse: pct(tot, 95) <= pct(stockTotal, 95) };
    a.verdict = gain >= 0.03 && s.p < 0.01 && a.vs_stock.p95_not_worse && a.output_hash_equal_to_stock && errors === 0 ? "adopt" : "reject";
  }
  out.arms[arm] = a;
}
process.stdout.write(JSON.stringify(out, null, 1) + "\n");
