# Showcase 2: MiniMax H3 video + audio generation on an Apple M6

**Result:** on a Mac mini (Apple M6, 24 GB), one 864x480, 5 s clip with sound went from **443 s to 113 s (3.91x
fox prompt, 3.93x speech prompt)**. That is the median of 3 interleaved control/candidate pairs per prompt in one
session, timed with `/usr/bin/time`. Every repeat of each arm produced byte-identical output, so the spread is timing
only (candidate 0.07–0.27 %). An independent verifier recomputed every number from the raw logs and re-ran the quality
models. Its verdict was "confirmed with caveats", and each caveat is listed below with how it was closed. Two further
bit-identical switches bring the clip to about 104 s (n=1, not part of the claim).

**Later, 4.8x (2026-12-21):** with those two switches, the prefetch-overlap fix (below) and `--w8a8-tile`, a
same-session control on the fox prompt went from 441.3 s to 91.5 s (4.82x; n=3 per arm, interleaved, md5 equal,
engine command timed with `/usr/bin/time`). The 12-20 numbers above stay the first claim.

Code, docs and charts are in the public fork: [akari-sora/minimax-h3-mac](https://github.com/akari-sora/minimax-h3-mac)
(branch `mac-m6`, see `docs/performance.en.md`).

![Stock vs fast path, run one after the other](https://raw.githubusercontent.com/akari-sora/minimax-h3-mac/mac-m6/docs/img/m6-fox-stock-vs-fast.webp)

## What ran
- **Target:** MiniMax H3, a joint video+audio diffusion transformer (50 blocks), on MLX 0.32. The stock preset is
  the Turbo-v4 LoRA at 4 forwards.
- **Candidate:**
  - a two-step distilled LoRA (pDMD), with the first forward on a 448x256 draft canvas;
  - int8 weight+activation projections;
  - one extra audio-only forward;
  - a set of bit-identical speed switches.
- **Correctness gates:**
  - Same trajectory: PSNR/SSIM or md5.
  - A changed trajectory is judged against the same model at full canvas, which catches damage from a shortcut.
  - Against the stock model it is judged by eye plus model scores (DNSMOS for speech, Whisper WER, SyncNet lip sync)
    at two seeds.

## Measure, then build, then prove
**Measure.** A per-event profile split the 144 s candidate as follows:

| Part | Time |
|---|---|
| DiT | 89 s (linear 46, attention 31) |
| VAE decode | 37 s |
| Text encoder | 8.4 s, almost all serialized SSD reads |
| AdaLN table build | 3 s, recomputed every run |
| Remainder | about 6 s |

**Build.** Off-device lanes each own one bottleneck and deliver a switch that defaults to off:
- The load path is rewritten:
  - read-ahead text encoder: 8.4 s down to about 3 s, bit-identical;
  - AdaLN table cached on disk.
- LoRA-aware fused Metal kernels: the existing fused kernels were skipped whenever a LoRA was loaded.
- Next-block weight prefetch.
- int8 GEMMs in the VAE decoder.
- An audio-only extra forward.

**Prove.** One integrator ran short switch-gated rounds on the device:

| Switch (fox, n=1, md5 or PSNR checked) | Δ wall |
|---|---|
| read-ahead text encoder | −5.4 s, md5-identical |
| AdaLN disk cache (warm) | −3.1 s, md5-identical |
| LoRA-aware fused kernels | −6.8 s, md5-identical |
| next-block weight prefetch | −5.1 s, md5-identical |
| int8 VAE decoder projections | −8.1 s, raw-frame PSNR 52 dB |
| all of the above | −34.0 s (144.7 → 110.6 s) |

## What the quality gates caught
- **The audio was the real gap, not the video.** Two-step speech scored DNSMOS SIG 2.58 against 3.30 for stock.
  - A third forward fixed the audio but put white streaks into the video.
  - The fix that held: one *audio-only* forward with no video rows, costing about 5 s. That brings SIG to 3.55 / 3.55
    against stock 3.30 / 3.38 at the two seeds, with SyncNet offset unchanged.
- **Ratio gates across models measure composition.** The same stock model at two seeds moved sharpness and motion
  ratios by 0.3–3x. Cross-model ratios were therefore reported but not used as pass/fail; shortcut damage is judged
  against the same model instead.
- **Rejected:**
  - a pruned VAE decoder: 3.6x, but sharpness 0.70;
  - 2 or 3 draft forwards: streaks;
  - audio sigma-shift tuning: brighter spectrum, no score gain;
  - int8 Q·Kᵀ attention: slower than MLX's own kernel.

## Caveats the verifier raised, and how they were closed
- **Control engine ≠ released engine.** The control was re-run on the released engine tree: byte-identical output,
  441.7 s.
- **Warm caches.** The first run with a preset builds the caches once, about +5 s, giving 3.74x cold.
- **Profiling on in both arms.** Unprofiled, n=1: control 429 s, candidate 114 s, 3.75x. The profiler slows the
  control more.
- **No single video fidelity number.** The candidate is a different sampler, so frames differ by design. Video is
  judged by eye plus the same-model gate.

## Later: voice lines, recording-driven clips and images (two Macs)
The same engine then gained three job types: a voice line (sound only), a clip whose sound is a given recording,
and P-Image-OSS images. They ran on the 24 GB M6, where the DiT streams from the SSD, and on a 256 GB M5 Ultra,
where its blocks stay loaded. Four lessons:

- **A prefetch that never overlapped.** `--w8a8-prefetch` queued block i+1's weight read while block i ran, and it
  measured faster, so it looked done. A probe that timed engine prefetch against raw and serial reads showed the
  read never overlapped:
  - reads run in queue order;
  - each block's small norm tensors were loaded lazily, first needed after the next read was queued, so they waited
    behind that whole read with the GPU idle;
  - the profiler showed 56–61 ms at the first norm of blocks 0–48 and 4 ms on block 49, the one that prefetches
    nothing.

  Reading those small tensors first took a 1024² image on the M6 from 43.6 to 27.4 s and a 2048² image from 104.2
  to 79.8 s, with byte-identical output. Lesson: measure the overlap itself, not just the speed-up.
- **The quantization depends on the host.** No single format won on both Macs:
  - On the 24 GB M6 a 4-bit DiT is the fastest for voice lines, because only it stays loaded: 15.2 s, against
    24.8 s for W8A8 streamed and 21.1 s with 8 GB of its blocks kept.
  - On the M5 Ultra a W8A8 DiT is the fastest (6.04 s against 6.1 s for 4-bit and 7.25 s for BF16). It is also
    closer to the BF16 voice: speaker similarity 0.990, against 0.935 for 4-bit.
  - For full clips W8A8 wins on both. A recording-driven 480x864 clip took 276.8 s against 404.9 s for BF16 on the
    M6, and 53.7–56.7 s against 63 s on the M5 Ultra.

  So the job planner picks the format from the host's memory.
- **A 32x32 canvas for sound only.** A voice line is a Ref2VA request on the smallest canvas the pipeline accepts
  (32x32), 606 packed rows instead of about 15,000 for a 480P clip. That is why a line costs about a minute even
  with the stock command (64.3 s on the M6), not the several minutes of a full clip.
  - From there the speed-up came from: skipping the video decode (`--audio-only`), a 4-bit DiT whose
    blocks stay loaded, the cached AdaLN table and the fused kernels. A 5.1 s line went from 64.3 s to 15.45 s on
    the M6 and from 32.4 s to 6.1 s on the M5 Ultra.
  - Within one DiT every route writes the same WAV; with the BF16 DiT that WAV is the stock clip's own sound
    track.

  The cheapest work is the work the job never needed.
- **A sandbox that threw away the Metal shader cache.** On the M5 Ultra, the sandboxed job runner runs each job as a
  separate user whose caches are emptied between jobs,
  so every job recompiled its Metal shaders. The fix has two parts:
  - a trusted warm-up run fills a shader-cache template once per release;
  - each job starts from a copy of that template, and the runner polls for completion instead of sleeping in fixed
    steps.

  A voice line through the sandboxed job runner went from 21.5 s to 9.6 s (engine 14.8 → 8.4 s, runner overhead
  6.7 → 1.3 s). Lesson: time the job as the user sees it, not only the engine.

Docs and both Macs' numbers: `docs/audio-jobs.md`, `docs/p-image.md` and `docs/performance.en.md` in the fork.
