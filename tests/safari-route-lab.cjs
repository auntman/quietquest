'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const lab=vm.runInNewContext(fs.readFileSync('safari-route-lab.js','utf8')+';SafariLab');
const s=lab.fresh();
assert.equal(lab.levels.length,40);
assert.throws(()=>lab.step(s,'water','fixed'));
assert.throws(()=>lab.restore({format:'QQ-safari-lab-1',log:[['auto','fixed',4,32]]}));
for(let n=0;n<20;n++){
 assert.equal(lab.level(s,0),n<5?1:2);
 lab.step(s,'plain','fixed',()=>0);
 assert.equal(lab.open(s,1),n+1>=12);
}
assert.equal(s.size,1);
assert.equal(lab.weights(s,[0,1],'fixed')[0],55);
assert.equal(lab.weights(s,[0,2],'fixed')[0],0);
assert(lab.weights(s,[0,2],'ramp')[2]>15);
assert.equal(lab.weights(s,[0,2],'off')[2],15);
assert.equal(lab.step(s,'plain','fixed',()=>0),2);
assert.equal(s.misses,0);
const rescue=JSON.parse(JSON.stringify(s.log));rescue.at(-1)[3]=0;
assert.throws(()=>lab.restore({format:'QQ-safari-lab-1',log:rescue}));
const w=lab.fresh();
lab.step(w,'auto','fixed',()=>0);
const seq=[0,.2];
assert.equal(lab.step(w,'auto','fixed',()=>seq.shift()),1);
let seed=913;
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let n=2;n<500;n++){
 const prior=w.size;
 const i=lab.step(w,'auto','fixed',rng);
 assert(i>=0&&i<40);
 if(n<15)assert.equal(w.last,0);
 if(n===15)assert.equal(w.last,1);
 if(w.last===5)assert.equal(w.size,prior);
 assert.equal(lab.open(w,5),w.total>=100&&w.size>=24);
 if(n===52||n===131){
  const copy=lab.restore({format:'QQ-safari-lab-1',log:w.log});
  assert.deepEqual(copy,w);
 }
}
assert.equal(w.size,40);
assert(lab.keys.every((_,a)=>lab.level(w,a)===3));
assert.equal(w.hits.reduce((a,b)=>a+b),500);
assert.throws(()=>lab.restore({format:'other',log:[]}));
console.log('PASS route, gates, levels, rescue, weighted selection, replay');
