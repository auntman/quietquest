'use strict';
// One original and at most one current descendant per species. Trial rules only.
const SAFARI_NURSERIES={'safari-0':'savanna','safari-1':'woods','safari-2':'water'};
function safariGrowthEnabled(){
 const mode=$('safariStyle').value;
 return mode==='growth'||mode==='lineage';
}
function safariBirth(r,o,area){
 if(!safariGrowing(r)||$('safariStyle').value!=='lineage'||!Object.hasOwn(SAFARI_NURSERIES,o.id)||SAFARI_NURSERIES[o.id]!==area)return null;
 const record=r.world.safariGrowth?.[o.id],prior=record?.family;
 if(!record||record.seconds<5400||record.serial===o.serial||prior&&(prior.seconds<5400||prior.trigger===o.serial))return null;
 const generation=(prior?.generation??1)+1;
 if(!Number.isSafeInteger(generation))return null;
 record.family={generation,seconds:0,trigger:o.serial,bornAt:new Date().toISOString()};
 return record.family;
}
// World objects are a rolling buffer, so retain the original serial separately.
function validSafariGrowth(w){
 const growth=w.safariGrowth;
 if(growth===undefined)return true;
 if(!growth||typeof growth!=='object'||Array.isArray(growth))return false;
 const serials=new Set();
 for(const [id,r] of Object.entries(growth)){
  if(!/^safari-[0-7]$/.test(id)||!w.seen.includes(id)||!r||Array.isArray(r)||
     typeof r.serial!=='string'||!r.serial||r.serial.length>100||serials.has(r.serial)||
     w.objects.some(o=>o.serial===r.serial&&o.id!==id)||
     !Number.isFinite(r.seconds)||r.seconds<0||r.seconds>5400)return false;
  serials.add(r.serial);
  if(r.family!==undefined){
   const f=r.family;
   if(!Object.hasOwn(SAFARI_NURSERIES,id)||r.seconds!==5400||!f||Array.isArray(f)||
      !Number.isSafeInteger(f.generation)||f.generation<2||f.generation>w.total||
      !Number.isFinite(f.seconds)||f.seconds<0||f.seconds>5400||
      typeof f.trigger!=='string'||!f.trigger||f.trigger.length>100||serials.has(f.trigger)||
      w.objects.some(o=>o.serial===f.trigger&&o.id!==id)||
      typeof f.bornAt!=='string'||!Number.isFinite(Date.parse(f.bornAt))||
      new Date(f.bornAt).toISOString()!==f.bornAt)return false;
   serials.add(f.trigger);
  }
 }
 return true;
}
function safariGrowing(r){
 return r.theme==='safari'&&!r.test&&!r.off&&!r.paused&&safariGrowthEnabled();
}
function safariBegin(r,object,manual){
 if(manual||!safariGrowing(r)||!safariJuvenile(object.id))return false;
 const growth=r.world.safariGrowth??={};
 if(growth[object.id])return false;
 growth[object.id]={serial:object.serial,seconds:0};
 return true;
}
function safariAdvance(r,dt,rate){
 if(!safariGrowing(r)||!r.world.safariGrowth||!(dt>0&&dt<=1.25&&rate>0&&rate<=1))return;
 const families=$('safariStyle').value==='lineage';
 for(const record of Object.values(r.world.safariGrowth)){
  if(families&&record.family)record.family.seconds=Math.min(5400,record.family.seconds+dt*rate);
  record.seconds=Math.min(5400,record.seconds+dt*rate);
 }
}
function safariStage(id,seconds){
 if(seconds>=5400-1e-8)return 'grown';
 return id==='safari-2'&&seconds>=1800-1e-8?'junior':'calf';
}
function safariGrowthResidents(w,area,latest){
 const residents=habitatResidents('safari',w,area,latest);
 if(!safariGrowthEnabled()||!w.safariGrowth)return residents;
 const result=residents.slice();
 for(const [id,record] of Object.entries(w.safariGrowth)){
  const stage=safariStage(id,record.seconds);
  if(stage==='grown'){
   if(record.family&&$('safariStyle').value==='lineage'){
    const index=result.findIndex(o=>o.id===id&&o.serial===latest);
    const target=index<0?result.findIndex(o=>o.id===id):index;
    if(target>=0)result[target]={...result[target],safariChild:safariStage(id,record.family.seconds)};
   }
   continue;
  }
  if(!result.some(o=>o.id===id))continue;
  let i=result.findIndex(o=>o.serial===record.serial);
  if(i<0){
   // Prefer a slot of the same kind. Leave a newly announced adult intact.
   i=result.findIndex(o=>o.id===id&&o.serial!==latest);
   if(i<0)continue;
  }
  result[i]={...result[i],serial:record.serial,lifeStage:stage};
 }
 const pairs=result.filter(o=>o.safariChild);
 if(!pairs.length)return result;
 // Keep at most one parent-child group per species. Never trim the save.
 const kinds=new Set(pairs.map(o=>o.id));
 const others=result.filter(o=>!o.safariChild)
  .sort((a,b)=>Number(b.serial===latest)-Number(a.serial===latest)||Number(!!b.lifeStage)-Number(!!a.lifeStage));
 const back=[];
 for(const o of others){
  if(!back.some(x=>x.id===o.id))back.push(o);
 }
 // If only one species is present, retain another adult as a herd companion.
 if(pairs.length===1&&back.length===1&&kinds.has(back[0].id)){
  const companion=others.find(o=>o.serial!==back[0].serial);
  if(companion)back.push(companion);
 }
 const n=Math.min(5,back.length);
 return [
  ...pairs.map((o,i)=>({...o,x:48+(i-(pairs.length-1)/2)*30,y:82})),
  ...back.slice(0,n).map((o,i)=>({...o,x:50+(i-(n-1)/2)*20,y:52}))
 ];

}
function safariGrowthStatus(w){
 const panel=$('safariGrowthStatus');
 const familyMode=$('safariStyle').value==='lineage';
 const help=$('safariFamilyHelp');
 help.hidden=!familyMode;
 panel.hidden=!safariGrowthEnabled();
 if(familyMode&&help.open){
  const log=$('safariFamilyLog');
  const entries=Object.entries(w.safariGrowth||{}).filter(([,r])=>r.family);
  const key=JSON.stringify(entries.map(([id,r])=>[id,r.family.generation,r.family.bornAt]));
  if(log.dataset.key!==key){
   log.dataset.key=key;
   log.replaceChildren(...entries.map(([id,{family:f}])=>el('p','muted',items('safari').find(a=>a.id===id).name+' ／ 誕生 '+(f.generation-1)+'回 ／ 直近 '+new Date(f.bornAt).toLocaleString('ja-JP'))));
   if(!entries.length)log.textContent='まだ誕生記録はありません。';
  }
 }
 if(panel.hidden)return;
 const lines=Object.entries(w.safariGrowth||{}).map(([id,r])=>{
  const active=familyMode&&r.family?r.family:r;
  const stage=safariStage(id,active.seconds);
  const label={calf:'子ども',junior:'若い個体',grown:'おとな'}[stage];
  return items('safari').find(a=>a.id===id).name+'　'+(active.generation?'第'+active.generation+'世代 ':'')+label+'（'+Math.floor(active.seconds/60)+'分）';
 });
 const text=lines.join(' ／ ')||'次の自動発見から育成を始めます。';
 if(panel.textContent!==text)panel.textContent=text;
}
