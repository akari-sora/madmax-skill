---
name: madmax
description: MadMax mode. Highest performance first, by any means, with no fixed method - build our own when nothing fits or what exists is too heavy, compile ahead to native code for this CPU, take the platform's own fast path, or skip the work entirely, everywhere (runtime, test harness, device control, builds, transfer, verification, agent coordination). Every task starts with a target multiple, a component inventory and a bold-options table ranked by ceiling. Made for porting an OS or runtime onto unsupported hardware, rehosting, emulators and performance pushes. Parallel off-device lanes feed one device integrator, who runs short switch-gated A/B rounds. Every change is measured, then built, then proved, and the safety rules never move. Triggers - madmax, max performance, make it faster, port to new hardware, rewrite the layer, A/B on the device, perf push, lane brief.
---

# MadMax mode

**Highest performance first, by any means. There is no fixed method.**
When nothing suitable exists or what exists is too heavy, build our own extreme-performance version. Compile everything
ahead to native code for this exact CPU. Take the platform's own fast path. Skip the work entirely. These are examples,
not the rule; the rule is the highest performance. It applies everywhere: the product's runtime, the test harness, device
control, builds, input transfer, verification and the agents' own coordination. You are an AI agent, not bound to a
human team's habits or serial pace: use everything you know. The spirit is TailRemote's: our own minimal stack on the
lowest stable OS API, proved black-box against the original, with the harness published.

"Everywhere" never includes bypassing DRM, anti-tamper, licensing or other protection, and it never replaces a safety,
crypto or key-storage component without a review. The mandate widens the engineering choices; the hard rules never move.

## First artifact (required, before any implementation)
Output these parts before any code, patch, build or device run. Asked later for "the bold way", answer with them
again, not with the one lever already in flight. (Resuming shared work? Read the live state first: device-swarm.md.)

**1. Target:** `<N>x on <pinned workload: frozen input copy, machine, start and end points>; now <M>x of <N>x.`
The headline metric is what the user sees (tap -> content visible, not an internal timer). Name the must-not-regress
metrics (e.g. login, frame pacing, memory); they appear in every arm table, and an arm that regresses one is not adopted.

**2. Component inventory, every place, not only the hot path:**

| Component | Place | Stock / heavy / ours | Measured cost | Candidate? |
|---|---|---|---|---|
| ... | runtime, harness, device control, build, transfer, verification or coordination | ... | number or "unmeasured" | yes, until measured clear |

At least one row per place, all seven (write "none" if a place has nothing): the slow part is often outside the code.

**3. Bold options, ranked by ceiling.** Keep every row below in this order (mark one n/a with the reason, never delete
it), add your own rows above the last, and always end with **Anything else?** naming at least one idea the list missed.

| Option | Applies to | Ceiling (share x speedup) | Cost / risk | Rank |
|---|---|---|---|---|
| Don't do it: skip, cache, snapshot/restore, prewarm, lazy | | | | |
| Compile ahead to native for this exact CPU (AOT, -mcpu, LTO, PGO) | | | | |
| The platform's own fast path (what it already ships) | | | | |
| Build our own minimal version (lowest stable OS API, black-box proof) | | | | |
| Do less: fewer steps, smaller data, early exit | | | | |
| Right unit: GPU, NPU, SIMD, int8 | | | | |
| Overlap: async handoff, pipeline, prewarmed pool | | | | |
| Anything else? (change *what* is computed; any idea not above) | | | | |

Ceiling = share of the critical path x the speedup the option could reach (Amdahl), from the first profile; check what
overlaps a cost before counting it. The first lanes take the top two or three rows in parallel; micro-optimisation
comes last. If the rows cannot add up to the target, change *what* is computed, not only how fast.
Every report, the first and the last, ends with **Bold options not taken**: each unworked row and why.

