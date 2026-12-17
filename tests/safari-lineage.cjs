'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
let mode='lineage';
const ctx=vm.createContext({$:()=>({value:mode}),safariJuvenile:id=>/^safari-[0-7]$/.test(id),habitatResidents:(key,w)=>w.objects});
vm.runInContext(fs.readFileSync('safari-growth.js','utf8'),ctx);
const w={total:8,seen:[],objects:[]},r={theme:'safari',world:w};
for(let i=0;i<8;i++){
 const o={id:'safari-'+i,serial:'found-'+i};
 w.seen.push(o.id);w.objects.push(o);
 assert(ctx.safariBegin(r,o,false));
}
const zones=['savanna','woods','water','water','woods','woods','savanna','water'];
const birth=(i,n,zone=zones[i],event=r)=>ctx.safariBirth(event,{id:'safari-'+i,serial:'d'+i+'-'+n},zone);
const advance=n=>{for(let j=0;j<n;j++)ctx.safariAdvance(r,1,1)};
advance(5399);
assert(!birth(0,1));
advance(1);
for(const key of ['test','off','paused'])assert(!birth(0,1,'savanna',{...r,[key]:true}));
mode='growth';assert(!birth(0,1));mode='lineage';
for(let i=0;i<8;i++){
 assert(!birth(i,2,zones[i]==='water'?'woods':'water'));

 const before=JSON.stringify([w.total,w.seen,w.objects]);
 assert.equal(birth(i,2).generation,2);
 assert(!birth(i,3));
 assert.equal(JSON.stringify([w.total,w.seen,w.objects]),before);
}
assert(ctx.validSafariGrowth(w));
const children=()=>ctx.safariGrowthResidents(w,{},null).map(o=>o.safariChild);
assert.equal(children().filter(Boolean).length,8);
mode='growth';advance(100);assert(!children().some(Boolean));
mode='lineage';assert.equal(w.safariGrowth['safari-0'].family.seconds,0);
advance(1800);
assert.equal(children()[2],'junior');
assert.equal(children()[1],'calf');
advance(3600);assert.equal(children()[2],'grown');
assert(!birth(2,2));
assert.equal(birth(2,3).generation,3);
assert.equal(children()[2],'calf');
const saved=JSON.parse(JSON.stringify(w));
assert(ctx.validSafariGrowth(saved));
for(const bad of [null,{seconds:-1},{generation:1},{generation:3.5},{generation:999},{seconds:5401},{bornAt:'bad'},{trigger:'found-0'}]){
 const b=structuredClone(saved),rec=b.safariGrowth['safari-2'];
 rec.family=bad===null?null:{...rec.family,...bad};
 assert(!ctx.validSafariGrowth(b));
}
for(const rec of Object.values(saved.safariGrowth))delete rec.family;
assert(ctx.validSafariGrowth(saved));
