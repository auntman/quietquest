
'use strict';
const SCOPE='quietquest-v1:'+location.pathname.replace(/index\.html$/,'').replace(/\/$/,'')+'/', VERSION='0.8.196-beta', $=id=>document.getElementById(id), el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), num=(id,min,max,def)=>{const raw=$(id).value;return raw!==''&&Number.isFinite(+raw)?clamp(+raw,min,max):def}, uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2), fmt=s=>s===Infinity?'∞':`${String(Math.floor(Math.ceil(Math.max(0,s))/60)).padStart(2,'0')}:${String(Math.ceil(Math.max(0,s))%60).padStart(2,'0')}`, today=()=>new Date().toLocaleDateString('ja-JP');
const R=['ノーマル','アンコモン','レア','激レア','伝説'], RC=['#8e9999','#48a575','#4a8bda','#a36cce','#d6a337'], DEFAULT_R=[55,25,14,5,1];
const PARK_OPTIONS=['plManage','plRescue','plLimit','plTime','plWeather','plEvent','plQuality','plVisitors','plBoard'];
const configIds=['activity','theme','mode','minutes','interval','first','variation','gameOff','timerLink','levels','quiet','loud','grace','penalty','midRate','slowRate','decayRate','layout','gauge','motion','effect','daylight','noticeMode','showClock','showCount','showSound','showDiscovery','goal','tasks','avatarLabels','avatarRepeat','messageStyle','messageTime','messagePause','forestVisit','forestRescue','forestDay','forestDayLength','forestSeason','forestWeather','forestReaction','forestLimit','forestFact','forestCamera','forestPriority','forestFocus','forestReview','forestQuality','forestOpen','growRate','specialDifficulty','specialAssist','noticeSeconds','noticeFilter','themeStatus','eventMode','habitatVisit',...['safari','aquarium','insects','ice'].flatMap(k=>[k+'Reaction',k+'Quality']),'safariStyle','classPace','classFantasy','classSpecial','classFocus','classAge','classZone','classHelp','classClimate','insectGrowRate','iceDayMode','iceFact','iceSeasonMode','townLifeMode','townDistrict','townSeason','townWeather','townQuality','townArtStyle','townRescueMode','townRescueThreshold','farmArtStyle','farmGrowRate','farmManageMode','farmDayMode','farmDayMinutes','farmSeason','farmWeather','farmQuality','farmZone','farmLifeMode','farmRescueMode','farmRescueThreshold','flowerGrowRate','flowerManageMode','flowerSeason','flowerWeather','flowerQuality','flowerLifeMode','flowerRescueMode','flowerRescueThreshold',...PARK_OPTIONS,...AUDIO_CHANNELS.map(key=>'audio-'+key)];
const defaultProfile=name=>({id:uid(),name,catalog:{},worlds:{},avatars:[],history:[],config:{},favorites:[]});
let db=null, data=null, p=null, ready=false, writable=true, saveChain=Promise.resolve(), saveTimer, dirty=false; let settings={}, run=null, source='none', stream=null, ctx=null, analyser=null, samples=null, vol=null, smooth=null, micPending=false, calibrating=false, calibration=[], lastTick=performance.now(), lastBroadcast=0, message=null, lastSeen=0, messageSerial=0, projectWindow=null, channel=null, lockRelease=null, switching=false;
const warn=t=>{$('alert').textContent=t;$('alert').hidden=!t}; const readConfig=()=>Object.fromEntries(configIds.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value])); const applyConfig=c=>{for(const id of configIds){if(!Object.hasOwn(c,id))continue;const n=$(id);if(n.type==='checkbox')n.checked=!!c[id];else {n.value=c[id];if(n.tagName==='SELECT'&&n.selectedIndex<0)n.value=settings[id]||n.options[0]?.value||'';}}normalize();updateSpecific()};
const themeStatus=key=>['forest','safari','aquarium','insects','ice','town','farm','flowers','class'].includes(key)?'開発中':'簡易版';
function themeChoices(){
 const status=$('themeStatus').value;
 return Object.keys(T).filter(k=>status==='all'||themeStatus(k)===status);
}
function filterThemes(){
 const keys=themeChoices(),select=$('theme');
 for(const opt of select.options)opt.hidden=!keys.includes(opt.value);
 if(keys.length&&!keys.includes(select.value))select.value=keys[0];
 select.parentElement.hidden=!keys.length;
 $('themeEmpty').hidden=!!keys.length;
 $('themeStatus').disabled=!!run||!writable;
 $('start').disabled=!!run||!writable||(!keys.length&&!$('gameOff').checked);
 for(const id of ['dailyTheme','randomTheme'])$(id).disabled=!!run||!writable||!keys.some(k=>k!=='class');
}
function normalize(){filterThemes();if(!Object.hasOwn(T,$('theme').value))$('theme').value='forest';if(+$('quiet').value>=+$('loud').value)$('loud').value=Math.min(100,+$('quiet').value+1);$('quietLabel').textContent=$('quiet').value;$('loudLabel').textContent=$('loud').value;$('loudWrap').hidden=$('levels').value==='2';}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open(SCOPE+'db',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function getDB(){return new Promise((resolve,reject)=>{const r=db.transaction('state').objectStore('state').get('main');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function persist(immediate=false,state=data){if(!ready||!writable||!db)return Promise.resolve(false);if(!immediate){dirty=true;clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist(true),300);return Promise.resolve(true)}clearTimeout(saveTimer);dirty=false;const snapshot=structuredClone(state);$('saveStatus').textContent='保存中';saveChain=saveChain.catch(()=>{}).then(()=>new Promise((resolve,reject)=>{const tx=db.transaction('state','readwrite');tx.objectStore('state').put(snapshot,'main');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})).then(()=>{$('saveStatus').textContent='端末内保存済み';return true}).catch(e=>{warn('保存できませんでした。バックアップを保存してください：'+e.message);$('saveStatus').textContent='保存失敗';return false});return saveChain}
function newData(){const q=defaultProfile('マイ学級');return {schema:1,active:q.id,profiles:[q],rarity:[...DEFAULT_R],dark:false}}
const isObj=x=>x&&typeof x==='object'&&!Array.isArray(x), str=(x,n=200)=>typeof x==='string'?x.slice(0,n):'', safeImg=x=>typeof x==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x)&&x.length<500000;
function validate(d){if(!isObj(d)||d.schema!==1||!Array.isArray(d.profiles)||!d.profiles.length||d.profiles.length>50||!Array.isArray(d.rarity)||d.rarity.length!==5||d.rarity.some(x=>!Number.isFinite(x)||x<0||x>100)||Math.abs(d.rarity.reduce((a,b)=>a+b,0)-100)>1e-6)throw Error('対応するバックアップではありません');let ids=new Set();for(const q of d.profiles){if(q&&Object.hasOwn(q,"insect50"))InsectClass.restore(q.insect50);if(q&&Object.hasOwn(q,"insectRounds"))InsectClass.validateRounds(q.insectRounds);if(q&&['safari48','safari48Rounds','safariCards','safariPhotos48'].some(k=>Object.hasOwn(q,k)))SafariClass.validateProfile(q);if(!isObj(q)||typeof q.id!=='string'||ids.has(q.id)||typeof q.name!=='string'||!isObj(q.catalog)||!isObj(q.worlds)||!isObj(q.config)||!Array.isArray(q.avatars)||q.avatars.length>150||!Array.isArray(q.history)||!Array.isArray(q.favorites))throw Error('セーブデータの構造が不正です');if(q.parkLab!==undefined&&!validParkLab(q)||q.parkLabCatalog!==undefined&&(!isObj(q.parkLabCatalog)||Object.entries(q.parkLabCatalog).some(([id,n])=>!/^park-[0-8]$/.test(id)||!Number.isSafeInteger(n)||n<1)))throw Error('試験用の遊園地データが不正です');if(!validEvents(q))throw Error('イベント記録が不正です');ids.add(q.id);let aIds=new Set();for(const a of q.avatars){if(!isObj(a)||typeof a.id!=='string'||aIds.has(a.id)||typeof a.name!=='string'||typeof a.emoji!=='string'||(a.img&&!safeImg(a.img)))throw Error('キャラクターデータが不正です');aIds.add(a.id)}const archives=q.forestArchives??[];if(!validWorldArchives(q,'aquarium'))throw Error('保管した水族館の一覧が不正です');if(!validWorldArchives(q,'flowers'))throw Error('保存された庭園の一覧が不正です');if(!validWorldArchives(q,'farm'))throw Error('保存された農場の一覧が不正です');if(!validWorldArchives(q,'town'))throw Error('保存された街の一覧が不正です');
 if(!Array.isArray(archives)||archives.some(x=>!isObj(x)||typeof x.id!=='string'||!x.id||typeof x.name!=='string'||!x.name.trim()||x.name.length>80)||new Set(archives.map(x=>x.id)).size!==archives.length)throw Error('保存された森の一覧が不正です');
 if(q.forestIdentity!==undefined&&(!isObj(q.forestIdentity)||typeof q.forestIdentity.id!=='string'||!q.forestIdentity.id||archives.some(x=>x.id===q.forestIdentity.id)||typeof q.forestIdentity.name!=='string'||!q.forestIdentity.name.trim()||q.forestIdentity.name.length>80))throw Error('使用中の森が不正です');
 for(const [key,w] of [...Object.entries(q.worlds),...(q.aquariumArchives||[]).map(x=>['aquarium',x.world]),...archives.map(x=>['forest',x.world]),...(q.flowersArchives||[]).map(x=>['flowers',x.world]),...(q.farmArchives||[]).map(x=>['farm',x.world]),...(q.townArchives||[]).map(x=>['town',x.world])]){if(!Object.hasOwn(T,key)||!isObj(w)||!Array.isArray(w.objects)||w.objects.length>150||!Array.isArray(w.seen)||!Number.isFinite(w.total)||w.total<0||w.objects.some(o=>!isObj(o)||typeof o.id!=='string'||typeof o.emoji!=='string'||typeof o.name!=='string'||!Number.isFinite(o.x)||!Number.isFinite(o.y)||(o.img&&!safeImg(o.img))))throw Error('世界データが不正です');if(key==='town'&&(!validTownBuild(w)||!validTownRecords(w)||!validTownRescue(w)))throw Error('街づくりの建設・改良記録が不正です');if(key==='flowers'&&(!validFlowerLife(w)||!validFlowerDecor(w)||!validFlowerRescue(w)||!validFlowerTitles(w)||!validFlowerRecords(w)))throw Error('庭園の育成記録が不正です');if(key==='farm'&&(!validFarmLife(w)||!validFarmEconomy(w)||!validFarmRescue(w)||!validFarmRecords(w)))throw Error('農場の育成記録が不正です');if(key==='safari'&&!validSafariGrowth(w))throw Error('サファリの成長記録が不正です');if(key==='ice'&&!validIceLife(w))throw Error('氷の世界の成長記録が不正です');if(key==='insects'&&!validInsectLife(w))throw Error('昆虫の成長記録が不正です');if(key==='aquarium'){FreshLesson.validateBook(w.freshLesson1);FreshTank.check(w.freshTank1);FantasyTank.validate(w.fantasy1);AquariumSpecial.validate(w.special1);AquariumHabitat.validate(w.habitat1,w.habitatLog1);AquariumEnvironment.validate(w.marine1);AquariumGoals.validate(w.aquaGoals1);FreshTank.checkTropical(w.tropical1);Reef.validate(w)}if(key==='forest'&&w.forestAwardDates!==undefined){
  const dates=w.forestAwardDates;
  if(!isObj(dates)||Array.isArray(dates)||Object.entries(dates).some(([id,date])=>
     ![...FOREST_TITLES,...FOREST_GOALS].some(t=>t.id===id)||typeof date!=='string'||!Number.isFinite(Date.parse(date))))throw Error('森の達成日時が不正です');
 }
 if(key==='forest'&&!validForestRecords(w))throw Error('森の発見・活動記録が不正です');if(key==='forest'&&w.forestGarden!==undefined&&!validGarden(w.forestGarden))throw Error('森の植生・目標が不正です');if(key==='forest'&&w.forestPopulation!==undefined){const pop=w.forestPopulation;if(!isObj(pop)||!Number.isFinite(pop.clock)||pop.clock<0||!Array.isArray(pop.entries))throw Error('森の個体台帳が不正です');const ids=new Set();for(const e of pop.entries){if(!isObj(e)||typeof e.id!=='string'||!e.id||ids.has(e.id)||!forestKnown(e.species)||!w.seen.includes(e.species)||!Number.isFinite(e.joined)||e.joined<0||e.joined>pop.clock||(e.lifeStart!==undefined&&(typeof e.lifeStart!=='boolean'||(e.lifeStart&&!Object.hasOwn(FOREST_LIFECYCLES,e.species)))))throw Error('森の個体データが不正です');ids.add(e.id)}}}for(const v of Object.values(q.catalog)){if(!isObj(v)||!Number.isFinite(v.count)||v.count<0||typeof v.first!=='string')throw Error('図鑑データが不正です')}for(const h of q.history){if(!isObj(h)||typeof h.date!=='string'||typeof h.activity!=='string'||!Number.isFinite(h.elapsed)||!Number.isFinite(h.auto)||!Number.isFinite(h.manual)||!(h.rate===null||Number.isFinite(h.rate)))throw Error('活動履歴が不正です')}for(const f of q.favorites){if(!isObj(f)||typeof f.name!=='string'||!isObj(f.config))throw Error('お気に入りが不正です')}}if(d.trash!==undefined){
 if(!Array.isArray(d.trash))throw Error('ごみ箱の形式が不正です');
 for(const entry of d.trash){
  const profile=entry?.profile;
  if(!profile||ids.has(profile.id)||typeof entry.date!=='string'||!Number.isFinite(Date.parse(entry.date)))throw Error('ごみ箱のセーブが不正です');
  validate({schema:1,profiles:[profile],active:profile.id,rarity:d.rarity});ids.add(profile.id);
 }
}if(!d.profiles.some(q=>q.id===d.active))throw Error('選択中のセーブが不明です');return d}
function selectProfile(id){$('insect50').checked=false;InsectClass.reset();$('tankZone').value='fresh';$('freshTank').checked=false;$('freshEnable').checked=false;SafariClass.reset();$('plEnable').checked=false;$('plStatus').textContent='';$('farmWorldStatus').textContent='';$('farmImageStatus').textContent='';p=data.profiles.find(q=>q.id===id)||data.profiles[0];data.active=p.id;SafariClass.book();applyConfig({...settings,...p.config});message=null;refreshAll();persist()}
function refreshProfiles(){refreshSafariTransfer();refreshTrash();const s=$('profile');s.replaceChildren(...data.profiles.map(q=>new Option(q.name,q.id)));s.value=p.id;const f=$('favorites');f.replaceChildren(new Option('お気に入りを選択',''),...p.favorites.map((q,i)=>new Option(q.name,i)))}
function storeConfig(){if(!ready||!writable||switching)return;p.config=readConfig();persist();}
function refreshAll(){refreshEvents();refreshProfiles();updateSpecific();renderCatalog();renderAvatars();renderHistory();renderRarity();renderForestTitles();renderTownTitles();if(!$('tab-town-view').hidden)renderTownViewing();if(!$('tab-farm-view').hidden)renderFarmViewing();if(!$('tab-flower-view').hidden)renderFlowerViewing();if(!$('tab-population').hidden)renderForestPopulation(true);if(!$('tab-viewing').hidden)renderForestViewing();draw(true)}
function updateSpecific(){if(run?.insect50)return InsectClass.options(run.insect50);if(run?.freshTank)return FreshTank.options();if(run?.safari48)return SafariClass.options(run.safari48);const key=run?.theme||$('theme').value;const a=run?.parkLab?parkTrialCandidates(run.world.total).map(i=>items('park')[i]):key==='class'?(run?.participants||p?.avatars||[]).filter(x=>x.active!==false):items(key).filter(x=>!Object.hasOwn(SEASON_RECORDS,x.id));$('specific').replaceChildren(...a.map(x=>new Option(x.name,x.id)))}
function makeWorld(){return {total:0,objects:[],seen:[]}}
function startRun(){if(forestSaving||parkBusy||$('parkTheater').open)return;if(!themeChoices().length&&!$('gameOff').checked)return;if(!ready||!writable||run||micPending)return;const off=$('gameOff').checked;if(!off&&source==='none'){warn('マイクを有効化するか、手動モードに切り替えてください。');return}const theme=$('theme').value,mode=$('mode').value,test=$('testMode').checked;let participants=p.avatars.filter(a=>a.active!==false).map(a=>({...a}));if(!off&&theme==='class'&&!participants.length){warn('学級キャラを登録してから全員集合を開始してください。');return}let world=mode==='continue'&&!test&&p.worlds[theme]?structuredClone(p.worlds[theme]):makeWorld();const parkLab=parkTrialActive();
 const insect50=theme==='insects'&&!off&&$('insect50').checked?InsectClass.start(mode,test):null;
 if(insect50)world={...makeWorld(),total:insect50.s.total};
 const safari48=theme==='safari'&&!off&&$('safari48').checked?
  (mode==='continue'&&!test&&p.safari48?SafariClass.restore(p.safari48):SafariLab.fresh(crypto.getRandomValues(new Uint32Array(1))[0])):null;
 if(safari48){
  SafariCalendar.init(safari48);
  if(!safari48.life)SafariLife.restore(safari48);
  world={...makeWorld(),total:safari48.total};
 }
 if(parkLab)world=mode==='continue'&&!test&&parkSaved()?structuredClone(parkSaved()):freshPark();
 if(theme==='class'){const ids=new Set(participants.map(a=>a.id));world.seen=world.seen.filter(id=>ids.has(id));world.objects=world.objects.filter(o=>ids.has(o.id)).map(o=>{const a=participants.find(x=>x.id===o.id);return {...o,name:a.name,emoji:a.emoji,img:a.img||''}});}if(theme==='forest'){const life=forestEnsure(world);if(!Number.isSafeInteger(life.routeSeed))life.routeSeed=Math.floor(Math.random()*4294967296);forestPopulationEnsure(world)}run={zone:theme==='aquarium'?FreshTank.zone(world):'fresh',freshTank:theme==='aquarium'&&!off&&!test&&mode==='continue'&&$('freshTank').checked,freshEnabled:theme==='aquarium'&&$('freshEnable').checked,id:uid(),theme,mode,test,off,participants,world,parkLab,safari48,insect50,parkStats:{built:0,upgraded:0,equipped:0},flowerStart:theme==='flowers'?flowerActivitySnapshot(world):null,farmStart:theme==='farm'?farmActivitySnapshot(world):null,forestStartClock:world.forestPopulation?.clock??0,forestEffective:0,forestWeatherElapsed:0,forestRandomDay:['dawn','day','dusk','night'][Math.floor(Math.random()*4)],forestRandomSeason:FOREST_SEASONS[Math.floor(Math.random()*4)],elapsed:0,remaining:num('minutes',0,360,15)*60||Infinity,progress:0,target:num('first',1,3600,20),paused:false,over:0,state:'ready',auto:0,manual:0,valid:0,quietTime:0,midTime:0,loudTime:0,invalid:0,recent:[],trace:[],traceElapsed:0,traceSum:0,traceN:0,date:new Date().toISOString(),lastSave:0,complete:false,discovery:null};if(theme==='forest')run.forestWeatherNow=forestWeatherRoll(forestSeasonValue($('forestSeason').value,world.forestLife.sessions,run.forestRandomSeason),null);message=null;preparePlayback();musicAt=ambientAt=0;lastTick=performance.now();$('result').textContent='';$('recent').replaceChildren();$('recent').dataset.key='';warn('');lockControls();updateSpecific();draw(true)}
function lockControls(){
 $('insect50').disabled=!!run;InsectClass.panel();
 $('feedTank').hidden=!run?.freshTank;
 $('feedNote').textContent='';
 $('feedTank').onclick=()=>{
   if(!run?.freshTank)return;
   $('feedNote').textContent=FreshTank.feed(run,message?.pause);draw(true);
 };
 $('freshTank').disabled=$('freshRescue').disabled=!!run;$('freshEnable').disabled=!!run;$('safari48').disabled=!!run;SafariClass.book();refreshSafariTransfer();const on=!!run;for(const id of ['profile','theme','mode','minutes','activity','gameOff','testMode','randomTheme','dailyTheme','favorites','favSave','newProfile','renameProfile','copyProfile','deleteProfile','restore','avatarFiles','addAvatar','raritySave','rarityReset','avatarRepeat','partExport','partImport','carryYear','eventCreate'])$(id).disabled=on||!writable;for(const id of ['pause','end','plus','minus','reward','specificGo'])$(id).disabled=!on||((id==='reward'||id==='specificGo')&&run?.off);$('start').disabled=on||!writable;renderTownWorldList();renderFarmWorldList();renderFlowerWorldList();refreshTrash();filterThemes();renderAvatars();$('pause').textContent=run?.paused?'再開':'一時停止';$('runState').textContent=on?(run.test?'テスト中':run.paused?'一時停止':'活動中'):'準備中'}
function nextTarget(){const base=num('interval',1,3600,60),v=num('variation',0,50,20)/100;return Math.max(1,base*(1+(Math.random()*2-1)*v))}
function choose(key,manual=false,encounter={}){const candidates=items(key),weights=data.rarity;if(key==='flowers')return manual?flowerDraw(run.world,weights):flowerRescueDraw(run.world,weights,Math.random,$('flowerRescueMode').value,$('flowerRescueThreshold').value);if(key==='farm')return manual?farmDraw(run.world,weights):farmRescueDraw(run.world,weights,Math.random,$('farmZone').value,$('farmRescueMode').value,$('farmRescueThreshold').value);if(key==='town')return manual?townDraw(run.world,weights):townRescueDraw(run.world,weights,Math.random,$('townDistrict').value,$('townRescueMode').value,$('townRescueThreshold').value);const habitat=habitatSelected(key,run.world.total,$('habitatVisit').value);if(habitat){
 const eligible=key==='ice'?iceDrawArea(habitat,iceDayFor(run.world.total,$('iceDayMode').value)):habitat;
 if(manual)return habitatDraw(eligible,candidates,weights,Math.random,run.world.seen);
 const result=habitatEncounter(eligible,candidates,weights,run.world.seen);
 encounter.extra=result.extra;
 return result.animal;
}if(key==='forest')return forestDraw(run.world,$('forestVisit').value,$('forestRescue').value,weights,!manual&&!run.test,Math.random,forestEnvironment(run.world,run));let sum=weights.reduce((a,b)=>a+b,0),r=Math.random()*sum,k=0;for(;k<4;k++){r-=weights[k];if(r<0)break}const list=candidates.filter(x=>x.rarity===k);return list[Math.floor(Math.random()*list.length)]||candidates[0]}
function award(manual=false,chosen=null){if(!run||run.off)return false;if(run.insect50)return InsectClass.award(run,manual,chosen);if(run.freshTank)return FreshTank.awardFish(run,manual,chosen);if(run.safari48)return SafariClass.award(run,manual,chosen);if(run.parkLab)return lessonParkAward(run,manual,chosen);let a;const w=run.world,encounter={};if(run.theme==='class'){const available=run.participants.filter(a=>$('avatarRepeat').checked||!w.seen.includes(a.id));a=chosen?available.find(x=>x.id===chosen):available[Math.floor(Math.random()*available.length)];if(!a){if(manual)warn('全員集合済み、または対象がいません。');return false}a={...a,rarity:0}}else a=chosen?items(run.theme).find(x=>x.id===chosen):choose(run.theme,manual,encounter);if(!a||Object.hasOwn(SEASON_RECORDS,a.id))return false;
 const iceDay=run.theme==='ice'?iceDayFor(w.total,$('iceDayMode').value):null,iceArea=run.theme==='ice'?habitatSelected('ice',w.total,$('habitatVisit').value):null,iceSeason=iceArea?iceSeasonFor(iceArea,w.total,$('iceSeasonMode').value):null;if(a.id==='ice-7'&&!iceAuroraAllowed(iceArea,iceDay)){if(manual)warn('オーロラは夜の区域で観察できます。');return false;}
 const encounterArea=run.theme==='forest'?forestActiveArea(w,$('forestVisit').value,$('forestOpen').checked):null,encounterEnv=run.theme==='forest'?forestEnvironment(w,run):null;
 if(run.theme==='forest'){const activeArea=forestActiveArea(w,$('forestVisit').value,$('forestOpen').checked),env=forestEnvironment(w,run);if(chosen&&Object.hasOwn(FANTASY_ART,a.id)&&(activeArea.key!=='secret'||!fantasyEligible(w,env).some(x=>x.id===a.id))){warn('幻想生物の出現条件を満たしていません。');return false}if(!manual&&!run.test){if($('forestRescue').value!=='off')forestFinishMiss(w,activeArea,a,data.rarity);if(!Object.hasOwn(FANTASY_ART,a.id))w.forestMisses=forestNextMisses(w.forestMisses,a,$('forestRescue').value);if(activeArea.key==='secret')recordFantasyOpportunity(w,a,env)}}
 const rescuePlan=run.theme==='town'&&!manual?townRescuePlan(w,data.rarity,$('townDistrict').value,$('townRescueMode').value,$('townRescueThreshold').value):null;const priorTownTitles=run.theme==='town'?townTitleIds(w):[];const priorDistricts=run.theme==='town'?townDistricts(w):null;const priorTown=run.theme==='town'?townMilestones(w):null;const priorTitles=run.theme==='forest'?forestTitleIds(w):[],priorMilestones=run.theme==='forest'?forestAchievementIds(w):[],priorLevels=run.theme==='forest'?FOREST_AREAS.map(area=>forestLevel(w,area)):[];if(run.theme==='forest'){forestPopulationEnsure(w);forestAwardLife(w,a)}const farmPlan=run.theme==='farm'&&!manual?farmRescuePlan(w,data.rarity,$('farmZone').value,$('farmRescueMode').value,$('farmRescueThreshold').value):null;const farmBefore=run.theme==='farm'?farmBeforeAward(w):null;const previousFarmGoals=farmBefore?farmMilestones(w):null;const flowerPlan=run.theme==='flowers'&&!manual?flowerRescuePlan(w,data.rarity,$('flowerRescueMode').value,$('flowerRescueThreshold').value):null;const flowerPrior=run.theme==='flowers'?flowerTitleIds(w):[];const flowerBefore=run.theme==='flowers'?flowerBeforeAward(w):null;if(run.theme==='flowers')flowerEnsure(w);if(run.theme==='farm')farmEnsure(w);const fresh=!w.seen.includes(a.id);if(fresh)w.seen.push(a.id);w.total++;if(run.theme==='flowers')flowerLogDiscovery(w,a.id,fresh,manual);const flowerEvents=run.theme==='flowers'?flowerAward(w,a.id,{fresh,manual,speed:$('flowerGrowRate').value}):[];if(flowerBefore)flowerEvents.push(...flowerDecorRecord(w,flowerBefore,{manual,mode:$('flowerManageMode').value}));if(flowerPlan)flowerRescueRecord(w,flowerPlan,a.id,{fresh});if(flowerBefore)flowerEvents.push(...flowerRecordTitles(w,flowerPrior).map(t=>'称号「'+t+'」'));const farmEvents=run.theme==='farm'?farmAward(w,a.id,{fresh,manual,speed:$('farmGrowRate').value}):[];if(farmBefore)farmEvents.push(...farmEconomyRecord(w,farmBefore,{manual,mode:$('farmManageMode').value}));if(farmBefore){
  farmLogDiscovery(w,a.id,fresh,manual);
  const achieved=farmMilestones(w);
  for(const key of Object.keys(achieved)){
   if(achieved[key]&&!previousFarmGoals[key])farmEvents.push(farmEarnTitle(w,key));
  }
 }if(farmPlan)farmRescueRecord(w,farmPlan,a.id,{fresh});const priorUpgrade=run.theme==='town'?townUpgradeCount(w,a.id):0;const townUpgrade=run.theme==='town'?townRecord(w,a.id,{fresh,manual}):0;if(run.theme==='town'){const improved=townUpgradeCount(w,a.id)>priorUpgrade;townLogAward(w,a.id,{fresh,manual,improved,level:townUpgrade});if(rescuePlan)townRescueRecord(w,rescuePlan,{productive:fresh||improved})}const seasonal=run.theme==='forest'&&!manual&&Object.hasOwn(FOREST_ART,a.id)?seasonalBonus(w,encounterArea,run.test?{...encounterEnv,assist:false}:encounterEnv):null;if(run.theme==='forest'){const date=new Date().toISOString();recordForestDiscovery(w,a.id,!fresh,date);if(seasonal)recordForestDiscovery(w,seasonal,false,date)}
 const index=run.theme==='class'?run.participants.findIndex(x=>x.id===a.id):w.total-1;const object={id:a.id,emoji:a.emoji,name:a.name,img:a.img||'',rarity:a.rarity,x:run.theme==='class'?7+(index%Math.ceil(Math.sqrt(run.participants.length*1.6)))*86/Math.max(1,Math.ceil(Math.sqrt(run.participants.length*1.6))-1):10+(index%8)*11.3,y:run.theme==='class'?28+Math.floor(index/Math.ceil(Math.sqrt(run.participants.length*1.6)))*60/Math.max(1,Math.ceil(run.participants.length/Math.ceil(Math.sqrt(run.participants.length*1.6)))-1):45+(Math.floor(index/8)%5)*10,serial:uid()};const juvenile=run.theme==='forest'&&forestPopulationAdd(w,object,{fresh,manual,area:encounterArea.key,season:encounterEnv.season});const insectYoung=run.theme==='insects'&&insectLifeStart(w,object,{fresh,manual,area:habitatSelected('insects',w.total-1,$('habitatVisit').value)?.background});const safariYoung=run.theme==='safari'&&safariBegin(run,object,manual);
const safariBorn=run.theme==='safari'&&!safariYoung&&!manual&&!chosen&&safariBirth(run,object,habitatSelected('safari',w.total-1,$('habitatVisit').value)?.background);
const iceYoung=run.theme==='ice'&&iceLifeStart(w,object,{fresh,manual,area:iceArea?.background});if(run.theme==='class'){if(fresh)w.objects.push(object)}else{w.objects.push(object);if(w.objects.length>40)w.objects.shift()}if(run.theme==='forest'&&Object.hasOwn(FOREST_FIELD_GUIDE,a.id))run.lastFieldId=a.id;if(manual)run.manual++;else run.auto++;run.recent.unshift({name:a.name,emoji:a.emoji,rarity:a.rarity,rarityLabel:rarityName(a),manual});run.recent=run.recent.slice(0,5);run.discovery={text:run.theme==='class'?'仲間が登場！':`${a.name} · ${rarityName(a)}${fresh&&run.theme==='forest'?' · 初発見！':''}`,until:performance.now()+4200,serial:object.serial};if(run.theme==='flowers'){run.discovery.text=a.name+(fresh?' を発見！':' の庭園記録を追加');if(flowerEvents.length)run.discovery.text+=' ／ '+flowerEvents.join('・');run.discovery.serial='flower-resident-'+a.id}if(run.theme==='farm'){run.discovery.text=a.name+(fresh?' が登場！':' の農場記録を追加');if(farmEvents.length)run.discovery.text+=' ／ '+farmEvents.join('・');run.discovery.serial='farm-resident-'+a.id}if(run.theme==='town'){const after=townMilestones(w);run.discovery.text=a.name+(fresh?' を建設！':townUpgrade?' を Lv.'+townUpgrade+' に改良！':manual?' の指定建設':townCanUpgrade(a.id)&&townLevel(w,a.id)<3?' の改良が進みました':' の建設記録を追加');const goals=townDistrictNew(priorDistricts,w);if(after.developed&&!priorTown.developed)goals.push('街の完成');if(after.upgraded&&!priorTown.upgraded)goals.push('全8施設の改良完了');if(!run.test&&run.mode==='continue'){const titles=townTitleDelta(priorTownTitles,w);if(titles.length)goals.push('称号：'+titles.join('・'))}if(goals.length){run.townGoals=[...new Set([...(run.townGoals||[]),...goals])];run.discovery.text+=' ／ 達成！ '+goals.join('・');run.discovery.celebration=true;run.discovery.until=performance.now()+8000}}if(safariYoung)run.discovery.text+=' ／ 子どもの育成開始';
if(run.theme==='aquarium')FreshLesson.advance(run,manual);
if(safariBorn)run.discovery.text=a.name+' ／ 第'+safariBorn.generation+'世代が誕生！';
if(run.theme==='ice'){run.discovery.iceDay=iceDay;run.discovery.iceSeason=iceSeason;if(iceYoung){run.discovery.text+=' ／ ペンギンのヒナが仲間入り！';run.discovery.until=performance.now()+6500}if($('iceFact').checked&&ICE_FIELD_GUIDE[a.id]){run.discovery.text+=' ／ '+ICE_FIELD_GUIDE[a.id].fact;run.discovery.until=performance.now()+8000}}if(run.theme==='forest'&&!manual&&forestSpawnBrood(w,encounterArea,encounterEnv)){
 run.discovery.text+=' ／ モリアオガエルの泡巣を発見';run.discovery.until=performance.now()+6500;
}if(run.theme==='forest'&&$('forestFact').value==='arrival'&&FOREST_FIELD_GUIDE[a.id]){run.discovery.text+=' ／ '+FOREST_FIELD_GUIDE[a.id][1];run.discovery.until=performance.now()+8000}if(insectYoung)run.discovery.text+=' ／ 卵からの成長観察が始まった！';if(juvenile)run.discovery.text+=' ／ 幼体の加入：'+FOREST_LIFECYCLES[a.id].steps[0].label;if(seasonal){run.discovery.text+=' ／ 特別観察：'+SEASON_RECORDS[seasonal].name;run.discovery.seasonal=seasonal;run.discovery.until=performance.now()+6500;}
 if(run.theme==='forest'&&!run.test&&run.mode==='continue'){recordForestAwards(w,priorTitles,priorMilestones,new Date().toISOString());const achieved=forestAchievementDelta(priorMilestones,w),levels=forestLevelDelta(priorLevels,w);if(levels.length){run.discovery.text+=' ／ 発展：'+levels.join('・');run.discovery.until=performance.now()+6500}if(achieved.length){run.forestGoals=[...new Set([...(run.forestGoals||[]),...achieved])];run.discovery.celebration=true;run.discovery.text+=' ／ 達成！ '+achieved.join('・');run.discovery.until=performance.now()+12000}const names=forestTitleDelta(priorTitles,w);if(names.length){run.forestNewTitles=[...new Set([...(run.forestNewTitles||[]),...names])];run.discovery.text+=' ／ 称号：'+names.join('・');run.discovery.until=Math.max(run.discovery.until,performance.now()+6500);}}
 const extra=encounter.extra;
 if(extra){
  if(!w.seen.includes(extra.id))w.seen.push(extra.id);
  run.discovery.text+=' ／ '+habitatSection(extra.id)+'：'+extra.name;
 }
 if(manual&&habitatAreas(run.theme).length){
  const location=habitatSelected(run.theme,w.total-1,$('habitatVisit').value);
  if(!habitatCandidates(run.theme,location).some(x=>x.id===a.id))run.discovery.text+='（別区域の記録）';
 }
 if(run.theme==='forest'){
 const filter=$('noticeFilter').value,important=seasonal||juvenile||run.discovery.celebration||Object.hasOwn(FANTASY_ART,a.id);
 if(filter==='none'||(filter==='rare'&&a.rarity<2&&!important))run.discovery=null;
 else if($('noticeSeconds').value!=='auto')run.discovery.until=performance.now()+num('noticeSeconds',2,15,5)*1000;
}if(run.theme==='class'&&w.seen.length>=run.participants.length&&!run.complete){run.complete=true;run.discovery={text:'全員集合！ おめでとう！',until:performance.now()+10000,serial:object.serial}}observeEvent(manual);if(!run.test&&run.mode!=='single'){if(run.theme!=='class'){const prev=p.catalog[a.id];p.catalog[a.id]={count:(prev?.count||0)+1,first:prev?.first||new Date().toISOString()};const addition=seasonal||extra?.id;if(addition){const record=p.catalog[addition];p.catalog[addition]={count:(record?.count||0)+1,first:record?.first||new Date().toISOString()}}}if(run.mode==='continue')p.worlds[run.theme]=structuredClone(w);persist(true);if(run.theme==='forest'&&!$('tab-achievements').hidden)renderForestTitles();if(run.theme==='farm'&&!$('tab-farm-view').hidden)renderFarmViewing();if(run.theme==='flowers'&&!$('tab-flower-view').hidden)renderFlowerViewing();if(run.theme==='town'){if(!$('tab-achievements').hidden)renderTownTitles();if(!$('tab-town-view').hidden)renderTownViewing()}if(run.theme==='forest'&&!$('tab-population').hidden)renderForestPopulation()}playCue(a.rarity>=2?'rare':'arrival',a.rarity>=2?784:523,.32);draw(true);if(run?.theme==='safari'&&run.test&&!run.off&&!run.paused&&!message?.pause&&!manual&&!chosen&&stateFor(vol)!=='invalid'&&routeWindow&&!routeWindow.closed&&routeOwner===p.id){
 try{routeWindow.postMessage({type:'QQ-route-107',step:++routeSequence},location.origin)}catch{$('routeNotice').textContent='試験画面への送信に失敗しました。'}
}if(run?.theme==="safari"&&!manual&&!chosen&&safariTrialEnabled)safariTrialObserve(run,object.serial);return true}
async function endRun(){if(!run)return;const r=run;if(!r.off)playCue('finish',392,.9);const rate=r.valid>0?Math.round(r.quietTime/r.valid*100):null;forestEndSeason(r);SafariCalendar.finish(r);if(!r.test&&!r.off&&r.mode==='continue'&&r.theme==='forest'){
 const log=r.world.activities??=[];log.unshift({date:r.date,name:$('activity').value,seconds:Math.round(r.elapsed),auto:r.auto,manual:r.manual});
}if(!r.test&&r.mode==='continue'&&r.theme==='flowers'&&!r.off)flowerLogActivity(r,$('activity').value);if(!r.test&&r.mode==='continue'&&r.theme==='farm'&&!r.off)farmLogActivity(r,$('activity').value);if(!r.test&&r.mode==='continue'&&r.theme==='town'&&!r.off)townLogActivity(r.world,{date:r.date,name:$('activity').value,seconds:Math.round(r.elapsed),auto:r.auto,manual:r.manual});if(!r.test){p.history.unshift({date:r.date,activity:$('activity').value,theme:r.theme,elapsed:Math.round(r.elapsed),auto:r.auto,manual:r.manual,rate,valid:Math.round(r.valid),trace:r.trace.slice(-360),config:readConfig(),test:false});p.history=p.history.slice(0,500);if(r.insect50)InsectClass.save(r);else if(r.safari48)SafariClass.save(r);else if(r.parkLab)parkEnd(r);else if(r.mode==='continue'&&!r.off)p.worlds[r.theme]=structuredClone(r.world);persist(true)}const final=publicState();final.forestAlert='none';if(r.safari48)final.safariFrame=SafariClass.frame(r.safari48,false,true);final.status='終了';final.message={text:`活動終了！ 発見 ${r.auto+r.manual} ${r.theme==='class'?'人・回':'個'}${r.complete?'　全員集合！':''}`,strong:false};run=null;message=null;stopMic();lockControls();updateSpecific();if(r.theme==="safari")updateHabitatControls();if(r.parkLab)parkPanel(true);$('result').textContent=`終了：発見 ${r.auto+r.manual}（自動${r.auto}・手動${r.manual}）／目標音量内 ${rate===null?'測定なし':rate+'%'}${r.test?'／テスト・保存なし':''}`;if(r.lastFieldId&&$('forestFact').value==='on'){
 const [name,fact]=FOREST_FIELD_GUIDE[r.lastFieldId];
 final.message.text+=' ／ '+name+'：'+fact;
 $('result').textContent+=' ／ '+name+'：'+fact;
}if(r.townGoals?.length){$('result').textContent+=' ／ 達成：'+r.townGoals.join('・');final.message.text+=' ／ 達成：'+r.townGoals.join('・')}if(r.forestGoals?.length){$('result').textContent+=' ／ 達成：'+r.forestGoals.join('・');final.message.text+=' ／ 達成：'+r.forestGoals.join('・')}if(r.theme==='forest'&&!r.off&&$('forestReview').value!=='off'&&$('noticeFilter').value!=='none'){
 const changes=forestGrowthChanges(r.world.forestPopulation,r.forestStartClock);
 if(changes.length){
  const recap=' ／ 成長：'+changes.slice(0,2).join('・')+(changes.length>2?' ほか'+(changes.length-2)+'種':'');
  $('result').textContent+=recap;
  if($('forestReview').value==='both')final.message.text+=recap;
 }
}
if(r.forestNewTitles?.length)$('result').textContent+=' ／ 新しい称号：'+r.forestNewTitles.join('・');renderHistory();renderCatalog();renderForestTitles();renderTownTitles();if(!$('tab-town-view').hidden)renderTownViewing();if(!$('tab-farm-view').hidden)renderFarmViewing();if(!$('tab-flower-view').hidden)renderFlowerViewing();if(!$('tab-population').hidden)renderForestPopulation();if(!$('tab-viewing').hidden)renderForestViewing();renderProjection($('preview'),final);lastFinal=final;broadcast(final);}
let micGeneration=0;
function stopMic(){
 micGeneration++;
 if(micPending){micPending=false;$('mic').disabled=!writable}
 if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(ctx)ctx.close().catch(()=>{});ctx=null;analyser=null;samples=null;source='none';vol=null;smooth=null;calibrating=false;calibration=[];$('manualBox').hidden=true;$('mic').textContent='マイクを有効化';$('manual').textContent='手動モード'}
async function startMic(){
 if(micPending||!writable)return;
 if(source==='mic'){stopMic();draw(true);return}
 stopMic();
 const request=micGeneration;
 micPending=true;$('mic').disabled=true;
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error('HTTPSのページで開いてください');
  const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
  if(request!==micGeneration){st.getTracks().forEach(t=>t.stop());return}
  stream=st;
  const audio=ctx=new (window.AudioContext||window.webkitAudioContext)();
  await audio.resume();
  if(request!==micGeneration)return;
  if(!st.getAudioTracks().some(t=>t.readyState!=='ended'))throw Error('マイク接続が切れました。');
  analyser=audio.createAnalyser();analyser.fftSize=1024;
  samples=new Float32Array(analyser.fftSize);
  audio.createMediaStreamSource(st).connect(analyser);
  source='mic';$('mic').textContent='マイクを停止';
  st.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>{
   if(request===micGeneration&&stream===st){stopMic();warn('マイク接続が切れました。ゲームは停止します。');draw(true)}
  }));
  warn('');
 }catch(e){
  if(request!==micGeneration)return;
  stopMic();warn('マイクを利用できません：'+(e.name||'')+' '+e.message);draw(true);
 }finally{
  if(request===micGeneration){micPending=false;$('mic').disabled=false;draw(true)}
 }
}
function measure(){
 if(source==='manual')return +$('sim').value;
 // A disabled input can return zeros. Only a live measurement represents quiet.
 if(source!=='mic'||!analyser||!samples?.length||ctx?.state!=='running'||
    !stream?.getAudioTracks().some(t=>t.readyState==='live'&&t.enabled!==false&&!t.muted)){
  smooth=null;
  return null;
 }
 try{analyser.getFloatTimeDomainData(samples)}
 catch{smooth=null;return null}
 let sum=0;
 for(const v of samples)sum+=v*v;
 if(!Number.isFinite(sum)){smooth=null;return null}
 const rms=Math.sqrt(sum/samples.length);const raw=clamp((20*Math.log10(Math.max(rms,1e-6))+65)/65*100,0,100);smooth=smooth===null?raw:smooth*.72+raw*.28;return Math.round(smooth)}
