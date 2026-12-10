'use strict';
const MONTH_EVENTS=['お正月','節分','春の訪れ','桜の季節','こいのぼり','梅雨','七夕','夏祭り','お月見','秋祭り','紅葉','冬のお祝い'];
function monthlyEvents(){
 return MONTH_EVENTS.map((name,i)=>({id:'month-'+(i+1),name,reward:name+'の記念章',goal:'季節の記念章を観察しよう',chance:10,art:'',image:'',month:i+1}));
}
function eventDate(date=new Date()){return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')}
function currentEvent(profile,mode,date=new Date()){
 if(mode==='off')return null;
 const custom=profile.events||[],defaults=monthlyEvents();
 if(mode==='auto'){const today=eventDate(date);return custom.findLast(e=>e.start<=today&&today<=e.end)||defaults[date.getMonth()]}
 return [...defaults,...custom].find(e=>e.id===mode)||null;
}
function validEvents(profile){
 const events=profile.events??[],records=profile.eventRecords??{};
 const text=(s,n)=>typeof s==='string'&&s.length>0&&s.length<=n;
 const day=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 if(!Array.isArray(events)||!isObj(records)||events.some(e=>!isObj(e)||!/^custom-[\w-]+$/.test(e.id)||!text(e.name,60)||!text(e.reward,60)||!text(e.goal,120)||!day(e.start)||!day(e.end)||e.start>e.end||!Number.isInteger(e.chance)||e.chance<0||e.chance>100||(e.image&&!safeImg(e.image))||(e.art&&!Object.hasOwn(FOREST_ART,e.art))))return false;
 const ids=new Set([...monthlyEvents(),...events].map(e=>e.id));
 return ids.size===12+events.length&&Object.entries(records).every(([k,v])=>ids.has(k)&&Number.isSafeInteger(v)&&v>0);
}
function refreshEvents(){
 const sel=$('eventMode'),saved=p?.config?.eventMode||'off';
 const events=[...monthlyEvents(),...(p?.events||[])];
 sel.replaceChildren(new Option('無効','off'),new Option('自動（期間内の独自イベント優先）','auto'),...events.map(e=>new Option('手動開催・復刻：'+e.name,e.id)));
 sel.value=events.some(e=>e.id===saved)||saved==='auto'?saved:'off';
 const current=currentEvent(p,sel.value);
 $('eventSummary').textContent=current?current.name+' ／ 目標：'+current.goal+' ／ 限定：'+current.reward:'';
 const rows=events.filter(e=>p.eventRecords?.[e.id]);
 $('eventLog').replaceChildren(...rows.map(e=>{
  const row=el('div','entry');
  if(e.image||e.art){const im=el('img');im.src=e.image||forestArt(e.art);im.alt='';im.width=48;row.append(im)}
  row.append(el('span','',e.name+' ／ '+e.reward+' × '+p.eventRecords[e.id]));return row;
 }));
}
function observeEvent(manual){
 if(manual||run.off)return;
 const ev=currentEvent(p,$('eventMode').value);
 if(!ev||Math.random()*100>=ev.chance)return;
 if(!run.test&&run.mode!=='single'){const log=p.eventRecords??={};log[ev.id]=(log[ev.id]||0)+1}
 if(run.discovery)run.discovery.text+=' ／ '+ev.name+'：'+ev.reward;
 if(!$('tab-achievements').hidden)refreshEvents();
}
function bindEvents(){
 for(const a of items('forest').filter(a=>Object.hasOwn(FOREST_ART,a.id)))$('eventArt').append(new Option(a.name,a.id));
 $('eventMode').onchange=()=>{if(!writable)return;storeConfig();refreshEvents()};
 $('eventCreate').onclick=async()=>{
  if(run||!writable)return;
  const profile=p;
  try{
   const item={id:'custom-'+uid(),name:$('eventName').value.trim(),reward:$('eventReward').value.trim(),goal:$('eventGoal').value.trim(),start:$('eventStart').value,end:$('eventEnd').value,chance:$('eventChance').valueAsNumber,art:$('eventArt').value,image:''};
   const file=$('eventImage').files[0];if(file)item.image=await imageData(file);
   if(run||p!==profile||!writable)return;
   if(!validEvents({events:[item]}))throw Error('名称・期間・目標・限定出現物と0～100の整数確率を確認してください');
   (p.events??=[]).push(item);p.config.eventMode=item.id;refreshEvents();$('eventImage').value='';await persist(true);
  }catch(e){warn('イベントを作成できません：'+e.message)}
 };
}
