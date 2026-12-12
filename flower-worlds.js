'use strict';

const FLOWER_HISTORY_LIMIT=500;
function flowerLogDiscovery(world,id,fresh,manual){
 const date=new Date().toISOString();
 const records=world.flowerRecords??={baseTotal:world.total-1,entries:{}};
 const entry=records.entries[id]??={first:fresh?date:null,auto:0,manual:0};
 entry.last=date;
 entry[manual?'manual':'auto']++;
}
function flowerActivitySnapshot(world){
 return {...flowerTotals(world),upgrades:FLOWER_FACILITIES.reduce((sum,f)=>sum+flowerFacilityLevel(world,f.id),0)};
}
function flowerLogActivity(session,name){
 const {world,date,elapsed,auto,manual,flowerStart}=session;
 const changes=flowerActivitySnapshot(world);
 for(const key of Object.keys(changes))changes[key]-=flowerStart[key];
 const log=world.flowerActivities??=[];
 log.unshift({date,name,seconds:Math.round(elapsed),auto,manual,...changes});
 if(log.length>FLOWER_HISTORY_LIMIT)log.length=FLOWER_HISTORY_LIMIT;
}
function validFlowerRecords(world){
 const number=n=>Number.isSafeInteger(n)&&n>=0;
 const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
 const {flowerRecords:records,flowerActivities:log,total,seen,objects}=world;
 if(!number(total)||seen.length>FLOWER_FILES.length||new Set(seen).size!==seen.length||seen.length>total)return false;
 if(seen.some(id=>typeof id!=='string'||flowerIndex(id)<0)||objects.some(o=>!seen.includes(o.id)))return false;
 if(records!==undefined){
  if(!isObj(records)||!number(records.baseTotal)||records.baseTotal>total||!isObj(records.entries))return false;
  let count=records.baseTotal;
  for(const [id,e] of Object.entries(records.entries)){
   if(!seen.includes(id)||!isObj(e)||!number(e.auto)||!number(e.manual)||e.auto+e.manual===0)return false;
   if(!date(e.last)||(e.first!==null&&!date(e.first)))return false;
   count+=e.auto+e.manual;
  }
  if(count!==total)return false;
 }
 if(log===undefined)return true;
 return Array.isArray(log)&&log.length<=FLOWER_HISTORY_LIMIT&&log.every(e=>
  isObj(e)&&date(e.date)&&typeof e.name==='string'&&
  [e.seconds,e.auto,e.manual,e.blooms,e.seeds,e.upgrades].every(number)&&
  e.auto+e.manual<=total&&e.upgrades<=FLOWER_FACILITIES.length*2
 );
}

function renderFlowerWorldList(){
 if(!p)return;
 const active=worldIdentity(p,'flowers'),list=p.flowersArchives||[];
 const selector=$('flowerWorldList');
 selector.replaceChildren(...[active,...list].map((entry,i)=>{
  const world=i===0?p.worlds.flowers:entry.world;
  return new Option((i===0?'使用中　':'保管 '+i+'　')+entry.name+'（開花 '+(world?flowerTotals(world).blooms:0)+'回）',entry.id);
 }));
 selector.value=active.id;
 const locked=!!run||!writable||flowerWorldBusy;
 const full=list.length>=WORLD_ARCHIVE_LIMIT;
 $('flowerWorldCount').textContent='保存 '+(list.length+(p.worlds.flowers?1:0))+' / '+(WORLD_ARCHIVE_LIMIT+1)+'件';
 $('flowerWorldList').disabled=locked||!list.length;
 $('flowerWorldRename').disabled=locked||!p.worlds.flowers;
 $('flowerWorldExport').disabled=!!run||!p.worlds.flowers||flowerWorldBusy;
 $('flowerWorldImport').disabled=$('flowerWorldNew').disabled=locked||full;
 $('flowerWorldCopy').disabled=$('flowerWorldReset').disabled=locked||full||!p.worlds.flowers;
 $('flowerNextTheme').disabled=locked;
}
function renderFlowerRecords(){
 const world=p?.worlds.flowers;
 const entries=$('flowerDiscoveries'),history=$('flowerActivities');
 entries.replaceChildren();history.replaceChildren();
 $('flowerRecords').hidden=!world;
 if(!world||!$('flowerRecords').open)return;
 const prior=world.flowerRecords?.baseTotal??world.total;
 $('flowerRecordScope').textContent='累計 '+world.total+'回 ／ 詳細記録の開始前 '+prior+'回（内訳・日時は不明）';
 const local=date=>new Date(date).toLocaleString('ja-JP');
 for(const item of items('flowers')){
  const tile=el('div','tile');
  if(!world.seen.includes(item.id)){
   tile.append(el('b','','？'),el('small','muted','未発見'));
  }else{
   const entry=world.flowerRecords?.entries[item.id];
   tile.append(el('b','',item.name));
   if(entry){
    tile.append(el('small','','記録開始後 '+(entry.auto+entry.manual)+'回（自動 '+entry.auto+'・手動 '+entry.manual+'）'),
     el('small','muted','初回 '+(entry.first?local(entry.first):'旧版・日時不明')),
     el('small','muted','最終 '+local(entry.last)));
   }else tile.append(el('small','muted','旧版で発見済み。回数・日時は不明です。'));
   if(flowerLiving(item.id)){
    const e=flowerEntry(world,item.id);
    tile.append(el('small','','開花 '+e.blooms+'回 ／ 採種 '+e.seeds+'回'));
   }
   const img=el('img');img.src=flowerArt(item.id,flowerLiving(item.id)?flowerStage(flowerEntry(world,item.id).units):'base',flowerColor(world,item.id));
   img.width=74;img.height=64;img.style.objectFit='contain';img.alt='';tile.prepend(img);
  }
  entries.append(tile);
 }
 if(!world.flowerActivities?.length)history.append(el('p','muted','詳細記録の開始後に終了した活動はありません。'));
 for(const entry of world.flowerActivities||[]){
  const row=el('div','farm-log-row');
  row.append(el('b','',entry.name||'庭園の活動'),el('small','muted',local(entry.date)+' ／ '+fmt(entry.seconds)),
   el('span','','自動 '+entry.auto+'・手動 '+entry.manual+' ／ 開花 '+entry.blooms+'・採種 '+entry.seeds+'・拡張 '+entry.upgrades));
  history.append(row);
 }
}

