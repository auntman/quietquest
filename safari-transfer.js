'use strict';
// A classroom snapshot only. Never promote a trial code or infer a birth or catalog entry.
const safariKey=id=>typeof id==='string'&&/^safari-[0-8]$/.test(id);
function safariSnapshot(q){
 const catalog=Object.fromEntries(Object.entries(q.catalog).filter(([id])=>id.startsWith('safari-')));
 return {format:'QuietQuest-safari-classroom',schema:1,world:q.worlds.safari??null,catalog};
}
function safariHasRecords(item){
 return !!item.world||Object.keys(item.catalog).length>0;
}
function safariSnapshotSummary(item){
 const w=item.world,entries=Object.values(item.catalog);
 const families=Object.values(w?.safariGrowth||{}).filter(r=>r.family);
 return (w?'世界の発見 '+w.total+'回・'+w.seen.length+'種類':'世界の記録なし')+
  ' ／ 親子 '+families.length+'種類 ／ 図鑑 '+entries.length+'種類・累計'+entries.reduce((n,x)=>n+x.count,0)+'回';
}
function checkSafariSnapshot(item){
 const fail=()=>{throw Error('サファリの記録に不正な値または未対応の項目があります。')};
 const fields=(o,keys)=>isObj(o)&&Object.keys(o).every(k=>keys.includes(k));
 if(item?.format!=='QuietQuest-safari-classroom'||item.schema!==1)
  throw Error('授業用のサファリ専用JSONを選んでください。全体バックアップ・巡回試験とは別の形式です。');
 if(!fields(item,['format','schema','catalog','world'])||!isObj(item.catalog)||!safariHasRecords(item))fail();
 const q=defaultProfile('復元前の検査');
 q.catalog=item.catalog;
 for(const [id,entry] of Object.entries(item.catalog)){
  if(!safariKey(id)||!fields(entry,['count','first'])||!Number.isSafeInteger(entry.count)||entry.count<1||
    typeof entry.first!=='string'||entry.first.length>40||!Number.isFinite(Date.parse(entry.first)))fail();
 }
 const w=item.world;
 if(w!==null){
  if(!fields(w,['seen','objects','total','safariGrowth'])||!Number.isSafeInteger(w.total)||w.total<0||
    !Array.isArray(w.seen)||!Array.isArray(w.objects)||!w.seen.every(safariKey)||
    new Set(w.seen).size!==w.seen.length||w.seen.length>w.total||w.objects.length>w.total||(w.total>0&&!w.seen.length))fail();
  const serials=new Set();
  for(const o of w.objects){
   if(!fields(o,['id','emoji','name','img','rarity','x','y','serial'])||!w.seen.includes(o.id)||(o.img!==undefined&&o.img!=='')||
     !Number.isInteger(o.rarity)||o.rarity<0||o.rarity>4||
     typeof o.serial!=='string'||!o.serial||o.serial.length>100||serials.has(o.serial))fail();
   serials.add(o.serial);
  }
  if(!validSafariGrowth(w))fail();
  for(const r of Object.values(w.safariGrowth||{})){
   if(!fields(r,['serial','seconds','family'])||(r.family&&!fields(r.family,['generation','seconds','trigger','bornAt'])))fail();
  }
  q.worlds.safari=w;
 }
 validate({schema:1,profiles:[q],active:q.id,rarity:[...DEFAULT_R]});
 return item;
}
let pendingSafari=null,safariRead=0,safariBusy=false;
function refreshSafariTransfer(){
 if(!$('safariTransfer'))return;
 ++safariRead;pendingSafari=null;
 $('safariImportCard').hidden=true;$('safariTransferNote').textContent='';
 if(!$('safariTransfer').open)return;
 const current=p&&safariSnapshot(p);
 $('safariTransferSummary').textContent=current?'選択中のセーブ「'+p.name+'」　'+safariSnapshotSummary(current):'';
 $('safariExport').disabled=!!run||!current||!safariHasRecords(current);
 $('safariImport').disabled=!!run||!writable||!current;
}
function safariConflict(item){
 if(safariHasRecords(safariSnapshot(p)))return 'このセーブにはサファリの記録があります。上書きせず、内容の確認だけを行います。';
 const serials=w=>[...(w?.objects||[]).map(o=>o.serial),
  ...Object.values(w?.safariGrowth||{}).flatMap(r=>[r.serial,r.family?.trigger])].filter(Boolean);
 const ids=new Set(serials(item.world));
 for(const other of data.profiles){
  if(other===p)continue;
  if(serials(other.worlds.safari).some(id=>ids.has(id))||
     Object.entries(item.catalog).some(([id,r])=>other.catalog[id]?.first===r.first))
   return '同じ発見記録が別のセーブにあります。重複集計を防ぐため復元しません。';
 }
 return '';
}
function showSafariIncoming(item){
 $('safariIncoming').textContent='ファイル内　'+safariSnapshotSummary(item);
 const rows=[];
 for(const a of items('safari')){
  const id=a.id,entry=item.catalog[id],w=item.world;
  if(!entry&&!w?.seen.includes(id))continue;
  const family=w?.safariGrowth?.[id]?.family;
  const mapped=SAFARI_TRAIL_KEYS[id];
  rows.push(el('li','',a.name+'　'+id+' ／ '+(mapped?'見本 '+mapped:'旧版のまま保持')+
   (w?.seen.includes(id)?' ／ 世界で発見済み':'')+(entry?' ／ 図鑑 '+entry.count+'回':'')+
   (family?' ／ 第'+family.generation+'世代':'')));
 }
 const list=el('ul');list.append(...rows);$('safariCompareIds').replaceChildren(list);
 const reason=safariConflict(item);
 $('safariImportRule').textContent=reason||'サファリの記録が空のため復元できます。他のテーマ・設定・活動履歴は変わりません。';
 $('safariApply').disabled=!!reason;$('safariImportCard').hidden=false;
}
function bindSafariTransfer(){
 const note=$('safariTransferNote');
 $('safariTransfer').ontoggle=refreshSafariTransfer;
 $('safariDiscard').onclick=refreshSafariTransfer;
 $('safariExport').onclick=()=>{
  if(!p||run||safariBusy)return;
  try{
   const item=checkSafariSnapshot(safariSnapshot(p));
   download('QuietQuest-safari-classroom-'+localDateStamp()+'.json',JSON.stringify(item),'application/json');
   note.textContent='専用JSONを作成しました。ダウンロード先をご確認ください。';
  }catch{note.textContent='専用JSONを作成できません。全体バックアップで保管してください。'}
 };
 $('safariImport').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file||run||!p||!writable||safariBusy)return;
  refreshSafariTransfer();
  const token=safariRead,profile=p;
  try{
   if(file.size>2*1024*1024)throw Error('専用JSONは2MBまでです。');
   const raw=await file.text();
   if(token!==safariRead||p!==profile||run||!writable)return;
   const item=checkSafariSnapshot(JSON.parse(raw));
   showSafariIncoming(item);pendingSafari={item,profile};
  }catch(error){if(token===safariRead)note.textContent=error instanceof SyntaxError?'JSONが壊れています。':error.message}
 };
 $('safariApply').onclick=async()=>{
  if(!pendingSafari||safariBusy||run||!writable||!ready)return;
  const {item,profile}=pendingSafari;
  if(profile!==p||safariConflict(item))return refreshSafariTransfer();
  if(!confirm('「'+p.name+'」にサファリの記録を復元しますか？'))return;
  const candidate={...p,worlds:{...p.worlds},catalog:{...p.catalog,...item.catalog}};
  if(item.world)candidate.worlds.safari=item.world;
  const next={...data,profiles:data.profiles.map(q=>q===profile?candidate:q)};
  safariBusy=true;$('app').inert=true;
  try{
   validate(next);
   if(!await persist(true,next)){
    note.textContent='保存に失敗しました。復元前の状態を維持しています。';return;
   }
   Object.assign(profile,candidate);lastFinal=null;refreshAll();
   note.textContent='サファリを復元しました。';
  }catch{note.textContent='復元内容の確認に失敗しました。'}
  finally{safariBusy=false;$('app').inert=false}
 };
}
