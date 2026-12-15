# ①動物の森　v0.8.83 β　渓流と天空の森

2026-12-15。[48枠の一次点検](review-0882.md)の追補。共通仕様 v2.0、第1期統合仕様 v1.0 の01 §4・5、画風管理台帳 v0.1 に照合。正式完成は保留。

## 見比べる場所

![キセキレイとカワガラス](brook83.webp)

- [渓流の2羽](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=brook)を開始。キセキレイの足が動かず尾だけが上下する時間と、カワガラスの潜水後に全身で跳ねる場面を見比べる。[単独の見本](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=wagtail)では水しぶきへの反応は出ない。岩に立つカワガラスの足元の隙間を修正。
- 生態の根拠は[日本の鳥百科・キセキレイ](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1412.html)の尾振り、[カワガラス](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1407.html)の潜水。2種の反応や周期はゲーム上の演出。2羽の画像の読込完了を待ち、同じ描画フレームで開始する。

![頭から幹を下りるゴジュウカラ](nuthatch83.webp)

- [天空の森](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=nuthatch)では頭が下を向く。歩みと休止を挟んでから薄く消え、幹の上方に戻る。獲得記録は変化しない。[日本の鳥百科・ゴジュウカラ](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1522.html)で頭からの下降と目を通る黒線を照合。足指を交互に動かす差分は未実装。
- 新作は既存の図鑑絵を参照して生成した[キセキレイ](../../assets/forest/action/wag.webp)と[ゴジュウカラ](../../assets/forest/action/descend.webp)。透過WebPに加工。現行主画像は両方残し、動き比べカード、授業・観賞・デモ・記念画像で利用。資料の写真は転載していない。色や足指の細部は教師・専門家の最終確認前。

## 表示と保存

- 幹下りの経路、石とシダの近くを避けて他個体を配置。手前の足元に合わせてシダの表示幅を調整し、記念PNGにも同じ計算を適用。各種の専用動作は画面内の先頭個体のみ。PNGは静止姿。
- [神秘の森](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=spirits)で黄金のキツネに光粒が集まり、月光のフクロウは初登場時に上から降りる。既存の星角のシカと大樹の守り神は継続。追加演出は静止・軽量・減動・演出OFFに配慮。授業の動物の動きは教師の動作設定に従う。
- 全48枠のID・保存キー・抽選・成長条件に変更なし。外部配信画像、音声処理、追加タイマーなし。

## 検証範囲

- Chromium 143 の tests/forest-birds-browser.py で尾角度、2羽が同時にいるときだけの反応、幹下り、幻想演出、静止・軽量・減動、観賞からのPNG出力と保存データ不変を確認。PNGを目視し、岩との接地点を再調整。
- 同じ状態を各1,800回反映。渓流はDOM要素301・アニメーション4、神秘は317・10で前後同数。2エリア各12個体を同じ位置にしたとき、4カメラで表示座標の分散と元データ不変を確認。完全な重なり解消やメモリ使用量の保証はない。
- 学校Chromebook、実マイク、実時間の長時間負荷と大型投影は未確認。新しい絵と演出は正式採用待ち。次の候補はヒバリの上昇と着地、コガラの幹との関わり、縮小時の脚と羽の見やすさ。種ごとに資料確認後に判断する。
