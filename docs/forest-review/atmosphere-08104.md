# 動物の森の天候・季節・時刻　v0.8.104 β

2026-12-18。学校のChromebookで現行の雨が自然に見えるとの教師報告を受けた。今回の新しい景観は学校未確認。

## はじまりの森の記念画像

![観賞画面から保存した記念画像の縮小一覧](atmosphere-08104.jpg)

左から順に各欄でデモを開ける。見本は実際の獲得記録に加算しない。

|左|中央|右|
|---|---|---|
|[雪](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=snow&time=day)|[曇り](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=cloud&season=spring&time=day)|[霧](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=fog&season=spring&time=day)|
|[虹](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=rainbow&season=spring&time=day)|[春の晴れ](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=spring&time=day)|[夏](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=summer&time=day)|
|[秋](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=autumn&time=day)|[冬](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=winter&time=day)|[朝](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=spring&time=dawn)|
|[夕方](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=spring&time=dusk)|[夜](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=sun&season=spring&time=night)|[雨](https://auntman.github.io/quietquest/?view=demo&theme=forest&weather=rain&season=spring&time=day)|

## 描画方針

1. 雪は粒の奥行き、透け方、揺れ、速さと大きさを変えた。岩・足元に積もり、川と池は水面を残す。標準144粒、軽量58粒。雨の休止・再開処理を共用し、静止・減動では降雪を動かさない。
2. 雲の重なりと影、霧の帯、虹と葉の水滴、木漏れ日を描く。雨の間は新しい景観の合成を省き、旧版の描画を維持。
3. 春の花、夏の葉、秋の紅葉と落ち葉、冬の霜と枝を既存の背景に重ねる。
4. 朝もやと朝日、昼の光だまり、夕日と影、夜の三日月と星、水辺の反射。教師プレビューでは見出しとの重なりを減らすため光源・雲・虹の高さを調整。

従来の背景と植物用Canvasを再利用。新しい連続描画は雪だけ。描画用乱数を抽選から分離。保存形式・生物ID・獲得条件を維持。比較画像は記録専用で授業中は読み込まない。

## 検証範囲

- tests/forest-atmosphere-browser.py をローカルChromiumで実行。上記12場面を教師画面、別窓投影、観賞、PNG出力で標準・軽量・静止と切り替え。画面の設定値、降水レイヤーの有無、PNG形式と幅1600を検査。残る4エリアは観賞の標準表示。代表画像を目視比較。全組み合わせの画素比較は未実施。
- 一時停止・再開、OS減動、天候の繰り返し切替、観賞前後の森データ一致を確認。雨は生物を隠した静止デモの春昼・夏朝・秋夕・冬夜で旧版とスクリーンショットのバイト列が一致。
- ChromiumのCPU速度を1/4に設定した1366×768のデモで各約5秒測定。雪レイヤーの描画は標準16.4回/秒、軽量10.0回/秒、静止は初期表示後0回。各設定の測定前後で描画領域のDOM数は同じ。アプリ全体のフレームレートや実機性能を示す値ではない。
- 学校での新景観の視認性、長時間の描画負荷・メモリ、全倍率での見切れ、教師による正式判定は保留。
