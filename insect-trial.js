'use strict';
// Candidate numbers are local to this experiment. There is no legacy ID mapping.
const InsectTrial=(()=>{
 const {species,materials,pools}=InsectCandidates;
 const areas=['はじまりの花畑','樹液の雑木林','きらめきの水辺','風の草原','熱帯昆虫の森','光の幻想庭園'];
 const requirements=[[0,0,0,0,0],[12,3,1,2,0],[28,8,2,2,0],[48,13,2,3,1],[72,20,3,3,0],[100,30,3,3,2]];
 const tiers=['N','UC','R','SR'];
 // Derive progress from existing trial time. Never add rows to a save on inspection.
 const incomplete=new Set(InsectCandidates.incomplete);
 function life(s,i){
   const short=incomplete.has(species[i][0]);
   const steps=short?['卵','幼虫','成虫']:['卵','幼虫','蛹','成虫'];
   const times=short?[0,600,2400]:[0,600,2400,3600];
   const age=s.joined[i]===null?-1:s.time-s.joined[i];
   const phase=times.filter(t=>age>=t).length-1;
   return {kind:short?'不完全変態':'完全変態',steps,phase,age,
     left:phase<0||phase===steps.length-1?0:Math.ceil((times[phase+1]-age)/60)};
 }
 const fresh=seed=>({seed,log:[],total:0,time:0,size:0,open:1,miss:0,
  seen:Array(50).fill(0),joined:Array(50).fill(null),goals:[false,false,false,false],
  bonus:[[],[]],misses:[0,0],zones:areas.map((_,i)=>({visits:0,last:0,types:0,level:i?0:1,owned:[],placed:[],manual:false}))});
 const categories=z=>new Set(z.placed.map(i=>materials[i][1])).size;
 function unlocked(s,i){
  const [n,k,z,lv,g]=requirements[i];
  return s.total>=n&&s.size>=k&&s.zones.slice(0,5).filter(a=>a.level>=lv).length>=z&&s.goals.filter(Boolean).length>=g;
 }
 function stream(s,id){
  let x=(s.seed^Math.imul(s.total+1,0x9e3779b1)^Math.imul(id,0x85ebca6b))>>>0;
  return ()=>{x=(x+0x6D2B79F5)>>>0;let t=Math.imul(x^x>>>15,1|x);
   t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296};
 }
 function pick(list,r,weight=()=>1){
  let x=r()*list.reduce((sum,i)=>sum+weight(i),0);
  return list.find(i=>(x-=weight(i))<0)??list.at(-1);
 }
 function award(z,zone,r,guaranteed){
  const pool=pools[zone].filter(i=>!z.owned.includes(i));
  if(!pool.length)return;
  const newCategory=pool.filter(i=>!z.owned.some(j=>materials[i][1]===materials[j][1]));
  const id=pick(guaranteed&&newCategory.length?newCategory:pool,r);
  z.owned.push(id);
  if(!z.manual)z.placed.push(id);
 }
 function develop(s,i,r){
  const z=s.zones[i],v=z.visits;
  const target=i===5?1+[2,5,9,13].filter(n=>v>=n).length:
   v>=13&&z.types>=5&&categories(z)>=2?5:v>=9&&z.types>=4?4:v>=5&&z.types>=3?3:v>=2?2:1;
  while(z.level<target){z.level++;award(z,i,r,true)}
 }
 function route(s,mode,r){
  const ids=s.zones.map((_,i)=>i).slice(0,s.open);
  if(mode>=0)return mode;
  if(mode===-2)return pick(ids,r);
  const oldest=ids.filter(i=>s.total-s.zones[i].last>=29);
  const next=ids.find(i=>!s.zones[i].visits);
  if(next!==undefined)return next;
  const incomplete=ids.filter(i=>s.zones[i].level<5);
  return (oldest.length?oldest:incomplete.length?incomplete:ids).sort((i,j)=>s.zones[i].last-s.zones[j].last)[0];
 }
 function bonus(s,k,valid,r){
  const available=valid.flatMap((ok,i)=>ok&&!s.bonus[k].includes(i)?[i]:[]);
  if(!available.length)return;
  if(s.misses[k]>=15||r()<(k ? .05 : .10)){
   s.bonus[k].push(pick(available,r));s.misses[k]=0;
  }else s.misses[k]++;
 }
 // Accelerated trial only. Proxies are NOT species-specific biological requirements.
 function observe(s,a){
  const age=i=>s.joined[i]===null?-1:s.time-s.joined[i];
  const mature=(start,end,t)=>s.joined.some((_,i)=>i>=start&&i<=end&&age(i)>=t);
  const active=s.zones[a].placed.length>0;
  if(a===0&&active){
   s.goals[0]||=mature(0,5,3600);
   s.goals[2]||=mature(0,5,1);
   s.goals[3]||=mature(6,7,1);
  }
  if(active&&a===2)s.goals[1]||=mature(20,24,2400);
  if(active&&a===3){s.goals[1]||=mature(30,37,2400);s.goals[3]||=age(38)>0}
  const phase=Math.floor(s.total/4)%4,night=phase===3;
  if(a===5)bonus(s,0,[phase===2,night,night||s.total%7===0,s.zones.every(z=>z.level===5)],stream(s,3));
  bonus(s,1,[a===0&&age(2)>=3600&&age(2)%3600<600,a===2&&age(28)>0&&night,a===3&&age(38)>0],stream(s,4));
 }
 function draw(s,mode,help){
  const r=stream(s,1),e=stream(s,2),a=route(s,mode,r);
  let b=a;
  if(a===5){
   const ids=[0,1,2,3,4];
   b=ids.sort((i,j)=>(s.zones[i].level===5)-(s.zones[j].level===5)||s.zones[i].visits-s.zones[j].visits)[0];
  }
  const ids=Array.from({length:10},(_,j)=>10*b+j);
  const weights=[55,25,15,5],extra=help===2?Math.min(80,s.miss*4):help===1&&s.miss>=20?80:0;
  const rates=weights.map((w,i)=>i<2?w*(80-extra)/80:w*(20+extra)/20);
  const tier=pick(tiers.filter(t=>ids.some(i=>species[i][1]===t)),r,t=>rates[tiers.indexOf(t)]);
  const i=pick(ids.filter(j=>species[j][1]===tier),r,j=>s.seen[j]?1:4);
  if(help)s.miss=tiers.indexOf(tier)>1?0:s.miss+1;
  s.time+=s.total?60:20;s.total++;
  s.zones[a].last=s.total;
  if(a===5){s.zones[a].visits++;develop(s,a,e)}
  const z=s.zones[b];z.visits++;
  if(!s.seen[i]++){s.size++;z.types++;s.joined[i]=s.time}
  if(e()<.15)award(z,b,e,false);
  develop(s,b,e);
  if(z.visits%5===0)award(z,b,e,true);
  observe(s,a);
  s.last={a,b,i};
 }
 function act(s,row){
  if(!Array.isArray(row)||!row.every(Number.isInteger)||row.length!==3||s.log.length>=12000)throw Error('操作を確認してください');
  const [op,a,x]=row;
  if(op===0&&a>=-2&&a<s.open&&x>=0&&x<=2&&s.total<10000)draw(s,a,x);
  else if(op===1&&a>=0&&a<s.open){
   const z=s.zones[a];
   if(x===-1){z.manual=false;z.placed=z.owned.slice()}
   else if(z.owned.includes(x)){
    z.manual=true;z.placed=z.placed.includes(x)?z.placed.filter(i=>i!==x):[...z.placed,x];
   }else throw Error('未取得の素材です');
   develop(s,a,stream(s,5));
  }else throw Error('試験上限または未解放の区域です');
  while(s.open<6&&unlocked(s,s.open))s.zones[s.open++].level=1;
  s.log.push(row);
 }
 function restore(data){
  if(data?.format!=='QQ-insect-trial-1'||!Number.isInteger(data.seed)||data.seed<0||data.seed>4294967295||
   !Array.isArray(data.log)||data.log.length>12000)throw Error('昆虫専用の試験記録を選んでください');
  const s=fresh(data.seed);
  for(const row of data.log)act(s,row);
  return s;
 }
 return {life,fresh,act,areas,requirements,restore,unlocked,categories};
})();
