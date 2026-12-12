'use strict';
// Old worlds retain both their discovery count and stable identifiers.
const GROWTH_FAMILIES={
 observation:{themes:['forest','safari','insects','ice'],label:'観察した種類',unit:'種'},
 habitat:{themes:['aquarium','dino'],label:'飼育・環境の発見',unit:'回'},
 building:{themes:['town','park','kingdom','island','robot'],label:'整備した区画',unit:'区画'},
 cultivation:{themes:['farm','flowers'],label:'育成サイクル',unit:'回'},
 exploration:{themes:['dungeon','space','mine','deep'],label:'探索した区域',unit:'区域'},
 companions:{themes:['monster','mythical'],label:'仲間の種類',unit:'種'},
 collection:{themes:['box'],label:'そろったシリーズ',unit:'組'}
};
function themeGrowth(key,world){
 const entry=Object.entries(GROWTH_FAMILIES).find(([,g])=>g.themes.includes(key));if(!entry)return '';
 const [kind,config]=entry,total=world.total,found=new Set(world.seen);
 let score;
 switch(kind){
 case 'observation':if(key==='ice'||key==='insects'){const list=items(key);return '観察記録 '+list.filter(a=>found.has(a.id)).length+' / '+list.length+'枠'}score=key==='forest'?forestCount(world.seen):found.size;break;
 case 'habitat':score=total;break;
 case 'building':if(key==='town')return townProgress(world);score=Math.floor(total/5);break;
 case 'cultivation':if(key==='flowers')return flowerProgress(world);if(key==='farm')return farmProgress(world);score=Math.floor(total/4);break;
 case 'exploration':score=1+Math.floor(total/8);break;
 case 'companions':score=found.size;break;
 case 'collection':{
  const set=items(key);score=0;
  for(let i=0;i<set.length;i+=3)if(set.slice(i,i+3).every(a=>found.has(a.id)))score++;
  break;
 }
 }
 return config.label+' '+score+config.unit;
}

const TOWN_UNLOCKS=Object.freeze([0,0,0,5,5,12,12,12,24]);
const TOWN_SLOTS=Object.freeze([[13,69],[34,69],[56,69],[17,90],[38,90],[78,69],[80,90],[59,90],[50,44]]);
const TOWN_FILES=Object.freeze(['house','park','shop','school','hospital','office','station','museum','city']);
const TOWN_FACTS=Object.freeze(['生活する場所。','遊びや休息、緑のある場所。','品物やサービスを提供する場所。','子どもたちが学ぶ場所。','診療や治療を受ける場所。','仕事や事業の拠点となる建物。','鉄道に乗り降りする場所。','資料を収集し、保存・展示する施設。','ゲーム内の街の発展を表す特別な景観。']);
function townIndex(id){return /^town-[0-8]$/.test(id)?Number(id.slice(5)):-1}
function townArt(id,level=1,day='day',style='classic'){
 const i=townIndex(id);if(i<0)return '';
 const lv=i<8&&[2,3].includes(Number(level))?Number(level):1;
 const file=TOWN_FILES[i]+(lv===1?'':'-lv'+lv);
 if(style==='painted'&&day!=='night')return 'assets/town/painted/'+file+'.webp';
 return 'assets/town/'+file+(day==='night'?'-night':'')+'.svg';
}
function townKind(id){const i=townIndex(id);return i<0?'':i===8?'街の発展景観（ゲーム表現）':'施設・街区（模式イラスト）'}
function townCandidates(total){return TOWN_UNLOCKS.flatMap((n,i)=>total>=n?[i]:[])}
function townDraw(w,weights,rng=Math.random,focus='auto'){return habitatDraw({species:townDistrictCandidates(w,focus)},items('town'),weights,rng,w.seen)}
function townResidents(w){return items('town').flatMap((a,i)=>{if(!w.seen.includes(a.id))return [];const o=w.objects.findLast(x=>x.id===a.id);return [{...a,...o,serial:o?.serial||'town-resident-'+a.id,x:TOWN_SLOTS[i][0],y:TOWN_SLOTS[i][1],townLevel:townLevel(w,a.id)}]})}
function townProgress(w){const count=items('town').filter(a=>w.seen.includes(a.id)).length;return '整備施設 '+count+' / 9枠 ／ 改良完了 '+townMaxCount(w)+' / 8 ／ 建設記録 '+w.total+'回'}

// Upgrade counts are earned only after this feature is installed, never inferred
// from the capped recent-object list or from another world's catalog.
const TOWN_UPGRADE_MAX=5;
function townCanUpgrade(id){const i=townIndex(id);return i>=0&&i<8}
function validTownBuild(w){const b=w.townBuild;if(b===undefined)return true;
 if(!b||typeof b!=='object'||Array.isArray(b))return false;
 return Object.entries(b).every(([id,n])=>townCanUpgrade(id)&&w.seen.includes(id)&&Number.isSafeInteger(n)&&n>=0&&n<=TOWN_UPGRADE_MAX)
}
function townUpgradeCount(w,id){return townCanUpgrade(id)&&Number.isSafeInteger(w.townBuild?.[id])?Math.min(TOWN_UPGRADE_MAX,Math.max(0,w.townBuild[id])):0}
function townLevel(w,id){if(!w.seen.includes(id))return 0;const n=townUpgradeCount(w,id);return n>=5?3:n>=2?2:1}
function townMaxCount(w){return items('town').filter(a=>townCanUpgrade(a.id)&&townLevel(w,a.id)===3).length}
function townMilestones(w){return {developed:items('town').every(a=>w.seen.includes(a.id)),upgraded:townMaxCount(w)===8}}
function townRecord(w,id,{fresh=false,manual=false}={}){const before=townLevel(w,id);
 if(!fresh&&!manual&&townCanUpgrade(id)&&w.seen.includes(id)){
  const b=w.townBuild??={};b[id]=Math.min(TOWN_UPGRADE_MAX,townUpgradeCount(w,id)+1)
 }
 const after=townLevel(w,id);return !fresh&&after>before?after:0
}
function townUpgradeSummary(w){const found=items('town').filter(a=>townCanUpgrade(a.id)&&w.seen.includes(a.id));return found.length?found.map(a=>a.name+' Lv.'+townLevel(w,a.id)+(townLevel(w,a.id)<3?'（次の改良まで'+((townLevel(w,a.id)===1?2:5)-townUpgradeCount(w,a.id))+'回）':'')).join(' ／ '):'建設後、同じ施設の自動抽選で改良できます。'}
function townGoal(w){const m=townMilestones(w);return m.upgraded&&m.developed?'全施設・全改良達成！':m.developed?'街の完成！ 次は全8施設の改良を目指そう。':m.upgraded?'全8施設の改良完了！ 残りの施設を建設しよう。':'目標：9枠を集めて街を完成させよう。'}

// District status is derived from existing discovery and upgrade records.
const TOWN_DISTRICTS=Object.freeze([
 {key:'residential',name:'住宅・緑地地区',unlock:0,indices:[0,1],color:'#6da88a'},
 {key:'commercial',name:'商業・業務地区',unlock:0,indices:[2,5],color:'#d1a46c'},
 {key:'public',name:'公共施設地区',unlock:5,indices:[3,4,7],color:'#83a8c8'},
 {key:'transport',name:'交通・都市中心地区',unlock:12,indices:[6,8],color:'#a59bc8'}
]);
function townDistrictUnlocked(w,d){return w.total>=d.unlock}
function townDistrictFocus(w,key){return TOWN_DISTRICTS.find(d=>d.key===key&&townDistrictUnlocked(w,d))||null}
function townDistrictCandidates(w,key='auto'){
 const all=townCandidates(w.total),d=townDistrictFocus(w,key);
 if(!d)return all;
 const pending=all.filter(i=>d.indices.includes(i)&&(!w.seen.includes('town-'+i)||(i<8&&townLevel(w,'town-'+i)<3)));
 return pending.length?pending:all
}
function townDistrictProgress(w,d){
 const found=d.indices.filter(i=>w.seen.includes('town-'+i)).length;
 const upgrades=d.indices.filter(i=>i<8),max=upgrades.filter(i=>townLevel(w,'town-'+i)===3).length;
 return {key:d.key,name:d.name,unlock:d.unlock,open:townDistrictUnlocked(w,d),found,total:d.indices.length,max,upgradeTotal:upgrades.length,complete:found===d.indices.length,improved:found===d.indices.length&&max===upgrades.length}
}
function townDistricts(w){return TOWN_DISTRICTS.map(d=>townDistrictProgress(w,d))}
function townDistrictNew(before,w){const after=townDistricts(w);return after.flatMap((d,i)=>[...(!before[i].open&&d.open?[d.name+' 解放']:[]),...(!before[i].complete&&d.complete?[d.name+' 整備完了']:[]),...(!before[i].improved&&d.improved?[d.name+' 全改良完了']:[])])}
function townDistrictSummary(w){return townDistricts(w).map(d=>d.name+'：'+(!d.open?'あと'+Math.max(0,d.unlock-w.total)+'回で解放'+(d.found?'（建設済 '+d.found+'）':''):d.found+'/'+d.total+'枠・改良 '+d.max+'/'+d.upgradeTotal+(d.improved?' 完成・全改良済':d.complete?' 整備完了':''))).join(' ／ ')}
function townDistrictFocusText(w,key){const d=townDistrictFocus(w,key);if(!d)return '全地区を自動抽選します。';const all=townCandidates(w.total),pending=all.some(i=>d.indices.includes(i)&&(!w.seen.includes('town-'+i)||(i<8&&townLevel(w,'town-'+i)<3)));return d.name+(pending?'を優先整備中。':'：現在の候補は整備済みのため、全地区から抽選します。')}
function townDistrictOptions(select,w){for(const opt of select.options){const d=TOWN_DISTRICTS.find(x=>x.key===opt.value);opt.disabled=!!d&&!townDistrictUnlocked(w,d)}if(select.selectedOptions[0]?.disabled)select.value='auto'}
function townDistrictPlan(total,key,objects=[]){const w={total},focus=townDistrictFocus(w,key);return TOWN_DISTRICTS.flatMap(d=>d.indices.filter(i=>(townDistrictUnlocked(w,d)&&TOWN_UNLOCKS[i]<=total)||objects.some(o=>o.id==='town-'+i)).map(i=>({id:i,x:TOWN_SLOTS[i][0],y:TOWN_SLOTS[i][1],color:d.color,focused:d===focus})))}

