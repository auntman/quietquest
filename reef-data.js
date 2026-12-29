'use strict';
// Independent exhibits; these catalogue keys never replace the original aquarium-* IDs.
const Reef=(()=>{
  const sources=[
  "https://churaumi.okinawa/fishbook/00000095/",
  "https://churaumi.okinawa/fishbook/00000080/",
  "https://churaumi.okinawa/fishbook/00000094/",
  "https://churaumi.okinawa/sp/fishbook/00000104/",
  "https://churaumi.okinawa/sp/fishbook/00000089/",
  "https://aquarium.co.jp/picturebook/nemateleotris-magnifica.html",
  "https://www.marinepia.or.jp/picturebook/fish/entry-11866.html",
  "https://aquarium.co.jp/picturebook/stenopus-hispidus.html",
  "https://churaumi.okinawa/sp/fishbook/00000454/",
  "https://biodiversity.okinawa/video_pages/reference/himejyako.html"
];
  const list=[
    ['カクレクマノミ',0,'白い帯はいくつ？　イソギンチャクの近くへ戻る様子も見てみよう。'],
    ['デバスズメダイ',0,'群れの向きが変わるとき、隣の魚との距離を見てみよう。'],
    ['ナンヨウハギ',0,'青い体の黒い模様を追って、尾の色も確かめよう。'],
    ['キイロハギ',1,'体が横を向くと、背中からおなかまでどんな形に見える？'],
    ['フエヤッコダイ',1,'細長い口先が岩のどこに近づくかな？'],
    ['ハタタテハゼ',1,'背中の細長いひれと、岩陰に戻る瞬間を探そう。'],
    ['マンジュウイシモチ',2,'体の中央の帯を境に、前と後ろの模様を比べよう。'],
    ['オトヒメエビ',2,'はさみのしま模様と、白い触角の長さに注目しよう。'],
    ['アカシマシラヒゲエビ',0,'背中の白い線を頭から尾までたどれるかな？'],
    ['ヒメジャコ',3,'殻からのぞく外とう膜の色と模様を見てみよう。']
  ];
  const entries=Object.fromEntries(list.map(([name,tier,note],i)=>['AQ'+(21+i),{name,tier,note,source:sources[i]}]));
  const ids=Object.keys(entries);
  const tiers=Object.fromEntries(ids.map(id=>[id,entries[id].tier]));
  const grows=id=>ids.slice(0,6).includes(id);
  const young=(id,row)=>grows(id)&&row?.age<5400;
  const life={
    AE21:['コエダミドリイシ','枝の先と根元で、色の濃さはどう違うかな？','00000037'],
    AE22:['キッカサンゴ','岩の表面に沿うように広がる形に注目しよう。','00000641'],
    AE23:['カブトサンゴ','砂の上にある丸い群体を横から見て、何に似ているか考えよう。','00000035'],
    AE24:['ナガレハナサンゴ','触手の先に、船のいかりに似た形を探そう。','00000045'],
    AE25:['ハタゴイソギンチャク','短い触手が集まったところを、センジュイソギンチャクと比べよう。'],
    AE26:['センジュイソギンチャク','長い触手の先をたどろう。ハタゴイソギンチャクとの違いは？']
  };
  const decor={AE03:'白いサンゴ砂風の底砂',AE27:'自然光の照明',...Object.fromEntries(Object.entries(life).map(([id,row])=>[id,row[0]]))};
  const levels={AE21:4,AE25:5};
  function milestone(w,rank){
    const added=[];
    for(const [id,level] of Object.entries(levels)){
      if(rank<level||w.reefDecor1?.[id])continue;
      (w.reefDecor1??={})[id]=Date.now();
      added.push(decor[id]);
    }
    return added.join('・');
  }
  function bonus(w,random=Math.random){
    const pool=Object.keys(decor).filter(id=>!Object.hasOwn(levels,id)&&!w.reefDecor1?.[id]);
    if(!pool.length||random()>=.15)return '';
    const id=pool[Math.floor(random()*pool.length)];
    (w.reefDecor1??={})[id]=Date.now();
    return decor[id];
  }
  function layout(w){
    const host=w.reefHost1||'auto';
    const selected=host==='auto'?['AE25','AE26'].find(id=>w.reefDecor1?.[id])||'AE26':host;
    return {host:selected,bareRock:!!w.marine1?.hidden.AE08,mirror:w.reefMirror1===true,sand:!!w.reefDecor1?.AE03&&!w.reefBare1,
      natural:!!w.reefDecor1?.AE27&&!w.reefLamp1};
  }
  function validate(w){
    const rows=w.reef1, dates=w.tankDates1;
    const time=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000;
    const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
    const record=r=>r&&typeof r==='object'&&!Array.isArray(r);
    if(![undefined,'auto','none','AE25','AE26'].includes(w.reefHost1)||
       (w.reefHost1?.startsWith('AE')&&!w.reefDecor1?.[w.reefHost1]))throw Error('共生展示の指定が不正です');
    if(['reefMirror1','reefBare1','reefLamp1'].some(k=>w[k]!==undefined&&typeof w[k]!=='boolean')||
      (w.reefDecor1!==undefined&&(!record(w.reefDecor1)||Object.entries(w.reefDecor1).some(([k,v])=>!Object.hasOwn(decor,k)||!time(v)))))
      throw Error('サンゴ礁の環境記録が不正です');
    if(rows!==undefined&&(!record(rows)||Object.entries(rows).some(([k,r])=>
      !ids.includes(k)||!record(r)||!count(r.auto)||!count(r.manual)||r.auto+r.manual===0||!time(r.first)||!time(r.last)||
      (r.age!==undefined&&(!grows(k)||!Number.isFinite(r.age)||r.age<0||r.age>5400))||
      (r.age===5400?!time(r.grownAt):r.grownAt!==undefined)||
      (r.pairAt!==undefined&&(k!=='AQ21'||!time(r.pairAt))))))
      throw Error('サンゴ礁の記録が不正です');
    if(w.ocean1!==undefined&&(!record(w.ocean1)||Object.entries(w.ocean1).some(([id,r])=>
      !Ocean.ids.includes(id)||!record(r)||!count(r.auto)||!count(r.manual)||!r.auto&&!r.manual||
      !time(r.first)||!time(r.last)||
      (r.age!==undefined&&(!Ocean.grows(id)||!Number.isFinite(r.age)||r.age<0||r.age>5400))||
      (r.age===5400?!time(r.grownAt):r.grownAt!==undefined)||
      (id==='AQ36'&&r.age>=1800?!time(r.hatchedAt):r.hatchedAt!==undefined)||
      (r.observedAt!==undefined&&!time(r.observedAt)))))
      throw Error('大海原の記録が不正です');
    if((w.oceanDecor1!==undefined&&(!record(w.oceanDecor1)||Object.entries(w.oceanDecor1).some(([k,v])=>!Object.hasOwn(Ocean.decor,k)||!time(v))))||
      ![undefined,'auto','AE28','AE29','base'].includes(w.oceanLight1)||
      ['oceanRight1','oceanPlain1'].some(k=>w[k]!==undefined&&typeof w[k]!=='boolean'))throw Error('大海原の設定が不正です');
    if((w.jellyDecor1!==undefined&&(!record(w.jellyDecor1)||Object.entries(w.jellyDecor1).some(([k,v])=>!Object.hasOwn(Jelly.decor,k)||!time(v))))||
       ![undefined,'normal','slow','off'].includes(w.jellyFlow1)||
       ![undefined,'auto','base','AE31','AE32'].includes(w.jellyBackdrop1)||
       (w.jellyNoSoft1!==undefined&&typeof w.jellyNoSoft1!=='boolean'))throw Error('クラゲの設定が不正です');
    if(w.jelly1!==undefined&&(!record(w.jelly1)||Object.entries(w.jelly1).some(([id,r])=>
      !Jelly.ids.includes(id)||!record(r)||!count(r.auto)||!count(r.manual)||!r.auto&&!r.manual||!time(r.first)||!time(r.last)||
      (r.observedAt!==undefined&&!time(r.observedAt)))))
      throw Error('クラゲの記録が不正です');
    if(dates!==undefined&&(!record(dates)||Object.entries(dates).some(([k,v])=>!/^((fresh|tropical|reef|ocean|jelly)[2-5]|unlock(12|28|48|72))$/.test(k)||!time(v))))
      throw Error('水槽の発展記録が不正です');
  }
  return {entries,ids,tiers,validate,grows,young,bonus,layout,decor,life,levels,milestone};
})();