function stateFor(v){if(v===null)return 'invalid';if(v<=+$('quiet').value)return 'quiet';if($('levels').value==='3'&&v<=+$('loud').value)return 'mid';return 'loud'}
function tick(){const now=performance.now();soundscape(now);const dt=(now-lastTick)/1000;lastTick=now;vol=measure();if(calibrating&&vol!==null)calibration.push(vol);if(run&&dt>0){const r=run;const state=stateFor(vol);r.state=state;if(message?.until&&now>=message.until)message=null;const gamePause=r.paused||message?.pause||r.off;const gap=dt>1.25;let rate=0;if(!r.paused){// Only count time up to the end of a timed activity.
const timeStep=gap?0:Math.min(dt,r.remaining);const linked=$('timerLink').checked&&!r.off;if(state==='loud'&&!gap)r.over+=timeStep;else if(state!=='loud'||gap)r.over=0;const effectiveLoud=state==='loud'&&r.over>=num('grace',0,10,2);if(!linked||(state!=='invalid'&&!effectiveLoud)){r.elapsed+=timeStep;if(r.remaining!==Infinity)r.remaining=r.remaining-timeStep<1e-8?0:r.remaining-timeStep}if(!gamePause&&!gap&&state!=='invalid'){const penalized=state==='loud'&&r.over>=num('grace',0,10,2);if(state==='quiet'||(state==='loud'&&!penalized))rate=1;else if(state==='mid')rate=num('midRate',0,100,50)/100;else if(penalized){const pen=$('penalty').value;if(pen==='slow')rate=num('slowRate',0,100,20)/100;if(pen==='decay')r.progress=Math.max(0,r.progress-timeStep*num('decayRate',0,5,.5));if(pen==='reset')r.progress=0}forestAdvance(r,timeStep,rate);if(r.safari48){SafariCalendar.advance(r,timeStep,rate);SafariLife.advance(r,timeStep,rate)}else if(r.theme==='safari')safariAdvance(r,timeStep,rate);if(r.insect50)InsectClass.advance(r,timeStep*rate*num('insectGrowRate',.5,2,1));else if(r.theme==='insects')insectLifeAdvance(r.world,timeStep,rate,num('insectGrowRate',.5,2,1));if(r.theme==='ice')iceLifeAdvance(r.world,timeStep,rate);// Carry fractional seconds across discoveries, even on a delayed frame.
if(r.freshTank)FreshTank.grow(r,timeStep*rate);r.progress+=timeStep*rate;
while(r.progress+1e-8>=r.target){
 r.progress=Math.max(0,r.progress-r.target);
 r.target=nextTarget();if(!(r.theme==='class'&&r.complete&&!$('avatarRepeat').checked))award()}}
 if(!gap&&!message?.pause&&source==='mic'&&state!=='invalid'){r.valid+=timeStep;if(state==='quiet')r.quietTime+=timeStep;else if(state==='mid')r.midTime+=timeStep;else r.loudTime+=timeStep;r.traceElapsed+=timeStep;r.traceSum+=vol;r.traceN++;if(r.traceElapsed>=5){r.trace.push(Math.round(r.traceSum/r.traceN));r.traceElapsed=0;r.traceSum=0;r.traceN=0}}else if(gap||state==='invalid')r.invalid+=dt;
 if(r.remaining===0){endRun();return}}if(r.discovery&&now>=r.discovery.until)r.discovery=null;}else if(message?.until&&now>=message.until)message=null;draw(false)}
