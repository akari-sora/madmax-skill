# ![madmax: MadMax mode for AI coding agents](assets/banner.svg)

**MadMax mode for AI coding agents: make something run, and run fast, where it was never meant to.**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

Canonical repository: https://gitlab.com/aa22396584/madmax-skill (GitHub is a mirror)

`madmax` is an agent skill: an operating method, not a library. It is for porting an OS or runtime onto unsupported
hardware, rehosting, emulators and performance pushes. Many agents work in parallel off the device, and one integrator
owns the scarce device and runs short, switch-gated A/B rounds. Every change is measured, then built, then proved.
Any layer may be rewritten. The safety rules never move.

![The operating model: off-device lanes work in parallel and hand a commit plus an off-by-default switch to one integrator, the only lane on the device. Each short device round runs a stock control arm and a switch-on arm, n of at least 3, and a change is adopted only on a receipt that an independent verifier recomputed. Every change goes measure, build, prove.](assets/operating-model.svg)

## See it run
![Terminal recording: npx skills add installs the skill, grep lists its eleven operating rules from the installed copy, then claude -p writes a lane brief for a made-up port](assets/demo.svg)

A real run in a clean directory: a script typed the commands and they really ran; only the timing is edited (waits
shortened, reading pauses added). It installs the skill with the skills CLI, lists the
eleven operating rules from the installed copy, then asks Claude Code (`claude -p`, Haiku) for a lane brief for a
made-up port: a retro console emulator at full speed on a single-board computer. Recording:
[assets/demo.cast](assets/demo.cast) (asciicast v2).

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

## What is in it
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md): the method. It covers eleven operating rules, each with its reason, the
  hard rules, and a lane brief template.
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md): other people's MadMax-style work, with sources.

## Companion skills
- [leanrea](https://github.com/aicodeking/leanrea) for reverse engineering: `npx skills add aicodeking/leanrea`.

## License
MIT
