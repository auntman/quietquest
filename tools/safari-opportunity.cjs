'use strict';
// Isolated trial rules, not loaded by the classroom application or preview.
// Input is a snapshot AFTER a normal discovery, not a save-file schema.
function opportunity(state, event, random=Math.random){
 const ids=new Set(state.species.filter(id=>/^S(0[1-9]|[1-3][0-9]|40)$/.test(id)));
 const unlocked=state.total>=100&&ids.size>=24;
 const result={unlocked,misses:state.misses,award:null};
 if(event.kind!=='normal')return result;
 const pool=[];
 const add=(test,id)=>{if(test&&!state.album.includes(id))pool.push(id)};
 const fantasy=event.area==='stars';
 if(fantasy&&unlocked){
  add(event.time==='evening','F01');
  add(event.time==='night','F02');
  add(event.weather==='afterRain','F03');
  add(['plain','water','woods','ridge','marsh'].every(k=>state.levels[k]===3),'F04');
 }else if(event.area==='plain'){
  add(ids.has('S01')&&ids.has('S02')&&event.transition===true&&event.herdVisible===true,'E01');
  add(ids.has('S03'),'E03');
 }else if(event.area==='water'){
  add(ids.has('S09')&&event.familyVisible===true,'E02');
 }else if(event.area==='woods'){
  add(ids.has('S23'),'E04');
 }
 if(!pool.length)return result;
 const guaranteed=fantasy&&state.misses>=15;
 if(guaranteed||random()<(fantasy ? 0.10 : 0.05)){
  result.award=pool[Math.floor(random()*pool.length)];
  if(fantasy)result.misses=0;
 }else if(fantasy)result.misses++;
 return result;
}
module.exports=opportunity;
