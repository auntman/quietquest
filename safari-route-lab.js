'use strict';
// Candidate ordinals only. Neither the log nor its keys enter a classroom profile.
const SafariLab=(()=>{
 const gates=[0,12,28,48,72,100],keys=['plain','water','woods','ridge','marsh','stars'];
 const levels=[
  [0,0,2,3,0,1,1,2],[2,1,2,0,0,1,3,0],[1,0,2,0,0,1,3,2],
  [0,1,0,0,2,3,1,2],[2,0,0,1,1,3,0,2]
 ].flat();
 const code=i=>'S'+String(i+1).padStart(2,'0');
 const fresh=()=>({hits:Array(6).fill(0),counts:Array(40).fill(0),types:Array(5).fill(0),
  start:0,ready:[null,null,null],observed:[0,0,0],total:0,size:0,last:-1,left:0,mode:'auto',misses:0,log:[]});
 function open(s,i){return s.total>=gates[i]&&(i!==5||s.size>=24)}
 function level(s,i){
  if(!open(s,i))return 0;
  if(i===5)return s.hits[i]>=3?3:1;
  return s.hits[i]>=12&&s.types[i]>=5?3:s.hits[i]>=5?2:1;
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
 function exportTrial(s){
  return {format:'QQ-safari-lab-2',log:s.log,start:s.start,observed:s.observed};
 }
 function step(s,mode,rescue,rng=Math.random,replay=null){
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
  if(a!==s.last||!s.left)reserve(s,a);
  if(s.mode!==mode||!s.left)s.left=5;
  s.mode=mode;s.left--;s.last=a;s.total++;s.hits[a]++;
  if(!s.counts[i]++){s.size++;s.types[a]++}
  if(rescue!=='off'&&(rates[2]||rates[3]))s.misses=levels[i]>=2?0:s.misses+1;
  s.log.push([mode,rescue,a,i]);
  return i;
 }
 function restore(data){
  const legacy=data?.format==='QQ-safari-lab-1';
  if((!legacy&&data?.format!=='QQ-safari-lab-2')||!Array.isArray(data.log)||data.log.length>10000)throw Error('試験記録ではありません');
  const next=fresh();
  next.start=legacy?data.log.length:data.start;
  if(!Number.isInteger(next.start)||next.start<0||next.start>data.log.length)throw Error('開始位置が不正です');
  for(const row of data.log){
   if(!Array.isArray(row)||row.length!==4)throw Error('記録が不正です');
   step(next,row[0],row[1],null,row);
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
 return {complete,exportTrial,keys,gates,levels,code,fresh,open,level,choices,weights,step,restore};
})();

if(typeof document!=='undefined'&&['route','linked'].includes(params.get('trial'))){
 const lab=SafariLab,linked=params.get('trial')==='linked';
 const mode=get('labMode'),rescue=get('labRescue'),note=get('labNote');
 let state=lab.fresh(),sequence=0;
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
 function refreshBook(){
  if(!get('labBook').open)return;
  const entries=[];
  for(let i=0;i<40;i++){
   if(!state.counts[i])continue;
   const row=routes[lab.keys[Math.floor(i/8)]].guide[lab.code(i)];
   entries.push(button(row[0]+'　'+state.counts[i]+'回',()=>{
    showAnimal(i);get('labBook').open=false;
   }));
  }
  get('labList').replaceChildren(...entries.length?entries:['まだ発見していません。']);
 }
 get('labBook').ontoggle=refreshBook;
 const journal=safariJournal(lab,()=>state);
 function refresh(show){
  journal.refresh();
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
   for(let j=0;j<steps;j++)lab.step(state,mode.value,rescue.value);
   refresh(true);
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
  sequence=m.step;advance(1);
 });
 get('labSave').onclick=()=>{
  try{
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify(lab.exportTrial(state))],{type:'application/json'}));
   a.download='QuietQuest-safari-trial-'+state.total+'.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }catch{note.textContent='保存できませんでした。記録は画面に残っています。'}
 };
 get('labLoad').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const before=state,total=before.total;
  try{
   if(file.size>600000)throw Error();
   const data=JSON.parse(await file.text()),next=lab.restore(data);
   if(before!==state||total!==state.total){note.textContent='観察が進みました。停止中に再度お試しください。';return}
   if(total&&!confirm('現在の試験記録を読み込んだ記録に置き換えますか？'))return;
   state=next;mode.value=state.mode;rescue.value=state.log.at(-1)?.[1]||'fixed';
   refresh(true);note.textContent='試験記録を復元しました。'+(data.format==='QQ-safari-lab-1'?'以前の観察目標は推定せず、次の再訪から記録します。':'');
  }catch{note.textContent='試験記録を読み込めません。現在の記録は維持しています。'}
 };
 refresh(false);note.textContent=linked?(window.opener?'連携準備完了':'教師画面から開いてください。'):'単独試験 ／ 授業の記録には加わりません。';
}

