# Device swarm: many agents, one scarce device

The detail behind the "Scarce device" section of [SKILL.md](../SKILL.md). Use it whenever a device, board or machine is
scarcer than agents. The goal is the same as everywhere else, the highest performance, here applied to the work itself:
the device never idles and agents never queue on it.

## Before you start
1. Read the live state: the state file, the handoff notes, the latest round results, the verification report and the
   input manifest.
   Check: you can name the integration branch, the integrator lane and the current round. For a new target, create
   them first: an input manifest, one harness whose switches all default to off, and a raw-log format.
2. Check who holds each scarce device (lease, queue).
   Check: you know whether it is idle and who is next.
Then the first artifact (target, inventory, bold options, device plan) still opens your first report.

## One scarce device, one integrator
- Only that lane touches the device. Other lanes hand over a commit plus the switch that enables it.
  *Why:* several lanes queuing on one device lose handoffs and leave it idle.
- There is one integrator at a time, and the lease says who it is. When the lead takes over an idle device (below), it
  takes the lease and becomes the integrator for that session, then hands the role back.

## Lanes
- **Each bottleneck gets its own off-device lane, run in parallel**, e.g. display, cold start, scheduling, syscalls,
  I/O, GPU, networking, and any stock or heavy entry of the inventory (the harness, builds, transfer). Each lane works
  on its own branch from the integration branch and does functional checks on emulators, VMs or simulators. Off-device
  numbers are labelled as such and count only as screen-tier evidence.
  *Why:* the device is scarce; agents and emulators are not.
- **Cap lane output at device throughput.** Count the queued device-minutes before spawning or re-tasking a lane. When
  the queue is longer than the window, pause lanes from the lowest rung up (micro-optimisation first, then overlap,
  then right unit, ...) and keep the highest-ceiling lanes and the integrator running. A lane whose work could not
  reach the device within the window pauses too.
- **Emulators:** give each lane its own port and adb server (or the platform's equivalent), and check the instance name
  before every command. A port clash can silently route one lane's commands into another lane's emulator.

## Short rounds
One round on the device is a fixed budget (minutes, not hours) from lease to release, at stock settings, with fixed
gates. Experiments ride inside the round as labelled A/B arms.
- One build carries every change behind a switch that defaults to off; arms differ only by switches, so the control
  runs the same binary.
- Each round starts from reset state (caches, restored sessions, leftovers of the last round), and arms interleave
  (ABBA) so any drift spreads evenly.
- A gate passes only on evidence the work itself produces (a sentinel line, a file or counter it writes), read through
  a side channel; on-screen text is secondary, since it may already be there or be missed under load.
- Prove every new gate can both pass and fail once before trusting it.
- Every gate has a timeout that fits the budget and records a failure without stopping the run; stop and release always
  run.
*Why:* multi-hour rounds kill iteration speed. A gate that matches stale text, or can never pass, reports nothing for
many rounds; accumulated state and a fixed arm order bias whichever arm runs later.

## Never let the device idle
- Give approvals before a run, never during it.
- A finished lane messages the next lane directly.
- **Chained sessions.** The device lane is a chain of scripts on the device host, each waiting for the previous one's
  completion line; overlapping starts race for the lease. The chain outlives the agents (rate limits, outages), so stage
  it to cover any expected gap. Never overwrite an existing session script or log: take the next number.
- **Lease and queue.** A queue that waits for a name nobody writes is a deadlock: make enqueueing automatic.
- **Stalled lanes.** When a lane stalls (rate limit, crash), the lead stops it through its own clean stop/release path
  and tells it, and the integrator keeps the device busy with queued work instead of waiting.
- **The lead acts, not relays.** If the device has been idle for more than one round's budget, the lead starts the next
  queued session itself on the current base, then hands the device back. Waiting for a lane to read its inbox is the
  most expensive state there is.

## Budget the swarm; one lead
- Many parallel agents burn usage fast. When a limit hits, resume the device lane first.
- **Two leads are one too many.** When a second session resumes the same work, one leads and the other hands over
  through a single written state file (base branch, targets, rules, results, open items, owners) plus an inbox folder
  for handoffs. Never rely on cross-session messages being read.
- **Pins, the queue and the adoption rules live in the state file**; messages only point to it.
- **Takeover sweep.** Before taking over, sweep every worktree for uncommitted work, commit it to a WIP branch and push
  it; also sweep non-git working folders, the stopped lanes' transcripts, and any callbacks other sessions owe the
  retired lead.
