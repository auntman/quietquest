'use strict';

// One active world and up to 49 archived worlds, local to each theme and profile.
const WORLD_ARCHIVE_LIMIT=49;
function validWorldName(value){
 return typeof value==='string' && !!value.trim() && value.length<=80;
}
function worldIdentity(profile,theme){
 return profile[theme+'Identity'] || {id:'original',name:theme==='aquarium'?'最初の水族館':theme==='park'?'遊園地':theme==='flowers'?'最初の庭園':theme==='farm'?'最初の農場':'最初の街'};
}
function validWorldArchives(profile,theme){
 const list=profile[theme+'Archives'];
 const active=profile[theme+'Identity'];
 const validEntry=e=>isObj(e) && typeof e.id==='string' && !!e.id && validWorldName(e.name);
 if(active!==undefined && !validEntry(active))return false;
 if(list===undefined)return true;
 if(!Array.isArray(list)||list.length>WORLD_ARCHIVE_LIMIT)return false;
 const ids=new Set([worldIdentity(profile,theme).id]);
 for(const entry of list){
  if(!validEntry(entry)||ids.has(entry.id)||!isObj(entry.world))return false;
  ids.add(entry.id);
 }
 return true;
}
function worldTransition(profile,theme,action,{id,name,world}={}){
 const active=worldIdentity(profile,theme);
 const list=profile[theme+'Archives']||[];
 const current=profile.worlds[theme]||makeWorld();
 const label=theme==='aquarium'?'水族館':theme==='park'?'遊園地':theme==='flowers'?'庭園':theme==='farm'?'農場':'街';
 if(action==='rename'){
  if(!validWorldName(name))throw Error(label+'の名前が不正です');
  return {identity:{...active,name},archives:list,world:current};
 }
 if(action==='select'){
  const index=list.findIndex(e=>e.id===id);
  if(index<0)throw Error(label+'が見つかりません');
  const next=list[index],archives=list.slice();
  archives[index]={...active,world:current};
  return {identity:{id:next.id,name:next.name},archives,world:next.world};
 }
 if(!['new','copy','reset','import'].includes(action)||!validWorldName(name)||typeof id!=='string'||!id||id===active.id||list.some(e=>e.id===id)){
  throw Error(label+'の追加情報が不正です');
 }
 const retain=!!profile.worlds[theme]||!!profile[theme+'Identity'];
 if(retain&&list.length>=WORLD_ARCHIVE_LIMIT)throw Error(label+'は最大50件まで保存できます。');
 const next=action==='copy'?structuredClone(current):action==='import'?structuredClone(world):makeWorld();
 return {identity:{id,name},archives:retain?[...list,{...active,world:current}]:list.slice(),world:next};
}
