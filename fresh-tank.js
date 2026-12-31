'use strict';
// Isolated freshwater pilot. No writes to the legacy collection or trial journal.
const FreshTank=(()=>{
  const species=['medaka','oikawa','kawamutsu','tamoroko','dojo','ayu','kinbuna','aburahaya','shima','tenaga'];
  const names=['ミナミメダカ','オイカワ','カワムツ','タモロコ','ドジョウ','アユ','キンブナ','アブラハヤ','シマドジョウ','テナガエビ'];
  const individual=species.slice(6);
  const adultOnly=id=>id==='ayu'||individual.includes(id);
  const tier=i=>[0,0,0,0,1,2,0,1,2,3][i];
  const riverTiers=Object.fromEntries(species.map((id,i)=>[id,tier(i)]));
  const labels=['卵','稚魚','成魚'];
  const empty=()=>({miss:0,rows:{}});
  const valid=n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
  const time=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;
  function check(t){
    if(t===undefined)return;
    if(!t||!valid(t.miss)||!t.rows||typeof t.rows!=='object'||Array.isArray(t.rows)||
       Object.entries(t.rows).some(([id,r])=>!species.includes(id)||!r||!valid(r.auto)||!valid(r.manual)||
       !(r.auto+r.manual)||!time(r.last)||!Number.isFinite(r.age)||r.age<0||r.age>5400||
       !Array.isArray(r.steps)||r.steps.length!==(adultOnly(id)?1:1+Number(r.age>=1800)+Number(r.age>=5400))||
       !r.steps.every(time)))throw Error('淡水水槽の記録が不正です');
  }
  function pick(t,mode,random=Math.random){
    return drawTropical(t.rows,t.miss,mode,random,riverTiers);
  }
  const trop={pristella:'プリステラ',honey:'ハニードワーフグラミー',glass:'トランスルーセントグラスキャットフィッシュ',discus:'ディスカスの一種',betta:'ベタ・スプレンデンス',angel:"エンゼルフィッシュ",neon:'ネオンテトラ',cardinal:'カージナルテトラ',cory:'コリドラス・パレアトゥス',guppy:'グッピー'};
  const phases=['仔魚','若魚','成魚'];
  const tiers={neon:0,cardinal:0,guppy:0,pristella:0,angel:1,betta:1,cory:1,honey:2,glass:2,discus:3};
  const all=Object.keys(tiers);
  const zoneIds=z=>z==='tour'?all:z==='tetra'?['neon','cardinal']:[z];
  const adults=['betta','honey','discus'];
  const eggSpecies=['angel','cory','pristella'];
  const developing=(id,r)=>id==='guppy'||id==='glass'||r.fromEgg===true;
  const phase=(id,r)=>developing(id,r)?r.steps.length-1+Number(id==='glass'):2;
  function exhibit(r){
    if(r.zone!=='tour')return r.zone;
    const rows=r.world.tropical1||{};
    const id=r.latestFish||Object.keys(rows).sort((a,b)=>rows[b].last-rows[a].last)[0];
    return !id||id==='neon'||id==='cardinal'?'tetra':id;
  }
  function drawTropical(rows,miss,mode,random=Math.random,table=tiers){
    const bonus=mode==='gradual'?Math.min(1,miss/20):Number(mode==='fixed'&&miss>=20);
    const roll=random()*100;
    const rarity=roll<55*(1-bonus)?0:roll<80*(1-bonus)?1:roll<95-20*bonus?2:3;
    const pool=Object.keys(table).filter(id=>table[id]===rarity);
    const weight=id=>rows[id]?1:4;
    let x=random()*pool.reduce((sum,id)=>sum+weight(id),0);
    return pool.find(id=>(x-=weight(id))<0)||pool.at(-1);
  }
  function checkTropical(rows){
    if(rows===undefined)return;
    if(!rows||typeof rows!=='object'||Array.isArray(rows)||Object.entries(rows).some(([id,r])=>
      !Object.hasOwn(trop,id)||!r||!valid(r.auto)||!valid(r.manual)||!(r.auto+r.manual)||!time(r.last)||
      !Number.isFinite(r.age)||r.age<0||r.age>5400||(adults.includes(id)&&r.age!==0)||!Array.isArray(r.steps)||
      (eggSpecies.includes(id)&&r.fromEgg!==true)||(r.fromEgg!==undefined&&(!['neon','cardinal',...eggSpecies].includes(id)||r.fromEgg!==true))||
      r.steps.length!==(id==='glass'?1+Number(r.age>=5400):developing(id,r)?1+Number(r.age>=1800)+Number(r.age>=5400):1)||!r.steps.every(time)))
      throw Error('熱帯淡水の記録が不正です');
  }
  const gateFor=z=>z==='jelly'?72:z==='ocean'?48:z==='reef'?28:12;
  function zone(w){
    const selected=$('tankZone').value;
    if(selected==='fantasy')return FantasyTank.status(summary(w),w.fantasy1).open?selected:'fresh';
    return summary(w).total >= gateFor(selected)?selected:'fresh';
  }
  function zoneControls(status,rows={}){
    const picker=$('tankZone');
    const locked=status.count<12;
    for(const option of picker.options)if(option.value!=='fresh')option.disabled=option.value==='fantasy'?!status.open:status.count<gateFor(option.value);
    if(picker.selectedOptions[0]?.disabled)picker.value='fresh';
    picker.disabled=!!run&&!run.freshTank;
    $('zoneHint').textContent=locked?'日本の淡水であと'+(12-status.count)+'回自動発見すると熱帯淡水を選べます。':'全10種抽選では当選した区画を表示し、取得済みの熱帯魚を並行育成します。固定区画は区画内のみで発見・育成します。レア救済は日本の淡水・熱帯全種抽選・サンゴ礁・大海原・クラゲで共有します。';
    picker.onchange=()=>{
      if(!run?.freshTank)return;
      run.reefSpecimen=null;run.habitatArea=null;AquariumHabitat.panel(run.world,summary(run.world));
      run.zone=zone(run.world);run.riverFocus=null;run.lastReef=null;run.lastOcean=null;run.lastJelly=null;run.jellyPhase=null;if($('moonPhase'))$('moonPhase').value='adult';
      run.discovery=null;run.feedElapsed=0;run.fedAt=undefined;
      $('feedNote').textContent='';
      for(const b of document.querySelectorAll('.jellyInspect'))b.hidden=run.zone!=='jelly';
      for(const b of document.querySelectorAll('.oceanInspect'))b.hidden=run.zone!=='ocean';
      for(const b of document.querySelectorAll('.riverInspect'))b.hidden=run.zone!=='fresh';
      for(const b of document.querySelectorAll('.reefInspect'))b.hidden=run.zone!=='reef';
      FantasyTank.panel(run.world,summary(run.world));options();draw(true);
    };
    const book=$('tropicalBook');
    const sign=JSON.stringify(Object.entries(rows).map(([id,r])=>[id,r.steps.length,r.auto,r.manual,r.last]));
    if(book.dataset.key===sign)return;
    book.dataset.key=sign;
    book.replaceChildren('熱帯淡水　'+Object.keys(rows).length+' / '+all.length+'種（試験）');
    const missing=all.filter(id=>!rows[id]);
    if(missing.length){
      const line=document.createElement('div');
      line.textContent='未発見　'+missing.map(id=>trop[id]).join('、');
      book.append(line);
    }
    for(const [id,row] of Object.entries(rows)){
      const a=document.createElement('a');
      const n=phase(id,row);
      a.href='./aquarium-fresh.html?tropical=1&fish='+id+'&level='+n;
      a.target='_blank';a.rel='noopener';
      a.textContent=trop[id]+'・'+(['guppy','glass'].includes(id)?phases:labels)[n]+'（自動'+row.auto+'／手動'+row.manual+'）';
      const line=document.createElement('div');
      line.append(a,document.createElement('br'),'初回 '+new Date(row.steps[0]).toLocaleString('ja-JP')+' ／ 最終 '+new Date(row.last).toLocaleString('ja-JP'));
      book.append(line);
    }
  }
  function options(){
    if(run.zone==='fantasy'){
      $('specific').replaceChildren(new Option('通常水槽におまかせ',''));
      return;
    }
    if(['ocean','jelly'].includes(run.zone)){
      const catalog=run.zone==='jelly'?Jelly:Ocean;
      $('specific').replaceChildren(...catalog.ids.map(id=>new Option(catalog.entries[id].name,id)));
      return;
    }
    if(run.zone==='reef'){
      $('specific').replaceChildren(...Reef.ids.map(id=>new Option(Reef.entries[id].name,id)));
      return;
    }
    if(run.zone!=='fresh'){
      $('specific').replaceChildren(...zoneIds(run.zone).map(id=>new Option(trop[id],id)));
      return;
    }
    $('specific').replaceChildren(...species.map((id,i)=>new Option(names[i],id)));
  }
  function level(id,r){return adultOnly(id)?2:r.steps.length-1}
  function awardFish(r,manual,chosen){
    if(r.zone==='fantasy'){
      const report=summary(r.world);
      if(r.off||r.test||(!manual&&r.paused)||!FantasyTank.status(report,r.world.fantasy1).open)return false;
      r.zone=FantasyTank.target(report,r.world.fantasy1);
      r.fantasyVisit=true;
      try{return awardFish(r,manual,null)}
      finally{r.zone='fantasy';delete r.fantasyVisit}
    }
    if(['reef','ocean','jelly'].includes(r.zone)){
      const catalog=r.zone==='jelly'?Jelly:r.zone==='ocean'?Ocean:Reef;
      if(summary(r.world).total<gateFor(r.zone))return false;
      const t=r.world.freshTank1??=empty();
      r.jellyPhase=null;
      const rows=r.world[r.zone+'1']??={};
      const id=manual&&chosen?chosen:drawTropical(rows,t.miss,manual?'off':$('freshRescue').value,Math.random,catalog.tiers);
      if(!catalog.ids.includes(id))return false;
      const now=Date.now(),first=!rows[id];
      const row=rows[id]??={auto:0,manual:0,first:now,last:now};
      row[manual?'manual':'auto']++;row.last=now;
      if(first&&(Reef.grows(id)||Ocean.grows(id)))row.age=0;
      r[r.zone==='jelly'?'lastJelly':r.zone==='ocean'?'lastOcean':'lastReef']=id;r.fedAt=undefined;
      if(!manual)t.miss=catalog.tiers[id]>=2?0:Math.min(999999999,t.miss+1);
      finish(r,manual,id,catalog.entries[id].name,catalog.tiers[id],first);
      return true;
    }
    if(r.zone!=='fresh'){
      const pool=zoneIds(r.zone);
      const rows=r.world.tropical1??={};
      const t=r.world.freshTank1??=empty();
      const weighted=pool.flatMap(id=>Array(rows[id]?1:4).fill(id));
      const id=manual&&chosen?chosen:r.zone==='tour'?drawTropical(rows,t.miss,manual?'off':$('freshRescue').value):weighted[Math.floor(Math.random()*weighted.length)];
      if(!pool.includes(id))return false;
      const now=Date.now();
      const row=rows[id]??={...(['guppy','glass',...adults].includes(id)?{}:{fromEgg:true}),steps:[now],age:0,auto:0,manual:0};
      const first=!(row.auto+row.manual);
      row[manual?'manual':'auto']++;row.last=now;
      if(r.zone==='tour'){
        r.latestFish=id;
        r.fedAt=undefined;
        if(!manual)t.miss=tiers[id]>=2?0:Math.min(999999999,t.miss+1);
      }
      finish(r,manual,id,trop[id],tiers[id],first);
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
    r.riverFocus=individual.includes(id)?id:null;r.fedAt=undefined;
    if(!manual)t.miss=tier(i)>=2?0:Math.min(999999999,t.miss+1);
    finish(r,manual,id,names[i],tier(i),first);
    return true;
  }
  function finish(r,manual,id,name,rarity,first){
    r[manual?'manual':'auto']++;
    r.recent.unshift({name,emoji:'',rarity,rarityLabel:['N','UC','R','SR'][rarity],manual});
    r.recent.length=Math.min(5,r.recent.length);
    r.discovery={text:name+(first?' を発見！':' を再発見！'),until:performance.now()+4200,serial:'fresh-'+id};
    if(!manual){
      const key=['ocean','jelly','fresh','reef'].includes(r.zone)?r.zone:'tropical';
      const rows=key==='fresh'?r.world.freshTank1.rows:r.world[key+'1'];
      const before=progress({...rows,[id]:{auto:rows[id].auto-1}});
      const report=summary(r.world),after=report[key];
      const stamp=k=>{(r.world.tankDates1??={})[k]??=Date.now()};
      if(after.rank>before.rank){
        stamp(key+after.rank);
        r.discovery.text+='　Lv.'+after.rank+' '+after.items.at(-1);
      }
      if(!r.fantasyVisit&&['reef','ocean','jelly'].includes(key)&&!r.test&&!r.off&&!r.paused){
        const extra=(key==='reef'?Reef:key==='jelly'?Jelly:Ocean).bonus(r.world);
        if(extra)r.discovery.text+='　＋'+extra;
        if(key==='reef'){
          const life=Reef.milestone(r.world,after.rank);
          if(life)r.discovery.text+='　＋'+life;
        }
        const scenery=AquariumEnvironment.award(r.world,key,after.rank);
        if(scenery)r.discovery.text+='　環境：'+scenery;
      }
      if(!r.fantasyVisit&&!r.off&&!r.test&&!r.paused&&['fresh','tropical'].includes(key)){
        const reward=AquariumHabitat.award(r.world,key,after.rank);
        if(reward)r.discovery.text+='　環境：'+reward;
      }
      if(!r.habitatArea)r.discovery.text+=AquariumSpecial.observe(r);
      if(r.fantasyVisit)r.discovery.text+=FantasyTank.visit(r.world,report,r.zone);
      else if(FantasyTank.status(report,r.world.fantasy1).open&&$('tankZone').querySelector('[value="fantasy"]').disabled)
        r.discovery.text+='　幻想水槽を解放！';
      if([12,28,48,72].includes(report.total)){
        stamp('unlock'+report.total);
        r.discovery.text+=report.total===72?'　クラゲを解放！':report.total===48?'　大海原を解放！':report.total===12?'　熱帯淡水を解放！':'　サンゴ礁を解放！';
      }
    }
    if(!manual&&r.freshTank&&!r.test&&!r.paused&&!r.off&&r.mode==='continue'){
      const added=AquariumGoals.mark(r.world,summary(r.world));
      if(added.includes('master'))r.discovery.text+='　水族館が完成しました！';
      if(added.includes('extra'))r.discovery.text+='　水の探究者を達成！';
    }
    r.reefSpecimen=null;r.habitatArea=null;
    if(r.fantasyVisit)r.zone='fantasy';
    p.worlds.aquarium=structuredClone(r.world);
    persist(true);
    show(r.world.freshTank1,r.world.tropical1,r.world);
    return true;
  }
  function feed(r,blocked){
    if(r.zone==='fantasy')return '幻想水槽では光と生き物の動きを観察します。';
    if(!r?.freshTank||r.paused||r.off||r.test||blocked)return '活動中に使えます。';
    if(r.zone==='fresh'&&r.riverFocus)return '個別区画では生き物の動きを観察します。';
    if(r.zone==='jelly')return 'クラゲは拍動を観察する展示です。';
    if(r.zone==='ocean')return '大海原は回遊を観察する展示です。';
    const eligible=r.zone==='reef'?!!reefFocus(r)&&reefFocus(r)!=='AQ30':r.zone!=='fresh'?zoneIds(exhibit(r)).some(id=>{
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
    AquariumGoals.observe(r);
    if(['fantasy','jelly'].includes(r.zone))return;
    if(r.zone==='ocean'){
      const grown=[];
      for(const [id,row] of Object.entries(r.world.ocean1||{})){
        const before=Ocean.phase(id,row);
        if(before==='adult')continue;
        row.age=Math.min(5400,row.age+seconds);
        const stage=Ocean.phase(id,row);
        if(stage===before)continue;
        if(before==='egg')row.hatchedAt=Date.now();
        if(stage==='adult')row.grownAt=Date.now();
        grown.push(Ocean.entries[id].name+'が'+Ocean.label(id,stage)+'に成長！');
      }
      if(grown.length){
        AquariumGoals.event(r,'growth');
        r.discovery={text:grown.join('　'),until:performance.now()+4200,serial:'sea-'+Date.now()};
        show(t,r.world.tropical1,r.world);
      }
      return;
    }
    r.feedElapsed=(r.feedElapsed||0)+seconds;
    if(r.feedElapsed>=300){r.feedElapsed%=300;feed(r,false)}
    if(r.zone==='reef'){
      const rows=r.world.reef1||{},grown=[];
      for(const [id,row] of Object.entries(rows)){
        if(!Reef.young(id,row))continue;
        row.age=Math.min(5400,row.age+seconds);
        if(row.age===5400){
          row.grownAt=Date.now();
          grown.push(Reef.entries[id].name);
        }
      }
      const host=rows.AQ21;
      const pair=host&&!r.reefSpecimen&&Reef.layout(r.world).host!=='none'&&!host.pairAt&&reefFocus(r)==='AQ21'&&progress(rows,'reef').rank>=4;
      if(pair)host.pairAt=Date.now();
      if(grown.length)AquariumGoals.event(r,'growth');
      if(grown.length||pair){
        const text=grown.length>1?'サンゴ礁で'+grown.length+'種が成長！':grown.length?grown[0]+'が成魚に成長！':'イソギンチャクと一緒に観察できるよ';
        r.discovery={text,until:performance.now()+4200,serial:'reef-'+Date.now()};
        show(t,r.world.tropical1,r.world);
      }
      return;
    }
    if(r.zone!=='fresh'){
      const grown=[];
      for(const id of zoneIds(r.zone)){
        const row=r.world.tropical1?.[id];
        if(!row||!developing(id,row)||row.age>=5400)continue;
        row.age=Math.min(5400,row.age+seconds);
        while(phase(id,row)<2&&row.age>=(phase(id,row)===0?1800:5400)){
          row.steps.push(Date.now());
          const label=(['guppy','glass'].includes(id)?phases:labels)[phase(id,row)];
          grown.push(trop[id]+'が'+label+'に成長！');
        }
      }
      if(grown.length){
        AquariumGoals.event(r,'growth');
        r.discovery={text:grown.length===1?grown[0]:'熱帯淡水で'+grown.length+'件の成長！',until:performance.now()+4200,serial:'growth-'+Date.now()};
        show(t,r.world.tropical1,r.world);
      }
      return;
    }
    for(const [id,row] of Object.entries(t.rows)){
      if(adultOnly(id)||row.age>=5400)continue;
      row.age=Math.min(5400,row.age+seconds);
      while(row.steps.length<3&&row.age>=(row.steps.length===1?1800:5400)){
        row.steps.push(Date.now());
        AquariumGoals.event(r,'growth');
        r.discovery={text:names[species.indexOf(id)]+'が'+labels[level(id,row)]+'に成長！',until:performance.now()+4200,serial:'growth-'+id};
        show(r.world.freshTank1,r.world.tropical1,r.world);
      }
    }
  }
  // Derived from successful automatic encounters only, including older records.
  function progress(rows,area){
    const auto=Object.values(rows).filter(row=>row.auto>0);
    const count=auto.reduce((n,row)=>n+row.auto,0);
    const goals=[[2,1],[5,3],[9,4],[13,5]];
    const index=goals.filter(([n,k])=>count>=n&&auto.length>=k).length;
    const next=goals[index];
    const rewards=area==='jelly'?['穏やかな水流','青い照明','多色照明','円形の観覧窓']:area==='ocean'?['白砂の海底','岩棚','海中の光','展望窓']:area==='tropical'?['広葉の水草','岩組み','根張り流木','水中照明']:area==='reef'?['礁岩','枝サンゴ','イソギンチャク','水中照明']:['水草の茂み','川石','水中の光','泡の柱'];
    return {rank:index+1,count,kinds:auto.length,items:rewards.slice(0,index),
      next:next?'次は「'+rewards[index]+'」　自動発見 '+next[0]+'回・'+next[1]+'種':'水槽の発展目標を達成'};
  }
  function summary(w){
    const fresh=progress(w.freshTank1?.rows||{}), tropical=progress(w.tropical1||{},'tropical'),reef=progress(w.reef1||{},'reef');
    const ocean=progress(w.ocean1||{},'ocean');
    const jelly=progress(w.jelly1||{},'jelly');
    return {fresh,tropical,reef,ocean,jelly,total:fresh.count+tropical.count+reef.count+ocean.count+jelly.count};
  }
  function reefFocus(r){
    return r.lastReef||Object.keys(r.world.reef1||{}).sort((a,b)=>r.world.reef1[b].last-r.world.reef1[a].last)[0];
  }
  // Use classroom IDs directly. Reference stages never become discoveries.
  function atlas(w,report){
    const panel=$('tankAtlas');
    if(!panel)return;
    const galleries=[
      ['fresh','日本の淡水',0,'stream',species],
      ['tropical','熱帯淡水',12,'tropical',all],
      ['reef','サンゴ礁',28,'lagoon',Reef.ids,Reef],
      ['ocean','大海原',48,'ocean',Ocean.ids,Ocean],
      ['jelly','クラゲ',72,'AQ41',Jelly.ids,Jelly]
    ];
    const data=[w.freshTank1?.rows,w.tropical1,w.reef1,w.ocean1,w.jelly1].map(rows=>rows||{});
    const key=JSON.stringify([data,Ocean.layout(w),Jelly.layout(w),Reef.layout(w)],(k,v)=>k==='age'?undefined:v);
    if(panel.dataset.key===key)return;
    panel.dataset.key=key;
    const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
    const count=data.reduce((n,rows)=>n+Object.keys(rows).length,0);
    $('tankCount').textContent='館内マップと図鑑　'+count+' / 50種';
    const nav=make('nav',''),list=make('div',''),title=make('h3','');
    nav.setAttribute('aria-label','水槽別に図鑑を表示');
    const filter=make('select','');
    filter.setAttribute('aria-label','発見状況');
    ['すべて','発見済み','未発見'].forEach((s,i)=>filter.add(new Option(s,i)));
    filter.value=panel.dataset.filter||'0';
    panel.replaceChildren(nav,title,filter,list);
    const selected=Number(panel.dataset.area||0);
    function render(i){
      panel.dataset.area=i;
      const [area,name,gate,,ids,book]=galleries[i],rows=data[i],rank=report[area].rank;
      Array.from(nav.children).forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
      title.textContent=name+'　'+(report.total>=gate?report[area].next:'自動発見あと'+(gate-report.total)+'回で解放');
      list.replaceChildren();
      for(const id of ids){
        const row=rows[id];
        if(filter.value==='1'&&!row||filter.value==='2'&&row)continue;
        const item=make('article',''),label=book?book.entries[id].name:i?trop[id]:names[species.indexOf(id)];
        if(!row){
          item.append(make('strong','？　未発見'));list.append(item);continue;
        }
        const a=make('a',label);
        a.target='_blank';a.rel='noopener';
        const stage=Ocean.phase(id,row);
        let text='';
        if(i<2){
          const n=i?phase(id,row):level(id,row);
          a.href='./aquarium-fresh.html?'+new URLSearchParams({fish:id,level:n,rank,...(i?{tropical:1}:{})});
          text=id==='tenaga'?'成体':(['guppy','glass'].includes(id)?phases:labels)[n];
        }else if(i===2){
          const young=Reef.young(id,row);
          a.href='./reef.html?'+new URLSearchParams({fish:id,rank,stage:young?'young':'adult',...Reef.layout(w)});
          if(Reef.grows(id))text=young?'若魚':'成魚';
        }else{
          a.href='./ocean.html?'+new URLSearchParams({fish:id,rank,...(i===4?{jelly:1,...Jelly.layout(w)}:{stage,...Ocean.layout(w)})});
          if(Ocean.grows(id))text=Ocean.label(id,stage);
        }
        const date=v=>v?new Date(v).toLocaleString('ja-JP'):'記録なし';
        item.append(a,make('div',text+'　自動 '+row.auto+' ／ 手動 '+row.manual),
          make('small','初回 '+date(row.first||row.steps?.[0])),make('small','最終 '+date(row.last)));
        if(row.observedAt)item.append(make('small','観察 '+date(row.observedAt)));
        list.append(item);
      }
      if(!list.children.length)list.append(make('p','該当する生き物はいません。'));

    }
    filter.onchange=()=>{panel.dataset.filter=filter.value;render(Number(panel.dataset.area))};
    galleries.forEach(([area,name,gate,art,ids],i)=>{
      const b=make('button',''),img=new Image();
      img.loading='lazy';img.alt='';img.src='assets/aquarium/'+art+'.webp?v=08165';
      b.type='button';b.append(img,make('strong',name),make('small',report.total<gate?'解放 '+gate+'回':'Lv.'+report[area].rank+'　'+Object.keys(data[i]).length+'/'+ids.length));
      b.onclick=()=>render(i);nav.append(b);
    });
    render(selected);
  }
  function show(t,other,w={freshTank1:t,tropical1:other}){
    const report=summary(w),total=report.total;
    zoneControls({count:total,open:FantasyTank.status(report,w.fantasy1).open},other);
    FantasyTank.panel(w,report);
    atlas(w,report);
    AquariumSpecial.show(w);
    AquariumHabitat.panel(w,report);
    AquariumEnvironment.show(w,report);
    AquariumGoals.show(w,report);
    const panel=$('tankReport');
    const settings=$('reefSettings');
    settings.hidden=total<28;
    const select=$('reefHost1');
    select.disabled=!!run&&!run.freshTank;
    for(const o of select.options)o.disabled=o.value.startsWith('AE')&&!w.reefDecor1?.[o.value];
    select.value=w.reefHost1||'auto';
    select.onchange=()=>{
      if(run&&!run.freshTank)return;
      const world=run?.world||p.worlds.aquarium;
      world.reefHost1=select.value;
      p.worlds.aquarium=structuredClone(world);
      persist(true);show(world.freshTank1,world.tropical1,world);
      if(run)draw(true);
    };
    for(const box of settings.querySelectorAll('input')){
      box.checked=!!w[box.id];
      box.disabled=!!run&&!run.freshTank||!!box.dataset.reward&&!w.reefDecor1?.[box.dataset.reward];
      box.onchange=()=>{
        if(run&&!run.freshTank)return;
        const target=run?.world||p.worlds.aquarium;
        target[box.id]=box.checked;
        p.worlds.aquarium=structuredClone(target);
        persist(true);
        show(target.freshTank1,target.tropical1,target);
        if(run)draw(true);
      };
    }
    const sign=JSON.stringify([report,w.marine1,w.tankDates1,w.ocean1,w.jelly1,w.jellyDecor1,w.jellyBackdrop1,w.jellyFlow1,w.jellyNoSoft1,w.oceanDecor1,w.oceanLight1,w.oceanPlain1,w.oceanRight1,w.reef1,w.reefDecor1,Reef.layout(w)]);
    if(panel.dataset.key!==sign){
      panel.dataset.key=sign;
      panel.replaceChildren();
      const line=text=>{const d=document.createElement('p');d.textContent=text;panel.append(d);return d};
      line('水族館の自動発見 '+total+'回　'+(total<12?'熱帯淡水まであと'+(12-total)+'回':total<28?'サンゴ礁まであと'+(28-total)+'回':total<48?'大海原まであと'+(48-total)+'回':total<72?'大海原を解放済み':'クラゲの世界を解放済み'));
      const dates=w.tankDates1||{};
      for(const [area,name,gate] of [['fresh','日本の淡水',0],['tropical','熱帯淡水',12],['reef','サンゴ礁',28],['ocean','大海原',48],['jelly','クラゲ',72]]){
        if(total<gate)continue;
        const p=report[area];
        const date=k=>dates[k]?'（'+new Date(dates[k]).toLocaleDateString('ja-JP')+'）':'';
        line(name+date('unlock'+gate)+' Lv.'+p.rank+'　自動 '+p.count+'回・'+p.kinds+'種　'+p.next);
        if(p.items.length)line(p.items.map((item,i)=>item+date(area+(i+2))).join(' ／ '));
      }
      if(total>=28){
        if(total<72)line('クラゲの世界まで '+total+'/72回');
        for(const [key,title] of Object.entries(Reef.decor)){
          const stamp=w.reefDecor1?.[key];
          const entry=line(title+'　'+(stamp?new Date(stamp).toLocaleString('ja-JP')+' 獲得':'未獲得'));
          if(stamp&&Reef.life[key]){
            const a=document.createElement('a');
            a.href='./reef.html?specimen='+key;a.textContent='　拡大観察';a.target='_blank';a.rel='noopener';
            const b=document.createElement('button');
            b.className='reefInspect';b.dataset.specimen=key;b.textContent='単独展示';
            b.onclick=()=>{
              if(!run?.freshTank||run.zone!=='reef')return;
              run.habitatArea=null;run.reefSpecimen=key;run.discovery=null;draw(true);
            };
            entry.append(a,b);
          }
        }
        line('サンゴ礁　'+Object.keys(w.reef1||{}).length+' / 10枠　発見時はその生き物の区画を表示します。');
      }
      for(const [id,row] of Object.entries(w.reef1||{})){
        const a=document.createElement('a');
        a.textContent=Reef.entries[id].name+'　自動'+row.auto+'／手動'+row.manual;
        const young=Reef.young(id,row);
        if(Reef.grows(id))a.textContent+=young?'　若魚':'　成魚';
        a.href='./reef.html?fish='+id+'&rank='+report.reef.rank+(young?'&stage=young':'')+'&'+new URLSearchParams(Reef.layout(w));
        a.target='_blank';a.rel='noopener';
        const rowLine=line('初回 '+new Date(row.first).toLocaleString('ja-JP')+' ／ 最終 '+new Date(row.last).toLocaleString('ja-JP'));
        if(row.grownAt)rowLine.append(' ／ 成魚 '+new Date(row.grownAt).toLocaleString('ja-JP'));
        if(row.pairAt)rowLine.append(' ／ 共生展示開始 '+new Date(row.pairAt).toLocaleString('ja-JP'));
        rowLine.prepend(a,'　');
        const inspect=document.createElement('button');
        inspect.type='button';inspect.textContent='投影に表示';inspect.className='reefInspect';
        inspect.onclick=()=>{
          if(!run?.freshTank||run.zone!=='reef'||!run.world.reef1?.[id])return;
          run.reefSpecimen=null;run.lastReef=id;run.fedAt=undefined;run.discovery=null;draw(true);
        };
        rowLine.append(' ',inspect);
      }
      const commit=(key,value)=>{
        if(run&&(!run.freshTank||run.test||run.off))return;
        const target=run?.world||p.worlds.aquarium;
        target[key]=value;
        p.worlds.aquarium=structuredClone(target);persist(true);
        show(target.freshTank1,target.tropical1,target);
        if(run)draw(true);
      };
      if(total>=72){
        line('クラゲの環境　自動発見ごとに15％の別枠抽選。学級の観察が3・6・10種に達すると未取得素材を1つ獲得（試験）。');
        const d=w.jellyDecor1||{};
        for(const [id,title] of Object.entries(Jelly.decor))line(title+'　'+(d[id]?new Date(d[id]).toLocaleString('ja-JP'):'未獲得'));
        for(const [key,title,choices] of [
          ['jellyBackdrop1','背景',{auto:'自動',base:'標準',AE31:'深い青',AE32:'暗色無地'}],
          ['jellyFlow1','水流',{normal:'標準',slow:'ゆっくり',off:'なし'}]]){
          const select=document.createElement('select'),label=document.createElement('label');
          select.id=key;
          for(const [value,text] of Object.entries(choices)){
            const option=new Option(text,value);
            option.disabled=value.startsWith('AE')&&!d[value];select.add(option);
          }
          if(w[key])select.value=w[key];
          select.onchange=()=>commit(key,select.value);
          label.append(title,select);panel.append(label);
        }
        const check=document.createElement('input'),label=document.createElement('label');
        check.type='checkbox';check.id='jellyNoSoft1';check.disabled=!d.AE28;check.checked=!!w.jellyNoSoft1;
        check.onchange=()=>commit(check.id,check.checked);
        label.append(check,'柔らかな照明を外す');panel.append(label);
      }
      if(total>=48){
        line('大海原の環境　自動発見時に別枠で15%の抽選。観察済みの種が3・6・10種に達すると未取得の素材を1つ獲得します（試験）。');
        for(const [id,title] of Object.entries(Ocean.decor))line(title+'　'+(w.oceanDecor1?.[id]?new Date(w.oceanDecor1[id]).toLocaleString('ja-JP'):'未獲得'));
        const lights=document.createElement('select');
        lights.setAttribute('aria-label','大海原の照明');lights.id='oceanLight1';
        for(const [k,title] of [['auto','自動'],['base','標準'],['AE28',Ocean.decor.AE28],['AE29',Ocean.decor.AE29]]){
          const o=new Option(title,k);o.disabled=k.startsWith('AE')&&!w.oceanDecor1?.[k];lights.add(o);
        }
        lights.value=w.oceanLight1||'auto';lights.onchange=()=>commit('oceanLight1',lights.value);
        panel.append('照明 ',lights);
        for(const [key,title] of [['oceanRight1','岩棚を右へ（Lv.3以降）'],['oceanPlain1','深い青の背景を外す']]){
          const label=document.createElement('label'),box=document.createElement('input');
          box.type='checkbox';box.id=key;box.checked=!!w[key];box.disabled=key==='oceanPlain1'&&!w.oceanDecor1?.AE31;
          box.onchange=()=>commit(key,box.checked);label.append(box,title);panel.append(label);
        }
      }
      for(const [area,name,catalog,gate] of [['ocean','大海原',Ocean,48],['jelly','クラゲ',Jelly,72]]){
        if(total<gate)continue;
        const rows=w[area+'1']||{},sea=area==='ocean';
        line(name+'　'+Object.keys(rows).length+' / 10枠　'+(sea?'観察済み '+Object.values(rows).filter(r=>r.observedAt).length+'種':'種類ごとに別の水槽で展示します。'));
        for(const [id,row] of Object.entries(rows)){
          const a=document.createElement('a'),stage=Ocean.phase(id,row);
          a.textContent=catalog.entries[id].name+(Ocean.grows(id)?'・'+Ocean.label(id,stage):'')+'　自動'+row.auto+'／手動'+row.manual;
          a.href='./ocean.html?'+new URLSearchParams({fish:id,rank:report[area].rank,...(sea?{stage,...Ocean.layout(w)}:{jelly:1,...Jelly.layout(w)})});
          a.target='_blank';a.rel='noopener';
          const entry=line('初回 '+new Date(row.first).toLocaleString('ja-JP')+' ／ 最終 '+new Date(row.last).toLocaleString('ja-JP'));
          entry.prepend(a,'　');
          for(const [key,title] of [['hatchedAt','ふ化'],['grownAt','成魚'],['observedAt','観察']])if(row[key])entry.append(' ／ '+title+' '+new Date(row[key]).toLocaleString('ja-JP'));
          const b=document.createElement('button');
          b.type='button';b.className=area+'Inspect';b.textContent='投影に表示';
          b.onclick=()=>{
            if(run?.freshTank&&run.zone===area&&run.world[area+'1']?.[id]){
              run.jellyPhase=null;if($('moonPhase'))$('moonPhase').value='adult';run[sea?'lastOcean':'lastJelly']=id;run.discovery=null;draw(true);
            }
          };
          entry.append('　',b);
          if(id==='AQ41'){
            const life=document.createElement('select');
            life.id='moonPhase';life.setAttribute('aria-label','ミズクラゲの生活史を投影');
            for(const [key,[name]] of Object.entries(Jelly.life))life.add(new Option(name,key));
            life.value=run?.jellyPhase||'adult';life.className='jellyInspect';
            life.onchange=()=>{
              if(!run?.freshTank||run.zone!=='jelly'||!run.world.jelly1?.AQ41)return;
              run.lastJelly=id;run.jellyPhase=life.value;run.discovery=null;draw(true);
            };
            entry.append('　',life);
          }
          const task=line('観察　'+(sea?Ocean.task(id,stage):catalog.entries[id].note));
          if(!row.observedAt){
            const done=document.createElement('button');
            done.type='button';done.textContent='学級で観察済みにする';done.dataset.observe=id;
            done.onclick=()=>{
              if(run&&(!run.freshTank||run.test||run.off))return;
              const target=run?.world||p.worlds.aquarium,records=target[area+'1'],record=records?.[id];
              if(!record||record.observedAt)return;
              record.observedAt=Date.now();
              if([3,6,10].includes(Object.values(records).filter(r=>r.observedAt).length))catalog.bonus(target,Math.random,true);
              commit(area+'1',records);
            };
            task.append('　',done);
          }
        }
      }
    }
    for(const b of panel.querySelectorAll('.jellyInspect'))b.hidden=!run?.freshTank||run.zone!=='jelly';
    for(const b of panel.querySelectorAll('.oceanInspect'))b.hidden=!run?.freshTank||run.zone!=='ocean';
    for(const b of panel.querySelectorAll('.reefInspect'))b.hidden=!run?.freshTank||run.zone!=='reef';
    if($('moonPhase'))$('moonPhase').value=run?.jellyPhase||'adult';
    const box=$('freshTankBook');
    for(const b of box.querySelectorAll('.riverInspect'))b.hidden=!run?.freshTank||run.zone!=='fresh';
    const rows=t?.rows||{};
    const key=Object.entries(rows).map(([id,r])=>id+'/'+r.steps.length+'/'+r.auto+'/'+r.manual).join(',');
    if(box.dataset.key===key)return;
    box.dataset.key=key;
    box.replaceChildren('淡水水槽　'+Object.keys(rows).length+' / 10種');
    function inspect(id,text){
      const b=document.createElement('button');
      b.className='riverInspect';b.type='button';b.textContent=text;b.dataset.river=id||'main';
      b.hidden=!run?.freshTank||run.zone!=='fresh';
      b.onclick=()=>{
        if(!run?.freshTank||run.zone!=='fresh'||(id&&!run.world.freshTank1?.rows[id]))return;
        run.riverFocus=id;run.discovery=null;run.fedAt=undefined;draw(true);
      };
      return b;
    }
    if(individual.some(id=>rows[id])&&species.some(id=>rows[id]&&!individual.includes(id)))box.append(inspect(null,'川の全景に戻る'));
    const status=progress(rows);
    const note=document.createElement('p');
    note.textContent='水槽 Lv.'+status.rank+'　自動発見 '+status.count+'回・'+status.kinds+'種 ／ '+status.next;
    box.append(note);
    if(status.items.length)box.append('獲得した景観　'+status.items.join('・'));
    for(const [id,r] of Object.entries(rows)){
      const a=document.createElement('a');
      a.href='./aquarium-fresh.html?fish='+id+'&level='+level(id,r);
      a.target='_blank';a.rel='noopener';
      a.textContent=names[species.indexOf(id)]+'・'+(id==='tenaga'?'成体':labels[level(id,r)])+'（自動'+r.auto+'／手動'+r.manual+'）';
      const line=document.createElement('div');
      line.append(a,document.createElement('br'),'初回 '+new Date(r.steps[0]).toLocaleString('ja-JP')+' ／ 最終 '+new Date(r.last).toLocaleString('ja-JP'));
      if(individual.includes(id))line.append(inspect(id,'個別区画を投影'));
      box.append(line);
    }
  }
  function frame(r,hide,active){
    if(!hide&&r.zone==='reef'&&r.reefSpecimen&&r.world.reefDecor1?.[r.reefSpecimen])
      return {zone:'reef',id:null,specimen:r.reefSpecimen,rank:progress(r.world.reef1||{}).rank,paused:!active};
    if(!hide&&r.habitatArea)return AquariumHabitat.frame(r);
    if(r.zone==='fantasy')return FantasyTank.frame(r,summary(r.world),hide,active);
    if(r.zone==='jelly'){
      const rows=r.world.jelly1||{};
      const id=hide?null:r.lastJelly||Object.keys(rows).sort((a,b)=>rows[b].last-rows[a].last)[0]||null;
      return {zone:'jelly',id,life:id==='AQ41'?r.jellyPhase||'adult':'adult',...(hide?{}:Jelly.layout(r.world)),paused:!active,rank:hide?1:progress(rows,'jelly').rank,
        count:Object.values(rows).reduce((sum,v)=>sum+v.auto+v.manual,0),kinds:Object.keys(rows).length};
    }
    if(r.zone==='ocean'){
      const rows=r.world.ocean1||{};
      const id=hide?null:r.lastOcean||Object.keys(rows).sort((a,b)=>rows[b].last-rows[a].last)[0]||null;
      return {zone:'ocean',id,stage:Ocean.phase(id,rows[id]),...(hide?{}:Ocean.layout(r.world)),paused:!active,rank:hide?1:progress(rows,'ocean').rank,
        count:Object.values(rows).reduce((sum,v)=>sum+v.auto+v.manual,0),kinds:Object.keys(rows).length};
    }
    if(r.zone==='reef'){
      const rows=r.world.reef1||{};
      const id=hide?null:reefFocus(r)||null;
      return {zone:'reef',...(hide?{}:Reef.layout(r.world)),id,young:Reef.young(id,rows[id]),paused:!active,rank:hide?1:progress(rows,'reef').rank,
        count:Object.values(rows).reduce((sum,v)=>sum+v.auto+v.manual,0),kinds:Object.keys(rows).length,
        meal:!hide&&performance.now()-r.fedAt<6500?r.feedNumber:0};
    }
    if(r.zone!=='fresh'){
      const zone=exhibit(r);
      const rows=zoneIds(zone).filter(id=>r.world.tropical1?.[id]).map(id=>[id,r.world.tropical1[id]]);
      return {zone,rank:hide?1:progress(r.world.tropical1||{},'tropical').rank,meal:!hide&&performance.now()-r.fedAt<6500?r.feedNumber:0,paused:!active,
        count:rows.reduce((sum,[,row])=>sum+row.auto+row.manual,0),kinds:rows.length,
        levels:hide?{}:Object.fromEntries(rows.map(([id,row])=>[id,id==='guppy'?row.steps.length:phase(id,row)]))};
    }
    const rows=r.world.freshTank1?.rows||{};
    const fallback=Object.keys(rows).every(id=>individual.includes(id))
      ?Object.keys(rows).sort((a,b)=>rows[b].last-rows[a].last)[0]:null;
    return {focus:hide?null:r.riverFocus||fallback||null,meal:!hide&&performance.now()-r.fedAt<6500?r.feedNumber:0,rank:progress(rows).rank,count:Object.values(rows).reduce((sum,row)=>sum+row.auto+row.manual,0),kinds:Object.keys(rows).length,levels:hide?{}:Object.fromEntries(Object.entries(rows).map(([id,row])=>[id,level(id,row)])),paused:!active};
  }
  function render(world,s){
    let f=world.querySelector('.freshViewport');
    if(!s.freshFrame||s.off){f?.remove();return}
    const tropical=s.freshFrame.zone==='habitat'?'habitat':s.freshFrame.zone==='fantasy'?'fantasy':s.freshFrame.zone==='jelly'?'jelly':s.freshFrame.zone==='ocean'?'ocean':s.freshFrame.zone==='reef'?'reef':!!s.freshFrame.zone;
    if(f&&f.dataset.tropical!==String(tropical)){f.remove();f=null}
    if(!f){

      f=document.createElement('iframe');
      f.className='freshViewport';
      f.title=tropical==='habitat'?'環境観察':tropical==='fantasy'?'幻想水槽':tropical==='jelly'?'クラゲの水槽':tropical==='ocean'?'大海原の水槽':tropical==='reef'?'サンゴ礁の水槽':'淡水の水槽';
      f.style.cssText='position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;background:#07535b';
      f.onload=()=>f.contentDocument?.defaultView?.applyTank?.(f.snapshot);
      f.dataset.tropical=String(tropical);
      f.src=tropical==='habitat'?'./habitat.html?screen=1&v=08165':tropical==='fantasy'?'./fantasy.html?screen=1&v=08165':tropical==='jelly'?'./ocean.html?screen=1&jelly=1&v=08165':tropical==='ocean'?'./ocean.html?screen=1&v=08165':tropical==='reef'?'./reef.html?screen=1&v=08165':'./aquarium-fresh.html?screen=1&v=08144'+(tropical?'&tropical=1':'');
      world.append(f);
    }
    const state={...s.freshFrame,quality:s.motion==='still'?2:s.habitatQuality==='light'?1:s.habitatQuality==='still'?2:0};
    const key=JSON.stringify(state);
    if(f.dataset.key!==key){
      f.dataset.key=key;f.snapshot=state;
      f.contentDocument?.defaultView?.applyTank?.(state);
    }
    world.querySelector('.stageLabel')?.replaceChildren(tropical==='habitat'?(s.freshFrame.area==='fresh'?'日本の淡水':'熱帯淡水')+'・環境観察':tropical==='fantasy'?'幻想水槽 Lv.'+s.freshFrame.rank:tropical==='jelly'?'クラゲ Lv.'+s.freshFrame.rank:tropical==='ocean'?'大海原 Lv.'+s.freshFrame.rank:tropical==='reef'?'サンゴ礁 Lv.'+s.freshFrame.rank:tropical?'熱帯淡水 Lv.'+s.freshFrame.rank+'・'+(trop[s.freshFrame.zone]||'テトラ'):'淡水の水槽 Lv.'+s.freshFrame.rank);
  }
  return {summary,drawTropical,zone,checkTropical,feed,progress,check,pick,options,awardFish,grow,show,frame,render};
})();
