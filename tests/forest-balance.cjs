const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const ctx=vm.createContext({location:{pathname:'/'},performance,crypto:require('node:crypto').webcrypto});
vm.runInContext(fs.readFileSync(path.join(root,'themes.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'events.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'audio.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'world-records.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'app.js'),'utf8').split('const VIEW=')[0],ctx);
const api=vm.runInContext('({makeWorld,forestEnsure,forestActiveArea,forestDraw,forestFinishMiss,forestNextMisses,fantasyEligible,forestAwardLife,seasonalBonus,forestAll48,forestCount,forestComplete,FOREST_ART,FANTASY_ART,FOREST_SEASONS,DEFAULT_R})',ctx);
for(const difficulty of ['standard','easy','hard']){
 const results={forest110:0,forest220:0,normal220:0,seasons220:0,fantasy220:0,all1000:0};
 for(let trial=0;trial<60;trial++){
  let seed=trial+1,w=api.makeWorld();api.forestEnsure(w);
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<1000;i++){
   const area=api.forestActiveArea(w),env={difficulty,day:['dawn','day','dusk','night'][Math.floor(i/3)%4],weather:'sun',season:api.FOREST_SEASONS[Math.floor(i/33)%4]};
   const a=api.forestDraw(w,'auto','guarantee',api.DEFAULT_R,true,rng,env);
   api.forestFinishMiss(w,area,a,api.DEFAULT_R);
   if(api.FANTASY_ART[a.id])w.fantasyMisses=0;
   else{w.forestMisses=api.forestNextMisses(w.forestMisses,a,'guarantee');if(area.key==='secret'&&api.fantasyEligible(w,env).some(x=>!w.seen.includes(x.id)))w.fantasyMisses=(w.fantasyMisses||0)+1}
   api.forestAwardLife(w,a);if(!w.seen.includes(a.id))w.seen.push(a.id);w.total++;
   if(api.FOREST_ART[a.id])api.seasonalBonus(w,area,env,rng);
   if(i===109)results.forest110+=Number(api.forestComplete(w));
   if(i===219){results.forest220+=Number(api.forestComplete(w));results.normal220+=Number(api.forestCount(w.seen)===40);results.fantasy220+=Number(w.seen.filter(id=>api.FANTASY_ART[id]).length===4);results.seasons220+=Number(['47','48','49','50'].every(n=>w.seen.includes('forest-'+n)))}
   if(i>=219&&api.forestAll48(w)){results.all1000++;break}
  }
 }
 console.log(difficulty,JSON.stringify(results));assert.ok(results.all1000>0);
}
