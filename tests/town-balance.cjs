const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({});
for(const file of ['themes.js','safari.js','town.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),ctx);
const api=vm.runInContext('({townDraw,townImprove,townResidents,townMilestones,validTownWorks})',ctx);
const milestones=[[],[],[]];
for(let trial=1;trial<=100;trial++){
 let seed=trial;
 const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const w={total:0,objects:[],seen:[]};
 const first=[null,null,null];
 for(let i=1;i<=2200;i++){
  const a=api.townDraw(w,[55,25,15,5,1],random);
  if(w.seen.includes(a.id))api.townImprove(w,a.id);else w.seen.push(a.id);
  w.total++;const got=api.townMilestones(w).slice(2);
  got.forEach((m,j)=>{if(m[1]&&first[j]===null)first[j]=i});
  if(first.every(Boolean))break;
 }
 assert(api.validTownWorks(w));assert(api.townResidents(w).length<=12);
 first.forEach((n,j)=>milestones[j].push(n??Infinity));
}
console.log('Median discoveries, 100 seeded trials:',milestones.map(m=>m.sort((a,b)=>a-b)[49]));