// Exact next-draw distribution of habitatDraw, without making a draw or
// modifying discovery history. Rarity weights apply to eligible rarity groups.
function townDrawDistribution(w,weights,focus='auto'){
 const pool=townDistrictCandidates(w,focus).map(i=>items('town')[i]),kinds=[...new Set(pool.map(a=>a.rarity))];
 const sum=kinds.reduce((n,k)=>n+weights[k],0),result=pool.map(a=>({id:a.id,name:a.name,rarity:a.rarity,prob:0}));
 const distribute=(list,prob)=>{const fresh=list.filter(a=>!w.seen.includes(a.id)),eligible=fresh.length?fresh:list;for(const a of eligible)result.find(x=>x.id===a.id).prob=prob/eligible.length};
 if(sum===0)distribute(pool,1);else for(const k of kinds)distribute(pool.filter(a=>a.rarity===k),weights[k]/sum);
 return result
}
function townDrawDiagnostics(w,weights,focus='auto'){
 const current=townDrawDistribution(w,weights,focus);
 // At full unlock in all-district mode, a zero-weight group is unreachable
 // if any eligible group has positive weight. Completed targets are excluded.
 const missing=items('town').filter(a=>!w.seen.includes(a.id));
 const remaining=items('town').filter(a=>townCanUpgrade(a.id)&&townLevel(w,a.id)<3);
 const allKinds=[...new Set(items('town').map(a=>a.rarity))];
 const weighted=allKinds.some(k=>weights[k]>0);
 const blocked=weighted?missing.filter(a=>weights[a.rarity]===0).map(a=>a.name):[];
 const blockedUpgrades=weighted?remaining.filter(a=>weights[a.rarity]===0).map(a=>a.name):[];
 const next=TOWN_UNLOCKS.find(t=>t>w.total);
 return {current,blocked,blockedUpgrades,next:next===undefined?null:next-w.total}
}
function townProbabilityText(d){
 return d.current.map(a=>a.name+' '+(a.prob===0?'0':a.prob<.0001?'<0.01':(a.prob*100).toFixed(2).replace(/\.?0+$/,''))+'%').join(' ／ ')
}
function townBalanceWarning(d){
 const notes=[];
 if(d.blocked.length)notes.push('全地区自動のままでは解放後も抽選できない未発見枠：'+d.blocked.join('・'));
 if(d.blockedUpgrades.length)notes.push('全地区自動のままでは解放後も自動改良できない施設：'+d.blockedUpgrades.join('・'));
 return notes.length?notes.join(' ／ ')+'。レア設定や優先地区を確認してください。':'全地区自動の確率設定で、解放後の未発見・未改良枠に0%のレア度はありません。'
}

// Opt-in rescue: a world-local streak of automatic draws without construction
// or actual upgrade credit. Rescue never bypasses district/unlock eligibility.
function townRescueSettings(mode='off',threshold=20){
 const n=Number(threshold);return {mode:['fixed','ramp'].includes(mode)?mode:'off',threshold:Number.isFinite(n)?Math.max(5,Math.min(100,Math.round(n))):20}
}
function validTownRescue(w){return w.townRescue===undefined||(Number.isSafeInteger(w.townRescue)&&w.townRescue>=0&&w.townRescue<=100&&w.townRescue<=w.total)}
function townRescueCount(w){return Number.isSafeInteger(w.townRescue)?Math.min(100,Math.max(0,w.townRescue)):0}
function townRescuePlan(w,weights,focus='auto',mode='off',threshold=20){
 const settings=townRescueSettings(mode,threshold),base=townDrawDistribution(w,weights,focus);
 const targets=base.filter(a=>a.prob>0&&(!w.seen.includes(a.id)||(townCanUpgrade(a.id)&&townLevel(w,a.id)<3)));
 const count=townRescueCount(w),chance=!targets.length||settings.mode==='off'?0:settings.mode==='fixed'?Number(count>=settings.threshold):Math.min(1,count/settings.threshold);
 const current=base.map(a=>({...a,prob:a.prob*(1-chance)+(targets.some(x=>x.id===a.id)?chance/targets.length:0)}));
 return {...settings,targets,count,chance,current}
}
function townRescueDraw(w,weights,rng=Math.random,focus='auto',mode='off',threshold=20){
 const plan=townRescuePlan(w,weights,focus,mode,threshold);
 if(plan.chance>0&&(plan.chance===1||rng()<plan.chance)){
  const id=plan.targets[Math.floor(rng()*plan.targets.length)].id;return items('town').find(a=>a.id===id)
 }
 return townDraw(w,weights,rng,focus)
}
function townRescueRecord(w,plan,{manual=false,productive=false}={}){
 if(manual)return;
 if(plan.mode==='off'||productive||!plan.targets.length){if(w.townRescue!==undefined)w.townRescue=0;return}
 w.townRescue=Math.min(100,townRescueCount(w)+1)
}
function townRescueText(plan){
 if(plan.mode==='off')return '救済OFF（従来の抽選）';
 if(!plan.targets.length)return '現在の抽選範囲には救済可能な未整備・未改良施設がありません。';
 return '進展なし '+plan.count+'回 ／ 基準 '+plan.threshold+'回 ／ 次回の救済分岐 '+Math.round(plan.chance*100)+'%（施設別実効確率は下記）'
}


