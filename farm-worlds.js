'use strict';

const FARM_HISTORY_LIMIT=500;
const FARM_TITLES={
 collected:'農場の探検家',harvested:'三つの実り',produced:'牧場と畑の名人',expanded:'農場の設計士'
};
function farmEarnTitle(world,key){
 const dates=world.farmTitleDates??={};
 dates[key]??=new Date().toISOString();
 return '称号「'+FARM_TITLES[key]+'」';
}
function farmLogDiscovery(world,id,fresh,manual){
 const date=new Date().toISOString();
 const records=world.farmRecords??={baseTotal:world.total-1,entries:{}};
 const entry=records.entries[id]??={first:fresh?date:null,auto:0,manual:0};
 entry.last=date;
 entry[manual?'manual':'auto']++;
}
function farmActivitySnapshot(world){
 const economy=farmEconomy(world);
 return {
  harvests:farmHarvests(world),
  products:Object.values(FARM_ANIMAL_PRODUCTS).reduce((sum,key)=>sum+(economy.produced[key]||0),0),
  upgrades:FARM_FACILITIES.reduce((sum,f)=>sum+farmFacilityLevel(world,f.id),0)
 };
}
function farmLogActivity(session,name){
 const {world,date,elapsed,auto,manual,farmStart}=session;
 const changes=farmActivitySnapshot(world);
 for(const key of Object.keys(changes))changes[key]-=farmStart[key];
 const log=world.farmActivities??=[];
 log.unshift({date,name,seconds:Math.round(elapsed),auto,manual,...changes});
 if(log.length>FARM_HISTORY_LIMIT)log.length=FARM_HISTORY_LIMIT;
}
function validFarmRecords(world){
 const number=n=>Number.isSafeInteger(n)&&n>=0;
 const date=s=>typeof s==='string'&&Number.isFinite(Date.parse(s));
 const {farmRecords:records,farmActivities:log,total,seen,objects}=world;
 if(!number(total)||seen.length>FARM_NAMES.length||new Set(seen).size!==seen.length||seen.length>total)return false;
 if(seen.some(id=>typeof id!=='string'||farmIndex(id)<0)||objects.some(o=>!seen.includes(o.id)))return false;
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
 if(world.farmTitleDates!==undefined){
  if(!isObj(world.farmTitleDates))return false;
  const achieved=farmMilestones(world);
  for(const [key,value] of Object.entries(world.farmTitleDates)){
   if(!Object.hasOwn(FARM_TITLES,key)||!achieved[key]||!date(value))return false;
  }
 }
 if(log===undefined)return true;
 return Array.isArray(log)&&log.length<=FARM_HISTORY_LIMIT&&log.every(e=>
  isObj(e)&&date(e.date)&&typeof e.name==='string'&&
  [e.seconds,e.auto,e.manual,e.harvests,e.products,e.upgrades].every(number)&&
  e.auto+e.manual<=total&&e.upgrades<=FARM_FACILITIES.length*2
 );
}

function renderFarmWorldList(){
 if(!p)return;
 const active=worldIdentity(p,'farm'),list=p.farmArchives||[];
 const selector=$('farmWorldList');
 selector.replaceChildren(...[active,...list].map((entry,i)=>{
  const world=i===0?p.worlds.farm:entry.world;
  return new Option((i===0?'使用中　':'保管 '+i+'　')+entry.name+'（収穫 '+(world?farmHarvests(world):0)+'回）',entry.id);
 }));
 selector.value=active.id;
 const locked=!!run||!writable||farmWorldBusy;
 const full=list.length>=WORLD_ARCHIVE_LIMIT;
 $('farmWorldCount').textContent='保存 '+(list.length+(p.worlds.farm?1:0))+' / '+(WORLD_ARCHIVE_LIMIT+1)+'件';
 $('farmWorldList').disabled=locked||!list.length;
 $('farmWorldRename').disabled=locked||!p.worlds.farm;
 $('farmWorldExport').disabled=!!run||!p.worlds.farm||farmWorldBusy;
 $('farmWorldImport').disabled=$('farmWorldNew').disabled=locked||full;
 $('farmWorldCopy').disabled=$('farmWorldReset').disabled=locked||full||!p.worlds.farm;
 $('farmNextTheme').disabled=locked;
}
function renderFarmRecords(){
 const world=p?.worlds.farm;
 const entries=$('farmDiscoveries'),history=$('farmActivities');
 entries.replaceChildren();history.replaceChildren();
 $('farmRecords').hidden=!world;
 if(!world||!$('farmRecords').open)return;
 const prior=world.farmRecords?.baseTotal??world.total;
 $('farmRecordScope').textContent='累計 '+world.total+'回 ／ 詳細記録の開始前 '+prior+'回（内訳・日時は不明）';
 const local=date=>new Date(date).toLocaleString('ja-JP');
 for(const item of items('farm')){
  const tile=el('div','tile');
  if(!world.seen.includes(item.id)){
   tile.append(el('b','','？'),el('small','muted','未発見'));
  }else{
   const entry=world.farmRecords?.entries[item.id];
   tile.append(el('b','',item.name));
   if(entry){
    tile.append(el('small','','記録開始後 '+(entry.auto+entry.manual)+'回（自動 '+entry.auto+'・手動 '+entry.manual+'）'),
     el('small','muted','初回 '+(entry.first?local(entry.first):'旧版・日時不明')),
     el('small','muted','最終 '+local(entry.last)));
   }else tile.append(el('small','muted','旧版で発見済み。回数・日時は不明です。'));
   if(farmCrop(item.id))tile.append(el('small','','収穫 '+farmEntry(world,item.id).harvests+'回'));
  }
  entries.append(tile);
 }
 if(!world.farmActivities?.length)history.append(el('p','muted','詳細記録の開始後に終了した活動はありません。'));
 for(const entry of world.farmActivities||[]){
  const row=el('div','farm-log-row');
  row.append(el('b','',entry.name||'農場の活動'),el('small','muted',local(entry.date)+' ／ '+fmt(entry.seconds)),
   el('span','','自動 '+entry.auto+'・手動 '+entry.manual+' ／ 収穫 '+entry.harvests+'・畜産物 '+entry.products+'・拡張 '+entry.upgrades));
  history.append(row);
 }
}

