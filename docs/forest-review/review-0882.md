# ① 動物の森 v0.8.82 β　完成判定の追補

2026-12-15。共通仕様 v2.0 §16–22、第1期統合 v1.0 の01 §4・5、画風管理台帳 v0.1、[前回判定](completion-0881.md)に照合。**部分実装。教師確認・実機検証待ち**。台帳の重厚な絵本・セミリアルを維持。添付の基準絵集に森の単独基準を確認できず、現行の成獣・静止画を参照。新作の正式採用は未承認。

![夜の滑空を一時停止したデモ](canopy82.webp)

## 実装と判断

- 幹は中景に置き、同時出現するアカゲラとムササビで共有。滑空は昼に休止。カワガラスは既存の岩を使い、水に潜った時間を波紋で示す。背景を残し、手前の動物と幹の重なりを軽減。先頭個体に専用動作を割り当てる。追加のタイマーなし。
- 既存の親子記録を使い、深緑の森の春夏に成獣がいると初回の対象となる自動再発見で子グマ。幼体がいる間は増やさず、以後の対象再発見時は25%。初発見と手動は成獣。有効育成60分はゲーム内の暫定値。現実の成長期間・繁殖率を示さない。成長手帳は9種になり、従来の8種の記録は維持。完成条件、抽選の種別重み、ID、保存形式は維持。過去の個体に親子関係を推定しない。
- 原画を置き換えず[子グマ](../../assets/forest/characters/bear-cub.webp)と[滑空姿](../../assets/forest/action/glide.webp)を生成し、透過WebP化。生態資料から画像の転載なし。観察カードでも姿を比較可能。幻想4種にはそれぞれ控えめな光。軽量・静止・減動時は動きを止め、演出OFF時は追加の光を出さない。記念画像は静止姿で保存。
- 追加参照　[大阪府・親子](https://www.pref.osaka.lg.jp/hodo/fumin/o120140/prs_50868.html)／[多摩動物公園・飛膜](https://www.tokyo-zoo.net/tama/encyclopedia/japanese-giant-flying-squirrel/index.html)／[アカゲラと幹](https://www.suntory.co.jp/eco/forest/living-things/akagera/)／[阿賀野川の鳥類](https://www.hrr.mlit.go.jp/agano/aganogawa/sizen/sane_matori/ikm_cho/ikm_cho.html)。動作の角度、周期、光は観察用の演出。

![保存再読込後に出力した記念PNGの縮小版](memorial82.webp)

## 48枠一次点検

[主画像の寸法・外周](slots-0880.md)に加え、主画像を並べて輪郭・色・背景混入・画風と図鑑の観察点を比較した。実在は図鑑風、季節は背景込みの記録画、幻想は創作。資料欄は掲載対象を照合した方法。本文は取得テキスト中の種名、Webは検索ツールで見出し・本文を再確認、検索は検索抜粋を含む。直接取得で403・404等があったため、全URLの学校からの到達性や全記述の逐語照合、解剖学的監修を保証しない。リンクは生態資料であり絵の転載元ではない。

|区分|主画像|目視所見・残課題|資料|
|---|---|---|---|
|実在|[ノウサギ](../../assets/forest/action/listen.webp)|耳と後肢が明瞭。採餌は別絵|[ノウサギ・本文](https://www.qsr.mlit.go.jp/chikugo/siryo/02-kawa/01_chikugo/honyurui/nousagi.html)|
|実在|[ニホンリス](../../assets/forest/characters/squirrel.webp)|前脚の木の実と尾を判読|[ニホンリス・本文](https://noichizoo.or.jp/park/zoo/children-zoo/japanese-squirrel.html)|
|実在|[キツネ](../../assets/forest/characters/fox.webp)|尾先が明瞭。子との間隔は継続確認|[キツネ・本文](https://www.qsr.mlit.go.jp/chikugo/siryo/02-kawa/01_chikugo/honyurui/kitune.html)|
|実在|[ニホンジカ](../../assets/forest/characters/deer.webp)|斑点が見える。斑点だけで幼体判定しない|[ニホンジカ・本文](https://www.nies.go.jp/biodiversity/invasive/DB/detail/10340.html)|
|実在|[フクロウ](../../assets/forest/characters/owl.webp)|顔盤が明瞭。耳の位置は絵で判別困難|[フクロウ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1483.html)|
|実在|[ツキノワグマ](../../assets/forest/characters/black-bear.webp)|胸斑の角度と歩幅を子グマと比較。全個体別の斑紋は未実装|[ツキノワグマ・本文](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/b31c972f856d40e.html)|
|実在|[タヌキ](../../assets/forest/characters/tanuki.webp)|目の周りの暗色を確認。夜間の輪郭に注意|[タヌキ・本文](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/a1c260a57984dbf.html)|
|実在|[キジ](../../assets/forest/characters/pheasant.webp)|長い尾と赤い顔。雄の一例|[キジ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1345.html)|
|実在|[ヒバリ](../../assets/forest/characters/skylark.webp)|冠羽と縦斑。上昇から着地は候補|[ヒバリ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1481.html?transfer=mobile_to_pc)|
|実在|[モズ](../../assets/forest/characters/shrike.webp)|くちばしの曲がりは拡大推奨|[モズ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1502.html)|
|実在|[ホオジロ](../../assets/forest/characters/bunting.webp)|顔の線が判別可能。枝でのさえずりは候補|[ホオジロ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1487.html)|
|実在|[ニホンカナヘビ](../../assets/forest/characters/grass-lizard.webp)|尾が長い横構図。縮小時の足先を要確認|[ニホンカナヘビ・本文](https://www.kensetsu.metro.tokyo.lg.jp/river/kankyo/ikimono/ikimono/ryou/501277)|
|実在|[トノサマバッタ](../../assets/forest/characters/locust.webp)|長い後脚が見える。聴覚器官までは読めない|[トノサマバッタ・検索](https://www.city.sapporo.jp/kankyo/biodiversity/chosa/documents/minizukan03konchu.pdf#page=11)|
|実在|[ニホンザル](../../assets/forest/characters/macaque.webp)|顔と体毛が明瞭。成長比較は既存|[ニホンザル・本文](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/f8f6bc271403de9.html)|
|実在|[ニホンカモシカ](../../assets/forest/characters/serow.webp)|角と耳の区別は拡大推奨|[ニホンカモシカ・本文](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/ddc9e3b4850a172.html)|
|実在|[アナグマ](../../assets/forest/characters/badger.webp)|顔の帯が明瞭。地面を掘る動きは候補|[ニホンアナグマ・本文](https://www.toyama-familypark.jp/zukan/646)|
|実在|[ムササビ](../../assets/forest/characters/flying-squirrel.webp)|静止と滑空の膜を比較。足指の細部は要監修|[ムササビ・検索](https://www.ffpri.go.jp/tmk/introduction/documents/musasabi_panfu.pdf#page=2)|
|実在|[ヤマネ](../../assets/forest/characters/dormouse.webp)|眼と耳が明瞭。冬眠姿は未追加|[ニホンヤマネ・Web](https://www.pref.nagasaki.jp/bunkadb/index.php/view/755)|
|実在|[アカゲラ](../../assets/forest/characters/woodpecker.webp)|下腹部の赤を確認。くちばしと幹の接触は画面比で変動|[アカゲラ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/4521.html)|
|実在|[オオルリ](../../assets/forest/characters/flycatcher.webp)|青と白の境界が明瞭。雄の一例|[オオルリ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1397.html)|
|実在|[ニホンアマガエル](../../assets/forest/characters/tree-frog.webp)|目の後方の暗色。隣の種との体格比は非縮尺|[ニホンアマガエル・本文](https://www.cgr.mlit.go.jp/yasaka/ikimono/organism2018/e0003.htm)|
|実在|[モリアオガエル](../../assets/forest/characters/forest-tree-frog.webp)|指先の形は拡大推奨。泡巣は別絵|[モリアオガエル・本文](https://www.nies.go.jp/biodiversity/invasive/DB/detail/40110.html)|
|実在|[アカハライモリ](../../assets/forest/characters/newt.webp)|暗色の背と腹側の赤い縁。腹面全体は見えない|[アカハライモリ・検索](https://www.city.himeji.lg.jp/shisei/0000032167.html)|
|実在|[サワガニ](../../assets/forest/characters/freshwater-crab.webp)|脚と岩の色の近さに注意|[サワガニ・本文](https://www.qsr.mlit.go.jp/chikugo/siryo/02-kawa/01_chikugo/teisei/sawagani.html)|
|実在|[カワセミ](../../assets/forest/characters/kingfisher.webp)|嘴と背の青が明瞭。既存の飛び込み差分|[カワセミ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1408.html)|
|実在|[キセキレイ](../../assets/forest/characters/wagtail.webp)|黄と長い尾が明瞭。尾振りが候補|[キセキレイ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1412.html)|
|実在|[ヤマセミ](../../assets/forest/characters/crested-kingfisher.webp)|冠羽とまだら模様が明瞭|[ヤマセミ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1503.html)|
|実在|[カワガラス](../../assets/forest/characters/dipper.webp)|暗色の体。岩との明度差を実機で確認|[カワガラス・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1407.html)|
|実在|[ゲンジボタル](../../assets/forest/action/firefly-day.webp)|赤と黒が明瞭。夜の光量は実機確認|[ゲンジボタル・本文](https://www.city.yokosuka.kanagawa.jp/0880/g_info/l100050815.html)|
|実在|[オニヤンマ](../../assets/forest/characters/dragonfly.webp)|黄黒の腹部。細い翅は低解像度で要確認|[オニヤンマ・本文](https://www.chigamu.jp/chigadabe/detail/9355_4_1071/)|
|実在|[ヤマドリ](../../assets/forest/characters/copper-pheasant.webp)|足元に草を含む。長い尾は構図に注意|[ヤマドリ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1504.html)|
|実在|[ニホンテン](../../assets/forest/characters/marten.webp)|岩を含む切り抜き。空中に浮かないか継続確認|[ニホンテン・本文](https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/f7e2f459d31ba06.html)|
|実在|[オコジョ](../../assets/forest/characters/stoat.webp)|尾先の黒を確認。雪と白い毛の境界に注意|[オコジョ・本文](https://oze-fnd.or.jp/ozb/learning/d65/)|
|実在|[ニホンモモンガ](../../assets/forest/characters/japanese-flying-squirrel.webp)|大きな目と尾。ムササビの滑空絵を流用しない|[ニホンモモンガ・検索](https://www.rinya.maff.go.jp/j/kokuyu_rinya/kakusyu_siryo/pdf/00527_2_h8_006.pdf#page=3)|
|実在|[ホシガラス](../../assets/forest/characters/nutcracker.webp)|白い斑点と足元の岩を確認|[ホシガラス・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1489.html?transfer=mobile_to_pc)|
|実在|[ゴジュウカラ](../../assets/forest/characters/nuthatch.webp)|幹を含む逆さの構図。周囲との接続が候補|[ゴジュウカラ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1522.html)|
|実在|[イヌワシ](../../assets/forest/characters/golden-eagle.webp)|翼と脚が見える。翼角度の同定は保留|[イヌワシ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1383.html)|
|実在|[クマタカ](../../assets/forest/characters/hawk-eagle.webp)|翼の帯。イヌワシとの識別は拡大推奨|[クマタカ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1417.html)|
|実在|[ルリビタキ](../../assets/forest/characters/bluetail.webp)|青と脇の橙。若鳥差分は未追加|[ルリビタキ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1360.html)|
|実在|[コガラ](../../assets/forest/characters/willow-tit.webp)|黒い頭と白い頬。枝端のつながりを要確認|[コガラ・Web](https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1424.html)|
|幻想|[黄金のキツネ](../../assets/forest/characters/golden-fox.webp)|尾の金色に光粒。集中する軌道は改善余地|創作|
|幻想|[星角のシカ](../../assets/forest/characters/star-deer.webp)|角に星。画面比による位置ずれを要確認|創作|
|幻想|[月光のフクロウ](../../assets/forest/characters/moon-owl.webp)|月光を追加。舞い降りる姿勢は保留|創作|
|幻想|[大樹の守り神](../../assets/forest/characters/tree-guardian.webp)|根元に光輪。実在樹木とは区別|創作|
|季節|[新しい命](../../assets/forest/observations/spring-fawn.webp)|背景付き子ジカ。見出しの縮小可読性に注意|[ニホンジカ・本文](https://www.nies.go.jp/biodiversity/invasive/DB/detail/10340.html)|
|季節|[光の舞](../../assets/forest/observations/summer-firefly.webp)|水辺の点光。実際の発光数は表さない|[ゲンジボタル・本文](https://www.city.yokosuka.kanagawa.jp/0880/g_info/l100050815.html)|
|季節|[森の実り](../../assets/forest/observations/autumn-squirrel.webp)|木の実とリス。貯食の全工程は描かない|[ニホンリス・本文](https://noichizoo.or.jp/park/zoo/children-zoo/japanese-squirrel.html)|
|季節|[白銀の出会い](../../assets/forest/observations/winter-stoat.webp)|雪と白毛。尾先の黒は拡大推奨|[オコジョ・本文](https://oze-fnd.or.jp/ozb/learning/d65/)|

## 検証・保留

- ローカル Chromium 143。全48枠の読み込みと閲覧前後の記録不変、子グマの授業獲得・再読込・記念PNG、木立・川辺・幻想の開始停止、軽量・静止・減動、ムササビの動き比べカード生成を確認。新規試験は tests/forest-canopy-browser.py と tests/forest-regression.cjs。JSON往復・成長直前と直後・手動除外も確認。
- 初回は成長手帳を8種とする旧テストで失敗。9種に更新して再試験。記念画像で子グマとアカゲラが重なる例を検出し、幹を避ける位置に親子をまとめて移動。全配置での重なり解消は未保証。最終実行はルートJS 29ファイル構文確認、Node 26本、Python 38本すべて成功。他テーマは既存試験の範囲。
- 未検証は学校Chromebook、教室のマイク・投影、実時間長時間の負荷、実使用中の旧端末データ。未完成は動きの少ない種（キセキレイの尾、ゴジュウカラと幹など）、密集時の前景遮蔽、幻想の降下姿勢・光の軌道。新作の画風、成長時間と条件、演出強度は教師確認待ち。正式完成の判定は保留。
