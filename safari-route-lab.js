'use strict';
// Candidate ordinals only. Trial and classroom use separate records.
const SafariLab=(()=>{
 const gates=[0,12,28,48,72,100],keys=['plain','water','woods','ridge','marsh','stars'];
 const levels=[
  [0,0,2,3,0,1,1,2],[2,1,2,0,0,1,3,0],[1,0,2,0,0,1,3,2],
  [0,1,0,0,2,3,1,2],[2,0,0,1,1,3,0,2]
 ].flat();
 const code=i=>'S'+String(i+1).padStart(2,'0');
 const fresh=(seed=0)=>({
  bonus:{seed,start:0,settings:[],found:Array(8).fill(0),misses:[0,0],pairAt:0,pair:null},hits:Array(6).fill(0),counts:Array(40).fill(0),types:Array(5).fill(0),
  start:0,ready:[null,null,null],observed:[0,0,0],total:0,size:0,last:-1,left:0,mode:'auto',misses:0,log:[]});
 function open(s,i){return s.total>=gates[i]&&(i!==5||s.size>=24)}
 function targets(s){return s.pace==='short'?[8,4]:s.pace==='deep'?[16,6]:[12,5]}
 function level(s,i){
  if(!open(s,i))return 0;
  if(i===5)return s.hits[i]>=3?3:1;
  const [hits,types]=targets(s);
  return s.hits[i]>=hits&&s.types[i]>=types?3:s.hits[i]>=5?2:1;
 }
 function choices(s,mode){
  const ids=keys.map((_,i)=>i).filter(i=>open(s,i));
  if(mode!=='auto'&&mode!=='random')return ids.filter(i=>keys[i]===mode);
  if(s.mode===mode&&s.left>0)return [s.last];
  if(mode==='random')return ids;
  const first=ids.find(i=>!s.hits[i]);
  if(first!==undefined)return [first];
  const incomplete=ids.filter(i=>level(s,i)<3);
  const group=incomplete.length?incomplete:ids;
  return [group.find(i=>i>s.last)??group[0]];
 }
 function pool(s,area){
  return levels.map((_,i)=>i).filter(i=>area===5?s.counts[i]>0:Math.floor(i/8)===area);
 }
 function weights(s,options,rescue){
  const present=new Set(options.map(i=>levels[i]));
  const force=rescue==='fixed'&&s.misses>=20&&(present.has(2)||present.has(3));
  return [55,25,15,5].map((w,k)=>!present.has(k)||force&&k<2?0:
    w*(rescue==='ramp'&&k>=2?1+Math.min(s.misses,40)*.15:1));
 }
 function pick(list,values,rng){
  const sum=values.reduce((a,b)=>a+b,0);
  if(!sum)throw Error('候補なし');
  let x=rng()*sum;
  return list.find((_,i)=>(x-=values[i])<0);
 }
 // Reserve only at a real revisit or the next five-draw interval, before this draw.
 function reserve(s,a){
  if(s.total<s.start||!s.hits[a]||a>1)return;
  const subject=(a===0?[0,1]:[11,12,8]).find(i=>s.counts[i]);
  if(subject===undefined)return;
  for(const goal of a===0?[0,2]:[1])s.ready[goal]??={subject,at:s.total+1};
 }
 function complete(s){
  return s.observed.every(Boolean)&&keys.every((_,i)=>level(s,i)===3);
 }
 // Trial only. Each random stream is keyed by ordinary draw number, never by UI actions.
 function sample(seed,index,stream){
  let v=(seed^Math.imul(index,0x9e3779b1)^Math.imul(stream,0x85ebca77))>>>0;
  v=Math.imul(v^(v>>>16),0x7feb352d);
  v=Math.imul(v^(v>>>15),0x846ca68b);
  return ((v^(v>>>16))>>>0)/4294967296;
 }
 function environment(s,preset){
  const n=s.total-1,b=s.bonus;
  const season=Math.floor(n/33)%4;
  if(n%5===0||!b.weather){
   const u=sample(b.seed,n+1,1);
   const clear=[.65,.55,.45,.55][season];
   b.weather=b.weather==='rain'&&sample(b.seed,n+1,2)<.5?'after':
    u<clear?'sun':u<clear+.25?'cloud':'rain';
  }
  const clock=((n+1)*60-(Math.floor(n/11)+1)*40)%900;
  return {time:preset===1?'dusk':preset===2?'night':['dawn','day','dusk','night'][Math.floor(clock/225)],
   weather:preset===3?'after':b.weather,season:preset===4?1:season};
 }
 function candidates(s,env){
  const a=s.last,c=s.counts;
  return [
   a===5&&env.time==='dusk',a===5&&env.time==='night',a===5&&env.weather==='after',
   a===5&&[0,1,2,3,4].every(i=>level(s,i)===3),
   a===0&&c[0]>0&&c[1]>0&&env.season%2===1,
   a===1&&c[8]>0&&s.bonus.pairAt>0&&s.bonus.pairAt<s.total,
   a===0&&c[2]>0,a===2&&c[22]>0
  ];
 }
 function drawBonus(b,valid,group,mode,n,roll,pick){
  const ids=[0,1,2,3].map(i=>4*group+i).filter(i=>valid[i]&&!b.found[i]);
  if(!ids.length)return;
  const p=group ? .05 : .1,miss=b.misses[group];
  const chance=mode===1&&miss>=15?1:mode===2?Math.min(1,p+(1-p)*miss/15):p;
  if(roll<chance){
   b.found[ids[Math.floor(pick*ids.length)]]=n;
   b.misses[group]=0;
  }else if(mode!==0)b.misses[group]++;
 }
 function extra(s,setting,sky){
  const b=s.bonus,n=s.total;
  if(n<=b.start)return;
  b.settings.push(setting);
  b.env=sky??environment(s,Math.floor(setting/9));
  const valid=candidates(s,b.env);
  for(let group=0;group<2;group++){
   const mode=group?Math.floor(setting/3)%3:setting%3;
   drawBonus(b,valid,group,mode,n,sample(b.seed,n,3+group*2),sample(b.seed,n,4+group*2));
  }
 }
 function exportTrial(s){
  const {seed,start,settings,pairAt}=s.bonus;
  return {format:'QQ-safari-lab-3',bonus:{seed,start,settings,pairAt},log:s.log,start:s.start,observed:s.observed};
 }
 function step(s,mode,rescue,rng=Math.random,replay=null,setting=1,sky=null){
  if(!Number.isInteger(setting)||setting<0||setting>=45)throw Error('追加抽選の設定が不正です');
  if(s.total>=10000||!['fixed','off','ramp'].includes(rescue))throw Error('試験の上限または設定を確認してください');
  const areas=choices(s,mode);
  const a=replay?replay[2]:areas.length===1?areas[0]:areas[Math.floor(rng()*areas.length)];
  if(!areas.includes(a))throw Error('区域が不正です');
  const options=pool(s,a),rates=weights(s,options,rescue);
  let i;
  if(replay){
   i=replay[3];
   if(!options.includes(i)||!rates[levels[i]])throw Error('抽選結果が不正です');
  }else{
   const tier=pick([0,1,2,3],rates,rng);
   const candidates=options.filter(id=>levels[id]===tier);
   i=pick(candidates,candidates.map(id=>s.counts[id]?1:4),rng);
  }
  if(a!==s.last||!s.left){
   reserve(s,a);
   if(s.total>=s.bonus.start&&a===1&&s.counts[8])s.bonus.pair??={subject:8,at:s.total+1};
  }
  if(s.mode!==mode||!s.left)s.left=5;
  s.mode=mode;s.left--;s.last=a;s.total++;s.hits[a]++;
  if(!s.counts[i]++){s.size++;s.types[a]++}
  if(rescue!=='off'&&(rates[2]||rates[3]))s.misses=levels[i]>=2?0:s.misses+1;
  s.log.push([mode,rescue,a,i]);
  extra(s,setting,sky);
  return i;
 }
 function restore(data,calendar=null){
  const legacy=data?.format==='QQ-safari-lab-1';
  const v3=data?.format==='QQ-safari-lab-3';
  if((!legacy&&!v3&&data?.format!=='QQ-safari-lab-2')||!Array.isArray(data.log)||data.log.length>10000)throw Error('試験記録ではありません');
  const b=v3?data.bonus:{start:data.log.length,seed:0,settings:[],pairAt:0};
  if(!b||!Number.isInteger(b.seed)||b.seed<0||b.seed>4294967295||
    !Number.isInteger(b.start)||b.start<0||b.start>data.log.length||
    !Array.isArray(b.settings)||b.settings.length!==data.log.length-b.start||
    !Number.isInteger(b.pairAt)||b.pairAt<0||b.pairAt>data.log.length)throw Error('追加抽選記録が不正です');
  const next=fresh(b.seed);
  if(calendar)next.pace=calendar.pace;
  next.bonus.start=b.start;
  next.start=legacy?data.log.length:data.start;
  if(next.start>next.bonus.start||!b.settings.every(n=>Number.isInteger(n)&&n>=0&&n<45))throw Error('試験開始位置または設定が不正です');
  if(!Number.isInteger(next.start)||next.start<0||next.start>data.log.length)throw Error('開始位置が不正です');
  for(const row of data.log){
   if(!Array.isArray(row)||row.length!==4)throw Error('記録が不正です');
   step(next,row[0],row[1],null,row,b.settings[next.total-b.start],calendar&&next.total>=calendar.start?SafariCalendar.decode(calendar.scenes[next.total-calendar.start]):null);
   if(next.total===b.pairAt){
    if(!next.bonus.pair)throw Error('親子の表示時点が不正です');
    next.bonus.pairAt=next.total;
   }
  }
  if(!legacy){
   if(!Array.isArray(data.observed)||data.observed.length!==3)throw Error('観察記録が不正です');
   for(const [j,n] of data.observed.entries()){
    if(n!==0&&(!Number.isInteger(n)||!next.ready[j]||n<next.ready[j].at||n>next.total))throw Error('観察時点が不正です');
    next.observed[j]=n;
   }
  }
  return next;
 }
 return {targets,sample,candidates,drawBonus,complete,exportTrial,keys,gates,levels,code,fresh,open,level,choices,pool,weights,step,restore};
})();

