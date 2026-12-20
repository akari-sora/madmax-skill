# ![madmax: MadMax mode for AI coding agents](assets/banner.svg)

**MadMax mode for AI coding agents: make something run, and run fast, where it was never meant to.**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

Canonical repository: https://gitlab.com/aa22396584/madmax-skill (GitHub is a mirror)

![Race, replayed at 1× from two real runs: stock v86 cold-boots x86 Linux and renders a Lua Mandelbrot in 2.43 s; the MadMax arm restores a saved state and finishes in 0.60 s with the same output](assets/race.gif)

![Results: stock 2.43 s, V8 --liftoff-only 2.30 s (not adopted), restoring a saved state 0.60 s (4.04×), median of 25 runs per arm in one session on a Mac mini (Apple M6); four lanes rejected by their numbers](assets/results.svg)

**A real run, not a mock-up.** On a Mac mini (Apple M6), x86 Linux inside the v86 emulator got from process start to a
Lua result 4.04× sooner: 2.43 s → 0.60 s, the median of 25 runs per arm, with identical output. Five candidate changes
were measured and one survived: restoring a saved state instead of booting. Scripts, raw logs, receipts and the
verifier are in [showcase/](showcase/README.md).

Micro-tuning the boot: best 1.06× in the final session (not adopted). Climbing the ladder to its top rung (don't do the work: restore a
snapshot): 4.04×.

`madmax` is an agent skill: an operating method, not a library. Its first line is the whole idea: **highest
performance first, by any means, with no fixed method.** Build our own when nothing fits or what exists is too heavy,
compile everything ahead to native code for this CPU, take the platform's own fast path, or skip the work entirely.
Those are examples, not the rule, and the rule applies everywhere: the runtime, the test harness, device control,
builds, transfer, verification and the agents' own coordination. It never includes bypassing protection, and the
safety rules never move.

It is for porting an OS or runtime onto unsupported hardware, rehosting, emulators and performance pushes. Every task
starts with one required artifact, before any implementation: a target multiple on a pinned workload, an inventory of
every component (stock, heavy or ours) and a bold-options table ranked by ceiling, ending in an "anything else?" row.
Many agents work in parallel off the device, and one integrator owns the scarce device and runs short, switch-gated
A/B rounds. Every change is measured, then built, then proved.

## How it works
![The operating model: off-device lanes work in parallel and hand a commit plus an off-by-default switch to one integrator, the only lane on the device. Each short device round runs a stock control arm and a switch-on arm, with n sized to the noise and an A/A floor, and a change is adopted only when the 95 % bound clears the bar on a receipt that an independent verifier recomputed. Every change goes measure, build, prove.](assets/operating-model.svg)

