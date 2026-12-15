const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const script = fs.readFileSync(path.join(root, 'themes.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'events.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'audio.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'world-records.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'saved-worlds.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'town-worlds.js'), 'utf8') + '\n' +
  fs.readFileSync(path.join(root, 'app.js'), 'utf8').split('const VIEW=')[0];
const app = vm.createContext({ location: { pathname: '/' }, performance, crypto: require('node:crypto').webcrypto });
vm.runInContext(script, app);
const api = vm.runInContext('({makeWorld, forestPopulationEnsure, forestPopulationAdd, forestLifeStage, forestPopulationAdvance, forestSpawnBrood, forestActiveArea, forestUnlocked, forestAll48, forestSceneryPlan, validGarden, validate, defaultProfile, FOREST_ART, FANTASY_ART, SEASON_RECORDS, FOREST_FIELD_GUIDE, FOREST_AREAS})', app);
const w = api.makeWorld();
w.seen.push('forest-3', 'forest-24');
w.objects = ['adult1','adult2'].map(serial => ({id:'forest-3',serial,name:'シカ',emoji:'🦌',x:40,y:60}));
const pop = api.forestPopulationEnsure(w);
const initial = pop.entries.length;
api.forestPopulationAdd(w, {id:'forest-3',serial:'fawn'}, {area:'deep-green',season:'spring'});
assert.equal(pop.entries.length, initial + 1);
const fawn = pop.entries.at(-1);
api.forestPopulationAdvance(w, 3600, 0);
assert.equal(api.forestLifeStage(pop,fawn).key, 'fawn');
api.forestPopulationAdvance(w, 3600, 1);
assert.equal(api.forestLifeStage(pop,fawn).key, 'grown');
api.forestPopulationAdd(w,{id:'forest-24',serial:'frog2'},{manual:true});
api.forestPopulationAdvance(w, 900, 1);
const stream = api.FOREST_AREAS.find(a => a.key==='stream');
assert.equal(api.forestSpawnBrood(w,stream,{season:'winter'}),null);
assert.ok(api.forestSpawnBrood(w,stream,{season:'spring'}));
const child=pop.entries.at(-1);
assert.equal(api.forestLifeStage(pop,child).key,'spawn');
assert.equal(api.forestSpawnBrood(w,stream,{season:'spring'}),null);
api.forestPopulationAdvance(w,600,1);
assert.equal(api.forestLifeStage(pop,child).key,'tadpole');
assert.equal(w.total,0);
const ids = [...Object.keys(api.FOREST_ART), ...Object.keys(api.FANTASY_ART), ...Object.keys(api.SEASON_RECORDS)];
assert.equal(ids.length,48);
assert.ok(api.forestAll48({seen:ids}));
assert.ok(!api.forestUnlocked(w,stream));
assert.equal(api.forestActiveArea(w,'stream',true).key,'stream');
assert.equal(api.forestActiveArea(w,'stream').key,'beginning');
for(const [id,art] of Object.entries(api.FOREST_ART)){
  assert.ok(api.FOREST_FIELD_GUIDE[id][2].startsWith('https://'));
  assert.ok(fs.existsSync(path.join(root,'assets/forest/characters',art+'.webp')));
}
const p=api.defaultProfile('検証');
p.worlds.forest=w;
p.forestArchives=[{id:'copy',name:'複製',world:structuredClone(w)}];
const save={active:p.id,schema:1,profiles:[p],rarity:[55,25,14,5,1]};
assert.equal(api.validate(save),save);
p.forestArchives[0].world.forestGarden={stream:{plants:{99:'fern'},goal:'',done:false}};
assert.throws(()=>api.validate(save));
console.log('Forest regression checks passed.');

// Family formation and stage boundaries use effective seconds, never wall time.
const forest=vm.runInContext('({forestJuvenileArrival,forestGrowthJournal,forestGrowthChanges,forestDisplayObjects,forestViewObjects,forestLifeImage})',app);
const troop=api.makeWorld(),area=api.FOREST_AREAS[1],id='forest-16',spring={area:area.key,season:'spring'};
api.forestPopulationEnsure(troop);
troop.seen=[id];troop.total=16;
api.forestPopulationAdd(troop,{id,serial:'mother'},{...spring,fresh:true});
const members=troop.forestPopulation;
assert.equal(forest.forestGrowthJournal(members).size,0);
for(const skip of [{manual:true},{fresh:true},{area:'sky'},{season:'winter'}]){
 assert.equal(forest.forestJuvenileArrival(members,id,{...spring,...skip}),false);
}
assert.ok(api.forestPopulationAdd(troop,{id,serial:'baby'},spring));
assert.equal(members.entries[1].parent,'mother');
assert.equal(forest.forestJuvenileArrival(members,id,spring),false);
assert.equal(forest.forestGrowthJournal(members).get(id).left,15);
for(const [seconds,stage] of [[899,'infant'],[1,'junior'],[2699,'junior'],[1,'grown']]){
 const from=members.clock;
 api.forestPopulationAdvance(troop,seconds,1);
 assert.equal(api.forestLifeStage(members,members.entries[1]).key,stage);
 assert.equal(forest.forestGrowthChanges(members,from).length,Number(seconds===1));
 assert.ok(fs.existsSync(path.join(root,forest.forestLifeImage(id,'summer',stage))));
 if(stage!=='grown'){
  const pair=forest.forestDisplayObjects(troop,area,4,null,'');
  assert.deepEqual(Array.from(pair,o=>o.serial),['mother','baby']);
  assert.equal(forest.forestViewObjects(troop,area).length,2);
 }
}
assert.equal(forest.forestGrowthJournal(members).get(id).done,1);
assert.equal(troop.total,16);
vm.runInContext(fs.readFileSync(path.join(root,'forest-notes.js'),'utf8'),app);
const hint=vm.runInContext('forestWatchHint',app);
const summer={season:'summer',day:'day'};
const river={seen:['forest-31'],total:35};
assert.match(hint(river,stream,summer),/夕方/);
assert.match(hint(river,stream,{...summer,day:'night'}),/抽選/);
assert.deepEqual(river.seen,['forest-31']);
console.log('Forest family and hints OK');
// Rebuild a fawn beside a herd without guessing parentage or changing old data.
const herd=api.makeWorld();
herd.seen=['forest-3'];herd.total=23;
herd.objects=[{id:'forest-3',serial:'a',x:10,y:63},{id:'forest-3',serial:'b',x:23,y:63}];
api.forestPopulationEnsure(herd);
assert.ok(api.forestPopulationAdd(herd,{id:'forest-3',serial:'small'},spring));
const snapshot=JSON.stringify(herd);
const group=forest.forestDisplayObjects(herd,area,4,null,'');
const small=group.find(o=>o.lifeStage==='fawn');
assert.ok(small&&group.length===3&&!small.parentSerial);
assert.ok(group.filter(o=>o!==small).every(o=>Math.abs(o.x-small.x)>=14));
assert.equal(snapshot,JSON.stringify(herd));
herd.objects=[];
assert.equal(forest.forestDisplayObjects(herd,area,4,null,'').length,2);
// An ineligible visit must not consume progress for a missing night species.
const special=vm.runInContext('({recordFantasyOpportunity,fantasyDraw,seasonalBonus,forestChecklist,SPECIAL_LEVELS})',app);
for(const [difficulty,limits] of Object.entries(special.SPECIAL_LEVELS)){
 const day={difficulty,day:'day',season:'summer',weather:'sun'},night={...day,day:'night'};
 const w={seen:['forest-43','forest-31'],total:100,fantasyMisses:limits.fantasyMiss-1};
 special.recordFantasyOpportunity(w,{id:'forest-43'},day);
 assert.equal(w.fantasyMisses,limits.fantasyMiss-1);
 special.recordFantasyOpportunity(w,{id:'forest-0'},night);
 assert.equal(w.fantasyMisses,limits.fantasyMiss);
 assert.equal(special.fantasyDraw(w,{...night,assist:false},()=>.99),null);
 assert.equal(special.fantasyDraw(w,night,()=>.99,false),null);
 const reward=special.fantasyDraw(w,night,()=>.99);
 assert.ok(['forest-44','forest-45'].includes(reward.id));
 special.recordFantasyOpportunity(w,reward,night);
 assert.equal(w.fantasyMisses,0);
 for(let i=0;i<limits.seasonMiss;i++)assert.equal(special.seasonalBonus(w,stream,night,()=>.99),null);
 const before=JSON.stringify(w);
 assert.equal(special.seasonalBonus(w,stream,day,()=>.99),null);
 assert.equal(special.seasonalBonus(w,stream,{...night,assist:false},()=>.99),null);
 assert.ok(special.forestChecklist(w,stream,night).some(row=>row[1].includes('確定')));
 assert.equal(JSON.stringify(w),before);
 assert.equal(special.seasonalBonus(w,stream,night,()=>.99),'forest-48');
 assert.equal(special.seasonalBonus(w,stream,night,()=>0),null);
}

// Old elapsed clocks gain the intermediate illustration without resetting age.
for(const [clock,expected] of [[299,'tadpole'],[300,'hindlegs'],[599,'hindlegs'],[600,'froglet'],[1799,'froglet'],[1800,'grown']]){
 const frog={species:'forest-23',joined:0,lifeStart:true};
 assert.equal(api.forestLifeStage({clock},frog).key,expected);
 assert.equal(api.forestLifeStage({clock},{...frog,lifeStart:false}).key,'grown');
}

const chance=vm.runInContext('specialChance',app);
for(const [difficulty,level] of Object.entries(special.SPECIAL_LEVELS)){
 const env={difficulty,ramp:true,season:'summer',day:'night',weather:'sun'};
 for(const limit of [level.fantasyMiss,level.seasonMiss]){
  assert.equal(chance(env,0,limit),level.chance);
  for(let i=1;i<=limit;i++)assert.ok(chance(env,i,limit)>chance(env,i-1,limit));
  assert.equal(chance(env,limit,limit),1);
  assert.equal(chance(env,limit,limit,false),level.chance);
  assert.equal(chance({...env,assist:false},limit,limit),level.chance);
 }
 const w={seen:['forest-31'],seasonMisses:{'forest-48':1},fantasyMisses:1,total:100};
 assert.ok(special.fantasyDraw(w,env,()=>level.chance));
 assert.equal(special.fantasyDraw(w,{...env,ramp:false},()=>level.chance),null);
 assert.equal(special.seasonalBonus(w,stream,env,()=>level.chance),'forest-48');
}

// Acceptance gates: unlocking the secret forest does not require all 48 records.
const gates=vm.runInContext('({forestComplete,forestTitleIds,forestAchievementIds,recordForestAwards,forestDemoCandidates,forestEndSeason,forestSeasonValue,forestWeatherRoll})',app);
const actual=Object.keys(api.FOREST_ART);
for(const [i,minimum] of [0,15,35,60,100].entries()){
 const area=api.FOREST_AREAS[i];
 assert.equal(gates.forestDemoCandidates(area).length,i===4?4:10);
 assert.ok(api.forestUnlocked({total:minimum,seen:actual},area));
 if(i)assert.equal(api.forestUnlocked({total:minimum-1,seen:actual},area),false);
}
const secretArea=api.FOREST_AREAS[4];
assert.equal(api.forestUnlocked({total:100,seen:actual.slice(0,23)},secretArea),false);
const done={total:100,seen:actual.slice(0,24),forestLife:{counts:{beginning:25,'deep-green':25,stream:25,sky:25}}};
assert.ok(gates.forestComplete(done));
assert.deepEqual([...gates.forestAchievementIds(done)],['world']);
const completed={total:120,seen:ids};
assert.equal(gates.forestTitleIds(completed).length,12);
assert.deepEqual([...gates.forestAchievementIds(completed)],['world','real','all']);
gates.recordForestAwards(completed,[],[],'2026-12-15T00:00:00.000Z');
gates.recordForestAwards(completed,[],[],'2026-12-16T00:00:00.000Z');
assert.equal(completed.forestAwardDates.world,'2026-12-15T00:00:00.000Z');
const lesson={theme:'forest',world:api.makeWorld(),forestEffective:299};
gates.forestEndSeason(lesson);
assert.equal(lesson.world.forestLife,undefined);
lesson.forestEffective=300;
for(let i=0;i<3;i++)gates.forestEndSeason(lesson);
assert.equal(gates.forestSeasonValue('game',lesson.world.forestLife.sessions),'summer');
assert.equal(gates.forestWeatherRoll('winter','sun',()=>.95),'snow');
assert.equal(gates.forestWeatherRoll('summer','rain',()=>0),'rainbow');

{
 const bears=api.makeWorld(),id='forest-6';
 api.forestPopulationEnsure(bears);
 bears.seen=[id];bears.total=19;
 api.forestPopulationAdd(bears,{id,serial:'bear1'},{...spring,fresh:true});
 const family=bears.forestPopulation;
 for(const skip of [{manual:true},{fresh:true},{area:'stream'},{season:'winter'}])
  assert.equal(forest.forestJuvenileArrival(family,id,{...spring,...skip}),false);
 assert.ok(api.forestPopulationAdd(bears,{id,serial:'bear2'},spring));
 const restored=JSON.parse(JSON.stringify(bears));
 const pair=forest.forestDisplayObjects(restored,area,4,null,'');
 assert.equal(pair[1].parentSerial,'bear1');
 assert.equal(pair[1].lifeStage,'bearCub');
 assert.equal(pair[0].lifeStage,'grown');
 assert.equal(forest.forestJuvenileArrival(family,id,spring),false);
 api.forestPopulationAdvance(restored,3599,1);
 assert.equal(forest.forestGrowthJournal(restored.forestPopulation).get(id).left,1);
 api.forestPopulationAdvance(restored,1,1);
 assert.equal(forest.forestGrowthJournal(restored.forestPopulation).get(id).done,1);
 assert.equal(restored.total,19);
}