if(typeof document!=='undefined'&&document.getElementById('labMode')&&['route','linked'].includes(params.get('trial'))){
 const lab=SafariLab,linked=params.get('trial')==='linked';
 const mode=get('labMode'),rescue=get('labRescue'),note=get('labNote');
 let state=lab.fresh(crypto.getRandomValues(new Uint32Array(1))[0]),sequence=0;
 get('lab').hidden=false;
 get('labOne').hidden=get('labFive').hidden=linked;
 const names=['草原','水辺','アカシアの林','岩山','湿地','星降るサバンナ'];
 const cells=lab.keys.map((key,i)=>{
  mode.add(new Option(names[i]+'に固定',key));
  const cell=document.createElement('div');
  get('labAreas').append(cell);return cell;
 });
 function showAnimal(i){
  const key=lab.keys[Math.floor(i/8)],id=lab.code(i);
  if(area!==key)chooseArea(key);
  const stop=stops.findIndex(row=>row[3].some(a=>a[0]===id));
  if(stop!==current&&stop>=0)visit(stop);
  inspect(id);
 }
 const ids=['F01','F02','F03','F04','E01','E02','E03','E04'];
 const hints=['星の区域で夕方','星の区域で夜','星の区域で雨上がり','星の区域で通常5区域がLv.3',
  '草原でシマウマとヌーを発見し、移行期に観察','水辺でゾウを発見。再訪して親子の絵を表示後、水辺を観察','草原でライオンを発見','林でヒョウを発見'];
 const guideFor=i=>routes[i<4?'stars':'special'].guide[ids[i]];
 const setting=()=>get('labClimate').selectedIndex*9+get('fantasyHelp').selectedIndex+3*get('specialHelp').selectedIndex;
 function reveal(key,id){
  chooseArea(key);inspect(id);
  get('labBook').open=false;
  get('scene').scrollIntoView({block:'nearest'});
 }
 function refreshBonus(){
  const b=state.bonus,e=b.env;
  const fantasy=b.found.slice(0,4).filter(Boolean).length,special=b.found.slice(4).filter(Boolean).length;
  get('bonusCount').textContent='巡回図鑑 '+(state.size+fantasy+special)+' / 48　実在 '+state.size+' / 40　幻想 '+fantasy+' / 4　特別 '+special+' / 4';
  get('bonusWeather').textContent=e?['乾季','移行期','雨季','移行期'][e.season]+'・'+
   ({dawn:'朝',day:'昼',dusk:'夕方',night:'夜'})[e.time]+'・'+
   ({sun:'晴れ',cloud:'曇り',rain:'雨',after:'雨上がり'})[e.weather]:'次の観察から適用';
  get('bonusMiss').textContent='救済の対象外れ　幻想 '+b.misses[0]+'回 ／ 特別 '+b.misses[1]+'回';
 }
 function refreshBook(){
  if(!get('labBook').open)return;
  const list=get('labList');
  for(let i=0;i<48;i++){
   const normal=i<40,j=i-40;
   const key=normal?lab.keys[Math.floor(i/8)]:i<44?'stars':'special';
   const id=normal?lab.code(i):ids[j],row=routes[key].guide[id];
   const count=normal?state.counts[i]:state.bonus.found[j];
   const existing=list.children[i];
   if(existing&&existing.dataset.count===String(count))continue;
   if(normal&&count&&existing&&!existing.disabled){
    existing.querySelector('small').textContent=count+'回';
    existing.dataset.count=count;
    continue;
   }
   const tile=button('',()=>{
    if(normal){
     showAnimal(i);get('labBook').open=false;get('scene').scrollIntoView({block:'nearest'});
    }else reveal(key,id);
   });
   tile.disabled=!count;tile.dataset.entry=id;tile.dataset.count=count;
   const title=document.createElement('strong'),sub=document.createElement('small');
   title.textContent=(normal?'':i<44?'幻想　':'特別　')+(count?row[0]:'未発見');
   sub.textContent=count?(normal?count+'回':count+'回目に記録'):normal?names[Math.floor(i/8)]:hints[j];
   if(count){
    const img=new Image();img.alt='';img.loading='lazy';
    img.src='assets/safari/'+row[1]+'.webp';tile.append(img);
   }
   tile.append(title,sub);
   if(existing)existing.replaceWith(tile);else list.append(tile);
  }

 }
 get('labBook').ontoggle=refreshBook;
 get('skyTools').hidden=false;
 safariWatch();
 const updateSky=safariSky(()=>state.bonus.env);
 let keeper=null;
 const journal=safariJournal(lab,()=>state,()=>keeper?.save());
 function refresh(show){
  journal.refresh();
  refreshBonus();
  updateSky();
  refreshBook();
  const s=state;
  get('labCount').textContent='巡回試験　'+s.total+'回 ／ 実在 '+s.size+'種・全40種';
  cells.forEach((cell,i)=>{
   const lv=lab.level(s,i),h=document.createElement('strong');
   h.textContent=names[i]+(!lv?'':i===5?(lv===3?' 完了':' 開放'):' Lv.'+lv);
   mode.options[i+2].disabled=!lv;
   cell.classList.toggle('current',i===s.last);
   cell.replaceChildren(h,lv?s.hits[i]+'回'+(i===5?' ／ 目標3回':' ・ '+s.types[i]+'種'):
     i===5?'100回かつ24種':'あと'+(lab.gates[i]-s.total)+'回');
  });
  const last=s.log.at(-1);
  if(!last){get('labResult').textContent='草原から出発';return}
  const next=lab.choices(s,mode.value);
  const i=last[3],key=lab.keys[Math.floor(i/8)],id=lab.code(i);
  get('labResult').textContent=names[s.last]+' ／ '+routes[key].guide[id][0]+'（'+['N','UC','R','SR'][lab.levels[i]]+'）'+
   (s.last===5?'　元の区域で再表示':'')+'　次は'+(next.length>1?'ランダム':names[next[0]]);
  if(show)showAnimal(i);
 }
 function advance(n){
  try{
   if(state.total>=10000)throw Error();
   const steps=Math.min(n,10000-state.total);
   const before=state.total;
   for(let j=0;j<steps;j++)lab.step(state,mode.value,rescue.value,Math.random,null,setting());
   const notice=get('bonusNotice');notice.replaceChildren();
   state.bonus.found.forEach((n,i)=>{
    if(n>before)notice.append(button('新しい記録　'+guideFor(i)[0]+'を見る',()=>reveal(i<4?'stars':'special',ids[i])));
   });
   refresh(true);keeper?.save();
   note.textContent=(linked?'テスト連携中':'単独試験')+' ／ レア救済の対象外れ '+state.misses+'回';
  }catch{note.textContent='進行できません。試験は1万回までです。'}
 }
 mode.onchange=()=>refresh(false);
 get('labOne').onclick=()=>advance(1);
 get('labFive').onclick=()=>advance(5);
 if(linked)window.addEventListener('message',event=>{
  const m=event.data;
  if(event.origin!==location.origin||!window.opener||event.source!==window.opener||
     m?.type!=='QQ-route-107'||!Number.isSafeInteger(m.step)||m.step<=sequence)return;
  sequence=m.step;if(keeper)keeper.receive();else advance(1);
 });
 let history=[];
 function downloadTrial(data,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.download='QuietQuest-safari-'+name+'.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
 }
 function restoreHistory(list){
  if(!Array.isArray(list)||list.length>20)throw Error();
  const keys=new Set(),cards=[],records=[];
  for(const [index,item] of list.entries()){
   if(item?.format!=='QQ-safari-lab-3'||!item.log?.length)throw Error();
   const past=lab.restore(item),record=lab.exportTrial(past);
   const key=JSON.stringify(record);
   if(keys.has(key))throw Error();
   keys.add(key);records.push(record);
   const card=document.createElement('details'),title=document.createElement('summary');
   const report=safariHonors(lab,past);
   title.textContent=(index+1)+'周目　'+past.total+'回 ／ 図鑑 '+report.slots+'枠'+(lab.complete(past)?' ／ 世界完成':'');
   const labels=document.createElement('p'),book=document.createElement('p');
   labels.textContent='称号　'+report.goals.filter(g=>g[2]).map(g=>g[0]).join('・');
   const found=past.counts.flatMap((n,i)=>n?[routes[lab.keys[Math.floor(i/8)]].guide[lab.code(i)][0]+' ×'+n]:[]);
   past.bonus.found.forEach((n,i)=>{if(n)found.push(guideFor(i)[0])});
   book.textContent=found.join(' ／ ');
   card.append(title,labels,book,button('この周の試験JSONを保存',()=>downloadTrial(record,'round-'+(index+1))));
   cards.push(card);
  }
  history=records;
  get('pastRounds').replaceChildren(...cards);
  get('roundSummary').textContent='保管・周回・年度引継ぎ　保管 '+records.length+'件';
 }
 const archive={list:()=>history,restore:restoreHistory};
 get('saveRounds').onclick=()=>downloadTrial({format:'QQ-safari-rounds-1',archive:history,trial:lab.exportTrial(state)},'rounds');
 get('archiveRound').onclick=()=>{
  const out=get('roundNote');
  let allowed=!linked;
  try{if(linked)allowed=window.opener?.safariCanArchive(window)}catch{}
  if(!allowed||keeper&&!keeper.available()){out.textContent='活動を終了し、端末の保存完了後に操作してください。';return}
  if(!state.total||history.length>=20){out.textContent=state.total?'保管上限20件です。引継ぎJSONを保存してください。':'観察してから保管してください。';return}
  if(!confirm('現在の巡回試験を保管し、発見0回から始めますか？ 授業の記録は変わりません。'))return;
  try{
   restoreHistory([...history,lab.exportTrial(state)]);
   const settings=['auto',rescue.value,get('labClimate').value,get('fantasyHelp').value,get('specialHelp').value];
   applyRecord(lab.fresh(crypto.getRandomValues(new Uint32Array(1))[0]),settings);
   chooseArea('plain');keeper?.save();
   out.textContent=keeper?'端末の保存状態を確認してください。':'閉じる前に引継ぎJSONを保存してください。';
  }catch{out.textContent='保管できません。同一記録や保存状態を確認してください。'}
 };
 get('labSave').onclick=()=>{
  try{
   downloadTrial(lab.exportTrial(state),'trial-'+state.total);
  }catch{note.textContent='保存できませんでした。記録は画面に残っています。'}
 };
 function applyRecord(next,settings){
   state=next;mode.value=state.mode;rescue.value=state.log.at(-1)?.[1]||'fixed';
   const last=state.bonus.settings.at(-1)??1;
   get('labClimate').selectedIndex=Math.floor(last/9);
   get('fantasyHelp').selectedIndex=last%3;
   get('specialHelp').selectedIndex=Math.floor(last/3)%3;
   get('bonusNotice').replaceChildren();
   if(settings)settings.forEach((value,i)=>get(['labMode','labRescue','labClimate','fantasyHelp','specialHelp'][i]).value=value);
   refresh(true);
 }
 get('labLoad').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const before=state,total=before.total;
  try{
   if(file.size>15000000)throw Error();
   const input=JSON.parse(await file.text()),bundle=input?.format==='QQ-safari-rounds-1';
   const data=bundle?input.trial:input,next=lab.restore(data);
   if(bundle&&(total||history.length||data.format!=='QQ-safari-lab-3')){
    note.textContent='引継ぎは保管記録のない空の試験で行ってください。';return;
   }
   if(before!==state||total!==state.total){note.textContent='観察が進みました。停止中に再度お試しください。';return}
   if(keeper&&!keeper.canImport()){note.textContent='端末の試験記録を保護するため、空の試験にだけ読み込めます。';return}
   if(total&&!confirm('現在の試験記録を読み込んだ記録に置き換えますか？'))return;
   if(data.format!=='QQ-safari-lab-3')next.bonus.seed=crypto.getRandomValues(new Uint32Array(1))[0];
   if(bundle)restoreHistory(input.archive);
   applyRecord(next);keeper?.save();note.textContent='試験記録を復元しました。'+(data.format==='QQ-safari-lab-1'?'以前の観察目標は推定せず、次の再訪から記録します。':'');
  }catch{note.textContent='試験記録を読み込めません。現在の記録は維持しています。'}
 };
 refresh(false);note.textContent=linked?(window.opener?'連携準備完了':'教師画面から開いてください。'):'単独試験 ／ 授業の記録には加わりません。';
 if(linked&&params.get('keep')==='1'){
  note.textContent='保存先を確認中です。';
  let slot;
  try{slot=window.opener?.safariTrialSlot(window)}catch{}
  keeper=openSafariKeeper(slot,lab,()=>state,applyRecord,advance,archive);
 }
}

