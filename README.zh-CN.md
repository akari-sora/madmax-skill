# ![madmax：给 AI 编程 agent 用的 MadMax 模式](assets/banner.svg)

**给 AI 编程 agent 用的「MadMax 模式」：让东西在原本不该能跑的地方跑起来，而且跑得快。**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

主仓库：https://gitlab.com/aa22396584/madmax-skill（GitHub 是镜像）

![赛跑动画，用两次真实运行以 1 倍速回放：原版 v86 冷启动 x86 Linux 再画出 Lua 曼德博集合，用时 2.43 秒；MadMax 组恢复已保存的状态，0.60 秒完成，输出相同](assets/race.gif)

![结果图：原版 2.43 秒，V8 --liftoff-only 2.30 秒（未采纳），恢复已保存的状态 0.60 秒（4.04 倍），Mac mini（Apple M6）上同一轮各 25 次的中位数；另列出四个被数据否决的改动](assets/results.svg)

**真实跑过，不是示意图。** 在 Mac mini（Apple M6）上用 v86 模拟器运行 x86 Linux，从进程启动到在客户机里跑完 Lua，快了 4.04 倍（2.43 秒 → 0.60 秒，各 25 次的中位数，输出完全相同）。测了五个候选改动，留下一个：不重新启动，直接恢复已保存的状态。脚本、原始日志、收据和验证程序都在 [showcase/](showcase/README.md)。

微调启动：最后一轮里最好也只有 1.06 倍（未采纳）。爬到杠杆阶梯最上层（干脆不做：恢复快照）：4.04 倍。

`madmax` 是一份 agent skill，教的是做事的方法，不是代码库。第一行就是全部的精神：**性能最高优先，用任何方式，没有固定手段。** 找不到合适的或太笨重，就自己做一个极致性能版；全部事先编译成这颗 CPU 的原生代码；走平台自己的快速路径；或者干脆不做。这些只是例子，不是规则；规则是最高性能，而且所有地方都适用：运行环境、测试工具、设备控制、构建、传输、验证，以及 agent 之间的协调。但这永远不包括绕过保护机制，安全底线也不动。

适用于：把操作系统或运行环境移植到不受支持的硬件、在别的平台上重新承载（rehost）、模拟器、性能冲刺。

运作方式：
- 每个任务在动手实现之前，先交出必备的第一份产出：钉死工作负载的目标倍数、覆盖所有地方的组件清单（原版／笨重／自研），以及按上限排序、最后一行是“还有别的吗？”的大胆选项表。
- 多个 agent 在设备以外同时开工。
- 稀缺的设备只交给一个整合者，由整合者每次跑一轮很短的测试，用开关做 A/B 对照。
- 每个改动都先测量、再实现、再证明。

## 运作方式
![运作模式：多条工作线在设备以外并行开工，把 commit 和默认关闭的开关交给唯一接触设备的整合者。每一轮很短的设备测试都有原厂设置的对照组和开关打开的实验组，次数按噪声决定，并先跑 A/A 测出噪声底线；要等增益的 95% 置信区间下限超过门槛、且有独立验证者重算过的记录才采用。每个改动都是先测量、再实现、再证明。](assets/operating-model.svg)

