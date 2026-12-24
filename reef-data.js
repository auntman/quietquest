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
  const decor={AE03:'白いサンゴ砂風の底砂',AE27:'自然光の照明'};
  function bonus(w,random=Math.random){
    const pool=Object.keys(decor).filter(id=>!w.reefDecor1?.[id]);
    if(!pool.length||random()>=.15)return '';
    const id=pool[Math.floor(random()*pool.length)];
    (w.reefDecor1??={})[id]=Date.now();
    return decor[id];
  }
  function layout(w){
    return {mirror:w.reefMirror1===true,sand:!!w.reefDecor1?.AE03&&!w.reefBare1,
      natural:!!w.reefDecor1?.AE27&&!w.reefLamp1};
  }
  function validate(w){
    const rows=w.reef1, dates=w.tankDates1;
    const time=n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000;
    const count=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
    const record=r=>r&&typeof r==='object'&&!Array.isArray(r);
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
      !time(r.first)||!time(r.last))))
      throw Error('大海原の記録が不正です');
    if(dates!==undefined&&(!record(dates)||Object.entries(dates).some(([k,v])=>!/^((fresh|tropical|reef|ocean)[2-5]|unlock(12|28|48))$/.test(k)||!time(v))))
      throw Error('水槽の発展記録が不正です');
  }
  return {entries,ids,tiers,validate,grows,young,bonus,layout,decor};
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
  return {entries,ids,tiers};
})();
