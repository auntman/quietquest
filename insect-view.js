'use strict';
(()=>{
 const $=id=>document.getElementById(id),lab=InsectTrial,{species,materials}=InsectCandidates;
 const asset=file=>file.startsWith("ladybug")?"assets/insects/"+file+".webp":'assets/insects/trail/'+file+'.webp';
 const background=['flowers','woods','pond','grass','tropics','fantasy'];
 const hints=['モンシロチョウは発見前から見られる見本です。白いはねの模様を探そう。','木の幹と林の床を見比べよう。','左の流れと手前の池は別の環境です。','風を受ける草の高さを見比べよう。','地域ごとの展示を想定した架空の温室です。','架空の昆虫の庭です。実在の昆虫は別の区域に記録します。'];
 const stage=['卵','幼虫','蛹（さなぎ）','成虫'],art=['egg','larva','pupa','white'];
 const fantasy=['黄金のカブト','星翅のチョウ','水晶のホタル','六翅の花守'];
 const specials=['命のはじまり','水辺の光の舞','小さな社会'];
 let s=lab.fresh(crypto.getRandomValues(new Uint32Array(1))[0]),view=0;
 function btn(title,fn){
  const b=document.createElement('button');b.textContent=title;b.onclick=fn;return b;
 }
 function setPicture(img,key,alt){
  img.hidden=!key;
  if(key&&img.getAttribute('src')!==asset(key)){img.src=asset(key);img.alt=alt}
 }
 const tabs=lab.areas.map((name,i)=>{
  const b=btn(name,()=>{view=i;show()});b.append(document.createElement('span'));
  $('areas').append(b);$('route').add(new Option(name,i));return b;
 });
 const stages=stage.map((label,i)=>{
  const b=btn(label,()=>{
   $('stageName').textContent='モンシロチョウの'+label+'（見本）';
   setPicture($('detail'),art[i],label);$('zoom').showModal();
  });
  const pic=new Image();pic.src=asset(art[i]);pic.alt='';b.prepend(pic);$('steps').append(b);return b;
 });
 $('close').onclick=()=>$('zoom').close();
 let focus=-1,previous='';
 const events=['卵','孵化','脱皮','蛹化','羽化','羽化後'];
 const stageNames=['卵','幼虫','幼虫','蛹','成虫','成虫'];
 function transition(pair,step,prior,id,animate){
   const nodes=(step?[prior,step]:[0]).map(k=>{
    if(keyFor(id,k)){
     const pic=new Image();pic.alt='';pic.src=asset(keyFor(id,k));return pic;
    }
    const tag=document.createElement('b');
    tag.textContent=k===2&&step===2?'脱皮後':stageNames[k];return tag;
   });
   pair.dataset.kind=id===22?'pond':id===30?'grass':(id>=10&&id<=16)?'beetle':'base';
   pair.replaceChildren(...nodes);
   pair.className=animate?'event'+step:'';
   if(step===5)return '羽化後　白いはねから褐色へ';
   return events[step]+(step?'　'+stageNames[prior]+' → '+stageNames[step]:'から育成開始');
 }
 const illustrations={
  0:art,
  6:['bee-egg','bee-young','bee-pupa','bee-worker'],
  7:['bumble-egg','bumble-young','bumble-pupa','bumble-worker'],
  9:['clearwing-egg','clearwing-young','clearwing-pupa','clearwing'],
  17:['emperor-egg','emperor-young','emperor-pupa','emperor'],
  18:['spotted-egg','spotted-young','spotted-pupa','spotted'],
  19:['striped-egg','striped-young','striped-pupa','striped'],
  40:['hercules-egg','hercules-young','hercules-pupa','hercules-v2'],
  41:['chiron-egg','chiron-young','chiron-pupa','chiron'],
  42:['rainbow-egg','rainbow-young','rainbow-pupa','rainbow'],
  43:['giraffa-egg','giraffa-young','giraffa-pupa','giraffa'],
  44:['phyllium-egg','phyllium-young',null,'phyllium'],
  45:['orchid-egg','orchid-young',null,'orchid-v2'],
  46:['idea-egg','idea-young','idea-pupa','idea'],
  47:['menelaus-egg','menelaus-young','menelaus-pupa','menelaus'],
  48:['cutter-egg','cutter-young','cutter-pupa','cutter-worker'],
  49:['goliath-egg','goliath-young','goliath-pupa','goliath'],
  31:['acrida-egg','acrida-young',null,'acrida'],
  32:['lata-egg','lata-young',null,'lata-v2'],
  33:['emma-egg','emma-young',null,'emma'],
  34:['bell-egg','bell-young',null,'bell'],
  35:['gamps-egg','gamps-young',null,'gamps'],
  36:['tenodera-egg','tenodera-young',null,'tenodera'],
  37:['hierodula-egg','hierodula-young',null,'hierodula'],
  38:['ant-egg','ant-young','ant-cocoon','ant-worker'],
  39:['mecopoda-egg','mecopoda-young',null,'mecopoda'],
  20:['skimmer-egg','skimmer-young',null,'skimmer'],
  21:['darter-egg','darter-young',null,'darter'],
  23:['goldenring-egg','goldenring-young',null,'goldenring'],
  24:['demoiselle-egg','demoiselle-young',null,'demoiselle'],
  25:['diver-egg','diver-young','diver-pupa','diver'],
  26:['giantbug-egg','giantbug-young',null,'giantbug'],
  27:['strider-egg','strider-young',null,'strider'],
  28:['genji-egg','genji-young','genji-pupa','genji'],
  29:['heike-egg','heike-young','heike-pupa','heike'],
  12:['saw-egg','saw-grub','saw-pupa','saw'],
  13:['miyama-egg','miyama-grub','miyama-pupa','miyama'],
  14:['dorcus-egg','dorcus-grub','dorcus-pupa','dorcus'],
  15:['oily-egg','oily-nymph',null,'oily'],
  16:['dusk-egg','dusk-nymph',null,'dusk'],
  1:['yellow-egg','yellow-larva','yellow-pupa','yellow'],
  2:['xuthus-egg','xuthus-larva','xuthus-pupa','xuthus'],
  3:['machaon-egg','machaon-larva','machaon-pupa','machaon'],
  4:['copper-egg','copper-larva','copper-pupa','copper'],
  5:['fritillary-egg','fritillary-larva','fritillary-pupa','fritillary'],
  8:['gold-eggs','ladybug-larva','ladybug-pupa','ladybug'],
  11:['kokuwa-egg','kokuwa-grub','kokuwa-pupa','kokuwa-adult'],
  10:['kabuto-egg','kabuto-grub','kabuto-pupa','kabuto-fresh','kabuto-adult'],
  22:['anax-egg','anax-nymph',null,'anax-adult'],
  30:['locust-egg','locust-nymph',null,'locust-adult']
 };
 const keyFor=(id,step)=>illustrations[id]?.[[0,1,1,2,3,4][step]];
 const samples={
  8:['','黄色い卵と、孵化した幼虫を比べよう。','幼虫の脚はどこかな？','蛹になると体の形はどう変わるかな？','成虫の丸い背中に注目しよう。幼虫も成虫もアブラムシを食べるよ。'],
  11:['朽ち木の中の卵を探そう。','幼虫は朽ち木を食べて育つよ。','頭の近くの脚を探そう。','朽ち木の中で蛹になるよ。大あごはどこかな？','オスの成虫の例だよ。左右の大あごの内側に注目しよう。'],
  10:['腐葉土の中の卵を拡大した見本だよ。','卵から出た幼虫は、腐葉土などを食べて育つよ。','丸く曲がった幼虫の頭と脚はどこかな？','土の中に作った部屋を蛹室（ようしつ）と呼ぶよ。オスの蛹の角を探そう。','羽化したばかりのオスの例だよ。白いはねに注目しよう。','体が固まった後の成虫と羽化直後の姿を比べよう。成虫は樹液などに集まるよ。'],
  0:['','卵と、卵から出た幼虫の形を比べよう。','脱皮を繰り返して大きくなるよ。','幼虫から蛹へ。体の形と、枝に付いている様子に注目しよう。','蛹から成虫へ。広がったはねにどんな模様が見えるかな？'],
  22:['','水草の中に産みこまれた卵から、幼虫のヤゴが出てくるよ。','水中で育つヤゴ。脚のつき方と、背中の小さなはねのもとに注目しよう。','','ヤゴは水から出て茎などにつかまり、蛹にならずに羽化するよ。成虫はオスの例だよ。'],
  30:['','土の中の卵と、地上で草を食べる幼虫を見比べよう。','長い後ろ脚に注目しよう。脱皮して大きくなると、はねのもとも育つよ。','','蛹を経ずに成虫になるよ。幼虫のときと比べて、はねはどこまで伸びたかな？']
 };
 for(let i=1;i<=5;i++){
  samples[i]=['',InsectLeaves[i][2],'幼虫の体を端から端までたどってみよう。','幼虫と蛹では、体の輪郭がどう変わったかな？','蛹のときには見えなかった部分を探そう。'];
 }
 for(let id=12;id<=16;id++){
  samples[id]=InsectWoodStudy[id];
 }
 for(let id=20;id<30;id++){
  if(id===22)continue;
  samples[id]=[0,1,2,3].map(k=>InsectPond.info(id,k)?.[2]||'');
  samples[id].push(illustrations[id][2]?'蛹と成虫の脚を見比べよう。':'蛹を経ずに羽化するよ。幼虫と成虫の違いを探そう。');
 }
 for(let id=31;id<40;id++){
  samples[id]=[0,1,2,3].map(k=>InsectMeadow.info(id,k)?.[1]||'');
  samples[id].push(id===38?'成虫は働きアリの見本。幼虫と体のくびれを比べよう。':'蛹を経ずに羽化するよ。幼虫と成虫の背中を比べよう。');
 }
 for(let id=40;id<50;id++){
  samples[id]=[0,1,2,3].map(k=>InsectTropical.info(id,k)?.[1]||'');
  samples[id].push(id===48?'働きアリの見本。巣の中の観察もしてみよう。':illustrations[id][2]?'蛹と成虫の形を比べよう。':'蛹を経ずに羽化するよ。幼虫と成虫の違いを探そう。');
 }
 Object.assign(samples,InsectEarly.tasks);
 const groups=[];
 species.forEach(([name],id)=>{
  const zone=Math.floor(id/10);
  if(!groups[zone]){
   const group=document.createElement('optgroup');
   group.label=lab.areas[zone];groups[zone]=group;
  }
  groups[zone].append(new Option(name,id));
 });
 $('sampleSpecies').replaceChildren(...groups);
 $('sampleStart').textContent=$('sampleSpecies').options.length+'種の成長を見比べる';
 function compareStage(){
  const k=+$('compareStage').value;
  setPicture($('rhino'),keyFor(10,k===4?5:k),'カブトムシの'+stageNames[k]);
  setPicture($('stag'),keyFor(11,k),'コクワガタの'+stageNames[k]);
  $('beetleQuestion').textContent=({
   0:'卵のまわりを見よう。腐葉土と朽ち木の違いはどこかな？',
   1:'どちらも体を丸めているね。カブトムシは腐葉土など、コクワガタは朽ち木を食べて育つよ。',
   3:'土の中で蛹になるカブトムシと、朽ち木の中で蛹になるコクワガタ。頭の形はどう違うかな？',
   4:'カブトムシの角と、コクワガタの左右の大あごを探そう。どちらの成虫も樹液に集まるよ。'
  })[k];
 }
 $('compareStage').onchange=compareStage;
 $('tropicFind').onclick=()=>{
  const solo=$('tropicExample').classList.toggle('solo');
  $('tropicFind').textContent=solo?'葉や花と見比べる':'虫だけを見る';
 };
 function sample(step){
  $('beetleCompare').hidden=!['10','11'].includes($('sampleSpecies').value);
  if(!$('beetleCompare').hidden){
   $('compareStage').value=String(step===2?1:Math.min(step,4));
   compareStage();
  }
  const id=+$('sampleSpecies').value;
  const complete=!!illustrations[id][2];
  const prior=step===4&&!complete?2:step-1;
  const early=InsectEarly.tasks[id]&&step<4;
  $('earlyExample').hidden=!early;
  if(early)InsectEarly.show($('earlyExample'),id,step,asset(keyFor(id,step)));
  else $('earlyExample').replaceChildren();
  const tropical=InsectTropical.info(id,step);
  $('tropicFind').hidden=![44,45].includes(id)||step>2;
  $('tropicFind').textContent='虫だけを見る';
  $('tropicExample').hidden=!tropical;
  if(tropical)InsectTropical.show($('tropicExample'),id,step,asset(keyFor(id,step)));
  else $('tropicExample').replaceChildren();
  const meadow=InsectMeadow.info(id,step);
  $('meadowExample').hidden=!meadow;
  if(meadow)InsectMeadow.show($('meadowExample'),id,step,asset(keyFor(id,step)),asset(keyFor(id,0)));
  else $('meadowExample').replaceChildren();
  const pond=InsectPond.info(id,step);
  $('pondExample').hidden=!pond;
  if(pond)InsectPond.show($('pondExample'),id,step,asset(keyFor(id,step)));
  else $('pondExample').replaceChildren();
  const leaf=InsectLeaves[id];
  $('leafExample').hidden=!leaf||step>2;
  if(leaf&&step<=2){
   setPicture($('leafPlant'),'host-'+leaf[0],leaf[1]);
   setPicture($('leafGuest'),keyFor(id,step),'幼虫の見本');
   $('leafName').textContent='食草の例　'+leaf[1]+'（大きさは模式表示）';
  }
  $('sampleHeading').textContent=species[id][0]+'の成長見本';
  $('sampleLabel').textContent=transition($('samplePair'),step,prior,id,true);
  $('sampleHint').textContent=(pond?pond[1]+' ・ ':'')+samples[id][step]+(step===2?'（同じ幼虫の絵を拡大した見本です。）':'');
  $('sampleKind').textContent=complete?'完全変態　卵 → 幼虫 → 蛹 → 成虫':'不完全変態　卵 → 幼虫 → 成虫';
  for(const [i,b] of Array.from($('sampleChoices').children).entries()){
   b.hidden=(!complete&&i===2)||(id!==10&&i===4);
   b.setAttribute('aria-pressed',String(i+1===step));
  }
 }
 function choices(){
  const labels=events.slice(1,+$('sampleSpecies').value===10?6:5);
  $('sampleChoices').replaceChildren(...labels.map((name,i)=>btn(name,()=>sample(i+1))));
  sample(1);
 }
 $('sampleSpecies').onchange=choices;
 $('sampleStart').onclick=()=>{choices();$('sampleDialog').showModal()};
 $('sampleClose').onclick=()=>$('sampleDialog').close();
 const preview=new URLSearchParams(location.search).get('preview');
 if(['staglife','cicadalife'].includes(preview)){
  $('sampleSpecies').value=preview==='staglife'?'12':'15';
  $('sampleStart').click();
 }
 if(['yago','diverlife','striderlife','fireflylife','tagame'].includes(preview)){
  $('sampleSpecies').value=({yago:23,diverlife:25,tagame:26,striderlife:27,fireflylife:28})[preview];
  $('sampleStart').click();
 }
 if(['mantis','broadmantis','grasslife','cricket','antlife'].includes(preview)){
  $('sampleSpecies').value=({mantis:36,broadmantis:37,grasslife:31,cricket:33,antlife:38})[preview];
  $('sampleStart').click();
 }
 if(['tropiclife','leaflife','orchidlife','goldlife','morpholife','cutterlife'].includes(preview)){
  $('sampleSpecies').value=({tropiclife:40,leaflife:44,orchidlife:45,goldlife:46,morpholife:47,cutterlife:48})[preview];
  $('sampleStart').click();
  if(preview==='goldlife')sample(3);
 }
 if(['beelife','bumblelife','clearwinglife','emperorlife','spottedlife','stripedlife'].includes(preview)){
  $('sampleSpecies').value=({beelife:6,bumblelife:7,clearwinglife:9,emperorlife:17,spottedlife:18,stripedlife:19})[preview];
  $('sampleStart').click();
 }
 if(preview==='leaves'){$('sampleSpecies').value='2';choices();$('sampleDialog').showModal()}
 if(['life','anax','locust','kabuto','kokuwa'].includes(preview)){
  $('sampleSpecies').value=preview==='kokuwa'?'11':preview==='kabuto'?'10':preview==='anax'?'22':preview==='locust'?'30':'0';
  $('sampleStart').click();
 }
 const fieldData={
  30:['locust-adult', 'leap', '大跳躍', '前脚と後ろ脚を比べよう。太い部分はどこかな？'],
  31:['acrida', 'bound', '斜め跳び', '頭の先から背中までの線を追い、オンブバッタの見本と比べよう。'],
  32:['lata-v2', 'hop', '小跳躍', 'ショウリョウバッタの見本と比べて、体の幅に注目しよう。'],
  33:['emma', 'dash', '短い駆け足', '頭と胸の色を見比べよう。'],
  34:['bell', 'trill', '細かな振動', '触角は体のどこまで届くかな？'],
  35:['gamps', 'step', '草を登る', '触角と後ろ脚を目でたどろう。どちらが長く見えるかな？'],
  36:['tenodera', 'strike', '待機と踏み込み', '前脚が折れる位置を見よう。'],
  37:['hierodula', 'sway', '揺れと構え', '胸の長さと腹の幅を比べよう。'],
  38:['ant-worker', 'trail', '足早な探索', '働きアリの見本。胸と腹の間のくびれを探そう。'],
  39:['mecopoda', 'rock', '葉のような揺れ', 'はねの中に葉脈に似た線はあるかな？'],
  40:['hercules-v2', 'lift', '角を持ち上げる', '上下の角の長さを比べよう。'],
  41:['chiron', 'pivot', '角を左右へ', '角はどこから伸びているかな？'],
  42:['rainbow', 'turn', '光を受けて旋回', '背中に何色見つかるかな？'],
  43:['giraffa', 'probe', '大あごを先に前進', '大あごの内側の形を追おう。'],
  44:['phyllium', 'drift', '葉揺れ', '脚と腹のふちを見比べよう。'],
  45:['orchid-v2', 'ambush', '静止と素早い前進', '花びらに似た部分を探そう。'],
  46:['idea', 'float', '緩やかな滑空', '白いはねの黒い点をたどろう。'],
  47:['menelaus', 'flash', '羽ばたきと旋回', '青い部分の外側は何色かな？'],
  48:['cutter-worker', 'carry', '運搬経路を歩く', '巣の観察で葉を運ぶ様子も見てみよう。'],
  49:['goliath', 'climb', '力強く登る', '胸のしま模様をたどろう。'],
 };
 for(const i of Object.keys(fieldData))$('fieldType').add(new Option(species[i][0],i));
 function displayField(){
  const i=+$('fieldType').value,[key,move,,task]=fieldData[i];
  $('fieldStage').dataset.move=move;
  const pic=new Image();pic.alt=species[i][0];pic.src=asset(key);pic.className='fieldAdult';
  $('fieldStage').replaceChildren(pic);
  $('fieldTask').textContent=task;
  $('fieldInfo').textContent=InsectCandidates.notes[species[i][0]][1];
  const group=Array.from({length:5},(_,j)=>5*Math.floor(i/5)+j);
  $('fieldStage').dataset.zone=i<40?'grass':'tropics';
  $('fieldHeading').textContent=(i<40?'草原':'熱帯林')+'の成虫 ・ '+species[i][0];
  $('fieldStrip').replaceChildren(...group.map(j=>{
   const b=btn(species[j][0],()=>{$('fieldType').value=j;displayField()});
   const img=new Image();img.src=asset(fieldData[j][0]);img.alt='';b.prepend(img);
   b.setAttribute('aria-pressed',String(i===j));return b;
  }));
  $('fieldPause').hidden=$('still').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 $('fieldType').onchange=displayField;
 $('fieldPause').onclick=()=>{$('fieldPause').textContent=$('fieldStage').classList.toggle('stop')?'動かす':'動きを止める'};
 $('fieldClose').onclick=()=>$('fieldDialog').close();
 $('fieldStart').onclick=()=>{displayField();$('fieldDialog').showModal()};
 $('myField').onclick=()=>{$('fieldType').value=focus;$('fieldStart').click()};
 if(['grass','tropics'].includes(preview)){
  $('fieldType').value=preview==='grass'?31:40;
  $('fieldStart').click();
 }
 const woodData={
  10:['kabuto-adult','climb','樹液へ登る','オスの見本。角の先はどんな形かな？'],
  11:['kokuwa-adult','climb','樹液へ登る','オスの見本。細長い大あごの内側に注目しよう。'],
  12:['saw','climb','樹液へ登る','大きなオスの見本。大あごの曲がり方を比べよう。'],
  13:['miyama','climb','樹液へ登る','オスの見本。頭の後ろの左右にある出っ張りを探そう。'],
  14:['dorcus','climb','樹液へ登る','オスの見本。コクワガタと大あごの太さを比べよう。'],
  15:['oily','rest','幹にとまる','茶色いはねの模様を見よう。幹と似た色はどこかな？'],
  16:['dusk','rest','幹にとまる','アブラゼミと比べて、はねの向こうの見え方はどう違うかな？'],
  17:['emperor','fan','樹液で開閉','オスの見本。はねを広げたときに紫色と白い斑点を探そう。'],
  18:['spotted','probe','幹を歩く','黒い体の白い斑点と、触角のしま模様を探そう。'],
  19:['striped','probe','幹を歩く','ゴマダラカミキリと、体の色や斑点の並び方を比べよう。']
 };
 for(const i of Object.keys(woodData))$('woodType').add(new Option(species[i][0],i));
 function displayWood(){
  const i=+$('woodType').value,[key,move,,task]=woodData[i];
  $('woodStage').dataset.move=move;
  const pic=new Image();pic.alt=species[i][0];pic.src=asset(key);pic.className='woodAdult';
  $('woodStage').replaceChildren(pic);
  $('woodTask').textContent=task;
  $('woodInfo').textContent=InsectCandidates.notes[species[i][0]][1];
  const group=i<=14?[10,11,12,13,14]:i<=16?[15,16]:i===17?[17]:[18,19];
  $('woodStrip').replaceChildren(...group.map(j=>{
   const b=btn(species[j][0],()=>{$('woodType').value=j;displayWood()});
   const img=new Image();img.src=asset(woodData[j][0]);img.alt='';b.prepend(img);
   b.setAttribute('aria-pressed',String(i===j));return b;
  }));
  $('woodPause').hidden=$('still').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
 }
 $('woodType').onchange=displayWood;
 $('woodPause').onclick=()=>{$('woodPause').textContent=$('woodStage').classList.toggle('stop')?'動かす':'動きを止める'};
 $('woodClose').onclick=()=>$('woodDialog').close();
 $('woodStart').onclick=()=>{displayWood();$('woodDialog').showModal()};
 $('myWoods').onclick=()=>{$('woodType').value=focus;$('woodStart').click()};
 if(['woods','cicada','purple','longhorn'].includes(preview)){
  $('woodType').value=({cicada:15,purple:17,longhorn:18})[preview]||12;
  $('woodStart').click();
 }
 const waterData={
  20:['skimmer','空中','短い飛行と休止','成熟したオスの見本。粉をふいて白っぽく見える部分と、黒い腹の先を探そう。'],
  21:['darter','空中','旋回と休止','成熟したオスの見本。赤くなるのは腹だよ。頭や胸と色を比べよう。'],
  22:['anax-adult','空中','巡回','オスの見本。黄緑色の胸から腹のつけ根へ、色がどう変わるかな？'],
  23:['goldenring','空中','広い巡回','緑の大きな目と、黒い腹に並ぶ黄色いしまを探そう。'],
  24:['demoiselle','空中','緩い飛翔','オスの見本。黒い翅と、金属のように緑色に光る体を比べよう。'],
  25:['diver','水中','遊泳と浮上','オールのような後ろあしを探そう。浮かぶとき、水面に近づくのは頭と腹のどちらかな？'],
  26:['giantbug','水中','待ち伏せ','水草のそばでじっと待つ様子を見よう。獲物をつかむ前あしはどこかな？'],
  27:['strider','水面','滑走と波紋','すべって止まるたびに、水面の輪がどう広がるかな？'],
  28:['genji','夜の水辺','発光','光るのは腹の先。赤い胸の黒い模様も見比べよう。この見本は十字形だよ。光の間隔は演出です。'],
  29:['heike','夜の水辺','発光','腹の先の光を追おう。赤い胸に黒い縦すじが見えるかな？ 光の間隔は演出です。']
 };
 for(const id of Object.keys(waterData))$('waterType').add(new Option(species[id][0],id));
 function compareWater(){
  if(!$('waterCompare').open)return;
  const id=+$('waterType').value;
  const group=id<25?[20,21,22,23,24]:id<28?[25,26,27]:[28,29];
  $('waterStrip').replaceChildren(...group.map(i=>{
   const b=btn(species[i][0],()=>{ $('waterType').value=i;waterView() });
   const img=new Image();img.alt='';img.src=asset(waterData[i][0]);b.prepend(img);
   b.setAttribute('aria-pressed',String(id===i));return b;
  }));
 }
 function waterView(){
  const id=+$('waterType').value,[key,band,move,task]=waterData[id],scene=$('waterScene');
  scene.dataset.zone=id<25?'air':id<27?'deep':id===27?'surface':'night';
  scene.dataset.form=key;
  setPicture($('waterPic'),key,species[id][0]);
  $('waterBand').textContent=band+'　'+move;
  $('waterTask').textContent=task;
  $('waterFact').textContent=InsectCandidates.notes[species[id][0]][1];
  $('waterPause').hidden=$('still').checked||matchMedia('(prefers-reduced-motion: reduce)').matches;
  compareWater();
 }
 $('waterCompare').ontoggle=compareWater;
 $('waterType').onchange=waterView;
 matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{
  if($('waterDialog').open)waterView();
 });
 $('waterPause').onclick=()=>{$('waterPause').textContent=$('waterScene').classList.toggle('stop')?'動かす':'動きを止める'};
 $('waterHere').onclick=()=>{
  $('waterType').value=waterData[focus]?focus:22;
  $('waterStart').click();
 };
 $('waterClose').onclick=()=>$('waterDialog').close();
 $('waterStart').onclick=()=>{waterView();$('waterDialog').showModal()};
 $('myWater').onclick=()=>{$('waterType').value=focus;$('waterStart').click()};
 if(['water','fireflies','surface','dive'].includes(preview)){
  $('waterType').value=({fireflies:28,surface:27,dive:25})[preview]||20;
  $('waterStart').click();
 }
 const flowerData=[
  ['white','cosmos','glide','白いはねに黒い模様を探そう。'],
  ['yellow','clover','dip','黄色いはねのふちには、何色が見える？'],
  ['xuthus','cosmos','sail','前ばねのつけ根のしま模様を、キアゲハと比べよう。'],
  ['machaon','cosmos','sail','前ばねのつけ根の黒い部分を、ナミアゲハと比べよう。'],
  ['copper','clover','dip','前ばねと後ろばねで、オレンジ色の場所はどう違う？'],
  ['fritillary','cosmos','glide','メスの例だよ。前ばねの先に白い帯を探そう。'],
  ['bee-worker','cosmos','visit','花に着地するところを見よう。'],
  ['bumble-worker','clover','visit','体をおおう毛に注目しよう。'],
  ['ladybug','aphids','walk','葉の上でアブラムシに近づく様子を追おう。'],
  ['clearwing','cosmos','hover','花の前で空中にとどまるよ。透明なはねを探そう。']
 ];
 flowerData.forEach((_,i)=>$('flowerType').add(new Option(species[i][0],i)));
 function flower(){
  const id=+$('flowerType').value,[bug,plant,move,task]=flowerData[id];
  $('flowerScene').dataset.move=move;
  $('flowerScene').dataset.visitor=id;
  setPicture($('flowerBug'),bug,species[id][0]);
  setPicture($('flowerPlant'),plant,plant==='aphids'?'アブラムシ':plant==='clover'?'シロツメクサ':'コスモス');
  $('flowerTask').textContent=task+(id<6?' 飛ぶ道すじはゲームの演出です。':'');
  $('flowerInfo').textContent=InsectCandidates.notes[species[id][0]][1];
 }
 $('flowerType').onchange=flower;
 $('flowerStart').onclick=()=>{flower();$('flowerDialog').showModal()};
 $('flowerClose').onclick=()=>$('flowerDialog').close();
 $('myFlower').onclick=()=>{$('flowerType').value=focus;$('flowerStart').click()};
 if(preview==='flowers')$('flowerStart').click();
 const rooms={
  ant:['ant-brood','幼虫のそばで、働きアリがどう動くかな？','外から持ち帰った食べ物は仲間の食事に。巣の中では働きアリが幼虫の世話をするよ。'],
  bee:['bee-brood','六角形の部屋の中に、白い幼虫を探そう。','花粉を持ち帰る働きバチと、巣の部屋をのぞいて幼虫に食べ物を与える働きバチがいるよ。'],
  bumble:['bumble-pots','ミツバチの巣と部屋の形を比べよう。','マルハナバチの仲間の巣を参考にした見本だよ。蜜をためるつぼや、子どもを育てる場所があるよ。'],
  cutter:['fungus','葉を運ぶアリと、菌の世話をするアリの大きさを比べよう。','葉を細かくして菌を育てる場所が菌園（きんえん）。小さな働きアリは菌園や子どもの世話をするよ。']
 };
 const nestKinds={
  7:['flowers','bumble','clover','花に近づいて体を傾けるところを見よう。','黒っぽい働きバチの例だよ。花蜜や花粉を集めるとき、体の毛にも花粉がつくよ。'],
  48:['tropics','cutter','shrub','葉を持つのは行きと帰りのどちらかな？','切り取った葉をあごで運ぶよ。巣の中で食べ物になる菌を育てるために使うよ。'],
  38:['grass','ant','shrub','草の根元から巣へ戻る道をたどろう。','女王アリは卵を産み、働きアリは幼虫の世話や食べ物集めをするよ。小さな虫などを巣へ運ぶよ。'],
  6:['flowers','bee','blossom','花の上で止まった後、どこへ戻るかな？','女王バチは卵を産むよ。働きバチには巣の中で幼虫の世話をするものや、外で花蜜や花粉を集めるものがいるよ。']
 };
 // Reuse adult views only. Never substitute an adult for an immature stage.
 for(let i=0;i<species.length;i++){
  const adult=fieldData[i]?.[0]||woodData[i]?.[0]||waterData[i]?.[0]||flowerData[i]?.[0]||(nestKinds[i]&&nestKinds[i][1]+'-worker');
  if(adult&&!illustrations[i])illustrations[i]=[null,null,null,adult];
 }
 function nestRank(f){
  const checks=f.records.reduce((sum,r)=>sum+r.checks.length,0);
  return {checks,level:checks>=4?3:checks>=2?2:1};
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function motion(){
  const locked=reduced.matches||$('still').checked;
  $('nestPause').hidden=locked;
  $('nestPause').textContent=$('nestScene').classList.contains('paused')?'動かす':'動きを止める';
 }
 $('nestPause').onclick=()=>{$('nestScene').classList.toggle('paused');motion()};
 reduced.addEventListener('change',motion);
 function drawNest(id,f){
  const scene=$('nestScene'),[bg,type,food,task,role]=nestKinds[id];
  const {level,checks}=f?nestRank(f):{level:+$('nestLevel').value};
  $('nestTitle').textContent=species[id][0]+'の巣';
  $('nestOptions').hidden=!!f;
  $('nestStatus').textContent=f?'巣の発展 '+level+' / 3　全組の観察 '+checks+'回'+(level<3?'　あと'+(level*2-checks)+'回で発展':''):'見本　発見・育成の記録には入りません';
  const inside=$('nestSide').value==='in';
  const [brood,question,explanation]=rooms[type];
  scene.dataset.kind=type;
  scene.classList.toggle('inside',inside);
  scene.style.backgroundImage=inside?'':'url('+asset(bg)+')';
  const home={bumble:'moss',cutter:'ant'}[type]||type;
  setPicture($('nestHome'),inside?null:home+'-nest','');
  setPicture($('nestFood'),inside?brood:food,'');
  scene.querySelectorAll('.worker,.nurse').forEach(el=>el.remove());
  function insect(job,i){
   const holder=document.createElement('span'),body=new Image();
   holder.className=job;holder.style.setProperty('--slot',i);
   body.alt='';body.src=asset(type+'-worker');
   holder.append(body);
   if(job==='worker'){
    const cargo=document.createElement('i');
    cargo.className='cargo';holder.append(cargo);
   }
   scene.append(holder);
  }
  for(let i=0;i<(inside?1:level);i++)insect('worker',i);
  if(inside)insect('nurse',0);
  $('nestNote').hidden=!f;
  $('nestSave').onclick=null;
  if(f){
   $('nestPrompt').textContent='第'+f.generation+'組・'+stageNames[f.step]+'　'+f.task;
   $('nestProgress').textContent=f.checked?'この段階は記録済みです。':'巣の仕事と、育てている個体の段階を比べよう。';
   $('nestSave').disabled=f.checked;
   $('nestSave').onclick=()=>{
    const current=lab.field(s,id);
    if(id!==focus||!current||current.checked||current.step!==f.step||current.generation!==f.generation)return;
    if(!act([2,id,f.step])){$('nestProgress').textContent=$('last').textContent;return}
    nursery();
    drawNest(id,lab.field(s,id));
   };
  }
  $('nestSide').onchange=()=>drawNest(id,f);
  $('nestTask').textContent=inside?question:task;
  $('nestRole').textContent=inside?explanation:role;
  motion();
 }
 function previewNest(){drawNest(+$('nestType').value,null)}
 $('nestType').onchange=$('nestLevel').onchange=previewNest;
 $('nestSample').onclick=()=>{previewNest();$('nest').showModal()};
 $('myNest').onclick=()=>{drawNest(focus,lab.field(s,focus));$('nest').showModal()};
 $('nestClose').onclick=()=>$('nest').close();
 if(['nest','cutter','bumble'].includes(preview)){
  if(preview!=='nest')$('nestType').value=preview==='cutter'?'48':'7';
  $('nestSample').click();
 }
 function nursery(animate=false){
  $('nursery').hidden=!s.size;
  if(!s.size){focus=-1;previous='';return}
  if(!s.seen[focus])focus=s.last.i;
  const watch=$('watch');
  if(watch.options.length!==s.size){
   watch.replaceChildren(...species.flatMap(([name],i)=>s.seen[i]?[new Option(name,i)]:[]));
  }
  watch.value=focus;
  const f=lab.field(s,focus),unit=f.colony?'組':'世代';
  $('myField').hidden=!fieldData[focus];
  $('myWoods').hidden=!woodData[focus];
  $('myWater').hidden=!waterData[focus];
  $('myFlower').hidden=!flowerData[focus];
  $('myNest').hidden=!nestKinds[focus];
  if(nestKinds[focus])$('myNest').textContent='巣を観察する　発展 '+nestRank(f).level+' / 3';
  const visual=focus===10&&f.age>=3900?5:f.step;
  const key=[focus,f.generation,visual].join('-');
  $('stageCaption').textContent=illustrations[focus]?.[0]?'成長の前後を比べる模式演出':f.adult&&keyFor(focus,4)?(f.colony?'成虫は働く個体の見本':'成虫の見本と前の段階'):'育成段階の比較（文字表示）';
  const steps=f.steps.length===3?[0,1,2,4]:[0,1,2,3,4];
  const prior=steps[Math.max(0,steps.indexOf(f.step)-1)];
  if(previous!==key){
   $('transition').textContent=transition($('stagePair'),visual,visual===5?4:prior,focus,animate);
   $('path157').replaceChildren(...steps.map(k=>{
    const tag=document.createElement('span');tag.textContent=events[k];
    if(k===f.step)tag.setAttribute('aria-current','step');
    return tag;
   }));
   previous=key;
  }
  $('replay').hidden=!f.step;
  $('timing').textContent='第'+f.generation+unit+'　'+f.kind+'　育成 '+Math.floor(f.age/60)+'分'+(f.left?' ／ '+(f.step===1?'脱皮の見本まで '+Math.ceil((1500-f.age)/60):'次の段階まで '+f.left)+'分':'');
  const name=materials[f.material]?.[0];
  $('fieldTitle').textContent=lab.areas[f.zone]+(name?'　／　'+name+(f.placed?'を配置中':f.owned?'を保管中':'は未取得'):'');
  $('fieldNote').textContent=f.context;
  $('placeHere').hidden=!f.owned;
  $('placeHere').textContent=!f.owned?'':f.placed?'この環境を見る':name+'を手動配置';
  $('question').textContent='観察しよう　'+f.task+' '+(InsectEarly.tasks[focus]?.[f.step]||InsectTropical.info(focus,f.step)?.[1]||InsectMeadow.info(focus,f.step)?.[1]||'')+(nestKinds[focus]?'　巣の中：'+rooms[nestKinds[focus][1]][1]:'');
  $('compare').hidden=!f.placed;
  $('compare').textContent=f.placed?'環境と比べよう　'+f.challenge:'';
  $('observeNow').disabled=f.checked;
  $('observeNow').textContent=f.checked?'記録済み':'観察を記録';
  $('breed').hidden=!f.adult;
  $('breed').disabled=!f.ready;
  $('breed').textContent=f.colony?'次の組を育てる':'次の世代を育てる';
  $('condition').textContent=!f.adult?'環境を変えても育成は続きます。':!f.checked?'羽化した成虫の観察を記録しよう。':f.wait?'次の卵まであと'+f.wait+'分':'前の記録を残し、卵から育てられます。';
  $('familyTitle').textContent=species[focus][0]+'　育成・繁殖記録（'+Math.max(0,f.generation-1)+'回引継ぎ）';
  if($('familyTitle').parentNode.open)historyRows();
 }
 function historyRows(){
  const f=lab.field(s,focus);if(!f)return;
  const records=f.records.length?f.records:[{start:s.joined[focus],checks:[]}];
  $('familyList').replaceChildren(...records.map((r,i)=>{
   const li=document.createElement('li');
   li.textContent='第'+(i+1)+(f.colony?'組':'世代')+'　'+Math.floor(r.start/60)+'分に'+(i?'次の卵':'育成開始')+' ／ '+
    (r.checks.map(c=>events[c.step]+' '+Math.floor(c.time/60)+'分'+(c.material===null?'':'（'+materials[c.material][0]+'）')).join('、')||'観察記録なし');
   return li;
  }).reverse());
 }
 $('familyTitle').parentNode.ontoggle=historyRows;
 $('replay').onclick=()=>{previous='';nursery(true)};
 $('watch').onchange=()=>{focus=+$('watch').value;show()};
 $('placeHere').onclick=()=>{
  const f=lab.field(s,focus);
  if(!f||!f.owned)return;
  view=f.zone;
  if(f.placed)show();else place(f.material);
  $('area').scrollIntoView({block:'center'});
 };
 $('observeNow').onclick=()=>{
  const f=lab.field(s,focus);
  if(f&&!f.checked&&act([2,focus,f.step]))nursery();
 };
 $('breed').onclick=()=>{
  const f=lab.field(s,focus);
  if(f?.ready&&confirm('今の育成記録を残して、次の卵を育てますか？')&&act([3,focus,f.generation]))show(true);
 };
 function show(animate=false){
  nursery(animate===true);
  const z=s.zones[view],locked=view>=s.open;
  tabs.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===view));
   b.lastChild.textContent=i<s.open?'Lv.'+s.zones[i].level+'　'+s.zones[i].visits+'回':'未解放・見本';
   $('route').options[i+2].disabled=i>=s.open;
  });
  $('waterHere').hidden=view!==2;
  $('area').textContent=lab.areas[view];
  $('badge').textContent=locked?'景観見本':(s.last?.a===view?'巡回中':'景観見本')+'　Lv.'+z.level;
  $('hint').textContent=hints[view];
  setPicture($('land'),background[view],lab.areas[view]);
  $('insect').hidden=view!==0;
  const white=lab.field(s,0);
  const feeding=view===0&&white?.placed&&white.phase===1;
  $('scene').classList.toggle('feeding',!!feeding);
  setPicture($('insect'),view===0?(feeding?'larva':'white'):null,feeding?'アブラナの上の幼虫':'モンシロチョウの見本');
  if(feeding)$('hint').textContent='アブラナの葉と幼虫の色を見比べよう。';

  const images=lab.scenery,observed=lab.field(s,focus);
  const layers=lab.layers(z,observed?.zone===view?observed.material:null,feeding);
  for(const [n,id] of ['plant','second'].entries()){
   const j=layers[n];setPicture($(id),images[j],materials[j]?.[0]);
  }
  const local=view===2?22:view===3?30:-1;
  const animal=local<0?null:lab.field(s,local);
  const exhibit=$('wildlife');
  const picture=animal&&keyFor(local,animal.step);
  setPicture(exhibit,picture,animal?species[local][0]+'の'+animal.steps[animal.phase]:'');
  if(animal){
   exhibit.dataset.form=picture;
   $('habitatTag').textContent=local===22?['水草の中の卵（断面）','水中のヤゴ','水辺の成虫'][animal.phase]:['土の中の卵（断面）','草地の幼虫','草地の成虫'][animal.phase];
   $('hint').textContent=species[local][0]+'　'+samples[local][animal.step||1];
  }
  $('habitatTag').hidden=!animal;
  $('scene').classList.toggle('underwater',local===22&&animal?.phase===1);
  $('scene').classList.toggle('soil',local===30&&animal?.phase===0);
  const idWood=focus===11||!s.seen[10]?11:10;
  const stag=idWood===11;
  const beetle=view===1&&lab.field(s,idWood);
  const k=beetle?(!stag&&beetle.age>=3900?5:beetle.step):-1;
  const adult=k===(stag?4:5);
  const sap=adult&&z.placed.includes(12);
  const room=$('burrow');
  room.hidden=!beetle;
  room.classList.toggle('wood',stag);
  room.dataset.stage=!beetle?'':adult?(sap?'sap':'rest'):k>=3?'chamber':'earth';
  setPicture($('kabuto'),beetle&&keyFor(idWood,k),beetle?species[idWood][0]+'の'+stageNames[k]:'');
  if(beetle){
   $('habitatTag').hidden=false;
   $('habitatTag').textContent=adult?(sap?'樹液の出る幹':'雑木林の成虫'):stag?'朽ち木の中の'+stageNames[k]:['腐葉土の中の卵','幼虫','脱皮後の幼虫','蛹室の中','羽化直後'][k];
   $('hint').textContent=species[idWood][0]+'　'+samples[idWood][k]+(adult&&!sap?' 「樹液の出る幹」を配置すると、樹液へ向かうよ。':'');
  }
  $('progress').textContent='通常 '+s.total+'回　候補 '+s.size+' / 50種';
  const last=s.last;
  $('last').textContent=last?(last.a===5?'幻想庭園を観察　／　':'')+lab.areas[last.b]+'　'+species[last.i][0]+'（'+species[last.i][1]+'）':'花畑から出発しよう。上の区域を選ぶと景色を見比べられます。';
  if(s.open<6){
   const [n,k,a,lv,g]=lab.requirements[s.open];
   $('next').textContent='次は'+lab.areas[s.open]+'。'+[n+'回',k+'種',a+'区域がLv.'+lv+'以上',g?'観察目標'+g+'件':''].filter(Boolean).join(' ＋ ');
  }else $('next').textContent='全区域を解放。Lv.5の区域 '+s.zones.filter(q=>q.level===5).length+' / 6';
  $('goals').textContent='試算上の観察目標　'+s.goals.map((v,i)=>(v?'達成 ':'未達 ')+['完全変態','不完全変態','訪花','集団行動'][i]).join(' ／ ');
  const {age,phase}=lab.life(s,0);
  stages.forEach((b,i)=>b.setAttribute('aria-current',i===phase?'step':'false'));
  $('age').textContent=phase<0?'見本を選ぶと拡大できます。発見後に別の個体の育成を開始します。':'育成中の個体　'+stage[phase]+'　／　経過 '+Math.floor(age/60)+'分';
  $('matTitle').textContent=lab.areas[view]+'の環境';
  $('placement').textContent=locked?'解放すると素材を集められます。':(z.manual?'手動配置':'自動配置')+'　所持 '+z.owned.length+'個　配置 '+lab.categories(z)+'カテゴリ';
  $('automatic').hidden=!z.manual;
  $('materials').replaceChildren(...z.owned.map(j=>{
   const on=z.placed.includes(j);
   const b=btn(materials[j][0]+' ・ '+(on?'配置中':'保管中'),()=>place(j));
   b.title=lab.leafQuestions[j]||materials[j][1];b.setAttribute('aria-pressed',String(on));return b;
  }));
  $('album').textContent='試験図鑑　通常 '+s.size+' / 50　幻想 '+s.bonus[0].length+' / 4　特別 '+s.bonus[1].length+' / 3　素材 '+new Set(s.zones.flatMap(q=>q.owned)).size+' / 34';
  if($('album').parentNode.open)ledger();
 }
 function ledger(){
  const filter=$('lifeFilter').value,rows=[];
  let visible=0;
  species.forEach(([name,tier,check],i)=>{
   const row=document.createElement('span');
   if(!s.seen[i]){
    if(filter==='すべて'){row.textContent=lab.areas[Math.floor(i/10)]+'　？';rows.push(row)}
    return;
   }
   const {kind,steps,phase,left}=lab.life(s,i);
   if(filter!=='すべて'&&filter!==kind&&!(filter==='成虫になる前'&&left))return;
   const title=document.createElement('strong'),path=document.createElement('small');
   title.textContent=name+'　'+tier+'　'+s.seen[i]+'回';
   path.textContent=kind+'　'+steps.join(' → ');
   row.append(title,path,'育成　'+steps[phase]+(left?'　次の段階まで約'+left+'分':'')+(check?'　'+check:''));
   const [kindNote,hint]=InsectCandidates.notes[name];
   const note=document.createElement('small');
   note.className='fieldNote';note.textContent=kindNote+'　'+hint;
   row.append(note);
   const open=btn('育成を見る',()=>{focus=i;show();$('nursery').scrollIntoView({block:'center'})});
   row.append(open);rows.push(row);visible++;
  });
  $('lifeCount').textContent='発見済みのうち '+visible+'種を表示';
  $('ledger').replaceChildren(...rows);
  $('extras').textContent='幻想・特別の試算　'+(s.bonus.flatMap((list,k)=>list.map(i=>(k?specials:fantasy)[i])).join('、')||'未取得')+'。特別な翅の色は未確認のため保留中です。';
 }
 $('lifeFilter').onchange=ledger;
 $('album').parentNode.ontoggle=()=>{if($('album').parentNode.open)ledger()};
 function act(row){
  try{lab.act(s,row);return true}catch(e){$('last').textContent=e.message;return false}
 }
 function advance(n){
  if(s.total+n>10000||s.log.length+n>12000){$('last').textContent='試験の上限です。記録はJSONで保存できます。';return}
  for(let j=0;j<n;j++)if(!act([0,+$('route').value,+$('help').value]))return;
  view=s.last.a;show(true);
 }
 function place(j){if(act([1,view,j]))show()}
 $('automatic').onclick=()=>{if(confirm('この区域の素材をすべて自動配置に戻しますか？'))place(-1)};
 $('one').onclick=()=>advance(1);$('five').onclick=()=>advance(5);
 $('follow').onclick=()=>{view=s.last?.a??0;show()};
 $('still').onchange=()=>document.body.classList.toggle('still',$('still').checked);
 $('save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify({format:s.log.some(r=>r[0]>=2)?'QQ-insect-trial-2':'QQ-insect-trial-1',seed:s.seed,log:s.log})],{type:'application/json'}));
  link.download='QuietQuest-insect-trial-'+s.total+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 $('load').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const before=s,len=s.log.length;
  try{
   if(file.size>500000)throw Error();
   const next=lab.restore(JSON.parse(await file.text()));
   if(before!==s||len!==s.log.length)throw Error();
   if(len&&!confirm('現在の昆虫の試験記録を読み込んだ内容に切り替えますか？'))return;
   previous='';$('watch').replaceChildren();s=next;view=s.last?.a??0;
   focus=s.log.findLast(row=>row[0]>=2)?.[1]??-1;
   const last=s.log.findLast(row=>row[0]===0);
   $('route').value=last?.[1]??-1;$('help').value=last?.[2]??1;
   show();$('message').textContent='試験記録を復元しました。';
  }catch{$('message').textContent='復元できません。現在の試験記録を維持しました。'}
 };
 show();
})();
