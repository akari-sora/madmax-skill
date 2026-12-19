#!/usr/bin/env node
// One timed run: x86 Linux (v86's buildroot image) in v86 under Node. Get to a shell, send mandel.lua
// over 9p, run it in the guest, stop at the prompt after the last row. Prints one JSON line.
// Every candidate change is a switch that defaults to off; V8 flags are passed on the node command line.
// usage: node [v8 flags] run.mjs <inputs-dir> <mandel.lua> <iterations> [trace.json]
import { V86 } from "v86";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { performance } from "node:perf_hooks"; // ms since this process started

const [, , IMG, LUA, ITER, TRACE] = process.argv;
const on = (k) => !!process.env[k] && process.env[k] !== "0";

// Stock = v86's own published serial example (examples/serial.html) and its kernel cmdline.
const STOCK_CMDLINE = "tsc=reliable mitigations=off random.trust_cpu=on";
const sw = {
  MM_PTY: on("MM_PTY"),                    // lane/tty: no legacy BSD PTYs (pty_init registered 256 pairs)
  MM_QUIET: on("MM_QUIET"),                // lane/console: kernel log off the emulated VGA console
  MM_RESTORE: process.env.MM_RESTORE || "", // lane/prewarm: restore a saved state taken at the shell prompt
};
let cmdline = STOCK_CMDLINE;
if (sw.MM_PTY) cmdline += " pty.legacy_count=0";
if (sw.MM_QUIET) cmdline += " quiet";

const here = path.dirname(new URL(import.meta.url).pathname);
const emulator = new V86({
  wasm_path: path.join(here, "node_modules/v86/build/v86.wasm"),
  bios: { url: path.join(IMG, "seabios.bin") },
  vga_bios: { url: path.join(IMG, "vgabios.bin") },
  bzimage: { url: path.join(IMG, "buildroot-bzimage68.bin"), async: false },
  cmdline,
  filesystem: {},
  autostart: !sw.MM_RESTORE,
  disable_keyboard: true,
  log_level: 0,
});

// Trace for the race replay: serial bytes, plus the guest's VGA text screen every 100 ms (all arms alike).
const trace = { serial: [], vga: [] };
let lastScreen = "";
const vgaTimer = TRACE ? setInterval(() => {
  try {
    const s = emulator.screen_adapter.get_text_screen().map((l) => l.replace(/\x00/g, " ").trimEnd()).join("\n");
    if (s !== lastScreen) { trace.vga.push([+performance.now().toFixed(1), s]); lastScreen = s; }
  } catch {}
}, 100) : null;

if (sw.MM_RESTORE) {
  emulator.add_listener("emulator-ready", async () => {
    await emulator.restore_state(new Uint8Array(fs.readFileSync(sw.MM_RESTORE)).buffer);
    await emulator.run();
    emulator.serial0_send("\n"); // the saved guest sits at a prompt; ask for a fresh one
  });
}

let buf = "";
let stage = 0;
let t_shell = 0, t_job = 0;
emulator.add_listener("serial0-output-byte", async (byte) => {
  const now = performance.now();
  const ch = String.fromCharCode(byte);
  if (TRACE) trace.serial.push([+now.toFixed(1), ch]);
  buf += ch;
  if (!buf.endsWith("~% ")) return;
  if (stage === 0) {
    stage = 1;
    t_shell = now;
    await emulator.create_file("mandel.lua", new Uint8Array(fs.readFileSync(LUA)));
    t_job = performance.now();
    emulator.serial0_send(`lua /mnt/mandel.lua ${ITER}\n`);
  } else if (stage === 1) {
    stage = 2;
    if (vgaTimer) clearInterval(vgaTimer);
    const rows = buf.slice(buf.indexOf("mandel.lua " + ITER)).split("\n").slice(1, -1).join("\n").replace(/\r/g, "");
    const out = {
      switches: { MM_PTY: sw.MM_PTY, MM_QUIET: sw.MM_RESTORE ? null : sw.MM_QUIET, MM_RESTORE: !!sw.MM_RESTORE },
      v8_flags: process.execArgv, cmdline,
      ms_to_shell: +t_shell.toFixed(1),
      ms_job: +(now - t_job).toFixed(1),
      ms_total: +now.toFixed(1),
      output_sha256: crypto.createHash("sha256").update(rows).digest("hex"),
      output_rows: rows.split("\n").length,
    };
    if (sw.MM_RESTORE) out.state_sha256 = crypto.createHash("sha256").update(fs.readFileSync(sw.MM_RESTORE)).digest("hex");
    if (TRACE) fs.writeFileSync(TRACE, JSON.stringify(trace));
    process.stdout.write(JSON.stringify(out) + "\n");
    emulator.destroy().then(() => process.exit(0), () => process.exit(0));
  }
});
setTimeout(() => { process.stdout.write(JSON.stringify({ error: "timeout", tail: buf.slice(-200) }) + "\n"); process.exit(2); }, 120000);