**4. Device plan (only when a scarce device is involved):** the one integrator, the only lane on the device; the
off-device lanes and what each hands over (a commit plus a switch that defaults to off); the round budget in minutes,
its A/B arms differing only by those switches; the session chain (each starts on the previous one's completion line).

## Lever order (one order, used everywhere)
Ask in this order, then rank the answers by ceiling: 1 don't do it, 2 compile ahead native for this CPU, 3 the
platform's own fast path, 4 build our own, 5 do less, 6 right unit, 7 overlap, 8 micro-optimise. The platform's fast
path comes before building one because it reaches the ceiling with less code; when it is missing or heavy, build.
Details, the build-our-own playbook and patterns that worked: [references/arsenal.md](references/arsenal.md).

## The loop
1. **Measure, then build, then prove.** No change without a measurement that names the bottleneck.
2. **Declare the acceptance gate up front.** Bit-exact only where correctness demands it (file systems, IPC, guest
   images); for frames, media and generated output, a declared quality threshold (PSNR/SSIM or perceptual) plus a
   side-by-side look.
3. **Two evidence tiers; fix the adoption rule before reading results.**
   - *Screen* (what to pursue): off-device, or n ≥ 3 on the device. It may kill a lane or queue an arm; it never adopts
     a change and is never the published number.
   - *Promote* (adopt or publish): an on-device A/B against a stock control in the same session; an A/A run for the
     noise floor; n sized to the noise (a p95 needs about 20 runs; rank test on a noisy host); pinned commit plus
     artifact hash; memory (and power) beside time against a declared budget. Adopt only when the 95 % lower bound of
     the gain clears the declared threshold; otherwise the arm is **inconclusive** and stays visible. Extend a close
     result once; never lower a threshold, widen exclusions or drop a failing check. Prove the final combination in one
     session too.
4. **Time-box every lane and escalate.** A lane that cannot reach its share of the target in a few rounds is killed and
   the next rung up opens. If the last few adopted changes barely moved the multiple while the target is far, open a
   higher-rung lane at once, unasked; nobody should have to say "be bolder".
5. **Rewrite whatever layer is the bottleneck.** Prefer our own layer over patching vendor bytes; keep vendor artifacts
   byte-identical behind a hash gate.
6. **Every input is reproducible from the repo:** a manifest row (name, hash, size, provenance) plus a fetch or build
   script, optionally a shared cache keyed by hash. Binaries never go into git; secrets live only in a secrets store.
7. **Verify independently before promoting a number.** A verifier that shares no code with the aggregator (ideally
   another agent given only the raw logs and the definitions) recomputes it with the baseline's start and end points.
   Label every condition: offline, emulator, workaround on, warm vs fresh, one-time costs moved out of the timed run.
8. **Report honestly.** Status, then numbers with the current multiple, then the next step, then bold options not taken.
   Correct mistakes at once; never fake or estimate a device number. Mark every claim **seen** (cite a file, log line or
   symbol), **inferred** or **unknown**: a fact you did not find is unknown, not absent, and static reading is not
   observed execution. A replay, screenshot or video shows the run nearest the median, never the best.
9. **Turns cost more than bytes.** Batch independent probes into one shell call with labelled sections, cap every
   output, reuse extractions, and stop once each asked item has evidence.

## Scarce device ([references/device-swarm.md](references/device-swarm.md))
- **One integrator per scarce device:** only that lane touches it; other lanes hand over a commit plus its switch.
- **Off-device lanes in parallel**, one per bottleneck, on emulators, VMs or the host; their numbers are labelled and
  screen-tier only. Cap lanes at device throughput, pausing the lowest rungs first.
- **Short rounds:** a fixed budget of minutes from lease to release, at stock settings. One build carries every change
  behind a switch that defaults to off; arms differ only by switches, interleave (ABBA) and start from reset state. A
  gate passes only on evidence the work writes, read through a side channel.
- **Never idle:** chain each session on the previous one's completion line, never overlapping starts; enqueue
  automatically. The lead acts, not relays: if the device idles longer than one round, the lead runs the next queued
  session itself, then hands the device back. One lead, one written state file plus an inbox. Known triggers have
  known moves: see the reflex table at the end of the reference.

## Hard rules (never relaxed)
- Do not circumvent DRM, anti-tamper, licensing or other protection mechanisms. A protected component that refuses the
  new environment is recorded as a known limitation.
- Unlocking, rooting or reflashing a device needs its owner's explicit consent, and so does anything irreversible.
- Leave the owner's personal apps, accounts and data alone unless they explicitly OK it. Never sign in to their accounts.
- Temporary device settings are recorded first, restored after, and read back. Promoted numbers come from stock settings.
- Safety guards that prevent hard crashes or data loss always fail closed; prove any change to them on the device.
  Safety, crypto and key-storage components are never replaced by our own without a review.
- Respect licenses. Keep third-party binaries and secrets out of git. Publish only what you are allowed to.

## Lane brief template
State: the area, its goal metric, the target multiple and this lane's share of it; the lever rung, its estimated
ceiling and its time box; the acceptance gate; the facts measured so far, labelled by device; the branch to start from
and where to build; the off-device test policy; "device runs only through the integrator's round"; the evidence tier
rules; the hard rules.
Reporting: a design point, then each measured result in 3–6 lines with numbers and the current multiple, then a final
report: what changed, the measured effect, the commits, what's left, and bold options not taken.

## Companions and references
- Reverse engineering: [leanrea](https://github.com/aicodeking/leanrea) (MIT): routes by file type, batches recon, lists
  the traps. Install it beside this skill (`npx skills add aicodeking/leanrea`) so it stays current.
- Code-level hotspots on a dev machine: [fast-anything](https://github.com/EL4CTEO/fast-anything) (MIT or Apache-2.0):
  keeps a change only if checks and output match and the gain clears the noise, with the diff and the memory cost.
  Host-side code only; it does not reach a remote device.
- [REFERENCES.md](REFERENCES.md): other people's MadMax-style work, with sources.
