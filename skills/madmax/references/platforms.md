# Platforms: interception, translation, compatibility layers, GPU paths

Other people's MadMax work across platforms: layers rewritten, or tricks that made something run, and run fast, where it "shouldn't".
Every number comes from the linked primary source (paper, project docs, source code), read on 2026-12-19. Anything else is marked *inferred* (our reading) or *unverified*.
Kinds: syscall, display/GPU, cold start/caching, scheduling, terminal, process/method.
Excluded on purpose: anything whose essence is bypassing DRM, anti-cheat, jailbreaks or other protections.

## Syscall interception and translation layers
- **zpoline** (USENIX ATC '23): rewrites x86-64 `syscall` into the 2-byte `callq *%rax`, which lands in a nop-sled trampoline at virtual address 0. Hook cost per call: ptrace 31,201 ns, int3 1,342, SUD 1,156, zpoline 41, LD_PRELOAD 6. The paper says the trick doesn't carry to ARM, and it needs `mmap_min_addr=0`.
  https://www.usenix.org/system/files/atc23-yasukata.pdf · syscall · Lesson: trap once, then branch. A signal per syscall costs about 1 µs; a patched branch costs tens of ns.
- **lazypoline** (DSN '24): a slow path (SUD SIGSYS) finds each site on first use, then rewrites it to the fast path. Overhead vs native: zpoline 1.23×, lazypoline 2.38× (1.66× without the SIMD/FPU `xsave`), SUD 20.8×. Merely enabling SUD costs 1.42× on every syscall. glibc keeps `xmm0` live across syscalls, so dropping the state save is not free.
  https://adriaanjacobs.github.io/files/dsn24lazypoline.pdf · syscall · Lesson: discover lazily, patch only what really runs, and measure what your state save costs.
- **ASC-Hook** (arXiv 2412.05784) and **svc-hook**: arm64 `svc` rewriting. ASC-Hook turns `mov x8,#nr`+`svc` into `mov`/`adrp x8`+`br x8` with per-site trampolines, falling back to signals for sites it can't pair. Its hook costs about 5× LD_PRELOAD's 6.79 ns, while signal interception costs 29× and ptrace 61× as much as ASC-Hook's. The average loss is 3.7% on syscall-heavy apps. svc-hook rewrites every `svc` into a `b` within ±128 MB before `main`, on Linux, Android and the BSDs.
  https://arxiv.org/html/2412.05784v4 · https://github.com/retrage/svc-hook · syscall · Lesson: site lists are "shareable … as long as the library versions are the same", so compute them once per library hash.
- **gVisor Systrap**: seccomp `RET_TRAP` raises SIGSYS in a stub, which hands the request to the Sentry through shared memory. On x86 it patches `mov;syscall` (7 bytes) into `jmp *%gs:off`; arm64 has no patching (`usertrap_arm64.go`). The stub spins, then sleeps on a futex after 20 µs passes twice; a stub slow to acknowledge is kicked after 500 ns. Time comes from the cycle counter, and spinning is off on single-CPU hosts.
  https://gvisor.dev/blog/2023/04/28/systrap-release/ · https://github.com/google/gvisor/blob/master/pkg/sentry/platform/systrap/shared_context.go · syscall/scheduling · Lesson: a cross-process handoff wants spin-then-sleep with a two-strike rule and a CPU-count gate.
- **SaBRe**: a load-time selective rewriter for syscalls, vDSO and named functions; backends are x86_64 and RISC-V only. https://github.com/srg-imperial/SaBRe · syscall.
- **Linux seccomp action cache** (`kernel/seccomp.c`, read in v5.15): each filter keeps a bitmap of syscall numbers that always return ALLOW, and those skip BPF. The emulator bails on any load except `nr`/`arch`. Stacked filters inherit the previous bitmap.
  https://github.com/torvalds/linux/blob/v5.15/kernel/seccomp.c · syscall · Lesson: dispatch on the syscall number first. Every argument or IP check evicts that number from the cache.
- **WSL1 → WSL2**: WSL1 ran Linux binaries as NT "pico processes". A kernel-mode pico provider received every syscall and exception and translated them to NT. WSL2 moved to a real kernel in a managed VM: up to 20× faster unpacking a tarball, 2–5× on `git clone`, `npm install` and cmake, plus "full system call compatibility".
  https://learn.microsoft.com/en-us/archive/blogs/wsl/pico-process-overview · https://devblogs.microsoft.com/commandline/announcing-wsl-2/ · syscall · Lesson: translation layers lose on file-heavy work and on the syscall long tail. Measure the filesystem path first.
- **Darling**: macOS binaries on Linux with no VM. A Mach-O loader plus a userspace kernel server (`darlingserver`) implement Mach IPC, POSIX and Darwin syscalls; the frameworks are reimplemented on top.
  https://github.com/darlinghq/darling · syscall · Lesson: a foreign IPC model (Mach, Binder) can live in a userspace server next to the guest.
- **io_uring**: submission and completion rings shared with the kernel. With kernel-side polling (SQPOLL) an app can do IO "without performing a single system call"; the poller sleeps after an idle time (default 1 s). Random 4k reads: 1.7M IOPS polled, 1.2M unpolled, against aio's 608K.
  https://kernel.dk/io_uring.pdf · syscall · Lesson: when crossings dominate, share a ring and let one side poll.
- **Unikraft** (EuroSys '21): specialized unikernels. Images are about 1 MB, run in under 10 MB of RAM, and boot in about 1 ms on top of the VMM (2–40 ms total). nginx, SQLite and Redis run 1.7–2.7× faster than on Linux guests. Syscall translation is 2–3× cheaper than a Linux syscall but 10× a function call.
  https://arxiv.org/abs/2104.12721 · syscall/cold start · Lesson: the cheapest syscall is a function call, so link against your layer where you can.

## Binary translation and emulation
- **Rosetta 2** (Apple): translates whole x86-64 apps on Apple silicon, including apps that themselves JIT, and says translation "takes time" at launch.
  - dougallj's analysis: it translates the entire text segment ahead of time and uses the JIT rarely. Translation is mostly one ARM instruction per x86 instruction, with canonical state at every instruction boundary (precise exceptions).
  - CALL/RET become BL/RET, so the return-address predictor still works. It uses the FlagM/FlagM2 flag instructions, a hardware TSO memory-ordering mode, and skips flags nobody reads.
  - https://developer.apple.com/documentation/apple-silicon/about-the-rosetta-translation-environment · https://dougallj.wordpress.com/2022/11/09/why-is-rosetta-2-fast/ · cold start/caching · Lesson: translate ahead of time and cache it, keep code locality, and borrow hardware help (TSO, flags) instead of emulating it.
- **Box64**: runs x86-64 Linux programs on Arm, RISC-V and LoongArch. It "leverages native system libraries (libc, libm, SDL, OpenGL)" instead of emulating them, and its DynaRec is 5–10× faster than the interpreter. DynaCache (on by default, 2,048 MiB cap) persists translated code. rcfile sections set options per executable, and libjvm and Mono get safer flags automatically.
  https://github.com/ptitSeb/box64 · https://github.com/ptitSeb/box64/blob/main/docs/USAGE.md · cold start/caching · Lesson: emulate only the app; call the host's own libraries.
- **FEX-Emu**: forwards OpenGL/Vulkan calls to host libraries, has an experimental code cache, and per-app config (for example, skipping memory-model emulation).
  - FEX-2609 made the disk cache usable with `FEX_DISKCACHE=1`: a FOZ database is checked before jitting, but it has no size limit or eviction yet.
  - https://github.com/FEX-Emu/FEX · https://fex-emu.com/FEX-2609/ · cold start/caching · Lesson: persist JIT output, and allow risky speedups per app.
- **Hangover**: x86 Windows apps on aarch64 Wine. Emulator DLLs (FEX via ARM64EC, Box64) emulate only the application; "as soon as the application does a Windows/Wine system call … it's executed outside the emulator".
  https://github.com/AndreRH/hangover · syscall · Lesson: leave emulation at the earliest stable ABI boundary.
- **QEMU**: TCG translates guest code into cached Translation Blocks and chains them directly (`goto_tb` patched jumps, `lookup_and_goto_ptr`), so it rarely returns to the main loop. User mode translates syscalls generically (endianness, 32/64-bit arguments) and calls the host's.
  https://www.qemu.org/docs/master/devel/tcg.html · https://www.qemu.org/docs/master/user/main.html · syscall · Lesson: chain hot paths and skip the dispatcher. QEMU's KVM path is not covered; see Firecracker for a KVM VMM.
- **CheerpX / WebVM**: unmodified x86 Debian binaries in the browser. An x86 interpreter finds hot code, and an x86→Wasm JIT compiles it into new Wasm modules. Linux syscalls are emulated. The disk is a block-based ext2 image served over HTTP/CDN (fetched on demand: *inferred*), with changed blocks kept in IndexedDB.
  https://leaningtech.com/webvm-server-less-x86-virtual-machines-in-the-browser/ · cold start · Lesson: serve a disk image by blocks instead of copying it all up front (*inferred*).
- **iSH and UTM SE** (no JIT allowed): iSH uses "gadgets", a threaded-code interpreter with tail calls, about 3–5× faster than switch dispatch. UTM SE ships QEMU with a threaded interpreter, so it needs no jailbreak or JIT workaround and is on the App Store.
  https://github.com/ish-app/ish · https://github.com/utmapp/UTM · process/method · Lesson: when the platform forbids W+X, a threaded interpreter is the legitimate fast path.

## Running one OS inside another
- **Wine / Proton**: Proton builds Wine together with DXVK and vkd3d-proton (`make dxvk`, `make vkd3d-proton`). esync and fsync are "eventfd-based" and "futex-based in-process synchronization primitives" (`PROTON_NO_ESYNC`/`PROTON_NO_FSYNC` turn them off). That they replace round trips to wineserver is *inferred*.
  https://github.com/ValveSoftware/Proton · scheduling · Lesson: take hot synchronization off the central server and put it in shared memory or futexes.
- **Wayondroid**: LineageOS 20 inside an ordinary Android app, with no root, VM or kernel module. Guest init, zygote and SurfaceFlinger run as app processes on a userspace container runtime (a rootless seccomp/SIGSYS chroot) and a userspace `binderd`.
  - Display is zero-copy (Android 10+) and refresh-matched (11+); the GPU path is gfxstream. The guest kills its cached apps over a RAM budget or when the phone runs low.
  - https://github.com/yoro1836/wayondroid · syscall/display · Lesson: one Android can run inside another as plain app processes. Waydroid itself (a container needing kernel support) is not covered here.
- **TAWC**: Linux distros on unrooted Android. A PRoot replacement ("similar to PRoot but faster because it uses a single process"), a Smithay Wayland compositor, XWayland, and a libhybris fork that loads the phone's GLES/Vulkan drivers from glibc programs.
  - Its README warns that Android 12+ "may kill rootfs processes past ~32" (the phantom process killer).
  - https://github.com/wmww/tawc · terminal/display · Lesson: OS process policies are part of the platform. Test fork-heavy workloads.
- **Termux family**: termux-exec runs app-data binaries as `/system/bin/linker64 <file>`, which gets past Android 10+ W^X because SELinux only sees `system_linker_exec`. proot-distro says ptrace-based PRoot makes filesystem-heavy work "noticeably slower than native".
  - termux-x11 backs X buffers with AHardwareBuffers (with shm/fd fallbacks) and composites them with GL. A sharedUid build keeps the X server and Termux as one app, because off-screen apps get less CPU.
  - https://github.com/termux/termux-exec-package/blob/master/site/pages/en/projects/docs/technical/index.md · https://github.com/termux/proot-distro · https://github.com/termux/termux-x11 · terminal/scheduling.
- **Winlator / Mobox**: Wine + Box64 + Mesa (Turnip/Zink/VirGL) + DXVK on Android.
  - Winlator patches glibc (SysV shm becomes socket requests) instead of trapping.
  - Its Vortek Vulkan server compiles pipelines with ≥25,000-byte shader modules asynchronously, returning `VK_NOT_READY` until they're ready. X windows are AHardwareBuffers filled by a GPU copy.
  - Mobox exposes `TU_DEBUG` workarounds per GPU family.
  - https://github.com/brunodev85/winlator · https://github.com/brunodev85/winlator-app · https://github.com/olegos2/mobox · display/GPU.
- **twoyi**: a rootless Android 8.1 container as an app, which claims "Booting up twoyi is very fast (within three seconds) except for the initialization process". The ROM is not buildable from source and the project is discontinued; how it works is *unverified*. https://github.com/twoyi/twoyi · cold start.
- **Firecracker** (NSDI '20): a minimal KVM VMM. The spec, enforced by CI on every PR: VMM start in 8 CPU ms, ≤5 MiB overhead, ≤125 ms from InstanceStart to guest `/sbin/init`. The paper reports 150 microVMs/s per host.
  - Snapshots restore through a `MAP_PRIVATE` mapping of the memory file, so pages load on demand (or through a userfaultfd handler).
  - Lambda keeps a pool of pre-booted VMs sized by Little's law: "at 125ms creation time, one pooled MicroVM is required for every 8 creations per second".
  - https://github.com/firecracker-microvm/firecracker/blob/main/SPECIFICATION.md · https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md · https://www.usenix.org/system/files/nsdi20-paper-agache.pdf · cold start · Lesson: put latency budgets in CI, restore lazily, and size warm pools as rate × latency.

## GPU paths and shader stutter
- **Turnip (Mesa) on KGSL**: Vulkan for Adreno through `/dev/kgsl-3d0` (`tu_knl.cc`), so it needs no DRM node. Unrooted Android apps ship it; Winlator credits Turnip (that it uses the KGSL path is *inferred*).
  - `TU_AUTOTUNE_ALGO=profiled` times GMEM vs SYSMEM per render pass. `preempt_optimize` bounds non-preemptible time for GPU-composited systems. `TU_DEBUG_FILE` toggles debug options while running.
  - https://docs.mesa3d.org/drivers/freedreno.html · display/GPU · Lesson: A/B GPU modes inside one run, without restarts.
- **zink, venus, gfxstream**: zink gives desktop GL on a Vulkan-only device. venus (virtio-gpu) and gfxstream serialize API calls between VM and host, or between processes. https://docs.mesa3d.org/drivers/zink.html · https://docs.mesa3d.org/drivers/venus.html · https://android.googlesource.com/platform/hardware/google/gfxstream/ · display/GPU · Lesson: direct device access beats API remoting when you can get it (*inferred*).
- **ASurfaceTransaction** (Android NDK): hand an AHardwareBuffer plus an acquire fence straight to the compositor, with frame timelines, back-pressure, damage regions and per-buffer release callbacks (API 36). https://developer.android.com/ndk/reference/group/native-activity · display/GPU · Lesson: zero-copy presentation is a public API.
- **DXVK / vkd3d-proton**: DXVK 2.0 uses `VK_EXT_graphics_pipeline_library` to compile Vulkan shaders "at the time the game loads its D3D shaders, rather than at draw time". That shrinks its state cache from thousands of pipelines to "a few dozen to a few hundred". vkd3d-proton caches DXBC/DXIL→SPIR-V to cut stutter and load time.
  https://github.com/doitsujin/dxvk/releases/tag/v2.0 · https://github.com/HansKristian-Work/vkd3d-proton · cold start/caching · Lesson: move compilation to load time, and cache what is left.
- **Fossilize** (Valve): records Vulkan pipeline state once and replays it "on N devices to build up VkPipelineCache objects without having to run application"; it builds for Android arm64. https://github.com/ValveSoftware/Fossilize · cold start/caching.
- **Dolphin**: four shader modes in its source.
  - Specialized: stutter while shaders compile.
  - Exclusive Ubershaders: "near stutter-free" but "very high GPU" cost.
  - Hybrid: an ubershader covers until the specialized shader is ready.
  - Skip Drawing.
  - Plus "Compile Shaders Before Starting". The blog post is behind a bot check, so these come from `GeneralWidget.cpp`.
  - https://github.com/dolphin-emu/dolphin/blob/master/Source/Core/DolphinQt/Config/Graphics/GeneralWidget.cpp · display/GPU · Lesson: never block a frame on a compile; draw an approximation.
- **RPCS3**: "Async with Shader Interpreter" (recommended) draws approximated graphics through an interpreter until the native shader compiles. The LLVM recompiler compiles and caches PPU/SPU code once before first run.
  https://github.com/RPCS3/rpcs3/blob/master/rpcs3/rpcs3qt/tooltips.h · cold start/caching. Yuzu's sources are offline (site unreachable, repository 404), so it is not covered.
- **ART dexpreopt** (Android): compiled files stay usable "as long as all dependencies" are unchanged. The boot classpath and apps default to `speed-profile`, or `verify` when there is no profile. https://source.android.com/docs/core/runtime/configure · cold start/caching · Lesson: ship or cache AOT output keyed to its dependencies.

## Method
- **Asahi Linux**: m1n1 is a thin hypervisor that runs unmodified macOS on the real M1 hardware and logs every MMIO access. Driver behaviour is learned from traces, not from code.
  - Python on a second machine "puppeteers" the M1 over USB, and parts of the hypervisor can be updated live without a reboot.
  - GPU work went Python prototype → Rust driver (started Aug 18, first kmscube Sep 24). See also [hackers.md](hackers.md).
  - https://asahilinux.org/2021/08/progress-report-august-2021/ · https://asahilinux.org/2022/11/tales-of-the-m1-gpu/ · process/method · Lesson: trace the incumbent on real hardware, and iterate from a host-side REPL.
- **Mesa CI**: pre-merge tests on real boards (LAVA, CI-tron). A farm must finish a pipeline in under 15 min (about 10 min of tests) with at most one spurious failure a week. Each driver keeps fails/flakes/skips lists, and `DEQP_FRACTION` runs a slice. https://docs.mesa3d.org/ci/index.html · process/method.
- **FEX InstCountCI**: the expected AArch64 instruction count per x86 instruction lives in JSON in git, and CI diffs it, so codegen regressions show with no timing noise. https://wiki.fex-emu.com/index.php/Development:InstCountCI · process/method · Lesson: gate on deterministic counters, not only on timings.
- **TailRemote** (AGPL-3.0): a remote-desktop host that replaces its heavyweight dependencies and proves each replacement black-box. The numbers below are the project's own.
  - TailRTC is a C11 WebRTC stack. The method (`tailrtc/README.md`): TailRTC and libwebrtc M158 each send into the same black-box M158 receiver through a seeded local UDP impairment proxy, on an M3 Pro, in short runs (150 frames, 3 s).
  - Results: 1440p120 HEVC steady p99 11.7 vs 87.3 ms, though it used more CPU (36.4 vs 27.0%). Under 3% loss plus 80 ms RTT: 38.2–41.0 vs 4.8 fps. Footprint 0.49 MB vs 12.1 MiB, which compares a compressed `.dmg` with an uncompressed framework.
  - TailHTTP replaces three HTTP libraries and is checked with black-box contract tests.
  - The hosts are zero-framework, written straight to OS APIs. The installers are about 0.5 MB.
  - It reuses the browser's hardware HEVC decoder and the existing Tailscale WireGuard tunnel, so there is no viewer app and no relay. It ships a CLI plus `SKILL.md` for agents.
  - Its separate `rd-bench` stamps a CRC-8 barcode on every frame and measures what reaches the viewer's screen (FPS, drops, p50/p95/p99 jitter, freezes). It publishes raw recordings with SHA-256 sums and replays WAN conditions with `tc netem`.
  - https://github.com/LewisOrton/tailremote · https://github.com/LewisOrton/remote-desktop-benchmark · process/method · Lesson: prove a replacement against the incumbent under seeded, identical conditions, and publish the harness and raw data.
- **Official developer channels**: any retail Xbox can switch to Developer Mode through Microsoft's Partner Center to run your own apps. iSH and UTM SE above stay inside App Store rules. https://learn.microsoft.com/en-us/windows/uwp/xbox-apps/devkit-activation · process/method · Lesson: look for the platform's sanctioned door before anything else.
- **Safety on user devices**: none of these projects writes it down as a policy. The common pattern is risky modes that are opt-in, scoped per app, and have a fallback switch (FEX's experimental flags, Box64 profiles, termux-x11 `-legacy-drawing`, Dolphin/RPCS3 modes, Proton `PROTON_NO_*`).

