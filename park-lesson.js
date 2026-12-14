'use strict';

// Optional teacher trial. The simple park stays in profile.worlds.park.
function freshPark(){
 return {...parkTrialWorld(),objects:[],visits:{},titles:{},activities:[],rescue:{discovery:0,upgrade:0}};
}
function emptyParkLab(){
 return {worlds:{park:freshPark()},parkIdentity:{id:'original',name:'最初の遊園地'},parkArchives:[]};
}
function validParkWorld(w){
 const nat=n=>Number.isSafeInteger(n)&&n>=0;
 const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
 const keys=(v,list)=>isObj(v)&&Object.keys(v).every(k=>list.includes(k));
 if(!keys(w,['total','objects','seen','counts','visits','titles','activities','amenities','rescue'])||
    !nat(w.total)||!Array.isArray(w.objects)||w.objects.length||!Array.isArray(w.seen)||new Set(w.seen).size!==w.seen.length||
    !keys(w.counts,w.seen)||!keys(w.visits,w.seen)||!keys(w.amenities,PARK_TRIAL_AMENITIES.map(a=>a.id))||
    !keys(w.rescue,['discovery','upgrade'])||![w.rescue.discovery,w.rescue.upgrade].every(n=>nat(n)&&n<=100))return false;
 let total=0;
 for(const id of w.seen){
  const i=items('park').findIndex(a=>a.id===id),n=w.counts[id],v=w.visits[id];
  if(i<0||!nat(n)||!n||w.total<PARK_TRIAL_UNLOCKS[i]+n||!keys(v,['auto','manual','first','last'])||
     !nat(v.auto)||!nat(v.manual)||v.auto+v.manual!==n||!date(v.first)||!date(v.last)||v.first>v.last)return false;
  total+=n;
 }
 if(total!==w.total||parkTrialPoints(w)<0||PARK_TRIAL_AMENITIES.some(a=>Object.hasOwn(w.amenities,a.id)&&(w.amenities[a.id]!==true||w.total<a.unlock)))return false;
 const earned=parkHonors(w).flatMap((a,i)=>a.earned?[String(i)]:[]);
 if(!keys(w.titles,earned)||!earned.every(i=>date(w.titles[i])))return false;
 return Array.isArray(w.activities)&&w.activities.length<=500&&w.activities.every(a=>
  keys(a,['date','name','seconds','auto','manual','built','upgraded','equipped'])&&date(a.date)&&typeof a.name==='string'&&a.name.length<=120&&
  [a.seconds,a.auto,a.manual,a.built,a.upgraded,a.equipped].every(nat)&&a.auto+a.manual<=total&&a.built<=9&&a.upgraded<=18&&a.equipped<=3&&a.built+a.upgraded<=a.auto+a.manual);
}
function validParkLab(q){
 const lab=q.parkLab;
 if(lab===undefined)return true;
 const entry=e=>isObj(e)&&typeof e.id==='string'&&e.id.length<=100;
 return isObj(lab)&&isObj(lab.worlds)&&entry(lab.parkIdentity)&&Array.isArray(lab.parkArchives)&&validWorldArchives(lab,'park')&&
  validParkWorld(lab.worlds.park)&&lab.parkArchives.every(e=>entry(e)&&validParkWorld(e.world));
}
function parkTrialActive(){
 return $('theme').value==='park'&&$('plEnable').checked&&!$('gameOff').checked;
}
function parkSaved(){return p.parkLab?.worlds.park}
function parkCurrent(){return run?.parkLab?run.world:parkSaved()}
function parkLabel(){return p.parkLab?.parkIdentity.name||'最初の遊園地'}
function parkScene(w){
 const quality=$('plQuality').value,low=quality==='light',time=$('plTime').value;
 const hour=new Date().getHours();
 return {trial:true,lesson:true,time:time==='auto'?(hour<6||hour>=19?'night':hour>=16?'sunset':'lake'):time,
  count:w.seen.length,ids:w.seen.slice(),levels:parkTrialLevels(w),amenities:{...w.amenities},guestGroups:parkTrialGuests(w),
  effects:quality!=='off'&&!low,visitors:!low&&$('plVisitors').checked,weather:low?'off':parkWeather(w.total,$('plWeather').value),
  eventMode:low||quality==='off'?'off':$('plEvent').value,wheelBoarding:$('plBoard').checked,ponyBoarding:$('plBoard').checked};
}
function parkProjection(r,w,hide){
 const quality=$('plQuality').value;
 return {parkPreview:hide?null:parkScene(w),parkMotion:quality==='natural'&&$('motion').value!=='still'?'natural':'still',parkPaused:!!(r?.paused||message?.pause)};
}
function parkTitlesNow(w){
 const changes=[];
 parkHonors(w).forEach((a,i)=>{
  if(a.earned&&!w.titles[i]){w.titles[i]=new Date().toISOString();changes.push(a.name)}
 });
 return changes;
}
function saveLessonPark(r){
 if(r.test||r.mode!=='continue')return;
 const lab=p.parkLab??=emptyParkLab();
 lab.worlds.park=structuredClone(r.world);
}
function parkNotice(r,text){
 const titles=parkTitlesNow(r.world);
 if(titles.length)text+=' ／ 称号 '+titles.join('・');
 r.discovery={text,serial:uid(),celebration:!!titles.length,until:performance.now()+(titles.length?7500:4200)};
 if(!r.test&&r.mode!=='single'){saveLessonPark(r);persist(true)}
 draw(true);
}
function lessonParkAward(r,manual,chosen){
 if(r.paused||message?.pause)return false;
 const w=r.world,options=items('park'),available=parkTrialCandidates(w.total).map(i=>options[i]);
 if(chosen&&!available.some(a=>a.id===chosen)){warn('まだ解放されていない施設です。');return false}
 const old=w.total,prior=w.seen.length;
 const change=parkTrialAward(w,data.rarity,Math.random,$('plManage').value,$('plRescue').value,num('plLimit',5,100,20),manual,chosen);
 const {item,fresh,level,improved,developed}=change;
 if(improved)r.parkStats.upgraded++;
 if(developed)r.parkStats.equipped++;
 r.parkStats.built+=w.seen.length-prior;
 if(manual)r.manual++;else r.auto++;
 r.recent.unshift({...item,manual});r.recent=r.recent.slice(0,5);
 if(!r.test&&r.mode!=='single'){
  const catalog=p.parkLabCatalog??={};
  catalog[item.id]=(catalog[item.id]||0)+1;
 }
 let note=item.name+(fresh?'を建設！':improved?'をLv.'+level+'に改良！':'　整備ポイント＋1');
 if(developed)note+=' ／ '+developed;
 if(parkTrialCandidates(w.total).length!==parkTrialCandidates(old).length){note+=' ／ 新しい施設を解放';updateSpecific()}
 parkNotice(r,note);playCue(item.rarity>=2?'rare':'arrival',523,.32);return true;
}
function parkEnd(r){
 r.world.activities.unshift({date:r.date,name:$('activity').value.slice(0,120),seconds:Math.round(r.elapsed),auto:r.auto,manual:r.manual,...r.parkStats});
 r.world.activities.length=Math.min(500,r.world.activities.length);
 saveLessonPark(r);
}
let parkBusy=false,parkPanelStamp='',parkPanelProfile,parkPanelWorld;
function parkPanel(force=false){
 const visible=$('theme').value==='park'&&!$('gameOff').checked;
 $('plControls').hidden=!visible;
 $('plEnable').disabled=!!run||!writable;
 if(!visible)return;
 const active=parkTrialActive();
 $('plBody').hidden=!active;
 if(!active)return;
 const w=parkCurrent(),lab=p.parkLab,locked=!!run||parkBusy||!writable;
 const stamp=[w?.total,Object.keys(w?.amenities||{}).join(),locked,run?.id,run?.paused,message?.pause,...PARK_OPTIONS.map(k=>$(k).value),$('plFacility').value,data.rarity.join()].join('|');
 if(!force&&parkPanelProfile===p&&parkPanelWorld===w&&parkPanelStamp===stamp)return;
 parkPanelStamp=stamp;parkPanelWorld=w;parkPanelProfile=p;
 const world=w||freshPark(),scene=parkScene(world);
 $('plState').textContent=(run&&(run.test||run.mode!=='continue')?'今回だけの園':parkLabel())+' ／ '+parkTrialStatus(world).replace('建設試行：','')+' ／ '+parkTrialEconomyText(world);
 $('plProgress').textContent=parkTrialGoal(world)+'　'+parkTrialAmenityText(world);
 $('plOdds').textContent=parkEnvironmentText(scene)+'　'+parkTrialRescueText(parkTrialRescuePlan(world,data.rarity,$('plRescue').value,$('plLimit').value));
 $('plImprove').disabled=!run?.parkLab||run.paused||!!message?.pause||$('plManage').value!=='select'||!parkTrialCanImprove(world,$('plFacility').value);
 $('plManagement').hidden=!!run;
 if(run)return;
 const list=lab?.parkArchives||[],full=list.length>=WORLD_ARCHIVE_LIMIT;
 $('plList').replaceChildren(...[lab?.parkIdentity||emptyParkLab().parkIdentity,...list].map((e,i)=>new Option((i?'保管　':'使用中　')+e.name+'（'+(i?e.world.total:world.total)+'回）',e.id)));
 $('plList').disabled=locked||!list.length;
 $('plRename').disabled=locked;
 $('plNew').disabled=$('plImport').disabled=locked||full;
 $('plCopy').disabled=$('plReset').disabled=locked||full||!w;
 $('plExport').disabled=parkBusy||!w;
 $('parkLook').disabled=!w;
 $('plLegacy').textContent='簡易版の園は別に保持（累計 '+(p.worlds.park?.total||0)+'回）。旧版の内訳・日時は推定しません。現在の園と保管分で最大50件。';
 $('plTotals').textContent='試験図鑑（複製・復元は加算しません）　'+items('park').map(a=>p.parkLabCatalog?.[a.id]?a.name+' '+p.parkLabCatalog[a.id]+'回':'？').join(' ／ ');
 $('plLog').replaceChildren(...world.activities.map(a=>el('li','',new Date(a.date).toLocaleString('ja-JP')+' '+a.name+' '+a.seconds+'秒　自動'+a.auto+' 手動'+a.manual+' 建設'+a.built+' 改良'+a.upgraded+' 整備'+a.equipped)));
 updateParkBook(w||null);
}
async function changePark(action,imported){
 if(!ready||run||!writable||parkBusy)return;
 const profile=p,lab=p.parkLab||emptyParkLab(),status=$('plStatus');
 const args={id:$('plList').value};
 try{
  if(action!=='select'){
   if(action==='reset'&&!confirm('今の園を記録ごと保管し、新しい周回を始めますか？'))return;
   const name=prompt('遊園地名（80文字以内）',{rename:parkLabel(),new:'新しい遊園地',copy:parkLabel()+'のコピー',reset:parkLabel()+'・次の周回',import:imported?.name}[action]);
   if(name===null)return;
   Object.assign(args,{id:uid(),name:name.trim(),world:imported?.world});
  }
  const next=worldTransition(lab,'park',action,args);
  const parkLab={parkIdentity:next.identity,parkArchives:next.archives,worlds:{park:['new','reset'].includes(action)?freshPark():next.world}};
  if(!profile.parkLab&&['new','import'].includes(action))parkLab.parkArchives=[];
  const candidate={...profile,parkLab};
  const snapshot={...data,profiles:data.profiles.map(q=>q===profile?candidate:q)};
  validate(snapshot);
  parkBusy=true;$('app').inert=true;
  if(!await persist(true,snapshot))throw Error('保存できませんでした。元の園を維持しています。');
  profile.parkLab=parkLab;lastFinal=null;status.textContent='「'+parkLabel()+'」を開きました。';
  updateSpecific();draw(true);
 }catch(error){status.textContent='変更できません。'+error.message}
 finally{parkBusy=false;$('app').inert=false;parkPanel(true)}
}
function bindParkLesson(){
 const add=(id,map)=>{for(const [key,label] of Object.entries(map))$(id).add(new Option(label,key))};
 add('plFacility',Object.fromEntries(PARK_TRIAL_AMENITIES.map(a=>[a.id,a.name+'（'+a.cost+'点）'])));
 document.body.append($('parkTheater'));
 $('plAlbum').append($('parkBook'));$('plViewing').append($('parkLook'));
 $('parkBook').querySelector('p').textContent='この園の施設を選ぶと、獲得日時と内訳を確認できます。';
 $('parkBook').querySelector('small').textContent='全9施設をLv.3にし、3設備を整備すると園名入りの達成証になります。';
 bindParkBook(parkSaved,()=>parkPicture(parkScene(parkSaved()||freshPark())),parkLabel);
 $('parkMotion').value='natural';
 bindParkTheater(()=>parkScene(parkSaved()||freshPark()));
 $('plEnable').onchange=()=>{lastFinal=null;updateSpecific();parkPanel(true);draw(true)};
 $('plFacility').onchange=()=>parkPanel(true);
 $('plImprove').onclick=()=>{
  if(!run?.parkLab||run.paused||message?.pause||$('plManage').value!=='select')return;
  const note=parkTrialImprove(run.world,$('plFacility').value);
  if(note){run.parkStats.equipped++;parkNotice(run,note)}
 };
 for(const action of ['Rename','Copy','New','Reset'])$('pl'+action).onclick=()=>changePark(action.toLowerCase());
 $('plList').onchange=()=>changePark('select');
 $('plExport').onclick=()=>{
  if(!run&&parkSaved())download('QuietQuest-park-'+localDateStamp()+'.json',JSON.stringify({format:'QuietQuest-park',schema:1,version:VERSION,name:parkLabel(),world:parkSaved()}),'application/json');
 };
 $('plImport').onchange=async e=>{
  const file=e.target.files?.[0],q=p,lab=p.parkLab;e.target.value='';
  if(!file||run||parkBusy||!writable)return;
  try{
   if(file.size>2*1024*1024)throw Error('2MBまで読み込めます。');
   const item=JSON.parse(await file.text());
   if(item?.format!=='QuietQuest-park'||item.schema!==1||!validWorldName(item.name)||!validParkWorld(item.world))throw Error('遊園地の記録が不正です。');
   if(q===p&&lab===p.parkLab&&!run)await changePark('import',item);
  }catch(err){$('plStatus').textContent='復元できません。'+err.message}
 };
 $('plNext').onclick=()=>{
  if(run)return;
  $('themeStatus').value='all';$('theme').value='kingdom';$('theme').dispatchEvent(new Event('input'));
 };
}
