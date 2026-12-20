# ![madmax：給 AI 程式 agent 用的 MadMax 模式](assets/banner.svg)

**給 AI 程式 agent 用的「MadMax 模式」：讓東西在原本不該能跑的地方跑起來，而且跑得快。**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

正本 repo：https://gitlab.com/aa22396584/madmax-skill（GitHub 是鏡像）

![賽跑動畫，用兩次真實執行以 1 倍速重播：原版 v86 冷開機 x86 Linux 再畫出 Lua 曼德博集合，花 2.43 秒；MadMax 組還原已存好的狀態，0.60 秒完成，輸出相同](assets/race.gif)

![結果圖：原版 2.43 秒，V8 --liftoff-only 2.30 秒（未採用），還原存好的狀態 0.60 秒（4.04 倍），Mac mini（Apple M6）上同一輪各 25 次的中位數；另列出四個被數字否決的改動](assets/results.svg)

**真實跑過，不是示意圖。** 在 Mac mini（Apple M6）上用 v86 模擬器跑 x86 Linux，從程序啟動到在客體裡跑完 Lua，快了 4.04 倍（2.43 秒 → 0.60 秒，各 25 次的中位數，輸出完全相同）。量過五個候選改動，留下一個：不重新開機，直接還原存好的狀態。腳本、原始紀錄、收據和驗證程式都在 [showcase/](showcase/README.md)。

微調開機：最後一輪裡最好也只有 1.06 倍（未採用）。爬到槓桿階梯最上層（乾脆不做：還原快照）：4.04 倍。

`madmax` 是一份 agent skill，教的是做事方法，不是程式庫。第一行就是全部的精神：**效能最高優先，用任何方式，沒有固定手段。** 找不到合適的或太笨重，就自己做一個極致效能版；全部事先編成這顆 CPU 的原生碼；走平台自己的快速路徑；或乾脆不做。這些只是例子，不是規則；規則是最高效能，而且所有地方都適用：執行環境、測試工具、裝置控制、建置、傳輸、驗證，以及 agent 之間的協調。但這永遠不包括繞過保護機制，安全底線也不動。

適合的工作：把作業系統或執行環境移植到不支援的硬體、在別的平台上重新承載、做模擬器、衝效能。

運作方式：
- 每個任務在動手實作前，先交出必備的第一份產出：釘死工作負載的目標倍數、涵蓋所有地方的元件清單（原版／笨重／自製），以及依天花板排序、最後一列是「還有別的嗎？」的大膽選項表。
- 多個 agent 在裝置以外同時開工。
- 稀缺的裝置只交給一個整合者，由整合者每次跑一輪很短的測試，用開關做 A/B 對照。
- 每個改動都先量、再做、再證明。

## 運作方式
![運作模式：多條工作線在裝置以外平行開工，把 commit 和預設關閉的開關交給唯一碰裝置的整合者。每一輪很短的裝置測試都有原廠設定的對照組和開關打開的實驗組，次數依雜訊決定，並先跑 A/A 量出雜訊底線；要等增益的 95% 信賴區間下限超過門檻、且有獨立驗證者重算過的紀錄才採用。每個改動都是先量、再做、再證明。](assets/operating-model.svg)

