'use strict';
// Offline acceptance fixture only. Never replace legacy classroom keys with S-codes.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('safari-growth.js','utf8'),ctx);
const links=vm.runInContext('Object.entries(SAFARI_TRAIL_KEYS)',ctx);
const legacy=new Map(links.map(([legacyId,code])=>[code,legacyId]));
assert.equal(legacy.size,8);
// v0.3 science/species_review.json, matched against route_balance_review v0.1.
const levels=[
 [0,0,2,3,0,1,1,2],[2,1,2,0,0,1,3,0],[1,0,2,0,0,1,3,2],
 [0,1,0,0,2,3,1,2],[2,0,0,1,1,3,0,2]
];
const routeLab=vm.runInNewContext(fs.readFileSync('safari-route-lab.js','utf8')+';SafariLab');
assert.deepEqual([...routeLab.levels],levels.flat());
const areas=['trail','water','woods','ridge','marsh'];
const rows=levels.flatMap((ratings,i)=>{
 assert.deepEqual([...ratings].sort(),[0,0,0,1,1,2,2,3]);
 const source=fs.readFileSync('safari-'+areas[i]+'.js','utf8');
 return ratings.map((level,j)=>{
  const code='S'+String(i*8+j+1).padStart(2,'0');
  const match=source.match(new RegExp(code+":\\['[^']+','([^']+)'"));
  assert(match,code);
  assert(fs.existsSync('assets/safari/'+match[1]+'.webp'),code);
  return {code,level,legacyId:legacy.get(code)};
 });
});
assert.equal(new Set(rows.map(x=>x.code)).size,40);
assert.deepEqual(rows.filter(x=>x.legacyId).map(x=>x.legacyId),
 ['safari-0','safari-6','safari-2','safari-3','safari-7','safari-1','safari-4','safari-5']);
for(let mask=0;mask<512;mask++){
 const seen=Array.from({length:9},(_,i)=>'safari-'+i).filter((_,i)=>mask&(1<<i));
 const save=Object.freeze({seen:Object.freeze(seen)});
 const found=rows.filter(row=>row.legacyId&&save.seen.includes(row.legacyId));
 const retained=save.seen.filter(id=>!found.some(row=>row.legacyId===id));
 assert.deepEqual(retained,mask&256?['safari-8']:[]);
 assert.equal(found.length+retained.length,seen.length);
 assert.equal(rows.filter(row=>!row.legacyId&&found.includes(row)).length,0);
}

// Draft allocation for migration tests only. No application code reads this table.
// Each row follows the review order. Keep index 8 outside the 40 normal entries.
const draft=[
 [0,9,6,10,11,12,13,14],
 [2,3,7,15,16,17,18,19],
 [1,20,4,21,22,23,5,24],
 [25,26,27,28,29,30,31,32],
 [33,34,35,36,37,38,39,40]
].flat().map(n=>'safari-'+n);
assert.equal(new Set(draft).size,40);
assert(!draft.includes('safari-8'));
for(const [i,row] of rows.entries()){
 if(row.legacyId)assert.equal(draft[i],row.legacyId);
 else assert(Number(draft[i].split('-')[1])>=9);
}
vm.runInContext(fs.readFileSync('themes.js','utf8'),ctx);
const previous=vm.runInContext("items('safari')",ctx);
assert.equal(previous.length,9);
assert.equal(previous[8].name,'黄金の幻獣');
for(let mask=0;mask<512;mask++){
 const snapshot=Object.fromEntries(previous.filter((_,i)=>mask&(1<<i)).map((o,i)=>[o.id,{count:i+1,first:'2026-12-18T00:00:00.000Z'}]));
 const expanded=draft.map(id=>snapshot[id]??null);
 assert(expanded.every((record,i)=>rows[i].legacyId||record===null));
 const restored=Object.fromEntries(draft.flatMap((id,i)=>expanded[i]?[[id,expanded[i]]]:[]));
 if(snapshot['safari-8'])restored['safari-8']=snapshot['safari-8'];
 assert.deepEqual(restored,snapshot);
}
console.log('PASS proposed 32 IDs, rollback of all 512 classroom catalog subsets');

// One independent world mask for every catalog mask and its complement.
const project=vm.runInNewContext(fs.readFileSync('tools/safari-projection.js','utf8')+';safariProjection');
const mapping=Object.fromEntries(links);
for(let mask=0;mask<512;mask++){
 const ids=previous.map(o=>o.id);
 const seen=ids.filter((_,i)=>mask&(1<<i));
 const catalog=Object.fromEntries(ids.filter(id=>!seen.includes(id)).map(id=>[id,{count:2,first:'2026-12-17T15:00:00Z'}]));
 const input={format:'QuietQuest-safari-classroom',schema:1,world:{total:seen.length,seen,objects:[]},catalog};
 const v=project(input,mapping);
 assert.equal(v.slots.length,48);
 assert.equal(v.slots.filter(x=>x.record).length,8);
 assert(v.slots.slice(40).every(x=>x.record===null));
 assert.equal(v.retained.id,'safari-8');
 for(const r of [...v.slots.map(x=>x.record).filter(Boolean),v.retained]){
  assert.equal(r.seen,seen.includes(r.id));
  assert.equal(r.catalog?.first,catalog[r.id]?.first);
  assert.equal(r.catalog?.count,catalog[r.id]?.count);
 }
}
assert.throws(()=>project({format:'QQ-safari-lab-3'},mapping));
assert.throws(()=>project({format:'QuietQuest-safari-classroom',schema:1,catalog:{S01:{}}},mapping));
console.log('PASS 48-slot projection, separate catalog/world, no bonus inferred')
