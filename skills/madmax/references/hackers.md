# Hackers and one-person rewrites

People and projects that made something run, or run far faster, where it "shouldn't", often by rewriting one whole layer.
Numbers come from the linked primary source (read 2026-12-19). Anything not confirmed is marked **unverified**.
Kinds: syscall, display/GPU, cold start/caching, scheduling, terminal, process/method.
Excluded on purpose: anything whose essence is bypassing DRM, anti-cheat, jailbreaks or protections.

## Syscall and process
- **rr** (Mozilla; O'Callahan et al.): record/replay debugger. Plain ptrace costs context switches per syscall, so rr injects an in-process interception library, with seccomp-bpf filters deciding which syscalls still trap. Paper: recording and replay slowdown under 2x on its workloads; the in-process interception is called "a large reduction" in overhead (Fig. 5, no single number quoted); `make` (2430 short-lived processes) is the worst case because the library starts only after exec.
  https://arxiv.org/abs/1705.05937 . Rule: move the common, boring syscalls out of the tracer and let a filter pick the rare ones; measure the fork/exec-heavy workload separately. Kind: syscall.
- **Hermit / Reverie** (Meta): deterministic execution of unmodified x86-64 Linux programs; controls thread scheduling, time, random data, CPUID over a ptrace backend. No speed number in the README.
  https://github.com/facebookexperimental/hermit . Rule: pin the sources of nondeterminism (time, scheduling) in the test rig so A/B variance shrinks before you trust a delta. Kind: process/method.
- **Asahi muvm** (Asahi Linux): runs x86 programs on a 16K-page host by putting FEX inside a microVM with a 4K-page guest kernel; the guest server accepts requests to start more programs in the same VM, so several GUI apps share one VM. No number in the README.
  https://github.com/AsahiLinux/muvm . Rule: when one global property (page size) breaks a whole class of software, isolate that property in a thin boundary instead of patching every program. Kind: syscall/cold start.

## Display, GPU, terminal
- **Asahi GPU drivers** (Alyssa Rosenzweig, Asahi Lina and team): reverse-engineered Apple GPU driver, first conformant OpenGL ES 3.1 for M1/M2 (Aug 2023); the blog states Apple's own drivers were not conformant. Later OpenGL 4.6/ES 3.2 (Feb 2024, secondary source).
  https://asahilinux.org/2023/08/first-conformant-m1-gpu-driver/ . Rule: use the vendor's official conformance suite as the acceptance gate for a rewritten layer. Kind: display/GPU.
- **tinygrad** (George Hotz, tiny corp): userspace AMD driver (`tinygrad/runtime/ops_amd.py`, "AM driver" needs the kernel module unloaded) and AMD over USB3 via a reflashed adapter, no kernel driver. Speed numbers: **unverified**; USB3 link capped at 10 Gbps per press.
  https://docs.tinygrad.org/developer/am/ . https://www.tomshardware.com/pc-components/gpus/tiny-corp-heralds-worlds-first-amd-gpu-driven-via-usb3-egpus-tested-on-apple-silicon-with-linux-and-windows-also-supported . Rule: a driver is just code that writes registers; own it in userspace and the OS stack stops being a blocker. Kind: display/GPU.
- **Ghostty** (Mitchell Hashimoto) and **Alacritty**: GPU terminals; Ghostty's README says each terminal has a dedicated read, write and render thread, OpenGL on Linux and Metal on macOS, within a few percent of Alacritty and "something like 100x faster" than Terminal.app/iTerm (author's claim; benchmark method not in the README).
  https://github.com/ghostty-org/ghostty . https://github.com/alacritty/alacritty . Rule: separate IO, parse and render threads; a busy producer must not block the frame. Kind: terminal.
- **refterm** (Casey Muratori): reference monospace terminal renderer claimed several orders of magnitude faster than Windows Terminal. The repository was not reachable on 2026-12-19; claim from search-snippet of the README, **unverified**. Microsoft later reported roughly 2x throughput in a 1.22 PR (forum comment, **unverified**).
  https://github.com/cmuratori/refterm . Rule: write the dumb fast version (glyph cache, one draw call per frame) first to prove the target is reachable. Kind: terminal.
- **Mosh** (Winstein, Balakrishnan): predictive local echo hides network latency. Paper: median keystroke response under 5 ms vs 503 ms for SSH on EV-DO; mean 173 ms vs 515 ms; 70% of keystrokes displayed immediately, over 40 h of real use.
  https://mosh.org/mosh-paper.pdf . Rule: show the predicted result now, reconcile later, and mark uncertain predictions visibly. Kind: terminal/display.