const stateText={quiet:'静か',mid:'許容範囲',loud:'大きな音',invalid:'未測定',ready:'準備中'};let lastFinal=null;
// Keep extra fields in the saved record, never in the classroom display message.
function classProjectionObject(o,labels){
 const item={};
 for(const key of ['id','serial','emoji'])if(typeof o[key]==='string')item[key]=o[key];
 for(const key of ['x','y','rarity'])if(Number.isFinite(o[key]))item[key]=o[key];
 item.img=safeImg(o.img)?o.img:'';
 item.name=labels&&typeof o.name==='string'?o.name:'';
 return item;
}
function publicState(){const r=run,key=r?.theme||$('theme').value||'forest',lab=r?r.parkLab:parkTrialActive(),w=r?.world||(lab?($('mode').value==='continue'&&parkSaved()||freshPark()):null)||($('mode').value==='continue'?p?.worlds[key]:null)||makeWorld(),state=stateFor(vol);const active=!!(r&&!r.paused&&!message?.pause&&!r.off),grace=num('grace',0,10,2),hide=!!(active&&state==='loud'&&r.over>=grace&&$('penalty').value==='hide'&&!['class','town','farm','flowers'].includes(key)),area=key==='forest'?forestActiveArea(w,$('forestVisit').value,$('forestOpen').checked):null,limit=forestDisplayLimit($('forestLimit').value),habitat=habitatSelected(key,w.total,$('habitatVisit').value,r?.discovery&&w.total>0?w.total-1:w.total);const iceDay=key==='ice'?(r?.discovery?.iceDay||iceDayFor(w.total,$('iceDayMode').value)):null;const iceSeason=key==='ice'?(r?.discovery?.iceSeason||iceSeasonFor(habitat,w.total,$('iceSeasonMode').value)):null;return {version:VERSION,theme:key,insectFrame:r?.insect50?InsectClass.frame(r.insect50,hide):null,freshFrame:r?.freshTank?FreshTank.frame(r,hide,active):null,safariFrame:r?.safari48?SafariClass.frame(r.safari48,hide,!active):null,...(lab?parkProjection(r,w,hide):{}),flowerLevels:key==='flowers'?flowerLevels(w):null,flowerEnv:key==='flowers'?flowerClimate(w.total,$('flowerSeason').value,$('flowerWeather').value,$('flowerQuality').value):null,flowerLifeMode:$('flowerLifeMode').value,flowerPaused:!!(r?.paused||message?.pause),farmArtStyle:$('farmArtStyle').value,farmLevels:key==='farm'?farmEconomySnapshot(w):null,farmEnv:key==='farm'?farmSessionClimate(w,r):null,farmZone:key==='farm'?farmZone(w,$('farmZone').value)?.id||'auto':'auto',farmLifeMode:$('farmLifeMode').value,farmPaused:!!(r?.paused||message?.pause),townArtStyle:$('townArtStyle').value,townEnv:key==='town'?townClimate(w.total,$('townSeason').value,$('townWeather').value,$('townQuality').value):null,townPaused:!!(r?.paused||message?.pause),townDistrict:key==='town'?townDistrictFocus(w,$('townDistrict').value)?.key||'auto':'auto',townLifeMode:key==='town'?$('townLifeMode').value:'off',iceDay,iceSeason,safariStyle:$('safariStyle').value,habitatKey:habitat?.background||null,growth:themeGrowth(key,w),title:T[key][0],activity:$('activity').value,goal:$('goal').value,tasks:$('tasks').value,off:r?.off??$('gameOff').checked,remaining:r?(r.remaining===Infinity?null:Math.ceil(r.remaining)):(num('minutes',0,360,15)*60||null),status:r?(r.paused?'一時停止':r.test?'テスト中':'活動中'):'準備中',state,volume:vol,manual:source==='manual',objects:hide||r?.freshTank?[]:area?forestDisplayObjects(w,area,limit,r?.discovery?.serial,$('forestPriority').value,$('forestFocus').value):habitat?(key==='safari'?safariGrowthResidents(w,habitat,r?.discovery?.serial):iceVisibleResidents(key,habitatResidents(key,w,habitat,r?.discovery?.serial),iceDay)):key==='town'?townResidents(w):key==='farm'?farmResidents(w):key==='flowers'?flowerResidents(w):w.objects.slice(-150).map(o=>key==='class'?classProjectionObject(o,$('avatarLabels').checked):{...o}),habitatQuality:habitat?$(key+'Quality').value:null,forestLimit:limit,forestAlert:area||habitat?forestAlert($(key+'Reaction').value==='on',active,state,r?.over||0,grace):'none',total:w.total,seen:w.seen.length,forestAreaKey:area?.key||null,forestSeen:key==='forest'?forestCount(w.seen):null,forestEnv:key==='forest'?forestEnvironment(w,r):null,participants:r?.participants.length??p?.avatars.filter(a=>a.active!==false).length??0,progress:r?clamp(r.progress/r.target,0,1):0,discovery:r?.discovery||null,layout:$('layout').value,gauge:$('gauge').value,motion:$('motion').value,effect:$('effect').value,daylight:key==='farm'?farmSessionDay(r):$('daylight').value,noticeMode:$('noticeMode').value,showClock:$('showClock').checked,showCount:$('showCount').checked,showSound:$('showSound').checked,showDiscovery:$('showDiscovery').checked,message:message?{text:message.text,strong:message.strong}:null}}
function scenery(type){const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 800 350');svg.setAttribute('preserveAspectRatio','xMidYMid slice');svg.setAttribute('class','scenery');const ns=svg.namespaceURI;const shape=(tag,attrs)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n)};let palette={land:['#b9e7ef','#86bd85','#b9d998'],savanna:['#f8dfac','#d6a65e','#e2bd74'],town:['#b5d8ed','#83bdb1','#a6c7a2'],ice:['#c7e5f5','#8fbacb','#e6f5fa'],water:['#56b6d0','#2a7798','#88b7b0'],deep:['#194662','#123649','#275366'],space:['#16233f','#292b56','#393857'],cave:['#3d394b','#5d5069','#7e6d74'],magic:['#bfb1e4','#8b8cc5','#c7b7da']}[type]||['#b9e7ef','#86bd85','#b9d998'];shape('rect',{width:800,height:350,fill:palette[0]});if(['space','deep','cave'].includes(type)){for(let i=0;i<36;i++)shape('circle',{cx:(i*137+35)%800,cy:(i*59+19)%245,r:i%3+1,fill:'#fff',opacity:.25+(i%4)*.1})}else shape('circle',{cx:670,cy:65,r:32,fill:'#fff2b0',opacity:.8});shape('path',{d:'M0 210 Q100 90 235 195 Q370 85 500 180 Q650 90 800 205 V350 H0Z',fill:palette[1]});shape('path',{d:'M0 265 Q180 215 380 260 T800 245 V350 H0Z',fill:palette[2]});if(['land','savanna','town','magic'].includes(type)){for(let i=0;i<8;i++){let x=i*109+12,y=190+(i%3)*11;shape('rect',{x:x-3,y,width:6,height:35,fill:'#85705a'});shape('circle',{cx:x,cy:y,r:18+(i%3)*3,fill:palette[1],stroke:'#ffffff', 'stroke-opacity':.15})}}return svg}
const stageOf=n=>n>=24?3:n>=12?2:n>=5?1:0;
const STAGE_WORDS=['入口','発展中','広がる世界','豊かな世界'];
const stageLabel=(key,n)=>({town:['集落','村','街','都市'],farm:['畑の準備','栽培','収穫','豊かな農場'],dino:['発掘地','孵化区画','恐竜の谷','恐竜公園'],space:['近くの宇宙','惑星探査','星系探査','銀河の旅'],deep:['浅い海','中深層','深海','未知の海域'],dungeon:['入口','地下回廊','宝物庫','深層'],forest:['森の入口','生息地','にぎわう森','豊かな森']}[key]||STAGE_WORDS)[stageOf(n)];
function actualDay(v){if(v!=='auto')return v||'day';const h=new Date().getHours();return h<5||h>=19?'night':h<9?'dawn':h>=16?'dusk':'day'}
function illustratedScenery(key,total,day,townEnv,townStyle,farmLevels,farmEnv,farmFocus,farmStyle,flowerLv,flowerEnv){if(key==='town')return townBackdrop(total,day,townEnv,townStyle);if(key==='farm')return farmBackdrop(total,day,farmLevels||{},farmEnv||{},farmFocus,farmStyle);if(key==='flowers')return flowerBackdrop(total,day,flowerLv||{},flowerEnv||{});const type=T[key]?.[1]||'land',svg=scenery(type),ns=svg.namespaceURI,n=stageOf(total);const add=(tag,attrs)=>{const e=document.createElementNS(ns,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);svg.append(e);return e},P=(d,fill,extra={})=>add('path',{d,fill,...extra}),R=(x,y,w,h,fill,rx=0)=>add('rect',{x,y,width:w,height:h,fill,rx}),C=(cx,cy,r,fill,extra={})=>add('circle',{cx,cy,r,fill,...extra}),E=(cx,cy,rx,ry,fill)=>add('ellipse',{cx,cy,rx,ry,fill}),L=(x1,y1,x2,y2,stroke,width=2)=>add('line',{x1,y1,x2,y2,stroke,'stroke-width':width,'stroke-linecap':'round'});const tree=(x,y,c)=>{R(x-4,y-40,8,45,'#917455',3);P(`M${x-30} ${y-20} Q${x-45} ${y-50} ${x} ${y-95} Q${x+45} ${y-50} ${x+30} ${y-20}Z`,c)},house=(x,y,c='#f5d7ad',roof='#ad6d61')=>{R(x,y,55,42,c,3);P(`M${x-5} ${y} l32 -26 33 26Z`,roof);R(x+20,y+20,14,22,'#826c59',2);R(x+5,y+8,11,10,'#b6dce2',2)},flower=(x,y,c)=>{L(x,y,x,y+15,'#4c835b');for(let j=0;j<5;j++)C(x+Math.cos(j*1.257)*5,y+Math.sin(j*1.257)*5,4,c);C(x,y,3,'#f6cf7e')};
if(['forest','insects','flowers','monster','mythical','class'].includes(key)){P('M0 350 Q200 270 400 302 T800 275 V350Z','#dce3ad',{opacity:.6});for(let i=0;i<5+n;i++)tree(40+i*110,250-(i%2)*25,key==='mythical'?'#8276ad':key==='monster'?'#52779d':'#407e60');for(let i=0;i<(key==='flowers'?36:15)+n*6;i++)flower(15+i*137%770,255+i*47%77,['#fff1d1','#e88f9c','#eac36c','#ad96d6'][i%4]);if(key==='insects')for(let i=0;i<6+n;i++){let x=70+i*96,y=125+i%3*19;E(x-6,y,7,4,'#f1d28b');E(x+6,y,7,4,'#dfa6c2');L(x,y-4,x,y+5,'#6f5575')}if(['monster','mythical'].includes(key))for(let i=0;i<3+n;i++){let x=100+i*130;P(`M${x} 215 l15 18 -9 35 -15 -15Z`,'#dcd1ff');C(x,205,3,'#fff0bf')}}
else if(['safari','dino','island'].includes(key)){if(key==='island'){P('M0 250 Q200 295 340 265 T800 250 V350H0Z','#489ba9');P('M85 285 Q200 200 400 218 Q570 210 700 290 Q510 330 300 310Z','#efd4a0');for(let i=0;i<3+n;i++){let x=140+i*105;L(x,280,x+12,220,'#976c4d',7);for(let j=0;j<5;j++){let a=(j-2)*.65;P(`M${x+12} 220 Q${x+12+Math.sin(a)*38} 190 ${x+12+Math.sin(a)*62} ${225+Math.cos(a)*6}`,'none',{stroke:'#4c9475','stroke-width':7,'stroke-linecap':'round'})}}}else{for(let i=0;i<3+n;i++){let x=90+i*135;L(x,270,x+8,208,'#967443',6);E(x+8,203,40,15,'#6b834f')}if(key==='dino'){P('M500 205 L610 58 710 205Z','#937364');P('M585 92 L610 58 638 100 615 91 606 110Z','#e3a27a');for(let i=0;i<n+1;i++)E(180+i*70,305,11,15,'#f4e2b0')}}}
else if(['aquarium','deep'].includes(key)){P('M0 298 Q170 267 340 302 T800 287 V350H0Z',key==='deep'?'#243f60':'#dcc89b');for(let i=0;i<8+n*2;i++){let x=25+i*73;for(let j=0;j<3;j++)P(`M${x} 335 Q${x+20*(j-1)} 290 ${x+7*(j-1)} ${255-i%3*10}`,'none',{stroke:['#70aa95','#d29b9d','#799ab4'][i%3],'stroke-width':5,'stroke-linecap':'round'})}for(let i=0;i<18;i++)C(i*113%800,30+i*79%240,3+i%5,'none',{stroke:'#c9eef6',opacity:.5});if(key==='deep')E(650,120,54,20,'#eac46d')}
else if(key==='ice'){for(let i=0;i<4+n;i++){let x=30+i*128;P(`M${x} 285 l45 -95 30 65 42 30Z`,'#c7e7f3',{stroke:'#f4fbff','stroke-width':2})}P('M0 325 Q200 282 390 317 T800 310 V350H0Z','#b1dbe8')}
else if(['town','farm','park','kingdom','robot'].includes(key)){P('M0 320 L800 270 V305 L0 350Z','#81938a',{opacity:.65});if(key==='town'){P('M0 252 L800 252 L800 267 L0 267Z','#71858a');P('M0 310 L800 310 L800 325 L0 325Z','#71858a');for(let i=0;i<12;i++){R(i*70,258,35,2,'#e5ddc2');R(i*70,316,35,2,'#e5ddc2')}if(n>=1){P('M391 182 L410 182 L410 350 L391 350Z','#71858a');for(let y=187;y<350;y+=25)R(400,y,2,12,'#e5ddc2')}if(n>=2)for(let i=0;i<8;i++){C(22+i*108,282,5,'#6a9376');R(21+i*108,282,2,10,'#6d6654')}}if(key==='farm'){for(let i=0;i<4+n;i++){let y=225+i*15;P(`M60 ${y} L580 ${y-20} L740 ${y-8} L150 ${y+18}Z`,i%2?'#a08b59':'#c4a76e')}house(650,190,'#edd1a3','#ac5c4b')}if(key==='kingdom'){R(210,210,380,65,'#c6b29f',3);for(let i=0;i<2+n;i++){let x=220+i*85;R(x,155-i%2*26,45,100+i%2*26,'#d9c6af',4);P(`M${x-5} ${155-i%2*26} l28 -32 27 32Z`,'#92739a')}}if(key==='park'){C(580,155,63,'none',{stroke:'#f4d8a3','stroke-width':5});for(let i=0;i<8;i++){let a=i*Math.PI/4,x=580+63*Math.cos(a),y=155+63*Math.sin(a);L(580,155,x,y,'#f5deb7');C(x,y,8,['#df9295','#efd07d','#8cc0b6'][i%3])}L(580,155,540,254,'#a58170',6);L(580,155,620,254,'#a58170',6);for(let i=0;i<1+n;i++)house(90+i*95,220,'#f4d8b3','#d18a96')}if(key==='robot'){for(let i=0;i<2+n;i++){let x=125+i*130;R(x,180,82,68,'#617c91',5);R(x+9,189,64,27,'#a9d8dd',5);for(let j=0;j<3;j++)C(x+18+j*23,232,4,'#f2d17c')}R(65,270,670,25,'#526678',8)}}
else if(key==='space'){for(let i=0;i<3+n;i++){let x=125+i*120,y=75+i%3*65,r=18+i%3*10;C(x,y,r,['#c594a2','#84b5c7','#d8bb87','#9998d1'][i%4]);add('ellipse',{cx:x,cy:y,rx:r*1.6,ry:r*.35,fill:'none',stroke:'#e7d7b2','stroke-width':2})}}
else if(['mine','dungeon'].includes(key)){for(let i=0;i<5+n;i++){let x=30+i*100;P(`M${x} 350 l30 -65 20 40 30 25Z`,'#555063')}if(key==='mine')for(let i=0;i<5+n*2;i++){let x=48+i*107%710,y=270+i%3*12;P(`M${x} ${y-45} l12 13 -5 36 -16 -8 -8 -28Z`,['#ad9bda','#83ccd1','#dfbc7d'][i%3],{stroke:'#e2ddef'})}else for(let i=0;i<3+n;i++){let x=70+i*145;P(`M${x} 295 V180 Q${x+35} 119 ${x+70} 180 V295`,'none',{stroke:'#887d86','stroke-width':10});C(x+35,167,5,'#ffcf80')}}
else if(key==='box'){for(let i=0;i<3+n;i++){let x=85+i*105;R(x,232,63,48,['#a786ad','#d9a68e','#81b6ad'][i%3],5);R(x-4,225,71,15,'#eed6ad',3);R(x+28,225,7,55,'#f4e5c6')}}
if(!['space','deep','water','cave'].includes(type)&&day!=='day'){R(0,0,800,350,day==='night'?'#142443':day==='dusk'?'#b86555':'#e5b273');svg.lastElementChild.setAttribute('opacity',day==='night'?.4:.16);if(day==='night'){C(690,52,18,'#f6e7b9');for(let i=0;i<12;i++)C((i*97+30)%780,16+i*51%105,1.5,'#fff4d8')}}return svg}

const FOREST_ART=Object.freeze({'forest-0':'hare','forest-1':'squirrel','forest-2':'fox','forest-9':'tanuki','forest-10':'pheasant','forest-11':'skylark','forest-12':'shrike','forest-13':'bunting','forest-14':'grass-lizard','forest-15':'locust','forest-3':'deer','forest-16':'macaque','forest-4':'owl','forest-19':'flying-squirrel','forest-17':'serow','forest-6':'black-bear','forest-18':'badger','forest-20':'dormouse','forest-21':'woodpecker','forest-22':'flycatcher','forest-23':'tree-frog','forest-24':'forest-tree-frog','forest-25':'newt','forest-26':'freshwater-crab','forest-27':'kingfisher','forest-28':'wagtail','forest-29':'crested-kingfisher','forest-30':'dipper','forest-31':'firefly','forest-32':'dragonfly','forest-33':'copper-pheasant','forest-34':'marten','forest-35':'stoat','forest-36':'japanese-flying-squirrel','forest-37':'nutcracker','forest-38':'nuthatch','forest-39':'golden-eagle','forest-40':'hawk-eagle','forest-41':'bluetail','forest-42':'willow-tit'});
const FANTASY_ART=Object.freeze({'forest-43':'golden-fox','forest-44':'star-deer','forest-45':'moon-owl','forest-46':'tree-guardian'});
const SEASON_RECORDS=Object.freeze({"forest-47":{"art":"spring-fawn","name":"新しい命","season":"spring","area":"deep-green","base":"forest-3","fact":"晩春から初夏に子ジカが生まれる。出産期は地域により異なる。","source":"国立環境研究所","url":"https://www.nies.go.jp/biodiversity/invasive/DB/detail/10340.html"},"forest-48":{"art":"summer-firefly","name":"光の舞","season":"summer","area":"stream","base":"forest-31","fact":"ゲンジボタルの成虫は初夏の夜に光る。出現時期は地域によって異なる。","source":"横須賀市","url":"https://www.city.yokosuka.kanagawa.jp/0880/g_info/l100050815.html"},"forest-49":{"art":"autumn-squirrel","name":"森の実り","season":"autumn","area":"beginning","base":"forest-1","fact":"ニホンリスは秋に木の実を蓄え、冬に利用する。","source":"高知県立のいち動物公園","url":"https://noichizoo.or.jp/park/zoo/children-zoo/japanese-squirrel.html"},"forest-50":{"art":"winter-stoat","name":"白銀の出会い","season":"winter","area":"sky","base":"forest-35","fact":"オコジョは冬に尾先の黒を残して白い冬毛になる。","source":"尾瀬保護財団","url":"https://oze-fnd.or.jp/ozb/learning/d65/"}});
function seasonalCount(seen){return new Set((seen||[]).filter(id=>Object.hasOwn(SEASON_RECORDS,id))).size}
function seasonalEligible(w,area,env){return Object.entries(SEASON_RECORDS).filter(([id,c])=>!w.seen.includes(id)&&w.seen.includes(c.base)&&c.area===area.key&&c.season===env.season&&(c.season!=='summer'||env.day==='night'||env.day==='dusk')).map(([id])=>id)}
const SPECIAL_LEVELS={standard:{chance:.10,seasonMiss:9,fantasyMiss:20},easy:{chance:.35,seasonMiss:2,fantasyMiss:5},hard:{chance:.06,seasonMiss:12,fantasyMiss:26}};
function specialLevel(env){return SPECIAL_LEVELS[env?.difficulty]||SPECIAL_LEVELS.standard}
// Only missed eligible opportunities advance the selected curve.
function specialChance(env,misses,limit,allowed=true){
 const base=specialLevel(env).chance;
 if(!allowed||env?.assist===false)return base;
 if(misses>=limit)return 1;
 return env?.ramp?base+(1-base)*misses/limit:base;
}
function seasonalBonus(w,area,env,rng=Math.random){const id=seasonalEligible(w,area,env)[0];if(!id)return null;const misses=forestMissCount(w.seasonMisses?.[id]);const chance=specialChance(env,misses,specialLevel(env).seasonMiss);if(chance===1||rng()<chance){if(!w.seasonMisses)w.seasonMisses={};w.seasonMisses[id]=0;w.seen.push(id);return id}if(env.assist===false)return null;if(!w.seasonMisses)w.seasonMisses={};w.seasonMisses[id]=misses+1;return null}
function forestAll48(w){return forestCount(w.seen)===40&&fantasyCount(w.seen)===4&&seasonalCount(w.seen)===4}
function forestKnown(id){return Object.hasOwn(FOREST_ART,id)||Object.hasOwn(FANTASY_ART,id)}
function fantasyCount(seen){return new Set((seen||[]).filter(id=>Object.hasOwn(FANTASY_ART,id))).size}
const DEEP_FOREST_IDS=new Set(['forest-3','forest-4','forest-6','forest-16','forest-17','forest-18','forest-19','forest-20','forest-21','forest-22']);
const STREAM_FOREST_IDS=new Set(['forest-23','forest-24','forest-25','forest-26','forest-27','forest-28','forest-29','forest-30','forest-31','forest-32']);
const SKY_FOREST_IDS=new Set(['forest-33','forest-34','forest-35','forest-36','forest-37','forest-38','forest-39','forest-40','forest-41','forest-42']);
const FOREST_AREAS=Object.freeze([
 {key:'beginning',name:'はじまりの森',unlock:0,ids:null,background:'beginning'},
 {key:'deep-green',name:'深緑の森',unlock:15,ids:DEEP_FOREST_IDS,background:'deep-green'},
 {key:'stream',name:'せせらぎの森',unlock:35,ids:STREAM_FOREST_IDS,background:'stream'},
 {key:'sky',name:'天空の森',unlock:60,ids:SKY_FOREST_IDS,background:'sky'},
 {key:'secret',name:'星降る神秘の森',unlock:100,ids:new Set(Object.keys(FANTASY_ART)),background:'secret'}
]);
function forestUnlocked(w,a){return w.total>=a.unlock&&(a.key!=='secret'||forestCount(w.seen)>=24)}
function forestAreaFor(total,demo=false){let area=FOREST_AREAS[0];for(const a of FOREST_AREAS)if(total>=a.unlock&&(a.key!=='secret'||demo))area=a;return area}
function forestNormalComplete(w){return FOREST_AREAS.filter(a=>a.key!=='secret').every(a=>forestUnlocked(w,a)&&forestLevel(w,a)===3)}
function forestComplete(w){return forestNormalComplete(w)&&forestUnlocked(w,FOREST_AREAS.find(a=>a.key==='secret'))}
function forestArea(total){return forestAreaFor(total).key}
function forestAreaName(total){return forestAreaFor(total).name}
function forestCandidates(total){return items('forest').filter(x=>FOREST_AREAS.every(a=>!a.ids||!a.ids.has(x.id)||total>=a.unlock))}
function forestDemoCandidates(area){return items('forest').filter(x=>area.ids?area.ids.has(x.id):FOREST_AREAS.every(a=>!a.ids||!a.ids.has(x.id))&&Object.hasOwn(FOREST_ART,x.id))}

const FOREST_R=['身近な出会い','すてきな出会い','珍しい出会い','特別な出会い'];
function rarityName(a){
 if(/^(safari|aquarium|insects|ice)-/.test(a.id)){
  const kind=habitatSection(a.id);
  if(kind!=='生き物')return kind==='幻想'?'幻想（架空）':kind;
  return ['N','UC','R','SR'][Math.min(3,a.rarity)]+'（ゲーム内）';
 }
 return Object.hasOwn(SEASON_RECORDS,a.id)?'季節の特別観察記録':Object.hasOwn(FANTASY_ART,a.id)?'幻想（架空）':Object.hasOwn(FOREST_ART,a.id)?FOREST_R[a.rarity]:R[a.rarity]}
function forestCount(seen){return new Set((seen||[]).filter(id=>Object.hasOwn(FOREST_ART,id))).size}
function forestActiveArea(w,preference='auto',open=false){const unlocked=open?FOREST_AREAS:FOREST_AREAS.filter(a=>forestUnlocked(w,a)),last=unlocked[unlocked.length-1];const selected=unlocked.find(a=>a.key===preference);if(selected)return selected;if(!open&&(unlocked.length===1||w.total<last.unlock+5))return last;const stop=Math.floor((open?w.total:w.total-last.unlock-5)/5);
 if(preference==='shuffle'){
   const cycle=Math.floor(stop/unlocked.length);
   let seed=forestSerialHash([w.forestLife?.routeSeed||0,last.key,cycle].join('/'));
   const route=unlocked.slice();
   for(let i=route.length-1;i>0;i--){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     const j=Math.floor(seed/4294967296*(i+1));
     [route[i],route[j]]=[route[j],route[i]];
   }
   return route[stop%route.length];
 }
 return unlocked[stop%unlocked.length]}
function forestViewArea(total,key){return FOREST_AREAS.find(a=>a.key===key)||forestAreaFor(total)}
function forestWeights(w){return w.every((v,i)=>v===DEFAULT_R[i])?[55,25,15,5]:[w[0],w[1],w[2],w[3]+w[4]]}
function forestMissCount(n){return Number.isFinite(n)?Math.max(0,Math.min(1000,Math.floor(n))):0}
function forestNextMisses(n,a,mode){return mode==='off'?0:a.rarity>=2?0:Math.min(1000,forestMissCount(n)+1)}
function fantasyEligible(w,env){return items('forest').filter(a=>Object.hasOwn(FANTASY_ART,a.id)&& (a.id==='forest-43'||a.id==='forest-44'&&env?.day==='night'&&env?.weather==='sun'||a.id==='forest-45'&&env?.day==='night'||a.id==='forest-46'&&forestNormalComplete(w)))}
// Only an eligible, not-yet-collected fantasy can advance or consume assistance.
function recordFantasyOpportunity(w,a,env){
 if(env.assist===false)return;
 const missing=fantasyEligible(w,env).filter(x=>!w.seen.includes(x.id));
 if(!missing.length)return;
 w.fantasyMisses=missing.some(x=>x.id===a.id)?0:Math.min(1000,forestMissCount(w.fantasyMisses)+1);
}
function fantasyDraw(w,env,rng=Math.random,allowRescue=true){const eligible=fantasyEligible(w,env),fresh=eligible.filter(a=>!w.seen.includes(a.id));if(!eligible.length)return null;const chance=specialChance(env,forestMissCount(w.fantasyMisses),specialLevel(env).fantasyMiss,allowRescue&&fresh.length>0);if(chance<1&&rng()>=chance)return null;const pool=fresh.length?fresh:eligible;return pool[Math.floor(rng()*pool.length)]}
const FOREST_FINISH_MISS=12;
function forestFreshCandidates(w,area,weights){const list=area.key==='secret'?items('forest').filter(a=>Object.hasOwn(FOREST_ART,a.id)):forestDemoCandidates(area),active=forestWeights(weights);return list.filter(a=>!w.seen.includes(a.id)&&active[a.rarity]>0)}
function forestFinishMiss(w,area,a,weights){if(!Object.hasOwn(FOREST_ART,a.id))return;if(!w.forestFinishMisses||typeof w.forestFinishMisses!=='object'||Array.isArray(w.forestFinishMisses))w.forestFinishMisses={};const fresh=forestFreshCandidates(w,area,weights);if(!w.seen.includes(a.id))w.forestFinishMisses[area.key]=0;else if(fresh.length)w.forestFinishMisses[area.key]=Math.min(FOREST_FINISH_MISS,forestMissCount(w.forestFinishMisses[area.key])+1)}
// 通常レアと未発見優先を決めた後だけ適用。条件外の種にも機会を残す。
function forestEncounterWeight(id,env){
 if(['forest-0','forest-4','forest-19','forest-26'].includes(id)&&env.day==='night')return 2;
 if(id==='forest-26'&&env.weather==='rain')return 2;
 if(id==='forest-31'&&env.season==='summer'&&['dusk','night'].includes(env.day))return 2;
 if(id==='forest-22'&&env.season==='summer')return 2;
 return 1;
}
function forestDraw(w,preference,mode,weights,allowRescue=true,rng=Math.random,env={}){const area=forestActiveArea(w,preference,env.open===true),seen=new Set(w.seen),misses=forestMissCount(w.forestMisses);if(area.key==='secret'){const special=fantasyDraw(w,env,rng,allowRescue);if(special)return special}const missing=forestFreshCandidates(w,area,weights);if(allowRescue&&mode!=='off'&&forestMissCount(w.forestFinishMisses?.[area.key])>=FOREST_FINISH_MISS&&missing.length){const rareDue=mode==='guarantee'&&misses>=20,rare=missing.filter(a=>a.rarity>=2),pool=rareDue&&rare.length?rare:missing;if(!rareDue||rare.length||!forestDemoCandidates(area).some(a=>a.rarity>=2&&forestWeights(weights)[a.rarity]>0))return pool[Math.floor(rng()*pool.length)]}const candidates=area.key==='secret'?items('forest').filter(a=>Object.hasOwn(FOREST_ART,a.id)):forestDemoCandidates(area);let groups=forestWeights(weights).map((weight,i)=>({weight,i,list:candidates.filter(a=>a.rarity===i)})).filter(g=>g.weight>0&&g.list.length);if(!groups.length){groups=[{weight:1,i:-1,list:candidates}];}else if(allowRescue){const rare=groups.filter(g=>g.i>=2);if(mode==='guarantee'&&misses>=20&&rare.length)groups=rare;else if(mode==='ramp')groups=groups.map(g=>({...g,weight:g.weight*(g.i>=2?1+Math.min(misses,40)*.15:1)}));}let roll=rng()*groups.reduce((n,g)=>n+g.weight,0);let group=groups[groups.length-1];for(const g of groups){roll-=g.weight;if(roll<0){group=g;break}}const fresh=group.list.filter(a=>!seen.has(a.id));const pool=fresh.length?fresh:group.list;const weighted=pool.map(animal=>({animal,weight:forestEncounterWeight(animal.id,env)}));
 let ticket=rng()*weighted.reduce((sum,entry)=>sum+entry.weight,0);
 for(const entry of weighted){ticket-=entry.weight;if(ticket<0)return entry.animal}
 return pool.at(-1)}

const FOREST_SEASONS=['spring','summer','autumn','winter'], FOREST_SEASON_LABEL={spring:'春',summer:'夏',autumn:'秋',winter:'冬'}, FOREST_WEATHER_LABEL={sun:'晴れ',cloud:'くもり',rain:'雨',fog:'霧',snow:'雪',rainbow:'雨上がり・虹',off:'演出なし'}, FOREST_LEVEL_LABEL=['芽生え','にぎわい','豊かな生態系'], FOREST_DAY_LABEL={dawn:'朝',day:'昼',dusk:'夕方',night:'夜'};
function forestNum(v){return Number.isFinite(v)?Math.max(0,v):0}
function forestAreaOf(id){return FOREST_AREAS.find(a=>a.ids?.has(id))||FOREST_AREAS[0]}
function forestEnsure(w){if(!w.forestLife||typeof w.forestLife!=='object'||Array.isArray(w.forestLife))w.forestLife={clock:0,sessions:0,counts:{}};const l=w.forestLife;l.clock=forestNum(l.clock);l.sessions=Math.floor(forestNum(l.sessions));if(!l.counts||typeof l.counts!=='object'||Array.isArray(l.counts))l.counts={};for(const a of FOREST_AREAS){const unique=forestDemoCandidates(a).filter(x=>w.seen.includes(x.id)).length,retained=(w.objects||[]).filter(x=>forestKnown(x.id)&&forestAreaOf(x.id).key===a.key).length;l.counts[a.key]=Math.max(unique,retained,Math.floor(forestNum(l.counts[a.key])))}return l}
function forestLevel(w,a){const unique=forestDemoCandidates(a).filter(x=>(w.seen||[]).includes(x.id)).length,count=Math.max(unique,forestNum(w.forestLife?.counts?.[a.key]));return a.key==='secret'?(unique>=4||count>=15?3:unique>=2||count>=6?2:1):unique>=8||count>=15?3:unique>=4||count>=6?2:1}
function forestGameDay(seconds,minutes){const p=(forestNum(seconds)%(minutes*60))/(minutes*60);return ['dawn','day','dusk','night'][Math.min(3,Math.floor(p*4))]}
function forestSeasonValue(mode,sessions,randomSeason,date=new Date()){if(FOREST_SEASONS.includes(mode))return mode;if(mode==='real'){const m=date.getMonth()+1;return m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter'}if(mode==='random')return randomSeason||'spring';return FOREST_SEASONS[Math.floor(forestNum(sessions)/3)%4]}
function forestWeatherRoll(season,previous,rng=Math.random){if(previous==='rain'&&rng()<.25)return 'rainbow';const x=rng();if(season==='winter'){return x<.4?'sun':x<.6?'cloud':x<.7?'rain':x<.8?'fog':'snow'}return x<.5?'sun':x<.75?'cloud':x<.9?'rain':'fog'}
function forestEnvironment(w,r){const mode=$('forestDay').value,day=mode==='game'?forestGameDay(w.forestLife?.clock,num('forestDayLength',1,120,15)):mode==='random'?(r?.forestRandomDay||'day'):actualDay($('daylight').value),season=forestSeasonValue($('forestSeason').value,w.forestLife?.sessions,r?.forestRandomSeason),weather=$('forestWeather').value==='auto'?(r?.forestWeatherNow||'sun'):$('forestWeather').value;const area=forestActiveArea(w,$('forestVisit').value,$('forestOpen').checked);return {day,season,weather,difficulty:$('specialDifficulty').value,assist:$('specialAssist').value!=='off',ramp:$('specialAssist').value==='ramp',open:$('forestOpen').checked,camera:$('forestCamera').value,quality:$('forestQuality').value,level:forestLevel(w,area),growth:forestSceneryGrowth(w,area),lightDance:w.seen.includes('forest-48'),garden:forestGarden(w,area).plants}}
function forestAdvance(r,dt,rate){if(r.theme!=='forest'||r.off)return;const l=r.world.forestLife||forestEnsure(r.world);l.clock+=dt;forestPopulationAdvance(r.world,dt*num('growRate',.5,2,1),rate);r.forestEffective=forestNum(r.forestEffective)+dt*rate;r.forestWeatherElapsed=forestNum(r.forestWeatherElapsed)+dt;if(r.forestWeatherElapsed>=300){r.forestWeatherElapsed%=300;r.forestWeatherNow=forestWeatherRoll(forestSeasonValue($('forestSeason').value,l.sessions,r.forestRandomSeason),r.forestWeatherNow)}}
function forestEndSeason(r){if(r.theme==='forest'&&!r.off&&!r.test&&r.forestEffective>=300)forestEnsure(r.world).sessions++}
function forestAwardLife(w,a){if(!forestKnown(a.id))return;const l=forestEnsure(w),key=forestAreaOf(a.id).key;l.counts[key]++}




const FOREST_FIELD_GUIDE=Object.freeze({
 "forest-0":["ノウサギ", "昼はやぶなどに身を隠し、草や木の芽、葉、木の皮を食べます。", "https://www.qsr.mlit.go.jp/chikugo/siryo/02-kawa/01_chikugo/honyurui/nousagi.html"],
 "forest-1":["ニホンリス", "秋には木の実を土に隠します。冬に掘り出して食べることができます。", "https://noichizoo.or.jp/park/zoo/children-zoo/japanese-squirrel.html"],
 "forest-2":["キツネ", "ネズミなどの小動物に加えて、果実も食べます。", "https://www.qsr.mlit.go.jp/chikugo/siryo/02-kawa/01_chikugo/honyurui/kitune.html"],
 "forest-3":["ニホンジカ", "晩春から初夏に子ジカが生まれます。生まれる時期には地域差があります。", "https://www.nies.go.jp/biodiversity/invasive/DB/detail/10340.html"],
 "forest-4":["フクロウ", "耳は顔の横の羽毛に隠れています。暗い林でも小動物が動く音を聞き取ります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1483.html"],
 "forest-6":["ツキノワグマ", "胸の白い模様は、一頭ずつ形が違います。模様のない個体もいます。", "https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/b31c972f856d40e.html"],
 "forest-9":["タヌキ", "山の中だけでなく、住宅地の近くでも暮らしています。", "https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/a1c260a57984dbf.html"],
 "forest-10":["キジ", "長い尾をもち、地上で過ごす鳥です。繁殖期の雄は顔の赤い部分が目立ちます。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1345.html"],
 "forest-11":["ヒバリ", "草原では、鳴きながら空高く上がります。石や柵に止まってさえずることもあります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1481.html?transfer=mobile_to_pc"],
 "forest-12":["モズ", "小さな体に、先がかぎのように曲がったくちばしがあります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1502.html"],
 "forest-13":["ホオジロ", "木のてっぺんや電線など、高くて見晴らしのよい所でさえずります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1487.html"],
 "forest-14":["ニホンカナヘビ", "草地や庭先で見られます。主な食べ物は昆虫やクモです。", "https://www.kensetsu.metro.tokyo.lg.jp/river/kankyo/ikimono/ikimono/ryou/501277"],
 "forest-15":["トノサマバッタ", "音を聞く器官は、後ろあしの付け根に近いところにあります。", "https://www.city.sapporo.jp/kankyo/biodiversity/chosa/documents/minizukan03konchu.pdf#page=11"],
 "forest-16":["ニホンザル", "日本固有のサルです。本州・四国・九州のほか、屋久島などの島にもすんでいます。", "https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/f8f6bc271403de9.html"],
 "forest-17":["ニホンカモシカ", "本州・四国・九州にすむ、日本固有の動物です。", "https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/ddc9e3b4850a172.html"],
 "forest-18":["ニホンアナグマ", "地面を掘るのが得意な動物です。", "https://www.toyama-familypark.jp/zukan/646"],
 "forest-19":["ムササビ", "日が暮れるころから活動し、高い木から別の木へ滑空します。", "https://www.ffpri.go.jp/tmk/introduction/documents/musasabi_panfu.pdf#page=2"],
 "forest-20":["ニホンヤマネ", "冬には落ち葉などで巣を作り、体を丸めて冬眠します。", "https://www.pref.nagasaki.jp/bunkadb/index.php/view/755"],
 "forest-21":["アカゲラ", "森で見上げると、おなかの下のほうの赤い羽が目印になります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/4521.html"],
 "forest-22":["オオルリ", "夏に日本で見られ、山の渓流沿いでさえずります。雄は青い背と白いおなかが目立ちます。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1397.html"],
 "forest-23":["ニホンアマガエル", "オタマジャクシの尾は、カエルの姿に変わるときに体に吸収されます。", "https://www.cgr.mlit.go.jp/yasaka/ikimono/organism2018/e0003.htm"],
 "forest-24":["モリアオガエル", "木の上に泡のかたまりを作り、その中に卵を産みます。", "https://www.nies.go.jp/biodiversity/invasive/DB/detail/40110.html"],
 "forest-25":["アカハライモリ", "背中はふつう暗い色で、おなかには赤と黒の模様があります。", "https://www.city.himeji.lg.jp/shisei/0000032167.html"],
 "forest-26":["サワガニ", "昼間は沢の石や落ち葉の下に隠れ、夜に動き回って餌を探します。", "https://www.qsr.mlit.go.jp/chikugo/siryo/02-kawa/01_chikugo/teisei/sawagani.html"],
 "forest-27":["カワセミ", "水辺の枝から水中を見つめ、魚を見つけると飛び込みます。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1408.html"],
 "forest-28":["キセキレイ", "渓流の石などに止まり、長い尾を上下に動かします。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1412.html"],
 "forest-29":["ヤマセミ", "頭には立った羽があり、体には白黒のまだら模様があります。渓流で魚を探します。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1503.html"],
 "forest-30":["カワガラス", "流れの速い川にもぐり、川底を歩いて水生昆虫などを探します。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1407.html"],
 "forest-31":["ゲンジボタル", "初夏の夜、水辺で成虫が光る姿を観察できます。見られる時期は地域で異なります。", "https://www.city.yokosuka.kanagawa.jp/0880/g_info/l100050815.html"],
 "forest-32":["オニヤンマ", "水の中でヤゴとして育ちます。チョウと違って、さなぎの時期はありません。", "https://www.chigamu.jp/chigadabe/detail/9355_4_1071/"],
 "forest-33":["ヤマドリ", "地上で木の実や昆虫を探し、眠るときは木の上に上がります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1504.html"],
 "forest-34":["ニホンテン", "昆虫や小動物に加えて、木の実などの果実も食べます。", "https://www.knsk-osaka.jp/zukan/zukan_database/mammal/f0de16a243c8957/f7e2f459d31ba06.html"],
 "forest-35":["オコジョ", "冬に白い毛に変わっても、しっぽの先には黒い色が残ります。", "https://oze-fnd.or.jp/ozb/learning/d65/"],
 "forest-36":["ニホンモモンガ", "前あしと後ろあしの間にある膜を広げて、木から木へ滑空します。", "https://www.rinya.maff.go.jp/j/kokuyu_rinya/kakusyu_siryo/pdf/00527_2_h8_006.pdf#page=3"],
 "forest-37":["ホシガラス", "暗い褐色の羽に白い斑点があります。ハイマツの実を蓄えることもあります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1489.html?transfer=mobile_to_pc"],
 "forest-38":["ゴジュウカラ", "木の幹を下りるとき、頭を下に向けたまま進むことができます。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1522.html"],
 "forest-39":["イヌワシ", "成鳥は頭の羽が金色を帯びます。大きな翼をゆるいＶ字に広げて滑空します。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1383.html"],
 "forest-40":["クマタカ", "山の広葉樹林にすみ、ネズミやヤマドリなどを食べる猛きん類です。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1417.html"],
 "forest-41":["ルリビタキ", "雄の若鳥は雌とよく似た色で、成長すると青い羽が目立ちます。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1360.html"],
 "forest-42":["コガラ", "枯れかけた木をくちばしで掘り、自分で巣穴を作ります。", "https://www.suntory.co.jp/eco/birds/encyclopedia/detail/1424.html"]
});
const FOREST_CRAB_STONE='assets/forest/backgrounds/crab-stone.webp';
const FOREST_LIFECYCLES=Object.freeze({
 'forest-6':{
  steps:[{at:0,key:'bearCub',label:'親について歩く子グマ',art:'bear-cub'},
   {at:3600,key:'grown',label:'成長したツキノワグマ'}],
  fact:'春には、母グマと子グマが一緒に行動することがあります。胸の模様の形を見比べてみよう。',
  sources:[['大阪府「ツキノワグマ」','https://www.pref.osaka.lg.jp/hodo/fumin/o120140/prs_50868.html']]
 },
 'forest-16':{
  steps:[{at:0,key:'infant',label:'親に寄りそう子ザル',art:'macaque-infant'},
   {at:900,key:'junior',label:'歩き回る子ザル',art:'macaque-junior'},
   {at:3600,key:'grown',label:'成長したニホンザル'}],
  fact:'地獄谷では春に生まれ、生後1週間ほどで歩けるようになります。2〜3か月たつと、子どもどうしで遊び始めます。',
  sources:[['地獄谷野猿公苑「ニホンザルの一生」','https://jigokudani-yaenkoen.co.jp/knowledge/lifetime/']]
 },
 'forest-0':{steps:[{at:0,key:'leveret',label:'子ウサギ',art:'hare-leveret'},{at:1800,key:'grown',label:'成長したノウサギ'}],fact:'ノウサギの子は毛が生え、目が開いた状態で生まれます。',sources:[['多摩動物公園','https://www.tokyo-zoo.net/tama/encyclopedia/tohoku-japanese-hare/index.html']]},
 'forest-2':{steps:[{at:0,key:'cub',label:'子ギツネ',art:'fox-cub'},{at:3600,key:'grown',label:'成長したキツネ'}],fact:'春に子が生まれ、巣穴で子育てをします。森では親子が近くにいる様子を観察できます。',sources:[['平川動物公園','https://hirakawazoo.jp/2026/09/28/japaneseredfox_comming_20261002/']]},
 'forest-15':{steps:[{at:0,key:'hopper',label:'バッタの幼虫',art:'locust-young'},{at:1200,key:'grown',label:'成虫'}],fact:'幼虫は脱皮をくり返します。さなぎの時期を経ずに、長い翅のある成虫になります。',sources:[['多摩動物公園','https://www.tokyo-zoo.net/topics/news/tama/464_28658_2024-07-05.html']]},
 'forest-24':{steps:[{at:0,key:'spawn',label:'枝の泡巣',art:'forest-frog-spawn'},{at:600,key:'tadpole',label:'水に落ちたオタマジャクシ',art:'forest-frog-tadpole'},{at:2400,key:'grown',label:'カエル'}],fact:'水辺の枝などにできた泡巣の中で卵がかえり、幼生は下の水に落ちます。ゲームでは卵塊の中の1匹を代表として追跡します。',sources:[['森林総合研究所 多摩森林科学園','https://www.ffpri.go.jp/tmk/midokoro/tanhou/5may/moriaogaerunotamago.html']]},
 'forest-3':{steps:[{at:0,key:'fawn',label:'子ジカ',art:'deer-fawn'},{at:3600,key:'grown',label:'成長したシカ'}],fact:SEASON_RECORDS['forest-47'].fact+' 成獣にも夏毛には白い斑点があります。冬毛は灰褐色です。森では春・夏に深緑の森で成長したシカが2頭以上いると、自動発見で子ジカに出会えます。有効育成60分で姿が変わります。季節の特別観察は別の記録です。',sources:[[SEASON_RECORDS['forest-47'].source,SEASON_RECORDS['forest-47'].url]]},
 'forest-23':{steps:[{at:0,key:'tadpole',label:'オタマジャクシ',art:'tree-frog-tadpole'},{at:300,key:'hindlegs',label:'後ろ足の出た幼生',art:'tree-frog-legs'},{at:600,key:'froglet',label:'尾の残る子ガエル',art:'tree-frog-froglet'},{at:1800,key:'grown',label:'尾のなくなったカエル'}],fact:'後ろ足が出てから前足が現れ、子ガエルになります。尾は変態に伴って吸収される。ゲームの育成時間は性成熟を表さない。',sources:[['国土交通省 中国地方整備局・弥栄ダム','https://www.cgr.mlit.go.jp/yasaka/ikimono/organism2018/e0003.htm'],['東京動物園協会（カエルの変態の例）','https://www.tokyo-zoo.net/topics/news/tama/764_28227_2023-10-13.html']]},
 'forest-32':{steps:[{at:0,key:'nymph',label:'ヤゴ',art:'dragonfly-nymph'},{at:2700,key:'grown',label:'成虫'}],fact:'幼虫は水中で数年を過ごし、羽化して成虫になる。さなぎの段階はない。ゲームでは短縮して表現する。',sources:[['茅ヶ崎市博物館','https://www.chigamu.jp/chigadabe/detail/9355_4_1071/'],['三鷹市','https://www.city.mitaka.lg.jp/c_service/115/115365.html']]}
});
function forestLifeStage(pop,entry){const c=FOREST_LIFECYCLES[entry?.species];if(!c)return null;if(!forestBeganYoung(entry))return c.steps[c.steps.length-1];const age=Math.max(0,pop.clock-entry.joined);return c.steps.findLast(x=>age>=x.at)||c.steps[0]}
function forestJuvenileArrival(pop,id,{fresh=false,manual=false,area='',season=''}={},rng=Math.random){if(fresh||manual||id==='forest-24')return false;
 if(['forest-0','forest-2','forest-6','forest-15','forest-16'].includes(id)){
   if(area!==(['forest-6','forest-16'].includes(id)?'deep-green':'beginning')||!['spring','summer'].includes(season))return false;
   const family=pop.entries.filter(e=>e.species===id);
   if(!family.length||family.some(e=>forestLifeStage(pop,e).art))return false;
   return !family.some(e=>e.young)||rng()<.25;
 }
 if(id==='forest-3'){
   if(area!=='deep-green'||!['spring','summer'].includes(season))return false;
   const deer=pop.entries.filter(e=>e.species===id);
   if(deer.length<2||deer.some(e=>forestLifeStage(pop,e).key==='fawn'))return false;
   return !deer.some(e=>e.fawn)||rng()<.25;
 }
 if(!Object.hasOwn(FOREST_LIFECYCLES,id)||area!=='stream'||id==='forest-23'&&!['spring','summer'].includes(season))return false;return !pop.entries.some(e=>e.species===id&&e.lifeStart===true)||rng()<.25}
function forestSpawnBrood(w,area,env){
 if(area.key!=='stream'||!['spring','summer'].includes(env.season))return null;
 const species='forest-24',pop=forestPopulationEnsure(w);
 const frogs=pop.entries.filter(e=>e.species===species);
 const parents=frogs.filter(e=>forestLifeStage(pop,e).key==='grown'&&pop.clock-e.joined>=900);
 if(parents.length<2||frogs.some(e=>e.brood&&pop.clock-e.joined<3600))return null;
 const frog=items('forest').find(a=>a.id===species);
 const object={...frog,serial:uid(),img:'',x:62,y:55};
 pop.entries.push({id:object.serial,species,joined:pop.clock,brood:true,parents:parents.slice(0,2).map(e=>e.id)});
 w.objects.push(object);if(w.objects.length>40)w.objects.shift();
 return object;
}
function forestLifeObjects(w,objects,area){
 const grass=Object.entries(w.forestGarden?.[area?.key]?.plants||{}).filter(([,kind])=>kind==='flower'||kind==='reed');
 if(grass.length){
  let visitor=0;
  objects=objects.map(o=>{
   if(o.id!=='forest-15')return o;
   const at=gardenPosition(Number(grass[visitor++%grass.length][0]));
   return {...o,x:at.x*100,y:45+(at.y*100-58)/.8};
  });
 }
if(!objects.some(o=>Object.hasOwn(FOREST_LIFECYCLES,o.id)))return objects;const pop=forestPopulationRead(w),entries=new Map(),representatives=new Map();for(const e of pop.entries){if(!Object.hasOwn(FOREST_LIFECYCLES,e.species))continue;entries.set(e.id,e);const old=representatives.get(e.species);if(!old||forestLifeStage(pop,e).art)representatives.set(e.species,e)}return objects.map(o=>{if(!Object.hasOwn(FOREST_LIFECYCLES,o.id))return o;const e=entries.get(o.serial)||representatives.get(o.id),stage=forestLifeStage(pop,e||{species:o.id});const adult=['cub','bearCub','infant','junior'].includes(stage.key)&&objects.find(a=>a.id===o.id&&a.serial===e?.parent);
 const herdMate=o.id==='forest-3'&&objects.find(other=>other.id===o.id&&other.serial!==o.serial&&
   forestLifeStage(pop,entries.get(other.serial)||{species:o.id}).key==='grown');
 const neighbor=adult||(herdMate&&stage.key==='fawn'?herdMate:null);
 const distance=stage.key==='bearCub'?14:stage.key==='fawn'?15:stage.key==='cub'?12:stage.key==='infant'?8:stage.key==='junior'?10:9;
 const left=neighbor&&(neighbor.x>90-distance||(neighbor.x>=10+distance&&(stage.key==='infant'||(stage.key!=='junior'&&neighbor.x>65))));
 let position=neighbor?{x:neighbor.x+(left?-distance:distance),y:neighbor.y+3}:{};
 if(neighbor&&['cub','bearCub','fawn'].includes(stage.key)){
  // Try either flank of a real companion before accepting an overlap.
  const anchors=adult?[adult]:objects.filter(other=>other.id===o.id&&other!==o);
  let best=-Infinity;
  for(const anchor of anchors)for(const sign of (left?[-1,1]:[1,-1])){
   const x=anchor.x+distance*sign,y=anchor.y+3;
   if(x<9||x>91)continue;
   const gap=Math.min(16,...objects.filter(v=>v!==o&&v!==anchor)
    .map(v=>Math.hypot(v.x-x,(forestHeight(v)-forestHeight({y}))*.65)));
   if(gap>best){position={x,y};best=gap}
  }
 }
 return {...o,...position,...(adult?{parentSerial:adult.serial}:{}),lifeStage:stage.key,lifeLabel:stage.label}})}
function forestLifeImage(id,season,stage){
 if(id==='forest-20'&&season==='winter')return 'assets/forest/action/winter-nest.webp';
 const entry=FOREST_LIFECYCLES[id]?.steps.find(x=>x.key===stage);return entry?.art?'assets/forest/characters/'+entry.art+'.webp':forestArt(id,season)}
function forestLifeDemo(id,mode){const c=FOREST_LIFECYCLES[id];if(!c)return null;return mode==='young'?c.steps[0]:mode==='legs'&&id==='forest-23'?c.steps[1]:mode==='transition'&&c.steps.length>=3?c.steps.at(-2):c.steps[c.steps.length-1]}
function forestLifeCatalog(tile,id){
 forestDemoLink(tile,id);
 const encounter=Object.values(FOREST_ACTIONS).find(a=>a.id===id);
 if(encounter)tile.append(el('p','muted','観察のヒント　'+encounter.hint+'（ゲーム内の演出）'));
 if(id==='forest-31')tile.append(el('p','muted','観察のヒント　夏の夕方や夜に「光の舞」を記録すると、その森の夏の水辺に光が広がります。光の数は演出です。'));
 if(id==='forest-32')tile.append(el('p','muted','観察のヒント　ヤゴと成虫がいる場所を比べよう。昼は川沿いの飛び方に注目。'));
 if(id==='forest-26')tile.append(el('p','muted','観察のヒント　昼と夜で、苔の石からどこまで出てくるか比べてみよう。動きはゲームの表現です。'));
 const c=FOREST_LIFECYCLES[id];if(!c)return;const box=el('div','life-catalog');box.append(el('b','','成長のようす'));for(const step of c.steps){const row=el('div','life-step'),im=el('img');im.src=forestLifeImage(id,'summer',step.key);im.alt=step.label;im.loading='lazy';im.onerror=()=>im.remove();row.append(im,el('small','',step.label+(step.art?'':'（成長後）')));box.append(row)}box.append(el('p','muted',c.fact));
 if(id==='forest-6')box.append(el('p','muted','ゲーム内の条件　深緑の森の春・夏に、成獣がいると自動発見で子グマに出会えます。有効育成60分で成獣になります。'));
 if(id==='forest-16')box.append(el('p','muted','ゲーム内の条件　深緑の森の春・夏に、親がいると自動発見で子ザルが仲間になります。有効育成15分で歩く姿、60分で成長後の姿に変わります。実際の年月とは異なります。'));for(const [label,url] of c.sources){const link=el('a','',label+'（出典）');link.href=url;link.target='_blank';link.rel='noopener noreferrer';box.append(link)}tile.append(box)}

const FOREST_FAMILIARITY=['新しい仲間','なじんできた','森の仲間'];
function forestPopulationRead(w){const old=w.forestPopulation;if(old&&Number.isFinite(old.clock)&&old.clock>=0&&Array.isArray(old.entries))return old;const entries=[],ids=new Set(),species=new Set();for(const o of w.objects||[]){if(!forestKnown(o.id)||!w.seen.includes(o.id))continue;let id=typeof o.serial==='string'&&o.serial?o.serial:'legacy-'+o.id+'-'+entries.length;if(ids.has(id))id='legacy-'+o.id+'-'+entries.length;while(ids.has(id))id+='-';ids.add(id);species.add(o.id);entries.push({id,species:o.id,joined:0,legacy:true})}for(const id of new Set(w.seen)){if(!forestKnown(id)||species.has(id))continue;let key='legacy-species-'+id;while(ids.has(key))key+='-';ids.add(key);entries.push({id:key,species:id,joined:0,legacy:true})}return {clock:0,entries,legacy:entries.length>0}}
function forestPopulationEnsure(w){if(!w.forestPopulation)w.forestPopulation=forestPopulationRead(w);return w.forestPopulation}
function forestPopulationAdvance(w,dt,rate){const pop=forestPopulationEnsure(w);pop.clock+=Math.max(0,dt)*Math.max(0,Math.min(1,rate));}
function forestPopulationAdd(w,o,context){if(!forestKnown(o.id))return;const pop=forestPopulationEnsure(w);if(!pop.entries.some(x=>x.id===o.serial)){const lifeStart=forestJuvenileArrival(pop,o.id,context);pop.entries.push({id:o.serial,species:o.id,joined:pop.clock,legacy:false,...(lifeStart?(o.id==='forest-3'?{fawn:true}:['forest-0','forest-2','forest-6','forest-15','forest-16'].includes(o.id)?{young:true,...(['forest-2','forest-6','forest-16'].includes(o.id)?{parent:pop.entries.find(e=>e.species===o.id).id}:{})}:{lifeStart:true}):{})});return lifeStart}return false}
function forestFamiliarity(pop,entry){const seconds=Math.max(0,pop.clock-entry.joined);return {seconds,stage:seconds>=3600?2:seconds>=900?1:0}}
function forestPopulationRows(w,area='all',species='all'){const pop=forestPopulationRead(w),map=new Map(items('forest').map(a=>[a.id,a]));return pop.entries.filter(e=>map.has(e.species)&&(area==='all'||forestAreaOf(e.species).key===area)&&(species==='all'||e.species===species)).map(e=>({...e,animal:map.get(e.species),life:forestLifeStage(pop,e),...forestFamiliarity(pop,e)}))}
// Derived entirely from this world's known juvenile records. Never infer an old age.
function forestBeganYoung(e){
 return e.young===true||e.lifeStart===true||(e.species==='forest-3'&&e.fawn===true)||(e.species==='forest-24'&&e.brood===true);
}
function forestGrowthChanges(pop,start){
 const changes=new Map();
 for(const e of pop.entries){
  if(!forestBeganYoung(e))continue;
  const step=forestLifeStage(pop,e);
  if(!step?.at||e.joined+step.at<=start)continue;
  const previous=changes.get(e.species);
  if(!previous||step.at>previous.at)changes.set(e.species,step);
 }
 return items('forest').filter(a=>changes.has(a.id)).map(a=>a.name+'（'+changes.get(a.id).label+'）');
}
function forestGrowthJournal(pop){
 const rows=new Map();
 for(const e of pop.entries){
  if(!forestBeganYoung(e))continue;
  const stages=FOREST_LIFECYCLES[e.species]?.steps;
  if(!stages)continue;
  const current=forestLifeStage(pop,e),next=stages[stages.indexOf(current)+1];
  const row=rows.get(e.species)||{done:0,growing:0};
  if(!next)row.done++;
  else{
   row.growing++;
   const left=Math.ceil((next.at-(pop.clock-e.joined))/60);
   if(!row.next||left<row.left)Object.assign(row,{left,next:next.label});
  }
  rows.set(e.species,row);
 }
 return rows;
}
function showGrowthJournal(pop){
 const rows=forestGrowthJournal(pop),done=[...rows.values()].filter(r=>r.done).length;
 $('lifeGoal').textContent='この森で幼体・卵から育った種類　'+done+' / '+Object.keys(FOREST_LIFECYCLES).length+'種';
 const tiles=[];
 for(const animal of items('forest')){
  const row=rows.get(animal.id);
  if(!row)continue;
  const b=el('button','population-group');
  b.append(el('b','',animal.name+'　成長済み '+row.done+'個体'));
  if(row.next)b.append(el('small','muted','育成中 '+row.growing+'個体 ／ '+row.next+'まで有効育成あと約'+row.left+'分'));
  b.onclick=()=>{$('populationArea').value='all';renderForestPopulation(true);$('populationSpecies').value=animal.id;renderForestPopulation(true);$('populationList').scrollIntoView({block:'nearest'})};
  tiles.push(b);
 }
 $('lifeRows').replaceChildren(...tiles);
}
let populationPage=0;
function renderForestPopulation(reset=false){if(!p)return;showGrowthJournal(forestPopulationRead(savedForest()));if(reset)populationPage=0;const w=savedForest(),pop=forestPopulationRead(w),area=$('populationArea').value,sel=$('populationSpecies'),previous=sel.value||'all',all=forestPopulationRows(w,area),groups=new Map();for(const e of all){if(!groups.has(e.species))groups.set(e.species,{animal:e.animal,count:0,stages:[0,0,0]});const g=groups.get(e.species);g.count++;g.stages[e.stage]++}sel.replaceChildren(new Option('すべて','all'),...Array.from(groups.values(),g=>new Option(g.animal.name,g.animal.id)));sel.value=groups.has(previous)?previous:'all';$('populationSummary').textContent='記録された個体 '+pop.entries.length+' ／ 種類 '+new Set(pop.entries.map(e=>e.species)).size+' ／ 有効育成 '+Math.floor(pop.clock/60)+'分';$('populationLegacy').textContent=pop.legacy?'旧セーブから確認できる個体・種類のみ復元。旧版で表示履歴から外れた重複個体と過去の個体別育成時間は復元できません。':'発見記録を個体ごとに保持します。';$('populationGroups').replaceChildren(...Array.from(groups.values(),g=>{const b=el('button','population-group');b.type='button';b.setAttribute('aria-pressed',String(sel.value===g.animal.id));b.append(el('b','',g.animal.name+'　'+g.count+'個体'),el('small','muted',g.stages.map((n,i)=>FOREST_FAMILIARITY[i]+' '+n).join(' ／ ')));b.onclick=()=>{sel.value=sel.value===g.animal.id?'all':g.animal.id;renderForestPopulation(true)};return b}));const rows=sel.value==='all'?all:all.filter(e=>e.species===sel.value),pages=Math.max(1,Math.ceil(rows.length/30));populationPage=Math.min(populationPage,pages-1);$('populationPage').textContent=(populationPage+1)+' / '+pages+' ページ（'+rows.length+'個体）';$('populationPrev').disabled=populationPage===0;$('populationNext').disabled=populationPage>=pages-1;$('populationList').replaceChildren(...rows.slice(populationPage*30,populationPage*30+30).map((e,i)=>{const row=el('div','population-entry'),info=el('div');info.append(el('b','',e.animal.name),el('small','muted','記録 '+(populationPage*30+i+1)+' ／ 有効育成 '+Math.floor(e.seconds/60)+'分'+(e.legacy?'（旧記録から復元）':'')));const pic=artOrEmoji(e.animal);if(e.brood)info.append(el('small','muted','この森の泡巣で育った代表個体'));if(e.life){if(pic.tagName==='IMG'){pic.src=forestLifeImage(e.species,undefined,e.life.key);pic.alt=e.life.label}info.append(el('small','','成長段階：'+e.life.label+(e.life.art?'（ゲーム内育成中）':'')))}row.append(pic,info,el('span','tag',FOREST_FAMILIARITY[e.stage]));return row}));if(!rows.length)$('populationList').append(el('p','muted','まだ記録された個体はありません。継続育成で発見すると追加されます。'))}

const FOREST_TITLES=Object.freeze([
 {id:'first',name:'森への第一歩',condition:'実在生物を初めて発見',count:1},
 {id:'five',name:'小さな観察者',condition:'実在5種類発見',count:5},
 {id:'ten',name:'森の探検家',condition:'実在10種類発見',count:10},
 {id:'twenty',name:'生き物博士',condition:'実在20種類発見',count:20},
 {id:'stream',name:'水辺の探検家',condition:'せせらぎの森解放',total:35},
 {id:'sky',name:'天空の冒険者',condition:'天空の森解放',total:60},
 {id:'secret',name:'神秘への扉',condition:'神秘の森解放',secret:true},
 {id:'phantom',name:'幻の目撃者',condition:'幻想生物を初発見',fantasy:true},
 {id:'seasons',name:'四季の観察者',condition:'季節限定4枠発見',seasons:true},
 {id:'guardian',name:'森の守り人',condition:'通常4エリアすべて最終段階',allLevels:true},
 {id:'doctor',name:'森の大博士',condition:'実在40種類発見',count:40},
 {id:'legend',name:'伝説の森',condition:'全48枠発見',all48:true}
]);
function forestTitleIds(w){const count=forestCount(w.seen);return FOREST_TITLES.filter(t=>!t.pending&&(t.all48?forestAll48(w):t.seasons?seasonalCount(w.seen)===4:t.allLevels?forestNormalComplete(w):t.secret?forestUnlocked(w,FOREST_AREAS[4]):t.fantasy?fantasyCount(w.seen)>0:t.count!==undefined?count>=t.count:w.total>=t.total)).map(t=>t.id)}
const FOREST_GOALS=[{id:'world',name:'森の完成',check:forestComplete},{id:'real',name:'通常図鑑完成',check:w=>forestCount(w.seen)===40},{id:'all',name:'48枠完全コンプリート',check:forestAll48}];
function forestAchievementIds(w){return FOREST_GOALS.filter(g=>g.check(w)).map(g=>g.id)}
function forestAchievementDelta(before,w){return FOREST_GOALS.filter(g=>!before.includes(g.id)&&g.check(w)).map(g=>g.name)}
function forestLevelDelta(before,w){return FOREST_AREAS.flatMap((a,i)=>forestUnlocked(w,a)&&forestLevel(w,a)>before[i]?[a.name+' Lv.'+forestLevel(w,a)+' '+FOREST_LEVEL_LABEL[forestLevel(w,a)-1]]:[])}
function forestTitleDelta(before,w){const prev=new Set(before);return FOREST_TITLES.filter(t=>!prev.has(t.id)&&forestTitleIds(w).includes(t.id)).map(t=>t.name)}
// Only stamp crossings witnessed in this activity. Older worlds have no known dates.
function recordForestAwards(w,titles,goals,date){
 for(const [prior,now] of [[titles,forestTitleIds(w)],[goals,forestAchievementIds(w)]]){
  for(const id of now)if(!prior.includes(id))(w.forestAwardDates??={})[id]??=date;
 }
}
function forestAwardDate(w,id){
 const stamp=w.forestAwardDates?.[id];
 return stamp?new Date(stamp).toLocaleString('ja-JP'):'日時の記録なし';
}
function forestMilestone(w){const areas=FOREST_AREAS.filter(a=>forestUnlocked(w,a)),max=areas.filter(a=>forestLevel(w,a)===3).length;return {count:forestCount(w.seen),available:Object.keys(FOREST_ART).length,unlocked:areas.length,max,areaCount:FOREST_AREAS.length}}
function exportForestWorld(){
 if(!p?.worlds.forest||run)return;
 download('QuietQuest-forest-'+localDateStamp()+'.json',JSON.stringify({format:'QuietQuest-forest',schema:1,name:forestIdentity().name,world:p.worlds.forest}),'application/json');
}
async function importForestWorld(event){
 const file=event.target.files?.[0];event.target.value='';if(!file||run||!writable)return;
 const profile=p;
 try{
   if(file.size>20*1024*1024)throw Error('20MBまで読み込めます');
   const item=JSON.parse(await file.text());
   if(!isObj(item?.world))throw Error('森の記録がありません');
   if(item?.format!=='QuietQuest-forest'||item.schema!==1||typeof item.name!=='string'||!item.name.trim()||item.name.length>80)throw Error('森のバックアップ形式を確認してください');
   const probe=defaultProfile('読込確認');probe.worlds.forest=item.world;
   validate({schema:1,profiles:[probe],active:probe.id,rarity:[...DEFAULT_R]});
   if(run||p!==profile||!writable)return;
   if(!confirm('「'+item.name+'」を別の森として追加しますか？ 現在の森は保存します。セーブの累計発見数は変わりません。'))return;
   await commitForestChange({id:uid(),name:item.name.trim()},item.world,
    [...p.forestArchives||[],{...forestIdentity(),world:p.worlds.forest||makeWorld()}]);
 }catch(error){warn('森を読み込めませんでした：'+error.message)}
}
function renderWorldCatalog(){
 const root=$('worldCatalogEntries');if(!$('worldCatalog').open){root.replaceChildren();return}
 const history=savedForest().activities||[];$('worldHistory').replaceChildren(...history.map(r=>el('p','',new Date(r.date).toLocaleString('ja-JP')+' ／ '+r.name+' ／ '+fmt(r.seconds)+' ／ 自動'+r.auto+'・手動'+r.manual)));if(!history.length)$('worldHistory').textContent='更新後に終了した継続活動の記録はありません。';
 const seen=new Set(savedForest().seen),kind=$('worldKind').value;
 const cards=[];
 for(const a of items('forest')){
   if(!seen.has(a.id))continue;
   const category=Object.hasOwn(FOREST_ART,a.id)?'normal':Object.hasOwn(FANTASY_ART,a.id)?'fantasy':Object.hasOwn(SEASON_RECORDS,a.id)?'seasonal':'legacy';
   if(kind!=='all'&&category!==kind)continue;
   const card=el('div','tile');card.append(artOrEmoji(a),el('b','',a.name),el('small','muted',category==='legacy'?'旧版の記録':rarityName(a)));
   card.append(el('small','muted',forestObservationText(savedForest(),a.id)));cards.push(card);
 }
 root.replaceChildren(...(cards.length?cards:[el('p','muted','この森には、該当する発見記録がまだありません。')]));
}
function forestIdentity(){return p.forestIdentity||{id:'original',name:'最初の森'}}
function renderForestWorldList(){
 const current=forestIdentity(),select=$('forestWorldList'),all=[current,...p.forestArchives||[]];
 select.replaceChildren(...all.map(x=>new Option(x.name,x.id)));select.value=current.id;
 for(const id of ['forestWorldList','forestWorldNew','forestWorldReset','forestWorldCopy','forestWorldRename','forestWorldImport','forestWorldExport'])$(id).disabled=!!run||!writable;
 $('forestWorldExport').disabled=$('forestWorldCopy').disabled=!!run||!writable||!p.worlds.forest;
}
let forestSaving=false;
async function commitForestChange(identity,world,archives){
 if(forestSaving||run||!ready||!writable)return false;
 const profile=p,app=$('app');
 const candidate={...profile,forestIdentity:identity,forestArchives:archives,worlds:{...profile.worlds}};
 if(world)candidate.worlds.forest=world;
 const state={...data,profiles:data.profiles.map(q=>q===profile?candidate:q)};
 if(!state.profiles.includes(candidate))return false;
 forestSaving=true;app.inert=true;
 try{
  if(!await persist(true,state)){
   renderForestWorldList();
   warn('森の変更を保存できなかったため、元の森を維持しました。端末の空き容量を確認してください。');
   return false;
  }
  Object.assign(profile,candidate);lastFinal=null;refreshAll();return true;
 }finally{forestSaving=false;app.inert=false}
}
async function changeForestWorld(action){
 if(!ready||!writable||run)return;
 const active=forestIdentity(),archives=p.forestArchives||[];
 if(action==='select'){
   const index=archives.findIndex(w=>w.id===$('forestWorldList').value);
   if(index<0)return;
   const next=archives[index],updated=archives.slice();updated[index]={...active,world:p.worlds.forest||makeWorld()};
   return commitForestChange({id:next.id,name:next.name},next.world,updated);
 }else{
   if(action==='reset'&&!confirm('現在の森を保管して、初期状態から始めますか？ 学級図鑑と元の世界の記録は保持します。'))return;
   const fallback=action==='reset'?active.name+'・次の周回':action==='rename'?active.name:action==='copy'?active.name+'のコピー':'新しい森';
   const name=prompt('森の名前',fallback)?.trim().slice(0,80);if(!name)return;
   if(action==='rename')return commitForestChange({...active,name},p.worlds.forest,archives);
   else{
     const world=p.worlds.forest||makeWorld();
     return commitForestChange({id:uid(),name},action==='copy'?structuredClone(world):makeWorld(),
       [...archives,{...active,world}]);
   }
 }
}
function savedForest(){return p?.worlds?.forest||makeWorld()}
async function forestCertificate(){
 const w=savedForest();if(!forestComplete(w))return;
 const name=forestIdentity().name,issued=localDateStamp(),completed=w.forestAwardDates?.world;
 const canvas=el('canvas');canvas.width=1440;canvas.height=960;
 const c=canvas.getContext('2d'),bg=await loadLocalImage('assets/forest/backgrounds/secret.webp');
 c.fillStyle='#102e32';c.fillRect(0,0,1440,960);
 if(bg)drawCover(c,bg,0,0,1440,960);
 c.fillStyle='#fffaf0f5';c.fillRect(115,95,1210,770);
 c.strokeStyle='#ae8839';c.lineWidth=3;c.strokeRect(129,109,1182,742);
 const line=(text,y,font,color='#173f32')=>{
  c.textAlign='center';c.font=font;c.fillStyle=color;c.fillText(text,720,y,1090);
 };
 line('QuietQuest    ／    動物の森',203,'bold 30px sans-serif','#775626');
 line('森の達成証',334,'bold 90px serif');
 line(name,445,'bold 52px serif');
 line('四つの森を育て、星降る神秘の森への道を開きました。',548,'36px serif');
 line('実在 '+forestCount(w.seen)+' / 40　　幻想 '+fantasyCount(w.seen)+' / 4　　季節 '+seasonalCount(w.seen)+' / 4',648,'bold 34px sans-serif');
 line('完成日　'+(completed?localDateStamp(new Date(completed)):'記録なし')+'　　　発行日　'+issued,778,'28px sans-serif','#665231');
 canvas.toBlob(blob=>{if(blob)download('QuietQuest-達成証-'+issued+'.png',blob,'image/png');else warn('達成証の画像を作成できませんでした。')},'image/png');
}
function renderForestTitles(){if(!p)return;const w=savedForest(),earned=new Set(forestTitleIds(w)),m=forestMilestone(w);$('forestTitleScope').textContent='セーブ：'+p.name+' ／ 森：'+forestIdentity().name+(p.worlds.forest?'':'（まだ保存なし）');$('forestAfter').hidden=!forestComplete(w);
 $('forestGoalDates').replaceChildren(...FOREST_GOALS.filter(g=>g.check(w)).map(g=>el('p','',g.name+'　'+forestAwardDate(w,g.id))));
 if(forestComplete(w))forestObservationQuest(w);
 $('forestNextGoal').textContent=forestCount(w.seen)<40?'次の目標：実在40種を観察しよう。残り'+(40-forestCount(w.seen))+'種。':!forestAll48(w)?'次の目標：四季と神秘の森を再訪し、48枠の記録をそろえよう。':'全48枠達成。学級で次の観察目標を決めたり、新しい森を育てたりできます。';
 $('forestReplay').disabled=$('nextSafari').disabled=!!run||!writable;
 const milestones=[['公開済み通常生物',m.count,m.available],['公開済みエリア解放',m.unlocked,m.areaCount],['公開済みエリア最終段階',m.max,m.areaCount],['幻想生物（架空）',fantasyCount(w.seen),4],['森の完成',forestComplete(w)?1:0,1],['季節の特別観察',seasonalCount(w.seen),4],['48枠完全収集',forestCount(w.seen)+fantasyCount(w.seen)+seasonalCount(w.seen),48]];$('forestMilestones').replaceChildren(...milestones.map(([label,n,max])=>{const box=el('div','title-progress');const bar=el('progress');bar.max=max;bar.value=n;box.append(el('b','',label),el('p','',n+' / '+max),bar);return box}));$('forestTitleGrid').replaceChildren(...FOREST_TITLES.map(t=>{const box=el('div','titlecard');box.dataset.earned=String(earned.has(t.id));box.dataset.pending=String(!!t.pending);box.append(el('b','',t.name),el('small','muted',t.condition),el('small','',t.pending?'開発中・獲得不可':earned.has(t.id)?'獲得済み　'+forestAwardDate(w,t.id):'未獲得'));return box}));}
function forestViewGroups(w,area){
 const seen=new Set(w.seen),species=forestDemoCandidates(area).filter(a=>seen.has(a.id));
 const pop=forestPopulationRead(w);
 const objects=species.map(a=>({...a,img:'',serial:'view-'+area.key+'-'+a.id}));
 for(const id of Object.keys(FOREST_LIFECYCLES)){
   const representative=objects.find(o=>o.id===id);
   if(!representative)continue;
   const young=pop.entries.findLast(e=>e.species===id&&forestLifeStage(pop,e).art);
   const grown=pop.entries.find(e=>e.id===young?.parent&&e.species===id)||pop.entries.find(e=>e.species===id&&!forestLifeStage(pop,e).art);
   if(young&&grown){
     representative.serial=grown.id;
     objects.splice(objects.indexOf(representative)+1,0,{...representative,serial:young.id});
   }
 }
 return objects;
}
function forestViewObjects(w,area,objects=forestViewGroups(w,area)){
 const cols=Math.min(6,objects.length);
 const layout=objects.map((o,i)=>({...o,viewRepresentative:true,x:cols===1?48:12+(i%cols)*76/(cols-1),y:48+Math.floor(i/6)*23+(i%2)*5}));
 if(layout.length&&layout.every(o=>o.id===layout[0].id)){
  layout[0].x=area.key==='stream'?52:48;
  layout[0].y=area.key==='stream'?85:66;
 }
 return forestLifeObjects(w,layout,area);
}
// Representative and juvenile are adjacent. Keep them on the same page even on two-core devices.
function forestPages(all,size){
 const pages=[[]];
 for(let i=0;i<all.length;){
  const count=all[i+1]?.id===all[i].id?2:1;
  if(pages.at(-1).length+count>size)pages.push([]);
  pages.at(-1).push(...all.slice(i,i+count));
  i+=count;
 }
 return pages;
}
let forestViewTimer=0;
let forestPageKey='',forestPage=0,forestPageSize=12,forestPageCount=1;
function forestViewPage(w,area,update=false){
 const all=forestViewGroups(w,area);
 if(update){
  const camera=$('viewCamera').value;
  const limit=$('viewSmallGroups').checked?4:camera==='zoom'?6:camera==='near'?8:12;
  const size=Math.min(limit,forestRenderLimit(12,$('viewPreview').clientWidth));
  const key=JSON.stringify([area.key,all.map(o=>o.serial)]);
  const pages=forestPages(all,size);
  if(key!==forestPageKey){forestPageKey=key;forestPage=0}
  else if(size!==forestPageSize){
   // Keep the first visible resident in view when changing magnification.
   const anchor=forestPages(all,forestPageSize)[forestPage]?.[0];
   forestPage=Math.max(0,pages.findIndex(group=>group.includes(anchor)));
  }
  forestPageSize=size;
  forestPageCount=pages.length;
  forestPage=(forestPage+forestPageCount)%forestPageCount;
  $('viewPrevResidents').hidden=$('viewResidents').hidden=forestPageCount===1;
  $('viewResidents').textContent='次の生き物（'+(forestPage+1)+' / '+forestPageCount+'）';
  return forestViewObjects(w,area,pages[forestPage]);
 }
 return forestViewObjects(w,area,forestPages(all,forestPageSize)[forestPage]||[]);
}
function renderForestViewing(){if(!p)return;renderForestWorldList();renderWorldCatalog();const w=savedForest(),areas=FOREST_AREAS.filter(a=>forestUnlocked(w,a)),select=$('viewArea'),previous=select.value;const choices=areas.map(a=>a.key).join('|');if(select.dataset.choices!==choices){select.replaceChildren(...areas.map(a=>new Option(a.name,a.key)));select.dataset.choices=choices;if(areas.some(a=>a.key===previous))select.value=previous;else select.value=areas[areas.length-1].key}
const area=areas.find(a=>a.key===select.value)||areas[0],day=$('viewDay').value,season=$('viewSeason').value;const env={day:day==='saved'?forestGameDay(w.forestLife?.clock,Number(p.config?.forestDayLength)||15):day,season:season==='saved'?forestSeasonValue('game',w.forestLife?.sessions):season,weather:$('viewWeather').value,camera:$('viewCamera').value,quality:$('viewQuality').value,level:forestLevel(w,area),growth:forestSceneryGrowth(w,area),lightDance:w.seen.includes('forest-48'),garden:forestGarden(w,area).plants};
$('spiritViewChoice').hidden=area.key!=='secret';
$('viewSpirits').disabled=$('viewMotion').value==='still'||['light','still'].includes(env.quality);
const spiritView=area.key==='secret'&&$('viewSpirits').checked&&!$('viewSpirits').disabled;
renderGarden(w,area);const objects=forestViewPage(w,area,true);
$('youngViewChoice').hidden=!objects.some(o=>['cub','bearCub','fawn'].includes(o.lifeStage));
$('viewYoung').disabled=$('viewSpirits').disabled;
const youngView=!$('youngViewChoice').hidden&&$('viewYoung').checked&&!$('viewYoung').disabled;
$('viewSaveImage').disabled=memorialBusy||!p.worlds.forest;$('viewNote').textContent=run?'活動中：保存済みの記録のみ観賞します。進行中の活動は停止しません。':p.worlds.forest?'発見済み '+new Set(objects.map(o=>o.id)).size+'種・代表 '+objects.length+'個体（観賞による記録変更なし）。':'継続育成の森を保存すると、ここに発見済みの生き物が登場します。';
renderProjection($('viewPreview'),{theme:'forest',title:'動物の森',activity:'',goal:'',tasks:'',off:false,remaining:null,status:'',state:'ready',manual:false,objects,total:w.total,seen:w.seen.length,forestSeen:forestCount(w.seen),forestAreaKey:area.key,forestEnv:env,participants:0,progress:0,discovery:null,layout:'theater',gauge:'off',motion:$('viewMotion').value,effect:spiritView||youngView?'normal':'off',daylight:env.day,noticeMode:'none',showClock:false,showCount:false,showSound:false,showDiscovery:false,message:null});}
function nextForestViewing(){const sel=$('viewArea');if(sel.options.length>1)sel.selectedIndex=(sel.selectedIndex+1)%sel.options.length;renderForestViewing()}
function rotateForestViewing(){
 if(document.activeElement===$('gardenGoal')||forestGoalDrafts.get(p?.worlds?.forest)?.has($('viewArea').value))return;
 if(forestPage+1<forestPageCount){forestPage++;renderForestViewing();return}
 forestPage=0;
 nextForestViewing();
}
function setForestViewingTimer(){clearInterval(forestViewTimer);forestViewTimer=0;if(!$('tab-viewing').hidden&&$('viewRotate').checked)forestViewTimer=setInterval(rotateForestViewing,30000)}

function updateTownControls(){const key=run?.theme||$('theme').value,box=$('townControls');box.hidden=key!=='town'||(run?.off??$('gameOff').checked);if(box.hidden)return;const w=run?.world||($('mode').value==='continue'&&!$('testMode').checked?p?.worlds.town:null)||makeWorld();$('townProgress').textContent=townProgress(w);$('townGoal').textContent=townLongGoal(w);$('townUpgradeStatus').textContent=townUpgradeSummary(w);townDistrictOptions($('townDistrict'),w);$('townDistrictStatus').textContent=townDistrictSummary(w);$('townDistrictFocusStatus').textContent=townDistrictFocusText(w,$('townDistrict').value);if($('townBalanceDetails').open){$('townRescueMode').disabled=$('townRescueThreshold').disabled=!writable;const plan=townRescuePlan(w,data.rarity,$('townDistrict').value,$('townRescueMode').value,$('townRescueThreshold').value),d=townDrawDiagnostics(w,data.rarity,$('townDistrict').value);d.current=plan.current;$('townRescueStatus').textContent=townRescueText(plan);$('townBalanceNext').textContent=d.next===null?'全段階解放済み':'次の解放まであと'+d.next+'回';$('townBalanceProbability').textContent=townProbabilityText(d);$('townBalanceWarning').textContent=townBalanceWarning(d);}$('townLifeMode').disabled=!writable;const climate=townClimate(w.total,$('townSeason').value,$('townWeather').value,$('townQuality').value);$('townClimateStatus').textContent=townClimateText(climate);$('townLifeStatus').textContent=townLifeStatus(townResidents(w),actualDay($('daylight').value),$('townLifeMode').value,climate.weather)}
function updateHabitatControls(){const key=run?.theme||$('theme').value,areas=habitatAreas(key),box=$('habitatControls'),sel=$('habitatVisit');box.hidden=!areas.length||(run?.off??$('gameOff').checked);if(box.hidden)return;
 const w=run?.world||($('mode').value==='continue'&&!$('testMode').checked?p?.worlds[key]:null)||makeWorld(),unlocked=habitatUnlocked(key,w.total);
 for(const opt of sel.options){if(opt.value==='auto')continue;const a=areas.find(x=>x.background===opt.value);opt.hidden=!a;opt.disabled=!a||!unlocked.includes(a);if(a)opt.textContent=a.name+(opt.disabled?'（あと'+Math.max(0,HABITAT_UNLOCKS[key][areas.indexOf(a)]-w.total)+'回）':'')}
 if(sel.selectedOptions[0]?.disabled||sel.selectedIndex<0)sel.value='auto';
 $('aquariumReview').hidden=key!=='aquarium';
 if(key==='aquarium'){
  FreshTank.show(w.freshTank1,w.tropical1,w);FreshLesson.show(w);
  if($('aquariumReview').open)aquariumCompare('aquarium',w.seen);
  $('aquariumReview').ontoggle=()=>{if($('aquariumReview').open)updateHabitatControls()};
 }
 $('legacyVisitNote').hidden=key!=='safari';
 $('safariReview').hidden=key!=='safari';
 if(key==='safari'){
  $('safariStyle').disabled=!writable;
  safariGrowthStatus(w);
  if($('safariBook').open)safariCompare('safari',w.seen);
  $('safariBook').ontoggle=()=>{if($('safariBook').open)updateHabitatControls()};
 }
 for(const theme of ['safari','aquarium','insects','ice']){
  $(theme+'Display').hidden=theme!==key;
  $(theme+'Reaction').disabled=$(theme+'Quality').disabled=!writable;
 }
 sel.disabled=!writable;$('iceControls').hidden=key!=='ice';$('iceDayMode').disabled=!writable;$('iceFact').disabled=!writable;$('iceSeasonMode').disabled=!writable;if(key==='ice'){const day=run?.discovery?.iceDay||iceDayFor(w.total,$('iceDayMode').value);$('iceObservationStatus').textContent='現在：'+ICE_DAY_LABEL[day]+' ／ '+(day==='night'?'オーロラを観察できる時間帯':'オーロラは夜に観察できます')+' ／ '+(w.seen.includes('ice-7')?'オーロラ記録済み':'オーロラ未発見');const area=habitatSelected(key,w.total,sel.value,run?.discovery&&w.total>0?w.total-1:w.total);$('iceGrowthStatus').textContent='季節：'+iceSeasonLabel(run?.discovery?.iceSeason||iceSeasonFor(area,w.total,$('iceSeasonMode').value))+' ／ '+iceLifeSummary(w)}$('insectControls').hidden=key!=='insects';$('insectGrowRate').disabled=!writable;if(key==='insects')$('insectGrowthStatus').textContent=insectLifeSummary(w);const area=habitatSelected(key,w.total,sel.value,run?.discovery&&w.total>0?w.total-1:w.total);
 $('habitatProgress').textContent='現在：'+area.name+' ／ 解放 '+unlocked.length+' / '+areas.length+' 区域 ／ 現行版の記録　'+habitatSummary(items(key),w.seen);
}
function updateForestControls(){const key=run?.theme||$('theme').value;const box=$('forestControls');box.hidden=key!=='forest'||(run?.off??$('gameOff').checked);if(box.hidden)return;const w=run?.world||($('mode').value==='continue'&&!$('testMode').checked?p?.worlds.forest:null)||makeWorld(),sel=$('forestVisit');for(const opt of sel.options){const a=FOREST_AREAS.find(x=>x.key===opt.value);opt.disabled=!!a&&!$('forestOpen').checked&&!forestUnlocked(w,a);}if(sel.selectedOptions[0]?.disabled)sel.value='auto';const a=forestActiveArea(w,sel.value,$('forestOpen').checked),next=FOREST_AREAS.find(x=>!forestUnlocked(w,x)),future=next?next.name+'まであと'+Math.max(0,next.unlock-w.total)+'回'+(next.key==='secret'?'・実在'+Math.max(0,24-forestCount(w.seen))+'種':''):'全5エリア解放済み';$('forestProgress').textContent='現在：'+a.name+' ／ 通常生物 '+forestCount(w.seen)+' / '+Object.keys(FOREST_ART).length+' 種 ／ 幻想 '+fantasyCount(w.seen)+' / 4枠 ／ 季節 '+seasonalCount(w.seen)+' / 4枠 ／ '+future;const env=forestEnvironment(w,run);if($('forestHints').open){const hint=forestWatchHint(w,a,env);if($('forestClue').textContent!==hint)$('forestClue').textContent=hint;renderForestChecklist(w,a,env)}$('forestGrowth').textContent=FOREST_AREAS.filter(x=>forestUnlocked(w,x)).map(x=>x.name+' Lv.'+forestLevel(w,x)).join(' ／ ')+' ｜ '+FOREST_SEASON_LABEL[env.season]+'・'+FOREST_DAY_LABEL[env.day]+'・'+FOREST_WEATHER_LABEL[env.weather]}


const FOREST_BEHAVIOR=Object.freeze({
 'forest-0':['hop',8,true],'forest-1':['climb',10,true],'forest-2':['walk',12,true],'forest-9':['walk',15,true],'forest-10':['walk',11,true],'forest-11':['fly',12,true],'forest-12':['fly',13,true],'forest-13':['hop',9,true],'forest-14':['crawl',10,true],'forest-15':['hop',7,true],
 'forest-3':['walk',16,false],'forest-16':['climb',12,true],'forest-4':['rest',13,false],'forest-19':['glide',13,true],'forest-17':['walk',17,false],'forest-6':['walk',20,false],'forest-18':['crawl',15,true],'forest-20':['climb',10,true],'forest-21':['climb',11,true],'forest-22':['fly',12,true],
 'forest-23':['hop',9,true],'forest-24':['hop',11,true],'forest-25':['wade',13,true],'forest-26':['crab',10,true],'forest-27':['dive',14,true],'forest-28':['hop',8,true],'forest-29':['dive',16,true],'forest-30':['wade',12,true],'forest-31':['glow',7,true],'forest-32':['fly',9,true],
 'forest-33':['walk',12,true],'forest-34':['walk',14,true],'forest-35':['hop',9,true],'forest-36':['rest',12,true],'forest-37':['hop',11,true],'forest-38':['climb',10,true],'forest-39':['glide',17,false],'forest-40':['fly',16,false],'forest-41':['hop',10,true],'forest-42':['hop',9,true],'forest-43':['walk',14,false],'forest-44':['rest',12,false],'forest-45':['rest',14,false],'forest-46':['rest',20,false]
});
const FOREST_ANIM={walk:'qqWalk',hop:'qqHop',climb:'qqClimb',fly:'qqFly',glide:'qqGlide',wade:'qqWade',crab:'qqCrab',crawl:'qqCrawl',rest:'qqRest',glow:'qqGlow',dive:'qqDive'};
function forestDisplayLimit(value){return [4,8,12].includes(Number(value))?Number(value):12}
function forestBehavior(id){const b=FOREST_BEHAVIOR[id]||['rest',12,false];return {kind:b[0],seconds:b[1],sensitive:b[2],animation:({'forest-0':'qqForageHop','forest-2':'qqFoxLook','forest-3':'qqDeerGraze','forest-10':'forestPerch','forest-11':'forestPerch','forest-12':'forestPerch','forest-22':'forestPerch','forest-27':'forestPerch','forest-29':'forestPerch','forest-39':'forestCircle','forest-40':'forestCircle'}[id]||FOREST_ANIM[b[0]])}}
function forestAlert(enabled,active,state,over,grace){return !enabled||!active||state!=='loud'||over<grace?'none':'hide'}
function forestSerialHash(id){let h=0;for(const c of String(id))h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h}
function forestDisplayObjects(w,area,limit,discoverySerial,priority,focus='family'){const allowed=new Set(forestDemoCandidates(area).map(a=>a.id));const seen=new Set(w.seen),recent=(w.objects||[]).filter(o=>allowed.has(o.id)&&seen.has(o.id));const out=[],serials=new Set(),species=new Set();const push=o=>{if(!o||out.length>=limit||serials.has(o.serial))return;out.push(o);serials.add(o.serial);species.add(o.id)};
const current=(w.objects||[]).find(o=>o.serial===discoverySerial);
if(current&&(((allowed.has(current.id)||area.key==='secret'&&forestKnown(current.id))&&seen.has(current.id))||(!forestKnown(current.id)&&area.key==='beginning')))push(current);
// Reconstruct linked pairs even after their sightings rotate out of the last 40.
 const pop=forestPopulationRead(w);
 if(focus!=='rotation'){
  const young=pop.entries.findLast(e=>e.parent&&allowed.has(e.species)&&seen.has(e.species)&&
   ['forest-2','forest-6','forest-16'].includes(e.species)&&forestLifeStage(pop,e).art);
  if(young&&pop.entries.some(e=>e.id===young.parent&&e.species===young.species)){
   const animal=items('forest').find(a=>a.id===young.species);
   for(const [serial,x] of [[young.parent,47],[young.id,56]])push(recent.find(o=>o.serial===serial)||{...animal,serial,x,y:65});
  }
 }
 if(focus!=='rotation'&&allowed.has('forest-3')&&seen.has('forest-3')){
  const herd=pop.entries.filter(e=>e.species==='forest-3');
  const fawn=herd.findLast(e=>forestLifeStage(pop,e).key==='fawn');
  const doe=herd.find(e=>forestLifeStage(pop,e).key==='grown');
  if(fawn&&doe){
   const animal=items('forest').find(a=>a.id==='forest-3');
   for(const e of [doe,fawn])push(recent.find(o=>o.serial===e.id)||{...animal,serial:e.id,x:46,y:65});
  }
 }
 const candidates=forestDemoCandidates(area).filter(a=>seen.has(a.id));
 const shift=candidates.length?Math.floor(forestNum(w.forestLife?.clock)/60)%candidates.length:0;
 const ordered=candidates.slice(shift).concat(candidates.slice(0,shift));
 const favorite=candidates.find(a=>a.id===priority);
 if(focus==='growth'){
  if(favorite)push(recent.findLast(o=>o.id===priority));
  for(let i=pop.entries.length-1;i>=0&&out.length<limit;i--){
   const e=pop.entries[i];
   if(species.has(e.species)||!allowed.has(e.species)||!seen.has(e.species)||!forestLifeStage(pop,e)?.art)continue;
   const animal=items('forest').find(a=>a.id===e.species);
   push(recent.find(o=>o.serial===e.id)||{...animal,serial:e.id,x:20+out.length%5*15,y:70});
  }
 }
 for(const a of favorite?[favorite,...ordered]:ordered){if(species.has(a.id))continue;const old=recent.findLast(o=>o.id===a.id);const i=forestSerialHash(a.id);push(old||{...a,img:'',x:15+(i%6)*14,y:47+(Math.floor(i/6)%4)*12,serial:'return-'+area.key+'-'+a.id})}
for(const o of recent.slice().reverse())push(o);return forestLifeObjects(w,out,area)}
function forestArtMotion(n,o,s){const b=['hopper','leveret','cub','bearCub','infant','junior'].includes(o.lifeStage)?{kind:'young',seconds:9,sensitive:true,animation:{hopper:'qqYoungJump',leveret:'qqHareCrouch',cub:'qqCubWatch',bearCub:'qqCubWatch',infant:'qqInfant',junior:'qqJunior'}[o.lifeStage]}:o.lifeStage==='spawn'?{kind:'rest',seconds:18,sensitive:false,animation:'none'}:['tadpole','hindlegs','nymph'].includes(o.lifeStage)?{kind:'wade',seconds:14,sensitive:true,animation:'qqWade'}:forestBehavior(o.id);n.dataset.behavior=b.kind;n.dataset.sensitive=String(b.sensitive);n.style.setProperty('--forest-animation',b.animation);n.style.setProperty('--forest-duration',String(b.seconds*(s.motion==='active'?.65:1))+'s');n.style.setProperty('--forest-delay',String(-(forestSerialHash(o.serial)%50)/10)+'s')}

function forestArt(id,season){if(id==='forest-31')return 'assets/forest/action/firefly-day.webp';if(id==='forest-0')return 'assets/forest/action/listen.webp';if(id==='forest-3'&&season==='winter')return 'assets/forest/characters/deer-winter.webp';if(id==='forest-35'&&season&&season!=='winter')return 'assets/forest/characters/stoat-summer.webp';if(Object.hasOwn(SEASON_RECORDS,id))return 'assets/forest/observations/'+SEASON_RECORDS[id].art+'.webp';const name=Object.hasOwn(FOREST_ART,id)?FOREST_ART[id]:Object.hasOwn(FANTASY_ART,id)?FANTASY_ART[id]:null;return name?'assets/forest/characters/'+name+'.webp':''}

const FOREST_LANDSCAPE={beginning:{plant:'flower',edges:[[.04,.12],[.82,.98]],palette:['#f2ead0','#e7b7c0','#f1d878']},'deep-green':{plant:'fern',edges:[[.02,.17],[.83,.99]],palette:['#749f58','#97bb72','#b0c787']},stream:{plant:'reed',edges:[[.02,.13],[.87,.99]],palette:['#91ac65','#b5c69a','#e4d0b0']},sky:{plant:'alpine',edges:[[.02,.22],[.79,.99]],palette:['#e6dce9','#a7b5dc','#ead4a0']},secret:{plant:'glow',edges:[[.02,.18],[.82,.99]],palette:['#f8da91','#c0beef','#a2d8de']}};
const GARDEN_PLANTS={flower:'草花',fern:'シダ',reed:'水辺の草'};
function forestGarden(w,area){return w.forestGarden?.[area.key]||{}}
function gardenPosition(slot){return {x:.08+(slot%6)*.168,y:slot<6?.80:.94}}
// Drafts belong to a live world object only. Never include them in exports or archives.
const forestGoalDrafts=new WeakMap();
function recordForestGoalDraft(){
 const w=p?.worlds?.forest,key=$('viewArea').value;
 if(!w||!key||$('gardenGoal').disabled)return;
 let drafts=forestGoalDrafts.get(w);
 if(!drafts){drafts=new Map();forestGoalDrafts.set(w,drafts)}
 const value=$('gardenGoal').value;
 if(value===(w.forestGarden?.[key]?.goal||''))drafts.delete(key);
 else drafts.set(key,value);
 showForestDraftState(w,key);
}
function showForestDraftState(w,key){
 const pending=!!forestGoalDrafts.get(w)?.has(key);
 $('gardenDraftNotice').hidden=!pending;
 $('gardenDiscardDraft').hidden=!pending;
 $('gardenGoalDone').disabled=$('gardenGoal').disabled||pending||!w.forestGarden?.[key]?.goal||w.forestGarden[key].done;
}
function renderGarden(w,area){
 const garden=forestGarden(w,area),available=!!p?.worlds.forest&&writable&&!run;
 const select=$('gardenSlot'),previous=select.value;
 select.replaceChildren(...Array.from({length:12},(_,slot)=>new Option((slot<6?'奥':'手前')+'・左から'+(slot%6+1)+'番：'+(GARDEN_PLANTS[garden.plants?.[slot]]||'空き'),slot)));
 select.value=previous||'0';$('gardenGoal').value=forestGoalDrafts.get(w)?.get(area.key)??garden.goal??'';
 for(const id of ['gardenAdd','gardenRemove','gardenGoal','gardenGoalSave','gardenGoalDone'])$(id).disabled=!available;
 showForestDraftState(w,area.key);
 $('gardenStatus').textContent=!available?'継続育成の保存済みの森を、活動終了後に編集できます。':garden.goal?(garden.done?'達成済み：':'観察中：')+garden.goal:'目標は自由に設定できます。';
}
async function editGarden(action){
 if(!ready||!writable||run||!p?.worlds.forest)return;
 const w=p.worlds.forest,area=FOREST_AREAS.find(a=>a.key===$('viewArea').value);
 if(!area||!forestUnlocked(w,area))return;
 w.forestGarden??={};
 const garden=w.forestGarden[area.key]??={plants:{},goal:'',done:false};
 const slot=$('gardenSlot').value;
 if(action==='plant')garden.plants[slot]=$('gardenPlant').value;
 if(action==='remove')delete garden.plants[slot];
 if(action==='goal'){forestGoalDrafts.get(w)?.delete(area.key);const goal=$('gardenGoal').value.trim();if(goal!==garden.goal){garden.goal=goal;garden.done=false}}
 if(action==='done'&&garden.goal)garden.done=true;
 renderForestViewing();draw(true);await persist(true);
}
function validGarden(value){
 return isObj(value)&&!Array.isArray(value)&&Object.entries(value).every(([key,g])=>
 FOREST_AREAS.some(a=>a.key===key)&&isObj(g)&&isObj(g.plants)&&!Array.isArray(g.plants)&&typeof g.goal==='string'&&g.goal.length<=80&&typeof g.done==='boolean'&&
 Object.entries(g.plants).every(([slot,kind])=>/^(?:[0-9]|1[01])$/.test(slot)&&Object.hasOwn(GARDEN_PLANTS,kind)));
}
function forestSceneryGrowth(w,area){
 const discoveries=forestNum(w.forestLife?.counts?.[area.key]);
 return Math.min(12,Math.max(0,Math.floor((discoveries-15)/5)));
}
function forestSceneryPlan(area,env){const profile=FOREST_LANDSCAPE[area]||FOREST_LANDSCAPE.beginning,level=Math.min(3,Math.max(1,Math.floor(Number(env?.level)||1))),season=FOREST_SEASONS.includes(env?.season)?env.season:'spring',n=level===1?0:level===2?10:22+2*Math.min(12,Math.floor(forestNum(env?.growth)));const result=[];for(let i=0;i<n;i++){const edge=profile.edges[i%2],u=((i*73+31)%101)/100,v=((i*47+19)%97)/96;result.push({kind:profile.plant,x:edge[0]+(edge[1]-edge[0])*u,y:.79+.19*v,scale:.009+.011*((i*23+11)%97)/96,color:profile.palette[i%profile.palette.length]})}for(const [slot,kind] of Object.entries(env?.garden||{})){
 if(Object.hasOwn(GARDEN_PLANTS,kind))result.push({...gardenPosition(Number(slot)),kind,scale:.022,color:kind==='flower'?'#ead3a8':'#92ad79'});
}return {season,level,plants:result}}
// Static edge details share one pass with plants and memorials, including level 1.
function forestSeasonEdges(ctx,area,season){
 const colors={
  spring:['#fff2ed','#efb4b0','#fff8df'],summer:['#9ab04c','#bbcd71','#5c8842'],
  autumn:['#b94f26','#e2983b','#efc457'],winter:['#c1dae2','#f5fcff','#e3f0f6']
 }[season];
 const edges=FOREST_LANDSCAPE[area]?.edges;
 if(!edges||!colors)return;
 ctx.save();
 for(let i=0;i<26;i++){
  const [lo,hi]=edges[i%2],x=lo+(hi-lo)*((i*37+16)%101)/100,y=.81+.18*((i*23+9)%53)/53;
  const r=.002+(y-.8)*.021;
  ctx.save();ctx.translate(x,y);ctx.scale(r,r*16/9);
  ctx.fillStyle=colors[i%3];
  if(season==='winter'){
   ctx.beginPath();ctx.ellipse(0,0,3,.7,0,0,Math.PI*2);ctx.fill();
  }else{
   ctx.rotate(i*2.4);
   ctx.beginPath();ctx.moveTo(-1,0);ctx.quadraticCurveTo(0,-1,1,0);
   ctx.quadraticCurveTo(0,1,-1,0);ctx.fill();
   if(season!=='spring'){
    ctx.strokeStyle='#71512b88';ctx.lineWidth=.11;
    ctx.beginPath();ctx.moveTo(-1.4,0);ctx.lineTo(.65,0);ctx.stroke();
   }
  }
  ctx.restore();
 }
 ctx.restore();
}
function drawForestLandscape(ctx,area,env,w,h){const plan=forestSceneryPlan(area,env);ctx.save();ctx.scale(w,h);ctx.globalAlpha=env?.day==='night'&&area!=='secret'?.6:.83;if(env?.quality!=='light')forestSeasonEdges(ctx,area,plan.season);for(const p of plan.plants){const x=p.x,y=p.y,k=p.scale;ctx.strokeStyle=plan.season==='winter'?'#8b8269':plan.season==='autumn'?'#9b884f':'#789950';ctx.lineWidth=.0015;ctx.lineCap='round';for(let j=-1;j<=1;j++){ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+j*k*.8,y-k*.6,x+j*k,y-k*(1.7-Math.abs(j)*.3));ctx.stroke()}if(p.kind==='fern'||p.kind==='reed'){ctx.fillStyle=plan.season==='winter'?'#c0c9bc':plan.season==='autumn'?'#b69561':p.color;for(let j=0;j<4;j++){const t=(j+1)/5;for(const side of [-1,1]){ctx.beginPath();ctx.ellipse(x+side*k*.42*t,y-k*1.6*t,k*.48,k*.19,side*.65,0,Math.PI*2);ctx.fill()}}}else if(plan.season!=='winter'){ctx.fillStyle=plan.season==='autumn'?'#d3b16d':p.color;const cx=x,cy=y-k*1.7;if(p.kind==='glow'){ctx.shadowColor=p.color;ctx.shadowBlur=7}for(let j=0;j<5;j++){const ang=j*Math.PI*2/5;ctx.beginPath();ctx.ellipse(cx+Math.cos(ang)*k*.24,cy+Math.sin(ang)*k*.32,k*.22,k*.29,ang,0,Math.PI*2);ctx.fill()}ctx.shadowBlur=0;ctx.fillStyle='#e6c57e';ctx.beginPath();ctx.ellipse(cx,cy,k*.17,k*.22,0,0,Math.PI*2);ctx.fill()}if(plan.season==='winter'){ctx.fillStyle='#e6f2f4b3';ctx.beginPath();ctx.ellipse(x,y,k*1.6,k*.42,0,0,Math.PI*2);ctx.fill()}}ctx.restore()}

const FOREST_BANK='assets/forest/backgrounds/fern-bank.webp';
function forestBankVisible(env){return env?.level>=2&&env.quality!=='light'}
function sceneWithArt(key,total,day,areaKey,env,habitatKey,iceSeason,townEnv,townStyle,farmLevels,farmEnv,farmFocus,farmStyle,flowerLv,flowerEnv){const fallback=illustratedScenery(key,total,day,townEnv,townStyle,farmLevels,farmEnv,farmFocus,farmStyle,flowerLv,flowerEnv),habitat=habitatFromState(key,total,habitatKey);if(habitat){
 const scene=el('div','scenery forest-scene');scene.dataset.day=day;scene.append(fallback);
 const pic=el('img');pic.alt='';const base='assets/'+key+'/'+habitat.background+'.webp';
 pic.src=key==='aquarium'?aquariumBackground(habitat,day):base;
 if(key==='aquarium')scene.dataset.aquarium='true';
 pic.onerror=()=>{if(pic.getAttribute('src')!==base)pic.src=base;else pic.remove()};scene.append(pic);if(key==='ice'){scene.dataset.iceSeason=iceSeason||'winter';const tint=el('div','ice-season-tint');tint.setAttribute('aria-hidden','true');scene.append(tint)}return scene;
}if(key!=='forest'){if(key==='town')fallback.setAttribute('preserveAspectRatio','none');return fallback}const wrap=el('div','scenery forest-scene');wrap.dataset.day=day;wrap.dataset.season=env?.season||'spring';wrap.dataset.weather=env?.weather||'off';wrap.dataset.level=env?.level||1;wrap.append(fallback);const pic=el('img');pic.alt='';const area=forestViewArea(total,areaKey);wrap.dataset.area=area.key;pic.src='assets/forest/backgrounds/'+area.background+'.webp';pic.onerror=()=>pic.remove();wrap.append(pic);if(area.overlay){const river=el('img','stream-overlay');river.alt='';river.src='assets/forest/backgrounds/'+area.overlay+'.svg';river.onerror=()=>river.remove();wrap.append(river)}const tint=el('div','forest-tint');const weather=el('div','forest-weather');const growth=el('div','forest-growth');wrap.append(tint,growth);const plants=el('canvas','forest-plants');plants.width=env?.quality==='high'?1440:env?.quality==='light'?480:960;plants.height=plants.width*9/16;plants.setAttribute('aria-hidden','true');const pc=plants.getContext('2d');if(pc)forestAtmosphere(pc,area.key,{...env,day},plants.width,plants.height);if(pc)drawForestLandscape(pc,area.key,{...env,day},plants.width,plants.height);if(pc&&env?.weather==='rain')forestRainLight(pc,area.key,env,plants.width,plants.height);wrap.append(plants,weather);if(forestBankVisible(env)&&env.level>=3){const mid=el('img','fern-mid');mid.alt='';mid.src=FOREST_BANK;wrap.append(mid)}return wrap}
function themeArt(id){return forestArt(id)||safariArt(id)||aquariumArt(id)||insectArt(id)||iceArt(id)||townArt(id)||farmArt(id)||flowerArt(id)}
function artOrEmoji(a,cls){const path=themeArt(a.id);if(!path)return el('div','symbol',a.emoji);const pic=el('img',cls||'forest-thumb');pic.alt=a.name;pic.src=path;pic.onerror=()=>pic.replaceWith(el('div','symbol',a.emoji));return pic}
function initProjection(root){const q=el('div','projection');q.innerHTML='<div class="phead"><div class="ptitle"></div><div class="ptime"></div></div><div class="learn"></div><div class="world"><div class="stageLabel"></div><div class="discover" hidden></div><div class="objects"></div></div><div class="pmsg" hidden></div><div class="pfooter"><div class="row spread"><span class="pstatus"></span><span class="pcount"></span></div><div class="bar pgauge"><div></div></div></div>';root.replaceChildren(q);return q}
function forestRenderLimit(requested,width){
 const maximum=forestDisplayLimit(requested);
 if(navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=2)return Math.min(4,maximum);
 if(width>0&&width<560)return Math.min(8,maximum);
 return maximum;
}
function forestCameraScale(mode){return {near:1.18,zoom:1.45}[mode]||1}
function renderProjection(root,s){let q=root.querySelector('.projection')||initProjection(root);const find=x=>q.querySelector(x);q.dataset.layout=s.layout;q.classList.toggle('safari-lineage',s.theme==='safari'&&s.safariStyle==='lineage');q.dataset.effect=s.effect||'normal';q.classList.toggle('loud',s.state==='loud'&&s.noticeMode==='color');find('.ptitle').textContent=s.activity||s.title;find('.ptime').textContent=s.showClock?fmt(s.remaining===null?Infinity:s.remaining):'';const learn=find('.learn');learn.textContent=[s.goal?'めあて：'+s.goal:'',s.tasks?'やること\n'+s.tasks:''].filter(Boolean).join('\n');learn.hidden=!learn.textContent||s.layout==='theater';const world=find('.world');world.hidden=s.off;const env=s.theme==='forest'?s.forestEnv:null,day=env?.day||(s.theme==='ice'?(s.iceDay||iceDayFor(s.total)):actualDay(s.daylight));world.style.setProperty('--forest-zoom',forestCameraScale(env?.camera));world.dataset.distance=env?.camera||'middle';world.dataset.quality=env?.quality||'standard';const iceSeason=s.theme==='ice'?(s.iceSeason||iceSeasonFor(habitatFromState(s.theme,s.total,s.habitatKey),s.total)):null;const sceneKey=[s.theme,JSON.stringify(s.parkPreview),stageOf(s.total),s.theme==='flowers'?flowerCandidates(s.total).length+'|'+JSON.stringify(s.flowerLevels||{})+'|'+JSON.stringify(s.flowerEnv||{}):'',s.theme==='farm'?farmCandidates(s.total).length+'|'+JSON.stringify(s.farmLevels||{})+'|'+JSON.stringify(s.farmEnv||{})+'|'+(s.farmZone||'auto')+'|'+s.farmArtStyle:'',day,iceSeason,s.theme==='town'?JSON.stringify(s.townEnv||{})+'|'+(s.townArtStyle||'classic'):'',s.theme==='forest'?forestViewArea(s.total,s.forestAreaKey).key:habitatFromState(s.theme,s.total,s.habitatKey)?.background||'',env?.season,env?.weather,env?.level,env?.growth,env?.quality,JSON.stringify(env?.garden)].join('|');if(world.dataset.type!==sceneKey){world.querySelector('.fern-front')?.remove();world.querySelector('.scenery')?.remove();if(s.theme==='forest'&&forestBankVisible(env)){const front=el('img','fern-front');front.alt='';front.src=FOREST_BANK;world.append(front)}world.prepend(s.parkPreview?parkPicture(s.parkPreview):sceneWithArt(s.theme,s.total,day,s.forestAreaKey,env&&root.id==='preview'?{...env,teacherPreview:true}:env,s.habitatKey,iceSeason,s.townEnv||{},s.townArtStyle,s.farmLevels,s.farmEnv,s.farmZone,s.farmArtStyle,s.flowerLevels,s.flowerEnv));world.dataset.type=sceneKey}if(env||world.querySelector("qq-forest-rain"))syncForestRain(world,s,env);if(env||world.querySelector("qq-forest-snow"))syncForestSnow(world,s,env);updateParkMotion(world,s);renderTownDistricts(world,s);renderTownLife(world,s,day);renderTownWeather(world,s);renderFlowerLife(world,s,day);find('.stageLabel').textContent=s.insectFrame?InsectClass.areaLabel(s.insectFrame):s.parkPreview?(s.parkPreview.lesson?'遊園地・開発版':s.parkPreview.trial?'遊園地の建設試行':'遊園地の見本')+' · '+PARK_LIGHT[s.parkPreview.time]+' · '+s.parkPreview.count+'枠':s.theme==='class'?`${s.seen} / ${s.participants} 人`:s.title+' · '+(s.theme==='forest'?forestViewArea(s.total,s.forestAreaKey).name+(env?' · Lv.'+env.level+' '+FOREST_LEVEL_LABEL[env.level-1]+' · '+FOREST_SEASON_LABEL[env.season]+'・'+FOREST_DAY_LABEL[env.day]+'・'+FOREST_WEATHER_LABEL[env.weather]:''):habitatFromState(s.theme,s.total,s.habitatKey)?habitatFromState(s.theme,s.total,s.habitatKey).name+(s.theme==='aquarium'?' · '+(habitatUnlocked('aquarium',s.total).length+'槽'):'')+(s.theme==='ice'?' · '+ICE_DAY_LABEL[day]+'・'+iceSeasonLabel(iceSeason):'')+(s.habitatSample?' · 見本':' · 観察 '+s.total+'回'):stageLabel(s.theme,s.total)+(s.theme==='town'&&s.townEnv?' · '+townClimateText(s.townEnv):s.theme==='farm'&&s.farmEnv?' · '+FOREST_DAY_LABEL[day]+'・'+farmClimateText(s.farmEnv):s.theme==='flowers'&&s.flowerEnv?' · '+flowerClimateText(s.flowerEnv):''));const dis=find('.discover');dis.hidden=!s.discovery||!s.showDiscovery;const recordId=s.discovery?.seasonal||'',disKey=(s.discovery?.text||'')+'|'+recordId;if(dis.dataset.key!==disKey){dis.textContent=s.discovery?.text||'';if(Object.hasOwn(SEASON_RECORDS,recordId)){const im=el('img','season-discovery');im.alt=SEASON_RECORDS[recordId].name;im.src=forestArt(recordId);im.onerror=()=>im.remove();dis.append(im)}dis.dataset.key=disKey;}dis.classList.toggle('celebration',!!s.discovery?.celebration);dis.classList.toggle('rare',!!s.discovery&&s.objects.some(o=>o.serial===s.discovery.serial&&o.rarity>=2));const arriving=s.objects.find(o=>o.serial===s.discovery?.serial);dis.dataset.legend=arriving&&Object.hasOwn(FANTASY_ART,arriving.id)?arriving.id:'';if(s.freshFrame||world.querySelector('.freshViewport'))FreshTank.render(world,s);InsectClass.render(world,s.insectFrame,s);const objects=find('.objects');objects.dataset.flowerMotion=flowerMotionAllowed(s)&&s.flowerLifeMode!=='off'?'on':'off';objects.dataset.farmMotion=s.theme==='farm'&&farmMotionAllowed(s)?'on':'off';objects.classList.toggle('motion',s.motion==='natural');objects.classList.toggle('active-motion',s.motion==='active');objects.dataset.forestPaused=String(s.theme==='forest'&&(env?.quality==='still'||s.message?.pause||['準備中','一時停止','終了','デモ停止'].includes(s.status)));
 objects.dataset.crabDay=String(s.theme==='forest'&&env?.day==='day');
 const field=habitatAreas(s.theme).length>0;
 objects.dataset.alert=s.theme==='forest'||field?(s.forestAlert||'none'):'none';
 objects.dataset.fieldPaused=String(field&&(s.message?.pause||['準備中','一時停止','終了','デモ停止'].includes(s.status)));
 objects.dataset.fieldStill=String(field&&(s.motion==='still'||s.habitatQuality==='still'));
 objects.dataset.fieldLight=String(field&&s.habitatQuality==='light');
 objects.dataset.fieldHigh=String(field&&s.habitatQuality==='high');
 const visible=s.theme==='forest'?s.objects.slice(0,forestRenderLimit(s.forestLimit,root.clientWidth)):field?habitatDisplay(s.theme,s.objects,day,s.habitatQuality,root.clientWidth,navigator.hardwareConcurrency):s.objects;let key=s.theme+'|'+(s.theme==='safari'?s.safariStyle:'')+'|'+(s.theme==='flowers'?(s.flowerEnv?.season||'spring'):'')+'|'+(s.theme==='farm'?day+'|'+(s.farmEnv?.weather||'sun')+'|'+s.farmLifeMode+'|'+s.farmArtStyle+'|'+JSON.stringify(s.farmLevels)+'|'+(s.total>=16):'')+'|'+(s.theme==='town'?day+'|'+(s.townArtStyle||'classic'):'')+'|'+(iceSeason||'')+'|'+(s.theme==='forest'?[s.motion,s.effect,env?.level,env?.quality,env?.camera,env?.day,visible.some(o=>o.id==='forest-14')&&env?.weather==='sun',env?.lightDance].join('|')+'|'+forestViewArea(s.total,s.forestAreaKey).key+'|'+(env?.season||'spring')+'|':'')+visible.map(o=>[o.serial,o.name,o.x,o.y,o.parentSerial||'',o.lifeStage||'',o.safariChild||'',o.townLevel||0,o.inStock||false,o.flowerColor||0]).join('|');if(objects.dataset.key!==key){
 const poses=s.theme==='forest'?forestActionPlan(visible,forestViewArea(s.total,s.forestAreaKey).key,env):[];
 const river=s.theme==='forest'&&forestViewArea(s.total,s.forestAreaKey).key==='stream'?streamPlan(visible,env):[];
 const arranged=s.theme==='forest'?forestSpacing(visible,poses,river,env):visible;
 const fern=world.querySelector('.fern-front');
 if(fern&&s.theme==='forest')fern.style.width=forestFernWidth(arranged,poses,river)+'%';
 const buildResident=(o,position)=>{
 if(river[position])return streamNode(o,river[position],s,env);
 if(poses[position])return forestActionNode(o,poses[position],s,env);
 let n=el('div','creature'+(s.discovery?.serial===o.serial?' new':'')+(o.rarity>=2?' rare':''));if(field)n.dataset.response=habitatResponse(o);if(o.airborne)n.classList.add('field-flight');if(s.theme==='aquarium'&&!aquariumBottom(o.id))n.classList.add('swimmer');n.style.left=clamp(o.x,5,95)+'%';n.style.top=clamp(o.y,15,90)+'%';const art=s.theme==='forest'?forestLifeImage(o.id,env?.season||'spring',o.lifeStage):'';if(art){n.classList.add('forest-art');n.dataset.id=o.id;n.dataset.serial=o.serial;forestArtMotion(n,o,s);n.style.left=clamp(o.x,9,91)+'%';n.style.top=forestHeight(o)+'%';n.style.zIndex=String(Math.round(clamp(o.y,15,90)));const pic=el('img');pic.alt=o.name+(o.lifeLabel?'：'+o.lifeLabel:'');pic.src=art;pic.onerror=()=>{const original=forestArt(o.id);if(o.id==='forest-35'&&pic.getAttribute('src')!==original){pic.src=original;return}n.classList.remove('forest-art');n.replaceChildren(document.createTextNode(o.emoji||'★'))};n.append(pic);
 if(Object.hasOwn(FANTASY_ART,o.id)&&s.effect!=='off'&&['natural','active'].includes(s.motion)&&!['light','still'].includes(env?.quality)){
  forestSpirit(n,o,!!o.spiritSolo||!!(s.discovery?.serial&&s.discovery.serial===o.serial));
 }
 if(o.id==='forest-20'&&env?.season==='winter'){
  n.dataset.behavior='rest';n.style.setProperty('--forest-animation','none');
  pic.alt=o.name+'（冬眠中）';
 }
 forestYoungPose(n,o,s,env);
 forestGroundNode(n,pic,o,arranged,s,env);forestFrogNode(n,pic,o,s,env);
 if(o.lifeStage&&(o.lifeStage!=='grown'||o.serial==='sample-frog-3')){n.dataset.life=o.lifeStage;n.append(el('span','life-label',({bearCub:'子グマ',infant:'子ザル',junior:'子ザル（歩行）'})[o.lifeStage]||o.lifeLabel))}}else if(s.theme==='aquarium'&&aquariumArt(o.id)){n.classList.add('aquarium-animal');n.dataset.id=o.id;n.append(artOrEmoji(o,'aquarium-picture'))}else if(s.theme==='safari'&&safariArt(o.id)){safariIllustrate(n,o,s.safariStyle,visible.find(item=>item.id===o.id)===o,position,visible.length)}else if(s.theme==='insects'&&insectArt(o.id)){n.classList.add('insect-animal');n.dataset.id=o.id;n.dataset.insectMotion=insectMotionFor(o);const pic=el('img','insect-picture');pic.src=insectLifeImage(o.id,o.lifeStage);pic.alt=o.name+(o.lifeLabel?'：'+o.lifeLabel:'');pic.onerror=()=>{const path=insectArt(o.id);if(pic.getAttribute('src')!==path){pic.src=path;return}pic.replaceWith(el('div','symbol',o.emoji))};n.append(pic);n.dataset.serial=o.serial;if(o.lifeStage&&o.lifeStage!=='adult'){n.dataset.life=o.lifeStage;n.append(el('span','insect-life-label',o.lifeLabel+(INSECT_LIFE[o.id]?.steps.find(x=>x.key===o.lifeStage)?.diagram?'（図解）':'')))}}else if(s.theme==='ice'&&iceArt(o.id)){n.classList.add('ice-animal');n.dataset.id=o.id;n.dataset.iceMotion=iceMotion(o.id);n.dataset.serial=o.serial;const pic=el('img','ice-picture');pic.alt=o.name+(o.lifeStage==='chick'?'のヒナ':o.id==='ice-4'?'（'+iceSeasonLabel(iceSeason)+'毛）':'');pic.src=iceVariantArt(o.id,iceSeason,o.lifeStage);pic.onerror=()=>{const fallback=iceArt(o.id);if(pic.getAttribute('src')!==fallback){pic.src=fallback;return}pic.replaceWith(el('div','symbol',o.emoji))};n.append(pic);if(o.lifeStage==='chick'){n.dataset.life='chick';n.append(el('span','ice-life-label','ヒナ'))}}else if(s.theme==='flowers'&&flowerArt(o.id,o.lifeStage)){n.classList.add('flower-object');n.dataset.id=o.id;n.dataset.life=o.lifeStage;n.dataset.highlight=String(flowerHighlight(o,s.flowerEnv));const pic=el('img','flower-picture');pic.src=flowerArt(o.id,o.lifeStage,o.flowerColor);pic.alt=[o.name,o.lifeLabel].filter(Boolean).join(' ');pic.onerror=()=>{pic.onerror=null;pic.src=flowerFallback(o.id,o.lifeStage,o.flowerColor)};n.append(pic);if(o.lifeLabel)n.append(el('span','flower-stage',o.lifeLabel+(['bloom','seedready'].includes(o.lifeStage)?(o.lifeStage==='seedready'?'・開花色 ':'・')+FLOWER_COLORS[flowerIndex(o.id)][o.flowerColor||0]:'')))}else if(s.theme==='farm'&&farmArt(o.id,o.lifeStage)){renderFarmObject(n,o,s,day)}else if(s.theme==='town'&&townArt(o.id)){n.classList.add('town-building');n.dataset.id=o.id;n.dataset.level=String(o.townLevel||1);const pic=el('img','town-picture');pic.alt=o.name+' Lv.'+(o.townLevel||1);pic.src=townArt(o.id,o.townLevel,day,s.townArtStyle);pic.onerror=()=>{const base=townArt(o.id,o.townLevel,day);if(pic.getAttribute('src')!==base){pic.src=base;return}pic.replaceWith(el('div','symbol',o.emoji||'★'))};n.append(pic);if(townCanUpgrade(o.id))n.append(el('span','town-level','Lv.'+(o.townLevel||1)))}else if(o.img&&safeImg(o.img)){let img=el('img');img.src=o.img;img.alt='';n.append(img)}else n.append(document.createTextNode(o.emoji||'★'));if(s.theme==='class'&&o.name)n.append(el('span','',o.name));return n};
 if(s.theme==='forest')reconcileForest(objects,arranged,poses,river,s,env,buildResident);
 else objects.replaceChildren(...arranged.map(buildResident));
 if(s.theme==='farm')renderFarmProps(objects,s,day);objects.dataset.key=key}if(s.theme==='ice')for(const n of objects.querySelectorAll('.ice-animal.new'))if(!s.discovery||n.dataset.serial!==s.discovery.serial)n.classList.remove('new');if(s.theme==='insects')for(const n of objects.querySelectorAll('.insect-animal.new'))if(!s.discovery||n.dataset.serial!==s.discovery.serial)n.classList.remove('new');if(s.theme==='forest')for(const n of objects.querySelectorAll('.forest-art.new'))if(!s.discovery||n.dataset.serial!==s.discovery.serial)n.classList.remove('new');SafariClass.render(q,s);const msg=find('.pmsg');msg.hidden=!s.message;msg.textContent=s.message?.text||'';msg.classList.toggle('strong',!!s.message?.strong);find('.pstatus').textContent=[s.status,s.showSound?(stateText[s.state]||''):'',s.manual?'手動':''].filter(Boolean).join(' · ');find('.pcount').textContent=s.showCount&&!s.off?(s.insectFrame?('発見 '+s.total+'回 · '+s.insectFrame.size+' / 50種'):s.freshFrame?('発見 '+s.freshFrame.count+'回 · '+s.freshFrame.kinds+' / '+(['reef','ocean','jelly'].includes(s.freshFrame.zone)?10:s.freshFrame.zone==='tetra'?2:s.freshFrame.zone?1:10)+'種'):s.theme==='class'?`${s.seen} / ${s.participants} 人`:(s.theme==='forest'?`発見 ${s.total}回 · ${s.forestSeen??forestCount(s.objects.map(o=>o.id))} / ${Object.keys(FOREST_ART).length}種`:`発見 ${s.total}`+(s.growth?' · '+s.growth:''))):'';const g=find('.pgauge');g.hidden=s.off||s.gauge==='off';g.firstElementChild.style.width=(s.gauge==='rough'?Math.floor(s.progress*4)*25:s.progress*100)+'%';}
function broadcast(s){if(!writable)return;try{channel?.postMessage({kind:'state',s})}catch{}}
function draw(force){if(!ready)return;const now=performance.now();$('volume').textContent=vol===null?'—':vol+' / 100';$('volumeBar').style.width=(vol??0)+'%';$('soundState').textContent=stateText[stateFor(vol)]+(source==='manual'?'（手動）':'');$('simValue').textContent=$('sim').value;$('clock').textContent=fmt(run?run.remaining===Infinity?Infinity:Math.ceil(run.remaining):num('minutes',0,360,15)*60||Infinity);$('count').textContent=(run?.auto||0)+' / '+(run?.manual||0);$('ratio').textContent=run?.valid?Math.round(run.quietTime/run.valid*100)+'%':'—';if(run){$('runState').textContent=run.test?'テスト中':run.paused?'一時停止':'活動中';const recent=$('recent');const k=run.recent.map(x=>x.name+x.manual).join('|');if(recent.dataset.key!==k){recent.replaceChildren(...run.recent.map(x=>el('div','entry',`${x.emoji} ${x.name} · ${x.rarityLabel||R[x.rarity]}${x.manual?'（手動）':''}`)));recent.dataset.key=k}}if(force||now-lastBroadcast>250){lastBroadcast=now;updateForestControls();updateHabitatControls();updateTownControls();updateFarmControls();updateFlowerControls();parkPanel();const s=!run&&lastFinal?{...lastFinal,message:message?{text:message.text,strong:message.strong}:lastFinal.message}:publicState();renderProjection($('preview'),s);broadcast(s)}}

function forestCatalogList(key){
 if(habitatAreas(key).length){
  const section=$('habitatCatalogFilter').value;
  return items(key).filter(a=>section==='all'||habitatSection(a.id)===section);
 }
 if(key!=='forest')return key==='all'?allItems:items(key);
 const choice=$('forestCatalogFilter').value;
 return items('forest').filter(a=>choice==='all'||(Object.hasOwn(FOREST_ART,a.id)?forestAreaOf(a.id).key===choice:Object.hasOwn(FANTASY_ART,a.id)?choice==='fantasy':Object.hasOwn(SEASON_RECORDS,a.id)?choice==='seasonal':choice==='legacy'));
}
function catalogExportRows(profiles,list){return list.flatMap(a=>{const e=profiles.map(q=>q.catalog[a.id]).filter(x=>x&&x.count>0);if(!e.length)return [];return [{...a,count:e.reduce((n,x)=>n+x.count,0),first:e.map(x=>x.first).sort()[0],theme:a.id.split('-')[0],kind:a.id.startsWith('forest-')?(Object.hasOwn(FOREST_ART,a.id)?'実在生物（AIイラスト）':Object.hasOwn(FANTASY_ART,a.id)?'幻想生物（架空・AIイラスト）':Object.hasOwn(SEASON_RECORDS,a.id)?'特別観察記録（別種ではない）':'旧簡易版・分類未精査'):(insectKind(a.id)||iceKind(a.id)||townKind(a.id)||'試作テーマ・分類未精査')}]})}
let printRows=[],printSelected=new Set(),printScopeKey='',printBusy=false;
function renderCatalogPrint(){if(!p)return;const key=$('catTheme').value||'all',scope=$('catScope').value,profiles=scope==='all'?data.profiles:[p],rows=catalogExportRows(profiles,forestCatalogList(key)).concat(SafariAlbum.print()),scopeKey=scope+'|'+(scope==='all'?'all':p.id)+'|'+key;const prev=printScopeKey===scopeKey?new Set(printRows.map(a=>a.id)):new Set();if(printScopeKey!==scopeKey){printSelected=new Set();printScopeKey=scopeKey}for(const a of rows)if(!prev.has(a.id))printSelected.add(a.id);printRows=rows;const root=$('catPrintList');root.replaceChildren(...rows.map(a=>{const l=el('label'),cb=el('input');cb.type='checkbox';cb.checked=printSelected.has(a.id);cb.onchange=()=>{if(cb.checked)printSelected.add(a.id);else printSelected.delete(a.id);updatePrintCount()};l.append(cb,document.createTextNode(a.name));return l}));updatePrintCount()}
function updatePrintCount(){const count=printRows.filter(a=>printSelected.has(a.id)).length;$('catPrintCount').textContent=count+' / '+printRows.length+'種類を選択';$('catPrintGo').disabled=printBusy||!count}
function selectPrintAll(on){for(const a of printRows){if(on)printSelected.add(a.id);else printSelected.delete(a.id)}for(const cb of $('catPrintList').querySelectorAll('input'))cb.checked=on;updatePrintCount()}
function exportPages(rows,size){const pages=[];for(let i=0;i<rows.length;i+=size)pages.push(rows.slice(i,i+size));return pages}
function exportSafeTitle(text){return String(text||'').trim().slice(0,60)||'わたしたちの発見図鑑'}
function localDateStamp(d=new Date()){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function loadLocalImage(path){return new Promise(resolve=>{if(!path){resolve(null);return}const im=new Image();let settled=false;const done=v=>{if(settled)return;settled=true;clearTimeout(timer);resolve(v)};const timer=setTimeout(()=>done(null),8000);im.onload=()=>done(im);im.onerror=()=>done(null);im.src=path})}
function cleanupCatalogPrint(){document.body.classList.remove('qq-printing');$('printRoot').hidden=true;$('printRoot').replaceChildren();document.getElementById('qqPageStyle')?.remove();printBusy=false;updatePrintCount()}
async function printCatalog(){if(printBusy)return;const rows=printRows.filter(a=>printSelected.has(a.id));if(!rows.length)return;printBusy=true;updatePrintCount();const status=$('catPrintStatus');status.textContent='印刷用の画像を準備中…';try{const poster=$('catPrintStyle').value==='poster',title=exportSafeTitle($('catPrintTitle').value),pages=exportPages(rows,poster?4:6),root=$('printRoot'),style=el('style');style.id='qqPageStyle';style.textContent='@page{size:A4 '+(poster?'landscape':'portrait')+';margin:12mm}';document.head.append(style);
const loaded=await Promise.all(rows.map(a=>loadLocalImage(a.art||themeArt(a.id))));const images=new Map(rows.map((a,i)=>[a.id,loaded[i]]));root.replaceChildren(...pages.map((page,index)=>{const section=el('section','qq-print-page'+(poster?' poster':'')),grid=el('div','qq-print-grid');section.append(el('h1','',title),el('p','',localDateStamp()+' ／ '+rows.length+'種類 ／ '+(index+1)+' / '+pages.length+'ページ'));for(const a of page){const cell=el('article','qq-print-cell'),info=el('div'),im=images.get(a.id);if(im){im.alt=a.name;cell.append(im)}else cell.append(el('div','qq-print-symbol',a.emoji));info.append(el('h2','',a.name),el('p','',T[a.theme]?.[0]||'QuietQuest'),el('p','',a.kind+(a.id==='forest-35'?'・冬毛の画像（夏毛差分あり）':'')),el('p','',a.art?a.prompt||'サファリ48枠':rarityName(a)+'（ゲーム内）'),el('p','','発見 '+a.count+'回 ／ 初回 '+String(a.first).slice(0,10)));if(FOREST_FIELD_GUIDE[a.id])info.append(el('p','',FOREST_FIELD_GUIDE[a.id][1]));cell.append(info);grid.append(cell)}section.append(grid,el('p','qq-print-foot','QuietQuest ／ ゲーム内の発見記録。実在生物の資料はアプリの図鑑で確認できます。'));return section}));root.hidden=false;document.body.classList.add('qq-printing');status.textContent='印刷画面でプリンターまたはPDF保存を選択してください。';await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));window.print();}catch(e){status.textContent='印刷準備に失敗：'+e.message;cleanupCatalogPrint()}}
function drawCover(ctx,img,x,y,w,h){const factor=Math.max(w/img.naturalWidth,h/img.naturalHeight),sw=w/factor,sh=h/factor;ctx.drawImage(img,(img.naturalWidth-sw)/2,(img.naturalHeight-sh)/2,sw,sh,x,y,w,h)}
function forestHeight(o){
 if(Number.isFinite(o.displayHeight))return o.displayHeight;
 if(o.lifeStage==='spawn')return 44;
 if(['tadpole','hindlegs','nymph'].includes(o.lifeStage))return 80+(forestSerialHash(o.serial)%6);
 return clamp(56+(o.y-45)*.8,56,92);
}
function memorialGeometry(o,imgW,imgH,width,height){const maxW=width*(o.id==='forest-46' ? .27 : o.id==='forest-44' ? .17 : ['forest-39','forest-40'].includes(o.id) ? .18 : o.id==='forest-23'?(o.leaf ? .07 : .085):o.lifeStage==='bearCub'?.085:o.lifeStage==='infant'?.055:o.lifeStage==='junior'?.085:o.id==='forest-16'?.12:o.id==='forest-26'?.06:o.id==='forest-0'&&o.lifeStage!=='leveret'?.075:o.id==='forest-2'&&o.lifeStage!=='cub'?.12:['hopper','leveret','cub'].includes(o.lifeStage)?.065:o.lifeStage==='fawn'?.095:o.id==='forest-3'||o.id==='forest-6'||o.id==='forest-17'?.155:o.id==='forest-31'?.042:.10),maxH=height*.23,scale=Math.min(maxW/imgW,maxH/imgH);const w=imgW*scale,h=imgH*scale;return {x:width*Math.max(.09,Math.min(.91,o.x/100))-w/2,y:height*forestHeight(o)/100-h,w,h}}
function memorialTint(ctx,env,w,h){if(env.weather!=='rain')return;const color={dawn:'#f1b77d30',dusk:'#9c52704c',night:'#10254f88'}[env.day];if(color){ctx.fillStyle=color;ctx.fillRect(0,0,w,h)}const season={autumn:'#af65252b',winter:'#dceeff44',summer:'#58863018'}[env.season];if(season){ctx.fillStyle=season;ctx.fillRect(0,0,w,h)}}
let memorialBusy=false;
async function saveForestMemorial(){if(memorialBusy||!p?.worlds?.forest)return;memorialBusy=true;const button=$('viewSaveImage'),status=$('viewImageStatus');button.disabled=true;status.textContent='記念画像を合成中…';try{const w=structuredClone(savedForest()),area=forestViewArea(w.total,$('viewArea').value),day=$('viewDay').value,season=$('viewSeason').value,env={day:day==='saved'?forestGameDay(w.forestLife?.clock,Number(p.config?.forestDayLength)||15):day,season:season==='saved'?forestSeasonValue('game',w.forestLife?.sessions):season,weather:$('viewWeather').value,camera:$('viewCamera').value,quality:$('viewQuality').value,level:forestLevel(w,area),growth:forestSceneryGrowth(w,area),lightDance:w.seen.includes('forest-48'),garden:forestGarden(w,area).plants},objects=forestViewPage(w,area),showStats=$('viewImageStats').checked,stamp=localDateStamp();
const rain=env.weather==='rain'?forestRainPlan(area.key,env.quality,env.day):null;
const layer=$('viewPreview').querySelector('qq-forest-rain');
const rainTime=layer?.elapsed||0;
const snow=env.weather==='snow'?forestSnowPlan(env.quality):null;
const snowTime=$('viewPreview').querySelector('qq-forest-snow')?.elapsed||0;
const crab=objects.some(o=>o.id==='forest-26');
const poses=forestActionPlan(objects,area.key,env);
const river=area.key==='stream'?streamPlan(objects,env):[];
const arranged=forestSpacing(objects,poses,river,env);
const leaf=arranged.some(o=>o.leaf)?await loadLocalImage(forestActionSrc('frog-leaf')):null;
if(!leaf&&arranged.some(o=>o.leaf))throw Error('水辺の葉を読み込めませんでした。');
const grass=river.some(a=>a?.grass)?await loadLocalImage(forestActionSrc('sedge')):null;
if(!grass&&river.some(a=>a?.grass))throw Error('川辺の草を読み込めませんでした。');
const supports=new Map();
for(const a of poses)if(a?.prop&&!supports.has(a.prop))supports.set(a.prop,await loadLocalImage(forestActionSrc(a.prop)));
if([...supports.values()].some(im=>!im))throw Error('森の枝・幹を読み込めませんでした。');
const [stone,background,overlay,bank,...imgs]=await Promise.all([loadLocalImage(crab?FOREST_CRAB_STONE:null),loadLocalImage('assets/forest/backgrounds/'+area.background+'.webp'),loadLocalImage(area.overlay?'assets/forest/backgrounds/'+area.overlay+'.svg':null),loadLocalImage(forestBankVisible(env)?FOREST_BANK:null),...objects.map((o,i)=>loadLocalImage(river[i]?.src||(poses[i]?.sprite?forestActionSrc(poses[i].sprite):forestLifeImage(o.id,env.season,o.lifeStage))))]);if(crab&&!stone||!background||area.overlay&&!overlay||forestBankVisible(env)&&!bank||imgs.some(x=>!x))throw Error('必要な素材の読込に失敗しました。もう一度お試しください。');
const canvas=el('canvas');canvas.width=1600;canvas.height=900;const ctx=canvas.getContext('2d');if(!ctx)throw Error('画像合成を利用できません');const W=canvas.width,H=canvas.height,zoom=forestCameraScale(env.camera);ctx.save();ctx.translate(W*.5*(1-zoom),H*.65*(1-zoom));ctx.scale(zoom,zoom);drawCover(ctx,background,0,0,W,H);if(overlay)drawCover(ctx,overlay,0,0,W,H);memorialTint(ctx,area.key==='secret'?{...env,day:'day'}:env,W,H);forestAtmosphere(ctx,area.key,env,W,H);drawForestLandscape(ctx,area.key,env,W,H);
if(snow)paintForestSnow(ctx,snow,snowTime,W,H,false);
if(rain){forestRainLight(ctx,area.key,env,W,H);paintForestRain(ctx,rain,rainTime,W,H,false)}
if(bank&&env.level>=3){const bw=W*.20,bh=bw*bank.naturalHeight/bank.naturalWidth;ctx.drawImage(bank,W*.79,H*.78-bh,bw,bh)}
arranged.map((o,i)=>({o,im:imgs[i],pose:poses[i],stream:river[i]})).sort((a,b)=>(a.stream?95:a.pose?.motion==="dip"?42:a.pose?(a.pose.layer||20):a.o.y)-(b.stream?95:b.pose?.motion==="dip"?42:b.pose?(b.pose.layer||20):b.o.y)).forEach(({o,im,pose,stream})=>{
 if(stream)return drawStreamNode(ctx,stream,im,grass,W,H);
 if(pose)return drawForestAction(ctx,pose,supports.get(pose.prop),im,W,H,env.camera);
 const g=memorialGeometry(o,im.naturalWidth,im.naturalHeight,W,H);ctx.save();ctx.shadowColor='#21372855';ctx.shadowBlur=6;ctx.shadowOffsetY=4;const k=env.camera==='far'?.75:1;if(o.leaf){
  const w=g.w*k*1.95,h=w*leaf.naturalHeight/leaf.naturalWidth;
  ctx.drawImage(leaf,g.x+g.w/2-w/2,g.y+g.h-h*.6,w,h);
 }
 ctx.drawImage(im,g.x+g.w*(1-k)/2,g.y+g.h*(1-k),g.w*k,g.h*k);
 if(o.id==='forest-26'){
  const sw=g.w*k*1.46,sh=sw*stone.naturalHeight/stone.naturalWidth;
  ctx.drawImage(stone,g.x+g.w*.5-g.w*k*.12,g.y+g.h*1.08-sh,sw,sh);
 }
 ctx.restore()});if(bank){const bw=W*forestFernWidth(arranged,poses,river)/100,bh=bw*bank.naturalHeight/bank.naturalWidth;ctx.drawImage(bank,-W*.03,H-bh,bw,bh)}if(rain)paintForestRain(ctx,rain,rainTime,W,H,true);if(snow)paintForestSnow(ctx,snow,snowTime,W,H,true);ctx.restore();
if(showStats){ctx.fillStyle='#102e27dc';ctx.fillRect(36,30,1040,118);ctx.fillStyle='#fff';ctx.font='bold 36px sans-serif';ctx.fillText('QuietQuest ／ '+area.name,56,76);ctx.font='24px sans-serif';ctx.fillText('Lv.'+env.level+' '+FOREST_LEVEL_LABEL[env.level-1]+'　'+FOREST_SEASON_LABEL[env.season]+'・'+FOREST_DAY_LABEL[env.day]+'・'+FOREST_WEATHER_LABEL[env.weather]+'　森全体の実在種 '+forestCount(w.seen)+'種',56,119);ctx.fillStyle='#102e27dc';ctx.fillRect(W-275,H-58,250,38);ctx.fillStyle='#fff';ctx.font='22px sans-serif';ctx.textAlign='right';ctx.fillText(stamp,W-40,H-31)}
const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG変換に失敗しました');download('QuietQuest-'+area.key+'-'+stamp+'.png',blob,'image/png');status.textContent='PNGを保存する処理を開始しました。ブラウザのダウンロードを確認してください。'}catch(e){status.textContent='記念画像を作れませんでした：'+e.message}finally{memorialBusy=false;button.disabled=!p?.worlds?.forest}}

function insectLifeCatalog(tile,id){const c=INSECT_LIFE[id],type=insectMetamorphosis(id);if(!type)return;const box=el('div','life-catalog');box.append(el('b','',type));if(c){for(const step of c.steps){const row=el('div','life-step'),im=el('img');im.src=insectLifeImage(id,step.key);im.alt=step.label;im.loading='lazy';im.onerror=()=>im.remove();row.append(im,el('small','',step.label+(step.diagram?'（模式図）':'')+' ／ '+Math.round(step.at/60)+'分'));box.append(row)}box.append(el('p','muted',c.fact+' 時間はゲーム内の標準有効育成時間（実際の期間ではない）。各世界で1個体を追跡。図版はAIイラスト・模式図であり種同定用ではない。'));const source=el('a','','資料（'+(c.sourceLabel||(id==='insects-5'?'東京都・多摩動物公園':'産業技術総合研究所'))+'）');source.href=c.source;source.target='_blank';source.rel='noopener noreferrer';box.append(source);if(c.extraSource){const extra=el('a','','観察資料（宇久井ビジターセンター）');extra.href=c.extraSource;extra.target='_blank';extra.rel='noopener noreferrer';box.append(extra)}}else{box.append(el('small','muted','卵 → 幼虫 → さなぎ → 成虫（成長演出は未実装）'));const source=el('a','','昆虫の飼育（資料）');source.href='https://www.jataff.or.jp/konchu/breeding/1_1.html';source.target='_blank';source.rel='noopener noreferrer';box.append(source)}tile.append(box)}
function iceVariantCatalog(tile,id){if(id!=='ice-0'&&id!=='ice-4')return;const box=el('div','life-catalog'),chick=id==='ice-0',row=el('div','life-step'),im=el('img');im.src=iceVariantArt(id,'summer',chick?'chick':null);im.alt=chick?'コウテイペンギンのヒナの例':'夏毛のホッキョクギツネ';im.loading='lazy';im.onerror=()=>im.remove();row.append(im,el('small','',im.alt));box.append(row,el('p','muted',chick?'コウテイペンギンの例。親が餌を与え、ヒナは綿羽から羽毛へと成長する。ゲームでは30分で成鳥に似た姿へ切替（実際の期間・性成熟ではない）。':'白色型の例。夏は褐色系、冬は白色に換毛する。ゲームでは夏・冬の二段階で表現し、個体差や換毛途中は省略。'));const link=el('a','','資料（'+(chick?'国立極地研究所':'アラスカ州魚類野生生物局')+'）');link.href=chick?'https://kyoku.nipr.ac.jp/special/6167':'https://www.awc.adfg.alaska.gov/index.cfm?adfg=arcticfox.printerfriendly';link.target='_blank';link.rel='noopener noreferrer';box.append(link);tile.append(box)}
function renderCatalog(){if(!p)return;
 const select=$('habitatCatalogFilter'),target=$('catTheme').value;
 select.parentElement.hidden=!habitatAreas(target).length;
 if(select.dataset.theme!==target){
  select.dataset.theme=target;
  const groups=habitatAreas(target).length?new Set(items(target).map(a=>habitatSection(a.id))):[];
  select.replaceChildren(new Option('すべて','all'),...[...groups].map(kind=>new Option(kind,kind)));
 }
 const key=$('catTheme').value||'all',scope=$('catScope').value,profiles=scope==='all'?data.profiles:[p],list=forestCatalogList(key);$('forestCatalogFilter').parentElement.hidden=key!=='forest';let count=0;const tiles=[];for(const a of list){const entries=profiles.map(q=>q.catalog[a.id]).filter(Boolean),n=entries.reduce((s,x)=>s+x.count,0);if(n)count++;if(!n&&!$('catUnknown').checked)continue;const t=el('div','tile');t.append(n?artOrEmoji(a):el('div','symbol','？'),el('div','',n?a.name:'未発見'),el('small','',rarityName(a)+' · '+n+'回'+(a.id.startsWith('forest-')&&!forestKnown(a.id)&&!Object.hasOwn(SEASON_RECORDS,a.id)?'（旧簡易版）':'')));t.style.borderColor=RC[a.rarity];if(n){if(scope==='profile'&&a.id.startsWith('safari-'))safariFamilyCard(t,a,p.worlds.safari);const kind=insectKind(a.id)||iceKind(a.id)||townKind(a.id)||farmKind(a.id)||flowerKind(a.id);if(kind)t.append(el('small','muted',kind));if(townIndex(a.id)>=0)t.append(el('p','muted',TOWN_FACTS[townIndex(a.id)]));const dates=entries.map(x=>x.first).sort();t.append(el('div','muted',dates[0].slice(0,10)));if(a.id==='forest-35'){const summer=el('img','forest-thumb');summer.src=forestArt(a.id,'summer');summer.alt='夏毛のオコジョ';summer.onerror=()=>summer.remove();const link=el('a','','尾瀬保護財団（出典）');link.href='https://oze-fnd.or.jp/ozb/learning/d65/';link.target='_blank';link.rel='noopener noreferrer';const link2=el('a','','東京電力・尾瀬の生き物（出典）');link2.href='https://www4.tepco.co.jp/rp/oze/shiru/life/animal/other/other04-j.html';link2.target='_blank';link2.rel='noopener noreferrer';t.append(el('small','muted','上：冬毛／下：夏毛'),summer,el('p','muted','夏毛は背が褐色、腹が白い。冬毛は尾先の黒を残して白くなる。ゲームでは冬だけ冬毛に切り替えます。'),link,link2)}if(Object.hasOwn(FANTASY_ART,a.id))t.append(el('small','muted','この森の物語に登場する架空の生き物です。'));const field=FOREST_FIELD_GUIDE[a.id];if(field){
 const source=el('a','','資料を見る（'+field[0]+'）');source.href=field[2];source.target='_blank';source.rel='noopener noreferrer';
 t.append(el('p','',field[1]),source);
}if(forestArt(a.id))forestZoomButton(t,a);forestLifeCatalog(t,a.id);forestNoteButton(t,a.id);insectLifeCatalog(t,a.id);iceVariantCatalog(t,a.id);const ice=ICE_FIELD_GUIDE[a.id];if(ice){t.append(el('p','muted',ice.fact));if(ice.url){const link=el('a','','資料（'+ice.label+'）');link.href=ice.url;link.target='_blank';link.rel='noopener noreferrer';t.append(link)}}const record=SEASON_RECORDS[a.id];if(record){t.classList.add('season-record');const link=el('a','',record.source+'（出典）');link.href=record.url;link.target='_blank';link.rel='noopener noreferrer';t.append(el('p','muted',record.fact),link)}}tiles.push(t)}$('catSummary').textContent=habitatAreas(key).length?'現行版の記録　'+habitatSummary(list,profiles.flatMap(q=>Object.keys(q.catalog).filter(id=>q.catalog[id]?.count>0))):`発見済み ${count} / ${list.length} 種類（学級キャラを除く）`;$('catGrid').replaceChildren(...tiles);const fp=$('forestCatalogProgress');fp.hidden=key!=='forest';if(key==='forest'){const discovered=new Set(profiles.flatMap(q=>Object.keys(q.catalog).filter(id=>q.catalog[id].count>0)));if($('forestCatalogFilter').value==='all'){
 const ids=[...discovered],real=forestCount(ids),fantasy=fantasyCount(ids),season=seasonalCount(ids);
 const legacy=ids.filter(id=>id.startsWith('forest-')&&!forestKnown(id)&&!Object.hasOwn(SEASON_RECORDS,id)).length;
 $('catSummary').textContent=`発見済み ${real+fantasy+season} / 48 枠（実在 ${real} / 40 ・ 幻想 ${fantasy} / 4 ・ 季節 ${season} / 4）　旧版の記録 ${legacy} 枠は別に保管`;
}
const lines=FOREST_AREAS.map(a=>{const pool=forestDemoCandidates(a),found=pool.filter(x=>discovered.has(x.id)).length;return el('p','muted',a.name+'：'+found+' / '+pool.length+'種')});fp.replaceChildren(el('p','',`通常生物 ${forestCount([...discovered])} / ${Object.keys(FOREST_ART).length}種（実装済み）・正式目標40種`),...lines,el('p','','幻想 '+fantasyCount([...discovered])+' / 4枠 ／ 季節 '+seasonalCount([...discovered])+' / 4枠 ／ 合計 '+(forestCount([...discovered])+fantasyCount([...discovered])+seasonalCount([...discovered]))+' / 48枠'),el('p','muted','旧簡易版3種は別記録。幻想4枠は架空。季節記録4枠は実在種に関連する観察記録（別種ではない）。'))}SafariAlbum.render(key);renderCatalogPrint()}
function renderAvatars(){if(!p)return;$('avatarList').replaceChildren(...p.avatars.map(a=>{const row=el('div','entry');if(a.img&&safeImg(a.img)){let im=el('img');im.src=a.img;im.alt='';im.style.cssText='width:40px;height:40px;object-fit:contain';row.append(im)}else row.append(el('div','',a.emoji));const name=el('input');name.value=a.name;name.maxLength=50;name.disabled=!!run||!writable;name.setAttribute('aria-label','登録名');name.addEventListener('change',()=>{a.name=name.value.trim()||'仲間';persist();updateSpecific()});const active=el('input');active.type='checkbox';active.checked=a.active!==false;active.disabled=!!run||!writable;active.addEventListener('change',()=>{a.active=active.checked;persist();updateSpecific();draw(true)});const lab=el('label','checkline','参加');lab.prepend(active);const del=el('button','danger','削除');del.disabled=!!run||!writable;del.onclick=()=>{if(confirm('このキャラクターを削除しますか？')){p.avatars=p.avatars.filter(x=>x.id!==a.id);if(p.worlds.class){p.worlds.class.objects=p.worlds.class.objects.filter(o=>o.id!==a.id);p.worlds.class.seen=p.worlds.class.seen.filter(id=>id!==a.id)}persist(true);renderAvatars();updateSpecific();draw(true)}};row.append(name,lab,del);return row}));if(!p.avatars.length)$('avatarList').append(el('p','muted','登録されたキャラクターはまだありません。'))}
async function imageData(file){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>15*1024*1024)throw Error('PNG/JPEG/WebP、15MB以下の画像を選択してください');const bitmap=await createImageBitmap(file);try{const scale=Math.min(1,256/Math.max(bitmap.width,bitmap.height));let c=el('canvas');c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);const v=c.toDataURL('image/webp',.8);if(!safeImg(v))throw Error('画像を変換できませんでした');return v}finally{bitmap.close()}}
function renderHistory(){if(!p)return;const hist=p.history;$('historyList').replaceChildren(...hist.map(h=>{let row=el('div','entry');let a=el('span','',`${new Date(h.date).toLocaleString('ja-JP')} · ${h.activity} · ${T[h.theme]?.[0]||'—'}`);row.append(a,el('small','',`${fmt(h.elapsed)}／自動${h.auto}・手動${h.manual}／目標内 ${h.rate===null?'—':h.rate+'%'}`));let b=el('button','','設定を再利用');b.disabled=!!run||!writable;b.onclick=()=>{if(run)return;applyConfig({...settings,...h.config});storeConfig();lastFinal=null;selectTab('main');draw(true)};row.append(b);return row}));const chart=$('historyChart');chart.replaceChildren(...hist.slice(0,20).reverse().map(h=>{let b=el('div');b.style.height=(h.rate===null?2:clamp(h.rate,0,100))+'%';b.style.opacity=h.rate===null?.25:1;b.title=new Date(h.date).toLocaleDateString('ja-JP')+' '+(h.rate===null?'測定なし':h.rate+'%');return b}));if(!hist.length)$('historyList').append(el('p','muted','まだ活動履歴はありません。'))}
function renderRarity(){const box=$('rarityInputs');box.replaceChildren(...R.map((r,i)=>{const l=el('label','',r+'（%）');const input=el('input');input.type='number';input.min=0;input.max=100;input.step=.1;input.value=data.rarity[i];input.id='rarity'+i;input.disabled=!!run||!writable;l.append(input);return l}))}
function selectTab(key){document.querySelectorAll('[id^=tab-]').forEach(e=>e.hidden=e.id!=='tab-'+key);document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===key));if(key==='catalog')renderCatalog();if(key==='avatars')renderAvatars();if(key==='history')renderHistory();if(key==='data')renderRarity();if(key==='achievements'){refreshEvents();renderForestTitles();renderTownTitles()}if(key==='town-view')renderTownViewing();if(key==='farm-view')renderFarmViewing();if(key==='flower-view')renderFlowerViewing();if(key==='population')renderForestPopulation(true);if(key==='viewing')renderForestViewing();setForestViewingTimer()}
function download(name,contents,type){const url=URL.createObjectURL(new Blob([contents],{type}));let a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
function csvCell(v){let s=String(v??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
let routeWindow=null,routeSequence=0,routeOwner=null,routeKeep=false;
function safariCanArchive(sender){
 return !run&&sender===routeWindow&&routeOwner===p?.id;
}
function safariTrialSlot(sender){
 return routeKeep&&sender===routeWindow&&routeOwner===p?.id?routeOwner:null;
}
function bind(){
 SafariAlbum.bind();
 $('routeOpen').onclick=()=>openRoute(false);
 $('routeKeep').onclick=()=>openRoute(true);
 function openRoute(keep){
  const note=$('routeNotice');
  if(run||!$('testMode').checked||$('theme').value!=='safari'||$('gameOff').checked){
   note.textContent='活動を始める前に、サファリで「テスト（記録なし）」を選んでください。';return;
  }
  if(routeWindow&&!routeWindow.closed){
   if(routeOwner!==p.id||routeKeep!==keep)note.textContent='開いている巡回試験を保存・終了してから切り替えてください。';
   else routeWindow.focus();
   return;
  }
  routeOwner=p.id;routeKeep=keep;
  routeWindow=window.open('safari-trail.html?trial=linked'+(keep?'&keep=1':''),'_blank');
  note.textContent=routeWindow?'別画面の「連携準備完了」を確認してから開始してください。':'ポップアップの設定を確認してください。';
 };
 $('gardenGoal').oninput=recordForestGoalDraft;
 $('gardenDiscardDraft').onclick=()=>{
  const w=p?.worlds?.forest,key=$('viewArea').value;
  if(!w||!key)return;
  forestGoalDrafts.get(w)?.delete(key);
  $('gardenGoal').value=w.forestGarden?.[key]?.goal||'';
  showForestDraftState(w,key);
 };
 bindParkLesson();bindFlowerViewing();$('flowerBalanceDetails').ontoggle=updateFlowerControls;$('flowerExpand').onclick=expandFlowerFromTeacher;$('flowerFacilityChoice').onchange=updateFlowerControls;bindFarmViewing();$('farmBalanceDetails').ontoggle=updateFarmControls;$('farmExpand').onclick=expandFarmFromTeacher;$('farmFacilityChoice').onchange=updateFarmControls;$('townBalanceDetails').ontoggle=updateTownControls;bindEvents();bindTransfers();bindSafariTransfer();bindTownRecords();bindTownWorlds();$('forestCertificate').onclick=forestCertificate;$('forestReplay').onclick=()=>changeForestWorld('reset');$('nextSafari').onclick=()=>{if(run||!writable)return;if(!themeChoices().includes('safari'))$('themeStatus').value='all';$('theme').value='safari';$('theme').dispatchEvent(new Event('input'));selectTab('main')};$('worldKind').onchange=renderWorldCatalog;$('worldCatalog').ontoggle=renderWorldCatalog;$('forestWorldExport').onclick=exportForestWorld;$('forestWorldImport').onchange=importForestWorld;for(const [id,action] of Object.entries({forestWorldReset:'reset',forestWorldNew:'new',forestWorldCopy:'copy',forestWorldRename:'rename'}))$(id).onclick=()=>changeForestWorld(action);$('forestWorldList').onchange=()=>changeForestWorld('select');for(const [id,action] of Object.entries({gardenAdd:'plant',gardenRemove:'remove',gardenGoalSave:'goal',gardenGoalDone:'done'}))$(id).onclick=()=>editGarden(action);$('populationArea').onchange=()=>renderForestPopulation(true);$('populationSpecies').onchange=()=>renderForestPopulation(true);$('populationPrev').onclick=()=>{populationPage=Math.max(0,populationPage-1);renderForestPopulation()};$('populationNext').onclick=()=>{populationPage++;renderForestPopulation()};$('catPrintAll').onclick=()=>selectPrintAll(true);$('catPrintNone').onclick=()=>selectPrintAll(false);$('catPrintGo').onclick=printCatalog;window.addEventListener('afterprint',()=>{if(printBusy)cleanupCatalogPrint()});$('viewSaveImage').onclick=saveForestMemorial;for(const id of ['viewArea','viewDay','viewSeason','viewWeather','viewMotion','viewCamera','viewQuality','viewSpirits','viewYoung','viewSmallGroups'])$(id).onchange=renderForestViewing;$('viewRotate').onchange=setForestViewingTimer;$('viewPrevResidents').onclick=()=>{forestPage--;renderForestViewing()};$('viewResidents').onclick=()=>{forestPage++;renderForestViewing()};$('viewNext').onclick=nextForestViewing;$('viewFull').onclick=()=>{$('viewPreview').requestFullscreen?.().catch(()=>warn('全画面に切り替えられませんでした。'))};for(const [id,seconds] of [['forestFast',30],['forestNormal',60],['forestSlow',90]])$(id).onclick=()=>{if(!ready||!writable)return;$('interval').value=seconds;$('first').value=20;$('interval').dispatchEvent(new Event('input'))};for(const id of configIds){$(id).addEventListener('input',()=>{if(!ready||!writable)return;normalize();if(id==='theme'||id==='themeStatus')$('habitatVisit').value='auto';
 if(run?.safari48&&['classZone','classHelp','classClimate'].includes(id))updateSpecific();
 if(id==='classFocus')SafariClass.focus();
 if(id==='habitatVisit'&&run?.theme==='safari')run.discovery=null;
 updateHabitatControls();if(id.startsWith('audio-'))preparePlayback();if(id==='theme'||id==='themeStatus')updateSpecific();if(!run)lastFinal=null;storeConfig();draw(true)})}document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>selectTab(b.dataset.tab));$('profile').onchange=()=>{if(!run){lastFinal=null;selectProfile($('profile').value)}};$('dark').onclick=()=>{data.dark=!data.dark;document.body.classList.toggle('dark',data.dark);persist()};$('start').onclick=()=>{lastFinal=null;startRun()};$('pause').onclick=()=>{if(run){run.paused=!run.paused;run.over=0;lockControls();draw(true)}};$('end').onclick=()=>{if(run&&confirm('活動を終了しますか？'))endRun()};$('plus').onclick=()=>{if(run&&run.remaining!==Infinity)run.remaining+=60;draw(true)};$('minus').onclick=()=>{if(run&&run.remaining!==Infinity){run.remaining=Math.max(0,run.remaining-60);if(run.remaining===0)endRun()}draw(true)};$('reward').onclick=()=>award(true);$('specificGo').onclick=()=>award(true,$('specific').value);$('mic').onclick=startMic;$('manual').onclick=()=>{if(source==='manual'){stopMic()}else{stopMic();source='manual';$('manualBox').hidden=false;$('manual').textContent='手動を解除';warn('手動モード中。実測の音量割合には含めません。')}draw(true)};$('sim').oninput=()=>{vol=measure();draw(true)};$('calibrate').onclick=()=>{if(source!=='mic'||calibrating||run){warn('活動開始前にマイクを有効化してください。');return}calibrating=true;calibration=[];$('calibrate').disabled=true;warn('3秒間、目標とする声量で過ごしてください。');setTimeout(()=>{if(calibrating&&calibration.length>=5){let a=calibration.slice().sort((x,y)=>x-y);let baseline=a[Math.floor(a.length*.8)];$('quiet').value=clamp(baseline+8,1,90);$('loud').value=clamp(baseline+25,2,100);normalize();storeConfig();warn('環境音を反映しました。必要に応じて微調整してください。')}else warn('測定できませんでした。マイクを確認してください。');calibrating=false;$('calibrate').disabled=false;draw(true)},3000)};
 $('randomTheme').onclick=()=>{const keys=themeChoices().filter(k=>k!=='class');$('theme').value=keys[Math.floor(Math.random()*keys.length)];$('theme').dispatchEvent(new Event('input'))};$('dailyTheme').onclick=()=>{const keys=themeChoices().filter(k=>k!=='class'),d=new Date();$('theme').value=keys[(d.getFullYear()*366+(d.getMonth()+1)*31+d.getDate())%keys.length];$('theme').dispatchEvent(new Event('input'))};$('favSave').onclick=()=>{if(!p||run)return;const n=prompt('お気に入りの名称',$('activity').value);if(n?.trim()){p.favorites.push({name:n.trim().slice(0,60),config:readConfig()});refreshProfiles();persist()}};$('favorites').onchange=()=>{if($('favorites').value!==''&&!run){const f=p.favorites[+$('favorites').value];if(f){lastFinal=null;applyConfig({...settings,...f.config});storeConfig();draw(true)}}};
 const quick=['その調子！','残り5分です。','見直しをしましょう。','終わった人は読書。','片付けを始めましょう。'];for(const t of quick){let b=el('button','',t);b.onclick=()=>{$('message').value=t};$('quick').append(b)};$('send').onclick=()=>{const text=$('message').value.trim();if(!text)return;const dur=num('messageTime',0,600,0);message={text,strong:$('messageStyle').value==='strong',pause:$('messagePause').checked,until:dur?performance.now()+dur*1000:0};if(run&&message.pause)run.over=0;if(lastFinal)lastFinal.message=null;draw(true)};$('clear').onclick=()=>{message=null;if(lastFinal)lastFinal.message=null;draw(true)};
 $('safariAutoRoute').onclick=()=>{
  if(!writable||(run?.theme||$('theme').value)!=='safari')return;
  if(run?.safari48||(!run&&$('safari48').checked)){
   $('classZone').value='auto';
   $('classZone').dispatchEvent(new Event('input',{bubbles:true}));
   return;
  }
  $('habitatVisit').value='auto';
  $('habitatVisit').dispatchEvent(new Event('input',{bubbles:true}));
 };
 $('safariPhotoSave').onclick=saveSafariPhoto;
 $('safariPhotoChoice').onchange=()=>{$('safariPhotoNote').textContent=''};
 $('safariFamilyHelp').ontoggle=()=>{if($('safariFamilyHelp').open)updateHabitatControls()};
 $('openProject').onclick=()=>{if(!channel){warn('別画面同期が利用できません。同一画面投影を使用してください。');return}let u=new URL(location.href);u.searchParams.set('view','project');projectWindow=window.open(u.toString(),'quietquestProjection','popup,width=1000,height=680');if(!projectWindow)warn('ポップアップがブロックされました。許可してください。');else draw(true)};$('previewFull').onclick=()=>{$('preview').requestFullscreen?.().catch(()=>warn('全画面に切り替えられませんでした。'))};
 for(const id of ['catScope','catTheme','catUnknown','forestCatalogFilter','habitatCatalogFilter'])$(id).onchange=renderCatalog;$('addAvatar').onclick=()=>{if(run||!writable)return;if(p.avatars.length>=150){warn('登録上限150件です。');return}p.avatars.push({id:uid(),name:$('avatarName').value.trim()||String(p.avatars.length+1),emoji:$('avatarEmoji').value,img:'',active:true});$('avatarName').value='';renderAvatars();updateSpecific();persist(true);draw(true)};$('avatarFiles').onchange=async()=>{if(run||!writable)return;const q=p;const files=Array.from($('avatarFiles').files);$('avatarFiles').disabled=true;try{for(const f of files){if(q.avatars.length>=150)break;try{const img=await imageData(f);if(run||p!==q)throw Error('活動またはセーブが切り替わったため中断');q.avatars.push({id:uid(),name:f.name.replace(/\.[^.]+$/,'').slice(0,50),emoji:'🙂',img,active:true})}catch(e){warn(f.name+'：'+e.message)}}await persist(true);renderAvatars();updateSpecific();draw(true)}finally{$('avatarFiles').value='';$('avatarFiles').disabled=!!run}};
 $('newProfile').onclick=()=>{if(run||!writable)return;if(data.profiles.length>=50){warn('セーブ上限50件です。');return}let name=prompt('セーブ名','新しい学級');if(name?.trim()){const q=defaultProfile(name.trim().slice(0,80));data.profiles.push(q);lastFinal=null;selectProfile(q.id)}};$('renameProfile').onclick=()=>{if(run||!writable)return;let n=prompt('セーブ名',p.name);if(n?.trim()){p.name=n.trim().slice(0,80);refreshProfiles();persist(true)}};$('copyProfile').onclick=()=>{if(run||!writable||data.profiles.length>=50)return;let n=prompt('複製後の名前',p.name+' コピー');if(n?.trim()){const q=structuredClone(p);q.id=uid();q.name=n.trim().slice(0,80);data.profiles.push(q);lastFinal=null;selectProfile(q.id)}};$('deleteProfile').onclick=()=>{if(run||!writable)return;if(data.profiles.length<=1){warn('最後のセーブは削除できません。');return}if(confirm(`「${p.name}」を削除しますか？ ごみ箱から復元できます。`)){(data.trash??=[]).unshift({date:new Date().toISOString(),profile:p});data.profiles=data.profiles.filter(x=>x.id!==p.id);lastFinal=null;selectProfile(data.profiles[0].id)}};$('backup').onclick=()=>download('QuietQuest-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(data),'application/json');$('restore').onchange=async()=>{const f=$('restore').files[0];if(!f||run||!writable||$('restore').disabled)return;$('restore').disabled=true;try{if(f.size>80*1024*1024)throw Error('80MBを超えるバックアップは読み込めません');const d=validate(JSON.parse(await f.text()));if(run)throw Error('活動を終了してから復元してください');if(!confirm('すべてのセーブを置換します。現在のデータを退避してから実行してください。続けますか？'))return;download('QuietQuest-before-restore.json',JSON.stringify(data),'application/json');const old=data,previousFinal=lastFinal,wasInert=document.body.inert;
 document.body.inert=true;
 try{
  data=d;lastFinal=null;selectProfile(d.active);
  if(!await persist(true))throw Error('保存に失敗したため、復元を取り消しました');
 }catch(err){
  data=old;lastFinal=previousFinal;selectProfile(old.active);throw err;
 }finally{document.body.inert=wasInert}
 document.body.classList.toggle('dark',!!data.dark);warn('復元しました。')}catch(e){warn('復元できません：'+e.message)}finally{$('restore').value='';$('restore').disabled=false}};
 $('raritySave').onclick=()=>{if(run||!writable)return;let a=R.map((_,i)=>num('rarity'+i,0,100,0));if(Math.abs(a.reduce((x,y)=>x+y,0)-100)>1e-6){$('rarityNote').textContent='合計を100%にしてください。';return}data.rarity=a;persist(true);$('rarityNote').textContent='保存しました。'};$('rarityReset').onclick=()=>{if(run||!writable)return;data.rarity=[...DEFAULT_R];renderRarity();persist(true)};$('csv').onclick=()=>{let rows=[['日付','活動','テーマ','活動秒数','自動出現','手動出現','目標音量内割合(%)'],...p.history.map(h=>[h.date,h.activity,T[h.theme]?.[0]||'',h.elapsed,h.auto,h.manual,h.rate??''])];download('QuietQuest-history.csv','\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv;charset=utf-8')};
 // Don't hand off the teacher lock while an older write is still queued.
 // A cached active lesson keeps its in-memory state and ownership until it
 // returns or the browser destroys the page. Never reload an active lesson.
 let retired=false;
 window.addEventListener('pagehide',event=>{
  if(retired)return;
  if(dirty)persist(true);
  stopMic();
  if(event.persisted&&run)return;
  retired=true;
  writable=false;
  const release=lockRelease;
  lockRelease=null;
  if(release)saveChain.then(release,release);
 });
 window.addEventListener('pageshow',event=>{
  if(event.persisted&&retired)location.reload();
 });
 window.addEventListener('beforeunload',e=>{if(run){e.preventDefault();e.returnValue=''}})
}
function setupChannel(){if('BroadcastChannel'in window){try{channel=new BroadcastChannel(SCOPE+'state')}catch{}}}
function project(){document.body.classList.add('projectOnly');$('app').hidden=true;const root=$('projectRoot');root.hidden=false;initProjection(root);const full=el('button','fullbutton','全画面');full.onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>{});document.body.append(full);const q=root.querySelector('.projection');q.querySelector('.ptitle').textContent='教師画面との接続待ち';setupChannel();if(!channel){q.querySelector('.ptitle').textContent='別画面同期に非対応';return}channel.onmessage=e=>{if(e.data?.kind==='state'&&e.data.s?.version===VERSION){lastSeen=performance.now();renderProjection(root,e.data.s)}};channel.postMessage({kind:'request'});setInterval(()=>{if(performance.now()-lastSeen>3500){q.querySelector('.pstatus').textContent='教師画面との接続待ち';q.querySelector('.ptitle').textContent='教師画面との接続待ち';channel.postMessage({kind:'request'})}},1500)}
async function teacher(){
 for(const [id,map] of [['plWeather',{...PARK_WEATHERS,auto:'自動'}],['plEvent',{...PARK_EVENTS,auto:'自動'}]])for(const [key,label] of Object.entries(map))$(id).add(new Option(label,key));
 for(const a of items('forest').filter(a=>forestKnown(a.id)))$('forestPriority').add(new Option(a.name,a.id));for(const [k,t] of Object.entries(T))$('theme').append(new Option(t[0]+'（'+themeStatus(k)+'）',k));$('catTheme').append(new Option('全テーマ','all'),...Object.entries(T).filter(([k])=>k!=='class').map(([k,t])=>new Option(t[0],k)));settings=readConfig();setupChannel();if(channel)channel.onmessage=e=>{if(e.data?.kind==='request'&&writable)draw(true)};try{if(navigator.locks){writable=await new Promise(resolve=>{navigator.locks.request(SCOPE+'teacher',{ifAvailable:true},lock=>{if(!lock){resolve(false);return}resolve(true);return new Promise(r=>lockRelease=r)}).catch(()=>resolve(true))})}db=await openDB();const saved=await getDB();data=saved?validate(saved):newData();ready=true;p=data.profiles.find(q=>q.id===data.active)||data.profiles[0];bind();selectProfile(p.id);document.body.classList.toggle('dark',!!data.dark);if(!writable){warn('別の教師画面が開いています。この画面は読み取り専用です。');document.querySelectorAll('input,textarea,select,button').forEach(e=>{if(!e.closest('#nav'))e.disabled=true})}else $('saveStatus').textContent='端末内保存';lockControls();if(!writable){$('start').disabled=true;$('mic').disabled=true;$('manual').disabled=true;$('calibrate').disabled=true}setInterval(tick,100);draw(true)}catch(e){warn('保存領域を利用できません：'+e.message+'。ブラウザの保存設定を確認してください。');$('saveStatus').textContent='起動失敗';$('start').disabled=true}}
