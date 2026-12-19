# Arsenal: levers, patterns and evidence rules

The detail behind [SKILL.md](../SKILL.md). The core file says what to produce first; this file says how, with the
reasons. Nothing here is a fixed method: the rule is the highest performance, and these are ways that have reached it.

## Aim: a multiple, not a percentage
- **The target is a multiple on a pinned workload** (e.g. "3x faster cold start", "120 fps at stock settings"). Every
  report names the current multiple against it.
  *Why:* discipline without ambition drifts into polishing small wins. A run that reports "-10 % per step" for hours
  looks busy; "1.09x of 3x" shows at once that it is off course.
- **The headline metric is what the user sees** (e.g. tap -> content visible, not the launcher's own timer). Every
  must-not-regress metric (e.g. login, quick settings, frame pacing, memory) appears in every arm table; an arm that
  wins the headline but regresses one of them is not adopted.

## The bold-options pass
- **List the bold options before ranking.** For every cost on the critical path, and for every stock or heavy entry in
  the component inventory, ask the lever-order questions below and write the answers down; then rank them. Asked for
  "the bold way", answer with this list, not with the one lever already in flight. Keep an "anything else?" row: the
  list is open-ended, and the best idea is often one no checklist names.
  *Why:* a lead that only extends the current lane misses the large multiples (native compilation, self-written
  replacements) that a plain checklist surfaces in a minute.
- **Rank by ceiling before building**: share of the critical path x the speedup the lever could reach (Amdahl), from
  the first profile. Check what runs beside a cost before counting it: work that overlaps it (an async unpack, a
  background compile) refills the gap when it goes. If the obvious levers cannot add up to the target, change *what*
  is computed, not only how fast.
  *Why:* a 2x lever on 80 % of the time beats any number of kernel tweaks on the other 20 %, and removing a cost that
  something else was hiding behind frees almost nothing.
- **Every report ends with "bold options not taken"**: the rows nobody is working on, each with the reason. It keeps
  the big levers in view after the first lanes start.

## The lever order (the one order; SKILL.md lists the same)
Ask in this order, then rank the answers by measured ceiling. The order is a prior, not a verdict: a lower rung with a
bigger measured ceiling outranks a higher one. The first lanes take the top two or three rungs that apply, in parallel;
micro-optimisation comes last.
1. **Don't do the work:** skip, cache, snapshot/restore, prewarm, precompute, lazy. Stop work nobody asked for (e.g.
   background services that start at login) instead of overlapping it.
2. **Compile it ahead, native, for this machine:** AOT everything that runs on a JIT or interpreter (managed runtimes
   with full compilation and app/boot images, JS code caches and startup snapshots, shader and pipeline caches,
   translation caches); rebuild hot native code for the exact CPU with -mcpu, LTO and PGO/BOLT trained on the real
   workload.
3. **Take the platform's own fast path before building one:** the process-creation path its own browser uses (a
   preloaded app zygote instead of a cold app process per worker), its hardware codecs, its existing tunnels, its own
   services.
4. **Build our own:** when nothing suitable exists, or what exists is heavy for this job, build our own
   high-performance version without hesitation (playbook below).
5. **Do less of it:** fewer steps or iterations, smaller data or resolution plus upscale, a distilled or smaller model,
   early exit.
6. **Run it on the right unit:** GPU, NPU or matrix unit, SIMD, int8/fp8.
7. **Overlap it:** async handoff, pipelining, prewarmed pools.
8. **Micro-optimise:** kernels, fusion, syscall paths.

*Why this order:* the large multiples come from changing what runs (a prewarmed process pool for app start; no VM at
all for a Linux terminal; restoring a snapshot instead of booting). A micro-optimisation only shrinks whatever the top
rungs leave, so it pays last. The platform's fast path sits above building our own because it reaches the same
ceiling with less code; when it is missing or heavy for the job, build.

## Build our own: the playbook (TailRemote spirit)
- **Default to building it, everywhere.** When nothing suitable exists, or what exists is heavy for this job, build our
  own high-performance version. This covers every place, not only the product's critical path: the device runtime, the
  test harness, device control, builds, input transfer, verification and the agents' own coordination.
- **Keep one inventory of every component** (stock / heavy / ours, with its measured cost) and treat each stock or
  heavy entry as a candidate until a measurement clears it.
- **Minimal and purpose-built, behind the same interface**: a terminal page instead of a general web terminal, a C
  stack instead of a framework.
