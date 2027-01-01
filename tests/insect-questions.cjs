// Inspect every reachable step without changing any saved discovery or growth record.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const [lab,d]=vm.runInNewContext(['insect-candidates','insect-trial'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n')+';[InsectTrial,InsectCandidates]');
const rows=[['試験仮番号','種','段階','環境素材','配置時の比較課題','未配置時','判定範囲']];
for(let i=0;i<50;i++){
 const s=lab.fresh(1);
 s.seen[i]=1;s.joined[i]=0;
 const f=lab.field(s,i),zone=s.zones[f.zone],questions=new Set();
 assert(d.pools[f.zone].includes(f.material));
 for(const [step,time] of [0,600,1500,2400,3600].entries()){
  if(step===3&&f.steps.length===3)continue;
  s.time=time;zone.placed=[];
  assert.equal(lab.field(s,i).challenge,null);
  zone.placed=[f.material];
  const snapshot=JSON.stringify(s),v=lab.field(s,i);
  assert.equal(v.step,step);
  assert.equal(JSON.stringify(s),snapshot);
  assert(v.challenge&&v.task&&!questions.has(v.challenge),d.species[i][0]);
  if(step===4)assert.doesNotMatch(v.challenge,/幼虫|蛹|食べ跡/);
  questions.add(v.challenge);
  rows.push(['INS'+String(i+1).padStart(2,'0'),d.species[i][0],['卵','幼虫前期','幼虫後期','蛹','成虫'][step],d.materials[v.material][0],v.challenge,'非表示','共通ロジック・生態未承認']);
 }
}
const csv=rows.map(row=>row.map(v=>JSON.stringify(v)).join(',')).join('\n')+'\n';
const path='docs/insect-review/questions-08188.csv';
if(process.argv.includes('--write'))fs.writeFileSync(path,csv);
else assert.equal(fs.readFileSync(path,'utf8'),csv);
console.log('PASS staged prompts and hidden comparisons');