const FARM_UNLOCKS=Object.freeze([0,0,0,4,4,8,12,16,24]);
const FARM_NAMES=Object.freeze(['seed','carrot','corn','tomato','chicken','sheep','cow','tractor','gold']);
const FARM_SLOTS=Object.freeze([[15,65],[35,65],[55,65],[76,65],[18,90],[38,90],[59,90],[81,90],[50,40]]);
function farmIndex(id){return /^farm-[0-8]$/.test(id)?Number(id.slice(5)):-1}
function farmCrop(id){const i=farmIndex(id);return i>=1&&i<=3}
function farmAnimal(id){const i=farmIndex(id);return i>=4&&i<=6}
function farmLiving(id){return farmCrop(id)||farmAnimal(id)}
function farmLimit(id){return farmCrop(id)?12:16}
function farmStage(id,units){if(farmCrop(id))return units>=12?'harvest':units>=6?'growing':units>=2?'sprout':'seed';if(farmAnimal(id))return units>=16?'adult':'young';return 'base'}
const FARM_STAGE_LABEL=Object.freeze({seed:'種まき',sprout:'発芽',growing:'生育中',harvest:'収穫済み',young:'幼体',adult:'成長後',base:''});
function farmEntry(w,id){return w.farmLife?.[id]||{units:farmLimit(id),harvests:0}}
function farmEnsure(w){const state=w.farmLife??={};for(const a of items('farm'))if(farmLiving(a.id)&&w.seen.includes(a.id)&&!Object.hasOwn(state,a.id))state[a.id]={units:farmLimit(a.id),harvests:0};return state}
function validFarmLife(w){
 if(w.farmLife===undefined)return true;const v=w.farmLife;
 if(!v||typeof v!=='object'||Array.isArray(v))return false;
 return Object.entries(v).every(([id,e])=>farmLiving(id)&&w.seen.includes(id)&&e&&typeof e==='object'&&!Array.isArray(e)&&Number.isSafeInteger(e.units)&&e.units>=0&&e.units<=farmLimit(id)&&Number.isSafeInteger(e.harvests)&&e.harvests>=0&&e.harvests<=w.total&&(!farmAnimal(id)||e.harvests===0));
}
function farmCandidates(total){return FARM_UNLOCKS.flatMap((n,i)=>total>=n?[i]:[])}
function farmDraw(w,weights,rng=Math.random,focus='auto'){const pool=farmZonePool(w,weights,focus);const indices=pool.length&&rng()<.5?pool:farmCandidates(w.total);return habitatDraw({species:indices},items('farm'),weights,rng,w.seen)}
function farmSpeed(value){return value==='slow'?1:value==='fast'?4:2}
function farmAward(w,id,{fresh=false,manual=false,speed='normal'}={}){
 const state=w.farmLife??={},events=[],step=farmSpeed(speed);
 // The caller initializes legacy entries before modifying seen.
 const replant=!fresh&&!manual&&farmCrop(id)&&state[id]?.units===12;
 if(!manual)for(const [key,e] of Object.entries(state)){
  if(e.units>=farmLimit(key))continue;
  const before=farmStage(key,e.units);e.units=Math.min(farmLimit(key),e.units+step);const stage=farmStage(key,e.units);
  if(stage!==before){if(stage==='harvest')e.harvests++;events.push(items('farm')[farmIndex(key)].name+'：'+FARM_STAGE_LABEL[stage])}
 }
 if(farmLiving(id)&&(fresh||!Object.hasOwn(state,id)||replant)){
  const old=state[id];state[id]={units:0,harvests:old?.harvests||0};
  events.push(items('farm')[farmIndex(id)].name+'：'+(farmCrop(id)?'種まき':'幼体が仲間入り'))
 }
 return events
}
function farmHarvests(w){return items('farm').filter(a=>farmCrop(a.id)).reduce((n,a)=>n+(w.farmLife?.[a.id]?.harvests||0),0)}
function farmProgress(w){return '発見 '+items('farm').filter(a=>w.seen.includes(a.id)).length+'/9枠 ／ 収穫 '+farmHarvests(w)+'回 ／ 農場記録 '+w.total+'回'}
function farmSummary(w){return items('farm').filter(a=>farmLiving(a.id)&&w.seen.includes(a.id)).map(a=>{const e=farmEntry(w,a.id);return a.name+'：'+FARM_STAGE_LABEL[farmStage(a.id,e.units)]+(farmCrop(a.id)?'（収穫 '+e.harvests+'回）':'')}).join(' ／ ')||'作物や家畜が登場すると育成が始まります。'}
function farmResidents(w){return items('farm').flatMap((a,i)=>{if(!w.seen.includes(a.id))return [];const stage=farmLiving(a.id)?farmStage(a.id,farmEntry(w,a.id).units):'base';return [{...a,serial:'farm-resident-'+a.id,x:FARM_SLOTS[i][0],y:FARM_SLOTS[i][1],lifeStage:stage,lifeLabel:FARM_STAGE_LABEL[stage],inStock:farmAnimal(a.id)&&farmStock(w,FARM_ANIMAL_PRODUCTS[a.id])>0}]})}
function farmArt(id,stage,style='classic'){
 const i=farmIndex(id);
 if(i<0)return '';
 let file=FARM_NAMES[i];
 if(farmCrop(id))file+='-'+(['seed','sprout','growing','harvest'].includes(stage)?stage:'harvest');
 if(farmAnimal(id))file+='-'+(stage==='young'?'young':'adult');
 return style==='painted'?'assets/farm/painted/'+file+'.webp':'assets/farm/'+file+'.svg';
}
const FARM_HILLS='assets/farm/painted/hills.webp';
const FARM_LANDSCAPES=Object.freeze({
 spring:'assets/farm/painted/hills-spring.webp',
 summer:FARM_HILLS,
 autumn:'assets/farm/painted/hills-autumn.webp',
 winter:'assets/farm/painted/hills-winter.webp'
});
function farmKind(id){return farmCrop(id)?'作物（成長はゲーム表現）':farmAnimal(id)?'家畜（成長はゲーム表現）':farmIndex(id)>=0?'農場の環境・資材（ゲーム表現）':''}
function farmBackdrop(total,day='day',levels={},environment={},focus='auto',style='classic'){
 const climate=farmClimate(total,environment.season,environment.weather,environment.quality);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','scenery');svg.setAttribute('viewBox','0 0 800 350');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const N=(tag,attrs)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e)};
 const night=day==='night',clear=['sun','off'].includes(climate.weather),sky=clear?(night?'#304762':day==='dusk'?'#dec2b0':day==='dawn'?'#cfdae0':'#c9e2e4'):(night?'#43556a':'#b6c6cb'),palette={spring:['#a9c18b','#89aa8f','#b89573'],summer:['#91b678','#70977b','#b28e6c'],autumn:['#c8b27c','#aa9b77','#aa825e'],winter:['#dce4dc','#a9bdba','#b5aa9a']}[climate.season],grass=night?(climate.season==='winter'?'#7d9093':'#536f62'):palette[0];
 N('rect',{width:800,height:350,fill:sky});if(clear)N('circle',{opacity:climate.weather==='off'?0:1,cx:674,cy:54,r:24,fill:night?'#dce6e5':'#f7e9b9'});else for(let i=0;i<5;i++){const x=75+i*160,y=40+i%2*22;N('ellipse',{cx:x,cy:y,rx:70,ry:16,fill:night?'#93a3ae':'#e5eae6',opacity:.55});N('ellipse',{cx:x-20,cy:y-9,rx:29,ry:16,fill:night?'#93a3ae':'#e5eae6',opacity:.55})}
 N('path',{d:'M0 153Q120 83 246 145T530 132T800 120V350H0Z',fill:night?'#405e65':palette[1]});N('path',{d:'M0 184Q220 147 420 181T800 159V350H0Z',fill:grass});
 if(style==='painted'){
  N('image',{href:FARM_LANDSCAPES[climate.season],width:800,height:350,preserveAspectRatio:'none'});
  if(!clear)N('rect',{width:800,height:350,fill:'#597187',opacity:.32});
  if(day!=='day')N('rect',{width:800,height:350,fill:night?'#102441':day==='dusk'?'#cb6838':'#ffdeb4',opacity:night ? .75 : .32});
 }
 const level=k=>Math.max(0,Math.min(2,Number(levels[k])||0));
 if(style==='painted'){
  const building=(name,x,y,width,height)=>N('image',{
   href:'assets/farm/painted/'+name+'.webp',x,y,width,height,
   preserveAspectRatio:'xMidYMax meet',opacity:night ? .8 : 1
  });
  if(level('barn'))building('barn-'+level('barn'),68,51,116,93);
  if(level('store')){
   N('path',{d:'M494 133H641L650 146H488Z',fill:night?'#63503e':'#b58154'});
   N('path',{d:'M488 146H650V151H488Z',fill:'#785338'});
   building('store-'+level('store'),631,51,116,93);
  }
  N('path',{d:'M0 245 Q220 230 425 245 T800 241 V257 Q560 268 395 256 T0 260Z',fill:night?'#756c5b':'#edd29f',opacity:.83});
  for(let i=0;i<4;i++){
   const x=120+i*162;
   N('ellipse',{cx:x,cy:212,rx:67+level('field')*5,ry:20,fill:night?'#5b4d45':'#956337',opacity:.65});
   for(let j=0;j<3;j++)N('path',{d:'M'+(x-51)+' '+(204+j*7)+'q50 -4 102 0',stroke:'#f8d7a9',opacity:.5,'stroke-width':1.6,fill:'none'});
  }
  if(total>=4){
   for(const y of [267,337]){
    N('path',{d:'M18 '+y+'H550',stroke:'#805d3a','stroke-width':4});
    N('path',{d:'M18 '+(y-1)+'H550',stroke:'#edd1a2','stroke-width':2});
    for(let x=18;x<=550;x+=38)N('rect',{x,y:y-8,width:5,height:14,rx:1,fill:'#aa784e',stroke:'#785733'});
   }
  }
  if(total>=16)building('shed',664,242,124,86);
  for(let i=0;i<level('pasture');i++)building('hay',24+i*51,281,45,41);
 }else{
 N('path',{d:'M0 244H800V262H0Z',fill:night?'#8a8275':'#dac6a4'});
 for(let i=0;i<4;i++){const x=45+i*164;N('path',{d:'M'+x+' 182h135l20 47h-166Z',fill:night?'#76685b':palette[2],stroke:night?'#6f6e62':'#9b7c61','stroke-width':1.5});for(let j=0;j<3;j++)N('path',{d:'M'+(x+6)+' '+(193+j*12)+'h125',stroke:night?'#968577':'#d7b38b','stroke-width':2})}
 if(total>=4){N('rect',{x:32,y:276,width:540,height:63,rx:8,fill:night?'#59786c':'#98b67e'});for(const y of [275,339]){N('path',{d:'M24 '+y+'H580',stroke:'#b4a58b','stroke-width':3});for(let x=24;x<=580;x+=35)N('path',{d:'M'+x+' '+(y-10)+'v13',stroke:'#9a856a','stroke-width':3})}}
 if(total>=16){N('rect',{x:630,y:275,width:150,height:64,rx:5,fill:night?'#7a7a70':'#d1be9d'});N('path',{d:'M620 275L705 241L790 275Z',fill:night?'#6c7080':'#ad7860'})}
 for(let i=0;i<12;i++){const x=18+i*68,y=168+i%3*4;N('path',{d:'M'+x+' '+y+'v-22',stroke:'#8d795d','stroke-width':3});if(climate.season==='winter')N('path',{d:'M'+x+' '+(y-15)+'l-8 -10m8 10l8 -12',stroke:'#8d795d','stroke-width':2,fill:'none'});else N('ellipse',{cx:x,cy:y-27,rx:11,ry:15,fill:night?'#4a6660':climate.season==='autumn'?'#c49b69':climate.season==='spring'?'#c3a7b6':'#6d9d71'})}
 if(climate.weather==='rain'||climate.season==='winter')for(let i=0;i<12;i++)N('ellipse',{cx:25+i*66,cy:267+i%2*6,rx:12,ry:2.5,fill:climate.season==='winter'?'#f2f4ec':'#a6c1c9',opacity:.65});

 if(level('field')){for(let i=0;i<level('field')*3;i++)N('path',{d:'M'+(55+i*101)+' 173h85',stroke:night?'#adb28a':'#e4d9a2','stroke-width':3});}
 if(level('pasture')){for(let i=0;i<level('pasture')*5;i++){const x=40+i*53;N('rect',{x,y:319,width:35,height:7,rx:3,fill:night?'#91a08c':'#d9ce9e'})}}
 if(level('barn')){const x=70;N('rect',{x,y:110,width:80+level('barn')*17,height:62,fill:night?'#747d82':'#cc9e82'});N('path',{d:'M60 110l60 -35 65 35Z',fill:night?'#59697a':'#9c735d'});N('rect',{x:100,y:135,width:25,height:37,fill:'#806e5e'});}
 if(level('store')){const x=675;N('rect',{x,y:105,width:65+level('store')*12,height:66,fill:night?'#7c8384':'#d1c5a3'});N('path',{d:'M665 105l48 -24 48 24Z',fill:night?'#626f7e':'#9d8268'});for(let i=0;i<level('store');i++)N('rect',{x:682+i*25,y:136,width:21,height:35,fill:'#a89473'})}
 }
 const zone=farmZone({total},focus);if(zone){const b=zone.id==='field'?[30,178,680,58]:zone.id==='pasture'?[22,272,565,70]:[615,240,177,102];N('rect',{x:b[0],y:b[1],width:b[2],height:b[3],rx:8,fill:'none',stroke:night?'#f1dca0':'#fff2b7','stroke-width':3,'stroke-dasharray':'8 5',opacity:.85})}
 return svg
}

