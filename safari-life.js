'use strict';
// Classroom-only chronology. Never derive a historical date from the import clock.
const SafariLife=(()=>{
 const species=[0,1,2,8,9,10,16,18,22];
 const time=()=>new Date().toISOString();
 const date=v=>typeof v==='string'&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
 const fmt=v=>v!=null?new Date(v).toLocaleString('ja-JP'):'日時未記録';
 const empty=total=>({start:total,times:[],titles:{},families:{}});
 const earned=s=>safariHonors(SafariLab,s).goals.map(g=>g[2]);
 const stage=(i,g)=>safariStage(i===8?'safari-2':'',g.seconds);
 const label={calf:'幼体',junior:'若齢',grown:'成体'};
 const enabled=()=>['growth','lineage'].includes($('classAge').value);
 function restore(s,value){
  const fail=()=>{throw Error('授業用サファリの日時・育成記録が不正です')};
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const flags=earned(s);
  s.earned=flags;
  if(value===undefined){s.life=empty(s.total);return}
  if(!object(value)||![value.titles,value.families].every(object)||
     !Number.isInteger(value.start)||value.start<0||!Array.isArray(value.times)||
     value.start+value.times.length!==s.total||!value.times.every(t=>Number.isSafeInteger(t)&&Math.abs(t)<=8640000000000000))fail();
  for(const [k,t] of Object.entries(value.titles))if(!/^\d$/.test(k)||!flags[k]||!date(t))fail();
  const manual=new Set(s.manualLog.map(row=>row[0]));
  for(const [k,history] of Object.entries(value.families)){
   const i=Number(k);
   if(String(i)!==k||!species.includes(i)||!Array.isArray(history)||!history.length||history.length>s.counts[i])fail();
   let prev=0;
   for(const g of history){
    if(!object(g)||!Number.isInteger(g.at)||g.at<=value.start||Date.parse(g.born)!==value.times[g.at-value.start-1]||g.at<=prev||manual.has(g.at)||s.log[g.at-1]?.[3]!==i||
       (prev&&s.log[g.at-1][2]!==Math.floor(i/8))||!date(g.born)||
       !Number.isFinite(g.seconds)||g.seconds<0||g.seconds>5400||
       (stage(i,g)==='grown'?!date(g.grown):g.grown!==undefined)||
       (i===8&&g.seconds>=1800-1e-8?!date(g.junior):g.junior!==undefined)||
       (g!==history.at(-1)&&!g.grown))fail();
    prev=g.at;
   }
  }
  s.life=structuredClone(value);
 }
 function titles(s,now=time()){
  const flags=earned(s);
  flags.forEach((yes,i)=>{if(yes&&!s.earned[i])s.life.titles[i]=now});
  s.earned=flags;
 }
 function found(s,i,manual){
  const now=time();
  s.life.times.push(Date.parse(now));
  titles(s,now);
  if(manual||!enabled()||!species.includes(i))return;
  const history=s.life.families[i]??=[];
  if(!history.length||($('classAge').value==='lineage'&&history.at(-1).grown&&s.last===Math.floor(i/8)))
   history.push({at:s.total,born:now,seconds:0});
 }
 function advance(r,dt,rate){
  if(!enabled()||r.paused||r.off||!(dt>0&&dt<=1.25&&rate>0&&rate<=1))return;
  const s=r.safari48;
  let changed=false;
  for(const [k,h] of Object.entries(s.life.families)){
   const g=h.at(-1);
   if(g.grown)continue;
   const old=Math.floor(g.seconds/60);
   g.seconds=Math.min(5400,g.seconds+dt*rate);
   if(k==='8'&&!g.junior&&g.seconds>=1800-1e-8){g.junior=time();changed=true}
   if(g.seconds>=5400-1e-8){g.seconds=5400;g.grown=time();changed=true}
   if(old!==Math.floor(g.seconds/60))changed=true;
  }
  if(changed){
   SafariClass.progress(s);
   if(!r.test&&r.mode==='continue'){SafariClass.save(r);persist()}
  }
 }
 function view(s,i){
  const mode=$('classAge').value;
  if(!enabled())return {age:mode};
  const h=s.life?.families[i];
  if(!h)return {age:'adult'};
  const phase=stage(i,h.at(-1));
  return {age:phase==='grown'?'adult':h.length>1?'pair':'young',phase,generation:h.length};
 }
 function records(s){
  const groups=Array.from({length:48},()=>[]);
  s.log.forEach((row,j)=>groups[row[3]].push(j+1));
  s.bonus.found.forEach((n,j)=>{if(n)groups[40+j].push(n)});
  const modes=new Map(s.manualLog||[]);
  const stamp=n=>fmt(s.life?.times[n-s.life.start-1]);
  return (i,row)=>{
   const ns=groups[i],small=el('small','', '初回 '+stamp(ns[0])+' ／ 最終 '+stamp(ns.at(-1)));
   row.append(small);
   const info=el('details'),summary=el('summary','','発見履歴');
   info.append(summary);small.append(info);
   info.ontoggle=()=>{
    if(!info.open||info.childElementCount>1)return;
    let end=ns.length;
    const more=el('button','','以前の記録');
    more.type='button';
    more.onclick=()=>{
     more.remove();
     const limit=Math.max(0,end-20);
     while(end>limit){
      const n=ns[--end],mode=modes.get(n);
      info.append(el('div','','第'+n+'回・'+(mode==='selected'?'指定':mode?'手動':'自動')+'　'+stamp(n)));
     }
     if(end)info.append(more);
    };
    more.onclick();
   };
  };
 }
 function progress(s,entries){
  const list=$('classFamilies');
  list.replaceChildren();
  for(const [k,h] of Object.entries(s.life?.families||{})){
   const g=h.at(-1),phase=stage(Number(k),g);
   const row=el('details');
   row.append(el('summary','',entries[k][0]+'　第'+h.length+'世代・'+label[phase]+'　'+Math.floor(g.seconds/60)+' / 90分'));
   row.ontoggle=()=>{
    if(!row.open||row.childElementCount>1)return;
    h.forEach((item,n)=>row.append(el('p','', '第'+(n+1)+'世代　'+(n?'誕生 ':'育成開始 ')+fmt(item.born)+(item.junior?' ／ 若齢 '+fmt(item.junior):'')+(item.grown?' ／ 成体 '+fmt(item.grown):''))));
   };
   list.append(row);
  }
  if(!list.childElementCount)list.textContent='育成中の動物はいません。';
 }
 return {records,restore,found,titles,advance,view,progress,fmt,species};
})();
