const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const T=vm.runInNewContext(fs.readFileSync('aquarium-environment.js','utf8')+';AquariumEnvironment');
const w={habitat1:{owned:{AE28:80}},jellyDecor1:{AE28:20},oceanDecor1:{AE28:70}};
const data=T.collect(w);
assert.equal(Object.keys(data).length,1);
assert.equal(data.AE28.first,20);
assert.equal(data.AE28.places.length,3);
T.validate(undefined);
for(const [key,area,rank] of [['AE04','ocean',2],['AE10','ocean',3],['AE08','reef',3],['AE30','jelly',4]]){
  assert.equal(T.award(w,area,rank-1,10),'');
  assert.ok(T.award(w,area,rank,11));
  assert.equal(T.award(w,area,rank,12),'');
  assert.equal(w.marine1.earned[key],11);
}
T.validate(w.marine1);
for(const bad of [{earned:{AE10:-1}},{hidden:{AE04:'1'}},{hidden:{AE28:true}},{earned:{},hidden:{AE10:true}}])assert.throws(()=>T.validate({...w.marine1,...bad}));
console.log('PASS milestones, dates, deduplication, invalid placements');