const FARM_RESOURCES=Object.freeze(['carrot','corn','tomato','egg','wool','milk']);
const FARM_RESOURCE_NAMES=Object.freeze({carrot:'ニンジン',corn:'トウモロコシ',tomato:'トマト',egg:'卵',wool:'羊毛',milk:'牛乳'});
const FARM_FACILITIES=Object.freeze([
 {id:'field',name:'畑',unlock:4,cost:{carrot:2,corn:2}},
 {id:'pasture',name:'牧草地',unlock:8,cost:{corn:2,wool:2}},
 {id:'barn',name:'畜舎',unlock:12,cost:{tomato:2,egg:2}},
 {id:'store',name:'倉庫',unlock:16,cost:{carrot:1,tomato:1,milk:2}}
]);
const FARM_PRODUCT_INTERVAL=4;
const FARM_ANIMAL_PRODUCTS=Object.freeze({'farm-4':'egg','farm-5':'wool','farm-6':'milk'});
function farmEmptyEconomy(){return {produced:{},spent:{},cycles:{},levels:{}}}
function farmEconomy(w){return w.farmEconomy||farmEmptyEconomy()}
function farmStock(w,id){const e=farmEconomy(w);return (e.produced[id]||0)-(e.spent[id]||0)}
function farmFacilityLevel(w,id){return farmEconomy(w).levels[id]||0}
function farmEconomySnapshot(w){return Object.fromEntries(FARM_FACILITIES.map(f=>[f.id,farmFacilityLevel(w,f.id)]))}
function farmCost(w,f){const l=farmFacilityLevel(w,f.id);return Object.fromEntries(Object.entries(f.cost).map(([k,n])=>[k,n*(l+1)]))}
function farmCanExpand(w,f){return !!f&&w.total>=f.unlock&&farmFacilityLevel(w,f.id)<2&&Object.entries(farmCost(w,f)).every(([k,n])=>farmStock(w,k)>=n)}
function farmExpand(w,id){const f=FARM_FACILITIES.find(x=>x.id===id);if(!farmCanExpand(w,f))return '';const cost=farmCost(w,f),e=w.farmEconomy??=farmEmptyEconomy();for(const [k,n] of Object.entries(cost))e.spent[k]=(e.spent[k]||0)+n;e.levels[id]=farmFacilityLevel(w,id)+1;return f.name+'：拡張Lv.'+e.levels[id]}
function farmEconomyRecord(w,before,{manual=false,mode='auto'}={}){
 if(manual)return [];
 const e=w.farmEconomy??=farmEmptyEconomy(),events=[];
 const produce=(key,n)=>{if(n<=0)return;e.produced[key]=(e.produced[key]||0)+n;events.push(FARM_RESOURCE_NAMES[key]+' +'+n)};
 for(let i=1;i<=3;i++){const id='farm-'+i,delta=(w.farmLife?.[id]?.harvests||0)-(before.harvests[id]||0);produce(FARM_NAMES[i],delta)}
 for(const [id,key] of Object.entries(FARM_ANIMAL_PRODUCTS)){
  if(!before.adult.includes(id)||!w.seen.includes(id))continue;
  const n=(e.cycles[id]||0)+1;if(n>=FARM_PRODUCT_INTERVAL){e.cycles[id]=0;produce(key,1)}else e.cycles[id]=n
 }
 if(mode==='auto'){const f=FARM_FACILITIES.find(x=>farmCanExpand(w,x));if(f)events.push(farmExpand(w,f.id))}
 return events
}
function farmBeforeAward(w){return {harvests:Object.fromEntries(items('farm').filter(a=>farmCrop(a.id)).map(a=>[a.id,w.farmLife?.[a.id]?.harvests||0])),adult:items('farm').filter(a=>farmAnimal(a.id)&&w.seen.includes(a.id)&&farmEntry(w,a.id).units===16).map(a=>a.id)}}
function farmResourceText(w){const e=farmEconomy(w);return FARM_RESOURCES.map(k=>FARM_RESOURCE_NAMES[k]+' '+farmStock(w,k)+'（累計 '+(e.produced[k]||0)+'）').join(' ／ ')}
function farmFacilityText(w){return FARM_FACILITIES.map(f=>f.name+' Lv.'+farmFacilityLevel(w,f.id)+'/2'+(w.total<f.unlock?'（あと'+(f.unlock-w.total)+'回で解放）':farmFacilityLevel(w,f.id)===2?'（完成）':'（次：'+Object.entries(farmCost(w,f)).map(([k,n])=>FARM_RESOURCE_NAMES[k]+n).join('・')+'）')).join(' ／ ')}
function validFarmEconomy(w){
 if(w.farmEconomy===undefined)return true;const e=w.farmEconomy;
 const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),integer=n=>Number.isSafeInteger(n)&&n>=0;
 if(!obj(e)||!['produced','spent','cycles','levels'].every(k=>obj(e[k])))return false;
 if(!Object.entries(e.produced).every(([k,n])=>FARM_RESOURCES.includes(k)&&integer(n)&&n<=w.total))return false;
 if(!Object.entries(e.spent).every(([k,n])=>FARM_RESOURCES.includes(k)&&integer(n)&&n<=(e.produced[k]||0)))return false;
 if(!Object.entries(e.cycles).every(([id,n])=>Object.hasOwn(FARM_ANIMAL_PRODUCTS,id)&&w.seen.includes(id)&&integer(n)&&n<FARM_PRODUCT_INTERVAL))return false;
 if(!Object.entries(e.levels).every(([id,n])=>FARM_FACILITIES.some(f=>f.id===id&&w.total>=f.unlock)&&integer(n)&&n<=2))return false;
 const expected={};for(const f of FARM_FACILITIES){const l=e.levels[f.id]||0;for(const [k,n] of Object.entries(f.cost))expected[k]=(expected[k]||0)+n*l*(l+1)/2}
 return FARM_RESOURCES.every(k=>(e.spent[k]||0)===(expected[k]||0))
}


const FARM_ZONES=Object.freeze([
 {id:'field',name:'畑',unlock:0,indices:[0,1,2,3]},
 {id:'pasture',name:'牧草地・畜舎',unlock:4,indices:[4,5,6]},
 {id:'equipment',name:'農業設備・特別景観',unlock:16,indices:[7,8]}
]);
const FARM_SEASONS=Object.freeze({spring:'春',summer:'夏',autumn:'秋',winter:'冬'});
const FARM_WEATHER=Object.freeze({off:'天候演出なし',sun:'晴れ',cloud:'曇り',rain:'雨',snow:'雪'});
function farmClimate(total,season='cycle',weather='auto',quality='standard'){
 const n=Number.isFinite(total)?Math.max(0,total):0,s=Object.hasOwn(FARM_SEASONS,season)?season:Object.keys(FARM_SEASONS)[Math.floor(n/12)%4];
 const w=Object.hasOwn(FARM_WEATHER,weather)?weather:['sun','cloud','sun',s==='winter'?'snow':'rain'][Math.floor(n/4)%4];
 return {season:s,weather:w,quality:quality==='light'?'light':'standard'}
}
function farmClimateText(e){return FARM_SEASONS[e.season]+'・'+FARM_WEATHER[e.weather]}
function farmZone(w,key){return FARM_ZONES.find(z=>z.id===key&&w.total>=z.unlock)||null}
function farmZoneOptions(select,w){for(const o of select.options){const z=FARM_ZONES.find(x=>x.id===o.value);o.disabled=!!z&&w.total<z.unlock}if(select.selectedOptions[0]?.disabled)select.value='auto'}
function farmZonePool(w,weights,key){const z=farmZone(w,key);return z?farmCandidates(w.total).filter(i=>z.indices.includes(i)&&weights[items('farm')[i].rarity]>0):[]}
function farmZoneText(w,weights,key){const z=farmZone(w,key);return z?(farmZonePool(w,weights,key).length?z.name+'を優先（50%は全体抽選、50%は区域内抽選）':z.name+'に正の重みの候補がないため全体抽選'):'全農場から抽選'}
function farmActivity(id,day,weather,life='on'){
 if(life==='off')return '';
 if(farmAnimal(id))return day==='night'||['rain','snow'].includes(weather)?'rest':id==='farm-4'?'peck':'graze';
 if(id==='farm-7')return day==='night'||['rain','snow'].includes(weather)?'park':'work';
 return '';
}
const FARM_ACTIVITY_LABEL=Object.freeze({rest:'休息',peck:'ついばむ',graze:'採食',park:'待機',work:'農作業'});
function farmMotionAllowed(s){return s.farmLifeMode!=='off'&&s.farmEnv?.quality!=='light'&&['natural','active'].includes(s.motion)&&!s.farmPaused&&!['準備中','一時停止','終了','デモ停止'].includes(s.status)}


