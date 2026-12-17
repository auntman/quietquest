'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({$:()=>({value:'growth'}),safariJuvenile:id=>/^safari-[0-7]$/.test(id),habitatResidents:(key,w)=>w.objects});
vm.runInContext(fs.readFileSync('safari-growth.js','utf8'),ctx);
const w={seen:[],objects:[]},r={theme:'safari',world:w};
assert(ctx.validSafariGrowth(w));
const sample={id:'safari-0',serial:'old'};
for(const flag of ['off','paused','test']){
 const disabled={...r,[flag]:true};
 assert.equal(ctx.safariBegin(disabled,sample,false),false);
}
assert(!ctx.safariBegin(r,{id:'safari-8',serial:'fantasy'},false));
assert(!w.safariGrowth);
for(let i=0;i<8;i++){
 const o={id:'safari-'+i,serial:'first'+i};
 w.seen.push(o.id);w.objects.push(o);
 assert(ctx.safariBegin(r,o,false));
 assert(!ctx.safariBegin(r,{...o,serial:'second'+i},false));
}
assert(ctx.validSafariGrowth(w));
for(const flag of ['off','paused','test'])ctx.safariAdvance({...r,[flag]:true},1,1);
ctx.safariAdvance({...r,theme:'forest'},1,1);
ctx.safariAdvance(r,1,.5);ctx.safariAdvance(r,1,.2);
for(const entry of Object.values(w.safariGrowth))assert.equal(entry.seconds,.7);
for(const id of w.seen){
 assert.equal(ctx.safariStage(id,1799),'calf');
 assert.equal(ctx.safariStage(id,1800),id==='safari-2'?'junior':'calf');
 assert.equal(ctx.safariStage(id,5400),'grown');
}
const backup=structuredClone(w);
w.objects=[{...sample,serial:'replacement'}];
const restored=ctx.safariGrowthResidents(w,{},null);
assert.equal(restored[0].serial,'first0');
assert.equal(restored[0].lifeStage,'calf');
assert.equal(w.objects[0].serial,'replacement');
assert(!ctx.safariGrowthResidents(w,{},'replacement')[0].lifeStage);
backup.safariGrowth['safari-1'].serial='first0';
assert(!ctx.validSafariGrowth(backup));
