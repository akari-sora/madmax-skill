// Build a saved state at the stock shell prompt (from the hashed inputs). Not timed.
import { V86 } from "v86";
import fs from "node:fs";
import path from "node:path";
const [, , IMG, OUT] = process.argv;
const e = new V86({
  wasm_path: path.resolve("node_modules/v86/build/v86.wasm"),
  bios: { url: path.join(IMG, "seabios.bin") }, vga_bios: { url: path.join(IMG, "vgabios.bin") },
  bzimage: { url: path.join(IMG, "buildroot-bzimage68.bin"), async: false },
  cmdline: "tsc=reliable mitigations=off random.trust_cpu=on", filesystem: {}, autostart: true, disable_keyboard: true, log_level: 0,
});
let buf = "";
e.add_listener("serial0-output-byte", async (b) => {
  buf += String.fromCharCode(b);
  if (buf.endsWith("~% ")) {
    const st = await e.save_state();
    fs.writeFileSync(OUT, Buffer.from(st));
    console.log("state bytes", st.byteLength);
    e.destroy().then(() => process.exit(0));
  }
});
