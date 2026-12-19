# References and lessons

Other people's MadMax-style work, read from primary sources (project docs, papers, source code). Every number links to
its source; anything not confirmed there is marked **unverified**.

- [references/hackers.md](references/hackers.md): one-person rewrites and other "crazy" projects: rr, muvm, the Asahi
  GPU drivers, tinygrad, Ghostty, Mosh, uv, mold, llamafile, ATL, v86, JSLinux and more.
- [references/platforms.md](references/platforms.md): fast syscall interception and translation layers (WSL, Darling,
  io_uring, unikernels), binary translators (Rosetta 2, Box64, FEX, QEMU, CheerpX), Linux and Android inside apps, GPU
  paths and shader-stutter fixes (DXVK, Fossilize, Dolphin, RPCS3), and method (Asahi, Mesa CI, Firecracker, FEX).
- TailRemote (https://github.com/LewisOrton/tailremote): replaced libwebrtc and its HTTP library with purpose-built
  ones, proved each black-box against the original under seeded identical conditions, and published the harness
  (https://github.com/LewisOrton/remote-desktop-benchmark). Its numbers are the project's own; its C stack used more CPU
  than libwebrtc at 1440p120 (36.4 vs 27.0%), and its size comparison sets a compressed installer against an
  uncompressed library. Its approach is the build-our-own playbook in [references/arsenal.md](references/arsenal.md).
- leanrea (https://github.com/aicodeking/leanrea): claim marking (seen / inferred / unknown) and batching probes,
  adopted in SKILL.md's loop ("Report honestly" and "Turns cost more than bytes").
