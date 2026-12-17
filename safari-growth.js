'use strict';
// Trial mode. One tracked individual per species, keyed by existing discovery ID.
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
 }
 return true;
}
function safariGrowing(r){
 return r.theme==='safari'&&!r.test&&!r.off&&!r.paused&&$('safariStyle').value==='growth';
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
 for(const record of Object.values(r.world.safariGrowth)){
  record.seconds=Math.min(5400,record.seconds+dt*rate);
 }
}
function safariStage(id,seconds){
 if(seconds>=5400-1e-8)return 'grown';
 return id==='safari-2'&&seconds>=1800-1e-8?'junior':'calf';
}
function safariGrowthResidents(w,area,latest){
 const residents=habitatResidents('safari',w,area,latest);
 if($('safariStyle').value!=='growth'||!w.safariGrowth)return residents;
 const result=residents.slice();
 for(const [id,record] of Object.entries(w.safariGrowth)){
  const stage=safariStage(id,record.seconds);
  if(stage==='grown'||!result.some(o=>o.id===id))continue;
  let i=result.findIndex(o=>o.serial===record.serial);
  if(i<0){
   // Prefer a slot of the same kind. Leave a newly announced adult intact.
   i=result.findIndex(o=>o.id===id&&o.serial!==latest);
   if(i<0)continue;
  }
  result[i]={...result[i],serial:record.serial,lifeStage:stage};
 }
 return result;
}
function safariGrowthStatus(w){
 const panel=$('safariGrowthStatus');
 panel.hidden=$('safariStyle').value!=='growth';
 if(panel.hidden)return;
 const lines=Object.entries(w.safariGrowth||{}).map(([id,r])=>{
  const stage=safariStage(id,r.seconds);
  const label={calf:'子ども',junior:'若い個体',grown:'おとな'}[stage];
  return items('safari').find(a=>a.id===id).name+'　'+label+'（'+Math.floor(r.seconds/60)+'分）';
 });
 const text=lines.join(' ／ ')||'次の自動発見から育成を始めます。';
 if(panel.textContent!==text)panel.textContent=text;
}
