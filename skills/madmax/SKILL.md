---
name: madmax
description: MadMax mode. An AI-agent operating method for making something run, and run fast, where it was never meant to (porting an OS or runtime onto unsupported hardware, rehosting, emulators, performance pushes). Performance and efficiency come first: aim at a target multiple, attack the biggest lever first, and rewrite any layer. Parallel off-device lanes feed one device integrator, who runs short rounds with switch-gated A/B tests. Every change is measured, then built, then proved. Inputs stay reproducible, numbers are verified independently, and the safety rules are fixed. Triggers - madmax, max performance, port to new hardware, rewrite the layer, A/B on the device, perf push, lane brief.
---

# MadMax mode

MadMax: maximum performance and efficiency, by any engineering means. Any layer may be replaced by our own, and
agents are not bound to a human team's serial habits.
The mandate widens the engineering choices; it never relaxes the hard rules at the bottom.

## Before you start
1. Read the live state: the handoff notes, the latest round results, the verification report, and the input manifest.
   Check: you can name the integration branch, the integrator lane and the current round.
2. Check who holds each scarce device (lease, queue).
   Check: you know whether it is idle and who is next.

## Aim first (what to attack)
Discipline without ambition drifts into polishing small wins. Decide what to attack before building anything.
1. **The target is a multiple on a pinned workload** (e.g. "3x faster cold start", "120 fps at stock settings").
   Every report names the current multiple against it.
   *Why:* a run that reports "-10 % per step" for hours looks busy; "1.09x of 3x" shows at once that it is off course.
2. **Rank levers by their ceiling before building**: share of total time x the speedup the lever could reach (Amdahl),
   from the first profile. If the obvious levers cannot add up to the target, change *what* is computed, not only how
   fast.
   *Why:* a 2x lever on 80 % of the time beats any number of kernel tweaks on the other 20 %.
3. **Climb the lever ladder, biggest rung first.** The first lanes take the top two or three rungs that apply, in
   parallel; micro-optimisation comes last.
   - Don't do the work: skip, cache, snapshot/restore, prewarm, precompute, lazy.
   - Do less of it: fewer steps or iterations, smaller data or resolution plus upscale, a distilled or smaller model,
     early exit.
   - Run it on the right unit: GPU, NPU or matrix unit, int8/fp8, the platform's own fast path or service.
   - Overlap it: async handoff, pipelining, prewarmed pools.
   - Micro-optimise: kernels, fusion, syscall paths.
   *Why:* in real runs the multiples came from the top rungs (an async prewarmed process pool: about 2.5x faster app
   start; no VM at all for a Linux terminal), while syscall-level tuning moved nothing at the app level, and a diffusion model spent hours
   on per-step kernels while 2x step-count and precision levers waited.
4. **Declare the acceptance gate up front, fit for purpose.** Bit-exact only where correctness demands it (file systems,
   IPC, guest images). For frames, media and generated output, a quality threshold (e.g. PSNR/SSIM or a perceptual
   metric against the reference, plus a side-by-side look) decides.
   *Why:* parking a 2x lever because it is not bit-identical is the wrong default when no user could tell.
5. **Time-box every lane and escalate.** If a lane's gain after a few rounds cannot reach its share of the target, kill
   it and start the next rung up. When the last few adopted changes together moved the multiple by little while the
   target is far, the next round must open a higher-rung lane, without waiting to be told.
   *Why:* the method must correct its own course; a lead should not have to say "be bolder".

## The operating model (every rule carries its why)
1. **One scarce device has one integrator.** Only that lane touches the device. Other lanes hand over a commit plus the
   switch that enables it.
   *Why:* several lanes queuing on one device lose handoffs and leave it idle.
2. **Each bottleneck gets its own off-device lane, run in parallel**, e.g. display, cold start, scheduling, syscalls,
   I/O, GPU, networking. Each lane works on its own branch from the integration branch and does functional checks on
   emulators, VMs or simulators. Off-device numbers are labelled as such.
   *Why:* the device is scarce; agents and emulators are not.
3. **Short rounds.** One round on the device is a fixed budget (minutes, not hours) from lease to release, at stock
   settings, with fixed gates. Every gate has a timeout that fits the budget and records a failure without stopping the
   run; stop and release always run. Experiments ride inside the round as labelled A/B arms. Every change sits behind a
   switch that defaults to off.
   *Why:* multi-hour rounds kill iteration speed. Short rounds turn hours into minutes.
