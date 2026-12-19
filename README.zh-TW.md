# ![madmax：給 AI 程式 agent 用的 MadMax 模式](assets/banner.svg)

**給 AI 程式 agent 用的「MadMax 模式」：讓東西在原本不該能跑的地方跑起來，而且跑得快。**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

正本 repo：https://gitlab.com/aa22396584/madmax-skill（GitHub 是鏡像）

`madmax` 是一份 agent skill，教的是做事方法，不是程式庫。適合的工作：把作業系統或執行環境移植到不支援的硬體、在別的平台上重新承載、做模擬器、衝效能。

運作方式：
- 多個 agent 在裝置以外同時開工。
- 稀缺的裝置只交給一個整合者，他每次跑一輪很短的測試，用開關做 A/B 對照。
- 每個改動都先量、再做、再證明。
- 任何一層都可以自己重寫，但安全底線不動。

![運作模式：多條工作線在裝置以外平行開工，把 commit 和預設關閉的開關交給唯一碰裝置的整合者。每一輪很短的裝置測試都有原廠設定的對照組和開關打開的實驗組，各跑至少 3 次；要有獨立驗證者重算過的紀錄才採用。每個改動都是先量、再做、再證明。](assets/operating-model.svg)

## 實際跑一次
![終端機錄影：用 npx skills add 安裝、用 grep 從裝好的檔案列出十一條運作規則，再用 claude -p 為一個虛構的移植案寫分工說明](assets/demo.svg)

在乾淨的目錄裡實際執行：指令由腳本輸入、真的有跑，只調整了時間（縮短等待、加上閱讀停頓）。先用 skills CLI 安裝，再從裝好的檔案列出十一條運作規則，最後請 Claude Code（`claude -p`，Haiku）為一個虛構的移植案寫分工說明：讓復古主機模擬器在單板電腦上全速跑。錄影原始檔：[assets/demo.cast](assets/demo.cast)（asciicast v2）。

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

## 內容
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md)：方法本身，包括十一條運作規則（每條附理由）、絕對不能破的規則，以及分工說明範本。
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md)：其他人 MadMax 風格的做法與來源。

## 搭配的 skill
- 逆向工程用 [leanrea](https://github.com/aicodeking/leanrea)：`npx skills add aicodeking/leanrea`。

## 授權
MIT
