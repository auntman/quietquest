'use strict';
// Developer-only projection of an already validated schema 1 snapshot.
// No new persistent IDs, trial imports or inferred awards. Never loaded by index.html.
function safariProjection(snapshot,links){
 if(snapshot?.format!=='QuietQuest-safari-classroom'||snapshot.schema!==1)throw Error('Wrong source');
 const {world,catalog}=JSON.parse(JSON.stringify(snapshot));
 const inverse=new Map(Object.entries(links).map(([id,code])=>[code,id]));
 const codes=['S','F','E'].flatMap(prefix=>Array.from({length:prefix==='S'?40:4},
  (_,i)=>prefix+String(i+1).padStart(2,'0')));
 const seen=new Set(world?.seen);
 const legacy='safari-8';
 if(inverse.size!==8||Object.keys(links).length!==8||
   Object.entries(links).some(([id,code])=>!/^safari-[0-7]$/.test(id)||!codes.slice(0,40).includes(code))||
   [...seen,...Object.keys(catalog),...Object.keys(world?.safariGrowth||{}),...(world?.objects||[]).map(o=>o.id)]
    .some(id=>id!==legacy&&!Object.hasOwn(links,id)))throw Error('Unmapped legacy record');
 const read=id=>({
  id,seen:seen.has(id),catalog:catalog[id]??null,growth:world?.safariGrowth?.[id]??null,
  objects:(world?.objects||[]).filter(o=>o.id===id)
 });
 return {
  total:world?.total??null,
  slots:codes.map(code=>({code,record:inverse.has(code)?read(inverse.get(code)):null})),
  retained:read(legacy)
 };
}
