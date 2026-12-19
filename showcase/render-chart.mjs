#!/usr/bin/env node
// Render the results chart (SVG). Bars come from the final session; rejected lanes from rounds 1 and 3.
// usage: node render-chart.mjs <round1.summary.json> <round3.summary.json> <round4.summary.json> <env.json> <round4.jsonl> > chart.svg
import fs from "node:fs";

const [, , R1, R3, R4, ENV, RAW4] = process.argv;
const rd = (f) => JSON.parse(fs.readFileSync(f, "utf8")).arms;
const r1 = rd(R1), r3 = rd(R3), r4 = rd(R4);
const env = JSON.parse(fs.readFileSync(ENV, "utf8"));
const raw4 = fs.readFileSync(RAW4, "utf8").trim().split("\n").map((l) => JSON.parse(l));
const hashes = new Set(raw4.map((r) => r.output_sha256));
if (hashes.size !== 1) throw new Error("outputs differ");
const outHash = [...hashes][0];
const loads = raw4.map((r) => r.load1);
const C = { bg: "#0f1419", border: "#263040", grid: "#222c39", text: "#e6edf3", soft: "#c9d4df", muted: "#8b98a8", stock: "#64748b", sky: "#38bdf8", amber: "#fbbf24" };
const sans = `font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif"`;
const mono = `font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"`;
const s1 = (x) => (x / 1000).toFixed(2);

const W = 960, H = 470, X0 = 430, X1 = 900;
const MAXS = Math.ceil((r4.stock.ms_total.p75 / 1000) * 1.12 * 2) / 2;
const sx = (ms) => X0 + (ms / 1000 / MAXS) * (X1 - X0);
let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Results chart">`;
s += `<title>Time to a Lua result inside x86 Linux in v86: stock ${s1(r4.stock.ms_total.median)} s, MadMax ${s1(r4.madmax.ms_total.median)} s</title>`;
s += `<rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="14" fill="${C.bg}" stroke="${C.border}"/>`;
s += `<text x="32" y="42" ${sans} font-size="19" font-weight="700" fill="${C.text}">Process start to a Lua result inside x86 Linux, emulated by v86</text>`;
s += `<text x="32" y="64" ${sans} font-size="12.5" fill="${C.muted}">${env.model}, a shared machine (load ${Math.min(...loads).toFixed(0)}–${Math.max(...loads).toFixed(0)}) · Node ${env.node.replace(/^v/, "")} · v86 ${env.v86.split("+")[0]} · lower is better</text>`;
s += `<text x="32" y="82" ${sans} font-size="12.5" fill="${C.muted}">Bars: median of ${r4.stock.n} interleaved runs per arm, all in one session · whiskers: 25th–75th percentile</text>`;

for (let t = 0; t <= MAXS + 1e-9; t += MAXS > 2.5 ? 1 : 0.5) {
  const x = sx(t * 1000);
  s += `<line x1="${x}" y1="100" x2="${x}" y2="276" stroke="${C.grid}"/>`;
  s += `<text x="${x}" y="292" ${mono} font-size="11" fill="${C.muted}" text-anchor="middle">${t} s</text>`;
}
const rows = [
  ["stock", "v86's own serial example · cold boot, as published", r4.stock, C.stock, ""],
  ["+ V8 --liftoff-only", `lane wasm-tier · not adopted: p = ${r4.liftoff.vs_stock.mwu_p} in this session`, r4.liftoff, C.sky, `${r4.liftoff.vs_stock.speedup.toFixed(2)}×`],
  ["MadMax: restore a saved state", "lane prewarm · adopted · skips the boot", r4.madmax, C.amber, `${r4.madmax.vs_stock.speedup.toFixed(2)}×`],
];
rows.forEach(([name, why, a, col, sp], i) => {
  const y = 112 + i * 56;
  s += `<text x="32" y="${y + 13}" ${sans} font-size="14.5" font-weight="600" fill="${C.text}">${name}</text>`;
  s += `<text x="32" y="${y + 31}" ${sans} font-size="11.5" fill="${C.muted}">${why}</text>`;
  const m = a.ms_total;
  s += `<rect x="${X0}" y="${y}" width="${sx(m.median) - X0}" height="30" rx="4" fill="${col}" opacity="0.9"/>`;
  s += `<line x1="${sx(m.p25)}" y1="${y + 15}" x2="${sx(m.p75)}" y2="${y + 15}" stroke="${C.text}" stroke-width="1.5"/>`;
  s += `<line x1="${sx(m.p25)}" y1="${y + 9}" x2="${sx(m.p25)}" y2="${y + 21}" stroke="${C.text}" stroke-width="1.5"/>`;
  s += `<line x1="${sx(m.p75)}" y1="${y + 9}" x2="${sx(m.p75)}" y2="${y + 21}" stroke="${C.text}" stroke-width="1.5"/>`;
  const lx = Math.max(sx(m.p75), sx(m.median)) + 10;
  s += `<text x="${lx}" y="${y + 20}" ${mono} font-size="13" fill="${C.text}">${s1(m.median)} s</text>`;
  if (sp) s += `<text x="${lx + 62}" y="${y + 20}" ${sans} font-size="14" font-weight="700" fill="${col}">${sp}</text>`;
});

s += `<text x="32" y="330" ${sans} font-size="11" font-weight="700" letter-spacing="1.2" fill="${C.muted}">REJECTED BY THEIR NUMBERS · 20–25 interleaved runs per arm · rule: median ≥ 3 % better and p &lt; 0.01</text>`;
const pct = (a) => a.vs_stock.median_gain_pct;
const rej = [
  ["pty.legacy_count=0", `kernel · ${pct(r1.pty).toFixed(1)} % faster`, r1.pty.vs_stock.mwu_p],
  ["quiet", `kernel · ${pct(r1.quiet).toFixed(1)} % faster`, r1.quiet.vs_stock.mwu_p],
  ["--wasm-lazy-compilation", `V8 · ${pct(r1.lazy).toFixed(1)} % faster`, r1.lazy.vs_stock.mwu_p],
  ["--liftoff-only after restore", `V8 · ${(-pct(r3.restore_liftoff)).toFixed(1)} % slower`, r3.restore_liftoff.vs_stock.mwu_p],
];
rej.forEach(([sw, what, p], i) => {
  const x = 32 + i * 227;
  s += `<rect x="${x}" y="342" width="217" height="50" rx="8" fill="#161d27" stroke="${C.border}"/>`;
  s += `<text x="${x + 11}" y="362" ${mono} font-size="11.5" fill="${C.soft}">${sw}</text>`;
  s += `<text x="${x + 11}" y="381" ${sans} font-size="11.5" fill="${C.muted}">${what} · p = ${p}</text>`;
});
s += `<text x="32" y="420" ${sans} font-size="12" fill="${C.soft}">Every run printed the same Mandelbrot (sha256 ${outHash.slice(0, 8)}…). Workload: v86's buildroot Linux 6.8 (i686), 9p upload, lua mandel.lua 500.</text>`;
s += `<text x="32" y="440" ${sans} font-size="12" fill="${C.muted}">The saved state costs one cold boot to build, once, outside the timed run. Raw logs, receipts, scripts and a separate verifier: showcase/.</text>`;
s += `</svg>\n`;
process.stdout.write(s);
