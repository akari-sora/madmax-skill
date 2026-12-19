# madmax

**MadMax mode for AI coding agents: make something run, and run fast, where it was never meant to.**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

Canonical repository: https://gitlab.com/aa22396584/madmax-skill (GitHub is a mirror)

`madmax` is an agent skill: an operating method, not a library. It is for porting an OS or runtime onto unsupported
hardware, rehosting, emulators and performance pushes. Many agents work in parallel off the device, and one integrator
owns the scarce device and runs short, switch-gated A/B rounds. Every change is measured, then built, then proved.
Any layer may be rewritten. The safety rules never move.

## Install
With the [skills CLI](https://skills.sh) (Claude Code, Codex, Cursor, Gemini CLI and others):
```sh
npx skills add akari-sora/madmax-skill          # pick agents interactively
npx skills add akari-sora/madmax-skill -g -y    # every project, no prompts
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
