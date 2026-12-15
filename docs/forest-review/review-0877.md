# 動物の森 v0.8.77 β　姿を見比べる

2026-12-15。第1期個別仕様書集 v1.0 の①第0・1・4・8・9節と共通仕様 v2.0 に基づく。起点は 5a3c42d（復旧用 recovery/v0.8.76-beta）。森の基準絵原本は台帳上未取得。個別仕様の絵本・セミリアル風と現行の個体を参照した。正式完成の承認は別途必要。

## 観察の見本

各リンクで「デモを開始」。自動発見を止めて見本を再生し、授業の記録や図鑑には追加しない。模擬音量と「成長の姿」「季節」「描画」を切り替えられる。

| [ノウサギ](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=hare) | [キツネの親子](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=fox) |
|---|---|
| ![跳躍](hare-leap.webp) | ![尾を巻いて休む親と子](fox-curl.webp) |
| [夏毛のシカ](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=deer&season=summer) | [冬毛のシカ](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=deer&season=winter) |
| ![夏の採餌](doe77.webp) | ![冬の採餌](doe-winter77.webp) |

- ノウサギは従来の長い前脚が目立つ成体絵を、後ろ脚を曲げた座り姿に変更。草を食べる姿と跳躍を追加。[大阪府立環境農林水産総合研究所](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/c3847e6b21a9fd5.html)と[多摩動物公園](https://www.tokyo-zoo.net/tama/encyclopedia/tohoku-japanese-hare/index.html)を参照。耳の先端の黒みなど、投影で細部が読み取れるかは未確認。
- キツネは歩行2姿、丸くなって休む姿を追加。記録した親を優先し、親が子に重なる方向への移動を避ける。[福岡市動物園](https://zoo.city.fukuoka.lg.jp/animals/detail/15)を参照。
- ニホンジカは夏毛と冬毛の採餌を追加。保存された子ジカを近くの成体と一緒に表示する。特定の親子関係を推定しない。[国立環境研究所](https://www.nies.go.jp/biodiversity/invasive/DB/detail/10340.html)を参照。2頭が交互に頭を下げる間隔や、ゲーム内の季節による表示は観察用の演出。子ジカの姿は既存の1種で、育成時間が優先される。
- 新規透過WebPは assets/forest/action/ に8枚、合計458,050バイト。追加動作はノウサギ、キツネ各1頭とシカ最大2頭。周囲の個体と画面端までの距離に応じて移動を短縮。静止・軽量では追加姿勢の読み込みを省略し、減動設定に対応。新規タイマーなし。授業・投影・観賞は共通描画。記念画像には従来通り静止姿を使用する。

## 発見後の図鑑

ノウサギ・キツネ・ニホンジカ・ニホンリス・フクロウ・カワセミは従来の観察カードに加えて動き比べカードを選択可能。成長順と混同しないよう比較には矢印を入れない。上記6種とニホンザル・サワガニには見本へのリンクも追加。印刷等に使うPNGは端末上で作成する。

| ノウサギ | キツネ |
|---|---|
| ![後ろ足を比べる](forest-0-motion.webp) | ![尾を比べる](forest-2-motion.webp) |

## 試験・継続課題

- tests/forest-ground-browser.py でChromiumの再生・停止、3種の姿勢、夏冬の交互採餌、軽量・静止・減動、デモの分離、親子の保存・再読込と観賞、カード6種のPNG生成、うち2種のダウンロード、記念PNG、育成時間を進めた成体への移行を確認。
- tests/forest-regression.cjs に群れの復元、重なり回避、記録の非変更を追加。前版と同じ配信元で5テーマ各1件を保存して更新し、世界・図鑑・履歴の内容一致を確認。保存スキーマ・ID・抽選・育成時間・音声処理は変更なし。
- すべての組合せで重なりを防ぐ保証はない。歩行は差分の切替。実機での見え方、メモリの長時間推移、実マイク、教室での利用は未検証。次の重点はホタルの飛翔・発光、川辺の相互作用、季節・幻想の収集バランス。未実装一覧は[第1期台帳](../phase1-review-0876.md)を引き継ぐ。
