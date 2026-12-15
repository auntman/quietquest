'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),files=["themes.js","growth.js","world-records.js","safari.js","aquarium.js","audio.js","profile-transfer.js","events.js","habitats.js","app.js"];
const code=files.map(p=>fs.readFileSync(path.join(root,p),'utf8').split('const VIEW=')[0]).join('\n');
const app=vm.createContext({location:{pathname:'/'},performance,crypto:require('node:crypto').webcrypto});vm.runInContext(code,app);
vm.runInContext("const assert=(v,m)=>{if(!v)throw Error(m)};\nconst keys=['safari','aquarium','insects','ice'];\nlet areaCount=0;\nfor(const key of keys){const areas=habitatAreas(key),thresholds=HABITAT_UNLOCKS[key];assert(areas.length===thresholds.length,key+' lengths');for(let i=0;i<areas.length;i++){areaCount++;const a=areas[i],n=thresholds[i];assert(habitatUnlocked(key,n).includes(a),'unlocked');assert(habitatSelected(key,n,a.background)===a,'selected');if(n>0)assert(habitatSelected(key,n-1,a.background)!==a,'locked');assert(habitatFromState(key,0,a.background)===a,'projection');const list=habitatCandidates(key,a);assert(list.length===a.species.length&&list.every(x=>x.id.startsWith(key+'-')),'candidate');for(let j=0;j<100;j++){const result=habitatDraw(a,items(key),DEFAULT_R,()=>j/100);assert(list.some(x=>x.id===result.id),'draw')}const w={total:n,seen:list.map(x=>x.id),objects:[]};const before=JSON.stringify(w),res=habitatResidents(key,w,a);assert(res.length===list.length,'return residents');assert(res.every(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)),'layout');assert(JSON.stringify(w)===before,'no mutation');const outside=items(key).find(x=>!a.species.some(i=>x.id===key+'-'+i));if(outside){w.objects=[{...outside,serial:'manual'}];assert(!habitatResidents(key,w,a,'manual').some(o=>o.serial==='manual')&&w.objects[0].serial==='manual','outside manual preserved off scene')}}}\nassert(habitatSelected('forest',100,'auto')===null,'forest unchanged');assert(habitatSelected('town',100,'auto')===null,'other unchanged');\nassert(habitatDraw(SAFARI_AREAS[0],items('safari'),DEFAULT_R,()=>0,['safari-0']).id!=='safari-0','unseen priority');\nassert(areaCount===9,'nine areas');",app);
console.log('Habitat regression checks passed.');
vm.runInContext(`
for (const key of keys) {
 const list=items(key),all=new Set();
 for(const area of habitatAreas(key)){
  const seen=[];
  for(let i=0;i<=100;i++)for(let j=0;j<10;j++){
   let step=0;
   const {animal,extra}=habitatEncounter(area,list,DEFAULT_R,seen,()=>step++%2?j/10:i/101);
   assert(!HABITAT_EXTRAS.has(animal.id),'main slot '+animal.id);
   if(habitatSection(animal.id)==='生き物')assert(animal.rarity<4,'four levels');
   all.add(animal.id);
   if(extra){
    assert(HABITAT_EXTRAS.has(extra.id),'bonus');
    all.add(extra.id);
   }
  }
  assert(!seen.length,'draw has no side effects');
 }
 assert(list.every(a=>all.has(a.id)),'reachability '+key);
}
assert(!iceDrawArea(habitatAreas('ice')[0],'day').species.includes(7),'no daytime aurora');
assert(habitatResponse({id:'insects-2',lifeStage:'egg'})==='still','eggs');
assert(habitatResponse({id:'aquarium-2'})==='still','coral');
`,app);