let farmWorldBusy=false;
async function changeFarmWorld(action,imported){
 if(!ready||!writable||run||farmWorldBusy)return;
 const profile=p,active=worldIdentity(profile,'farm'),status=$('farmWorldStatus');
 const args={};
 status.textContent='';
 if(action==='select')args.id=$('farmWorldList').value;
 else{
  if(action==='reset'&&!confirm('「'+active.name+'」を保管し、次の周回を始めますか？ 今の農場の発見記録・称号・設備は、農場を切り替えると再び見られます。'))return;
  const suggestions={rename:active.name,new:'新しい農場',copy:active.name+'のコピー',reset:active.name+'・次の周回',import:imported?.name};
  const name=prompt(action==='import'?'現在の農場を残し、別の農場として復元します。農場名を入力してください。':'農場名（80文字以内）',suggestions[action]);
  if(name===null)return;
  args.id=uid();args.name=name.trim();args.world=imported?.world;
 }
 try{
  const next=worldTransition(profile,'farm',action,args);
  const candidate={...profile,farmIdentity:next.identity,farmArchives:next.archives,worlds:{...profile.worlds,farm:next.world}};
  validate({schema:1,active:profile.id,profiles:[candidate],rarity:data.rarity});
  farmWorldBusy=true;
  $('app').inert=true;
  // Queue a complete candidate snapshot. Publish the new selection only after IndexedDB commits.
  const snapshot={...data,profiles:data.profiles.map(q=>q===profile?candidate:q)};
  if(!await persist(true,snapshot))throw Error('端末に保存できませんでした。元の農場を表示しています。');
  Object.assign(profile,candidate);
  lastFinal=null;
  $('farmImageStatus').textContent='';
  refreshAll();
  status.textContent='「'+next.identity.name+'」を開きました。';
 }catch(error){
  status.textContent='農場を変更できませんでした。'+error.message;
 }finally{
  farmWorldBusy=false;
  $('app').inert=false;
  renderFarmWorldList();
 }
}
function exportFarmWorld(){
 if(run||farmWorldBusy||!p?.worlds.farm)return;
 const backup={format:'QuietQuest-farm',schema:1,version:VERSION,name:worldIdentity(p,'farm').name,world:p.worlds.farm};
 download('QuietQuest-farm-'+localDateStamp()+'.json',JSON.stringify(backup),'application/json');
}
async function importFarmWorld(event){
 const file=event.target.files?.[0];
 event.target.value='';
 if(!file||!ready||!writable||run||farmWorldBusy)return;
 const profile=p,world=profile.worlds.farm;
 try{
  if(file.size>20*1024*1024)throw Error('20MBまで読み込めます。');
  const item=JSON.parse(await file.text());
  if(profile!==p||world!==p.worlds.farm||run||!writable||farmWorldBusy)return;
  if(item?.format!=='QuietQuest-farm'||item.schema!==1||!validWorldName(item.name)||!isObj(item.world)){
   throw Error('農場のバックアップ形式を確認してください。');
  }
  const probe=defaultProfile('読込確認');
  probe.worlds.farm=item.world;
  validate({schema:1,profiles:[probe],active:probe.id,rarity:[...DEFAULT_R]});
  await changeFarmWorld('import',item);
 }catch(error){
  $('farmWorldStatus').textContent='農場を読み込めませんでした。'+error.message;
 }
}
function bindFarmWorlds(){
 for(const action of ['New','Rename','Copy','Reset']){
  $('farmWorld'+action).onclick=()=>changeFarmWorld(action.toLowerCase());
 }
 $('farmWorldList').onchange=()=>changeFarmWorld('select');
 $('farmWorldImport').onchange=importFarmWorld;
 $('farmWorldExport').onclick=exportFarmWorld;
 $('farmRecords').ontoggle=renderFarmRecords;
 $('farmNextTheme').onclick=()=>{
  if(run||!writable||farmWorldBusy)return;
  if(!themeChoices().includes('flowers'))$('themeStatus').value='all';
  $('theme').value='flowers';
  $('theme').dispatchEvent(new Event('input'));
  selectTab('main');
 };
}
