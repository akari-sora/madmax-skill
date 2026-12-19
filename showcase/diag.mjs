// Diagnostic only (not a timed arm): boot stock, then read /proc/cmdline and dmesg from the guest.
import { V86 } from "v86";
import fs from "node:fs";
import path from "node:path";
const [, , IMG, OUT] = process.argv;
const cmdline = "tsc=reliable mitigations=off random.trust_cpu=on" + (process.env.MM_DIAG ? " " + process.env.MM_DIAG : "");
const e = new V86({
  wasm_path: path.resolve("node_modules/v86/build/v86.wasm"),
  bios: { url: path.join(IMG, "seabios.bin") }, vga_bios: { url: path.join(IMG, "vgabios.bin") },
  bzimage: { url: path.join(IMG, "buildroot-bzimage68.bin"), async: false },
  cmdline, autostart: true, disable_keyboard: true, filesystem: {}, log_level: 0,
});
let buf = "", stage = 0;
const cmds = ["cat /proc/cmdline; uname -a; nproc; cat /proc/meminfo | head -2\n", "dmesg | cat\n"];
e.add_listener("serial0-output-byte", (b) => {
  buf += String.fromCharCode(b);
  if (buf.endsWith("~% ")) {
    if (stage < cmds.length) { e.serial0_send(cmds[stage++]); }
    else { fs.writeFileSync(OUT, buf.replace(/\r/g, "")); e.destroy().then(() => process.exit(0)); }
  }
});
setTimeout(() => { fs.writeFileSync(OUT, buf); process.exit(2); }, 60000);
