// Post-unlock fixture. One automatic discovery per tank, including a fantasy visit.
// No special observation bonuses. This measures environment draws, not lesson time.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {E,H,F,Reef,Ocean,Jelly}=vm.runInNewContext(
  ['reef-data','aquarium-habitat','fantasy-tank','aquarium-environment']
    .map(k=>fs.readFileSync(k+'.js','utf8')).join('\n')+
  ';({E:AquariumEnvironment,H:AquariumHabitat,F:FantasyTank,Reef,Ocean,Jelly})');
const routes=E.routes();
assert.deepEqual(Object.keys(routes).sort(),Array.from({length:36},(_,i)=>'AE'+String(i+1).padStart(2,'0')));
const report={total:100};
for(const k of ['fresh','tropical','reef','ocean','jelly'])report[k]={rank:5,kinds:7,count:20};
function draw(w,area,rank,rand){
  if(area==='fantasy')F.visit(w,report,'fresh',rand);
  else if(['fresh','tropical'].includes(area))H.award(w,area,rank,rand);
  else{
    E.award(w,area,rank);
    if(area==='reef')Reef.milestone(w,rank);
    ({reef:Reef,ocean:Ocean,jelly:Jelly})[area].bonus(w,rand);
  }
}
for(const [id,list] of Object.entries(routes)){
  for(const {area,level} of list){
    const w={};
    draw(w,area,level?level-1:5,()=>.15);
    assert.ok(!E.collect(w)[id],id);
    for(let i=0;i<16;i++)draw(w,area,level||5,()=>0);
    assert.ok(E.collect(w)[id],area+id);
  }
}
let seed=153;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const trials=[];
for(let i=0;i<500;i++){
  const w={};let normal,all;
  for(let round=1;round<=500;round++){
    for(const area of ['fresh','tropical','reef','ocean','jelly','fantasy'])draw(w,area,5,rand);
    const ids=Object.keys(E.collect(w));
    if(!normal&&ids.filter(id=>id<'AE33').length===32)normal=round;
    if(ids.length===36){all=round;break}
  }
  assert.ok(normal&&all);
  H.validate(w.habitat1);E.validate(w.marine1);F.validate(w.fantasy1);Reef.validate(w);
  trials.push({normal,all});
}
if(process.argv.includes('--json'))console.log(JSON.stringify(trials));
else console.log('PASS environment routes, thresholds, all 36 in 500 fixed-seed runs');
