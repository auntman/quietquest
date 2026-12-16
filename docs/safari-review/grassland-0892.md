# ② サファリ　草原の観察ルート　v0.8.92 β

2026-12-17　[試験ページ](https://auntman.github.io/quietquest/safari-trail.html) ／ [従来の親子デモ](https://auntman.github.io/quietquest/?view=demo&theme=safari)

共通仕様 v2.0、第1期統合仕様 02、画風管理台帳 v0.2 と採用基準絵 02_safari.webp を参照。既存の草原背景、シマウマ、ライオンを維持。実在の保護区の再現ではなく、配置、距離と縮尺はゲーム上の表現。下記の8種は初期案を使った見本。正式な収集リスト、報酬条件、世界の完成承認は別途確認する。

![広域](grassland-0892.jpg)
![車窓](grassland-window-0892.jpg)

## 実装と使い方

- 草原の入口、風の通り道、岩場の奥は同じ草原内の観察地点。手動切替と任意の30秒巡回。動物を選ぶと巡回を停止し、画像、問い、特徴、資料リンクを表示。タブ非表示でも巡回を停止。静止表示とOSの減動設定では車の移動アニメーションを止める。車窓は拡大表示の試作。
- 8種を見つけると3択の手がかり問題を8問出題。何度でも見比べられる。時間制限、個人記録、ランキングなし。同種再訪は1種分。確認ページの観察ノートはメモリ内だけで、再読込時に消去。音声処理、授業記録、図鑑の書き込みなし。外部資料はリンクを選んだときだけ開く。
- 準備パック v0.3 の6種を透過WebPに再調整。今回新規の観察車・観察小屋・草むら・岩場は別レイヤー。10枚計496,838バイト。既存2種の画像を除き assets/safari/trail に格納。試験ページ以外で追加画像の読込なし。

## 素材と参考資料

S番号は準備台帳の識別子。授業の保存IDへ割り当てていない。各資料は体の特徴や動きの参考であり、ゲーム画像そのものの出典ではない。

|番号|観察対象|照合した資料と確認点|
|---|---|---|
|S01|シマウマ（既存 safari-0）|[Marwell Zoo](https://www.marwell.org.uk/animals/plains-zebra/) しま。種同定は保留|
|S02|オグロヌー|[Animal Diversity Web](https://animaldiversity.org/accounts/Connochaetes_taurinus/) 肩、角|
|S03|ライオン（既存 safari-6）|[Animal Diversity Web](https://animaldiversity.org/accounts/Panthera_leo/) たてがみ、尾|
|S04|チーター|[San Diego Zoo](https://animals.sandiegozoo.org/animals/cheetah) 斑点|
|S05|トムソンガゼル|[Animal Diversity Web](https://animaldiversity.org/accounts/Eudorcas_thomsonii/) 体側の帯。ガゼル類の描き分けを再確認する|
|S06|ダチョウ|[San Diego Zoo](https://animals.sandiegozoo.org/animals/ostrich) 翼と走行。足指の描写は拡大精査待ち|
|S07|イボイノシシ|[San Diego Zoo](https://animals.sandiegozoo.org/animals/warthog) 牙、尾|
|S08|ブチハイエナ|[San Diego Zoo](https://animals.sandiegozoo.org/animals/spotted-hyena) 前後の脚の長さ|

## 残課題

従来の授業用は3エリアのまま。試作の3地点は正式版の6エリア開拓とは別。水辺以降の素材、個体差と成長、群れ・水飲み・警戒、観察施設の段階発展、ルートの声量連携、実在40＋幻想4＋特別4の完全版図鑑・保存移行・バランスは未統合。次は水辺候補の資料と既存画像の照合、旧ID併存試験。自宅・教室実機、大型投影、実時間長期使用、画風の最終確認は保留。