/* Farm rescue is opt-in. Discovery and needed crop replanting have independent streaks. */
function farmPoolDistribution(w,weights,indices){
 const pool=indices.map(i=>items('farm')[i]),kinds=[...new Set(pool.map(a=>a.rarity))],sum=kinds.reduce((n,k)=>n+weights[k],0),out=Object.fromEntries(pool.map(a=>[a.id,0]));
 function spread(list,p){const fresh=list.filter(a=>!w.seen.includes(a.id)),valid=fresh.length?fresh:list;for(const a of valid)out[a.id]=p/valid.length}
 if(!sum)spread(pool,1);else for(const k of kinds)spread(pool.filter(a=>a.rarity===k),weights[k]/sum);
 return out
}
function farmDrawDistribution(w,weights,focus='auto'){
 const base=farmPoolDistribution(w,weights,farmCandidates(w.total)),pool=farmZonePool(w,weights,focus),part=pool.length?farmPoolDistribution(w,weights,pool):null;
 return items('farm').filter(a=>Object.hasOwn(base,a.id)).map(a=>({...a,prob:part?(base[a.id]+(part[a.id]||0))/2:base[a.id]}))
}
function farmRemainingNeeds(w){
 const needs=Object.fromEntries(FARM_RESOURCES.map(k=>[k,0]));
 for(const f of FARM_FACILITIES){const l=farmFacilityLevel(w,f.id);for(const [k,n] of Object.entries(f.cost))needs[k]+=n*(3-l*(l+1)/2)}
 return Object.fromEntries(FARM_RESOURCES.map(k=>[k,Math.max(0,needs[k]-farmStock(w,k))]))
}
function validFarmRescue(w){
 const v=w.farmRescue;if(v===undefined)return true;
 return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&['discovery','replant'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0&&v[k]<=100&&v[k]<=w.total)
}
function farmRescuePlan(w,weights,focus='auto',mode='off',threshold=20){
 const settings=townRescueSettings(mode,threshold),base=farmDrawDistribution(w,weights,focus),needs=farmRemainingNeeds(w);
 const eligible=base.filter(a=>a.prob>0&&weights[a.rarity]>0);
 const discovery=eligible.filter(a=>!w.seen.includes(a.id));
 const replant=eligible.filter(a=>farmCrop(a.id)&&w.seen.includes(a.id)&&farmEntry(w,a.id).units===12&&needs[FARM_NAMES[farmIndex(a.id)]]>0);
 const counts=w.farmRescue||{discovery:0,replant:0};
 const chance=(list,k)=>!list.length||settings.mode==='off'?0:settings.mode==='fixed'?Number(counts[k]>=settings.threshold):Math.min(1,counts[k]/settings.threshold);
 const d=chance(discovery,'discovery'),p=chance(replant,'replant');
 const current=base.map(a=>({...a,prob:d*(discovery.some(x=>x.id===a.id)?1/discovery.length:0)+(1-d)*p*(replant.some(x=>x.id===a.id)?1/replant.length:0)+(1-d)*(1-p)*a.prob}));
 return {...settings,discovery,replant,counts,d,p,current,needs}
}
function farmRescueDraw(w,weights,rng=Math.random,focus='auto',mode='off',threshold=20){
 if(mode==='off')return farmDraw(w,weights,rng,focus);
 const plan=farmRescuePlan(w,weights,focus,mode,threshold);
 for(const [chance,pool] of [[plan.d,plan.discovery],[plan.p,plan.replant]])if(chance>0&&(chance===1||rng()<chance))return pool[Math.floor(rng()*pool.length)];
 return farmDraw(w,weights,rng,focus)
}
function farmRescueRecord(w,plan,id,{manual=false,fresh=false}={}){
 if(manual)return;
 if(plan.mode==='off'){if(w.farmRescue)w.farmRescue={discovery:0,replant:0};return}
 const old=plan.counts;w.farmRescue={
 discovery:fresh||!plan.discovery.length?0:Math.min(100,old.discovery+1),
 replant:plan.replant.some(a=>a.id===id)||!plan.replant.length?0:Math.min(100,old.replant+1)
 }
}
function farmBalanceText(plan){
 return plan.mode==='off'?'救済OFF（従来の抽選）':'未発見救済：'+plan.counts.discovery+'回・次回 '+Math.round(plan.d*100)+'% ／ 再栽培救済：'+plan.counts.replant+'回・未発見救済が出なかった場合 '+Math.round(plan.p*100)+'%';
}

// Diagnose persistent restrictions at full unlock, not transient zero probabilities
// caused by the within-rarity discovery priority. No saved state is modified.
function farmBalanceBlockers(w,weights,plan){
 const all=items('farm'),positive=all.some(a=>weights[a.rarity]>0);
 if(!positive)return {missing:[],resources:[],fallback:true};
 const missing=all.filter(a=>!w.seen.includes(a.id)&&weights[a.rarity]===0).map(a=>a.name);
 const resources=[];
 for(const a of all.filter(a=>farmLiving(a.id)&&weights[a.rarity]===0)){
  const known=w.seen.includes(a.id),key=farmCrop(a.id)?FARM_NAMES[farmIndex(a.id)]:FARM_ANIMAL_PRODUCTS[a.id];
  const need=plan.needs[key]||0,first=(farmEconomy(w).produced[key]||0)===0;
  // A known animal grows and produces on ANY automatic award. A known
  // growing crop can still yield one harvest without drawing its own rarity.
  if(known&&farmAnimal(a.id))continue;
  const pending=known&&farmCrop(a.id)&&farmEntry(w,a.id).units<farmLimit(a.id)?1:0;
  const gap=Math.max(0,need-pending);
  if(gap>0||(first&&!pending))resources.push({key,gap,first:first&&!pending,known});
 }
 return {missing,resources,fallback:false}
}
function farmBalanceWarning(w,weights,plan){
 const b=farmBalanceBlockers(w,weights,plan),need=FARM_RESOURCES.filter(k=>plan.needs[k]>0).map(k=>FARM_RESOURCE_NAMES[k]+' '+plan.needs[k]);
 const notes=['全施設拡張までの不足資源：'+(need.join('・')||'なし')];
 if(b.fallback)notes.push('候補の全レア重みが0のため代替抽選。救済対象はありません。');
 if(b.missing.length)notes.push('0%設定の未発見枠：'+b.missing.join('・')+'（全解放後の通常自動抽選では到達不能）');
 if(b.resources.length)notes.push('0%設定で発展が止まる資源：'+b.resources.map(e=>FARM_RESOURCE_NAMES[e.key]+(e.gap?' 不足'+e.gap:'')+(e.first?'・初生産未達':'' )+(e.known?'（再栽培不可）':'（未発見）')).join(' ／ ')+'。レア設定の変更を確認してください。');
 return notes.join(' ／ ')
}
function farmMilestones(w){return {collected:items('farm').every(a=>w.seen.includes(a.id)),harvested:items('farm').filter(a=>farmCrop(a.id)).every(a=>(w.farmLife?.[a.id]?.harvests||0)>0),produced:FARM_RESOURCES.every(k=>(farmEconomy(w).produced[k]||0)>0),expanded:FARM_FACILITIES.every(f=>farmFacilityLevel(w,f.id)===2)}}