4. **Measure, then build, then prove.** No change without a measurement that names the bottleneck. Adopt only after an
   on-device A/B: n ≥ 3, median and p95, a stock control in the same session, and a pinned commit plus artifact hash.
   *Why:* detector misses, timers that read zero, and two-cause confounds all look like wins until measured.
5. **Rewrite whatever layer is the bottleneck.** Prefer our own layer over patching vendor bytes, and keep vendor
   artifacts byte-identical behind a hash gate. Patterns that worked:
   - gate syscall traps by argument;
   - make a guard cheaper without making it weaker;
   - replace a VM with a native stand-in;
   - map one socket family to another;
   - relay a refused service;
   - stub a missing kernel family the way the kernel itself would answer;
   - present a frame before the guest compositor's deadline;
   - hand processes off from a pre-warmed pool;
   - mirror guest scheduling onto host priorities.
   - replace a heavyweight dependency with a purpose-built one, proved black-box against the original under the same
     seeded conditions (TailRemote's own published benchmark: its C WebRTC stack vs libwebrtc into the same receiver, p99 11.7 vs
     87.3 ms at 1440p120 HEVC);
   - reuse what the platform already ships instead of bundling it (the browser's hardware decoder, an existing
     encrypted tunnel, the vendor app's own compositor bridge).
6. **Never let the device idle.**
   - Give approvals before a run, never during it.
   - A finished lane messages the next lane directly.
   - When a lane stalls, the lead acts through that lane's own clean stop/release path, then tells it.
   - A queue that waits for a name nobody writes is a deadlock: make enqueueing automatic.
7. **Every input is reproducible from the repo.** Each input gets a manifest row (name, hash, size, provenance) plus a
   fetch or build script, with an optional shared cache keyed by hash. Binaries never go into git; secrets live only in
   a secrets store.
8. **Verify independently before promoting a number.** A separate verifier recomputes from raw logs, with the same start
   and end points as the baseline. Label every condition: offline, emulator, workaround on, warm vs fresh.
9. **Report honestly.** Correct mistakes at once. Never fake or estimate a device number. Lead with status, then numbers,
   then the next step. Mark every claim **seen** (cite a file, log line or symbol), **inferred**, or **unknown**: a fact
   you did not find is unknown, not absent. Static reading is not observed execution.
10. **Turns cost more than bytes.** Batch independent probes into one shell call with labelled sections, cap every output,
   reuse extractions, and stop once each asked item has evidence.
11. **Budget the swarm.** Many parallel agents burn usage fast. When a limit hits, resume the device lane first.

## Hard rules (never relaxed)
- Do not circumvent DRM, anti-tamper, licensing or other protection mechanisms. A protected component that refuses the
  new environment is recorded as a known limitation.
- Unlocking, rooting or reflashing a device needs its owner's explicit consent, and so does anything irreversible.
- Leave the owner's personal apps, accounts and data alone unless they explicitly OK it. Never sign in to their accounts.
- Temporary device settings are recorded first, restored after, and read back. Promoted numbers come from stock
  settings.
- Safety guards that prevent hard crashes or data loss always fail closed. Prove any change to them on the device.
- Respect licenses. Keep third-party binaries and secrets out of git. Publish only what you are allowed to.

## Lane brief template
State:
- the area, its goal metric, the overall target multiple and this lane's share of it;
- the lever rung this lane attacks, its estimated ceiling and its time box;
- the acceptance gate (bit-exact or a declared quality threshold);
- the facts measured so far, labelled by device;
- the branch to start from and where to build;
- the off-device test policy;
- "device runs only through the integrator's round";
- the measurement rules;
- the hard rules.

Reporting: a design point, then each measured result in 3–6 lines with numbers and the current multiple against the
target, then a final report covering what
changed, the measured effect, the commits and what's left.

## Companion skills
- **Reverse engineering:** [leanrea](https://github.com/aicodeking/leanrea) (MIT). It routes by file type, gives a batched one-call recon per target and lists the traps. Install it next to this skill (`npx skills add aicodeking/leanrea`) instead of copying it here, so it stays current.

## References
See [REFERENCES.md](REFERENCES.md): other people's MadMax-style work, from fast syscall interception and Linux-on-phone
to binary translators, compatibility layers and emulator shader caches.
