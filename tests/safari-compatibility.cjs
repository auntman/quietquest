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