## Cold start, caching, build speed
- **uv** (Astral): Python installer rewritten in Rust. One global cache; installs reflink on macOS and hardlink on Linux. README: "10-100x faster than pip"; BENCHMARKS.md warns results vary by filesystem and package set, and separates warm from cold cache (charts only, no table).
  https://github.com/astral-sh/uv/blob/main/BENCHMARKS.md . Rule: key a cache by content, materialize with link/reflink instead of copy, and always report warm vs cold. Kind: cold start/caching.
- **mold** (Rui Ueyama, author of lld): parallel linker. README (Aug 2026 benchmarks, median of 3 after warm-up): 4.9x faster than lld and 1.9x faster than wild at the median; Chromium 145 debug link 16.64 s (lld) vs 1.65 s (mold) on a 64-core Threadripper.
  https://github.com/rui314/mold . Rule: when a tool's architecture limits parallelism, rewrite it; the author of the old one is the best person to do so. Kind: cold start/scheduling.
- **Bun**: README says a Node-compatible runtime that "dramatically" cuts startup time and memory (no number given, **unverified**).
  https://github.com/oven-sh/bun . Rule: cold-start cost is often in the module loader and package manager, not the engine. Kind: cold start.
- **llamafile / Cosmopolitan** (Justine Tunney): hand-written CPU matmul kernels. Her post: prompt evaluation 30% to 500% faster than llama.cpp depending on CPU; kernels 2x faster than MKL for some matrix sizes. APE makes one file valid as both a shell script and a Windows PE, so it runs on several OSes unchanged.
  https://justine.lol/matmul/ . https://justine.lol/ape.html . Rule: a hot inner loop is worth a bespoke kernel; one artifact for many targets removes install steps. Kind: cold start/syscall.

## Compatibility by reimplementation
- **Android Translation Layer** (GitLab, NLnet-funded): runs Android apps on desktop Linux without a VM by reimplementing the Android APIs over GTK/Linux and reusing ART and libcore. Speed claims are third-party, **unverified**.
  https://gitlab.com/android_translation_layer/android_translation_layer . https://nlnet.nl/project/ATL/ . Rule: if the guest is architecture-independent bytecode, emulate the API, not the hardware. Kind: process/display.
- **Skyline** (discontinued): Switch emulator on Android that reimplements the console OS services (HLE) rather than emulating the whole system; README credits Ryujinx's HLE as reference. No numbers.
  https://github.com/skyline-emu/skyline . Rule: reimplement the service interface, keep the guest code. Kind: process/syscall.
- **v86**: x86 to WebAssembly JIT in the browser; hot code is compiled per page, cold code interpreted. Wasm lacks arbitrary jumps, mmap and patching, so each page becomes one function with a big br_table; floating point goes through softfloat and is slow; the page cap must stay low or memory blows up.
  https://github.com/copy/v86/blob/master/docs/how-it-works.md . Rule: write down which platform limits forced which design, then budget memory against the cap. Kind: syscall/cold start.
- **JSLinux** (Fabrice Bellard): x86 PC emulator in JavaScript, now TinyEMU compiled to wasm; x86 emulation about 100 MIPS; reuses VirtIO devices to speed up. Also QEMU, TinyCC, QuickJS.
  https://bellard.org/jslinux/tech.html . Rule: reuse paravirtual devices instead of emulating real hardware. Kind: syscall/cold start.
- **Dmitry Grinberg, Linux on an 8-bit AVR**: ARM emulator (uARM) on an ATmega1284p with external RAM; about 6.5 kHz effective, raised to about 10 kHz with FPM RAM mode and an icache change; 2 h to a bash prompt, 4 more to full Ubuntu. Hypercalls use an architecturally undefined opcode with arguments in registers.
  https://dmitry.gr/?r=05.Projects&proj=07.%20Linux%20on%208bit . Rule: a hypercall via an undefined instruction is the cheapest guest-host door; also publish how long it really takes. Kind: syscall/method.
- **SerenityOS / Ladybird**: whole OS and browser engine written from scratch. README says Ladybird is alpha; no speed claims. https://github.com/LadybirdBrowser/ladybird . Rule: from-scratch is feasible when the standards are the spec, but plan for a long compatibility tail. Kind: method.
- **Ken Shirriff and other hardware reverse engineers**: method only. Rule: derive the behavior from photos, dumps and probes, write down what was observed vs inferred. No numbers used.

## Patterns that recur
1. Find the one expensive boundary crossing (ptrace stop, page fault, copy, process spawn) and make it rare, not cheaper.
2. Content-addressed cache plus link/reflink beats copying; always label warm vs cold.
3. Reimplement the interface above the hardware when the guest is portable code (ATL, Skyline).
4. Isolate one incompatible global property in a thin boundary (muvm).
5. Acceptance by an official conformance suite (Asahi GPU) or a same-seed black-box comparison.