function demo(){
 $('app').hidden=true;$('demoRoot').hidden=false;$('demoRoot').append($('artGalleryTemplate').content.cloneNode(true));const select=$('demoTheme');for(const[k,t]of Object.entries(T))select.add(new Option(t[0],k));let running=false,remaining=60,progress=0,objects=[],discovery=null,msg=null,last=performance.now(),count=0,over=0,demoRiver=false,demoHabitatKey='',demoTown=makeWorld(),demoFarm=makeWorld(),demoFlowers=makeWorld(),demoParkTrial=null;
 const fake=['旅人A','旅人B','旅人C','旅人D','旅人E','旅人F'].map((name,i)=>({id:'fake-'+i,name,emoji:['🧑‍🚀','🧑‍🌾','🧙','🐱','🐼','🤖'][i],rarity:0}));
 const render=()=>{const key=select.value,value=+$('demoVolume').value,state=value<=30?'quiet':value<=60?'mid':'loud';$('demoAreaWrap').hidden=key!=='forest';const areas=habitatAreas(key),hab=areas.find(a=>a.background===demoHabitatKey)||routeHabitat(key,Math.max(0,discovery?count-1:count)),ds=$('demoHabitat');$('demoHabitatWrap').hidden=!areas.length;$('demoInsectLifeWrap').hidden=key!=='insects';$('demoTankWrap').hidden=$('demoTankBook').hidden=key!=='aquarium';if(key==='aquarium'&&!$('demoTankAnimal').options.length)aquariumCompare('demoTank');
 $('trailLink').hidden=$('demoSafariWrap').hidden=$('demoSafariBook').hidden=key!=='safari';if(key==='safari'&&!$('demoSafariAnimal').options.length)safariCompare('demoSafari');
 $('demoIceDayWrap').hidden=key!=='ice';$('demoIceSeasonWrap').hidden=key!=='ice';$('demoIceFamilyWrap').hidden=key!=='ice';$('demoTownWrap').hidden=key!=='town';
 const trial=key==='park'&&$('parkStyle').value==='trial',park=key==='park'&&$('parkStyle').value!=='classic';if(trial&&!demoParkTrial)demoParkTrial=parkTrialWorld();$('parkTrialControls').hidden=!trial;$('parkGradeWrap').hidden=trial||!park;$('parkLook').hidden=!park;$('parkCount').disabled=$('parkShow').disabled=trial;updateParkBook(trial?demoParkTrial:null);if(trial){$('parkTrialStatus').textContent=parkTrialStatus(demoParkTrial);$('parkTrialDetail').textContent=parkTrialDetail(demoParkTrial);$('parkTrialEconomy').textContent=parkTrialEconomyText(demoParkTrial);$('parkTrialGoal').textContent=parkTrialGoal(demoParkTrial);if($('parkTrialBalance').open){const plan=parkTrialRescuePlan(demoParkTrial,DEFAULT_R,$('parkTrialRescue').value,$('parkTrialThreshold').value);$('parkTrialRescueStatus').textContent=parkTrialRescueText(plan);$('parkTrialProbability').textContent=parkTrialProbabilityText(plan)}$('parkTrialAmenities').textContent=parkTrialAmenityText(demoParkTrial);$('parkTrialImprove').disabled=$('parkTrialManage').value!=='choose'||!parkTrialCanImprove(demoParkTrial,$('parkTrialAmenity').value)}
 $('parkControls').hidden=key!=='park';
 $('parkSave').hidden=!park;
 $('parkTime').disabled=$('parkVisitors').disabled=$('parkMotion').disabled=$('parkWeather').disabled=$('parkEvent').disabled=!park;
 $('parkEnvironmentStatus').textContent=park?parkEnvironmentText(parkState(count,trial?demoParkTrial:null)):'';
 $('parkEffectStatus').textContent=park?parkEffectStatus(parkState(count,trial?demoParkTrial:null)):'';
 $('demoFarmWrap').hidden=key!=='farm';$('demoFlowerWrap').hidden=$('flowerSampler').hidden=key!=='flowers';if(key==='flowers'){if(!$('sampleSpecies').options.length)initFlowerSampler();$('demoFlowerClimateStatus').textContent=flowerEnvironmentStatus(demoFlowers,$('demoFlowerDay').value,flowerClimate(count,$('demoFlowerSeason').value,$('demoFlowerWeather').value,$('demoFlowerQuality').value),$('demoFlowerLifeMode').value);$('demoFlowerStatus').textContent=flowerProgress(demoFlowers)+' ／ '+flowerSummary(demoFlowers)+' ／ '+flowerLongGoal(demoFlowers);$('demoFlowerRescueStatus').textContent=flowerBalanceText(flowerRescuePlan(demoFlowers,DEFAULT_R,$('demoFlowerRescueMode').value,$('demoFlowerRescueThreshold').value));$('demoFlowerInventory').textContent=demoLevels?'設備と花色は表示見本です。獲得すると育成中の状態に戻ります。':flowerDecorText(demoFlowers)+' ／ '+flowerFacilityText(demoFlowers)+' ／ '+flowerColorText(demoFlowers);$('demoFlowerExpand').disabled=$('demoFlowerManageMode').value!=='choose'||!flowerCanExpand(demoFlowers,FLOWER_FACILITIES.find(f=>f.id===$('demoFlowerFacility').value));}if(key==='farm'){farmZoneOptions($('demoFarmZone'),demoFarm);$('demoFarmClimateStatus').textContent=farmClimateText(farmClimate(count,$('demoFarmSeason').value,$('demoFarmWeather').value,$('demoFarmQuality').value))+' ／ '+farmZoneText(demoFarm,DEFAULT_R,$('demoFarmZone').value);$('demoFarmProduction').textContent=farmProductionText(demoFarm);$('demoFarmStatus').textContent=farmProgress(demoFarm)+' ／ '+farmSummary(demoFarm)+' ／ '+farmNextGoal(demoFarm);$('demoFarmResources').textContent=farmResourceText(demoFarm)+' ／ '+farmFacilityText(demoFarm);$('demoFarmRescueStatus').textContent=farmBalanceText(farmRescuePlan(demoFarm,DEFAULT_R,$('demoFarmZone').value,$('demoFarmRescueMode').value,$('demoFarmRescueThreshold').value));$('demoFarmExpand').disabled=$('demoFarmManageMode').value!=='choose'||!farmCanExpand(demoFarm,FARM_FACILITIES.find(f=>f.id===$('demoFarmFacility').value))}if(key==='town'){townDistrictOptions($('demoTownDistrict'),demoTown);$('demoTownStatus').textContent=townProgress(demoTown)+' ／ '+townGoal(demoTown)+' ／ '+townRescueText(townRescuePlan(demoTown,DEFAULT_R,$('demoTownDistrict').value,$('demoTownRescueMode').value,$('demoTownRescueThreshold').value));$('demoTownDistrictStatus').textContent=townDistrictSummary(demoTown)+' ／ '+townDistrictFocusText(demoTown,$('demoTownDistrict').value)}if(ds.dataset.theme!==key){ds.replaceChildren(new Option('自動巡回',''),...areas.map(a=>new Option(a.name,a.background)));ds.dataset.theme=key;ds.value=demoHabitatKey;}$('demoVol').textContent=value;$('demoStatus').textContent=(running?'進行中：':'停止中：')+stateText[state]+' ／ '+(state==='quiet'?'通常進行':state==='mid'?'減速':over<2?'突発音を許容':'進行停止')+' ／ 発見 '+count+'（模擬）';renderProjection($('demoPreview'),{theme:key,habitatSample:!!demoHabitatKey,safariStyle:$('demoSafariStyle').value,parkPreview:park?parkState(count,trial?demoParkTrial:null):null,parkMotion:$('parkMotion').value,parkPaused:!running,flowerLevels:key==='flowers'?demoLevels||flowerLevels(demoFlowers):null,flowerEnv:key==='flowers'?flowerClimate(count,$('demoFlowerSeason').value,$('demoFlowerWeather').value,$('demoFlowerQuality').value):null,flowerLifeMode:$('demoFlowerLifeMode').value,flowerPaused:!running,farmArtStyle:$('demoFarmArtStyle').value,farmLevels:key==='farm'?farmEconomySnapshot(demoFarm):null,farmEnv:key==='farm'?farmClimate(count,$('demoFarmSeason').value,$('demoFarmWeather').value,$('demoFarmQuality').value):null,farmZone:key==='farm'?$('demoFarmZone').value:'auto',farmLifeMode:$('demoFarmLifeMode').value,farmPaused:!running,townArtStyle:$('demoTownArtStyle').value,townEnv:key==='town'?townClimate(count,$('demoTownSeason').value,$('demoTownWeather').value,$('demoTownQuality').value):null,townDistrict:key==='town'?$('demoTownDistrict').value:'auto',townLifeMode:key==='town'?$('demoTownLife').value:'off',iceDay:key==='ice'?$('demoIceDay').value:null,iceSeason:key==='ice'?iceSeasonFor(hab,count,$('demoIceSeason').value):null,habitatKey:hab?.background||null,title:T[key][0],activity:'個人学習・デモ',goal:'自分のペースで取り組もう',tasks:'問題を読む\n考えを書く\n見直しをする',off:false,remaining:Math.ceil(remaining),status:running?'デモ中':'デモ停止',state,volume:value,manual:true,objects:park?[]:key==='forest'?objects.filter(o=>forestDemoCandidates(forestAreaFor(count,true)).some(a=>a.id===o.id)).map(o=>{const stage=o.sampleStep?FOREST_LIFECYCLES[o.id].steps.find(step=>step.key===o.sampleStep):forestLifeDemo(o.id,['sample-parent','sample-herd'].includes(o.serial)?'grown':$('demoLife').value);return stage?{...o,lifeStage:stage.key,lifeLabel:stage.label}:o}):hab&&key==='safari'&&$('demoSafariStyle').value==='lineage'?safariFamilySample(objects,hab,discovery?.serial):hab?iceDemoResidents(key,insectDemoResidents(key,habitatResidents(key,{total:count,objects,seen:[...new Set(objects.map(o=>o.id))]},hab,discovery?.serial),$('demoInsectLife').value),$('demoIceFamily').value):key==='town'?townResidents(demoTown):key==='farm'?farmResidents(demoFarm):key==='flowers'?flowerResidents(demoFlowers).map(o=>demoLevels?{...o,flowerColor:Number($('demoFlowerColor').value)}:o):objects,forestAreaKey:key==='forest'?forestAreaFor(count,true).key:null,forestEnv:key==='forest'?{lightDance:demoRiver,quality:$('demoForestQuality').value,day:$('demoDay').value,season:$('demoSeason').value,weather:$('demoWeather').value,level:Number($('demoLevel').value)}:null,forestLimit:12,forestAlert:key==='forest'||hab?forestAlert(true,running,state,over,2):'none',total:count,seen:trial?demoParkTrial.seen.length:key==='flowers'?demoFlowers.seen.length:key==='farm'?demoFarm.seen.length:key==='town'?demoTown.seen.length:new Set(objects.map(o=>o.id)).size,participants:fake.length,progress:Math.min(1,progress/5),discovery,layout:$('demoLayout').value,gauge:'exact',motion:key==='town'?$('demoTownMotion').value:'natural',effect:'normal',daylight:key==='aquarium'?$('demoTankDay').value:key==='town'?$('demoTownDay').value:key==='farm'?$('demoFarmDay').value:key==='flowers'?$('demoFlowerDay').value:'day',noticeMode:'color',showClock:true,showCount:true,showSound:true,showDiscovery:true,message:msg})};
 const reveal=()=>{demoLevels=null;const key=select.value;if(key==='park'&&$('parkStyle').value==='trial'){if(!demoParkTrial)demoParkTrial=parkTrialWorld();const {item,fresh,level,improved,developed}=parkTrialAward(demoParkTrial,DEFAULT_R,Math.random,$('parkTrialManage').value,$('parkTrialRescue').value,$('parkTrialThreshold').value);count=demoParkTrial.total;discovery={text:item.name+(fresh?' を建設！':improved?' をLv.'+level+'に改良！':' の建設記録を追加')+(developed?' ／ '+developed:''),serial:'park-trial-'+item.id,until:performance.now()+3500};render();return}const list=key==='class'?fake.filter(a=>!objects.some(o=>o.id===a.id)):items(key);if(!list.length)return;const area=key==='forest'?forestAreaFor(count,true):null,forestList=area?forestDemoCandidates(area):null,hab=habitatAreas(key).find(a=>a.background===demoHabitatKey)||routeHabitat(key,count),habList=habitatCandidates(key,key==='ice'?iceDrawArea(hab,$('demoIceDay').value):hab);const sample=habList[count%habList.length],extra=sample&&HABITAT_EXTRAS.has(sample.id)?sample:null;const a=key==='flowers'?flowerRescueDraw(demoFlowers,DEFAULT_R,Math.random,$('demoFlowerRescueMode').value,$('demoFlowerRescueThreshold').value):key==='farm'?farmRescueDraw(demoFarm,DEFAULT_R,Math.random,$('demoFarmZone').value,$('demoFarmRescueMode').value,$('demoFarmRescueThreshold').value):key==='town'?townRescueDraw(demoTown,DEFAULT_R,Math.random,$('demoTownDistrict').value,$('demoTownRescueMode').value,$('demoTownRescueThreshold').value):key==='class'?list[0]:forestList?.length?forestList[(count-area.unlock)%forestList.length]:extra?habList.find(x=>habitatSection(x.id)==='生き物'):sample||list[count%list.length],i=count++,o={...a,img:'',x:12+i%7*12.5,y:46+Math.floor(i/7)%3*17,serial:'demo-'+i};if(extra)objects.push({...extra,serial:'demo-extra-'+i});objects.push(o);while(objects.length>28)objects.shift();let townText='';if(key==='flowers'){const plan=flowerRescuePlan(demoFlowers,DEFAULT_R,$('demoFlowerRescueMode').value,$('demoFlowerRescueThreshold').value),before=flowerBeforeAward(demoFlowers);flowerEnsure(demoFlowers);const fresh=!demoFlowers.seen.includes(a.id);if(fresh)demoFlowers.seen.push(a.id);demoFlowers.total=count;const events=flowerAward(demoFlowers,a.id,{fresh,speed:$('demoFlowerRate').value});events.push(...flowerDecorRecord(demoFlowers,before,{mode:$('demoFlowerManageMode').value}));flowerRescueRecord(demoFlowers,plan,a.id,{fresh});townText=events.length?' ／ '+events.join('・'):' の庭園記録を追加'}if(key==='farm'){const plan=farmRescuePlan(demoFarm,DEFAULT_R,$('demoFarmZone').value,$('demoFarmRescueMode').value,$('demoFarmRescueThreshold').value),before=farmBeforeAward(demoFarm);farmEnsure(demoFarm);const fresh=!demoFarm.seen.includes(a.id);if(fresh)demoFarm.seen.push(a.id);demoFarm.total=count;const events=farmAward(demoFarm,a.id,{fresh,speed:$('demoFarmRate').value});events.push(...farmEconomyRecord(demoFarm,before,{mode:$('demoFarmManageMode').value}));farmRescueRecord(demoFarm,plan,a.id,{fresh});townText=events.length?' ／ '+events.join('・'):' の農場記録を追加'}if(key==='town'){const plan=townRescuePlan(demoTown,DEFAULT_R,$('demoTownDistrict').value,$('demoTownRescueMode').value,$('demoTownRescueThreshold').value),prior=townUpgradeCount(demoTown,a.id);const fresh=!demoTown.seen.includes(a.id);if(fresh)demoTown.seen.push(a.id);demoTown.total=count;demoTown.objects=objects.slice();const lv=townRecord(demoTown,a.id,{fresh});townRescueRecord(demoTown,plan,{productive:fresh||townUpgradeCount(demoTown,a.id)>prior});townText=fresh?' を建設！':lv?' を Lv.'+lv+' に改良！':' の建設記録を追加'}discovery={text:key==='class'?(count===fake.length?'全員集合！':'仲間が登場！'):a.name+(['town','farm','flowers'].includes(key)?townText:' · '+rarityName(a))+(extra?' ／ '+extra.name:''),serial:key==='flowers'?'flower-resident-'+a.id:key==='farm'?'farm-resident-'+a.id:o.serial,until:performance.now()+3500};render()};
 let demoLevels=null;
 const reset=()=>{demoRiver=false;$('demoObserve').checked=false;demoLevels=null;running=false;remaining=60;progress=0;objects=[];discovery=null;msg=null;count=0;over=0;demoHabitatKey='';demoTown=makeWorld();demoFarm=makeWorld();demoFlowers=makeWorld();demoParkTrial=null;$('demoFarmZone').value='auto';$('demoTownDistrict').value='auto';$('demoHabitat').value='';$('demoStart').textContent='デモを開始';render()};$('demoStart').onclick=()=>{if(remaining<=0)reset();running=!running;last=performance.now();$('demoStart').textContent=running?'一時停止':'再開';render()};$('demoReset').onclick=reset;select.onchange=reset;$('demoHabitatShow').onclick=()=>{const key=select.value,selected=$('demoHabitat').value;reset();demoHabitatKey=selected;$('demoHabitat').value=selected;const area=habitatAreas(key).find(a=>a.background===selected);if(area){count=HABITAT_UNLOCKS[key][habitatAreas(key).indexOf(area)];objects=habitatCandidates(key,area).map((a,i)=>({...a,img:'',x:12+i%6*15,y:65,serial:'demo-habitat-'+a.id}))}render()};const areaSelect=$('demoArea');for(const a of FOREST_AREAS)areaSelect.add(new Option(a.name,a.key));$('demoAreaShow').onclick=()=>{if(select.value!=='forest')return;reset();const a=FOREST_AREAS.find(x=>x.key===areaSelect.value)||FOREST_AREAS[0];count=a.unlock;const candidates=forestDemoCandidates(a);objects=candidates.slice(0,12).map((x,i)=>({...x,img:'',x:12+i%7*12.5,y:46+Math.floor(i/7)%3*17,serial:'area-'+a.key+'-'+i}));render()};$('demoLayout').onchange=render;$('demoInsectLife').onchange=render;$('demoIceSeason').onchange=render;$('demoIceFamily').onchange=render;$('demoSafariStyle').onchange=render;$('demoTankDay').onchange=render;$('demoIceDay').onchange=()=>{if(discovery&&objects.find(o=>o.serial===discovery.serial)?.id==='ice-7')discovery=null;render()};for(const id of ['demoForestQuality','demoSeason','demoLevel','demoDay','demoWeather','demoLife'])$(id).onchange=render;$('demoVolume').oninput=render;$('demoQuiet').onclick=()=>{$('demoVolume').value=15;over=0;render()};$('demoLoud').onclick=()=>{$('demoVolume').value=85;render()};$('demoAward').onclick=reveal;$('demoFlowerRate').onchange=render;for(const id of ['demoFlowerSeason','demoFlowerWeather','demoFlowerQuality','demoFlowerLifeMode','demoFlowerDay','demoFlowerRescueMode','demoFlowerRescueThreshold'])$(id).onchange=render;$('demoFlowerManageMode').onchange=render;$('demoFlowerFacility').onchange=render;$('demoFlowerExpand').onclick=()=>{if(select.value==='flowers'&&$('demoFlowerManageMode').value==='choose'){demoLevels=null;flowerExpand(demoFlowers,$('demoFlowerFacility').value);render()}};$('demoFlowerCycle').onclick=()=>{if(select.value==='flowers')for(let i=0;i<4;i++)reveal()};$('demoFlowerShow').onclick=()=>{if(select.value!=='flowers')return;reset();demoLevels=Object.fromEntries(FLOWER_FACILITIES.map(f=>[f.id,Number($('demoFlowerDecor').value)]));count=24;demoFlowers={total:count,seen:items('flowers').map(a=>a.id),objects:[],flowerLife:{}};const stage=$('demoFlowerStage').value;
  const mixed=[0,2,4,8,12,8,2];
  for(const x of items('flowers').filter(a=>flowerLiving(a.id))){
   const units=stage==='mixed'?mixed[flowerIndex(x.id)-1]:Number(stage);
   demoFlowers.flowerLife[x.id]={units,blooms:0,seeds:0};
  }
  render()};$('demoFarmRate').onchange=render;for(const id of ['demoFarmSeason','demoFarmWeather','demoFarmQuality','demoFarmZone','demoFarmArtStyle','demoFarmLifeMode','demoFarmDay','demoFarmRescueMode','demoFarmRescueThreshold'])$(id).onchange=render;$('demoFarmManageMode').onchange=render;$('demoFarmFacility').onchange=render;$('demoFarmExpand').onclick=()=>{if(select.value==='farm'&&$('demoFarmManageMode').value==='choose'){farmExpand(demoFarm,$('demoFarmFacility').value);render()}};$('demoFarmCycle').onclick=()=>{
  if(select.value==='farm')for(let i=0;i<FARM_PRODUCT_INTERVAL;i++)reveal();
 };
 $('demoFarmShow').onclick=()=>{
  if(select.value!=='farm')return;
  reset();
  demoFarm=farmDemoWorld(Number($('demoFarmStage').value),Number($('demoFarmLevel').value));
  count=demoFarm.total;
  render();
 };
 for(const id of ['demoTownLife','demoTownMotion','demoTownDay','demoTownDistrict','demoTownSeason','demoTownWeather','demoTownQuality','demoTownArtStyle'])$(id).onchange=render;$('demoTownShow').onclick=()=>{if(select.value!=='town')return;reset();const level=Number($('demoTownLevel').value);const seen=items('town').map(a=>a.id);count=24;demoTown={total:count,seen,objects:items('town').map((a,i)=>({...a,serial:'demo-town-'+i})),townBuild:Object.fromEntries(seen.slice(0,8).map(id=>[id,level===3?5:level===2?2:0]))};objects=demoTown.objects.slice();render()};$('demoMessage').onclick=()=>{msg=msg?null:{text:'終わった人は、もう一度見直しをしましょう。',strong:true};render()};setInterval(()=>{const now=performance.now(),dt=Math.min(.3,(now-last)/1000);last=now;if(discovery&&now>=discovery.until)discovery=null;if(running){remaining=Math.max(0,remaining-dt);const value=+$('demoVolume').value;over=value>60?over+dt:0;if(select.value!=='forest'||!$('demoObserve').checked)progress+=dt*(value<=30?1:value<=60?.5:over<2?1:0);if(progress>=5){progress=0;reveal()}if(remaining<=0){running=false;$('demoStart').textContent='もう一度開始'}}render()},150);
 const demoParams=new URLSearchParams(location.search);
 const demoTheme=demoParams.get('theme');
 for(const id of ['demoFlowerStage','demoFlowerColor','demoFlowerDecor'])$(id).onchange=()=>$('demoFlowerShow').click();
 const showPark=n=>{
  $('parkStyle').value='art';
  reset();
  $('parkCount').value=String(n);
  count=n;
  objects=items('park').slice(0,n).map((a,i)=>({...a,x:12+i%7*12.5,y:46+Math.floor(i/7)*17,serial:'demo-'+i}));
  render();
 };
 bindParkPreview(render,showPark);
 bindParkBook(()=>demoParkTrial);
 bindParkTheater(()=>{
  if(running)$('demoStart').click();
  return parkState(count,$('parkStyle').value==='trial'?demoParkTrial:null);
 });
 $('parkStyle').onchange=()=>{if(select.value==='park'&&($('parkStyle').value==='trial'||demoParkTrial))reset();else render()};
 $('parkTrialManage').onchange=$('parkTrialAmenity').onchange=$('parkTrialRescue').onchange=$('parkTrialThreshold').onchange=render;$('parkTrialBalance').ontoggle=render;
 $('parkTrialImprove').onclick=()=>{if(select.value!=='park'||$('parkStyle').value!=='trial'||$('parkTrialManage').value!=='choose'||!demoParkTrial)return;const result=parkTrialImprove(demoParkTrial,$('parkTrialAmenity').value);if(result){discovery={text:result,serial:'',until:performance.now()+3500};render()}};
 $('parkTrialStep').onclick=()=>{if(select.value==='park'&&$('parkStyle').value==='trial')reveal()};
 $('parkTrialBatch').onclick=()=>{if(select.value==='park'&&$('parkStyle').value==='trial')for(let i=0;i<10;i++)reveal()};
 const showForestSample=(family,stage='young',day='day')=>{
  if(select.value!=='forest')return;
  reset();
  const area=FOREST_AREAS.find(a=>a.key===(family?'deep-green':'stream'));
  areaSelect.value=area.key;count=area.unlock;
  $('demoLife').value=family&&['young','transition','grown'].includes(stage)?stage:'grown';
  $('demoDay').value=day==='night'?'night':'day';
  const animal=items('forest').find(a=>a.id===(family?'forest-16':'forest-26'));
  objects=family?[{...animal,serial:'sample-parent',x:44,y:64},{...animal,serial:'sample-child',x:56,y:66}]
                :[{...animal,serial:'sample-crab',x:52,y:85}];
  render();
 };
 const showRiver=(day='night')=>{
  if(select.value!=='forest')return;
  reset();demoRiver=true;$('demoObserve').checked=true;
  areaSelect.value='stream';count=FOREST_AREAS.find(a=>a.key==='stream').unlock;
  $('demoSeason').value='summer';$('demoDay').value=day;$('demoLife').value='grown';
  objects=[31,32,26].map((i,j)=>({...items('forest')[i],serial:'river-'+i,x:32+j*10,y:85}));
  render();
 };
 const showFrogs=()=>{
  if(select.value!=='forest')return;
  reset();$('demoObserve').checked=true;areaSelect.value='stream';
  count=FOREST_AREAS.find(a=>a.key==='stream').unlock;
  $('demoSeason').value='summer';$('demoDay').value='day';$('demoLife').value='legs';
  const frog=items('forest').find(a=>a.id==='forest-23');
  objects=['froglet','tadpole',null,'grown'].map((sampleStep,i)=>({...frog,serial:'sample-frog-'+i,x:[15,46,62,88][i],y:78,sampleStep}));
  render();
 };
 $('demoFrogs').onclick=showFrogs;
 $('demoFirefly').onclick=()=>showRiver();
 $('demoPatrol').onclick=()=>showRiver('day');
 const showGround=(key,stage=null)=>{
  if(select.value!=='forest')return;
  reset();$('demoObserve').checked=true;areaSelect.value=key==='deer'?'deep-green':'beginning';
  count=FOREST_AREAS.find(a=>a.key===areaSelect.value).unlock;
  $('demoDay').value='day';
  $('demoLife').value=stage==='young'||(key!=='hare'&&stage!=='grown')?'young':'grown';
  const animal=items('forest').find(a=>a.id===FOREST_GROUND[key].id);
  objects=key==='deer'?[{...animal,serial:'sample-parent',x:34,y:64},
    {...animal,serial:'sample-child',x:50,y:69},{...animal,serial:'sample-herd',x:68,y:61}]
    :key==='fox'?[{...animal,serial:'sample-parent',x:46,y:66},
    {...animal,serial:'sample-child',parentSerial:'sample-parent',x:59,y:69}]
    :[{...animal,serial:'sample-hare',x:54,y:69}];
  render();
 };
 $('demoDeer').onclick=()=>showGround('deer');
 $('demoHare').onclick=()=>showGround('hare');
 $('demoFox').onclick=()=>showGround('fox');
 const showGrove=(spirits,only=0)=>{
  if(select.value!=='forest')return;
  reset();$('demoObserve').checked=true;areaSelect.value=spirits?'secret':'deep-green';
  count=FOREST_AREAS.find(a=>a.key===areaSelect.value).unlock;
  $('demoDay').value='night';$('demoSeason').value='spring';$('demoLife').value=spirits?'grown':'young';
  const sample=(id,x,y,serial='sample-'+id)=>({...items('forest').find(a=>a.id==='forest-'+id),x,y,serial});
  objects=spirits?[sample(43,18,73),sample(44,41,66),sample(45,60,51),sample(46,79,79)]:
   [sample(21,24,54),sample(19,35,45),sample(6,54,82,'sample-parent'),
    {...sample(6,40,85,'sample-child'),parentSerial:'sample-parent'}];
  if(spirits){
   if(only)objects=[{...sample(only,50,only===45?54:67),spiritSolo:true}];
   const layer=$('demoPreview').querySelector('.objects');
   if(layer)layer.dataset.key='';
  }
  render();
 };
 $('demoGrove').onclick=()=>showGrove(false);
 $('demoSpirits').onclick=()=>showGrove(true);
 for(const b of document.querySelectorAll('[data-spirit-demo]'))b.onclick=()=>showGrove(true,Number(b.dataset.spiritDemo));
 $('demoDipper').onclick=()=>showAction(FOREST_ACTIONS.dipper);
 const showBrook=()=>{
  if(select.value!=='forest')return;
  reset();$('demoObserve').checked=true;areaSelect.value='stream';
  count=FOREST_AREAS.find(t=>t.key==='stream').unlock;
  $('demoDay').value='day';$('demoLife').value='grown';
  objects=[28,30].map((id,i)=>({...items('forest').find(a=>a.id==='forest-'+id),serial:'brook-'+id,x:38+i*33,y:68}));
  render();
 };
 $('demoBrook').onclick=showBrook;
 $('demoBark').onclick=()=>showAction(FOREST_ACTIONS.nuthatch);
 const showAction=a=>{
  if(select.value!=='forest')return;
  reset();$('demoObserve').checked=true;areaSelect.value=a.area;count=FOREST_AREAS.find(t=>t.key===a.area).unlock;
  $('demoDay').value=[FOREST_ACTIONS.owl,FOREST_ACTIONS.glider].includes(a)?'night':'day';
  if(a===FOREST_ACTIONS.momonga)$('demoDay').value='night';
  if(a===FOREST_ACTIONS.tit)$('demoSeason').value='spring';
  if(a===FOREST_ACTIONS.lizard){$('demoSeason').value='summer';$('demoWeather').value='sun'}
  if(a===FOREST_ACTIONS.dormouse)$('demoSeason').value='winter';
  $('demoLife').value='grown';
  objects=[{...items('forest').find(o=>o.id===a.id),serial:'sample-'+a.id,x:50,y:65}];
  render();
 };
 const showPair=sky=>{
  showAction(sky?FOREST_ACTIONS.tit:FOREST_ACTIONS.badger);
  $('demoDay').value=sky?'dusk':'day';
  $('demoSeason').value=sky?'autumn':'winter';
  const id=sky?'forest-36':'forest-20';
  objects.push({...items('forest').find(o=>o.id===id),serial:'sample-'+id,x:40,y:62});
  render();
 };
 const showClearing=()=>{
  showAction(FOREST_ACTIONS.lizard);
  for(const {id} of [FOREST_ACTIONS.tanuki,FOREST_ACTIONS.pheasant])
   objects.push({...items('forest').find(o=>o.id===id),serial:'sample-'+id,x:40,y:62});
  render();
 };
 const skySets={woodland:['copper','marten'],seedlings:['nutcracker','bluetail'],soaring:['eagle','hawk']};
 skySets.skywatch=Object.values(skySets).flat();
 function showSkySet(keys){
  if(select.value!=='forest')return;
  const [first,...others]=keys;
  showAction(FOREST_ACTIONS[first]);
  for(const key of others){
   const {id,home:[x,y]}=FOREST_ACTIONS[key];
   objects.push({...items('forest').find(o=>o.id===id),serial:'sample-'+id,x,y});
  }
  render();
 }
 for(const [key,keys] of Object.entries(skySets))$('demo-'+key).onclick=()=>showSkySet(keys);
 const showSongbirds=()=>{
  showAction(FOREST_ACTIONS.shrike);
  const {id}=FOREST_ACTIONS.bunting;
  objects.push({...items('forest').find(o=>o.id===id),serial:'sample-'+id,x:82,y:40});
  render();
 };
 $('demoSongbirds').onclick=showSongbirds;
 $('demoClearing').onclick=showClearing;
 for(const key of ['serow','newt','tit','flycatcher','crested'])$('demo-'+key).onclick=()=>showAction(FOREST_ACTIONS[key]);
 $('demoLark').onclick=()=>showAction(FOREST_ACTIONS.lark);
 $('demoTwilight').onclick=()=>showPair(true);
 $('demoWinterFloor').onclick=()=>showPair(false);
 $('demoSquirrel').onclick=()=>showAction(FOREST_ACTIONS.squirrel);
 $('demoOwl').onclick=()=>showAction(FOREST_ACTIONS.owl);
 $('demoKing').onclick=()=>showAction(FOREST_ACTIONS.kingfisher);
 $('demoFamily').onclick=()=>showForestSample(true);
 $('demoStone').onclick=()=>showForestSample(false);
 if(demoTheme==='forest'){
  select.value='forest';$('demoLayout').value='theater';
  const area=demoParams.get('area');
  $('demoArea').value=FOREST_AREAS.some(a=>a.key===area)?area:'beginning';
  const focus=demoParams.get('focus');
  if(Object.hasOwn(skySets,focus))showSkySet(skySets[focus]);
  else if(focus==='songbirds')showSongbirds();
  else if(focus==='clearing')showClearing();
  else if(['twilight','winterfloor'].includes(focus))showPair(focus==='twilight');
  else if(focus==='brook')showBrook();
  else if(/^spirit-4[3-6]$/.test(focus))showGrove(true,Number(focus.slice(7)));
  else if(['canopy','spirits'].includes(focus))showGrove(focus==='spirits');
  else if(focus==='firefly'||focus==='dragonfly')showRiver(focus==='firefly'?'night':'day');
  else if(focus==='frogs')showFrogs();
  else if(Object.hasOwn(FOREST_GROUND,focus)){
   const season=demoParams.get('season');
   if(FOREST_SEASONS.includes(season))$('demoSeason').value=season;
   showGround(focus,demoParams.get('life'));
  }
  else if(Object.hasOwn(FOREST_ACTIONS,focus))showAction(FOREST_ACTIONS[focus]);
  else if(['family','stone'].includes(focus))showForestSample(focus==='family',demoParams.get('life')||'young',demoParams.get('time'));
  else if(['weather','season','time'].some(key=>demoParams.has(key))){
   for(const [id,k] of [['demoWeather','weather'],['demoSeason','season'],['demoDay','time']]){
    const value=demoParams.get(k);
    if([...$(id).options].some(o=>o.value===value))$(id).value=value;
   }
   if($('demoWeather').value==='snow')$('demoSeason').value='winter';
   const quality=demoParams.get('quality');
   if(['light','standard','still'].includes(quality))$('demoForestQuality').value=quality;
   $('demoAreaShow').click();
   $('demoObserve').checked=true;
   $('demoStart').click();
  }else $('demoAreaShow').click();
 }else if(demoTheme==='insects'||demoTheme==='ice'){
  select.value=demoTheme;$('demoLayout').value='theater';reset();
  const areas=habitatAreas(demoTheme);
  const choice=(id,key,fallback)=>{
   const value=demoParams.get(key);
   $(id).value=Array.from($(id).options).some(o=>o.value===value)?value:fallback;
  };
  if(demoTheme==='ice'){
   choice('demoIceDay','time','day');
   choice('demoIceFamily','family','adult');
  }else choice('demoInsectLife','stage','adult');
  $('demoHabitat').value=(areas.find(a=>a.background===demoParams.get('area'))||areas[0]).background;
  $('demoHabitatShow').click();
 }else if(demoTheme==='aquarium'){
  select.value='aquarium';$('demoLayout').value='theater';reset();
  const time=demoParams.get('time');
  $('demoTankDay').value=['dusk','night'].includes(time)?time:'day';
  $('demoHabitat').value=demoParams.get('area')==='offshore'?'offshore':'coast';
  $('demoHabitatShow').click();
 }else if(demoTheme==='safari'){
  select.value='safari';$('demoLayout').value='theater';
  const familySample=demoParams.get('focus')==='lineage';
  $('demoSafariStyle').value=familySample?'lineage':'pair';reset();
  const area=demoParams.get('area');
  $('demoHabitat').value=SAFARI_AREAS.some(a=>a.background===area)?area:'savanna';
  $('demoHabitatShow').click();
  if(familySample){$('demoObserve').checked=true;$('demoStart').click()}
 }else if(demoTheme==='park'){
  select.value='park';$('demoLayout').value='theater';
  const time=demoParams.get('time');
  $('parkGrade').value=['2','3'].includes(demoParams.get('level'))?demoParams.get('level'):'1';
  $('parkTime').value=Object.hasOwn(PARK_LIGHT,time)?time:'lake';
  const weather=demoParams.get('weather'),event=demoParams.get('event');
  $('parkWeather').value=weather==='auto'||Object.hasOwn(PARK_WEATHERS,weather)?weather:'sun';
  $('parkEvent').value=event==='auto'||Object.hasOwn(PARK_EVENTS,event)?event:'off';
  const rescue=demoParams.get('rescue');$('parkTrialRescue').value=['fixed','ramp'].includes(rescue)?rescue:'off';
  if(demoParams.get('mode')==='trial'){$('parkStyle').value='trial';$('parkBook').open=demoParams.get('album')==='1';reset()}else showPark(9);
  if(demoParams.get('look')==='1')$('parkLook').click();
 }else if(demoTheme==='flowers'){
  select.value='flowers';$('demoLayout').value='theater';
  const season=demoParams.get('season');
  $('demoFlowerSeason').value=Object.hasOwn(FLOWER_SEASONS,season)?season:'spring';
  $('demoFlowerWeather').value=season==='winter'?'snow':'sun';
  $('demoFlowerDecor').value='2';
  const sample=demoParams.get('stage');
  if(sample==='mixed'||FLOWER_STAGES.includes(sample)){
   $('demoFlowerStage').value=sample==='mixed'?'mixed':['0','2','4','8','12'][FLOWER_STAGES.indexOf(sample)];
  }
  $('demoFlowerShow').click();
 }else if(demoTheme==='farm'){
  select.value='farm';$('demoLayout').value='theater';$('demoFarmArtStyle').value='painted';$('demoFarmStage').value='12';$('demoFarmLevel').value='2';
  const season=demoParams.get('season');
  if(Object.hasOwn(FARM_SEASONS,season)){
   $('demoFarmSeason').value=season;
   $('demoFarmWeather').value=season==='winter'?'snow':'sun';
  }
  $('demoFarmShow').click();
 }else if(demoTheme==='town'){
  select.value='town';$('demoLayout').value='theater';if(demoParams.get('level')==='3')$('demoTownLevel').value='3';$('demoTownArtStyle').value='painted';if(['rain','snow','sun','cloud'].includes(demoParams.get('weather')))$('demoTownWeather').value=demoParams.get('weather');$('demoTownDay').value=demoParams.get('time')==='night'?'night':'day';$('demoTownShow').click();
 }else render()}
