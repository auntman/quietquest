# 動物の森 v0.8.86 β　枝から空へ、水面へ

2026-12-16。共通仕様v2.0、第1期統合仕様01、画風台帳v0.2と[前回の40種点検](species-0885.md)を継続。基準絵ZIPに動物の森の原本がないため、既存4種の図鑑絵を参照。画風・既存の画像ファイルは変更していない。

![左上からモズとホオジロ、オオルリ、ヤマセミの往路・復路](birds86.webp)

## デモの観察点

各リンクから「開始」。図鑑の発見は不要。画面上の時刻・周期・飛行経路・鳥の大きさ・同じ枝の利用は比較しやすくするためのゲーム演出。鳥同士の協力関係や実測値を表すものではない。

- [はじまりの森](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=songbirds)で、順に枝に下りる2羽を観察。モズは尾を上げ、ホオジロは胸を張りくちばしを開く。鳴き声音源なし。[日本野鳥の会・モズ](https://www.birdfan.net/lanius_bucephalus/)の尾振りは姿勢の切替と小さな傾きで表現。尾だけを回す動きは未実装。[日本の鳥百科・ホオジロ](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1487.html)を参照。
- [深緑の森](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=flycatcher)で、オオルリが枝を離れて翼を上下し、向きを変えて戻る。[国土交通省・松本砂防事務所資料](https://www.hrr.mlit.go.jp/matumoto/contents/sub/school/image/pdf/04chapter4_4.pdf#page=10)と[日本の鳥百科](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1397.html)を参照。昆虫の捕獲や消失は扱わない。
- [せせらぎの森](https://auntman.github.io/quietquest/?view=demo&theme=forest&focus=crested)で、ヤマセミが翼をたたんで飛び込み、波紋を残して枝に戻る。[経済産業省公開資料](https://www.meti.go.jp/shingikai/safety_security/kankyo_shinsa/furyoku/pdf/2019_002_03_01_02.pdf#page=62)と[日本の鳥百科](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1503.html)を参照。カワセミとは高さと飛び込む時刻をずらした。

## 素材と実装

Work内で2枚のシートを制作。透過を確認して分割・縮小し、assets/forest/action 内に shrike-land、shrike-watch、bunting-land、bunting-song、blue-up、blue-down、crest-dive、crest-rise の8点をWebPで保存。資料の写真転載なし。動き比べカードでは従来の主画像を加え、各3姿を並べる。

既存の描画処理で各種の先頭個体だけを切り替える。夜間・軽量・静止・減動では静止姿。記念PNGも静止姿。観賞・デモで獲得数を増やさない。抽選、ID、保存先、成長条件、マイク処理に変更なし。

## 残る確認

前回の追加検討10種のうち、残る候補はヤマドリ、ニホンテン、ホシガラス、ルリビタキ、イヌワシ、クマタカ。動作追加の要否は生態と表示負荷で判断する。全48枠の完成とは別に管理。遠景・密集時の全配置、翼の連続動作、学校Chromebookでの視認性・投影・教室マイク、実時間の長時間負荷は未確認。代表見本の教師確認、正式完成判定と②サファリへの移行は保留。
