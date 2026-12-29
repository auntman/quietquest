'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [lab,d]=vm.runInNewContext(['insect-candidates','insect-trial'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+';[InsectTrial,InsectCandidates]');
const state=lab.fresh(1);
const tick=s=>lab.act(s,[0,-1,1]);
assert.throws(()=>lab.act(state,[2,0,0]));
for(let n=0;n<2000;n++)tick(state);
assert.equal(state.size,50);
const old=()=>({seed:1,format:'QQ-insect-trial-1',log:state.log.slice(0,2000)});
const baseline=lab.restore(old());
assert.deepEqual(baseline,state);
assert.equal(Object.keys(state.families).length,0);
for(let i=0;i<50;i++){
 const f=lab.field(state,i);
 assert.ok(f.placed&&f.challenge);assert.ok(d.pools[f.zone].includes(f.material));
 assert.ok(f.adult&&!f.ready);
 assert.throws(()=>lab.act(state,[3,i,1]));
 lab.act(state,[2,i,4]);
 assert.throws(()=>lab.act(state,[2,i,4]));
 lab.act(state,[3,i,1]);
 assert.equal(lab.field(state,i).generation,2);
 assert.throws(()=>lab.act(state,[3,i,2]));
 lab.act(state,[2,i,0]);
}
const h=lab.field(state,0);
assert.ok(h.placed);
lab.act(state,[1,0,0]);
assert.ok(!lab.field(state,0).placed);
assert.equal(state.families[0][1].checks[0].material,0);
lab.act(state,[1,0,-1]);
for(let n=1;n<=65;n++){
 tick(state);tick(baseline);
 if([10,25,40,60].includes(n)){
  for(const id of [0,30]){
   if(n===60&&id===30)continue;
   const step=n===10?1:n===25?2:n===40&&id===0?3:4;
   assert.equal(lab.field(state,id).step,step);
   lab.act(state,[2,id,step]);
   if(step===4)assert.throws(()=>lab.act(state,[3,id,2]));
  }
 }
}
for(const k of ['seen','joined','total','time','goals','bonus','size','miss'])assert.deepEqual(state[k],baseline[k]);
lab.act(state,[3,0,2]);
assert.equal(lab.field(state,0).generation,3);
assert.deepEqual(state,lab.restore(JSON.parse(JSON.stringify({seed:1,format:'QQ-insect-trial-2',log:state.log}))));
assert.throws(()=>lab.restore({...old(),log:state.log}));
console.log('PASS 50 lineages, no retroactive events, material removal, 4 transitions, cooldown, replay and original draw stream');
