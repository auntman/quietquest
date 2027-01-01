'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['insect-candidates','insect-trial','insect-class'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
const [lab,lesson]=vm.runInNewContext(source+';[InsectTrial,InsectClass]',{document:{getElementById:()=>({})}});
let early=false;
for(let seed=0;seed<12;seed++){
 const s=lab.fresh(seed),events=[];
 for(let n=1;n<=700;n++){
  s.time=n*60;lab.lessonDraw(s);events.push([n*60000,0,s.last.i,0]);
 }
 const d={format:'QQ-insect-lesson-1',seed,events,ms:42000000,startAt:0};
 const a=lesson.restore(d);
 if(seed===1){
  const empty=lesson.restore({...d,events:[]});
  for(let j=0;j<7;j++){
   const view={focus:0,exhibit:'album-'+j};
   assert(a.finds[j].draw>0);
   assert.equal(lesson.frame({...a,...view},false).entry,j);
   assert.equal(lesson.frame({...a,...view},true).entry,undefined);
   assert.equal(lesson.frame({...empty,...view},false).entry,undefined);
  }
 }
 assert(a.earned.finish);
 assert.equal(Object.keys(a.proof).length,4);
 assert(!a.earned.legend);
 const n=a.earned.finish.index;
 const prior=lesson.restore({...d,events:events.slice(0,n-1)});
 assert(!prior.earned.finish);
 const at=lesson.restore({...d,events:events.slice(0,n)});
 assert(at.earned.finish&&at.s.zones.every(z=>z.level===5));
 early||=at.s.size<50;
 const old=lesson.restore({...d,startAt:undefined});
 assert(!old.earned.finish&&!old.earned.first.at);
 assert.throws(()=>lesson.validateRounds([{...d,events:[]}]));
 assert.throws(()=>lesson.restore({...d,dates:{legend:1}}));
 assert.throws(()=>lesson.restore({...d,dates:{first:-1}}));
 assert.throws(()=>lesson.restore({...d,startAt:701}));
 lesson.validateRounds([d]);
}
assert(early,"ordinary completion should be possible before all 50");
console.log('12 seeded runs, exact completion boundaries and invalid archives PASS', {early});
