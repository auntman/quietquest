# QuietQuest 開発引継ぎ

作業開始時に DEVELOPMENT.md 冒頭、docs/quality.md と docs/assets.tsv の対象テーマ行を読む。共通仕様v2.0、最新個別仕様、最新の教師決定、台帳と採用基準絵の実物を照合する。未確認なら画風変更・量産は保留し独立作業へ。新チャットでも第0工程を省略しない。変更後は python tools/art-audit.py で差分検査。既存ID・履歴・固定URLを維持。録音・外部送信・追加課金なし。正式完成には実機と教師確認が必要。

共通品質管理v0.2を旧v0.1より優先。docs/quality-v02/README.md・art.csv・inventory.csv・acceptance.csv の対象行と QuietQuest_reference_art_v0.4_merged.zip を照合。着手前に第0工程。未回収を未採用に読み替えない。既存の採用原本・有効な承認は保持し再生成しない。通常検査に python tools/quality-check.py を追加。
