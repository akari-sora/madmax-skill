# ![madmax：给 AI 编程 agent 用的 MadMax 模式](assets/banner.svg)

**给 AI 编程 agent 用的「MadMax 模式」：让东西在原本不该能跑的地方跑起来，而且跑得快。**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

主仓库：https://gitlab.com/aa22396584/madmax-skill（GitHub 是镜像）

`madmax` 是一份 agent skill，教的是做事的方法，不是代码库。适用于：把操作系统或运行环境移植到不受支持的硬件、在别的平台上重新承载（rehost）、模拟器、性能冲刺。

运作方式：
- 多个 agent 在设备以外同时开工。
- 稀缺的设备只交给一个整合者，他每次跑一轮很短的测试，用开关做 A/B 对照。
- 每个改动都先测量、再实现、再证明。
- 任何一层都可以自己重写，但安全底线不动。

![运作模式：多条工作线在设备以外并行开工，把 commit 和默认关闭的开关交给唯一接触设备的整合者。每一轮很短的设备测试都有原厂设置的对照组和开关打开的实验组，各跑至少 3 次；要有独立验证者重算过的记录才采用。每个改动都是先测量、再实现、再证明。](assets/operating-model.svg)

## 实际跑一遍
![终端录屏：用 npx skills add 安装、用 grep 从装好的文件列出十一条运作规则，再用 claude -p 为一个虚构的移植项目写工作说明](assets/demo.svg)

在干净的目录里实际运行：命令由脚本输入、真实执行，只调整了时间（缩短等待、加了阅读停顿）。先用 skills CLI 安装，再从装好的文件列出十一条运作规则，最后让 Claude Code（`claude -p`，Haiku）为一个虚构的移植项目写工作说明：让复古主机模拟器在单板计算机上全速运行。录屏原始文件：[assets/demo.cast](assets/demo.cast)（asciicast v2）。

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

## 内容
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md)：方法本身，包括十一条运作规则（每条附理由）、硬性规则和工作说明模板。
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md)：其他人 MadMax 风格的做法与来源。

## 搭配的 skill
- 逆向工程用 [leanrea](https://github.com/aicodeking/leanrea)：`npx skills add aicodeking/leanrea`。

## 许可
MIT
