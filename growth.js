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
const TOWN_SLOTS=Object.freeze([[13,69],[34,69],[56,69],[78,69],[17,90],[38,90],[59,90],[80,90],[50,44]]);
const TOWN_FILES=Object.freeze(['house','park','shop','school','hospital','office','station','museum','city']);
const TOWN_FACTS=Object.freeze(['生活する場所。','遊びや休息、緑のある場所。','品物やサービスを提供する場所。','子どもたちが学ぶ場所。','診療や治療を受ける場所。','仕事や事業の拠点となる建物。','鉄道に乗り降りする場所。','資料を収集し、保存・展示する施設。','ゲーム内の街の発展を表す特別な景観。']);
function townIndex(id){return /^town-[0-8]$/.test(id)?Number(id.slice(5)):-1}
function townArt(id){const i=townIndex(id);return i<0?'':'assets/town/'+TOWN_FILES[i]+'.svg'}
function townKind(id){const i=townIndex(id);return i<0?'':i===8?'街の発展景観（ゲーム表現）':'施設・街区（模式イラスト）'}
function townCandidates(total){return TOWN_UNLOCKS.flatMap((n,i)=>total>=n?[i]:[])}
function townDraw(w,weights,rng=Math.random){return habitatDraw({species:townCandidates(w.total)},items('town'),weights,rng,w.seen)}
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
