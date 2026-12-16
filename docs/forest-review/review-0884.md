# ①動物の森 v0.8.84 β　空・枝・林床

2026-12-16。共通仕様v2.0、第1期統合仕様v1.0の01 §4、画風管理台帳v0.2、[48枠の点検](review-0882.md)と[前回の判定](review-0883.md)に基づく。森の基準絵の原本はv0.2にも未収録。現行5種の図鑑絵を参照し、絵本・セミリアルの方針を維持。既存の主画像は変更していない。

## はじまりの森

![草地から上昇するヒバリ](lark84.webp)

[ヒバリの飛翔](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=lark)では、草地を出て翼の上下を切り替え、上空から地面へ戻る。[日本の鳥百科](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1481.html)で上昇を確認。歌声の音源は追加していない。

## 天空の森

![夕方のコガラとニホンモモンガ](twilight84.webp)

[夕暮れの枝](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=twilight)では、コガラが足を伸ばして枝に下り、両翼をたたむ。夕方・夜にはニホンモモンガが飛膜を広げて滑空。ゴジュウカラと幹を共有。昼のモモンガと夜のコガラは止まる。夕方に2種が同時表示されると滑空直後にコガラが小さく跳ねる。反応・時刻の境界・周期はゲーム上の設定。幹がコガラの顔を隠したため、座標を修正して再確認した。

[日本の鳥百科・コガラ](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1424.html)と[林野庁・ニホンモモンガ](https://www.rinya.maff.go.jp/j/kokuyu_rinya/kakusyu_siryo/pdf/00527_2_h8_006.pdf#page=3)を参照。コガラの巣穴作りは図鑑の解説まで。専用の掘削動作は未実装。

## 深緑の森

![土を掘るアナグマと落ち葉の巣のヤマネ](winterfloor84.webp)

[冬の林床](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=winterfloor)では、ニホンアナグマが前足を伸ばして土を掘る。ニホンヤマネは冬季に丸くなり、春に切り替えると活動姿に戻る。画面上の比較であり、巣の位置関係や同居を示さない。冬眠は表示だけに適用し、獲得を取り消さない。[富山市ファミリーパーク](https://www.toyama-familypark.jp/zukan/646)と[長崎県の文化財](https://www.pref.nagasaki.jp/bunkadb/index.php/view/755)を参照。

## 制作・検証

- 自作の透過WebPは assets/forest/action/ 内の lark-up、lark-down、tit-land、tit-rest、sail、dig、earth、winter-nest の8点。生成画像を分割し、透明部分と隣の素材の混入を確認。参照先の写真転載なし。5種の動き比べカードを追加。図鑑ID・保存形式・抽選・成長・マイク処理は変更なし。
- Chromium 143 で tests/forest-flight-browser.py を実行。飛翔、着地、土掘り、夕方の連動、昼の滑空停止、冬と春、減動・軽量・静止、再読込、3エリアの記念PNGと観賞前後の保存データ一致を確認。記念画像は静止姿。冬の2匹目にも同じ姿を適用して再試験。全体試験はJS構文29、Node 26、Python 40本成功。全48枠の図鑑閲覧も確認した。
- 先頭個体が専用動作を行う。冬のヤマネは複数個体にも適用。翼の上下は2枚の切替で、脚や羽の連続した関節運動は未実装。密集時の全組合せ、学校Chromebook、教室マイク、投影、実時間での長時間負荷は未検証。新作の画風・演出の最終確認と正式完成判定は保留。
