# ![madmax：AI コーディングエージェントのための MadMax モード](assets/banner.svg)

**AI コーディングエージェントのための「MadMax モード」：本来動くはずのない場所で、それを動かし、しかも速く動かす。**

[English](README.md) · [繁體中文](README.zh-TW.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md)

正本リポジトリ：https://gitlab.com/aa22396584/madmax-skill（GitHub はミラー）

![レースのアニメーション。2 回の実際の実行を 1 倍速で再生：標準の v86 は x86 Linux をコールドブートして Lua のマンデルブロ集合を描くまで 2.43 秒、MadMax 側は保存済みの状態を復元して 0.60 秒で終わり、出力は同じ](assets/race.gif)

![結果グラフ：標準 2.43 秒、V8 --liftoff-only 2.30 秒（不採用）、保存済みの状態の復元 0.60 秒（4.04 倍）。Mac mini（Apple M6）で同じセッションの各 25 回の中央値。数値で却下した 4 つの変更も記載](assets/results.svg)

**モックではなく実測です。** Mac mini（Apple M6）上の v86 エミュレータで x86 Linux を動かし、プロセス起動からゲスト内の Lua の結果までが 4.04 倍速くなりました（2.43 秒 → 0.60 秒、各 25 回の中央値、出力は完全に一致）。5 つの候補を測り、残ったのは 1 つ：起動する代わりに保存済みの状態を復元することです。スクリプト、生ログ、レシート、検証プログラムは [showcase/](showcase/README.md) にあります。

起動の微調整：最終セッションでは最大でも 1.06 倍（不採用）。レバーの階段の最上段（作業そのものをしない：スナップショットを復元）：4.04 倍。

`madmax` はエージェント用のスキルで、ライブラリではなく作業の進め方を定めたものです。最初の一行がすべてです：**性能を最優先に、手段は問わず、決まったやり方はない。** 合うものがない、あるいは重すぎるなら、自分たちで極限性能版を作る。すべてをこの CPU 向けのネイティブコードへ事前にコンパイルする。プラットフォーム自身の高速経路を使う。あるいはその処理自体をやめる。これらは例であって規則ではありません。規則は最高の性能で、あらゆる場所に当てはまります：実行環境、テスト用ハーネス、デバイス制御、ビルド、転送、検証、そしてエージェント同士の連携。ただし保護機構の回避は決して含まず、安全上の約束事も動かしません。

対象となる作業は、OS や実行環境を非対応のハードウェアへ移植すること、別のプラットフォーム上での再ホスト、エミュレータ、性能の追い込みです。

進め方：
- どのタスクも、実装の前に必須の最初の成果物を出します：固定したワークロードでの目標倍率、あらゆる場所の部品一覧（標準／重い／自作）、上限の順に並べて最後に「ほかには？」の行を置いた大胆な選択肢の表。
- 複数のエージェントがデバイスの外で並行して作業します。
- 希少なデバイスに触れるのは統合担当の 1 レーンだけで、短いラウンドの中でスイッチ付きの A/B テストを回します。
- 変更はすべて、測ってから作り、デバイスで証明してから採用します。

## 仕組み
![運用モデル：デバイス外の複数レーンが並行して作業し、コミットと既定でオフのスイッチを、デバイスに触れる唯一のレーンである統合担当に渡します。短いデバイスラウンドごとに、標準設定の対照群とスイッチをオンにした群をノイズに合わせた回数を走らせて A/A でノイズの下限を測り、利得の 95 % 信頼区間の下限が基準を超え、独立した検証者が再計算した記録があるときだけ採用します。変更はすべて、測って、作って、証明します。](assets/operating-model.svg)

