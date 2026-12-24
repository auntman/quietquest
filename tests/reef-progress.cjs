const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const {FreshTank:F,Reef:R,Ocean:O}=vm.runInNewContext(['reef-data.js','fresh-tank.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')+';({FreshTank,Reef,Ocean})');
for(const [n,k,rank] of [[1,1,1],[2,1,2],[5,2,2],[5,3,3],[9,4,4],[13,4,4],[13,5,5]]){
 const rows=Object.fromEntries(R.ids.slice(0,k).map((id,i)=>[id,{auto:i?1:n-k+1,manual:10}]));
 rows.AQ30={auto:0,manual:45};
 const s=F.summary({reef1:rows,tropical1:rows});
 for(const p of [s.tropical,s.reef,F.summary({ocean1:rows}).ocean]){
   assert.equal(p.rank,rank);assert.equal(p.items.length,rank-1);
   assert.equal(p.count,n);assert.equal(p.kinds,k);
 }
}
const old={freshTank1:{rows:{ayu:{auto:12}}},tropical1:{neon:{auto:16}}};
const before=JSON.stringify(old);
assert.equal(F.summary(old).total,28);
R.validate(old);
assert.equal(JSON.stringify(old),before);
for(const field of [{reef1:{AQ31:{}}},{tankDates1:{reef6:1}},{tankDates1:{unlock28:-1}}])assert.throws(()=>R.validate(field));
for(const id of R.ids){
 const tier=R.tiers[id],subset=R.ids.filter(k=>R.tiers[k]===tier),draws=[[0,.55,.8,.95][tier],(subset.indexOf(id)+.5)/subset.length];
 assert.equal(F.drawTropical({},0,'off',()=>draws.shift(),R.tiers),id);
}
console.log('PASS 5 levels, all reef IDs, legacy totals, invalid milestone data');
const legacy={first:1,last:1,manual:1,auto:0};
R.validate({reef1:{AQ21:legacy}});
assert.equal(R.young('AQ21',legacy),false);
for(const row of [{age:-1},{age:5400},{age:2,grownAt:3},{pairAt:-1},{age:'0'}])
 assert.throws(()=>R.validate({reef1:{AQ21:{...legacy,...row}}}));
assert.throws(()=>R.validate({reef1:{AQ28:{...legacy,age:0}}}));
const env={};
assert.equal(R.bonus(env,()=>.15),'');
assert.equal(R.bonus(env,()=>0),R.decor.AE03);
assert.equal(R.bonus(env,()=>.149),R.decor.AE27);
assert.equal(R.bonus(env,()=>{throw Error('empty draw')}),'');
R.validate(env);
assert.ok(R.layout(env).sand&&R.layout(env).natural);
assert.equal(F.summary(env).total,0);
for(const bad of [{reefMirror1:1},{reefDecor1:{AE27:-1}},{reefDecor1:{AQ40:1}}])assert.throws(()=>R.validate(bad));

for(const id of O.ids){
 const tier=O.tiers[id],subset=O.ids.filter(k=>O.tiers[k]===tier),draws=[[0,.55,.8,.95][tier],(subset.indexOf(id)+.5)/subset.length];
 assert.equal(F.drawTropical({},0,'off',()=>draws.shift(),O.tiers),id);
 R.validate({ocean1:{[id]:legacy},tankDates1:{unlock48:1,ocean5:1}});
}
for(const bad of [{ocean1:{AQ30:legacy}},{ocean1:{AQ31:{...legacy,auto:-1}}},{tankDates1:{ocean6:1}},{ocean1:[]}])assert.throws(()=>R.validate(bad));
console.log('PASS ocean IDs, stages, invalid data');
