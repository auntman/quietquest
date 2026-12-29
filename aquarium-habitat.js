'use strict';
const AquariumHabitat=(()=>{
  const slots={bottom:'底砂',stone:'岩',wood:'流木',plant:'水草',light:'照明'};
  const names={fresh:'日本の淡水',tropical:'熱帯淡水'};
  const catalog={
    AE01:['川の丸砂礫','bottom','fresh',2],AE02:['暗色底床','bottom','tropical',2],
    AE05:['淡い細砂','bottom'],AE06:['丸い川石','stone','fresh',3],
    AE07:['多孔質の暗色岩','stone','tropical',3],AE09:['平たい石','stone'],
    AE11:['川辺の枝流木','wood','fresh',4],AE12:['根張り流木','wood','tropical',4],
    AE13:['横たわる流木','wood'],AE14:['小さな枝流木','wood'],
    AE15:['マツモ','plant','fresh',5],AE16:['セキショウモ','plant','fresh'],
    AE17:['アヌビアスの一種','plant','tropical',5],AE18:['ミクロソリウムの一種','plant','tropical'],
    AE19:['クリプトコリネの一種','plant','tropical'],AE20:['エキノドルスの一種','plant','tropical'],
    AE27:['自然光の照明','light'],AE28:['柔らかな展示照明','light']
  };
  const ids=Object.keys(catalog);
  const allowed=(area,id)=>Object.hasOwn(catalog,id)&&(!catalog[id][2]||catalog[id][2]===area);
  const empty=()=>({owned:{},fresh:{},tropical:{}});
  function award(w,area,rank,random=Math.random,now=Date.now()){
    if(!Object.hasOwn(names,area))return '';
    const h=w.habitat1??=empty();
    const pool=ids.filter(id=>allowed(area,id)&&!h.owned[id]);
    const earned=pool.filter(id=>catalog[id][3]<=rank);
    const optional=pool.filter(id=>!catalog[id][3]);
    if(optional.length&&random()<.15)earned.push(optional[Math.floor(random()*optional.length)]);
    for(const id of earned)h.owned[id]=now;
    return earned.map(id=>catalog[id][0]).join('・');
  }
  function validate(h,log){
    if(log!==undefined){
      const valid=(area,slot,value)=>value==='auto'||value==='none'||
        (allowed(area,value)&&catalog[value][1]===slot&&!!h?.owned?.[value]);
      if(!Array.isArray(log)||log.length>10||log.some(e=>!e||typeof e!=='object'||Array.isArray(e)||
         Object.keys(e).length!==5||!Number.isSafeInteger(e.at)||e.at<=0||e.at>=8640000000000000||
         !Object.hasOwn(names,e.area)||!Object.hasOwn(slots,e.slot)||
         ![e.before,e.after].every(v=>typeof v==='string'&&valid(e.area,e.slot,v))||
         e.before===e.after))throw Error('淡水の配置履歴が不正です');
    }
    if(h===undefined)return;
    const dict=x=>x&&typeof x==='object'&&!Array.isArray(x);
    if(!dict(h)||!dict(h.owned)||Object.keys(h).some(k=>!['fresh','tropical','owned'].includes(k))||
      Object.entries(h.owned).some(([id,n])=>!Object.hasOwn(catalog,id)||!Number.isSafeInteger(n)||n<=0||n>=8640000000000000)||
      Object.keys(names).some(area=>!dict(h[area])||Object.entries(h[area]).some(([slot,id])=>
        !Object.hasOwn(slots,slot)||(id!=='none'&&(!allowed(area,id)||!h.owned[id]||catalog[id][1]!==slot)))))
      throw Error('淡水の環境素材または配置が不正です');
  }
  function choices(h,area,slot){
    return ids.filter(id=>allowed(area,id)&&h.owned[id]&&catalog[id][1]===slot)
      .sort((a,b)=>h.owned[a]-h.owned[b]);
  }
  function layout(h,area){
    return Object.fromEntries(Object.keys(slots).map(k=>[k,h[area][k]||choices(h,area,k)[0]||'none']));
  }
  function frame(r){
    const area=r.habitatArea;
    return {zone:'habitat',area,layout:layout(r.world.habitat1||empty(),area),paused:true};
  }
  function panel(w,report){
    const box=$('habitatWindows'),h=w.habitat1||empty();
    const key=JSON.stringify([h,w.habitatLog1,report.total>=12,!!run,run?.freshTank,run?.habitatArea]);
    if(box.dataset.key===key)return;
    box.dataset.key=key;
    box.replaceChildren();
    function current(){return run?.world||p.worlds.aquarium}
    for(const [area,name] of Object.entries(names)){
      if(area==='tropical'&&report.total<12)continue;
      const group=document.createElement('fieldset'),legend=document.createElement('legend');
      group.disabled=run?!run.freshTank:!p.worlds.aquarium;
      const placed=layout(h,area);
      legend.textContent=name+'　配置 '+Object.values(placed).filter(id=>id!=='none').length+' / 5カテゴリ';
      group.append(legend);
      for(const [slot,title] of Object.entries(slots)){
        const label=document.createElement('label'),menu=document.createElement('select');
        menu.id=area+'-'+slot;
        const options=choices(h,area,slot);
        menu.add(new Option('自動'+(options.length?'（'+catalog[options[0]][0]+'）':''),'auto'));
        menu.add(new Option('置かない','none'));
        for(const id of options)menu.add(new Option(catalog[id][0],id));
        menu.value=h[area][slot]||'auto';
        menu.onchange=()=>{
          const target=current();
          if(!target||run&&!run.freshTank)return;
          const state=target.habitat1??=empty();
          const before=state[area][slot]||'auto',after=menu.value;
          if(before===after||!options.includes(after)&&!['auto','none'].includes(after))return;
          target.habitatLog1=[{at:Date.now(),area,slot,before,after},...(target.habitatLog1||[]).slice(0,9)];
          if(menu.value==='auto')delete state[area][slot];
          else state[area][slot]=menu.value;
          p.worlds.aquarium=structuredClone(target);
          persist(true);panel(target,report);
          if(run)draw(true);
        };
        label.append(title,menu);group.append(label);
      }
      const link=document.createElement('a');
      link.href='./habitat.html?'+new URLSearchParams({area,...placed});
      link.target='_blank';link.rel='noopener';link.textContent='配置を見る';
      group.append(link);
      if(run?.freshTank){
        const b=document.createElement('button');
        b.id='project-'+area;
        b.textContent=run.habitatArea===area?'生き物に戻る':'環境を投影';
        b.onclick=()=>{
          if(!run?.freshTank)return;
          run.habitatArea=run.habitatArea===area?null:area;
          panel(run.world,report);draw(true);
        };
        group.append(b);
      }
      box.append(group);
    }
    if(w.habitatLog1?.length){
      const history=document.createElement('details'),heading=document.createElement('summary');
      heading.textContent='淡水・熱帯淡水の配置変更（最新10件）';
      history.id='habitatChanges';history.append(heading);
      const label=id=>id==='auto'?'自動':id==='none'?'置かない':catalog[id][0];
      for(const e of w.habitatLog1){
        const item=document.createElement('p');
        item.textContent=new Date(e.at).toLocaleString('ja-JP')+'　'+names[e.area]+'・'+slots[e.slot]+'　'+label(e.before)+' → '+label(e.after);
        history.append(item);
      }
      box.append(history);
    }
    const list=document.createElement('p');
    list.textContent='淡水の環境図鑑　'+Object.keys(h.owned).length+' / '+ids.length+'種';
    box.append(list);
    for(const id of ids){
      const line=document.createElement('div'),[name,,area,rank]=catalog[id];
      line.textContent=name+'　'+(h.owned[id]?new Date(h.owned[id]).toLocaleString('ja-JP'):(rank?names[area]+' Lv.'+rank:(area?names[area]:'淡水・熱帯淡水')+'の追加抽選'));
      if(catalog[id][1]==='plant'&&h.owned[id]){
        const a=document.createElement('a');
        a.href='./habitat.html?area='+area+'&plant='+id;
        a.target='_blank';a.rel='noopener';a.textContent='　葉を観察';
        line.append(a);
      }
      box.append(line);
    }
  }
  return {award,validate,panel,frame,layout,catalog,allowed};
})();