// One observer for three small scenes. Reading the notebook never calls step().
function safariJournal(lab,read,changed,classEntries=null){
 const get=id=>document.getElementById(id);
 const titles=['群れ','水飲み','親子','水辺の親子（抽選準備）'],container=get('fieldCards');
 const cards=titles.map(title=>{
  const card=document.createElement('article'),label=document.createElement('strong');
  const caption=document.createElement('small');
  label.textContent=title;
  card.append(label,caption);container.append(card);
  return {card,label,caption};
 });
 const updateHonors=classEntries?()=>{}:setupSafariHonors(lab,read);
 get('safariDiploma')?.addEventListener('close',resume);
 const viewed=(s,j)=>j===3?s.bonus.pairAt:s.observed[j];
 let owner;
 const zoom=get('fieldZoom');
 get('fieldClose').onclick=()=>zoom.close();
 zoom.onclose=()=>{get('fieldStage').replaceChildren();resume()};
 function expand(c){
  if(zoom.open)return;
  get('fieldZoomTitle').textContent=c.caption.textContent;
  const copy=c.scene.cloneNode(true);
  copy.removeAttribute('role');copy.removeAttribute('tabindex');copy.removeAttribute('aria-label');
  get('fieldStage').replaceChildren(copy);
  zoom.showModal();
 }
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   if(!entry.isIntersecting||entry.intersectionRatio<.75)continue;
   const node=entry.target;
   const j=cards.findIndex(c=>c.scene===node);
   if(j<0)continue;
   requestAnimationFrame(()=>{
    if(!node.isConnected||owner!==read()||document.hidden||zoom.open||get('safariDiploma')?.open||viewed(owner,j))return;
    const rect=node.getBoundingClientRect();
    if(!rect.width||!rect.height||rect.top< -rect.height*.25||rect.bottom>innerHeight+rect.height*.25)return;
    if(![...node.children].every(img=>img.naturalWidth&&img.getClientRects().length&&getComputedStyle(img).visibility==='visible'&&img.checkVisibility?.({opacityProperty:true})!==false))return;
    if(j===3)owner.bonus.pairAt=owner.total;else owner.observed[j]=owner.total;
    observer.unobserve(node);
    updateStatus();changed(j);
   });
  }
 },{threshold:.75});
 function updateStatus(){
  updateHonors();
  const s=read();
  cards.forEach(({label,card},j)=>{
   label.textContent=titles[j]+(viewed(s,j)?'　観察済み':'');
   if(j===3&&s.bonus.pair)cards[j].caption.textContent=s.bonus.found[5]?'特別観察を図鑑に記録しました':viewed(s,j)?'次の水辺の抽選から対象になります':'親子の絵を画面に表示しよう';
   card.classList.toggle('observed',!!viewed(s,j));
  });
  const done=s.observed.filter(Boolean).length;
  get('fieldProgress').textContent=lab.complete(s)?'巡回目標達成！　すべての区域が発展し、3つの場面を観察しました。':
   '観察目標 '+done+' / 3　・　発展した区域 '+lab.keys.slice(0,5).filter((_,i)=>lab.level(s,i)===3).length+' / 5　・　星の拠点 '+Math.min(3,s.hits[5])+' / 3';
 }
 function scene(j,record){
  const c=cards[j],s=read(),el=document.createElement('div');
  el.className='field-scene';el.dataset.goal=j;
  c.scene=el;
  const i=record.subject,key=lab.keys[Math.floor(i/8)];
  const [name,art]=classEntries?.[i]??routes[key].guide[lab.code(i)];
  const walk=i===0?'trail/zebra-step':'trail/gnu-step';
  function add(path,alt,x,y,w){
   const pic=new Image();pic.alt=alt;
   pic.style.cssText='left:'+x+'%;bottom:'+y+'%;width:'+w+'%';
   pic.src='assets/safari/'+path+'.webp';el.append(pic);
  }
  add(j===1||j===3?'water':'savanna','',0,0,100);
  if(j===0){
   for(const [x,y,w] of [[8,37,22],[32,33,25],[67,34,23],[17,8,34],[56,5,37]])add(walk,name,x,y,w);
  }else if(j===1){
   if(i!==8)add(art,name,6,14,30);
   add('trail/drink','鼻を口に運ぶゾウ',i===8?25:42,7,51);
  }else{
   add(art,name,39,12,49);
   add(i===8?'elephant-young':i===0?'zebra-young':'trail/gnu-young',name+'の子ども',10,8,28);
  }
  c.card.replaceChildren(c.label,el,c.caption);
  c.caption.textContent=j===0?name+'の群れ':j===3?'水辺の次の抽選から対象になります':j===2?name+'の親子':(i===8?'':name+'のそばで')+'水を飲むゾウ';
  Promise.all([...el.children].map(img=>img.decode())).then(()=>{
   if(!el.isConnected||read()!==s)return;
   el.tabIndex=0;el.setAttribute('role','button');
   el.setAttribute('aria-label',titles[j]+'の場面を拡大');
   el.onclick=()=>expand(c);
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();expand(c)}};
   if(!viewed(s,j))observer.observe(el);
  }).catch(()=>{
   if(!el.isConnected)return;
   const retry=document.createElement('button');
   retry.textContent='場面を再読込';retry.onclick=()=>scene(j,record);el.replaceWith(retry);
  });
 }
 function resume(){
  if(document.hidden||read()!==owner||zoom.open)return;
  cards.forEach(({scene:node},j)=>{
   if(node?.isConnected&&!viewed(owner,j)&&[...node.children].every(img=>img.naturalWidth)){
    observer.unobserve(node);observer.observe(node);
   }
  });
 }
 document.addEventListener('visibilitychange',resume);
 function refresh(){
  const s=read();
  if(owner!==s){
   if(zoom.open)zoom.close();
   observer.disconnect();owner=s;
   for(const c of cards){c.scene=null;c.card.replaceChildren(c.label,c.caption)}
  }
  cards.forEach((c,j)=>{
   if(c.scene)return;
   if(j===3){
    c.card.hidden=!s.bonus.pair;
    if(s.bonus.pair)scene(j,s.bonus.pair);
    return;
   }
   if(s.ready[j]){scene(j,s.ready[j]);return}
   const target=j===1?[8,11,12]:[0,1];
   c.caption.textContent=target.some(i=>s.counts[i])?(j===1?'水辺':'草原')+'の次の観察区間で登場':
    j===1?'水辺でゾウ、スイギュウ、ウォーターバックのどれかを発見しよう':'草原でシマウマかヌーを発見しよう';
  });
  updateStatus();
  landscape();
 }
 function landscape(){
  if(classEntries)return;
  const i=lab.keys.indexOf(area);
  const scene=get('scene');
  if(i<0||i>4){delete scene.dataset.development;return}
  scene.dataset.development=lab.level(read(),i);
 }
 document.addEventListener('safari-stop',landscape);
 return {refresh};
}
