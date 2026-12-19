#!/usr/bin/env node
// Render the side-by-side race from two real run traces (1x real time), as PNG frames.
// usage: node render-race.mjs <fonts-dir> <stock-trace.json> <stock-raw-line.json> <madmax-trace.json> <madmax-raw-line.json> <summary.json> <out-dir>
import fs from "node:fs";
import path from "node:path";
import { Resvg } from "@resvg/resvg-js";

const [, , FONTS, ST, SR, MT, MR, SUM, OUT] = process.argv;
const fontFiles = ["IBMPlexMono-Regular.ttf", "IBMPlexMono-SemiBold.ttf", "IBMPlexSans-Regular.ttf", "IBMPlexSans-SemiBold.ttf"].map((f) => path.join(FONTS, f));
const W = 960, H = 540, FPS = 15;
const C = { bg: "#0f1419", pane: "#161d27", border: "#2a3441", text: "#e6edf3", soft: "#c9d4df", muted: "#8b98a8", dim: "#5f6c7b", amber: "#fbbf24", sky: "#38bdf8", green: "#34d399" };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function load(traceFile, rawFile) {
  const t = JSON.parse(fs.readFileSync(traceFile, "utf8"));
  const r = JSON.parse(fs.readFileSync(rawFile, "utf8"));
  return { serial: t.serial, vga: t.vga, end: r.ms_total, shell: r.ms_to_shell, raw: r };
}
const stock = load(ST, SR), mad = load(MT, MR);
const sum = JSON.parse(fs.readFileSync(SUM, "utf8"));

const COLS = 72, ROWS = 31;
function screenAt(run, tms, useVga) {
  const first = run.serial.length ? run.serial[0][0] : Infinity;
  if (tms < first) {
    if (!useVga) return { lines: ["restoring the saved state…"], kind: "boot" };
    let snap = "";
    for (const [t, s] of run.vga) { if (t <= tms) snap = s; else break; }
    const lines = snap.split("\n").filter((l) => l.trim() !== "").map((l) => l.slice(0, COLS));
    return { lines: lines.slice(-ROWS), kind: "vga" };
  }
  const lines = [""];
  for (const [t, ch] of run.serial) {
    if (t > tms) break;
    if (ch === "\r") continue;
    if (ch === "\n") lines.push(""); else lines[lines.length - 1] += ch;
  }
  while (lines.length && lines[0] === "") lines.shift();
  return { lines: lines.map((l) => l.slice(0, COLS)).slice(-ROWS), kind: "serial" };
}

function pane(x, run, tms, label, sub, accent, useVga) {
  const pw = 456, top = 74, ph = 448;
  const done = tms >= run.end;
  const shown = Math.min(tms, run.end) / 1000;
  const scr = screenAt(run, tms, useVga);
  let s = `<rect x="${x}" y="${top}" width="${pw}" height="${ph}" rx="10" fill="${C.pane}" stroke="${done ? accent : C.border}" stroke-width="${done ? 2 : 1}"/>`;
  s += `<text x="${x + 14}" y="${top + 24}" font-family="IBM Plex Sans" font-weight="600" font-size="15" fill="${accent}">${esc(label)}</text>`;
  s += `<text x="${x + 14}" y="${top + 42}" font-family="IBM Plex Sans" font-size="11.5" fill="${C.muted}">${esc(sub)}</text>`;
  s += `<text x="${x + pw - 14}" y="${top + 38}" text-anchor="end" font-family="IBM Plex Mono" font-weight="600" font-size="26" fill="${done ? accent : C.text}">${shown.toFixed(2)} s</text>`;
  s += `<line x1="${x}" y1="${top + 54}" x2="${x + pw}" y2="${top + 54}" stroke="${C.border}"/>`;
  const color = scr.kind === "vga" ? C.dim : C.soft;
  scr.lines.forEach((l, i) => {
    const y = top + 72 + i * 11.6;
    const c = l.startsWith("~% ") ? C.green : color;
    s += `<text x="${x + 12}" y="${y}" font-family="IBM Plex Mono" font-size="10" fill="${c}" xml:space="preserve">${esc(l)}</text>`;
  });
  const status = done ? `done · output sha256 ${run.raw.output_sha256.slice(0, 12)}…` : scr.kind === "vga" ? "booting · guest VGA console" : scr.kind === "boot" ? "restoring saved state" : tms < run.shell + 120 ? "shell ready" : "running mandel.lua in the guest";
  s += `<text x="${x + 14}" y="${top + ph - 12}" font-family="IBM Plex Sans" font-size="11.5" fill="${done ? accent : C.muted}">${esc(status)}</text>`;
  return s;
}

function frame(tms, endCard) {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  s += `<text x="16" y="30" font-family="IBM Plex Sans" font-weight="600" font-size="17" fill="${C.text}">x86 Linux inside a wasm emulator (v86), on a Mac mini (Apple M6)</text>`;
  s += `<text x="16" y="52" font-family="IBM Plex Sans" font-size="12.5" fill="${C.muted}">Process start → boot or restore → run a Lua Mandelbrot in the guest. Real recorded runs, played at 1× speed.</text>`;
  s += `<text x="${W - 16}" y="30" text-anchor="end" font-family="IBM Plex Mono" font-size="12.5" fill="${C.amber}">1× real time</text>`;
  s += pane(16, stock, tms, "STOCK", "v86 serial example · cold boot", C.sky, true);
  s += pane(488, mad, tms, "MADMAX", "restore a saved state taken at the shell", C.amber, false);
  if (endCard) {
    const a = sum.arms, sp = a.madmax.vs_stock.speedup, n = a.madmax.n;
    s += `<rect x="160" y="190" width="640" height="150" rx="14" fill="#0f1419" fill-opacity="0.94" stroke="${C.amber}" stroke-width="2"/>`;
    s += `<text x="480" y="252" text-anchor="middle" font-family="IBM Plex Sans" font-weight="600" font-size="40" fill="${C.amber}">${sp.toFixed(2)}× faster</text>`;
    s += `<text x="480" y="286" text-anchor="middle" font-family="IBM Plex Sans" font-size="15" fill="${C.text}">median of ${n} runs per arm · ${(a.stock.ms_total.median / 1000).toFixed(2)} s → ${(a.madmax.ms_total.median / 1000).toFixed(2)} s · identical output</text>`;
    s += `<text x="480" y="314" text-anchor="middle" font-family="IBM Plex Sans" font-size="13" fill="${C.muted}">see showcase/receipts · every number recomputed from the raw logs by a separate verifier</text>`;
  }
  return s + "</svg>";
}

fs.mkdirSync(OUT, { recursive: true });
const lead = 0.4, tail = 0.5, card = 3.5;
const action = Math.max(stock.end, mad.end) / 1000;
const total = lead + action + tail + card;
const nframes = Math.round(total * FPS);
for (let i = 0; i < nframes; i++) {
  const t = i / FPS - lead;
  const tms = Math.max(0, t * 1000);
  const endCard = t > action + tail;
  const png = new Resvg(frame(tms, endCard), { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "IBM Plex Sans" } }).render().asPng();
  fs.writeFileSync(path.join(OUT, `f${String(i).padStart(4, "0")}.png`), png);
}
console.log(JSON.stringify({ frames: nframes, fps: FPS, seconds: +total.toFixed(2) }));
