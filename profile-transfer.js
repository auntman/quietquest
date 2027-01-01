'use strict';
const TRANSFER_FIELDS={
 catalog:['parkLabCatalog','catalog','eventRecords'], worlds:['aquariumIdentity','aquariumArchives','insect50','insectRounds','safari48','safari48Rounds','parkLab','worlds','forestIdentity','forestArchives','townIdentity','townArchives','farmIdentity','farmArchives','flowersIdentity','flowersArchives'],
 avatars:['avatars'], history:['history'], settings:['config','favorites']
};
function selectedProfileCopy(source,name){
 const keys=Object.keys(TRANSFER_FIELDS).filter(k=>$('carry-'+k).checked);
 if(keys.length===Object.keys(TRANSFER_FIELDS).length)return {...structuredClone(source),id:uid(),name};
 const target=defaultProfile(name);
 for(const key of keys)for(const field of TRANSFER_FIELDS[key]){
  if(Object.hasOwn(source,field))target[field]=structuredClone(source[field]);
 }
 if(keys.includes('catalog')||keys.includes('settings'))target.events=structuredClone(source.events||[]);
 if(keys.includes('catalog')){
  if(!keys.includes('worlds'))SafariAlbum.transfer(source,target);
  else for(const k of ['safariCards','safariPhotos48'])if(source[k])target[k]=structuredClone(source[k]);
 }
 if(!keys.includes('avatars'))delete target.worlds.class;
 return target;
}
function addImportedProfile(q){
 if(run||!writable||data.profiles.length>=50){warn('活動を終了し、セーブ数を49件以下にしてください。');return}
 data.profiles.push(q);lastFinal=null;selectProfile(q.id);
}
function refreshTrash(){
 const entries=data.trash||[],selector=$('trashList');
 selector.replaceChildren(...entries.map(({profile,date})=>new Option(profile.name+' ／ '+new Date(date).toLocaleDateString('ja-JP'),profile.id)));
 $('trashRestore').disabled=!!run||!writable||!entries.length||data.profiles.length>=50;
}
function bindTransfers(){
 $('carryYear').onclick=()=>{
  if(run||!writable)return;
  const name=prompt('新しい年度・学級のセーブ名',p.name+' 次年度')?.trim();
  if(name)addImportedProfile(selectedProfileCopy(p,name.slice(0,80)));
 };
 $('partExport').onclick=()=>{
  if(run||!p)return;
  download('QuietQuest-profile-'+localDateStamp()+'.json',JSON.stringify({format:'QuietQuest-profile',schema:1,profile:selectedProfileCopy(p,p.name)}),'application/json');
 };
 $('partImport').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file||run||!writable)return;
  try{
   if(file.size>80*1024*1024)throw Error('80MBまで読み込めます');
   const item=JSON.parse(await file.text());
   if(item.format!=='QuietQuest-profile'||item.schema!==1)throw Error('部分バックアップを選択してください');
   const q=item.profile;validate({schema:1,active:q.id,profiles:[q],rarity:[...DEFAULT_R]});
   if(run||!writable||!confirm('「'+q.name+'」を別のセーブとして追加しますか？'))return;
   q.id=uid();addImportedProfile(q);
  }catch(error){warn('追加できません：'+error.message)}
 };
 $('trashRestore').onclick=()=>{
  if(run||!writable||data.profiles.length>=50)return;
  const entry=data.trash?.find(x=>x.profile.id===$('trashList').value);if(!entry)return;
  data.trash=data.trash.filter(x=>x!==entry);addImportedProfile(entry.profile);
 };
}
