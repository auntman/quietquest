'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({});
vm.runInContext(fs.readFileSync('safari-growth.js','utf8'),ctx);
const step=ctx.safariTrialStep,never=()=>assert.fail('unexpected draw');
const init={tries:0,misses:0};
assert.equal(step(init,'','fixed',never),init);
for(const mode of ['off','fixed','gradual']){
 let state=init;
 for(let i=1;i<=15;i++){
  const serial='id'+i;
  state=step(state,serial,mode,()=>.999);
  assert.equal(state.tries,i);
  assert.equal(state.misses,mode==='off'?0:i);
  assert.equal(step(state,serial,mode,never),state);
 }
 const hit=step(state,'id16',mode,mode==='off'?()=>.05:never);
 assert.equal(hit.found,mode!=='off');
 if(hit.found){
  assert.equal(hit.misses,0);
  assert.equal(step(hit,'id17',mode,never),hit);
 }
}
assert.equal(step(init,'id1','off',()=>.04999).found,true);
assert.equal(step({tries:8,misses:8},'id9','gradual',()=>.5).found,true);
assert.equal(step({tries:8,misses:8},'id9','fixed',()=>.5).found,false);
assert.equal(step({tries:8,misses:8},'id9','off',()=>.5).misses,8);
