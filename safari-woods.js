'use strict';
// These trial codes do not assign a new species to any existing animal.
const woodsRoute={
 guide:{
  S17:['キリン','giraffe','長い首の下と脚で、模様の大きさはどう変わるかな？','首だけでなく脚も長く、高い木の葉に届きます。','https://animals.sandiegozoo.org/animals/giraffe'],
  S18:['インパラ','trail/S18','角の先から頭まで、指で曲線をたどろう。','この絵はオスです。インパラはオスにだけ角があります。','https://animaldiversity.org/accounts/Aepyceros_melampus/'],
  S19:['サイ','rhino','大きい角と小さい角は、どちらが鼻の先に近いかな？','サイには、角が1本の種類と2本の種類があります。','https://animals.sandiegozoo.org/animals/rhinoceros'],
  S20:['サバンナモンキー','trail/S20','顔のまわりと胸の毛を見比べよう。','危険を感じると声で知らせ、相手に合わせて行動を変えます。','https://www.tennojizoo.jp/picturebook/asia/savannamonkey/'],
  S21:['ホロホロチョウ','trail/S21','小さな白い点を探そう。頭の上には何が見えるかな？','羽にはたくさんの白い点があり、頭にはかぶとのような突起があります。','https://animaldiversity.org/accounts/Numida_meleagris/'],
  S22:['ライラックニシブッポウソウ','trail/S22','胸からおなかまでの色の変化を探そう。','胸はうす紫色、おなかは青緑色で、尾の両側には長い羽があります。','https://www.londonzoo.org/whats-here/animals/lilac-breasted-roller'],
  S23:['ヒョウ','leopard','体の横の黒い模様を見よう。中は何色かな？','花のように黒い斑点が集まった模様が見られます。','https://animaldiversity.org/accounts/Panthera_pardus/'],
  S24:['リカオン','trail/S24','大きな耳としっぽの先を探そう。','体にいろいろな色が混ざった模様があり、その並びは1頭ずつ違います。','https://animaldiversity.org/accounts/Lycaon_pictus/']
 },
 stops:[
  ['木陰の入口','長い首、曲がった角、鼻の上の角を探そう。',16,[['S17',20,24,17],['S18',48,36,15],['S19',77,22,27]]],
  ['枝と地面','木の枝にいる鳥と地面の鳥を見比べよう。',49,[['S20',27,23,17],['S21',59,29,11],['S22',78,48,15]]],
  ['林の奥','輪のような模様と、絵の具を塗ったような模様を探そう。',69,[['S23',24,27,27],['S24',75,23,21]]]
 ],
 clues:[
  ['S22','胸はうす紫色で、おなかは青緑色。枝の上にいたよ。','S21','S20'],
  ['S18','細長くて曲がった角が2本。おしりの横に黒い線があるよ。','S17','S19'],
  ['S24','大きく丸い耳があり、体の模様は白、黒、茶色が入り交じっているよ。','S23','S20'],
  ['S21','羽に小さな白い点がたくさんあるよ。','S22','S23'],
  ['S19','鼻の上に、長さが違う2本の角があるよ。','S17','S18'],
  ['S20','顔のまわりには白い毛。座った姿で、長い尾があるよ。','S24','S21'],
  ['S23','体の横の黒い斑点が花のように集まっているよ。','S24','S17'],
  ['S17','首も脚も長く、背の高い木に届くよ。','S18','S19']
 ]
};
