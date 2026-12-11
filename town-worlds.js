'use strict';
const TOWN_ARCHIVE_LIMIT=49,TOWN_ACTIVITY_LIMIT=500;
function townPlain(x){return !!x&&typeof x==='object'&&!Array.isArray(x)}
function townInt(n){return Number.isSafeInteger(n)&&n>=0}
function townDate(s){return typeof s==='string'&&Number.isFinite(Date.parse(s))}
function townName(s){return typeof s==='string'&&!!s.trim()&&s.length<=80}
function townIdentity(q){return q.townIdentity||{id:'original',name:'最初の街'}}
function validTownArchives(q){
 const list=q.townArchives===undefined?[]:q.townArchives,active=q.townIdentity===undefined?townIdentity(q):q.townIdentity;
 if(!Array.isArray(list)||list.length>TOWN_ARCHIVE_LIMIT||!townPlain(active)||typeof active.id!=='string'||!active.id||!townName(active.name))return false;
 const ids=new Set([active.id]);for(const e of list){if(!townPlain(e)||typeof e.id!=='string'||!e.id||ids.has(e.id)||!townName(e.name)||!townPlain(e.world))return false;ids.add(e.id)}
 return true
}
function validTownRecords(w){
 const rec=w.townRecords,log=w.townActivities;
 if(rec!==undefined){
  if(!townPlain(rec)||!townInt(rec.baseTotal)||rec.baseTotal>w.total||!townPlain(rec.entries))return false;
  let sum=0;
  for(const [id,e] of Object.entries(rec.entries)){
   if(townIndex(id)<0||!w.seen.includes(id)||!townPlain(e)||!townInt(e.count)||e.count<1||!townInt(e.auto)||!townInt(e.manual)||e.auto+e.manual!==e.count||!townInt(e.improvements)||e.improvements>e.auto||e.improvements>townUpgradeCount(w,id)||!(e.first===null||townDate(e.first))||!townDate(e.last)||!Array.isArray(e.levels)||e.levels.length>2)return false;
   if(e.levels.some((v,i)=>!townPlain(v)||![2,3].includes(v.level)||v.level>townLevel(w,id)||!townDate(v.date)||(i>0&&v.level<=e.levels[i-1].level)))return false;
   sum+=e.count;
  }
  if(sum!==w.total-rec.baseTotal)return false;
 }
 if(log!==undefined&&(!Array.isArray(log)||log.length>TOWN_ACTIVITY_LIMIT||log.some(e=>!townPlain(e)||!townDate(e.date)||typeof e.name!=='string'||!townInt(e.seconds)||!townInt(e.auto)||!townInt(e.manual))))return false;
 return true
}
function townLogAward(w,id,{fresh=false,manual=false,improved=false,level=0,date=new Date().toISOString()}={}){
 const r=w.townRecords??={baseTotal:w.total-1,entries:{}};
 const e=r.entries[id]??={count:0,auto:0,manual:0,improvements:0,first:fresh?date:null,last:date,levels:[]};
 e.count++;e[manual?'manual':'auto']++;e.last=date;if(improved)e.improvements++;if(level)e.levels.push({level,date});
}
function townLogActivity(w,entry){const log=w.townActivities??=[];log.unshift(entry);if(log.length>TOWN_ACTIVITY_LIMIT)log.length=TOWN_ACTIVITY_LIMIT}
function townWorldTransition(q,action,{id,name,world}={}){
 const active=townIdentity(q),list=q.townArchives||[],current=q.worlds.town||makeWorld();
 if(action==='rename'){if(!townName(name))throw Error('街の名前が不正です');return {identity:{...active,name},archives:list,world:current}}
 if(action==='select'){
  const index=list.findIndex(e=>e.id===id);if(index<0)throw Error('街が見つかりません');
  const next=list[index],archives=list.slice();archives[index]={...active,world:current};
  return {identity:{id:next.id,name:next.name},archives,world:next.world};
 }
 if(!['new','copy','reset','import'].includes(action)||!townName(name)||typeof id!=='string'||!id||id===active.id||list.some(e=>e.id===id))throw Error('街の追加情報が不正です');
 const retain=!!q.worlds.town||!!q.townIdentity;
 if(retain&&list.length>=TOWN_ARCHIVE_LIMIT)throw Error('街は最大50件まで保存できます。');
 const next=action==='copy'?structuredClone(current):action==='import'?structuredClone(world):makeWorld();
 return {identity:{id,name},archives:retain?[...list,{...active,world:current}]:list.slice(),world:next};
}
function applyTownTransition(q,next){q.townIdentity=next.identity;q.townArchives=next.archives;q.worlds.town=next.world}
function townWorldRecordText(w,id){
 const e=w.townRecords?.entries[id],parts=townCanUpgrade(id)?['Lv.'+townLevel(w,id),'改良 '+townUpgradeCount(w,id)+'/5']:['景観枠'];
 if(!e)return parts.join(' ／ ')+' ／ 更新後の建設記録なし（旧記録の日時・回数は不明）';
 parts.push('更新後の建設 '+e.count+'回（自動'+e.auto+'・手動'+e.manual+'）','初回建設 '+(e.first?new Date(e.first).toLocaleString('ja-JP'):'旧版・日時不明'),'最終建設 '+new Date(e.last).toLocaleString('ja-JP'));
 if(townCanUpgrade(id))parts.push('更新後の改良加算 '+e.improvements+'回');
 for(const l of e.levels)parts.push('Lv.'+l.level+'到達 '+new Date(l.date).toLocaleString('ja-JP'));
 return parts.join(' ／ ')
}
function renderTownWorldList(){
 if(!p)return;const active=townIdentity(p),list=p.townArchives||[],sel=$('townWorldList');
 sel.replaceChildren(...[active,...list].map(e=>new Option(e.name,e.id)));sel.value=active.id;
 const locked=!!run||!writable,full=list.length>=TOWN_ARCHIVE_LIMIT;
 for(const id of ['townWorldList','townWorldRename'])$(id).disabled=locked;
 for(const id of ['townWorldNew','townWorldReset','townWorldCopy','townWorldImport'])$(id).disabled=locked||full;
 $('townWorldReset').disabled||=!p.worlds.town;$('townWorldCopy').disabled||=!p.worlds.town;$('townWorldExport').disabled=locked||!p.worlds.town;
 $('townWorldCount').textContent='保存 '+(1+list.length)+' / 50件';
}
function renderTownWorldCatalog(){
 const root=$('townWorldCatalogEntries'),history=$('townWorldHistory');
 if(!$('townWorldCatalog').open){root.replaceChildren();history.replaceChildren();return}
 const w=savedTown(),filter=$('townWorldFilter').value,found=items('town').filter(a=>w.seen.includes(a.id)&&(!filter||TOWN_DISTRICTS.find(d=>d.key===filter)?.indices.includes(townIndex(a.id))));
 root.replaceChildren(...(found.length?found.map(a=>{const tile=el('div','tile'),pic=el('img','forest-thumb');pic.src=townArt(a.id,townLevel(w,a.id),'day',$('townViewArtStyle').value);pic.alt=a.name;pic.loading='lazy';pic.onerror=()=>pic.replaceWith(el('div','symbol',a.emoji));tile.append(pic,el('b','',a.name),el('small','muted',townWorldRecordText(w,a.id)));return tile}):[el('p','muted','該当する施設の建設記録はありません。')]));
 $('townWorldRecordScope').textContent='累計建設 '+w.total+'回 ／ 詳細記録の開始前 '+(w.townRecords?.baseTotal??w.total)+'回（施設別内訳・日時は不明）';
 history.replaceChildren(...(w.townActivities?.length?w.townActivities.map(e=>el('p','',new Date(e.date).toLocaleString('ja-JP')+' ／ '+e.name+' ／ '+fmt(e.seconds)+' ／ 自動'+e.auto+'・手動'+e.manual)):[el('p','muted','この版以降の継続活動記録はまだありません。')]));
}
async function changeTownWorld(action){
 if(!ready||!writable||run)return;
 try{
  const active=townIdentity(p);let args={};
  if(action==='select')args.id=$('townWorldList').value;
  else{
   if(action==='reset'&&!confirm('現在の街を保管して、新しい街を開拓しますか？ 元の街と学級図鑑は保持します。'))return;
   const fallback=action==='rename'?active.name:action==='copy'?active.name+'のコピー':action==='reset'?active.name+'・次の周回':'新しい街';
   const name=prompt('街の名前',fallback)?.trim().slice(0,80);if(!name)return;args={id:uid(),name};
  }
  applyTownTransition(p,townWorldTransition(p,action,args));lastFinal=null;refreshAll();await persist(true);
 }catch(e){warn('街を変更できません：'+e.message)}
}
function exportTownWorld(){if(!p?.worlds.town||run)return;download('QuietQuest-town-'+localDateStamp()+'.json',JSON.stringify({format:'QuietQuest-town',schema:1,name:townIdentity(p).name,world:p.worlds.town}),'application/json')}
async function importTownWorld(event){
 const file=event.target.files?.[0];event.target.value='';if(!file||run||!writable)return;const profile=p;
 try{
  if(file.size>20*1024*1024)throw Error('20MBまで読み込めます');
  const item=JSON.parse(await file.text());if(item?.format!=='QuietQuest-town'||item.schema!==1||!townName(item.name))throw Error('街のバックアップ形式を確認してください');
  const probe=defaultProfile('読込確認');probe.worlds.town=item.world;validate({schema:1,profiles:[probe],active:probe.id,rarity:[...DEFAULT_R]});
  if(run||p!==profile||!writable)return;
  if(!confirm('「'+item.name+'」を別の街として追加しますか？ 現在の街と学級図鑑は保持します。'))return;
  applyTownTransition(p,townWorldTransition(p,'import',{id:uid(),name:item.name.trim(),world:item.world}));lastFinal=null;refreshAll();await persist(true)
 }catch(e){warn('街を読み込めませんでした：'+e.message)}
}
function bindTownWorlds(){
 for(const [id,action] of Object.entries({townWorldNew:'new',townWorldReset:'reset',townWorldCopy:'copy',townWorldRename:'rename'}))$(id).onclick=()=>changeTownWorld(action);
 $('townWorldList').onchange=()=>changeTownWorld('select');$('townWorldExport').onclick=exportTownWorld;$('townWorldImport').onchange=importTownWorld;
 $('townWorldCatalog').ontoggle=renderTownWorldCatalog;$('townWorldFilter').onchange=renderTownWorldCatalog;
}
