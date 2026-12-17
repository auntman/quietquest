'use strict';
const assert=require('node:assert/strict');
const trial=require('../tools/safari-opportunity.cjs');
const species=Array.from({length:24},(_,i)=>'S'+String(i+1).padStart(2,'0'));
const base={species,total:100,album:[],misses:0,levels:{}};
const night={kind:'normal',area:'stars',time:'night'};
const fail=()=>assert.fail('ineligible event consumed RNG');
for(const state of [{...base,total:99},{...base,species:[...species.slice(1),'S02','S41','F01','E01']}]){
 assert.equal(trial(state,night,fail).unlocked,false);
}
let state=base;
for(let i=1;i<=15;i++){
 const r=trial(state,night,()=>0.10);
 assert.deepEqual(r,{unlocked:true,misses:i,award:null});
 state={...state,misses:r.misses};
}
for(const kind of ['manual','demo','view','test']){
 assert.equal(trial(state,{...night,kind},fail).misses,15);
}
assert.equal(trial({...state,album:['F02']},night,fail).misses,15);
assert.equal(trial(state,{...night,time:'day'},fail).misses,15);
assert.deepEqual(trial(JSON.parse(JSON.stringify(state)),night,()=>0.999),{unlocked:true,misses:0,award:'F02'});
const full={...base,levels:{plain:3,water:3,woods:3,ridge:3,marsh:3}};
for(const [event,expected] of [[{time:'evening'},'F01'],[{weather:'afterRain'},'F03'],[{},'F04']]){
 assert.equal(trial(full,{...night,time:'day',...event},()=>0).award,expected);
}
for(const [area,extra,id] of [['plain',{transition:true,herdVisible:true},'E01'],['water',{familyVisible:true},'E02'],['plain',{},'E03'],['woods',{},'E04']]){
 const e={kind:'normal',area,...extra};
 assert.equal(trial(state,e,()=>0).award,id);
 assert.deepEqual(trial(state,e,()=>.05),{unlocked:true,misses:15,award:null});
}
assert.equal(trial(base,{kind:'normal',area:'water'},fail).award,null);
assert.equal(trial({...base,album:['E03']},{kind:'normal',area:'plain',transition:true},fail).award,null);
assert.equal(base.total,100);
assert.deepEqual(base.album,[]);
