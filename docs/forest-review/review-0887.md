# ①動物の森 v0.8.87 β　天空の森の6種

2026-12-16。共通仕様v2.0、第1期統合仕様01、画風管理台帳v0.2、[前版](review-0886.md)を参照。天空の森の所属・解放条件・ID・抽選・保存先・授業の音声処理は変更なし。基準絵ZIPに森の単独原本がないため、既存の図鑑絵を参照し、重厚な絵本・セミリアル風を継続。

![6種の同時表示](heights87.webp)

[6種のデモ](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=skywatch)で「開始」。授業用の発見は不要。図鑑からは各種単独の見本と動き比べカードを利用できる。行動の周期・飛行高度・向き・季節や時刻の境界・同時出現は観察用の演出。現実の個体の行動を正確に再現したものではない。

## ① [林床の探索](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=woodland)

- ヤマドリは歩く姿と頭を下げた姿を切り替え、尾の位置を比較できる。[広島市公開資料](https://www.city.hiroshima.lg.jp/_res/projects/default_project/_page_/001/011/851/44094.pdf#page=12)で地上採食を確認。
- ニホンテンは跳ねて移動し、木の実のある落ち葉に鼻を近づける。[大阪府立環境農林水産総合研究所](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/f7e2f459d31ba06.html)を参照。果実の消費や捕食は扱わない。

## ② [種子と枝移り](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=seedlings)

- ホシガラスは種子を拾ってくわえる。[林野庁資料](https://www.rinya.maff.go.jp/j/kokuyu_rinya/kakusyu_siryo/pdf/00187_5_h14_004.pdf#page=19)を参照。松かさは針葉樹の例。樹種を限定しない。岩を含む図鑑の絵はそのままにし、岩が消えて見える問題には別の採餌姿勢を制作して対応。
- ルリビタキは低い枝の上を短く飛び移る。青い尾とわきの橙色が観察点。[広島県緑化センター](https://ryokka-c.jp/info/guide/334/)を参照。

## ③ [猛禽の旋回](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=soaring)

- [環境省・イヌワシ](https://www.env.go.jp/nature/kisho/hogozoushoku/inuwashi.html)と[林野庁・クマタカ](https://www.rinya.maff.go.jp/chubu/policy/business/conservation/corridor/kumataka.html)を参照。翼を広げたときの形、背面・腹面、尾の帯を比べる。軌道と周期をずらし、2羽が同じ動きに見えないようにした。
- 資料の画像は転載していない。Work内で生成・分割し、旋回方向を合わせて透過WebP化。生物の差分12点と松かさ・種子1点、合計502,408バイト。落ち葉と枝は再利用。先頭個体に専用動作を適用し、新規タイマーは追加していない。

## 検証・残課題

![10種の静止時の重なり点検](crowd87.webp)

- Chromium 143 の tests/forest-heights-browser.py で4デモ、読み込み、停止、夜間、静止・軽量・減動、代替姿勢の読み込み失敗、再読込、カード生成、記念PNG、観賞前後の保存内容一致を試験。6種の基本姿勢を4つのカメラで確認。6種のアニメーション時刻を30秒刻みで45分まで進め、DOM要素数とアニメーション数に変化なし。実時間の連続運転やヒープ測定は未実施。
- 10種同時表示で幹がヤマドリの尾を隠す問題を修正。ゴジュウカラも幹の前に描き、クマタカの軌道を枝から離した。12個体の旧密集試験が保存座標だけを数えて失敗したため、専用動作の表示座標を含めるよう修正。元データ不変の検査も維持。
- [実在40種の更新表](species-0887.md)。全個体の脚の連続運動、飛行中の全組合せでの重なり、学校Chromebook・大型投影・教室マイクは未確認。次は幻想4種の固有演出と密集時の配置、成長姿勢を点検。代表見本・正式完成の教師確認と②サファリへの移行は保留。
