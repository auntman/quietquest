'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const lab=vm.runInNewContext(fs.readFileSync('safari-route-lab.js','utf8')+';SafariLab');
const honors=vm.runInNewContext(fs.readFileSync('safari-honors.js','utf8')+';safariHonors');
const s=lab.fresh(12);
const earned=()=>honors(lab,s).goals.map(r=>r[2]);
assert.equal(earned().filter(Boolean).length,0);
let seed=19;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let n=0;n<500;n++){
 lab.step(s,'auto','fixed',random);
 s.ready.forEach((record,i)=>{if(record&&!s.observed[i])s.observed[i]=s.total});
 if(lab.complete(s))break;
}
assert(earned()[7]&&!earned()[8]&&!earned()[9]);
const copy=JSON.stringify(lab.exportTrial(s));
assert.deepEqual(honors(lab,s),honors(lab,lab.restore(JSON.parse(copy))));
assert.equal(JSON.stringify(lab.exportTrial(s)),copy);
s.observed[2]=0;
for(let n=0;n<500;n++)lab.step(s,'auto','fixed',random);
assert(!earned()[7]&&earned()[8]&&!earned()[9]);
s.bonus.found.fill(1);
assert(!earned()[7]&&earned()[8]&&earned()[9]);
s.observed[2]=s.total;
assert(earned().every(Boolean));
assert.match(honors(lab,s).next,/見比べ/);
console.log('PASS independent world, 40, 48 and restore');
