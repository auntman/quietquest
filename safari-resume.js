'use strict';
// Opt-in linked trial only. No student data, classroom writes or shared save schema.
function openSafariKeeper(slot,lab,read,apply,advance,archive){
 const message=get('keeperMessage'),retry=get('keeperRetry');
 const inputs=['labMode','labRescue','labClimate','fantasyHelp','specialHelp','labLoad','labSave'];
 let db,revision=0,ready=false,dirty=false,busy=false,blocked=false;
 let queue=0;
 function status(text,error=false){
  message.textContent=text;
  message.classList.toggle('failed',error);
  retry.hidden=!error||blocked||!ready;
 }
 function setControls(disabled){
  for(const id of inputs)get(id).disabled=disabled;
 }
 function save(){
  if(!ready||blocked)return;
  dirty=true;
  if(busy)return;
  busy=true;dirty=false;
  status('端末に保存中です。');
  const record={version:1,revision:revision+1,archive:archive.list(),trial:lab.exportTrial(read()),
   settings:inputs.slice(0,5).map(id=>get(id).value),light:get('skyLight').checked};
  // Clone the mutable log at the same point as the controls.
  const snapshot=structuredClone(record);
  function failure(){
   busy=false;dirty=true;
   if(blocked){setControls(true);get('labSave').disabled=false}
   status(blocked?'別の画面で更新されました。この画面の試験JSONを保存し、開き直してください。':
    '未保存です。直前の保存は維持しています。再試行するか、試験JSONを保存してください。',true);
  }
  try{
   const tx=db.transaction('sessions','readwrite'),store=tx.objectStore('sessions');
   tx.onabort=failure;
   tx.oncomplete=()=>{
    revision=snapshot.revision;busy=false;
    if(dirty)save();
    else status('端末に保存済み　巡回 '+snapshot.trial.log.length+'回');
   };
   const check=store.get(slot);
   check.onsuccess=()=>{
    if(revision===0?check.result!==undefined:check.result?.revision!==revision){
     blocked=true;tx.abort();return;
    }
    store.put(snapshot,slot);
   };
  }catch{failure()}
 }
 function failLoad(){
  blocked=true;setControls(true);
  status('端末の試験記録を開けません。上書きせず連携を停止しました。別画面を閉じ、教師画面から開き直してください。',true);
 }
 function start(saved){
  if(blocked)return;
  try{
   if(saved!==undefined){
    if(saved?.version!==1||!Number.isSafeInteger(saved.revision)||saved.revision<1||
      !Array.isArray(saved.settings)||saved.settings.length!==5||typeof saved.light!=='boolean')throw Error();
    const next=lab.restore(saved.trial);
    saved.settings.forEach((value,i)=>{
     const select=get(inputs[i]);
     if(![...select.options].some(o=>o.value===value))throw Error();
     if(i===0&&!lab.choices(next,value).length)throw Error();
    });
    archive.restore(saved.archive===undefined?[]:saved.archive);
    revision=saved.revision;
    get('skyLight').checked=saved.light;
    apply(next,saved.settings);
   }
   ready=true;setControls(false);
   status(saved?'端末から再開　巡回 '+read().total+'回':'新しい巡回試験です。発見や設定変更で自動保存します。');
   for(const id of [...inputs.slice(0,5),'skyLight'])get(id).addEventListener('change',save);
   get('labNote').textContent='連携準備完了（授業の記録とは別に保存）';
   while(queue>0){queue--;advance(1)}
  }catch{failLoad()}
 }
 get('keeper').hidden=false;
 retry.onclick=save;
 setControls(true);status('端末の巡回試験を確認中です。');
 window.addEventListener('beforeunload',e=>{
  if(dirty||busy){e.preventDefault();e.returnValue=true}
 });
 try{
  if(!slot||typeof slot!=='string')throw Error();
  const open=indexedDB.open('QuietQuest-safari-trial:'+location.pathname,1);
  open.onupgradeneeded=()=>open.result.createObjectStore('sessions');
  open.onerror=open.onblocked=failLoad;
  open.onsuccess=()=>{
   db=open.result;
   db.onversionchange=()=>{db.close();failLoad()};
   const req=db.transaction('sessions').objectStore('sessions').get(slot);
   req.onsuccess=()=>start(req.result);
   req.onerror=failLoad;
  };
 }catch{failLoad()}
 return {save,available:()=>ready&&!blocked&&!busy&&!dirty,receive(){if(blocked)return;if(!ready){queue++;return}advance(1)},
  canImport(){return ready&&!blocked&&!busy&&!dirty&&!read().total}};
}
