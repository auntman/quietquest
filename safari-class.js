'use strict';
const SafariClass=(()=>{
 const entries=[["シマウマ", "zebra"],
  ["オグロヌー", "trail/S02"],
  ["ライオン", "lion"],
  ["チーター", "trail/S04"],
  ["トムソンガゼル", "trail/S05"],
  ["ダチョウ", "trail/S06"],
  ["イボイノシシ", "trail/S07"],
  ["ブチハイエナ", "trail/S08"],
  ["ゾウ", "elephant"],
  ["カバ", "hippo"],
  ["ワニ", "crocodile"],
  ["アフリカスイギュウ", "trail/S12"],
  ["ウォーターバック", "trail/S13"],
  ["サンショクウミワシ", "trail/S14"],
  ["クラハシコウ", "trail/S15"],
  ["アフリカハゲコウ", "trail/S16"],
  ["キリン", "giraffe"],
  ["インパラ", "trail/S18"],
  ["サイ", "rhino"],
  ["サバンナモンキー", "trail/S20"],
  ["ホロホロチョウ", "trail/S21"],
  ["ライラックニシブッポウソウ", "trail/S22"],
  ["ヒョウ", "leopard"],
  ["リカオン", "trail/S24"],
  ["ケープハイラックス", "trail/S25"],
  ["クリップスプリンガー", "trail/S26"],
  ["アヌビスヒヒ", "trail/S27"],
  ["セグロジャッカル", "trail/S28"],
  ["ラーテル", "trail/S29"],
  ["ツチブタ", "trail/S30"],
  ["アフリカタテガミヤマアラシ", "trail/S31"],
  ["シロエリハゲワシ", "trail/S32"],
  ["シタツンガ", "trail/S33"],
  ["レッチュエ", "trail/S34"],
  ["アフリカヘラサギ", "trail/S35"],
  ["オオフラミンゴ", "trail/S36"],
  ["ホオジロカンムリヅル", "trail/S37"],
  ["ハシビロコウ", "trail/S38"],
  ["アフリカレンカク", "trail/S39"],
  ["シュモクドリ", "trail/S40"],
  ["黄金のライオン", "trail/F01"],
  ["星紋のシマウマ", "trail/F02"],
  ["虹角のレイヨウ", "trail/F03"],
  ["天空のゾウ", "trail/F04"],
  ["草原を渡る大群", "trail/gnu-step"],
  ["水辺の親子", "elephant-young"],
  ["白いライオン", "trail/white"],
  ["黒いヒョウ", "trail/black"]];
 const zones=['草原','水辺','林','岩場','湿地','星空'];
 const backgrounds=['savanna','water','woods','trail/ridge','trail/marsh','trail/stars'];
 const url=file=>'assets/safari/'+file+'.webp';
 function restore(record){
  const t=record?.trial;
  if(record?.version!==1||t?.format!=='QQ-safari-lab-3'||t.start!==0||t.bonus?.start!==0)
   throw Error('授業用サファリの形式を確認してください');
  const s=SafariLab.restore(t);
  if(s.log.some(([m])=>m!=='auto'&&!SafariLab.keys.includes(m))||s.bonus.settings.some(n=>n%9!==1))
   throw Error('授業用の巡回設定が不正です');
  s.manualLog=structuredClone(record.manualLog??[]);
  if(!Array.isArray(s.manualLog)||s.manualLog.length>s.total||s.manualLog.some((item,j)=>
   !Array.isArray(item)||item.length!==2||!Number.isInteger(item[0])||item[0]<1||item[0]>s.total||
   (j&&item[0]<=s.manualLog[j-1][0])||!['random','selected'].includes(item[1])))throw Error('手動獲得記録が不正です');
  SafariLife.restore(s,record.life);
  return s;
 }
 function validateProfile(q){
  if(q?.safari48!==undefined)restore(q.safari48);
  if(q?.safari48Rounds===undefined)return;
  if(!Array.isArray(q.safari48Rounds)||q.safari48Rounds.length>30)throw Error('保管した周が不正です');
  q.safari48Rounds.forEach(restore);
 }
 function save(r){
  if(!r.test&&r.mode==='continue')p.safari48={version:1,life:structuredClone(r.safari48.life),manualLog:structuredClone(r.safari48.manualLog||[]),trial:structuredClone(SafariLab.exportTrial(r.safari48))};
 }
 function counts(s){return [...s.counts,...s.bonus.found.map(n=>Number(n>0))]}
 const blank=SafariLab.fresh();
 let journal,honors,shown=blank;
 const round=document.getElementById('classRound'),restart=document.getElementById('classRestart');
 function reset(){round.value=''}
 round.onchange=book;
 restart.onclick=async()=>{
  if(run||!writable||round.value||!p.safari48?.trial.log.length)return;
  if((p.safari48Rounds?.length||0)>=30)return warn('保管は30周までです。バックアップ後に別セーブをご利用ください。');
  if(!confirm('この周の図鑑と称号を保管し、空の周を始めますか？'))return;
  const target=p,old=target.safari48,rounds=target.safari48Rounds;
  const modal=$('classSaving');
  modal.oncancel=e=>e.preventDefault();
  modal.showModal();
  try{
   const snapshot=structuredClone(data),next=snapshot.profiles.find(q=>q.id===target.id);
   next.safari48Rounds=[...(next.safari48Rounds||[]),next.safari48];
   delete next.safari48;
   if(!await persist(true,snapshot))throw Error();
   target.safari48Rounds=[...(rounds||[]),old];
   delete target.safari48;
  }catch{warn('周を保管できなかったため、現在の記録を維持しました。')}
  finally{modal.close()}
  book();
 };
 function selection(s){
  const zone=$('classZone').value;
  const mode=SafariLab.choices(s,zone).length?zone:'auto';
  return {mode,area:SafariLab.choices(s,mode)[0],help:$('classHelp').value};
 }
 function options(s){
  const {area,mode,help}=selection(s),pool=SafariLab.pool(s,area);
  const rates=SafariLab.weights(s,pool,help),select=$('specific'),prev=select.value;
  $('classNext').textContent='次の区域　'+zones[area]+(mode!==$('classZone').value?'（指定区域は未解放）':'');
  select.replaceChildren(...pool.filter(i=>rates[SafariLab.levels[i]]).map(i=>new Option(zones[area]+'・'+entries[i][0],SafariLab.code(i))));
  if([...select.options].some(o=>o.value===prev))select.value=prev;
 }
 function book(){
  if(!run?.safari48)$('classNext').textContent='';
  const rounds=p?.safari48Rounds||[],selected=run?'':round.value;
  round.replaceChildren(new Option('現在の周（第'+(rounds.length+1)+'周）',''),...rounds.map((x,i)=>new Option('保管済み 第'+(i+1)+'周・'+x.trial.log.length+'回',String(i))));
  if(selected&&rounds[selected])round.value=selected;
  round.disabled=!!run;
  restart.disabled=!!run||!writable||!!round.value||!p?.safari48?.trial.log.length;
  const record=round.value?rounds[round.value]:p?.safari48;
  shown=run?.safari48||(record?restore(record):blank);
  const manual=shown.manualLog||[],specified=manual.filter(row=>row[1]==='selected').length;
  $('classTotals').textContent='自動 '+(shown.total-manual.length)+'回　手動抽選 '+(manual.length-specified)+'回　指定 '+specified+'回';
  progress(shown);
  honors??=setupSafariHonors(SafariLab,()=>shown,()=>run?.test?'テスト（記録なし）':run?.safari48&&run.mode!=='continue'?'今回のみ':'授業用 第'+(round.value?Number(round.value)+1:(p?.safari48Rounds?.length||0)+1)+'周');
  honors();
  $('classWatch').hidden=!run?.safari48;
  if(run?.safari48&&!journal)journal=safariJournal(SafariLab,()=>run?.safari48||blank,()=>{
   SafariLife.titles(run.safari48);
   honors();
   if(run?.safari48&&!run.test&&run.mode==='continue'){save(run);persist(true)}
  },entries);
  journal?.refresh();
  if(!$('classBook').open)return;
  const s=shown;
  const list=$('classList'),addRecord=SafariLife.records(s);
  list.replaceChildren();
  counts(s).forEach((n,i)=>{
   const id=i<40?SafariLab.code(i):(i<44?'F0'+(i-39):'E0'+(i-43));
   const row=el('div','',id+'　'+(n?(i>=40&&i<44?'幻想・':'')+entries[i][0]+' × '+n:'未発見'));
   if(n){
    const img=new Image(54,40);
    img.loading='lazy';img.alt='';img.style.objectFit='contain';img.src=url(entries[i][1]);
    row.prepend(img);
    addRecord(i,row);
   }
   list.append(row);
  });
 }
 document.getElementById('classBook').ontoggle=book;
 function bonus(s){return s.bonus.found.flatMap((n,i)=>n&&n===s.total?[40+i]:[])}
 function award(r,manual=false,chosen=null){
  const s=r.safari48;
  if(s.total>=10000){warn('先行版の上限に達しました。記録は保持されます。');return false}
  const {mode,help}=selection(s);
  let replay=null;
  if(chosen!==null){
   const {area,mode,help}=selection(s),pool=SafariLab.pool(s,area);
   const id=pool.find(k=>SafariLab.code(k)===chosen);
   if(!manual||id===undefined||!SafariLab.weights(s,pool,help)[SafariLab.levels[id]])return false;
   replay=[mode,help,area,id];
  }
  const i=SafariLab.step(s,mode,help,Math.random,replay,1+9*Number($('classClimate').value)),extra=bonus(s);
  if(manual){r.manual++;(s.manualLog??=[]).push([s.total,chosen?'selected':'random'])}
  else r.auto++;
  SafariLife.found(s,i,manual);
  options(s);
  r.world.total=s.total;
  const name=[i,...extra].map(k=>entries[k][0]).join(' ・ ');
  r.recent.unshift({name,emoji:'',rarity:SafariLab.levels[i],rarityLabel:zones[s.last],manual});
  r.recent.length=Math.min(5,r.recent.length);
  const filter=$('noticeFilter').value;
  r.discovery=filter==='none'||(filter==='rare'&&!extra.length&&SafariLab.levels[i]<2)?null:
   {text:name,serial:s.total,until:performance.now()+($('noticeSeconds').value==='auto'?4200:num('noticeSeconds',2,15,5)*1000)};
  if(!r.test&&r.mode==='continue'){save(r);persist(true)}
  book();draw(true);return true;
 }
 function frame(s,hide,paused){
  const a=Math.max(0,s.last),ids=hide||!s.total?[]:[s.log.at(-1)[3],...bonus(s)];
  if(ids.includes(45)&&!ids.includes(8))ids.push(8);
  return {a,ids,paused,env:s.bonus.env,level:SafariLab.level(s,a),...SafariLife.view(s,ids[0]),quality:$('safariQuality').value,total:s.total,size:counts(s).filter(Boolean).length};
 }
 function render(q,state){
  const f=state.safariFrame,w=q.querySelector('.world');
  let scene=w.querySelector('.classScene');
  if(!f){scene?.remove();return}
  if(!scene){scene=el('div','classScene');w.prepend(scene)}
  const sky=f.ids.find(i=>i>=40&&i<44);
  const env=f.a===5||sky!==undefined?null:f.env;
  const light=f.quality==='light',still=light||f.quality==='still'||state.motion==='still'||state.effect==='off';
  scene.dataset.quality=f.quality;
  scene.dataset.time=env?.time||'day';
  scene.classList.toggle('moving',!still);
  scene.classList.toggle('frozen',!!f.paused);
  scene.classList.toggle('retreat',state.forestAlert==='hide');
  const label=env?['乾季','移行期','雨季','移行期'][env.season]+'・'+
   ({dawn:'朝',day:'昼',dusk:'夕方',night:'夜'})[env.time]+'・'+
   ({sun:'晴れ',cloud:'曇り',rain:'雨',after:'雨上がり'})[env.weather]:'';
  const title='サファリ · '+zones[f.a]+' Lv.'+f.level+(state.showCount?' · '+f.size+' / 48':'');
  q.querySelector('.stageLabel').textContent=title+(f.generation&&f.ids.length===1?' · 第'+f.generation+'世代':'');
  const view={a:f.a,ids:f.ids,env,age:f.age,phase:f.phase,quality:f.quality,level:f.level};
  const key=JSON.stringify(view),record=JSON.stringify({...view,total:f.total});
  if(scene.dataset.key!==record)scene.dataset.key=record;
  if(scene.dataset.view===key)return;
  scene.dataset.view=key;
  const salt=f.ids.includes(35),area=SafariLab.keys[f.a];
  scene.style.backgroundImage='url('+url(['trail/sunset','trail/stars','trail/rainbow','trail/dawn'][sky-40]||(salt?'trail/salt':backgrounds[f.a]))+')';
  const nodes=[];
  function layer(cls){
   const c=el('canvas',cls);c.width=light?640:f.quality==='high'?1280:960;c.height=c.width*9/16;
   c.setAttribute('aria-hidden','true');nodes.push(c);return c.getContext('2d');
  }
  if(env){
   const ctx=layer('savannaSky');
   paintSavanna(ctx,ctx.canvas.width/960,area,salt,env.season,env.time,env.weather);
   nodes.push(el('span','savannaLabel',label));
  }
  if(env&&[0,2,3].includes(f.a)&&f.level>=2&&!light){
   const post=new Image();post.alt='';post.className='savannaPost';
   post.src=url(f.level===3?'trail/jeep':'trail/post');nodes.push(post);
  }
  const subject=f.ids[0];
  const young=f.ids.length===1&&SafariLife.species.includes(subject)&&
   (subject===1?'trail/gnu-young':entries[subject][1]+'-young');
  function calf(){
   const img=new Image();img.src=url(f.phase==='junior'?'trail/elephant-juvenile':young);img.alt=entries[subject][0]+(f.phase==='junior'?'の若い個体':'の子ども');
   img.className='savannaAnimal calf';nodes.push(img);
  }
  if(young&&f.age==='pair')calf();
  const ids=f.ids.includes(44)&&!light?[...f.ids,44,44]:f.ids;
  for(const i of ids){
   if(young&&f.age==='young'){calf();continue}
   const img=new Image();
   img.alt=entries[i][0];img.dataset.slot=i;
   img.src=url(i===44&&nodes.at(-1)?.dataset?.slot==='44'?'trail/zebra-step':entries[i][1]);
   if(i>=13&&i<=15&&!light){
    const bird=el('span','savannaBird');
    bird.dataset.species=SafariLab.code(i);
    bird.style.aspectRatio=['320/391','329/481','360/474'][i-13];
    const head=img.cloneNode();head.alt='';head.className='birdHead';
    bird.append(img,head);nodes.push(bird);continue;
   }
   img.style.width=(i===45?16:ids.length>3?20:ids.length>2?26:36)+'%';
   img.className='savannaAnimal';
   nodes.push(img);
  }
  if(env?.weather==='rain'){
   const ctx=layer('savannaRain'),{width,height}=ctx.canvas;
   const plan=forestRainPlan(['water','marsh'].includes(area)?'stream':'beginning',light?'light':'normal',env.time);
   for(const front of [false,true])paintForestRain(ctx,plan,0,width,height,front);
  }
  scene.replaceChildren(...nodes);
 }
 function progress(s){SafariLife.progress(s,entries)}
 return {progress,reset,options,validateProfile,restore,save,award,frame,render,book};
})();
