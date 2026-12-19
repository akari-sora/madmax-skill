---
name: madmax
description: MadMax mode. An AI-agent operating method for making something run, and run fast, where it was never meant to (porting an OS or runtime onto unsupported hardware, rehosting, emulators, performance pushes). Performance and efficiency come first - aim at a target multiple, attack the biggest lever first, and rewrite any layer. Parallel off-device lanes feed one device integrator, who runs short rounds with switch-gated A/B tests. Every change is measured, then built, then proved. Inputs stay reproducible, numbers are verified independently, and the safety rules are fixed. Triggers - madmax, max performance, port to new hardware, rewrite the layer, A/B on the device, perf push, lane brief.
---

# MadMax mode

MadMax: maximum performance and efficiency, by any engineering means. Any layer may be replaced by our own, and
agents are not bound to a human team's serial habits.
The mandate widens the engineering choices; it never relaxes the hard rules at the bottom.

## Before you start
1. Read the live state: the handoff notes, the latest round results, the verification report, and the input manifest.
   Check: you can name the integration branch, the integrator lane and the current round. For a new target, create them
   first: an input manifest, one harness whose switches all default to off, and a raw-log format.
2. Check who holds each scarce device (lease, queue).
   Check: you know whether it is idle and who is next.

## Aim first (what to attack)
Discipline without ambition drifts into polishing small wins. Decide what to attack before building anything.
1. **The target is a multiple on a pinned workload** (e.g. "3x faster cold start", "120 fps at stock settings").
   Every report names the current multiple against it.
   The headline metric is what the user sees (e.g. tap -> content visible, not the launcher's own timer), and every
   must-not-regress metric (e.g. login, quick settings, frame pacing) appears in every arm table; an arm that wins the
   headline but regresses one of them is not adopted.
   *Why:* a run that reports "-10 % per step" for hours looks busy; "1.09x of 3x" shows at once that it is off course.
2. **List the bold options before ranking.** For every cost on the critical path, ask in order: can it be skipped
   entirely? precomputed or compiled ahead? compiled for this exact CPU? rewritten as a minimal purpose-built
   replacement? moved to a faster unit? Write the answers down, then rank them. Asked for "the bold way", answer with
   this list, not with the one lever already in flight.
   *Why:* a lead that only extends the current lane misses the large multiples (native compilation, self-written
   replacements) that a plain checklist surfaces in a minute.
3. **Rank levers by their ceiling before building**: share of the critical path x the speedup the lever could reach
   (Amdahl), from the first profile. Check what runs beside a cost before counting it: work that overlaps it (an async
   unpack, a background compile) refills the gap when it goes. If the obvious levers cannot add up to the target,
   change *what* is computed, not only how fast.
   *Why:* a 2x lever on 80 % of the time beats any number of kernel tweaks on the other 20 %, and removing a cost that
   something else was hiding behind frees almost nothing.
4. **Climb the lever ladder, biggest rung first.** The first lanes take the top two or three rungs that apply, in
   parallel; micro-optimisation comes last.
   - Don't do the work: skip, cache, snapshot/restore, prewarm, precompute, lazy. Stop work nobody asked for (e.g.
     background services that start at login) instead of overlapping it.
   - Compile it ahead and for this machine: AOT everything that runs on a JIT or interpreter (managed runtimes with
     full compilation and app/boot images, JS code caches and startup snapshots, shader and pipeline caches,
     translation caches); rebuild hot native code for the exact CPU with -mcpu, LTO and PGO/BOLT trained on the real
     workload.
   - Write it yourself: when a stock component is heavyweight for this one job, replace it with a minimal
     purpose-built one behind the same interface (a terminal page instead of a general web terminal, a C stack instead
     of a framework), written straight against the OS's lowest stable API with no framework, and proved black-box
     against the original. Size and latency are headline numbers, and the harness is published with the raw data.
   - Default to building it, everywhere: when nothing suitable exists, or what exists is heavy for this job, build our
     own high-performance version without hesitation. This covers every place, not only the product's critical path:
     the device runtime, the test harness, device control, builds, input transfer, verification and the agents' own
     coordination. Keep one inventory of every component (stock / heavy / ours, with its measured cost) and treat each
     stock or heavy entry as a candidate until a measurement clears it.
   - Take the platform's own fast path before building one: the process-creation path its own browser uses (a
     preloaded app zygote instead of a cold app process per worker), its hardware codecs, its existing tunnels.
   - Do less of it: fewer steps or iterations, smaller data or resolution plus upscale, a distilled or smaller model,
     early exit.
   - Run it on the right unit: GPU, NPU or matrix unit, int8/fp8, the platform's own fast path or service.
   - Overlap it: async handoff, pipelining, prewarmed pools.
   - Micro-optimise: kernels, fusion, syscall paths.
   *Why:* the large multiples come from changing what runs (a prewarmed process pool for app start; no VM at all for
   a Linux terminal). A micro-optimisation only shrinks whatever the top rungs leave, so it pays last.
5. **Declare the acceptance gate up front, fit for purpose.** Bit-exact only where correctness demands it (file systems,
   IPC, guest images). For frames, media and generated output, a quality threshold (e.g. PSNR/SSIM or a perceptual
   metric against the reference, plus a side-by-side look) decides.
   *Why:* a bit-exact bar silently rules out whole rungs (step distillation, upscaling, int8) even when no user could
   tell the difference.