const VIEW=new URLSearchParams(location.search).get('view');if(VIEW==='project')project();else if(VIEW==='guide'){$('app').hidden=true;$('guideRoot').hidden=false}else if(VIEW==='demo')demo();else teacher();


function updateFarmControls(){const key=run?.theme||$('theme').value,box=$('farmControls');box.hidden=key!=='farm'||(run?.off??$('gameOff').checked);if(box.hidden)return;const w=run?.world||($('mode').value==='continue'&&!$('testMode').checked?p?.worlds.farm:null)||makeWorld();$('farmProgress').textContent=farmProgress(w);$('farmLifeStatus').textContent=[farmSummary(w),farmProductionText(w)].filter(Boolean).join(' ／ ');$('farmGrowRate').disabled=$('farmManageMode').disabled=!writable;for(const id of ['farmArtStyle','farmDayMode','farmDayMinutes','farmSeason','farmWeather','farmQuality','farmZone','farmLifeMode'])$(id).disabled=!writable;farmZoneOptions($('farmZone'),w);$('farmDayLengthWrap').hidden=$('farmDayMode').value!=='game';$('farmClimateStatus').textContent=FOREST_DAY_LABEL[farmSessionDay(run)]+' ／ '+farmClimateText(farmSessionClimate(w,run))+' ／ '+farmZoneText(w,data.rarity,$('farmZone').value);if($('farmBalanceDetails').open){const plan=farmRescuePlan(w,data.rarity,$('farmZone').value,$('farmRescueMode').value,$('farmRescueThreshold').value);$('farmRescueMode').disabled=$('farmRescueThreshold').disabled=!writable;$('farmRescueStatus').textContent=farmBalanceText(plan);$('farmProbability').textContent=townProbabilityText(plan);$('farmBalanceWarning').textContent=farmBalanceWarning(w,data.rarity,plan)}$('farmResourceStatus').textContent=farmResourceText(w);$('farmFacilityStatus').textContent=farmFacilityText(w);$('farmExpand').disabled=!writable||!run||run.off||run.theme!=='farm'||$('farmManageMode').value!=='choose'||!farmCanExpand(w,FARM_FACILITIES.find(f=>f.id===$('farmFacilityChoice').value));$('farmFacilityChoice').disabled=!writable||$('farmManageMode').value!=='choose';}

