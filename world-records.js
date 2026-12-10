'use strict';
// A missing baseline means the world predates per-species timestamps.
function recordForestDiscovery(world,id,previouslySeen,date){
 const records=world.observations??={};
 const row=records[id]??={prior:previouslySeen,count:0,first:date,last:date};
 row.count++;
 row.last=date;
}
function forestObservationText(world,id){
 const row=world.observations?.[id];
 if(!row)return '旧版で発見済み（回数・日時の記録なし）';
 const format=value=>new Date(value).toLocaleString('ja-JP');
 return (row.prior?'旧版で発見済み ／ 更新後 ':'発見 ')+row.count+'回 ／ '+
   (row.prior?'更新後初回 ':'初回 ')+format(row.first)+' ／ 最終 '+format(row.last);
}
function validForestRecords(w){
 const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
 const positive=n=>Number.isSafeInteger(n)&&n>=0;
 if(w.observations!==undefined&&(!w.observations||typeof w.observations!=='object'||Array.isArray(w.observations)||Object.entries(w.observations).some(([id,r])=>!w.seen.includes(id)||!r||typeof r.prior!=='boolean'||!positive(r.count)||r.count===0||!date(r.first)||!date(r.last))))return false;
 return w.activities===undefined||(Array.isArray(w.activities)&&w.activities.every(r=>r&&date(r.date)&&typeof r.name==='string'&&positive(r.seconds)&&positive(r.auto)&&positive(r.manual)));
}
