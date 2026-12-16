# ①動物の森 v0.8.85 β　生き物の足元を観察する

2026-12-16。共通仕様v2.0、第1期統合仕様01の成長・環境・図鑑、画風管理台帳v0.2を照合。第2〜4期の収録区分と制作順も確認。基準絵ZIP v0.2に森の原本は未収録。既存の生物画を維持し、重厚な絵本・セミリアル風の環境素材を追加。全体の完成判定は保留。

![左上から草地、岩場、水際、春の朽ち木のデモ](habitats85.webp)

## 見本と出典

デモで「開始」を選択。動作の周期、天気や季節による切替条件、位置や相対サイズはゲームの演出。参照資料からの画像転載なし。

- [草地の3種](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=clearing)　[タヌキの食物](https://zoo.city.kyoto.lg.jp/zoo/animals/n_procyonoides)を手がかりに、落ち葉と木の実へ近づく。実を食べ終わる表現はない。[キジ](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1345.html)は草際で短く往復。[ニホンカナヘビの日光浴](https://hp.brs.nihon-u.ac.jp/~museum/news20250627/)は冬以外の晴れた昼に岩上で表示。それ以外は岩のそばで休む。
- [岩場](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=serow)　[環境省のニホンカモシカ解説](https://kinki.env.go.jp/nature/odaigahara/fieldguide/mammalian/mammalian_10.html)を参照。段差で上下し、高い位置で向きを変える。
- [水際](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=newt)　[かごしま水族館](https://ioworld.jp/guide/guide-13138)を参照。アカハライモリの成体が岸の石から浅瀬へ移る際、腹側を一部隠す。幼生の上陸・成長とは区別。
- [春の朽ち木](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=tit)　[コガラの巣穴作り](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1424.html)を参照。春の昼にモモンガが表示されていないとき、着地後に木の穴をつつく。穴の拡大や繁殖判定はない。夕方は従来の枝と滑空への反応を維持。

## 制作・互換性

- Work内で環境画を生成、分割、半透明の縁を調整し、assets/forest/action に forage、ledge、shore、snag をWebPで追加。生き物の主画像には変更なし。キジの足や羽の差分、カモシカの関節、イモリの尾のうねり、タヌキの採食姿は保留。新しい差分を受領したら輪郭・体形・向き・接地位置を比較する。
- 先頭の個体に適用。記念PNGは静止姿。季節の画面端の装飾は背景描画時に一度だけ描き、軽量表示では省略。追加タイマーなし。天候の変更を背景だけが反映していたため、カナヘビがいる時だけ晴れの判定を描画更新条件に追加。
- 保存先、ID、抽選、成長、マイク処理、公開URLは維持。実在40種は[更新表](species-0885.md)、幻想と季節を含む全48枠の前回点検は[こちら](review-0882.md)。10種は追加検討候補。次はモズ・ホオジロの止まり方とヤマセミの水面表現を優先候補とする。
- 未検証は学校Chromebook、教室の投影・マイク、実時間での長時間負荷、全密集配置。水際の境界、遠景のくちばしと巣穴の位置は実機でも確認する。教師の代表見本確認・画風変更・正式完成承認は別工程。②サファリは①の完成確認後。