- **Written straight against the OS's lowest stable API**, with no framework in between.
- **Proved black-box against the original** under the same seeded conditions, into the same receiver.
- **Size and latency are headline numbers**, and the harness is published with the raw data.
- **Report what got worse too, and compare like with like.** TailRemote's C stack used more CPU than libwebrtc at
  1440p120 (36.4 vs 27.0 %), and its size comparison set a compressed installer against an uncompressed library.
- **Prefer our own layer over patching vendor bytes**; keep vendor artifacts byte-identical behind a hash gate.
- **Where "everywhere" stops.** It never includes bypassing DRM, anti-tamper, licensing or other protection; a
  protected component that refuses the new environment is a known limitation. It never replaces a safety, crypto or
  key-storage component (a crash guard, a TLS stack, a keystore) without a review; when one is the bottleneck, make it
  cheaper without making it weaker, and prove it on the device.

**TailRemote** (https://github.com/LewisOrton/tailremote) is the model: it replaced libwebrtc and its HTTP library with
purpose-built ones written against the lowest stable OS API, proved each black-box against the original under seeded
identical conditions, and published the harness (https://github.com/LewisOrton/remote-desktop-benchmark). Its own
published benchmark, C WebRTC stack vs libwebrtc into the same receiver: p99 11.7 vs 87.3 ms at 1440p120 HEVC.

## Patterns that worked (rewrite whatever layer is the bottleneck)
- gate syscall traps by argument;
- make a guard cheaper without making it weaker;
- replace a VM with a native stand-in;
- map one socket family to another;
- relay a refused service;
- stub a missing kernel family the way the kernel itself would answer;
- present a frame before the guest compositor's deadline;
- hand processes off from a pre-warmed pool;
- mirror guest scheduling onto host priorities;
- replace a heavyweight dependency with a purpose-built one, proved black-box against the original under the same
  seeded conditions (TailRemote, above);
- reuse what the platform already ships instead of bundling it (the browser's hardware decoder, an existing encrypted
  tunnel, the vendor app's own compositor bridge);
- restore a saved state instead of booting (the showcase: 4.04x, from the top rung, after micro-tuning the boot gave
  1.06x).

## Acceptance gate, declared up front
Bit-exact only where correctness demands it (file systems, IPC, guest images). For frames, media and generated output,
a quality threshold (e.g. PSNR/SSIM or a perceptual metric against the reference, plus a side-by-side look) decides.
*Why:* a bit-exact bar silently rules out whole rungs (step distillation, upscaling, int8) even when no user could tell
the difference.

## Evidence rules (two tiers)
Measure, then build, then prove: no change without a measurement that names the bottleneck. Fix the adoption rule
before reading any result.
- **Screen tier** decides what to pursue. Off-device numbers, or n ≥ 3 on the device, are enough to kill a lane, rank
  options or queue an arm for promotion. A screen result never adopts a change and is never published as the number.
- **Promote tier** decides adoption and any number that leaves the team:
  - an on-device A/B with a stock control in the same session, and a pinned commit plus artifact hash;
  - the noise floor measured in the same session: run the control against itself (A/A) and compare the arm's gain
    with it;
  - n ≥ 3 is a floor, not a target: size n to the noise (a p95 needs about 20 runs) and use a rank test on a noisy
    host;
  - adopt only when the lower bound of the gain's 95 % interval clears the declared threshold. Otherwise the arm is
    **inconclusive**: it cannot be adopted, and it stays visible in the record;
  - a close first result may be extended once with more runs; never lower the threshold, widen exclusions or drop a
    failing check to make an arm pass;
  - cost travels with time: report the memory (and power, where it matters) of every arm next to its speedup, against a
    declared budget. A clear time win can still fail on memory;
  - prove the final combination in one session as well; a switch that won alone can lose next to another;
  - an independent verifier recomputes the number before it is promoted (SKILL.md, the loop).
*Why:* detector misses, timers that read zero, two-cause confounds and switches that interact all look like wins until
measured. These rules follow fast-anything's evidence rules (see SKILL.md, companions).

## Time-box and escalate
If a lane's gain after a few rounds cannot reach its share of the target, kill it and start the next rung up. When the
last few adopted changes together moved the multiple by little while the target is far, the next round must open a
higher-rung lane, without waiting to be told.
*Why:* the method must correct its own course; a lead should not have to say "be bolder".