6. **Time-box every lane and escalate.** If a lane's gain after a few rounds cannot reach its share of the target, kill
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
   Cap lane output at device throughput: count the queued device-minutes before spawning or re-tasking a lane, and
   pause lanes whose work could not reach the device within the window.
3. **Short rounds.** One round on the device is a fixed budget (minutes, not hours) from lease to release, at stock
   settings, with fixed gates. Experiments ride inside the round as labelled A/B arms.
   - One build carries every change behind a switch that defaults to off; arms differ only by switches, so the control
     runs the same binary.
   - Each round starts from reset state (caches, restored sessions, leftovers of the last round), and arms interleave
     (ABBA) so any drift spreads evenly.
   - A gate passes only on evidence the work itself produces (a sentinel line, a file or counter it writes), read
     through a side channel; on-screen text is secondary, since it may already be there or be missed under load.
   - Prove every new gate can both pass and fail once before trusting it.
   - Every gate has a timeout that fits the budget and records a failure without stopping the run; stop and release
     always run.
   *Why:* multi-hour rounds kill iteration speed. A gate that matches stale text, or can never pass, reports nothing for
   many rounds; accumulated state and a fixed arm order bias whichever arm runs later.
4. **Measure, then build, then prove.** No change without a measurement that names the bottleneck. Adopt only after an
   on-device A/B with a stock control in the same session and a pinned commit plus artifact hash. Fix the adoption rule
   before reading results. n ≥ 3 is a floor: size n to the noise (a p95 needs about 20 runs) and use a rank test on a
   noisy host. Prove the final combination in one session as well; a switch that won alone can lose next to another.
   - Measure the noise floor in the same session: run the control against itself (A/A) and compare the arm's gain with it.
   - Adopt only when the lower bound of the gain's 95 % interval clears the declared threshold. Otherwise the arm is
     **inconclusive**: it cannot be adopted, and it stays visible in the record. A close first result may be extended
     once with more runs; never lower the threshold, widen exclusions or drop a failing check to make an arm pass.
   - Cost travels with time: report the memory (and power, where it matters) of every arm next to its speedup, against
     a declared budget. A clear time win can still fail on memory.
   *Why:* detector misses, timers that read zero, two-cause confounds and switches that interact all look like wins
   until measured.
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
   - Chain each session on the previous one's completion; overlapping starts race for the lease.
   - When a lane stalls (rate limit, crash), the lead stops it through its own clean stop/release path and tells it,
     and the integrator keeps the device busy with queued work instead of waiting.
   - A queue that waits for a name nobody writes is a deadlock: make enqueueing automatic.
   - The device lane is a chain of scripts on the device host, each waiting for the previous one's completion line.
     The chain outlives the agents (rate limits, outages), so stage it to cover any expected gap. Never overwrite an
     existing session script or log: take the next number.
   - The lead acts, not relays. If the device has been idle for more than one round's budget, the lead starts the next
     queued session itself on the current base, then hands the device back. Waiting for a lane to read its inbox is
     the most expensive state there is.
7. **Every input is reproducible from the repo.** Each input gets a manifest row (name, hash, size, provenance) plus a
   fetch or build script, with an optional shared cache keyed by hash. Binaries never go into git; secrets live only in
   a secrets store.
8. **Verify independently before promoting a number.** A verifier that shares no code with the aggregator (ideally
   another agent given only the raw logs and the definitions) recomputes it, with the same start and end points as the
   baseline. Label every condition: offline, emulator, workaround on, warm vs fresh, and any one-time cost moved out
   of the timed run (a snapshot, a cache build).
9. **Report honestly.** Correct mistakes at once. Never fake or estimate a device number. Lead with status, then numbers,
   then the next step. Mark every claim **seen** (cite a file, log line or symbol), **inferred**, or **unknown**: a fact
   you did not find is unknown, not absent. Static reading is not observed execution. A replay, screenshot or video
   shows the run nearest the median, never the best.
10. **Turns cost more than bytes.** Batch independent probes into one shell call with labelled sections, cap every output,
   reuse extractions, and stop once each asked item has evidence.
11. **Budget the swarm.** Many parallel agents burn usage fast. When a limit hits, resume the device lane first.
    - Two leads are one too many. When a second session resumes the same work, one leads and the other hands over
      through a single written state file (base branch, targets, rules, results, open items, owners) plus an inbox
      folder for handoffs. Never rely on cross-session messages being read.
    - Before taking over, sweep every worktree for uncommitted work, commit it to a WIP branch and push it; also sweep
      non-git working folders, the stopped lanes' transcripts, and any callbacks other sessions owe the retired lead.
    - Pins, the queue and the adoption rules live in the state file; messages only point to it.
    - Off-device emulators: give each lane its own port and adb server, and check the instance name before every
      command. A port clash can silently route one lane's commands into another lane's emulator.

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

- **Code-level hotspots on a dev machine:** [fast-anything](https://github.com/EL4CTEO/fast-anything) (MIT or Apache-2.0).
  It profiles a repeatable command, tests each change in a private copy and keeps it only if checks and output match
  and the gain clears the noise, with the diff and the memory cost. Use it for host-side code (tools, analyzers,
  ports between languages); it does not reach a remote device.

## References
See [REFERENCES.md](REFERENCES.md): other people's MadMax-style work, from fast syscall interception and Linux-on-phone
to binary translators, compatibility layers and emulator shader caches.
