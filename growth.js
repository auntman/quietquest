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
 case 'cultivation':score=Math.floor(total/4);break;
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
