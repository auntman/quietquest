'use strict';
// Trial codes from the preparation ledger, independent of safari-* save IDs.
const waterRoute={
 guide:{
  S09:['ゾウ','elephant','水をくむときと、口に運ぶときの鼻の先を比べよう。','鼻で水を吸い上げ、口に入れて飲みます。鼻の奥からそのまま飲むわけではありません。','https://animals.sandiegozoo.org/animals/elephant'],
  S10:['カバ','hippo','水から顔を出したとき、どこが見えているかな？','目や耳、鼻の穴が頭の上の方にあります。体の大部分が水の中でも、周りの様子を確かめられます。','https://animals.sandiegozoo.org/animals/hippo'],
  S11:['ワニ','crocodile','目と鼻の穴を見つけよう。背中の表面はどんな形かな？','ワニの仲間は頭の上の方に目や鼻の穴があります。水面から少しだけ顔を出せます。','https://www.noahsarkzoofarm.co.uk/our-zoo/animals/nile-crocodile/'],
  S12:['アフリカスイギュウ','trail/S12','頭の真ん中から角の先まで、指でたどってみよう。','がっしりした体と重い角をもちます。オスにもメスにも角があります。','https://animaldiversity.org/accounts/Syncerus_caffer/'],
  S13:['ウォーターバック','trail/S13','おしりにある白い模様は、どんな形に見えるかな？','角が生えるのはオスです。この絵ではおしりに輪のような白い模様があります。','https://animaldiversity.org/accounts/Kobus_ellipsiprymnus/'],
  S14:['サンショクウミワシ','trail/S14','頭、胸、おなか、翼の色を見比べよう。','成鳥は頭や胸、尾が白く、体は茶色で翼は黒っぽい色です。','https://www.birdlife.org.za/red-data-book/red-list/african-fish-eagle/'],
  S15:['クラハシコウ','trail/S15','長いくちばしに何色が見えるかな？','くちばしの黄色い部分が、馬の背に乗せる鞍（くら）に似ているのが名前の由来です。','https://www.miyazaki-city-zoo.jp/animals_t/%E3%82%AF%E3%83%A9%E3%83%8F%E3%82%B7%E3%82%B3%E3%82%A6/'],
  S16:['アフリカハゲコウ','trail/S16','くちばしの下、のどにあるものを探そう。','頭の羽毛が少なく、のどには大きな袋があります。','https://speciesstatus.sanbi.org/taxa/detail/3078/']
 },
 details:{
  S14:['頭とくちばし',0,0,.41,.24],
  S15:['くちばし',0,0,.46,.29],
  S16:['のどの袋',.14,.05,.31,.43]
 },
 stops:[
  ['水飲み場','鼻で水をくむ動物と、形の違う角をもつ2種を探そう。',19,[['S12',19,18,22],['S13',43,23,12],['S09',77,18,31]]],
  ['水面の近く','水面に出ている顔を探そう。目と鼻はどこにあるかな？',45,[['S10',26,21,29],['S11',62,29,28],['S15',85,23,11]]],
  ['浅瀬の鳥たち','くちばしと脚の長さを比べてみよう。',67,[['S14',13,19,11],['S15',43,26,14],['S16',73,23,15]]]
 ],
 clues:[
  ['S09','長い鼻で水をくんで口に運ぶよ。','S10','S12'],
  ['S13','この絵では、おしりに白い輪があるよ。','S12','S11'],
  ['S15','長いくちばしの根もとに黄色い鞍のような模様があるよ。','S14','S16'],
  ['S11','細長い尾と、ごつごつした背中が見えるよ。','S09','S10'],
  ['S14','頭から胸まで白い羽で、くちばしの先が下に曲がっているよ。','S16','S15'],
  ['S10','丸く大きな体に短い脚。小さな耳が頭の上にあるよ。','S11','S09'],
  ['S16','頭に羽毛が少なく、のどに大きな袋がある鳥だよ。','S15','S14'],
  ['S12','太い角が左右に広がってから、上向きに曲がっているよ。','S13','S09']
 ]
};
function waterAnimal(b,id){
 if(['S14','S15','S16'].includes(id)&&['route','linked'].includes(params.get('trial'))){
  const head=b.firstElementChild.cloneNode();
  head.className='bird-head';head.alt='';
  b.append(head);
  head.decode().then(()=>b.classList.add('watch-bird'),()=>head.remove());
 }
 if(id==='S09'){
  const pose=new Image();pose.src='assets/safari/trail/drink.webp';pose.className='drink';pose.alt='';
  b.append(pose);
  if(['route','linked'].includes(params.get('trial'))){
   const ring=document.createElement('span');
   ring.className='trunk-ring';
   b.append(ring);
  }
  pose.decode().then(()=>b.classList.add('drinking'),()=>pose.remove());
 }
 if(id==='S10'||id==='S11'||id==='S15'||id==='S16'){
  b.classList.add('wading');
  const below=new Image();below.src=b.firstElementChild.src;below.alt='';below.className='below';b.append(below);
  // Fixed masks leave the waterline in place while both copies rise together.
  if(id==='S10'&&['route','linked'].includes(params.get('trial'))){
   for(const img of [b.firstElementChild,below]){
    const mask=document.createElement('span');
    mask.className=img===below?'submerged':'surface';
    img.replaceWith(mask);mask.append(img);
   }
  }
  const ring=document.createElement('span');ring.className='ripple';b.append(ring);
 }
}