const Ocean=(()=>{
  const list=[
    ["マイワシ", 0, "体の横の黒い点を探そう。群れが向きを変えるとき、列はどう動く？", "https://www.tokyo-zoo.net/kasai/encyclopedia/japanese-pilchard/index.html"],
    ["マアジ", 0, "尾の近くの横線に注目。群れの間隔はどう変わるかな？", "https://www.tokyo-zoo.net/kasai/encyclopedia/japanese-jack-mackerel/index.html"],
    ["タカサゴ", 0, "青い体に沿う黄色い線を目で追ってみよう。", "https://churaumi.okinawa/sp/fishbook/00000523/"],
    ["ロウニンアジ", 0, "厚みのある体が大きく向きを変えるところを見よう。", "https://churaumi.okinawa/fishbook/00000525/"],
    ["マダラトビエイ", 1, "白い点のある胸びれと、細く長い尾に注目しよう。", "https://churaumi.okinawa/sp/fishbook/00000514/"],
    ["トラフザメ", 1, "砂の近くでひと休み。体の斑点と長い尾を見てみよう。", "https://churaumi.okinawa/sp/fishbook/00000529/"],
    ["アオウミガメ", 2, "丸みのある頭と前あしの動きをアカウミガメと比べよう。", "https://churaumi.okinawa/fishbook/00000674/"],
    ["アカウミガメ", 2, "大きな頭と赤褐色の甲羅をアオウミガメと比べよう。", "https://churaumi.okinawa/fishbook/00000673/"],
    ["ナンヨウマンタ", 1, "口の両側の頭びれを探そう。胸びれの先はどう動くかな？", "https://www.churaumi.okinawa/fishbook/00000511/"],
    ["ジンベエザメ", 3, "頭から尾まで白い点をたどろう。泳ぐとき、どこがいちばん大きく動くかな？", "https://churaumi.okinawa/fishbook/00000510/"]
  ];
  const entries=Object.fromEntries(list.map(([name,tier,note,source],i)=>['AQ'+(31+i),{name,tier,note,source}]));
  const ids=Object.keys(entries);
  const tiers=Object.fromEntries(ids.map(id=>[id,entries[id].tier]));
  const decor={AE28:'柔らかな展示照明',AE29:'青い海の照明',AE31:'深い青の背景'};
  const grows=id=>id==='AQ36'||id==='AQ40';
  const phase=(id,r)=>!grows(id)||r?.age===undefined||r.age>=5400?'adult':id==='AQ36'&&r.age<1800?'egg':'young';
  const label=(id,stage)=>stage==='egg'?'卵鞘':stage==='young'?(id==='AQ36'?'幼魚':'若魚'):'成魚';
  function task(id,stage){
    if(stage==='egg')return '卵を包む卵鞘（らんしょう）。端の細い糸を探そう。';
    if(stage==='young')return id==='AQ36'?'幼魚の帯模様が、成魚ではどう変わるかな？':'成魚と比べて、白い点の並びや頭の形に注目しよう。';
    return entries[id]?.note||'';
  }
  function bonus(w,random=Math.random,certain=false){
    const pool=Object.keys(decor).filter(k=>!w.oceanDecor1?.[k]);
    if(!pool.length||(!certain&&random()>=.15))return '';
    const key=pool[Math.floor(random()*pool.length)];
    (w.oceanDecor1??={})[key]=Date.now();
    return decor[key];
  }
  function layout(w){
    const choice=w.oceanLight1||'auto',d=w.oceanDecor1||{};
    const light=choice==='auto'?(d.AE29?'AE29':d.AE28?'AE28':'base'):d[choice]?choice:'base';
    return {noSand:!!w.marine1?.hidden.AE04,wall:!!w.marine1?.earned.AE10&&!w.marine1.hidden.AE10,light,deep:!!d.AE31&&!w.oceanPlain1,right:!!w.oceanRight1};
  }
  return {entries,ids,tiers,phase,label,task,grows,decor,bonus,layout};
})();