## Install
With the [skills CLI](https://skills.sh) (Claude Code, Codex, Cursor, Gemini CLI and others):
```sh
npx skills add akari-sora/madmax-skill          # pick agents interactively
npx skills add akari-sora/madmax-skill -g -y    # every project, no prompts
npx skills add akari-sora/madmax-skill -a claude-code -y   # this project, Claude Code only (as in the demo)
```
Manual install:
Claude Code (or any agent that reads `SKILL.md` skills):
```sh
git clone https://gitlab.com/aa22396584/madmax-skill
mkdir -p ~/.claude/skills && cp -R madmax-skill/skills/madmax ~/.claude/skills/
```
Per project: copy `skills/madmax` into `<project>/.claude/skills/`. Then say "madmax" or "max performance" to an agent, or
ask it to read the skill.

![Terminal recording: npx skills add installs the skill, grep lists the skill's steps from the installed copy, then claude -p aims a made-up port and writes its first lane brief (recorded with an earlier version of the skill)](assets/demo.svg)

A real run in a clean directory, recorded with an earlier version of the skill (before the first-artifact layout): a
script typed the commands and they really ran; only the timing is edited (waits shortened, reading pauses added). It
installs the skill with the skills CLI, lists the skill's steps from the installed copy, then asks Claude Code
(`claude -p`, Haiku) to aim a made-up port and write its first lane brief: a retro console emulator at full speed on a
single-board computer. Recording: [assets/demo.cast](assets/demo.cast) (asciicast v2).

## Use with other agent harnesses
`madmax` is a plain Agent Skill (a folder with `SKILL.md`), so most coding agents load it as is. Install it with the
skills CLI and your harness's id, or copy `skills/madmax` into one of the folders listed for your harness:
```sh
npx skills add akari-sora/madmax-skill -a <id>      # this project
npx skills add akari-sora/madmax-skill -g -a <id>   # every project
```

| Harness | `<id>` | Project folder | Global folder | Start it |
|---|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills/` | `~/.claude/skills/` | `/madmax` |
| OpenAI Codex CLI | `codex` | `.agents/skills/` \* | `~/.agents/skills/` | `$madmax` |
| GitHub Copilot | `github-copilot` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.copilot/skills/`, `~/.agents/skills/` | by description |
| Gemini CLI | `gemini-cli` | `.gemini/skills/`, `.agents/skills/` | `~/.gemini/skills/`, `~/.agents/skills/` | by description, after you approve it |
| Google Antigravity (`agy` CLI, App) | `antigravity` | `.agents/skills/` | `~/.gemini/config/skills/`, `~/.agents/skills/` | `/madmax` |
| Cursor (Grok Build Agents Window) | `cursor` | `.agents/skills/`, `.cursor/skills/` | `~/.agents/skills/`, `~/.cursor/skills/` | `/madmax` |
| Grok Build terminal (`grok`) | `grok` | `.grok/skills/` | `~/.grok/skills/`, `~/.agents/skills/` | `/madmax` |
| OpenCode | `opencode` | `.opencode/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.config/opencode/skills/`, `~/.claude/skills/`, `~/.agents/skills/` | `@madmax` |
| Windsurf | `windsurf` | `.devin/skills/`, `.windsurf/skills/`, `.agents/skills/` | `~/.config/devin/skills/`, `~/.agents/skills/` | `/madmax` |
| Amp | `amp` | `.agents/skills/`, `.claude/skills/` | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.claude/skills/` | by description |
| Factory Droid | `droid` | `.factory/skills/`, `.agents/skills/` | `~/.factory/skills/`, `~/.agents/skills/` | `/madmax` |
| Kiro | `kiro-cli` | `.kiro/skills/` \*\* | `~/.kiro/skills/` | `/madmax` |
| Roo Code | `roo` | `.roo/skills/`, `.agents/skills/` | `~/.roo/skills/`, `~/.agents/skills/` | by description |
| Cline | copy by hand | `.cline/skills/`, `.clinerules/skills/`, `.claude/skills/` | `~/.cline/skills/` | `/madmax` |

Most harnesses also load the skill on their own when a request matches its description ("port this", "max performance", "lane brief").

\* Codex scans `.agents/skills/` in every folder from the working directory up to the repository root. It may not pick a skill by its description alone, so mention `$madmax`.

\*\* Kiro CLI 3.7.1 and later also read `.agents/skills/` and `~/.agents/skills/`.

GitHub Copilot's cloud coding agent works from the repository, so commit the project install (`.github/skills/` or `.agents/skills/`).

### Any other agent
An agent with no skills folder but an instruction file (`AGENTS.md`, `GEMINI.md`, `CLAUDE.md` or a rules file) can still use
the method: copy the skill into the repository and point to it from that file.
```sh
mkdir -p .agents/skills && cp -R madmax-skill/skills/madmax .agents/skills/
printf '\n%s\n' 'For porting, rehosting, emulator or performance work, read `.agents/skills/madmax/SKILL.md` and follow it.' >> AGENTS.md
```

## What is in it
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md): the core, short enough to read in one sitting. The identity line, the
  required first artifact (target multiple, component inventory, bold-options table, and a device plan when a scarce
  device is involved), the one lever order, the loop (measure, build, prove, with a screen tier and a promote tier of
  evidence), the scarce-device summary, the hard rules and a lane brief template.
- [skills/madmax/references/arsenal.md](skills/madmax/references/arsenal.md): the levers in detail, the build-our-own
  playbook (the TailRemote spirit), patterns that worked, and the evidence rules with their reasons.
- [skills/madmax/references/device-swarm.md](skills/madmax/references/device-swarm.md): many agents on one scarce
  device: one integrator, off-device lanes, short rounds, chained sessions, lease and queue, one lead and its handover.
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md): other people's MadMax-style work, with sources.
- [showcase/](showcase/README.md): the real run shown at the top, with its scripts, raw logs, receipts and verifier.
- [showcase/minimax-h3-m6.md](showcase/minimax-h3-m6.md): a second real run, MiniMax H3 video + audio generation on an Apple M6, 443 s to 113 s (3.9x), verified.

## Companion skills
- [leanrea](https://github.com/aicodeking/leanrea) for reverse engineering: `npx skills add aicodeking/leanrea`.
- [fast-anything](https://github.com/EL4CTEO/fast-anything) for code-level hotspots on a dev machine: `npm i -g @el4cteo/fast-anything`.

## License
MIT
