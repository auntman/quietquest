const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const t=vm.runInNewContext(fs.readFileSync('aquarium-special.js','utf8')+';AquariumSpecial');
const w={};
t.validate(undefined);
for(const key of ['gold',null,'constructor',''])assert.equal(t.roll(w,key,()=>0),'');
assert.equal(w.special1,undefined);
for(const rescue of ['fixed','gradual','off']){
 const world={special1:{miss:0,records:{},rescue}};
 for(let i=0;i<15;i++)assert.equal(t.roll(world,'silver',()=>.999),'');
 assert.equal(t.roll(world,'gold',()=>0),'');
 assert.equal(Boolean(t.roll(world,'dance',()=>.999)),rescue!=='off');
 t.validate(world.special1);
}
assert.equal(t.roll(w,'silver',()=>.05),'');
assert.ok(t.roll(w,'silver',()=>.049,123));
assert.equal(t.roll(w,'silver',()=>0,456),'');
assert.equal(w.special1.records.silver,123);
assert.equal(w.special1.miss,0);
for(const x of [{records:{gold:1}},{records:{silver:-1}},{miss:16},{rescue:'bad'}])assert.throws(()=>t.validate({...w.special1,...x}));
console.log('PASS special 5%, rescue, exclusions, timestamp and invalid data');
