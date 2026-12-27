'use strict';
const AquariumGoals=(()=>{
  const tasks={
    school:'大海原でマイワシなどの群泳を見る',
    growth:'生き物を次の段階まで育てる',
    habitat:'淡水の環境を2カテゴリ以上配置して投影する',
    action:'クラゲの成体の拍動またはクマノミと触手の場面を見る'
  };
  const titles={start:'はじめての水槽',growth:'小さな飼育員',school:'群泳の観察者',habitat:'水景デザイナー',
    action:'水辺の観察者',reef:'サンゴの見守り人',ocean:'大海原の案内人',jelly:'クラゲの観察者',
    fantasy:'幻想水槽の発見者',master:'アクアリウムマスター',normal:'水の生き物博士',all:'伝説の水族館',extra:'水の探究者'};
  const areas=['fresh','tropical','reef','ocean','jelly'];
  const stamp=t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;
  const full=g=>Object.keys(tasks).every(k=>g[k]);
  function validateGoals(g){
    if(g===undefined)return;
    if(!g||typeof g!=='object'||Array.isArray(g)||Object.entries(g).some(([k,v])=>k==='base'?
        !Number.isSafeInteger(v)||v<0:!Object.hasOwn(titles,k)||!stamp(v))||
        !!g.master!==Object.hasOwn(g,'base')||g.master&&!full(g)||g.extra&&!g.master)
      throw Error('水族館の達成記録が不正です');
  }
  function status(w,report){
    const fantasy=FantasyTank.status(report,w.fantasy1);
    const normal=[w.freshTank1?.rows,w.tropical1,w.reef1,w.ocean1,w.jelly1].reduce((a,x)=>a+Object.keys(x||{}).length,0);
    return {normal,all:normal+Object.keys(w.fantasy1?.rows||{}).length+Object.keys(w.special1?.records||{}).length,
      levels:areas.filter(a=>report[a].rank===5).length+Number(fantasy.rank===5),open:fantasy.open};
  }
  function collection(w){
    return [w.freshTank1?.rows,w.tropical1,w.reef1,w.ocean1,w.jelly1,w.fantasy1?.rows,w.special1?.records]
      .flatMap((rows,i)=>Object.keys(rows||{}).map(id=>i+'-'+id));
  }
  function knownGrowth(w){
    const rows=[w.freshTank1?.rows,w.tropical1,w.reef1,w.ocean1];
    return rows.some((set,i)=>Object.values(set||{}).some(r=>i<2?stamp(r.steps?.[1]):stamp(r.grownAt)||stamp(r.hatchedAt)));
  }
  function mark(w,report,goal,now=Date.now()){
    const g=w.aquaGoals1??={},s=status(w,report),added=[];
    function earn(k){
      if(!g[k]){g[k]=now;added.push(k)}
    }
    if(Object.hasOwn(tasks,goal))earn(goal);
    // Timestamp recognition now, never reconstruct an old achievement date.
    if(!g.growth&&knownGrowth(w))earn('growth');
    if(report.total)earn('start');
    for(const k of ['reef','ocean','jelly'])if(report[k].rank===5)earn(k);
    if(s.open)earn('fantasy');
    if(s.normal===50)earn('normal');
    if(s.all===58)earn('all');
    if(!g.master&&full(g)&&s.levels===6){earn('master');g.base=report.total}
    if(g.master&&report.total-g.base>=30)earn('extra');
    return added;
  }
  function event(r,goal){
    if(!r.freshTank||r.test||r.off||r.paused||r.mode!=='continue'||r.world.aquaGoals1?.[goal])return;
    const report=FreshTank.summary(r.world);
    const added=mark(r.world,report,goal);
    if(!added.length)return;
    p.worlds.aquarium=structuredClone(r.world);
    persist(true);
    show(r.world,report);
    if(added.includes('master'))r.discovery={text:'水族館が完成しました！',until:performance.now()+4200,serial:'aquarium-master'};
  }
  function observe(r){
    if(!r.freshTank||r.test||r.off||r.paused)return;
    const g=r.world.aquaGoals1||{};
    if(g.school&&g.action&&g.habitat)return;
    const now=performance.now();
    if(now-(r.aquaCheck??-Infinity)<750)return;
    r.aquaCheck=now;
    const f=document.querySelector('#preview .freshViewport'),s=f?.snapshot;
    if(!s)return;
    if(r.habitatArea){
      if(s.zone!=='habitat'||s.area!==r.habitatArea||g.habitat)return;
      const ids=Object.values(s.layout).filter(id=>id!=='none');
      const actual=f.contentDocument?.querySelector('canvas')?.dataset.items;
      if(ids.length>=2&&ids.join(',')===actual)event(r,'habitat');
      return;
    }
    if(s.paused||!s.id||s.zone!==r.zone)return;
    const scene=f.contentWindow?.observedScene;
    if(s.zone==='ocean'&&['silver','school'].includes(scene)&&!g.school)event(r,'school');
    if((s.zone==='reef'&&scene==='pair')||(s.zone==='jelly'&&['pulse','dance'].includes(scene)))event(r,'action');
  }
  function date(t){return new Date(t).toLocaleDateString('ja-JP')}
  async function certificate(name,group,g){
    const canvas=document.createElement('canvas');
    canvas.width=1600;canvas.height=1132;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#063347';ctx.fillRect(0,0,1600,1132);
    const art=new Image();art.src='assets/aquarium/ocean.webp';
    try{await art.decode();ctx.drawImage(art,0,0,1600,1132)}catch{}
    ctx.fillStyle='#fcfbeeef';ctx.fillRect(155,95,1290,942);
    ctx.lineWidth=4;ctx.strokeStyle='#a58036';ctx.strokeRect(176,116,1248,900);
    ctx.textAlign='center';
    function line(text,y,size,color='#123f51'){
      ctx.font='bold '+size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(text,800,y,1140);
    }
    line('QuietQuest   /   AQUARIUM',205,32,'#83611d');
    line('水族館 完成証',337,92);
    line(group,445,48);
    line(name,535,63);
    line('みんなで活動に合った声の大きさを意識しながら',642,38);
    line('6つの水槽を育て、4つの観察目標を達成しました。',710,38);
    line('アクアリウムマスター',842,54,'#865818');
    line('達成日　'+date(g.master),942,38);
    const a=document.createElement('a');
    a.download='QuietQuest-水族館完成証.png';a.href=canvas.toDataURL('image/png');a.click();
  }
  async function change(action,id){
    if(run||forestSaving||!writable||!ready||$('testMode').checked||$('mode').value!=='continue')return;
    const current=worldIdentity(p,'aquarium');
    const name=action==='select'?'':prompt(action==='new'?'今の水族館を保管して周回します。新しい水族館の名前':'水族館の名前',
      action==='new'?'水族館 '+((p.aquariumArchives||[]).length+2):current.name)?.trim();
    if(action!=='select'&&!name)return;
    if(action==='new'&&(!p.worlds.aquarium?.aquaGoals1?.master||!confirm('今の水族館を図鑑・称号ごと保管し、新しい水族館を始めますか？')))return;
    if(action==='select'&&!confirm('現在の水族館を保管し、選んだ水族館に切り替えますか？'))return;
    const profile=p;
    try{
      const next=worldTransition(profile,'aquarium',action,{name,id:id||uid()});
      const candidate={...profile,aquariumIdentity:next.identity,aquariumArchives:next.archives,worlds:{...profile.worlds,aquarium:next.world}};
      const state={...data,profiles:data.profiles.map(q=>q===profile?candidate:q)};
      if(!state.profiles.includes(candidate))return;
      validate(state);
      forestSaving=true;$('app').inert=true;
      if(!await persist(true,state)){warn('保存できなかったため元の水族館を維持しました。');return}
      Object.assign(profile,candidate);
      lastFinal=null;$('tankZone').value='fresh';
      refreshAll();updateHabitatControls();draw(true);
    }catch(e){warn(e.message)}
    finally{forestSaving=false;$('app').inert=false}
  }
  function show(w,report){
    const box=$('aquariumGoals'),g=w.aquaGoals1||{},archives=p.aquariumArchives||[];
    const active=worldIdentity(p,'aquarium');
    const enabled=!run&&$('mode').value==='continue'&&!$('testMode').checked&&writable;
    const s=status(w,report),key=JSON.stringify([p.id,active,enabled,archives.map(a=>a.id),g,s,report.total]);
    if(box.dataset.key===key)return;
    box.dataset.key=key;box.replaceChildren();
    function add(tag,text){const el=document.createElement(tag);el.textContent=text;box.append(el);return el}
    function button(text,handler,id){const b=add('button',text);b.type='button';b.onclick=handler;b.id=id;return b}
    add('h3',active.name+'　'+(g.master?'完成　'+date(g.master):'Lv.5の水槽 '+s.levels+'/6'));
    add('p','授業試験の完成条件は全6水槽Lv.5と主要4目標です。全収集は任意です。');
    for(const [id,text] of Object.entries(tasks))add('div',(g[id]?'達成 '+date(g[id]):'未達成')+'　'+text);
    if(!g.master){
      const next=['日本の淡水','熱帯淡水','サンゴ礁','大海原','クラゲ','幻想水槽'].filter((_,i)=>i===5?FantasyTank.status(report,w.fantasy1).rank<5:report[areas[i]].rank<5);
      if(next.length)add('p','Lv.5まで育てよう　'+next.join('・'));
    }
    add('h4','称号');
    add('small','日付はこの水族館での認定日です。過去の成長記録は授業中の次の自動発見などで確認します。');
    for(const id of Object.keys(titles))if(g[id])add('span',titles[id]+'（'+date(g[id])+'）　');
    if(g.master){
      add('p','完成後の目標　さらに自動発見 '+Math.min(30,Math.max(0,report.total-g.base))+'/30回　通常図鑑 '+s.normal+'/50　生き物と観察 '+s.all+'/58');
      button('完成証を保存（PNG）',()=>certificate(active.name,p.name,g),'aquaCertificate');
    }
    if(!enabled){add('p','名前変更・周回・切替は授業終了後、継続モードで行えます。');return}
    button('名前変更',()=>change('rename'),'aquaRename');
    if(g.master)button('保管して次の周へ',()=>change('new'),'aquaNext');
    if(archives.length){
      const worlds=[w,...archives.map(a=>a.world)];
      const unique=new Set(worlds.flatMap(collection));
      const honors=new Set(worlds.flatMap(v=>Object.keys(v.aquaGoals1||{}).filter(k=>Object.hasOwn(titles,k))));
      add('h4','周回を通した記録');
      add('p','生き物と観察 '+unique.size+'/58　称号 '+honors.size+'個　完成 '+worlds.filter(v=>v.aquaGoals1?.master).length+'館');
      add('h4','保管した水族館');
      for(const a of archives){
        const past=a.world.aquaGoals1||{};
        const summary=status(a.world,FreshTank.summary(a.world));
        add('p',a.name+'　通常 '+summary.normal+'/50　'+(past.master?'完成 '+date(past.master):'育成中'));
        button('この水族館に戻る',()=>change('select',a.id),'aquaSelect-'+a.id);
      }
    }
  }
  return {show,mark,collection,validate:validateGoals,event,observe,status};
})();
