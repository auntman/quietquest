'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=['insect-candidates','insect-trial','insect-class'].map(f=>fs.readFileSync(f+'.js','utf8')).join('\n');
const [lab,lesson]=vm.runInNewContext(source+';[InsectTrial,InsectClass]',{document:{getElementById:()=>({})}});
const s=lab.fresh(1),record={format:'QQ-insect-lesson-1',seed:1,events:[],ms:0};
for(let j=1;j<=2000;j++){
 record.ms=j*60000;
 s.time=record.ms/1000;
 const chosen=j%11===0?0:null;
 lab.lessonDraw(s,chosen);
 record.events.push([record.ms,chosen===null?0:1,s.last.i,Number(chosen!==null)]);
 if(j===45||j===2000)assert.equal(JSON.stringify(lesson.restore(record).s),JSON.stringify(s));
}
assert.equal(s.size,50);assert.equal(s.open,6);
for(let i=0;i<50;i++){
 const f=lab.field(s,i);
 assert.ok(f.adult&&f.challenge);
 lab.act(s,[2,i,4]);record.events.push([record.ms,2,i,4]);
 lab.act(s,[3,i,1]);record.events.push([record.ms,3,i,1]);
}
assert.equal(JSON.stringify(lesson.restore(record).s),JSON.stringify(s));
for(const row of [[0,0,0,0],[record.ms,2,50,0],[record.ms,3,0,1],[record.ms,0,0,1],[record.ms,4,0,0]]){
 assert.throws(()=>lesson.restore({...record,events:[...record.events,row]}));
}
assert.throws(()=>lesson.restore({format:'QQ-insect-trial-2',seed:1,log:[]}));
console.log('PASS 45 simulated minutes, 2000 events, 50 families, invalid and out-of-order records');
// The current subject wins a visible slot, except that feeding needs the left edge.
const zone={placed:[15,27,28,0]};
assert.deepEqual([...lab.layers(zone,28,true)],[0,28]);
assert.deepEqual([...lab.layers(zone,28)],[28,15]);
assert.deepEqual([...lab.layers(zone,17)],[15,27]);
assert.deepEqual(zone.placed,[15,27,28,0]);
for(const id of Object.keys(lab.scenery).map(Number)){
 assert.ok(fs.existsSync('assets/insects/trail/'+lab.scenery[id]+'.webp'));
 assert.equal(lab.layers({placed:[15,17,id]},id)[0],id);
}

const shore={placed:[23,24,22,29,25]};
assert.deepEqual([...lab.layers(shore,22)],[22,25]);
assert.deepEqual([...lab.layers(shore,23)],[23,29]);
assert.deepEqual([...lab.layers({placed:[22,23]},23)],[23]);
assert.deepEqual([...lab.layers({placed:[24,22]},22)],[22,24]);
assert.deepEqual(shore.placed,[23,24,22,29,25]);
// A mature beetle follows the current placement, even if bark was acquired last.
for(const focus of [10,11]){
 const a=lesson.restore(record);
 a.focus=focus;
 a.s.time+=7200;
 assert.equal(lab.field(a.s,focus).adult,true);
 const z=a.s.zones[1];
 z.placed=[18,17,12];
 const before=JSON.stringify(a);
 assert.equal(lesson.frame(a,false).layers[0],12);
 assert.equal(lesson.frame(a,true).layers,undefined);
 assert.equal(JSON.stringify(a),before);
 z.placed.pop();
 assert.ok(!lesson.frame(a,false).layers.includes(12));
}
assert.equal(lesson.areaLabel({i:10,size:7}),'樹液の雑木林 ・ 発見 7 / 50種');
assert.equal(lesson.areaLabel({i:11,size:7,hide:true}),'');
assert.equal(lesson.areaLabel({i:11,size:7,area:5}),'光の幻想庭園 ・ 発見 7 / 50種');
// Placement is replayed in order, including the draws between edits.
{
 const state=lab.fresh(87),events=[];
 const draw=()=>{
  state.time+=60;lab.lessonDraw(state);
  events.push([state.time*1000,0,state.last.i,0]);
 };
 const edit=(zone,id)=>{
  lab.act(state,[1,zone,id]);events.push([state.time*1000,4,zone,id]);
 };
 draw();draw();edit(0,state.zones[0].owned[0]);
 for(let j=0;j<9;j++)draw();
 assert.equal(state.zones[0].placed.length,0);
 edit(0,-1);
 for(let j=0;j<400;j++)draw();
 assert(state.zones[4].owned.includes(16));
 events.push([state.time*1000,5,4,3]);
 const data={format:'QQ-insect-lesson-2',seed:87,ms:state.time*1000,events};
 const restored=lesson.restore(JSON.parse(JSON.stringify(data)));
 assert.equal(restored.region,3);
 assert.equal(restored.focus,state.last.i);
 assert.equal(JSON.stringify(restored.s),JSON.stringify(state));
 assert.throws(()=>lesson.restore({...data,format:'QQ-insect-lesson-1'}));
 for(const row of [[0,4,0,0],[0,4,0,-1],[0,4,1,1],[0,5,4,2],[0,5,4,999]])
  assert.throws(()=>lesson.restore({...data,events:[row]}));
}
