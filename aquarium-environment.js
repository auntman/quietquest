'use strict';
const AquariumEnvironment=(()=>{
  const names={
    "AE01": "川の丸砂礫",
    "AE02": "熱帯水槽の暗色底床",
    "AE03": "白いサンゴ砂風の底砂",
    "AE04": "大海原の砂地",
    "AE05": "淡い細砂",
    "AE06": "丸い川石",
    "AE07": "多孔質の暗色岩",
    "AE08": "サンゴ礁の岩組み",
    "AE09": "平たい石",
    "AE10": "遠景の岩壁",
    "AE11": "川辺の枝流木",
    "AE12": "根張り流木",
    "AE13": "横たわる流木",
    "AE14": "小さな枝流木",
    "AE15": "マツモ",
    "AE16": "セキショウモ",
    "AE17": "アヌビアスの一種",
    "AE18": "ミクロソリウムの一種",
    "AE19": "クリプトコリネの一種",
    "AE20": "エキノドルスの一種",
    "AE21": "コエダミドリイシ",
    "AE22": "キッカサンゴ",
    "AE23": "カブトサンゴ",
    "AE24": "ナガレハナサンゴ",
    "AE25": "ハタゴイソギンチャク",
    "AE26": "センジュイソギンチャク",
    "AE27": "自然光の照明",
    "AE28": "柔らかな展示照明",
    "AE29": "青い海の照明",
    "AE30": "多彩な展示照明",
    "AE31": "深い青の背景",
    "AE32": "暗色の無地背景",
    "AE33": "星砂",
    "AE34": "月光岩",
    "AE35": "虹色の光幕",
    "AE36": "星雲珊瑚"
};
  const milestones={AE08:['reef',3],AE04:['ocean',2],AE10:['ocean',3],AE30:['jelly',4]};
  const areas={reef:'サンゴ礁',ocean:'大海原',jelly:'クラゲ'};
  const blank=()=>({earned:{},hidden:{}});
  function validate(m){
    if(m===undefined)return;
    const map=x=>x&&typeof x==='object'&&!Array.isArray(x);
    if(!map(m)||!map(m.earned)||!map(m.hidden)||
      Object.entries(m.earned).some(([id,t])=>!Object.hasOwn(milestones,id)||!Number.isSafeInteger(t)||t<=0||t>=8640000000000000)||
      Object.entries(m.hidden).some(([id,b])=>!Object.hasOwn(m.earned,id)||typeof b!=='boolean'))
      throw Error('海水の環境記録が不正です');
  }
  function award(w,area,rank,now=Date.now()){
    const added=[];
    for(const [id,[zone,level]] of Object.entries(milestones)){
      if(area!==zone||rank<level||w.marine1?.earned[id])continue;
      (w.marine1??=blank()).earned[id]=now;
      added.push(names[id]);
    }
    return added.join('・');
  }
  function collect(w){
    const result={};
    const sources=[['淡水系',w.habitat1?.owned],['サンゴ礁',w.reefDecor1],['大海原',w.oceanDecor1],
      ['クラゲ',w.jellyDecor1],['幻想',w.fantasy1?.decor],['',w.marine1?.earned]];
    for(const [label,rows] of sources){
      for(const [id,t] of Object.entries(rows||{})){
        if(!Object.hasOwn(names,id))continue;
        const item=result[id]??={first:t,places:[]};
        item.first=Math.min(item.first,t);
        item.places.push(label||areas[milestones[id][0]]);
      }
    }
    return result;
  }
  function show(w,report){
    const box=$('environmentBook'),controls=$('marineSettings');
    const items=collect(w),m=w.marine1||blank();
    const signature=JSON.stringify([items,m.hidden,!!run,run?.freshTank,report.total>=28]);
    if(box.dataset.signature===signature)return;
    box.dataset.signature=signature;
    controls.hidden=report.total<28;
    controls.disabled=!!run&&!run.freshTank;
    controls.replaceChildren();
    const heading=document.createElement('legend');
    heading.textContent='海水の発展素材を表示';
    controls.append(heading);
    for(const [id,[zone,level]] of Object.entries(milestones)){
      const label=document.createElement('label'),input=document.createElement('input');
      input.type='checkbox';input.id='place'+id;
      input.disabled=!m.earned[id];input.checked=!!m.earned[id]&&!m.hidden[id];
      input.onchange=()=>{
        const world=run?.world||p.worlds.aquarium;
        if((run&&!run.freshTank)||!world?.marine1?.earned[id])return;
        world.marine1.hidden[id]=!input.checked;
        p.worlds.aquarium=structuredClone(world);
        persist(true);
        FreshTank.show(world.freshTank1,world.tropical1,world);
        if(run)draw(true);
      };
      label.append(input,areas[zone]+' Lv.'+level+'　'+names[id]);
      controls.append(label);
    }
    controls.append('各水槽で条件達成後の自動発見時に記録します。岩組みを外すと、その上のサンゴも非表示になります。');
    function list(){
      const filter=$('environmentFilter').value;
      box.replaceChildren();
      for(const [id,title] of Object.entries(names)){
        const item=items[id],pending=id>='AE21'&&id<='AE26';
        if(filter==='owned'&&!item||filter==='missing'&&(item||pending)||filter==='pending'&&!pending)continue;
        const row=document.createElement('p');
        const stage=milestones[id];
        row.textContent=id+'　'+title+'　'+(item?item.places.join('・')+'　初回 '+new Date(item.first).toLocaleString('ja-JP'):
          pending?'適合確認中・獲得対象外':stage?areas[stage[0]]+' Lv.'+stage[1]+'　未獲得':'未獲得');
        box.append(row);
      }
      if(!box.childElementCount)box.textContent='該当する素材はありません。';
    }
    const fantasy=Object.keys(items).filter(id=>id>='AE33').length;
    $('environmentCount').textContent='環境素材図鑑　'+Object.keys(items).length+' / 36　通常 '+(Object.keys(items).length-fantasy)+'/32・幻想 '+fantasy+'/4';
    $('environmentFilter').onchange=list;
    list();
  }
  return {award,validate,collect,show};
})();
