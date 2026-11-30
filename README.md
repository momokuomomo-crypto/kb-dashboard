# kb-dashboard

競馬プロジェクトの「動かす仕組み」と「暗号化したダッシュボード」だけを置く公開リポジトリです。
コード・集めたデータ・予想・購入記録は非公開の kb-project にあり、ここには置きません。

- ダッシュボード: https://momokuomomo-crypto.github.io/kb-dashboard/ （合言葉を入れた人だけが読める。一度開いた端末は次から自動で開く）
- 買い通知アプリ: https://momokuomomo-crypto.github.io/kb-dashboard/notify/ （ほかのプロジェクトも `notify_test.yml` に `project` を付けて使う）

| ワークフロー | 内容 |
|---|---|
| `weekend_picks.yml` | 週末の買い目（金・土20時、土・日9時・12時、発走20分前）→ 非公開の kb-project `dashboard` ブランチ → `pages.yml` |
| `live_odds.yml` / `live_odds_eve.yml` | 締切前オッズの記録（kb-project `odds-live`） |
| `jra_archive.yml` | 全レースの結果・オッズ・血統（kb-project `jra-archive`） |
| `graded_collect.yml` / `graded_predict.yml` | 重賞の旧方式（kb-project develop） |
| `pages.yml` | ページを組み立てて合言葉で暗号化し、GitHub Pages に公開（毎時、変わったときだけ） |
| `notify_test.yml` | 買い通知アプリへのお知らせ・テスト |

- 公開リポジトリなので Actions は無料。各ジョブは Secret `ARCHIVE_TOKEN`（kb-project の Contents 読み書き）で非公開側を読み書きする。
- 実行ログは誰でも読めるので、処理の出力は「OK／失敗」だけ。詳細は kb-project の `logs` ブランチ。
- 手順書: kb-project `docs/06_pipeline/06_09_非公開化と暗号化ダッシュボード.md`
