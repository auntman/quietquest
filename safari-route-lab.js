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
  total:0,size:0,last:-1,left:0,mode:'auto',misses:0,log:[]});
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
  if(s.mode!==mode||!s.left)s.left=5;
  s.mode=mode;s.left--;s.last=a;s.total++;s.hits[a]++;
  if(!s.counts[i]++){s.size++;s.types[a]++}
  if(rescue!=='off'&&(rates[2]||rates[3]))s.misses=levels[i]>=2?0:s.misses+1;
  s.log.push([mode,rescue,a,i]);
  return i;
 }
 function restore(data){
  if(data?.format!=='QQ-safari-lab-1'||!Array.isArray(data.log)||data.log.length>10000)throw Error('試験記録ではありません');
  const next=fresh();
  for(const row of data.log){
   if(!Array.isArray(row)||row.length!==4)throw Error('記録が不正です');
   step(next,row[0],row[1],null,row);
  }
  return next;
 }
 return {keys,gates,levels,code,fresh,open,level,choices,weights,step,restore};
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
 function refresh(show){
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
   a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'QQ-safari-lab-1',log:state.log})],{type:'application/json'}));
   a.download='QuietQuest-safari-trial-'+state.total+'.json';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  }catch{note.textContent='保存できませんでした。記録は画面に残っています。'}
 };
 get('labLoad').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const before=state,total=before.total;
  try{
   if(file.size>600000)throw Error();
   const next=lab.restore(JSON.parse(await file.text()));
   if(before!==state||total!==state.total){note.textContent='観察が進みました。停止中に再度お試しください。';return}
   if(total&&!confirm('現在の試験記録を読み込んだ記録に置き換えますか？'))return;
   state=next;mode.value=state.mode;rescue.value=state.log.at(-1)?.[1]||'fixed';
   refresh(true);note.textContent='試験記録を復元しました。';
  }catch{note.textContent='試験記録を読み込めません。現在の記録は維持しています。'}
 };
 refresh(false);note.textContent=linked?(window.opener?'連携準備完了':'教師画面から開いてください。'):'単独試験 ／ 授業の記録には加わりません。';
}