function expandFarmFromTeacher(){if(!ready||!writable||!run||run.off||run.theme!=='farm'||$('farmManageMode').value!=='choose')return;const result=farmExpand(run.world,$('farmFacilityChoice').value);if(!result)return;run.discovery={text:result+(farmMilestones(run.world).expanded?' ／ '+farmEarnTitle(run.world,'expanded'):''),until:performance.now()+5000,serial:'',celebration:true};if(!run.test&&run.mode==='continue'){p.worlds.farm=structuredClone(run.world);persist(true)}draw(true)}

function updateFlowerControls(){const key=run?.theme||$('theme').value,box=$('flowerControls');box.hidden=key!=='flowers'||(run?.off??$('gameOff').checked);if(box.hidden)return;const w=run?.world||($('mode').value==='continue'&&!$('testMode').checked?p?.worlds.flowers:null)||makeWorld();$('flowerProgress').textContent=flowerProgress(w);$('flowerLifeStatus').textContent=flowerSummary(w);$('flowerGrowRate').disabled=$('flowerManageMode').disabled=!writable;for(const id of ['flowerSeason','flowerWeather','flowerQuality','flowerLifeMode'])$(id).disabled=!writable;$('flowerClimateStatus').textContent=flowerEnvironmentStatus(w,actualDay($('daylight').value),flowerClimate(w.total,$('flowerSeason').value,$('flowerWeather').value,$('flowerQuality').value),$('flowerLifeMode').value);$('flowerRescueMode').disabled=$('flowerRescueThreshold').disabled=!writable;if($('flowerBalanceDetails').open){const p=flowerRescuePlan(w,data.rarity,$('flowerRescueMode').value,$('flowerRescueThreshold').value);$('flowerRescueStatus').textContent=flowerBalanceText(p);$('flowerProbability').textContent=townProbabilityText(p);$('flowerBalanceWarning').textContent=flowerBalanceWarning(w,data.rarity,p)}$('flowerDecorStatus').textContent=flowerDecorText(w);$('flowerFacilityStatus').textContent=flowerFacilityText(w);$('flowerColorStatus').textContent=flowerColorText(w);$('flowerGoal').textContent=flowerLongGoal(w);$('flowerFacilityChoice').disabled=!writable||$('flowerManageMode').value!=='choose';$('flowerExpand').disabled=!writable||!run||run.off||run.theme!=='flowers'||$('flowerManageMode').value!=='choose'||!flowerCanExpand(w,FLOWER_FACILITIES.find(f=>f.id===$('flowerFacilityChoice').value));}

function expandFlowerFromTeacher(){if(!ready||!writable||!run||run.off||run.theme!=='flowers'||$('flowerManageMode').value!=='choose')return;const prior=flowerTitleIds(run.world),result=flowerExpand(run.world,$('flowerFacilityChoice').value);if(!result)return;const titles=flowerRecordTitles(run.world,prior);run.discovery={text:[result,...titles.map(t=>'称号「'+t+'」')].join(' ／ '),until:performance.now()+5000,serial:'',celebration:true};if(!run.test&&run.mode==='continue'){p.worlds.flowers=structuredClone(run.world);persist(true)}draw(true)}