## インストール
[skills CLI](https://skills.sh) を使う場合（Claude Code、Codex、Cursor、Gemini CLI などに対応）：
```sh
npx skills add akari-sora/madmax-skill          # 対話形式でエージェントを選ぶ
npx skills add akari-sora/madmax-skill -g -y    # 全プロジェクトに、確認なしで
npx skills add akari-sora/madmax-skill -a claude-code -y   # このプロジェクトの Claude Code だけに（デモで使ったもの）
```
手動インストール：
```sh
git clone https://gitlab.com/aa22396584/madmax-skill
mkdir -p ~/.claude/skills && cp -R madmax-skill/skills/madmax ~/.claude/skills/
```
プロジェクト単位で使う場合は、`skills/madmax` を `<プロジェクト>/.claude/skills/` に置きます。

![ターミナルの録画：npx skills add でインストールし、インストールされたファイルから grep でスキルの手順を表示し、claude -p で架空の移植案件の狙いを定めて最初のレーン指示を書かせる（以前の版のスキルで録画）](assets/demo.svg)

クリーンなディレクトリでの実際の実行で、以前の版のスキル（「最初の成果物」の構成より前）で録画しています。コマンドはスクリプトで入力して実際に実行しており、手を加えたのは時間だけです（待ち時間の短縮と、読むための間）。skills CLI でインストールし、インストールされたファイルからスキルの手順を表示したあと、Claude Code（`claude -p`、Haiku）に架空の移植案件の狙いを定めさせ、最初のレーン指示を書かせています。案件は、レトロゲーム機のエミュレータをシングルボードコンピュータで全速で動かすことです。録画の元データ：[assets/demo.cast](assets/demo.cast)（asciicast v2）。

## ほかのエージェントツールで使う
`madmax` は標準的な Agent Skill（`SKILL.md` を含むフォルダ）なので、多くのコーディングエージェントがそのまま読み込めます。skills CLI にツールの id を付けてインストールするか、`skills/madmax` を下の表にあるフォルダのどれかにコピーします：
```sh
npx skills add akari-sora/madmax-skill -a <id>      # このプロジェクトだけ
npx skills add akari-sora/madmax-skill -g -a <id>   # 全プロジェクト
```

| ツール | `<id>` | プロジェクトのフォルダ | グローバルのフォルダ | 呼び出し方 |
|---|---|---|---|---|
| Claude Code | `claude-code` | `.claude/skills/` | `~/.claude/skills/` | `/madmax` |
| OpenAI Codex CLI | `codex` | `.agents/skills/` \* | `~/.agents/skills/` | `$madmax` |
| GitHub Copilot | `github-copilot` | `.github/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.copilot/skills/`, `~/.agents/skills/` | 説明文で自動選択 |
| Gemini CLI | `gemini-cli` | `.gemini/skills/`, `.agents/skills/` | `~/.gemini/skills/`, `~/.agents/skills/` | 説明文で選択（承認が必要） |
| Google Antigravity (`agy` CLI, App) | `antigravity` | `.agents/skills/` | `~/.gemini/config/skills/`, `~/.agents/skills/` | `/madmax` |
| Cursor (Grok Build Agents Window) | `cursor` | `.agents/skills/`, `.cursor/skills/` | `~/.agents/skills/`, `~/.cursor/skills/` | `/madmax` |
| Grok Build terminal (`grok`) | `grok` | `.grok/skills/` | `~/.grok/skills/`, `~/.agents/skills/` | `/madmax` |
| OpenCode | `opencode` | `.opencode/skills/`, `.claude/skills/`, `.agents/skills/` | `~/.config/opencode/skills/`, `~/.claude/skills/`, `~/.agents/skills/` | `@madmax` |
| Windsurf | `windsurf` | `.devin/skills/`, `.windsurf/skills/`, `.agents/skills/` | `~/.config/devin/skills/`, `~/.agents/skills/` | `/madmax` |
| Amp | `amp` | `.agents/skills/`, `.claude/skills/` | `~/.config/agents/skills/`, `~/.agents/skills/`, `~/.claude/skills/` | 説明文で自動選択 |
| Factory Droid | `droid` | `.factory/skills/`, `.agents/skills/` | `~/.factory/skills/`, `~/.agents/skills/` | `/madmax` |
| Kiro | `kiro-cli` | `.kiro/skills/` \*\* | `~/.kiro/skills/` | `/madmax` |
| Roo Code | `roo` | `.roo/skills/`, `.agents/skills/` | `~/.roo/skills/`, `~/.agents/skills/` | 説明文で自動選択 |
| Cline | 手動でコピー | `.cline/skills/`, `.clinerules/skills/`, `.claude/skills/` | `~/.cline/skills/` | `/madmax` |

依頼がスキルの説明文に合えば（「これを移植して」「max performance」「レーン指示」）、ほとんどのツールは自分で読み込みます。

\* Codex は作業ディレクトリからリポジトリのルートまでの各階層で `.agents/skills/` を探します。説明文だけでは選ばれないことがあるので、`$madmax` と書いてください。

\*\* Kiro CLI 3.7.1 以降は `.agents/skills/` と `~/.agents/skills/` も読みます。

GitHub Copilot のクラウド coding agent はリポジトリから作業するので、プロジェクトへのインストール結果（`.github/skills/` か `.agents/skills/`）をコミットしてください。

### その他のエージェント
スキル用フォルダはなくても指示ファイル（`AGENTS.md`、`GEMINI.md`、`CLAUDE.md`、ルールファイル）を読むエージェントなら使えます。スキルをリポジトリにコピーし、指示ファイルから参照してください。
```sh
mkdir -p .agents/skills && cp -R madmax-skill/skills/madmax .agents/skills/
printf '\n%s\n' 'For porting, rehosting, emulator or performance work, read `.agents/skills/madmax/SKILL.md` and follow it.' >> AGENTS.md
```

## 内容
- [skills/madmax/SKILL.md](skills/madmax/SKILL.md)：中核部分で、一度で読み切れる長さです。最初の一行、必須の最初の成果物（目標倍率、部品一覧、大胆な選択肢の表。希少なデバイスが絡むときはデバイス計画も）、ただ一つのレバーの順序、基本の回し方（測る・作る・証明する。証拠はふるい分け段階と採用段階の 2 段）、希少なデバイスの要約、絶対に守るルール、レーン指示のテンプレート。
- [skills/madmax/references/arsenal.md](skills/madmax/references/arsenal.md)：レバーの詳細、自作の進め方（TailRemote の精神）、効果があったパターン、理由付きの証拠ルール。
- [skills/madmax/references/device-swarm.md](skills/madmax/references/device-swarm.md)：多数のエージェントで 1 台の希少なデバイスを回す方法：統合担当は 1 人、デバイス外のレーン、短いラウンド、連鎖させるセッション、リースとキュー、リードは 1 人とその引き継ぎ。
- [skills/madmax/REFERENCES.md](skills/madmax/REFERENCES.md)：他の人による MadMax 的な取り組みと、その出典。
- [showcase/](showcase/README.md)：冒頭の実際の実行。スクリプト、生ログ、レシート、検証プログラム付き。
- [showcase/minimax-h3-m6.md](showcase/minimax-h3-m6.md)：2 つ目の実際の実行。Apple M6 上の MiniMax H3 映像＋音声生成、443 秒 → 113 秒（3.9 倍）、独立検証済み。

## 併用するスキル
- リバースエンジニアリングには [leanrea](https://github.com/aicodeking/leanrea)：`npx skills add aicodeking/leanrea`。
- 開発マシン上のコードのホットスポットには [fast-anything](https://github.com/EL4CTEO/fast-anything)：`npm i -g @el4cteo/fast-anything`。

## ライセンス
MIT
