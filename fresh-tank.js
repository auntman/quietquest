'use strict';
// Isolated freshwater pilot. No writes to the legacy collection or trial journal.
const FreshTank=(()=>{
  const species=['medaka','oikawa','kawamutsu','tamoroko','dojo','ayu'];
  const names=['ミナミメダカ','オイカワ','カワムツ','タモロコ','ドジョウ','アユ'];
  const tier=i=>i<4?0:i-3;
  const labels=['卵','稚魚','成魚'];
  const empty=()=>({miss:0,rows:{}});
  const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
  const time=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;
  function check(t){
    if(t===undefined)return;
    if(!t||!valid(t.miss)||!t.rows||typeof t.rows!=='object'||Array.isArray(t.rows)||
       Object.entries(t.rows).some(([id,r])=>!species.includes(id)||!r||!valid(r.auto)||!valid(r.manual)||
       !(r.auto+r.manual)||!time(r.last)||!Number.isFinite(r.age)||r.age<0||r.age>5400||
       !Array.isArray(r.steps)||r.steps.length!==(id==='ayu'?1:1+Number(r.age>=1800)+Number(r.age>=5400))||
       !r.steps.every(time)))throw Error('淡水水槽の記録が不正です');
  }
  function pick(t,mode,random=Math.random){
    const rescue=t.miss>=20&&mode!=='off';
    const bonus=mode==='gradual'?Math.min(1,t.miss/20):0;
    const weights=[55*(1-bonus),25*(1-bonus),15+80*bonus];
    const n=random()*95;
    const rarity=rescue?2:n<weights[0]?0:n<weights[0]+weights[1]?1:2;
    const candidates=species.filter((id,i)=>tier(i)===rarity);
    const weight=id=>Object.hasOwn(t.rows,id)?1:4;
    let x=random()*candidates.reduce((sum,id)=>sum+weight(id),0);
    return candidates.find(id=>(x-=weight(id))<0)||candidates.at(-1);
  }
  const trop={betta:'ベタ・スプレンデンス',angel:"エンゼルフィッシュ",neon:'ネオンテトラ',cardinal:'カージナルテトラ',cory:'コリドラス・パレアトゥス',guppy:'グッピー'};
  const phases=['仔魚','若魚','成魚'];
  const zoneIds=z=>z==='betta'?['betta']:z==='angel'?['angel']:z==='cory'?['cory']:z==='guppy'?['guppy']:['neon','cardinal'];
  // Records from 0.8.131 represent adults with no earlier growth dates.
  const developing=(id,r)=>id==='guppy'||r.fromEgg===true;
  const phase=(id,r)=>developing(id,r)?r.steps.length-1:2;
  function checkTropical(rows){
    if(rows===undefined)return;
    if(!rows||typeof rows!=='object'||Array.isArray(rows)||Object.entries(rows).some(([id,r])=>
      !Object.hasOwn(trop,id)||!r||!valid(r.auto)||!valid(r.manual)||!(r.auto+r.manual)||!time(r.last)||
      !Number.isFinite(r.age)||r.age<0||r.age>5400||(id==='betta'&&r.age!==0)||!Array.isArray(r.steps)||
      (['angel','cory'].includes(id)&&r.fromEgg!==true)||(r.fromEgg!==undefined&&(id==='guppy'||id==='betta'||r.fromEgg!==true))||
      r.steps.length!==(developing(id,r)?1+Number(r.age>=1800)+Number(r.age>=5400):1)||!r.steps.every(time)))
      throw Error('熱帯淡水の記録が不正です');
  }
  function zone(w){
    return progress(w.freshTank1?.rows||{}).count>=12?$('tankZone').value:'fresh';
  }
  function zoneControls(status,rows={}){
    const picker=$('tankZone');
    const locked=status.count<12;
    for(const option of picker.options)if(option.value!=='fresh')option.disabled=locked;
    if(locked)picker.value='fresh';
    picker.disabled=!!run&&!run.freshTank;
    $('zoneHint').textContent=locked?'日本の淡水であと'+(12-status.count)+'回自動発見すると熱帯淡水を選べます。':'熱帯淡水を選べます。新しいテトラ・コリドラス・エンゼルフィッシュは卵、グッピーは仔魚、ベタは成魚から観察します。';
    picker.onchange=()=>{
      if(!run?.freshTank)return;
      run.zone=zone(run.world);
      run.discovery=null;run.feedElapsed=0;run.fedAt=undefined;
      $('feedNote').textContent='';
      options();draw(true);
    };
    const book=$('tropicalBook');
    const sign=JSON.stringify(Object.entries(rows).map(([id,r])=>[id,r.steps.length,r.auto,r.manual,r.last]));
    if(book.dataset.key===sign)return;
    book.dataset.key=sign;
    book.replaceChildren('熱帯淡水　'+Object.keys(rows).length+' / 6種（先行）');
    for(const [id,row] of Object.entries(rows)){
      const a=document.createElement('a');
      const n=phase(id,row);
      a.href='./aquarium-fresh.html?tropical=1&fish='+id+'&level='+n;
      a.target='_blank';a.rel='noopener';
      a.textContent=trop[id]+'・'+(id==='guppy'?phases:labels)[n]+'（自動'+row.auto+'／手動'+row.manual+'）';
      const line=document.createElement('div');
      line.append(a,document.createElement('br'),'初回 '+new Date(row.steps[0]).toLocaleString('ja-JP')+' ／ 最終 '+new Date(row.last).toLocaleString('ja-JP'));
      book.append(line);
    }
  }
  function options(){
    if(run.zone!=='fresh'){
      $('specific').replaceChildren(...zoneIds(run.zone).map(id=>new Option(trop[id],id)));
      return;
    }
    $('specific').replaceChildren(...species.map((id,i)=>new Option(names[i],id)));
  }
  function level(id,r){return id==='ayu'?2:r.steps.length-1}
  function awardFish(r,manual,chosen){
    if(r.zone!=='fresh'){
      const pool=zoneIds(r.zone);
      const rows=r.world.tropical1??={};
      const weighted=pool.flatMap(id=>Array(rows[id]?1:4).fill(id));
      const id=manual&&chosen?chosen:weighted[Math.floor(Math.random()*weighted.length)];
      if(!pool.includes(id))return false;
      const now=Date.now();
      const row=rows[id]??={...(['guppy','betta'].includes(id)?{}:{fromEgg:true}),steps:[now],age:0,auto:0,manual:0};
      const first=!(row.auto+row.manual);
      row[manual?'manual':'auto']++;row.last=now;
      finish(r,manual,id,trop[id],['angel','cory','betta'].includes(id)?1:0,first);
      return true;
    }
    const t=r.world.freshTank1??=empty();
    const id=manual&&chosen?chosen:pick(t,manual?'off':$('freshRescue').value);
    const i=species.indexOf(id);
    if(i<0)return false;
    const now=Date.now();
    const row=t.rows[id]??={steps:[now],age:0,auto:0,manual:0};
    const first=!row.auto&&!row.manual;
    row[manual?'manual':'auto']++;
    row.last=now;
    if(!manual)t.miss=tier(i)===2?0:t.miss+1;
    finish(r,manual,id,names[i],tier(i),first);
    return true;
  }
  function finish(r,manual,id,name,rarity,first){
    r[manual?'manual':'auto']++;
    r.recent.unshift({name,emoji:'',rarity,rarityLabel:['N','UC','R'][rarity],manual});
    r.recent.length=Math.min(5,r.recent.length);
    r.discovery={text:name+(first?' を発見！':' を再発見！'),until:performance.now()+4200,serial:'fresh-'+id};
    p.worlds.aquarium=structuredClone(r.world);
    persist(true);
    show(r.world.freshTank1,r.world.tropical1);
    return true;
  }
  function feed(r,blocked){
    if(!r?.freshTank||r.paused||r.off||r.test||blocked)return '活動中に使えます。';
    const eligible=r.zone!=='fresh'?zoneIds(r.zone).some(id=>{
      const row=r.world.tropical1?.[id];
      return row&&(id==='guppy'||phase(id,row)>0);
    }):Object.entries(r.world.freshTank1?.rows||{}).some(([id,row])=>id!=='ayu'&&row.steps.length>1);
    if(!eligible)return '餌を食べる稚魚・成魚が育つと使えます。';
    const now=performance.now();
    if(now-(r.fedAt??-Infinity)<12000)return '少し待ってから使えます。';
    r.fedAt=now;
    r.feedNumber=(r.feedNumber||0)+1;
    return '餌をあげました。';
  }
  function grow(r,seconds){
    const t=r.world.freshTank1;
    if(!t||!(seconds>0)||r.paused||r.off||r.test)return;
    r.feedElapsed=(r.feedElapsed||0)+seconds;
    if(r.feedElapsed>=300){r.feedElapsed%=300;feed(r,false)}
    if(r.zone!=='fresh'){
      for(const id of zoneIds(r.zone)){
        const row=r.world.tropical1?.[id];
        if(!row||!developing(id,row)||row.age>=5400)continue;
        row.age=Math.min(5400,row.age+seconds);
        while(row.steps.length<3&&row.age>=(row.steps.length===1?1800:5400)){
          row.steps.push(Date.now());
          const label=(id==='guppy'?phases:labels)[phase(id,row)];
          r.discovery={text:trop[id]+'が'+label+'に成長！',until:performance.now()+4200,serial:'growth-'+id+'-'+row.steps.length};
          show(t,r.world.tropical1);
        }
      }
      return;
    }
    for(const [id,row] of Object.entries(t.rows)){
      if(id==='ayu'||row.age>=5400)continue;
      row.age=Math.min(5400,row.age+seconds);
      while(row.steps.length<3&&row.age>=(row.steps.length===1?1800:5400)){
        row.steps.push(Date.now());
        r.discovery={text:names[species.indexOf(id)]+'が'+labels[level(id,row)]+'に成長！',until:performance.now()+4200,serial:'growth-'+id};
        show(r.world.freshTank1,r.world.tropical1);
      }
    }
  }
  // Derived from successful automatic encounters only, including older records.
  function progress(rows){
    const auto=Object.values(rows).filter(row=>row.auto>0);
    const count=auto.reduce((n,row)=>n+row.auto,0);
    const goals=[[2,1],[5,3],[9,4],[13,5]];
    const index=goals.filter(([n,k])=>count>=n&&auto.length>=k).length;
    const next=goals[index];
    const rewards=['水草の茂み','川石','水中の光','泡の柱'];
    return {rank:index+1,count,kinds:auto.length,items:rewards.slice(0,index),
      next:next?'次は「'+rewards[index]+'」　自動発見 '+next[0]+'回・'+next[1]+'種':'水槽の発展目標を達成'};
  }
  function show(t,other){
    zoneControls(progress(t?.rows||{}),other);
    const box=$('freshTankBook');
    const rows=t?.rows||{};
    const key=Object.entries(rows).map(([id,r])=>id+'/'+r.steps.length+'/'+r.auto+'/'+r.manual).join(',');
    if(box.dataset.key===key)return;
    box.dataset.key=key;
    box.replaceChildren('淡水水槽　'+Object.keys(rows).length+' / 6種');
    const status=progress(rows);
    const note=document.createElement('p');
    note.textContent='水槽 Lv.'+status.rank+'　自動発見 '+status.count+'回・'+status.kinds+'種 ／ '+status.next;
    box.append(note);
    if(status.items.length)box.append('獲得した景観　'+status.items.join('・'));
    for(const [id,r] of Object.entries(rows)){
      const a=document.createElement('a');
      a.href='./aquarium-fresh.html?fish='+id+'&level='+level(id,r);
      a.target='_blank';a.rel='noopener';
      a.textContent=names[species.indexOf(id)]+'・'+labels[level(id,r)]+'（自動'+r.auto+'／手動'+r.manual+'）';
      const line=document.createElement('div');
      line.append(a,document.createElement('br'),'初回 '+new Date(r.steps[0]).toLocaleString('ja-JP')+' ／ 最終 '+new Date(r.last).toLocaleString('ja-JP'));
      box.append(line);
    }
  }
  function frame(r,hide,active){
    if(r.zone!=='fresh'){
      const rows=zoneIds(r.zone).filter(id=>r.world.tropical1?.[id]).map(id=>[id,r.world.tropical1[id]]);
      return {zone:r.zone,meal:!hide&&performance.now()-r.fedAt<6500?r.feedNumber:0,paused:!active,
        count:rows.reduce((sum,[,row])=>sum+row.auto+row.manual,0),kinds:rows.length,
        levels:hide?{}:Object.fromEntries(rows.map(([id,row])=>[id,id==='guppy'?row.steps.length:phase(id,row)]))};
    }
    const rows=r.world.freshTank1?.rows||{};
    return {meal:!hide&&performance.now()-r.fedAt<6500?r.feedNumber:0,rank:progress(rows).rank,count:Object.values(rows).reduce((sum,row)=>sum+row.auto+row.manual,0),kinds:Object.keys(rows).length,levels:hide?{}:Object.fromEntries(Object.entries(rows).map(([id,row])=>[id,level(id,row)])),paused:!active};
  }
  function render(world,s){
    let f=world.querySelector('.freshViewport');
    if(!s.freshFrame||s.off){f?.remove();return}
    const tropical=!!s.freshFrame.zone;
    if(f&&f.dataset.tropical!==String(tropical)){f.remove();f=null}
    if(!f){

      f=document.createElement('iframe');
      f.className='freshViewport';
      f.title='淡水の水槽';
      f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;background:#07535b';
      f.onload=()=>f.contentDocument?.defaultView?.applyTank?.(f.snapshot);
      f.dataset.tropical=String(tropical);
      f.src='./aquarium-fresh.html?screen=1&v=08135'+(tropical?'&tropical=1':'');
      world.append(f);
    }
    const state={...s.freshFrame,quality:s.motion==='still'?2:s.habitatQuality==='light'?1:s.habitatQuality==='still'?2:0};
    const key=JSON.stringify(state);
    if(f.dataset.key!==key){
      f.dataset.key=key;f.snapshot=state;
      f.contentDocument?.defaultView?.applyTank?.(state);
    }
    world.querySelector('.stageLabel')?.replaceChildren(tropical?(s.freshFrame.zone==='betta'?'熱帯淡水・ベタ':s.freshFrame.zone==='angel'?'熱帯淡水・エンゼルフィッシュ':s.freshFrame.zone==='cory'?'熱帯淡水・コリドラス':s.freshFrame.zone==='guppy'?'熱帯淡水・グッピー':'熱帯淡水・テトラ'):'淡水の水槽 Lv.'+s.freshFrame.rank);
  }
  return {zone,checkTropical,feed,progress,check,pick,options,awardFish,grow,show,frame,render};
})();