const Jelly=(()=>{
  const list=[
    ["ミズクラゲ", 0, "傘の中央にある馬てい形の模様を数えよう。", "https://kyoto-aquarium.com/about/animals/mizu-kurage/"],
    ["タコクラゲ", 0, "白い点をたどって、傘の形が変わる瞬間を探そう。", "https://kamo-kurage.jp/shonaikurage/takokurage/"],
    ["アカクラゲ", 0, "赤い筋のある傘と、長い触手が動く順番を比べよう。", "https://kamo-kurage.jp/shonaikurage/akakurage/"],
    ["サカサクラゲ", 0, "底に向いているのは傘と口腕のどちらかな？", "https://aquarium.co.jp/picturebook/cassiopea-ornata.html"],
    ["カミクラゲ", 1, "釣り鐘のような傘のふちをよく見よう。", "https://kamo-kurage.jp/shonaikurage/kamikurage/"],
    ["アマクサクラゲ", 1, "口腕と細い触手の違いを見つけよう。", "https://kamo-kurage.jp/shonaikurage/amakusakurage/"],
    ["ギヤマンクラゲ", 1, "透明な傘の中を通る細い線を探そう。", "https://kamo-kurage.jp/shonaikurage/giyamankurage/"],
    ["オワンクラゲ", 2, "傘の中心からふちへ伸びる管をたどってみよう。", "https://kamo-kurage.jp/shonaikurage/owankurage/"],
    ["ビゼンクラゲ", 2, "厚い傘の下にある太い口腕の形を見よう。", "https://www.marinepia.or.jp/picturebook/invertebrate/entry-11721.html"],
    ["ハナガサクラゲ", 3, "傘のふちの触手に、どんな色が見えるかな？", "https://kamo-kurage.jp/shonaikurage/hanagasakurage/"]
  ];
  const entries=Object.fromEntries(list.map(([name,tier,note,source],i)=>['AQ'+(41+i),{name,tier,note,source}]));
  const ids=Object.keys(entries);
  const tiers=Object.fromEntries(ids.map(id=>[id,entries[id].tier]));
  const decor={AE28:'柔らかな展示照明',AE31:'深い青の背景',AE32:'暗色の無地背景'};
  function bonus(w,random=Math.random,certain=false){
    const pool=Object.keys(decor).filter(k=>!w.jellyDecor1?.[k]);
    if(!pool.length||(!certain&&random()>=.15))return '';
    const key=pool[Math.floor(random()*pool.length)];
    (w.jellyDecor1??={})[key]=Date.now();
    return decor[key];
  }
  function layout(w){
    const d=w.jellyDecor1||{},choice=w.jellyBackdrop1;
    const backdrop=choice==='base'?'base':!choice||choice==='auto'?(d.AE31?'AE31':d.AE32?'AE32':'base'):d[choice]?choice:'base';
    return {noTint:!!w.marine1?.hidden.AE30,backdrop,soft:!!d.AE28&&!w.jellyNoSoft1,flow:w.jellyFlow1||'normal'};
  }
  const life={
    polyp:['ポリプ','ものに付いてくらす時期。口のまわりの触手を探そう。'],
    strobila:['ストロビラ','ポリプにくびれができます。お皿を重ねたような形に注目しよう。'],
    ephyra:['エフィラ','先から離れた小さなクラゲです。星のような形で泳ぎます。'],
    adult:['成体',entries.AQ41.note]
  };
  return {entries,ids,tiers,decor,bonus,layout,life};
})();
