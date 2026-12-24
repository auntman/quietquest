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
    if(dates!==undefined&&(!record(dates)||Object.entries(dates).some(([k,v])=>!/^((fresh|tropical|reef)[2-5]|unlock(12|28))$/.test(k)||!time(v))))
      throw Error('水槽の発展記録が不正です');
  }
  return {entries,ids,tiers,validate,grows,young,bonus,layout,decor};
})();
