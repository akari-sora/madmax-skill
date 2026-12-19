# madmax

**AI コーディングエージェントのための「MadMax モード」：本来動くはずのない場所で、それを動かし、しかも速く動かす。**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

正本リポジトリ：https://gitlab.com/aa22396584/madmax-skill（GitHub はミラー）

`madmax` はエージェント用のスキルで、ライブラリではなく作業の進め方を定めたものです。対象となる作業は、OS や実行環境を非対応のハードウェアへ移植すること、別のプラットフォーム上での再ホスト、エミュレータ、性能の追い込みです。

進め方：
- 複数のエージェントがデバイスの外で並行して作業します。
- 希少なデバイスに触れるのは統合担当の 1 レーンだけで、短いラウンドの中でスイッチ付きの A/B テストを回します。
- 変更はすべて、測ってから作り、デバイスで証明してから採用します。
- どの層も自分たちで書き直してかまいません。ただし安全上の約束事は動かしません。

## インストール
[skills CLI](https://skills.sh) を使う場合（Claude Code、Codex、Cursor、Gemini CLI などに対応）：
```sh
npx skills add akari-sora/madmax-skill          # 対話形式でエージェントを選ぶ
npx skills add akari-sora/madmax-skill -g -y    # 全プロジェクトに、確認なしで
```
手動インストール：
```sh
git clone https://gitlab.com/aa22396584/madmax-skill
mkdir -p ~/.claude/skills && cp -R madmax-skill/skills/madmax ~/.claude/skills/
```
プロジェクト単位で使う場合は、`skills/madmax` を `<プロジェクト>/.claude/skills/` に置きます。

## 内容
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md)：作業の進め方そのものです。理由付きの 10 の運用ルール、絶対に守るルール、レーン指示のテンプレートを収めています。
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md)：他の人による MadMax 的な取り組みと、その出典。

## 併用するスキル
- リバースエンジニアリングには [leanrea](https://github.com/aicodeking/leanrea)：`npx skills add aicodeking/leanrea`。

## ライセンス
MIT