## 安裝
用 [skills CLI](https://skills.sh)（支援 Claude Code、Codex、Cursor、Gemini CLI 等）：
```sh
npx skills add akari-sora/madmax-skill          # 互動選擇要裝給哪些 agent
npx skills add akari-sora/madmax-skill -g -y    # 所有專案都能用，不詢問
npx skills add akari-sora/madmax-skill -a claude-code -y   # 只裝給這個專案的 Claude Code（示範用的就是這行）
```
手動安裝：
```sh
git clone https://gitlab.com/aa22396584/madmax-skill
mkdir -p ~/.claude/skills && cp -R madmax-skill/skills/madmax ~/.claude/skills/
```
只想在單一專案裡用，就把 `skills/madmax` 放進 `<專案>/.claude/skills/`。

![終端機錄影：用 npx skills add 安裝、用 grep 從裝好的檔案列出技能的步驟，再用 claude -p 為一個虛構的移植案先瞄準、再寫第一份分工說明（用較早版本的技能錄製）](assets/demo.svg)

在乾淨的目錄裡實際執行，用的是較早版本的技能（當時還沒有「第一份產出」的版面）：指令由腳本輸入、真的有跑，只調整了時間（縮短等待、加上閱讀停頓）。先用 skills CLI 安裝，再從裝好的檔案列出技能的步驟，最後請 Claude Code（`claude -p`，Haiku）為一個虛構的移植案先瞄準、再寫第一份分工說明：讓復古主機模擬器在單板電腦上全速跑。錄影原始檔：[assets/demo.cast](assets/demo.cast)（asciicast v2）。

## 搭配其他 agent 工具使用
`madmax` 是標準的 Agent Skill（一個含 `SKILL.md` 的資料夾），大多數程式 agent 都能直接載入。用 skills CLI 加上工具對應的 id 安裝，或把 `skills/madmax` 複製到下表列出的任一資料夾：
```sh
npx skills add akari-sora/madmax-skill -a <id>      # 只裝在這個專案
npx skills add akari-sora/madmax-skill -g -a <id>   # 所有專案
```

| 工具 | `<id>` | 專案資料夾 | 全域資料夾 | 怎麼叫用 |
|---|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills/` | `~/.claude/skills/` | `/madmax` |
| OpenAI Codex CLI | `codex` | `.agents/skills/` \* | `~/.agents/skills/` | `$madmax` |
| GitHub Copilot | `github-copilot` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.copilot/skills/`, `~/.agents/skills/` | 依描述自動載入 |
| Gemini CLI | `gemini-cli` | `.gemini/skills/`, `.agents/skills/` | `~/.gemini/skills/`, `~/.agents/skills/` | 依描述載入，需你同意 |
| Google Antigravity (`agy` CLI, App) | `antigravity` | `.agents/skills/` | `~/.gemini/config/skills/`, `~/.agents/skills/` | `/madmax` |
| Cursor (Grok Build Agents Window) | `cursor` | `.agents/skills/`, `.cursor/skills/` | `~/.agents/skills/`, `~/.cursor/skills/` | `/madmax` |
| Grok Build terminal (`grok`) | `grok` | `.grok/skills/` | `~/.grok/skills/`, `~/.agents/skills/` | `/madmax` |
| OpenCode | `opencode` | `.opencode/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.config/opencode/skills/`, `~/.claude/skills/`, `~/.agents/skills/` | `@madmax` |
| Windsurf | `windsurf` | `.devin/skills/`, `.windsurf/skills/`, `.agents/skills/` | `~/.config/devin/skills/`, `~/.agents/skills/` | `/madmax` |
| Amp | `amp` | `.agents/skills/`, `.claude/skills/` | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.claude/skills/` | 依描述自動載入 |
| Factory Droid | `droid` | `.factory/skills/`, `.agents/skills/` | `~/.factory/skills/`, `~/.agents/skills/` | `/madmax` |
| Kiro | `kiro-cli` | `.kiro/skills/` \*\* | `~/.kiro/skills/` | `/madmax` |
| Roo Code | `roo` | `.roo/skills/`, `.agents/skills/` | `~/.roo/skills/`, `~/.agents/skills/` | 依描述自動載入 |
| Cline | 手動複製 | `.cline/skills/`, `.clinerules/skills/`, `.claude/skills/` | `~/.cline/skills/` | `/madmax` |

只要需求符合技能描述（「移植這個」、「max performance」、「分工說明」），大多數工具也會自己載入。

\* Codex 會在工作目錄到 repo 根目錄之間的每一層找 `.agents/skills/`。只靠描述可能不會觸發，請直接寫 `$madmax`。

\*\* Kiro CLI 3.7.1 以後也會讀 `.agents/skills/` 和 `~/.agents/skills/`。

GitHub Copilot 的雲端 coding agent 是從 repo 開工，請把專案安裝的結果（`.github/skills/` 或 `.agents/skills/`）commit 進去。

### 其他 agent
沒有技能資料夾、但會讀指示檔（`AGENTS.md`、`GEMINI.md`、`CLAUDE.md` 或規則檔）的 agent 也能用：把技能複製進 repo，再在指示檔裡指向它。
```sh
mkdir -p .agents/skills && cp -R madmax-skill/skills/madmax .agents/skills/
printf '\n%s\n' 'For porting, rehosting, emulator or performance work, read `.agents/skills/madmax/SKILL.md` and follow it.' >> AGENTS.md
```

## 內容
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md)：核心，一次就能讀完。開頭的精神宣言、必備的第一份產出（目標倍數、元件清單、大膽選項表；牽涉稀缺裝置時再加一份裝置計畫）、唯一的槓桿順序、主迴圈（先量、再做、再證明；證據分成篩選級和採用級兩層）、稀缺裝置的摘要、絕對不能破的規則，以及分工說明範本。
- [skills/madmax/references/arsenal.md](skills/madmax/references/arsenal.md)：各個槓桿的細節、自己做一個的打法（TailRemote 精神）、做過有效的模式，以及附理由的證據規則。
- [skills/madmax/references/device-swarm.md](skills/madmax/references/device-swarm.md)：多個 agent 共用一台稀缺裝置的做法：一個整合者、裝置以外的工作線、短回合、一個接一個串起來的測試階段、租用與排隊，以及只有一個主導者和交接方式。
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md)：其他人 MadMax 風格的做法與來源。
- [showcase/](showcase/README.md)：最上面那次真實執行，附腳本、原始紀錄、收據和驗證程式。
- [showcase/minimax-h3-m6.md](showcase/minimax-h3-m6.md)：第二次真實執行，Apple M6 上的 MiniMax H3 影音生成，443 秒 → 113 秒（3.9 倍），經獨立驗證。

## 搭配的 skill
- 逆向工程用 [leanrea](https://github.com/aicodeking/leanrea)：`npx skills add aicodeking/leanrea`。
- 開發機上的程式碼熱點用 [fast-anything](https://github.com/EL4CTEO/fast-anything)：`npm i -g @el4cteo/fast-anything`。

## 授權
MIT
