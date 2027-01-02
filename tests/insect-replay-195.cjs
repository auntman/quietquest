const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const make=read=>vm.runInNewContext(['insect-candidates.js','insect-trial.js','insect-class.js'].map(read).join('\n')+';[InsectTrial,InsectClass]',{document:{getElementById:()=>({})}});
// Run in a repository with the v0.8.195 commit available. For a verified
// local mirror pass its equivalent baseline commit as the only argument.
const baseline=process.argv[2]||'e39ad9afc9c67ad79fbdfb4317b7e226faa9f876';
assert(/^[a-f0-9]{40}$/.test(baseline));
const [trial,old]=make(f=>execFileSync('git',['show',baseline+':'+f],{encoding:'utf8'}));
const [,now]=make(f=>fs.readFileSync(f,'utf8'));
for (let seed=0;seed<12;seed++){
 const s=trial.fresh(seed),events=[];
 for(let n=1;n<=300;n++){
  s.time=n*60;trial.lessonDraw(s);events.push([n*60000,0,s.last.i,0]);
 }
 for(const version of [1,2]){
  const record={format:'QQ-insect-lesson-'+version,seed,ms:s.time*1000,events:structuredClone(events),startAt:0};
  if(version===2)for(let i=1;i<6;i++)record.events.push([record.ms,4,i,s.zones[i].owned[0]]);
  const raw=JSON.stringify(record);
  const before=old.restore(record),after=now.restore(record);
  assert.equal(JSON.stringify(after.s),JSON.stringify(before.s));
  assert.equal(JSON.stringify(after.earned),JSON.stringify(before.earned));
  assert.equal(JSON.stringify(record),raw);
  assert.equal(after.s.open,6);
 }
}
console.log('PASS synthetic 195 -> working tree replay both formats, placement, progress, earned, unchanged input');