let flowerWorldBusy=false;
async function changeFlowerWorld(action,imported){
 if(!ready||!writable||run||flowerWorldBusy)return;
 const profile=p,active=worldIdentity(profile,'flowers'),status=$('flowerWorldStatus');
 const args={};
 status.textContent='';
 if(action==='select')args.id=$('flowerWorldList').value;
 else{
  if(action==='reset'&&!confirm('「'+active.name+'」を保管し、次の周回を始めますか？ 今の庭園の発見記録・称号・設備は、庭園を切り替えると再び見られます。'))return;
  const suggestions={rename:active.name,new:'新しい庭園',copy:active.name+'のコピー',reset:active.name+'・次の周回',import:imported?.name};
  const name=prompt(action==='import'?'現在の庭園を残し、別の庭園として復元します。庭園名を入力してください。':'庭園名（80文字以内）',suggestions[action]);
  if(name===null)return;
  args.id=uid();args.name=name.trim();args.world=imported?.world;
 }
 try{
  const next=worldTransition(profile,'flowers',action,args);
  const candidate={...profile,flowersIdentity:next.identity,flowersArchives:next.archives,worlds:{...profile.worlds,flowers:next.world}};
  validate({schema:1,active:profile.id,profiles:[candidate],rarity:data.rarity});
  flowerWorldBusy=true;
  $('app').inert=true;
  // Queue a complete candidate snapshot. Publish the new selection only after IndexedDB commits.
  const snapshot={...data,profiles:data.profiles.map(q=>q===profile?candidate:q)};
  if(!await persist(true,snapshot))throw Error('端末に保存できませんでした。元の庭園を表示しています。');
  Object.assign(profile,candidate);
  lastFinal=null;
  $('flowerImageStatus').textContent='';
  refreshAll();
  status.textContent='「'+next.identity.name+'」を開きました。';
 }catch(error){
  status.textContent='庭園を変更できませんでした。'+error.message;
 }finally{
  flowerWorldBusy=false;
  $('app').inert=false;
  renderFlowerWorldList();
 }
}
function exportFlowerWorld(){
 if(run||flowerWorldBusy||!p?.worlds.flowers)return;
 const backup={format:'QuietQuest-flowers',schema:1,version:VERSION,name:worldIdentity(p,'flowers').name,world:p.worlds.flowers};
 download('QuietQuest-flowers-'+localDateStamp()+'.json',JSON.stringify(backup),'application/json');
}
async function importFlowerWorld(event){
 const file=event.target.files?.[0];
 event.target.value='';
 if(!file||!ready||!writable||run||flowerWorldBusy)return;
 const profile=p,world=profile.worlds.flowers;
 try{
  if(file.size>20*1024*1024)throw Error('20MBまで読み込めます。');
  const item=JSON.parse(await file.text());
  if(profile!==p||world!==p.worlds.flowers||run||!writable||flowerWorldBusy)return;
  if(item?.format!=='QuietQuest-flowers'||item.schema!==1||!validWorldName(item.name)||!isObj(item.world)){
   throw Error('庭園のバックアップ形式を確認してください。');
  }
  const probe=defaultProfile('読込確認');
  probe.worlds.flowers=item.world;
  validate({schema:1,profiles:[probe],active:probe.id,rarity:[...DEFAULT_R]});
  await changeFlowerWorld('import',item);
 }catch(error){
  $('flowerWorldStatus').textContent='庭園を読み込めませんでした。'+error.message;
 }
}
function bindFlowerWorlds(){
 for(const action of ['New','Rename','Copy','Reset']){
  $('flowerWorld'+action).onclick=()=>changeFlowerWorld(action.toLowerCase());
 }
 $('flowerWorldList').onchange=()=>changeFlowerWorld('select');
 $('flowerWorldImport').onchange=importFlowerWorld;
 $('flowerWorldExport').onclick=exportFlowerWorld;
 $('flowerRecords').ontoggle=renderFlowerRecords;
 $('flowerNextTheme').onclick=()=>{
  if(run||!writable||flowerWorldBusy)return;
  if(!themeChoices().includes('park'))$('themeStatus').value='all';
  $('theme').value='park';
  $('theme').dispatchEvent(new Event('input'));
  selectTab('main');
 };
}
