const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const ctx=vm.createContext({location:{pathname:'/'},performance,crypto:require('node:crypto').webcrypto});
vm.runInContext(fs.readFileSync(path.join(root,'themes.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'events.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'audio.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'world-records.js'),'utf8')+'\n'+fs.readFileSync(path.join(root,'app.js'),'utf8').split('const VIEW=')[0],ctx);
const api=vm.runInContext('({forestEndSeason,forestGameDay,forestWeatherRoll,forestSeasonValue,makeWorld,forestEnsure,forestActiveArea,forestDraw,forestFinishMiss,forestNextMisses,recordFantasyOpportunity,fantasyEligible,forestAwardLife,seasonalBonus,forestAll48,forestCount,forestComplete,FOREST_ART,FANTASY_ART,FOREST_SEASONS,DEFAULT_R})',ctx);
// Post-threshold progress blocks per minute. Timer link off. No microphone data.
for(const [minutes,interval,seconds,ramp=false] of [[15,60,42],[15,60,42,true],[15,60,30],[15,90,42],[15,30,42],[45,60,42]]){
 const rows=[];
 for(let trial=1;trial<=30;trial++){
  let seed=trial;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const w=api.makeWorld(),life=api.forestEnsure(w);
  let completed=0;
  for(let lesson=1;lesson<=20;lesson++){
   const season=api.forestSeasonValue('game',life.sessions);
   let weather=api.forestWeatherRoll(season,null,rng),progress=0,target=20;
   for(let m=0;m<minutes;m++){
    if(m&&m%5===0)weather=api.forestWeatherRoll(season,weather,rng);
    for(let t=0;t<60;t++){
     life.clock++;
     if(t<seconds-6)progress++;
     else if(t<seconds+6)progress+=.5;
     if(progress<target)continue;
     progress-=target;target=interval*(.8+.4*rng());
     const area=api.forestActiveArea(w);
     const env={season,weather,day:api.forestGameDay(life.clock,15),difficulty:'standard',assist:true,ramp};
     const a=api.forestDraw(w,'auto','guarantee',api.DEFAULT_R,true,rng,env);
     api.forestFinishMiss(w,area,a,api.DEFAULT_R);
     if(area.key==='secret')api.recordFantasyOpportunity(w,a,env);
     if(!api.FANTASY_ART[a.id])w.forestMisses=api.forestNextMisses(w.forestMisses,a,'guarantee');
     api.forestAwardLife(w,a);if(!w.seen.includes(a.id))w.seen.push(a.id);w.total++;
     if(api.FOREST_ART[a.id])api.seasonalBonus(w,area,env,rng);
    }
   }
   api.forestEndSeason({theme:'forest',world:w,forestEffective:minutes*seconds});
   if(!completed&&api.forestComplete(w))completed=lesson;
  }
  assert.equal(life.sessions,20);
  rows.push({completed,total:w.total,real:api.forestCount(w.seen),all:api.forestAll48(w)});
 }
 console.log(JSON.stringify({minutes,interval,seconds,ramp,rows}));
}
