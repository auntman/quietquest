'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['insect-candidates','insect-trial','insect-class'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
// Exercise actual draws and a second fixture with both optional sources
// suppressed, so a lucky draw cannot mask a missing level reward.
const isolated=source.replace('if(e()<.15)award(z,b,e,false);','')
 .replace('if(z.visits%5===0)award(z,b,e,true);','');
assert(!isolated.includes('award(z,b,e,'));
for(const code of [source,isolated]){
const [lab,{materials,pools}]=vm.runInNewContext(code+';[InsectTrial,InsectCandidates]',{document:{getElementById:()=>({})}});
for(const manual of [true,false])for(let seed=0;seed<32;seed++){
 const s=lab.fresh(seed);
 for(let area=0;area<5;area++){
  // Isolate each region from unlock timing; the whole route is tested separately.
  s.open=Math.max(s.open,area+1);
  const z=s.zones[area],initial=z.level;
  for(let n=0;n<13;n++){
   const prior=z.level,owned=z.owned.slice();
   s.time+=60;
   lab.lessonDraw(s,area*10+n%5);
   if(manual&&n===1)for(const id of [...z.placed])lab.act(s,[1,area,id]);
   assert.equal(new Set(z.owned).size,z.owned.length);
   assert(owned.every(id=>z.owned.includes(id)));
   assert(z.owned.every(id=>pools[area].includes(id)));
   if(z.level>prior&&owned.length<pools[area].length)assert(z.owned.length>owned.length);
   if(code===isolated)assert.equal(z.owned.length,z.level-initial);
   if(n===8){
    assert.equal(z.level,4);
    assert(new Set(z.owned.map(id=>materials[id][1])).size>=2);
   }
  }
  if(manual){
   assert.equal(z.level,4);
   lab.act(s,[1,area,-1]);
  }
  assert.equal(z.level,5);
  assert(lab.categories(z)>=2);
 }
}
// Full automatic route, with no area forced. In the isolated fixture
// check progression, not replay compatibility with the production PRNG.
for(let seed=0;seed<32;seed++){
 const s=lab.fresh(seed);
 for(let i=0;i<700;i++){s.time+=60;lab.lessonDraw(s)}
 assert.equal(s.open,6);
 assert(s.zones.every(z=>z.level===5));
}
}
console.log('PASS level rewards, category coverage, retained ownership and automatic placement recovery');
