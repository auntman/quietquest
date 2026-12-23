// Deterministic grids exercise tier boundaries and weight by discovery status.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const engine=vm.runInNewContext(fs.readFileSync('fresh-tank.js','utf8')+';FreshTank');
const groups=[['neon','cardinal','guppy','pristella'],['angel','betta','cory'],['honey','glass'],['discus']];
function counts(miss,mode){
  const result=[0,0,0,0];
  for(let i=0;i<100;i++){
    const pick=engine.drawTropical({},miss,mode,()=> (i+.5)/100);
    result[groups.findIndex(group=>group.includes(pick))]++;
  }
  return result;
}
assert.deepEqual(counts(20,'off'),[55,25,15,5]);
assert.deepEqual(counts(19,'fixed'),[55,25,15,5]);
for(const mode of ['fixed','gradual'])assert.deepEqual(counts(20,mode),[0,0,75,25]);
for(let i=0;i<20;i++)assert.ok(counts(i,'gradual')[0]>=counts(i+1,'gradual')[0]);
let known=0;
for(let i=0;i<13;i++){
  let draws=[0,(i+.5)/13];
  if(engine.drawTropical({neon:{}},0,'off',()=>draws.shift())==='neon')known++;
}
assert.equal(known,1);
const row={age:0,auto:1,manual:0,last:1,steps:[1]};
engine.checkTropical({neon:row,cardinal:row,betta:row,guppy:row,angel:{...row,fromEgg:true},cory:{...row,fromEgg:true}});
assert.throws(()=>engine.checkTropical({glass:{...row,fromEgg:true}}));
assert.throws(()=>engine.checkTropical({pristella:row}));
assert.throws(()=>engine.checkTropical({glass:{...row,age:5400}}));
console.log('PASS tropical tiers, rescue, weights and legacy/invalid records');
