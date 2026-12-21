'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=name=>fs.readFileSync(name+'.js','utf8');
const legacy=vm.runInNewContext(js('themes')+';items("insects")');
assert.deepEqual(Array.from(legacy,a=>a.id+' '+a.name),'アリ テントウムシ チョウ ハチ コガネムシ バッタ イモムシ ハエ 幻のチョウ 草花 朽ち木'.split(' ').map((name,i)=>'insects-'+i+' '+name));
const [lab,data]=vm.runInNewContext(js('insect-candidates')+js('insect-trial')+';[InsectTrial,InsectCandidates]');
assert.equal(data.species.length,50);
assert.equal(new Set(data.pools.flat()).size,34);
const standard=[0,-1,1];
const run=(s,n)=>{for(let i=0;i<n;i++)lab.act(s,standard)};
const s=lab.fresh(1);
assert.throws(()=>lab.act(s,[0,1,0]));
run(s,2);assert.equal(s.zones[0].level,2);
lab.act(s,[1,0,s.zones[0].owned[0]]);
run(s,30);assert.equal(s.zones[0].placed.length,0);
lab.act(s,[1,0,-1]);assert(s.zones[0].placed.length>=2);
run(s,200);
const json={format:'QQ-insect-trial-1',seed:s.seed,log:s.log};
assert.deepEqual(lab.restore(JSON.parse(JSON.stringify(json))),s);
for(const bad of [null,{}, {...json,seed:-1},{...json,log:[[1,0,14]]},{...json,log:[[0,5,1]]}])assert.throws(()=>lab.restore(bad));
for(let i=1;i<6;i++){
 const [n,k,a,lv,g]=lab.requirements[i],test=lab.fresh(5);
 test.total=n;test.size=k;test.goals.fill(true,0,g);
 for(let j=0;j<a;j++)test.zones[j].level=lv;
 assert(lab.unlocked(test,i));
 for(const field of ['total','size']){test[field]--;assert(!lab.unlocked(test,i));test[field]++}
 test.zones[0].level--;assert(!lab.unlocked(test,i));test.zones[0].level++;
 if(g){test.goals[0]=false;assert(!lab.unlocked(test,i))}
}
const outcomes=[];
for(let seed=1;seed<=100;seed++){
 const w=lab.fresh(seed);
 let reached=null;
 for(let i=0;i<220;i++){
  lab.act(w,standard);
  for(const z of w.zones.slice(0,5))if(z.level>=4)assert(lab.categories(z)>=2);
  if(!reached&&w.goals.every(Boolean)&&w.zones.every(z=>z.level===5))reached=w.total;
 }
 assert.equal(w.zones.slice(0,5).reduce((t,z)=>t+z.visits,0),w.total);
 assert.equal(w.seen.reduce((t,v)=>t+v,0),w.total);
 assert(w.bonus[1].length<=3);
 for(const n of [220,500,2000]){
  run(w,n-w.total);
  outcomes.push([seed,n,reached,new Set(w.zones.flatMap(z=>z.owned)).size,w.size,w.bonus[0].length,w.bonus[1].length]);
 }
}
console.log(JSON.stringify(outcomes));