const FLOWER_UNLOCKS=Object.freeze([0,0,0,4,4,8,12,16,24]);
const FLOWER_FILES=Object.freeze(['sprout','tulip','small','sunflower','hibiscus','rose','hyacinth','lotus','bouquet']);
const FLOWER_SLOTS=Object.freeze([[12,66],[30,66],[49,66],[70,66],[16,90],[36,90],[55,90],[81,90],[50,40]]);
const FLOWER_STAGES=Object.freeze(['seed','sprout','bud','bloom','seedready']);
const FLOWER_LABELS=Object.freeze({seed:'種まき',sprout:'発芽',bud:'つぼみ',bloom:'開花',seedready:'採種済み',base:''});
function flowerIndex(id){return /^flowers-[0-8]$/.test(id)?Number(id.slice(8)):-1}
function flowerLiving(id){const i=flowerIndex(id);return i>=1&&i<=7}
function flowerCandidates(total){return FLOWER_UNLOCKS.flatMap((n,i)=>total>=n?[i]:[])}
function flowerDraw(w,weights,rng=Math.random){return habitatDraw({species:flowerCandidates(w.total)},items('flowers'),weights,rng,w.seen)}
function flowerStage(units){return units>=12?'seedready':units>=8?'bloom':units>=4?'bud':units>=2?'sprout':'seed'}
function flowerEntry(w,id){return w.flowerLife?.[id]||{units:8,blooms:0,seeds:0}}
function flowerEnsure(w){const state=w.flowerLife??={};for(const a of items('flowers'))if(flowerLiving(a.id)&&w.seen.includes(a.id)&&!Object.hasOwn(state,a.id))state[a.id]={units:8,blooms:0,seeds:0};return state}
function validFlowerLife(w){
 if(w.flowerLife===undefined)return true;
 const v=w.flowerLife;
 if(!v||typeof v!=='object'||Array.isArray(v))return false;
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 return Object.entries(v).every(([id,e])=>flowerLiving(id)&&w.seen.includes(id)&&e&&typeof e==='object'&&!Array.isArray(e)&&integer(e.units)&&e.units<=12&&integer(e.blooms)&&e.blooms<=w.total&&integer(e.seeds)&&e.seeds<=w.total&&e.seeds<=e.blooms+1)
}
function flowerAward(w,id,{fresh=false,manual=false,speed='normal'}={}){
 const state=w.flowerLife??={},events=[],step=farmSpeed(speed),replant=!fresh&&!manual&&flowerLiving(id)&&state[id]?.units===12;
 if(!manual)for(const [key,e] of Object.entries(state)){
  if(e.units>=12)continue;
  const before=e.units;e.units=Math.min(12,e.units+step);
  const old=flowerStage(before),stage=flowerStage(e.units),name=items('flowers')[flowerIndex(key)].name;
  if(before<8&&e.units>=8){e.blooms++;events.push(name+'：開花！')}
  if(before<12&&e.units>=12){e.seeds++;events.push(name+'：種を採取')}
  else if(stage!==old&&e.units<8)events.push(name+'：'+FLOWER_LABELS[stage])
 }
 if(flowerLiving(id)&&(fresh||!Object.hasOwn(state,id)||replant)){
  const old=state[id];state[id]={units:0,blooms:old?.blooms||0,seeds:old?.seeds||0};events.push(items('flowers')[flowerIndex(id)].name+'：種まき')
 }
 return events
}
function flowerTotals(w){return Object.values(w.flowerLife||{}).reduce((a,e)=>({blooms:a.blooms+e.blooms,seeds:a.seeds+e.seeds}),{blooms:0,seeds:0})}
function flowerProgress(w){const totals=flowerTotals(w),found=items('flowers').filter(a=>w.seen.includes(a.id)).length,bloom=items('flowers').filter(a=>flowerLiving(a.id)&&w.seen.includes(a.id)&&flowerEntry(w,a.id).units>=8).length;return '発見 '+found+'/9枠 ／ 開花中・採種後 '+bloom+'/7種 ／ 開花記録 '+totals.blooms+'回 ／ 採種 '+totals.seeds+'回'}
function flowerSummary(w){return items('flowers').filter(a=>flowerLiving(a.id)&&w.seen.includes(a.id)).map(a=>{const e=flowerEntry(w,a.id);return a.name+'：'+FLOWER_LABELS[flowerStage(e.units)]+'（採種 '+e.seeds+'回）'}).join(' ／ ')||'花を発見すると育成が始まります。'}
function flowerResidents(w){return items('flowers').flatMap((a,i)=>{if(!w.seen.includes(a.id))return [];const stage=flowerLiving(a.id)?flowerStage(flowerEntry(w,a.id).units):'base';return [{...a,serial:'flower-resident-'+a.id,x:FLOWER_SLOTS[i][0],y:FLOWER_SLOTS[i][1],lifeStage:stage,lifeLabel:FLOWER_LABELS[stage],flowerColor:flowerLiving(a.id)?flowerColor(w,a.id):0}]})}
function flowerArt(id,stage='bloom',color=0){const i=flowerIndex(id);if(i<0)return '';const actual=FLOWER_STAGES.includes(stage)?stage:'bloom',variant=flowerLiving(id)&&['bloom','seedready'].includes(actual)&&[1,2].includes(color)?'-c'+color:'';return 'assets/flowers/'+FLOWER_FILES[i]+(flowerLiving(id)?'-'+actual:'')+variant+'.svg'}
function flowerKind(id){return flowerLiving(id)?'花の育成（模式イラスト・ゲーム表現）':flowerIndex(id)>=0?'庭園の収集枠（ゲーム表現）':''}
function flowerBackdrop(total,day='day',levels={},environment={}){
 const climate=flowerClimate(total,environment.season,environment.weather,environment.quality);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('class','scenery');svg.setAttribute('viewBox','0 0 800 350');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
 const N=(tag,attrs)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const[k,v]of Object.entries(attrs))e.setAttribute(k,String(v));svg.append(e)};
 const night=day==='night',clear=['sun','off'].includes(climate.weather),palette={spring:['#a8c49b','#88ab94','#b69a82','#a9c29d'],summer:['#91b782','#759c83','#b69a82','#7ea77d'],autumn:['#c9b784','#ad9d80','#b18b70','#c3a078'],winter:['#dce5df','#adbfbd','#b9aca0','#b9c8c2']}[climate.season],sky=clear?(night?'#354961':day==='dusk'?'#e1c2bc':day==='dawn'?'#d5e0e3':'#c9e3e5'):(night?'#475a70':'#bacbd2'),grass=night?(climate.season==='winter'?'#83989b':'#526f67'):palette[0],soil=night?'#766b62':palette[2];
 N('rect',{width:800,height:350,fill:sky});if(clear)N('circle',{cx:680,cy:48,r:23,fill:night?'#d9e4e8':'#f9ebbd'});else for(let i=0;i<5;i++){const x=70+i*165,y=37+i%2*17;N('ellipse',{cx:x,cy:y,rx:65,ry:15,fill:night?'#a0aebb':'#e8ede9',opacity:.6});N('ellipse',{cx:x-16,cy:y-11,rx:28,ry:15,fill:night?'#a0aebb':'#e8ede9',opacity:.6})}
 N('path',{d:'M0 146Q108 75 228 136T480 130T800 110V350H0Z',fill:night?'#425f63':palette[1]});
 N('path',{d:'M0 175Q220 140 420 169T800 150V350H0Z',fill:grass});
 for(let i=0;i<12;i++){const x=18+i*70;N('ellipse',{cx:x,cy:165,rx:31,ry:24,fill:night?'#4c665e':palette[3]});}
 N('path',{d:'M0 235Q350 230 800 236V254Q350 247 0 255Z',fill:night?'#9a9283':'#e5d8b8'});
 for(const [x,y,rx,ry] of [[96,230,69,14],[240,230,67,14],[392,230,69,14],[560,230,70,14],[128,317,78,15],[288,317,75,15],[440,317,75,15]]){N('ellipse',{cx:x,cy:y,rx,ry,fill:night?'#8e887b':'#d8c4a4'});N('ellipse',{cx:x,cy:y-4,rx:rx-7,ry:ry-3,fill:soil})}
 N('ellipse',{cx:648,cy:316,rx:102,ry:29,fill:night?'#758f9b':'#b5d6d6',stroke:night?'#718781':'#92b1a2','stroke-width':5});
 for(let i=0;i<4;i++)N('path',{d:'M'+(575+i*39)+' '+(310+i%2*7)+'q12 -4 24 0',fill:'none',stroke:night?'#9ab4b6':'#e3f0e8','stroke-width':1.5});
 if(total>=4){for(const x of [25,775]){N('rect',{x:x-3,y:175,width:6,height:51,fill:'#9a856e'});N('ellipse',{cx:x,cy:174,rx:19,ry:17,fill:night?'#708b78':'#a5b797'})}}
 if(total>=12){N('path',{d:'M334 143V80Q400 25 466 80V143M346 143V84Q400 40 454 84V143',fill:'none',stroke:night?'#8d9b95':'#b6ad91','stroke-width':5});}
 if(total>=24){N('ellipse',{cx:400,cy:142,rx:74,ry:12,fill:night?'#8d928d':'#d2c9b5'});N('ellipse',{cx:400,cy:137,rx:66,ry:9,fill:night?'#6a8794':'#a1c8cb'});}
 for(let i=0;i<24;i++){const x=(i*103+20)%800,y=191+i%3*9;if(climate.season==='spring'||climate.season==='summer')N('circle',{cx:x,cy:y,r:2.5,fill:night?'#a4aaa0':i%2?'#f0dcb5':'#e6b8c3',opacity:.78});if(climate.season==='autumn')N('ellipse',{cx:x,cy:y,rx:4,ry:2,fill:'#c39968',opacity:.78});if(climate.season==='winter')N('ellipse',{cx:x,cy:y,rx:12,ry:3,fill:night?'#a5b7b8':'#f6f6ee',opacity:.78})}
 if(climate.weather==='rain')for(let i=0;i<12;i++)N('ellipse',{cx:25+i*66,cy:259+i%2*5,rx:10,ry:2,fill:'#a6c7cd',opacity:.65});
 const level=id=>Math.max(0,Math.min(2,Number(levels[id])||0));
 if(level('bed'))for(const [x,y,rx] of [[96,230,69],[240,230,67],[392,230,69],[560,230,70],[128,317,78],[288,317,75],[440,317,75]]){N('ellipse',{cx:x,cy:y,rx,ry:15,fill:'none',stroke:night?'#c0b9a4':'#f0e5ca','stroke-width':level('bed')*2});if(level('bed')===2)for(let j=-2;j<=2;j++)N('circle',{cx:x+j*20,cy:y+12,r:2.5,fill:'#d8c8a9'})}
 if(level('path'))for(let i=0;i<20;i++)N('rect',{x:i*40+4,y:239,width:32,height:7,rx:2,fill:night?'#ada79a':'#f1e7d0',opacity:.8});
 if(level('path')===2)for(const x of [40,760]){N('rect',{x:x-2,y:208,width:4,height:30,fill:'#8c8d79'});N('circle',{cx:x,cy:206,r:6,fill:night?'#f4daa3':'#e4dfc6'})}
 if(level('fountain')){N('ellipse',{cx:400,cy:142,rx:74,ry:12,fill:night?'#8d928d':'#d2c9b5'});N('ellipse',{cx:400,cy:137,rx:66,ry:9,fill:night?'#6a8794':'#a1c8cb'});N('path',{d:'M392 135l4 -32h8l4 32Z',fill:'#b7c4bf'});for(let i=0;i<level('fountain')*2;i++)N('path',{d:'M400 104Q'+(360+i*26)+' '+(75-i*2)+' '+(362+i*25)+' 135',fill:'none',stroke:night?'#b9d8e0':'#e1f3ef','stroke-width':2})}
 if(level('greenhouse')){const x=640,w=90+level('greenhouse')*14;N('path',{d:'M'+x+' 170V103L'+(x+w/2)+' 72L'+(x+w)+' 103V170Z',fill:night?'#68898d':'#b9d9cf',stroke:'#8ba59c','stroke-width':2});for(let i=1;i<=level('greenhouse')+1;i++)N('path',{d:'M'+(x+i*w/(level('greenhouse')+2))+' 101v69',stroke:'#e0ece0','stroke-width':2});N('rect',{x:x+w/2-11,y:138,width:22,height:32,fill:'#8daea0',stroke:'#d9e6dc'})}
 return svg
}


