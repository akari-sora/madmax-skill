# Showcase: a real MadMax run on public software

Second showcase: [MiniMax H3 video + audio generation on an Apple M6, 3.9x, verified](minimax-h3-m6.md).

**Result:** on a Mac mini (Apple M6, 24 GB), the time from process start to a Lua result inside x86 Linux,
emulated by [v86](https://github.com/copy/v86), went from **2.43 s to 0.60 s (4.04×)**. That is the median of 25
interleaved runs per arm in one final session, and every run printed the same output (sha256 `6731ebb2…`). A separate
verifier script recomputed every number from the raw lines, and a second agent recomputed the final session again from
the raw lines alone. The machine was shared and busy: the 1-minute load was 12–17 in rounds 1 and 2 and 5–10 in the
final session. That is why the rule asks for p < 0.01 and why every comparison is within one interleaved session.

The win comes from not booting: the MadMax arm restores a v86 saved state taken at the stock shell prompt. Building
that state costs one cold boot, once, outside the timed run. No change that makes the boot itself faster survived the
rule in the final session.

Micro-tuning the boot: best 1.06× in the final session (not adopted). Climbing the ladder to its top rung (don't do the work: restore a
snapshot): 4.04×.

## What ran
- **Target:** v86 0.5.494, an x86 emulator compiled to WebAssembly, running under Node 26. The guest is the
  Buildroot Linux 6.8 (i686) image that v86's own examples boot.
- **Workload ([run.mjs](run.mjs)):** start Node, get the guest to a shell, send [mandel.lua](mandel.lua) over 9p,
  run `lua /mnt/mandel.lua 500`, and stop at the prompt after the last row. The metric is `ms_total`, from process start
  to that prompt. The output's sha256 is the correctness gate.
- **Stock:** v86's published serial example (`examples/serial.html`) and its kernel command line, cold boot.

## Measure, then build, then prove
### Measure
[diag.mjs](diag.mjs) boots with kernel timestamps and `initcall_debug` and reads `dmesg` back from
the guest ([raw/](raw)). In the stock boot, `pty_init` took 763 ms registering 256 legacy PTY pairs. With legacy
PTYs off and the unpack made synchronous, the built-in initramfs unpack (`populate_rootfs`) took 1041 ms. Shrinking
it would mean rebuilding the upstream image, so the biggest lever was not booting at all.
### Build
Each candidate change is a switch that defaults to off. The rule was fixed before any round result was
read: adopt when the median improves by at least 3 %, the Mann–Whitney U test gives p < 0.01, p95 does not get
worse, and the output hash equals the control's.

| Round | Comparison (25 runs per arm; round 1: 20) | Result | Verdict |
|---|---|---|---|
| 1 | kernel `pty.legacy_count=0` vs stock | 5.8 % faster, p = 0.064 | rejected |
| 1 | kernel `quiet` vs stock | 3.9 % faster, p = 0.041 | rejected |
| 1 | V8 `--wasm-lazy-compilation` vs stock | 3.5 % faster, p = 0.21 | rejected |
| 1 | V8 `--liftoff-only` vs stock | 6.4 % faster, p = 0.0006 | passed |
| 1 | restore a saved state vs stock | 4.12×, p = 7e-8 | passed |
| 2 | ladder: stock, + liftoff, + restore | 1.06×, then 3.97× | passed |
| 3 | restore + liftoff vs restore alone | 10.2 % slower, p = 2e-7 | rejected |
| 4 | final session: liftoff vs stock | 1.06×, p = 0.081 | rejected |
| 4 | **final session: restore vs stock** | **4.04×, p = 1.4e-9** | **adopted** |

The tty lane is real in the kernel log, where `pty_init` fell from 763 ms to 0.75 ms. But the async initramfs
unpack filled the gap, and end to end it did not clear the bar. The liftoff lane helped a cold boot under heavy load.
It missed the bar in the final session and made the restore path slower, so it is not in the final configuration.
### Prove
Final session, one interleaved session with 25 runs per arm ([raw/round4.jsonl](raw/round4.jsonl)):

| Arm | Median | p95 | vs stock |
|---|---|---|---|
| stock (cold boot) | 2434 ms | 2836 ms | |
| + `--liftoff-only` | 2297 ms | 2670 ms | 1.06×, p = 0.081 |
| **restore (the MadMax arm)** | **602 ms** | **793 ms** | **4.04×, p = 1.4e-9** |
| restore + `--liftoff-only` | 618 ms | 729 ms | 3.94× |

[verify.py](verify.py) is separate code that recomputes n, median, quartiles, p95, speedup and the p < 0.01 decision
from the raw lines of every round ([raw/verify-round*.txt](raw)). A second agent, given only `raw/round4.jsonl` and
the definitions, wrote its own code and got the same numbers ([raw/independent-recompute.txt](raw/independent-recompute.txt)).
[receipts/](receipts) has a receipt per lane that passed and one for the rejected lanes. Each lists the input, harness
and log hashes, the medians, p95 and the output hash.

The restore lane skips the boot rather than making it faster. It has the same start point and end point as stock and
prints the same output, and the README and the race label it that way. [mkstate.mjs](mkstate.mjs) builds the state
from the hashed inputs. The state is not committed, and a rebuilt one will hash differently.

## Reproduce
```sh
./run-all.sh    # fetch and check inputs, npm ci, build the state, four rounds, aggregate, verify (~25 min)
./render.sh     # rebuild assets/race.gif and assets/results.svg from raw/ and traces/ (needs ffmpeg)
python3 -I make-receipts.py    # rebuild receipts/ from raw/
```
You need Node 24 or later and Python 3. Your numbers will differ with machine and load, so compare the medians and the
verdicts. The race replays the final-session run nearest each arm's median ([pick-race.py](pick-race.py)) at 1× speed.
During the boot, the left pane shows the guest's VGA console, captured every 100 ms in every run of every arm.

## Files
- `run.mjs`, `round.py`, `mkstate.mjs`, `diag.mjs`, `mandel.lua`: the harness, byte for byte as it ran.
- `analyze.mjs` and `verify.py`: the aggregator and the separate verifier. Both gained an optional control-arm argument
  for round 3. Re-running them reproduces the round 1 and 2 summaries byte for byte.
- `inputs.json` and `fetch.sh`: every input with its URL, sha256, size and licence. None of them is committed.
  `package-lock.json` pins v86.
- `raw/`: environment, the raw lines for each round, summaries, diagnostic kernel logs, verifier output and the
  independent recompute.
- `traces/`: the two runs the race replays. `receipts/`: written by `make-receipts.py`.
- `pick-race.py`, `render-race.mjs`, `render-chart.mjs` and `render.sh`: how the two assets are made.

## Licences
v86 is BSD-2-Clause. The guest image (Linux GPL-2.0, BusyBox GPL-2.0, Lua MIT) is fetched from the v86 author's host
by hash and is not redistributed here. Its image collection declares no licence of its own. SeaBIOS is LGPL-3.0. The
assets are rendered with IBM Plex (OFL-1.1). The scripts here are under this repository's MIT licence.

One agent explored the lanes in this run, with switches and A/B rounds on one machine. It was not a swarm of parallel
agents: the run shows the measure, build and prove loop, not the lane fan-out.
