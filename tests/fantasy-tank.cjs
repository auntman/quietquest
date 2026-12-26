const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=vm.runInNewContext(fs.readFileSync('fantasy-tank.js','utf8')+';FantasyTank');
const report={total:100};
for(const k of ['fresh','tropical','reef','ocean','jelly'])report[k]={rank:5,count:20,kinds:6};
assert.equal(T.status({...report,total:99}).open,false);
assert.equal(T.status({...report,fresh:{rank:5,kinds:5}}).open,false);
const low={rank:2,kinds:6,count:22};
assert.equal(T.status({...report,fresh:low,reef:low,jelly:low}).open,false);
assert.equal(T.target({...report,jelly:low}),'jelly');
for(const rescue of ['off','fixed','gradual']){
  const f=T.empty(),w={fantasy1:f};
  f.rescue=rescue;
  for(let i=0;i<16;i++){
    assert.equal(T.status(report,f).rank,1+[2,5,9,13].filter(n=>i>=n).length);
    T.visit(w,report,'fresh',()=>.999);
    T.validate(f);
  }
  assert.equal(Object.keys(f.rows).length,rescue==='off'?0:1);
}
const f=T.empty(),w={fantasy1:f};
f.day=true;
T.visit(w,report,'fresh',()=>0);
assert.equal(f.miss,0);
assert.equal(Object.keys(f.decor).length,1);
f.color=true;
T.visit(w,report,'tour',()=>0);
assert.equal(f.focus,'prism');
T.visit(w,report,'reef',()=>.8);
assert.equal(f.miss,0);
f.day=false;
T.visit(w,report,'ocean',()=>.1);
assert.equal(f.miss,1);
T.visit(w,report,'jelly',()=>.099);
assert.equal(f.focus,'manta');
T.validate(undefined);
T.validate(f);
for(const patch of [{miss:-1},{decor:{AE32:2}},{visits:0},{rows:{bad:10}},{focus:'dragon'},{cursor:6},{rescue:'true'}])assert.throws(()=>T.validate({...f,...patch}));
console.log('PASS unlock, progression, eligibility, rescue, routing, validation');