const FLOWER_FACILITIES=Object.freeze([{id:'bed',name:'花壇',unlock:4,cost:2},{id:'path',name:'小道',unlock:8,cost:3},{id:'fountain',name:'噴水',unlock:12,cost:4},{id:'greenhouse',name:'温室',unlock:16,cost:5}]);
const FLOWER_COLORS=Object.freeze([[],['桃','黄','白'],['淡黄','桃','紫'],['黄','橙','赤褐'],['珊瑚','黄','桃'],['桃','赤','白'],['紫','桃','白'],['桃','白','濃桃'],[]]);
function flowerDecor(w){return w.flowerDecor||{spent:0,levels:{},colors:{}}}
function flowerSeedStock(w){return flowerTotals(w).seeds-flowerDecor(w).spent}
function flowerFacilityLevel(w,id){return flowerDecor(w).levels[id]||0}
function flowerLevels(w){return Object.fromEntries(FLOWER_FACILITIES.map(f=>[f.id,flowerFacilityLevel(w,f.id)]))}
function flowerColorCount(w,id){return flowerDecor(w).colors[id]||0}
function flowerColor(w,id){return Math.max(0,flowerColorCount(w,id)-1)%3}
function flowerColorTotal(w){return items('flowers').filter(a=>flowerLiving(a.id)).reduce((n,a)=>n+Math.min(3,flowerColorCount(w,a.id)),0)}
function flowerCost(w,f){return f.cost*(1+flowerFacilityLevel(w,f.id))}
function flowerCanExpand(w,f){return !!f&&w.total>=f.unlock&&flowerFacilityLevel(w,f.id)<2&&flowerSeedStock(w)>=flowerCost(w,f)}
function flowerExpand(w,id){const f=FLOWER_FACILITIES.find(x=>x.id===id);if(!flowerCanExpand(w,f))return '';const cost=flowerCost(w,f),e=w.flowerDecor??={spent:0,levels:{},colors:{}};e.spent+=cost;e.levels[id]=flowerFacilityLevel(w,id)+1;return f.name+'：整備Lv.'+e.levels[id]}
function flowerBeforeAward(w){return Object.fromEntries(items('flowers').filter(a=>flowerLiving(a.id)).map(a=>[a.id,flowerEntry(w,a.id).blooms]))}
function flowerDecorRecord(w,before,{manual=false,mode='auto'}={}){
 if(manual)return [];
 const events=[],e=w.flowerDecor??={spent:0,levels:{},colors:{}};
 for(const a of items('flowers').filter(a=>flowerLiving(a.id))){
  const delta=flowerEntry(w,a.id).blooms-(before[a.id]||0);if(delta<=0)continue;
  const old=flowerColorCount(w,a.id);e.colors[a.id]=old+delta;
  if(old<3)events.push(a.name+'：新しい花色（'+FLOWER_COLORS[flowerIndex(a.id)][flowerColor(w,a.id)]+'）');
 }
 if(mode==='auto'){const f=FLOWER_FACILITIES.find(x=>flowerCanExpand(w,x));if(f)events.push(flowerExpand(w,f.id))}
 return events
}
function validFlowerDecor(w){
 if(w.flowerDecor===undefined)return true;const e=w.flowerDecor,obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),integer=n=>Number.isSafeInteger(n)&&n>=0;
 if(!obj(e)||!obj(e.levels)||!obj(e.colors)||!integer(e.spent)||e.spent>flowerTotals(w).seeds)return false;
 if(!Object.entries(e.levels).every(([id,n])=>FLOWER_FACILITIES.some(f=>f.id===id&&w.total>=f.unlock)&&integer(n)&&n<=2))return false;
 if(!Object.entries(e.colors).every(([id,n])=>flowerLiving(id)&&w.seen.includes(id)&&integer(n)&&n<=flowerEntry(w,id).blooms))return false;
 return e.spent===FLOWER_FACILITIES.reduce((sum,f)=>{const l=flowerFacilityLevel(w,f.id);return sum+f.cost*l*(l+1)/2},0)
}
function flowerDecorText(w){return '種の在庫 '+flowerSeedStock(w)+' ／ 累計採種 '+flowerTotals(w).seeds+' ／ 使用 '+flowerDecor(w).spent+' ／ 花色 '+flowerColorTotal(w)+'/21'}
function flowerFacilityText(w){return FLOWER_FACILITIES.map(f=>f.name+' Lv.'+flowerFacilityLevel(w,f.id)+'/2'+(w.total<f.unlock?'（あと'+(f.unlock-w.total)+'回で解放）':flowerFacilityLevel(w,f.id)===2?'（完成）':'（次：種'+flowerCost(w,f)+'）')).join(' ／ ')}
function flowerColorText(w){return items('flowers').filter(a=>flowerLiving(a.id)&&w.seen.includes(a.id)).map(a=>a.name+'：'+(FLOWER_COLORS[flowerIndex(a.id)].slice(0,Math.min(3,flowerColorCount(w,a.id))).join('・')||'新規花色記録なし')).join(' ／ ')||'新しい開花から花色を記録します。'}
function flowerMilestones(w){return {collected:items('flowers').every(a=>w.seen.includes(a.id)),bloomed:items('flowers').filter(a=>flowerLiving(a.id)).every(a=>flowerEntry(w,a.id).blooms>0),colors:flowerColorTotal(w)===21,expanded:FLOWER_FACILITIES.every(f=>flowerFacilityLevel(w,f.id)===2),fullBloom:items('flowers').filter(a=>flowerLiving(a.id)).every(a=>w.seen.includes(a.id)&&flowerEntry(w,a.id).units>=8)}}
function flowerGoal(w){const m=flowerMilestones(w);if(!m.bloomed)return '次の目標：7種類すべての開花を記録しよう。';if(!m.expanded)return '次の目標：4施設をLv.2に整備しよう。';if(!m.colors)return '次の目標：全21花色を集めよう。';if(!m.collected)return '次の目標：残りの収集枠を見つけよう。';return '全4継続目標達成！ '+(m.fullBloom?'満開・採種後の庭園です。':'再び全7種類を開花・採種後にしよう。')}