## 安装
用 [skills CLI](https://skills.sh)（支持 Claude Code、Codex、Cursor、Gemini CLI 等）：
```sh
npx skills add akari-sora/madmax-skill          # 交互选择要装给哪些 agent
npx skills add akari-sora/madmax-skill -g -y    # 所有项目都可用，不询问
npx skills add akari-sora/madmax-skill -a claude-code -y   # 只装给当前项目的 Claude Code（演示里用的就是这行）
```
手动安装：
```sh
git clone https://gitlab.com/aa22396584/madmax-skill
mkdir -p ~/.claude/skills && cp -R madmax-skill/skills/madmax ~/.claude/skills/
```
只想在某个项目里用，就把 `skills/madmax` 放进 `<项目>/.claude/skills/`。

![终端录屏：用 npx skills add 安装、用 grep 从装好的文件列出技能的步骤，再用 claude -p 为一个虚构的移植项目先瞄准、再写第一份工作说明（用较早版本的技能录制）](assets/demo.svg)

在干净的目录里实际运行，用的是较早版本的技能（当时还没有“第一份产出”的布局）：命令由脚本输入、真实执行，只调整了时间（缩短等待、加了阅读停顿）。先用 skills CLI 安装，再从装好的文件列出技能的步骤，最后让 Claude Code（`claude -p`，Haiku）为一个虚构的移植项目先瞄准、再写第一份工作说明：让复古主机模拟器在单板计算机上全速运行。录屏原始文件：[assets/demo.cast](assets/demo.cast)（asciicast v2）。

## 搭配其他 agent 工具使用
`madmax` 是标准的 Agent Skill（一个含 `SKILL.md` 的文件夹），大多数编程 agent 都能直接加载。用 skills CLI 加上工具对应的 id 安装，或把 `skills/madmax` 复制到下表列出的任一文件夹：
```sh
npx skills add akari-sora/madmax-skill -a <id>      # 只装在当前项目
npx skills add akari-sora/madmax-skill -g -a <id>   # 所有项目
```

| 工具 | `<id>` | 项目文件夹 | 全局文件夹 | 怎么调用 |
|---|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills/` | `~/.claude/skills/` | `/madmax` |
| OpenAI Codex CLI | `codex` | `.agents/skills/` \* | `~/.agents/skills/` | `$madmax` |
| GitHub Copilot | `github-copilot` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.copilot/skills/`, `~/.agents/skills/` | 按描述自动加载 |
| Gemini CLI | `gemini-cli` | `.gemini/skills/`, `.agents/skills/` | `~/.gemini/skills/`, `~/.agents/skills/` | 按描述加载，需你确认 |
| Google Antigravity (`agy` CLI, App) | `antigravity` | `.agents/skills/` | `~/.gemini/config/skills/`, `~/.agents/skills/` | `/madmax` |
| Cursor (Grok Build Agents Window) | `cursor` | `.agents/skills/`, `.cursor/skills/` | `~/.agents/skills/`, `~/.cursor/skills/` | `/madmax` |
| Grok Build terminal (`grok`) | `grok` | `.grok/skills/` | `~/.grok/skills/`, `~/.agents/skills/` | `/madmax` |
| OpenCode | `opencode` | `.opencode/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.config/opencode/skills/`, `~/.claude/skills/`, `~/.agents/skills/` | `@madmax` |
| Windsurf | `windsurf` | `.devin/skills/`, `.windsurf/skills/`, `.agents/skills/` | `~/.config/devin/skills/`, `~/.agents/skills/` | `/madmax` |
| Amp | `amp` | `.agents/skills/`, `.claude/skills/` | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.claude/skills/` | 按描述自动加载 |
| Factory Droid | `droid` | `.factory/skills/`, `.agents/skills/` | `~/.factory/skills/`, `~/.agents/skills/` | `/madmax` |
| Kiro | `kiro-cli` | `.kiro/skills/` \*\* | `~/.kiro/skills/` | `/madmax` |
| Roo Code | `roo` | `.roo/skills/`, `.agents/skills/` | `~/.roo/skills/`, `~/.agents/skills/` | 按描述自动加载 |
| Cline | 手动复制 | `.cline/skills/`, `.clinerules/skills/`, `.claude/skills/` | `~/.cline/skills/` | `/madmax` |

只要需求符合技能描述（「移植这个」、「max performance」、「工作说明」），大多数工具也会自己加载。

\* Codex 会在工作目录到仓库根目录之间的每一层查找 `.agents/skills/`。只靠描述可能不会触发，请直接写 `$madmax`。

\*\* Kiro CLI 3.7.1 及以后也会读取 `.agents/skills/` 和 `~/.agents/skills/`。

GitHub Copilot 的云端 coding agent 从仓库开工，请把项目安装的结果（`.github/skills/` 或 `.agents/skills/`）提交进去。

### 其他 agent
没有技能文件夹、但会读取指令文件（`AGENTS.md`、`GEMINI.md`、`CLAUDE.md` 或规则文件）的 agent 也能用：把技能复制进仓库，再在指令文件里指向它。
```sh
mkdir -p .agents/skills && cp -R madmax-skill/skills/madmax .agents/skills/
printf '\n%s\n' 'For porting, rehosting, emulator or performance work, read `.agents/skills/madmax/SKILL.md` and follow it.' >> AGENTS.md
```

## 内容
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md)：核心，一次就能读完。开头的精神宣言、必备的第一份产出（目标倍数、组件清单、大胆选项表；涉及稀缺设备时再加一份设备计划）、唯一的杠杆顺序、主循环（先测量、再实现、再证明；证据分为筛选级和采用级两层）、稀缺设备的摘要、硬性规则和工作说明模板。
- [skills/madmax/references/arsenal.md](skills/madmax/references/arsenal.md)：各个杠杆的细节、自己做一个的打法（TailRemote 精神）、做过有效的模式，以及附理由的证据规则。
- [skills/madmax/references/device-swarm.md](skills/madmax/references/device-swarm.md)：多个 agent 共用一台稀缺设备的做法：一个整合者、设备以外的工作线、短回合、一个接一个串起来的测试阶段、租用与排队，以及只有一个主导者和交接方式。
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md)：其他人 MadMax 风格的做法与来源。
- [showcase/](showcase/README.md)：最上面那次真实运行，附脚本、原始日志、收据和验证程序。
- [showcase/minimax-h3-m6.md](showcase/minimax-h3-m6.md)：第二次真实运行，Apple M6 上的 MiniMax H3 音视频生成，443 秒 → 113 秒（3.9 倍），经独立验证。

## 搭配的 skill
- 逆向工程用 [leanrea](https://github.com/aicodeking/leanrea)：`npx skills add aicodeking/leanrea`。
- 开发机上的代码热点用 [fast-anything](https://github.com/EL4CTEO/fast-anything)：`npm i -g @el4cteo/fast-anything`。

## 许可
MIT