// One observer for three small scenes. Reading the notebook never calls step().
function safariJournal(lab,read){
 const titles=['群れ','水飲み','親子'],container=get('fieldCards');
 const cards=titles.map(title=>{
  const card=document.createElement('article'),label=document.createElement('strong');
  const caption=document.createElement('small');
  label.textContent=title;
  card.append(label,caption);container.append(card);
  return {card,label,caption};
 });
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
    if(!node.isConnected||owner!==read()||document.hidden||zoom.open||owner.observed[j])return;
    const rect=node.getBoundingClientRect();
    if(!rect.width||!rect.height||rect.top< -rect.height*.25||rect.bottom>innerHeight+rect.height*.25)return;
    if(![...node.children].every(img=>img.naturalWidth&&img.getClientRects().length&&getComputedStyle(img).visibility==='visible'&&img.checkVisibility?.({opacityProperty:true})!==false))return;
    owner.observed[j]=owner.total;
    observer.unobserve(node);
    updateStatus();
   });
  }
 },{threshold:.75});
 function updateStatus(){
  const s=read();
  cards.forEach(({label,card},j)=>{
   label.textContent=titles[j]+(s.observed[j]?'　観察済み':'');
   card.classList.toggle('observed',!!s.observed[j]);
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
  const [name,art]=routes[key].guide[lab.code(i)];
  const walk=i===0?'trail/zebra-step':'trail/gnu-step';
  function add(path,alt,x,y,w){
   const pic=new Image();pic.alt=alt;
   pic.style.cssText='left:'+x+'%;bottom:'+y+'%;width:'+w+'%';
   pic.src='assets/safari/'+path+'.webp';el.append(pic);
  }
  add(j===1?'water':'savanna','',0,0,100);
  if(j===0){
   for(const [x,y,w] of [[8,37,22],[32,33,25],[67,34,23],[17,8,34],[56,5,37]])add(walk,name,x,y,w);
  }else if(j===1){
   if(i!==8)add(art,name,6,14,30);
   add('trail/drink','鼻を口に運ぶゾウ',i===8?25:42,7,51);
  }else{
   add(art,name,39,12,49);
   add(i===0?'zebra-young':'trail/gnu-young',name+'の子ども',10,8,28);
  }
  c.card.replaceChildren(c.label,el,c.caption);
  c.caption.textContent=j===0?name+'の群れ':j===2?name+'の親子':(i===8?'':name+'のそばで')+'水を飲むゾウ';
  Promise.all([...el.children].map(img=>img.decode())).then(()=>{
   if(!el.isConnected||read()!==s)return;
   el.tabIndex=0;el.setAttribute('role','button');
   el.setAttribute('aria-label',titles[j]+'の場面を拡大');
   el.onclick=()=>expand(c);
   el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();expand(c)}};
   if(!s.observed[j])observer.observe(el);
  }).catch(()=>{
   if(!el.isConnected)return;
   el.replaceWith(button('場面を再読込',()=>scene(j,record)));
  });
 }
 function resume(){
  if(document.hidden||read()!==owner||zoom.open)return;
  cards.forEach(({scene:node},j)=>{
   if(node?.isConnected&&!owner.observed[j]&&[...node.children].every(img=>img.naturalWidth)){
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
   if(s.ready[j]){scene(j,s.ready[j]);return}
   const target=j===1?[8,11,12]:[0,1];
   c.caption.textContent=target.some(i=>s.counts[i])?(j===1?'水辺':'草原')+'の次の観察区間で登場':
    j===1?'水辺でゾウ、スイギュウ、ウォーターバックのどれかを発見しよう':'草原でシマウマかヌーを発見しよう';
  });
  updateStatus();
  landscape();
 }
 function landscape(){
  const i=lab.keys.indexOf(area);
  const scene=get('scene');
  if(i<0||i>4){delete scene.dataset.development;return}
  scene.dataset.development=lab.level(read(),i);
 }
 document.addEventListener('safari-stop',landscape);
 return {refresh};
}