const FLOWER_SEASONS=Object.freeze({spring:'春',summer:'夏',autumn:'秋',winter:'冬'});
const FLOWER_WEATHERS=Object.freeze({sun:'晴れ',cloud:'曇り',rain:'雨',snow:'雪',off:'演出なし'});
// Seasonal highlight is a fictional display rule, not a flowering calendar.
const FLOWER_SEASON_HIGHLIGHTS=Object.freeze({spring:[1,2,5,6],summer:[3,4,7],autumn:[2,5],winter:[]});
function flowerClimate(total,season='cycle',weather='auto',quality='standard'){
 const n=Number.isFinite(total)?Math.max(0,total):0,s=Object.hasOwn(FLOWER_SEASONS,season)?season:Object.keys(FLOWER_SEASONS)[Math.floor(n/12)%4];
 const w=Object.hasOwn(FLOWER_WEATHERS,weather)?weather:['sun','cloud','sun',s==='winter'?'snow':'rain'][Math.floor(n/4)%4];
 return {season:s,weather:w,quality:quality==='light'?'light':'standard'}
}
function flowerClimateText(e){return FLOWER_SEASONS[e.season]+'・'+FLOWER_WEATHERS[e.weather]}
function flowerHighlight(o,e){return o.lifeStage==='bloom'&&(FLOWER_SEASON_HIGHLIGHTS[e?.season]||[]).includes(flowerIndex(o.id))}
function flowerVisitorPlan(objects,day,env={},mode='on'){
 if(mode==='off'||!['day','dawn','dusk'].includes(day)||env.season==='winter'||['rain','snow'].includes(env.weather))return [];
 const blooms=objects.filter(o=>flowerLiving(o.id)&&o.lifeStage==='bloom').sort((a,b)=>flowerIndex(a.id)-flowerIndex(b.id));
 const limit=env.quality==='light'?1:3,visitors=[];
 for(const [i,o] of blooms.slice(0,limit).entries()){
  const bee=i%2===1;
  visitors.push({id:o.id,kind:bee?'bee':'butterfly',x:Math.min(760,Math.max(40,o.x*8+18)),y:Math.max(24,o.y*3.5-69),phase:i});
 }
 return visitors
}
function flowerMotionAllowed(s){return s.theme==='flowers'&&!s.off&&s.flowerEnv?.quality!=='light'&&['natural','active'].includes(s.motion)&&!s.flowerPaused&&!['準備中','一時停止','終了','デモ停止'].includes(s.status)}
function flowerEnvironmentStatus(w,day,e,mode){
 const objects=flowerResidents(w),plan=flowerVisitorPlan(objects,day,e,mode),highlight=objects.filter(o=>flowerHighlight(o,e));
 return flowerClimateText(e)+' ／ '+(highlight.length?'季節の見頃演出：'+highlight.map(o=>o.name).join('・'):'見頃演出なし')+' ／ '+(mode==='off'?'訪花OFF':plan.length?'訪花：'+plan.map(o=>o.kind==='bee'?'ハチ':'チョウ').join('・'):'訪花なし')
}
// One bounded overlay, reused until the list of visitors or fountain changes.
function renderFlowerLife(world,s,day){
 let layer=world.querySelector('.flower-life');
 if(s.theme!=='flowers'||s.off){layer?.remove();return}
 const plan=flowerVisitorPlan(s.objects||[],day,s.flowerEnv||{},s.flowerLifeMode),fountain=Math.min(2,Math.max(0,Number(s.flowerLevels?.fountain)||0));
 if(!plan.length&&!fountain){layer?.remove();return}
 if(!layer){layer=townLifeNode('svg',{class:'flower-life',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});world.append(layer)}
 layer.setAttribute('data-moving',flowerMotionAllowed(s)?'yes':'no');
 const key=JSON.stringify([plan,fountain]);if(layer.getAttribute('data-key')===key)return;layer.setAttribute('data-key',key);
 const N=(tag,attrs)=>townLifeNode(tag,attrs),children=[];
 for(const a of plan){
  const g=N('g',{transform:'translate('+a.x+' '+a.y+')'}),body=N('g',{class:'flower-visitor '+a.kind,'data-phase':a.phase});
  if(a.kind==='bee'){
   body.append(N('ellipse',{cx:-3,cy:-5,rx:5,ry:4,fill:'#e8f3f0',opacity:.88}),N('ellipse',{cx:3,cy:-5,rx:5,ry:4,fill:'#e8f3f0',opacity:.88}),N('ellipse',{cx:0,cy:0,rx:7,ry:4,fill:'#dfb85c',stroke:'#766c4b','stroke-width':.8}),N('path',{d:'M-3 -3v6M1 -4v8',stroke:'#6c624b','stroke-width':1.8}),N('circle',{cx:7,cy:0,r:2.6,fill:'#625d4b'}))
  }else{
   body.append(N('path',{d:'M0 0Q-13 -17 -16 -4Q-15 6 -4 5Q-11 13 -3 12L0 4L3 12Q11 13 4 5Q15 6 16 -4Q13 -17 0 0Z',fill:a.phase?'#c3abd4':'#e4b9a0',stroke:'#8b777f','stroke-width':.9}),N('path',{d:'M0 -5V7M0 -5l-3 -5M0 -5l3 -5',stroke:'#675f64','stroke-width':1.1,fill:'none'}))
  }
  g.append(body);children.push(g)
 }
 if(fountain){const g=N('g',{class:'flower-water'});for(let i=0;i<fountain*3;i++)g.append(N('circle',{cx:378+i*9,cy:111+i%2*7,r:1.6,fill:'#e9f8f6',opacity:.9}));children.push(g)}
 layer.replaceChildren(...children)
}


/* Garden rescue: preserve the original draw when OFF; never award extra seeds. */
function flowerDrawDistribution(w,weights){
 const pool=flowerCandidates(w.total).map(i=>items('flowers')[i]),kinds=[...new Set(pool.map(a=>a.rarity))],sum=kinds.reduce((n,k)=>n+weights[k],0),out=Object.fromEntries(pool.map(a=>[a.id,0]));
 function spread(list,p){const fresh=list.filter(a=>!w.seen.includes(a.id)),valid=fresh.length?fresh:list;for(const a of valid)out[a.id]=p/valid.length}
 if(!sum)spread(pool,1);else for(const k of kinds)spread(pool.filter(a=>a.rarity===k),weights[k]/sum);
 return pool.map(a=>({...a,prob:out[a.id]}))
}
function flowerRemainingSeeds(w){
 const cost=FLOWER_FACILITIES.reduce((sum,f)=>{const l=flowerFacilityLevel(w,f.id);return sum+f.cost*(3-l*(l+1)/2)},0);
 return Math.max(0,cost-flowerSeedStock(w))
}
function validFlowerRescue(w){
 const v=w.flowerRescue;if(v===undefined)return true;
 return !!v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&['discovery','replant'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0&&v[k]<=100&&v[k]<=w.total)
}
function flowerRescuePlan(w,weights,mode='off',threshold=20){
 const settings=townRescueSettings(mode,String(threshold??'').trim()===''?20:threshold),base=flowerDrawDistribution(w,weights),need=flowerRemainingSeeds(w);
 const eligible=base.filter(a=>a.prob>0&&weights[a.rarity]>0),discovery=eligible.filter(a=>!w.seen.includes(a.id));
 const ready=eligible.filter(a=>flowerLiving(a.id)&&w.seen.includes(a.id)&&flowerEntry(w,a.id).units===12);
 const colors=ready.filter(a=>flowerColorCount(w,a.id)<3);
 const replant=colors.length?colors:need>0?ready:[];
 const counts=w.flowerRescue||{discovery:0,replant:0};
 const chance=(pool,k)=>!pool.length||settings.mode==='off'?0:settings.mode==='fixed'?Number(counts[k]>=settings.threshold):Math.min(1,counts[k]/settings.threshold);
 const d=chance(discovery,'discovery'),p=chance(replant,'replant');
 const current=base.map(a=>({...a,prob:d*(discovery.some(x=>x.id===a.id)?1/discovery.length:0)+(1-d)*p*(replant.some(x=>x.id===a.id)?1/replant.length:0)+(1-d)*(1-p)*a.prob}));
 return {...settings,discovery,replant,counts,d,p,current,need}
}
function flowerRescueDraw(w,weights,rng=Math.random,mode='off',threshold=20){
 if(mode==='off')return flowerDraw(w,weights,rng);
 const p=flowerRescuePlan(w,weights,mode,threshold);
 for(const [chance,pool] of [[p.d,p.discovery],[p.p,p.replant]])if(chance>0&&(chance===1||rng()<chance))return pool[Math.floor(rng()*pool.length)];
 return flowerDraw(w,weights,rng)
}
function flowerRescueRecord(w,p,id,{manual=false,fresh=false}={}){
 if(manual)return;
 if(p.mode==='off'){if(w.flowerRescue)w.flowerRescue={discovery:0,replant:0};return}
 w.flowerRescue={discovery:fresh||!p.discovery.length?0:Math.min(100,p.counts.discovery+1),replant:p.replant.some(a=>a.id===id)||!p.replant.length?0:Math.min(100,p.counts.replant+1)}
}
function flowerBalanceText(p){
 return p.mode==='off'?'救済OFF（従来の抽選）':'未発見救済：'+p.counts.discovery+'回・次回 '+Math.round(p.d*100)+'% ／ 再栽培救済：'+p.counts.replant+'回・未発見救済が出なかった場合 '+Math.round(p.p*100)+'%'
}
function flowerBalanceWarning(w,weights,p){
 const all=items('flowers'),positive=all.some(a=>weights[a.rarity]>0),missing=all.filter(a=>!w.seen.includes(a.id)&&weights[a.rarity]===0),blocked=all.filter(a=>flowerLiving(a.id)&&weights[a.rarity]===0&&flowerColorCount(w,a.id)+(w.seen.includes(a.id)&&flowerEntry(w,a.id).units<8?1:0)<3);
 const notes=['全施設整備までの不足種：'+p.need+'個','未収集花色：'+(21-flowerColorTotal(w))+'色'];
 if(!positive)notes.push('全候補のレア重みが0：代替抽選。救済対象なし。');
 else{if(missing.length)notes.push('0%設定で全解放後に未発見のまま残る枠：'+missing.map(a=>a.name).join('・'));if(blocked.length)notes.push('0%設定で全解放後の花色完成が困難：'+blocked.map(a=>a.name).join('・')+'（育成中の花は成長可能）')}
 return notes.join(' ／ ')
}


const FLOWER_GOALS=Object.freeze({collected:'全9枠を発見',bloomed:'7種類すべての開花',colors:'全21花色を収集',expanded:'全4施設をLv.2に整備'});
const FLOWER_TITLES=Object.freeze({collected:'庭園の探検家',bloomed:'七つの花の育て手',colors:'花色の調べ',expanded:'庭園の設計士'});
function flowerTitleIds(w){const m=flowerMilestones(w);return Object.keys(FLOWER_GOALS).filter(k=>m[k])}
function flowerRecordTitles(w,prior,date=new Date().toISOString()){
 const fresh=flowerTitleIds(w).filter(k=>!prior.includes(k));
 if(!fresh.length)return [];
 const dates=w.flowerTitleDates??={};for(const k of fresh)dates[k]??=date;
 return fresh.map(k=>FLOWER_TITLES[k])
}
function validFlowerTitles(w){
 if(w.flowerTitleDates===undefined)return true;
 const dates=w.flowerTitleDates,earned=flowerTitleIds(w);
 return !!dates&&typeof dates==='object'&&!Array.isArray(dates)&&Object.entries(dates).every(([k,v])=>earned.includes(k)&&typeof v==='string'&&Number.isFinite(Date.parse(v)))
}
function flowerLongGoal(w){
 const base=flowerGoal(w);if(flowerTitleIds(w).length!==4)return base;
 const n=flowerTotals(w).blooms,next=(Math.floor(n/10)+1)*10;
 return base+' 次の長期目標：累計開花'+next+'回。';
}
