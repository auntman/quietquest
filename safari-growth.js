'use strict';
// One original and at most one current descendant per species. Trial rules only.
// Game locations, not statements about breeding habitats.
const SAFARI_NURSERIES={
 'safari-0':'savanna','safari-1':'woods','safari-2':'water','safari-3':'water',
 'safari-4':'woods','safari-5':'woods','safari-6':'savanna','safari-7':'water'
};
function safariGrowthEnabled(){
 const mode=$('safariStyle').value;
 return mode==='growth'||mode==='lineage';
}
function safariBirth(r,o,area){
 if(!safariGrowing(r)||$('safariStyle').value!=='lineage'||!Object.hasOwn(SAFARI_NURSERIES,o.id)||SAFARI_NURSERIES[o.id]!==area)return null;
 const record=r.world.safariGrowth?.[o.id],prior=record?.family;
 if(!record||record.seconds<5400||record.serial===o.serial||prior&&(prior.seconds<5400||prior.trigger===o.serial))return null;
 const generation=(prior?.generation??1)+1;
 if(!Number.isSafeInteger(generation))return null;
 record.family={generation,seconds:0,trigger:o.serial,bornAt:new Date().toISOString()};
 return record.family;
}
// World objects are a rolling buffer, so retain the original serial separately.
function validSafariGrowth(w){
 const growth=w.safariGrowth;
 if(growth===undefined)return true;
 if(!growth||typeof growth!=='object'||Array.isArray(growth))return false;
 const serials=new Set();
 for(const [id,r] of Object.entries(growth)){
  if(!/^safari-[0-7]$/.test(id)||!w.seen.includes(id)||!r||Array.isArray(r)||
     typeof r.serial!=='string'||!r.serial||r.serial.length>100||serials.has(r.serial)||
     w.objects.some(o=>o.serial===r.serial&&o.id!==id)||
     !Number.isFinite(r.seconds)||r.seconds<0||r.seconds>5400)return false;
  serials.add(r.serial);
  if(r.family!==undefined){
   const f=r.family;
   if(!Object.hasOwn(SAFARI_NURSERIES,id)||r.seconds!==5400||!f||Array.isArray(f)||
      !Number.isSafeInteger(f.generation)||f.generation<2||f.generation>w.total||
      !Number.isFinite(f.seconds)||f.seconds<0||f.seconds>5400||
      typeof f.trigger!=='string'||!f.trigger||f.trigger.length>100||serials.has(f.trigger)||
      w.objects.some(o=>o.serial===f.trigger&&o.id!==id)||
      typeof f.bornAt!=='string'||!Number.isFinite(Date.parse(f.bornAt))||
      new Date(f.bornAt).toISOString()!==f.bornAt)return false;
   serials.add(f.trigger);
  }
 }
 return true;
}
function safariGrowing(r){
 return r.theme==='safari'&&!r.test&&!r.off&&!r.paused&&safariGrowthEnabled();
}
function safariBegin(r,object,manual){
 if(manual||!safariGrowing(r)||!safariJuvenile(object.id))return false;
 const growth=r.world.safariGrowth??={};
 if(growth[object.id])return false;
 growth[object.id]={serial:object.serial,seconds:0};
 return true;
}
function safariAdvance(r,dt,rate){
 if(!safariGrowing(r)||!r.world.safariGrowth||!(dt>0&&dt<=1.25&&rate>0&&rate<=1))return;
 const families=$('safariStyle').value==='lineage';
 for(const record of Object.values(r.world.safariGrowth)){
  if(families&&record.family)record.family.seconds=Math.min(5400,record.family.seconds+dt*rate);
  record.seconds=Math.min(5400,record.seconds+dt*rate);
 }
}
function safariStage(id,seconds){
 if(seconds>=5400-1e-8)return 'grown';
 return id==='safari-2'&&seconds>=1800-1e-8?'junior':'calf';
}
function safariGrowthResidents(w,area,latest){
 const residents=habitatResidents('safari',w,area,latest);
 if(!safariGrowthEnabled()||!w.safariGrowth)return residents;
 const result=residents.slice();
 for(const [id,record] of Object.entries(w.safariGrowth)){
  const stage=safariStage(id,record.seconds);
  if(stage==='grown'){
   if(record.family&&$('safariStyle').value==='lineage'){
    const index=result.findIndex(o=>o.id===id&&o.serial===latest);
    const target=index<0?result.findIndex(o=>o.id===id):index;
    if(target>=0)result[target]={...result[target],safariChild:safariStage(id,record.family.seconds)};
   }
   continue;
  }
  if(!result.some(o=>o.id===id))continue;
  let i=result.findIndex(o=>o.serial===record.serial);
  if(i<0){
   // Prefer a slot of the same kind. Leave a newly announced adult intact.
   i=result.findIndex(o=>o.id===id&&o.serial!==latest);
   if(i<0)continue;
  }
  result[i]={...result[i],serial:record.serial,lifeStage:stage};
 }
 return safariFamilyRows(result,latest);
}
// Demo samples never consult a saved world or call the award path.
function safariFamilySample(objects,area,latest){
 const sample={objects,seen:[...new Set(objects.map(o=>o.id))]};
 const rows=habitatResidents('safari',sample,area,latest);
 const shown=new Set();
 return safariFamilyRows(rows.map(o=>{
  if(!safariJuvenile(o.id)||shown.has(o.id))return o;
  shown.add(o.id);
  return {...o,safariChild:'calf'};
 }),latest);
}
function safariFamilyRows(result,latest){
 const pairs=result.filter(o=>o.safariChild);
 if(!pairs.length)return result;
 // At most five species per lesson area. Keep the latest sighting in the
 // first four display slots even on small devices. Never trim the save.
 const kinds=new Set(pairs.map(o=>o.id));
 const others=result.filter(o=>!o.safariChild)
  .sort((a,b)=>Number(b.serial===latest)-Number(a.serial===latest)||Number(!!b.lifeStage)-Number(!!a.lifeStage));
 const groups=pairs.slice();
 for(const o of others){
  if(!kinds.has(o.id)){groups.push(o);kinds.add(o.id)}
 }
 if(groups.length===1&&others.length)groups.push(others[0]);
 const front=Math.min(3,pairs.length);
 const placed=groups.map((o,i)=>{
  const near=i<front, count=near?front:groups.length-front;
  const col=near?i:i-front;
  return {...o,x:48+(col-(count-1)/2)*Math.min(30,90/count),y:near?84:50};
 });
 return placed.sort((a,b)=>Number(b.serial===latest)-Number(a.serial===latest));
}
function safariRouteGuide(w){
 const visit=$('habitatVisit').value,route=$('safariRouteGuide');
 const upcoming=habitatSelected('safari',w.total,visit);
 const key=[visit,upcoming.background,Math.min(w.total,15),...Object.keys(SAFARI_NURSERIES).map(id=>{
  const r=w.safariGrowth?.[id];
  return !r?'-':(r.family||r).seconds>=5400?'ready':'growing';
 })].join('|');
 $('safariAutoRoute').hidden=visit==='auto';
 $('safariAutoRoute').disabled=!writable;
 if(route.dataset.key===key)return;
 route.dataset.key=key;
 const ready=[];
 for(const a of SAFARI_AREAS){
  const names=items('safari').filter(({id})=>{
   const r=w.safariGrowth?.[id];
   return SAFARI_NURSERIES[id]===a.background&&r&&(r.family||r).seconds>=5400;
  }).map(o=>o.name);
  if(!names.length)continue;
  const remaining=HABITAT_UNLOCKS.safari[SAFARI_AREAS.indexOf(a)]-w.total;
  const note=remaining>0?'（あと'+remaining+'回で解放）':visit!=='auto'&&visit!==a.background?'（区域の変更が必要）':'';
  ready.push(a.name+note+'で'+names.join('・'));
 }
 route.textContent='次の抽選は'+upcoming.name+'です。'+
  (ready.length?' 次の世代を迎えるには、'+ready.join('、')+'を自動で再発見します。':'')+
  (visit!=='auto'?' 区域を固定している間は、ほかの区域での誕生はありません。':'');
}
function safariGrowthStatus(w){
 if(safariTrialEnabled)safariTrialPanel();
 safariPhotoOptions(w);
 const panel=$('safariGrowthStatus');
 const familyMode=$('safariStyle').value==='lineage';
 const help=$('safariFamilyHelp');
 help.hidden=!familyMode;
 $('safariRoute').hidden=!familyMode;
 if(familyMode)safariRouteGuide(w);
 panel.hidden=!safariGrowthEnabled();
 if(familyMode&&help.open){
  const log=$('safariFamilyLog');
  const entries=Object.entries(w.safariGrowth||{}).filter(([,r])=>r.family);
  const key=JSON.stringify(entries.map(([id,r])=>[id,r.family.generation,r.family.bornAt]));
  if(log.dataset.key!==key){
   log.dataset.key=key;
   log.replaceChildren(...entries.map(([id,{family:f}])=>el('p','muted',items('safari').find(a=>a.id===id).name+' ／ 誕生 '+(f.generation-1)+'回 ／ 直近 '+new Date(f.bornAt).toLocaleString('ja-JP'))));
   if(!entries.length)log.textContent='まだ誕生記録はありません。';
  }
 }
 if(panel.hidden)return;
 const lines=Object.entries(w.safariGrowth||{}).map(([id,r])=>{
  const active=familyMode&&r.family?r.family:r;
  const stage=safariStage(id,active.seconds);
  const label={calf:'子ども',junior:'若い個体',grown:'おとな'}[stage];
  return items('safari').find(a=>a.id===id).name+'　'+(active.generation?'第'+active.generation+'世代 ':'')+label+'（'+Math.floor(active.seconds/60)+'分）';
 });
 const text=lines.join(' ／ ')||'次の自動発見から育成を始めます。';
 if(panel.textContent!==text)panel.textContent=text;
}

// Reconstruct only the last retained birth. No photo data in backups or projection.
function safariPhotoWorld(){
 if(run||$('theme').value!=='safari'||$('mode').value!=='continue'||
    $('testMode').checked||$('gameOff').checked)return null;
 return p?.worlds.safari;
}
function safariPhotoOptions(w){
 const panel=$('safariPhotos');
 if(!panel)return;
 if(w!==safariPhotoWorld()){panel.hidden=true;return}
 const entries=items('safari').filter(a=>Object.hasOwn(SAFARI_NURSERIES,a.id)&&w.safariGrowth?.[a.id]?.family);
 const key=JSON.stringify(entries.map(({id})=>[id,w.safariGrowth[id].family.bornAt,w.safariGrowth[id].family.generation]));
 panel.hidden=!entries.length;
 if(panel.dataset.key===key)return;
 panel.dataset.key=key;
 $('safariPhotoNote').textContent='';
 const choice=$('safariPhotoChoice');
 choice.replaceChildren(...entries.map(({id,name})=>{
  const f=w.safariGrowth[id].family;
  return new Option(name+' ／ 第'+f.generation+'世代 ／ '+new Date(f.bornAt).toLocaleString('ja-JP'),id);
 }));
}
function safariPhotoAnimal(c,img,x,y,width,height){
 const scale=Math.min(width/img.naturalWidth,height/img.naturalHeight);
 const w=img.naturalWidth*scale,h=img.naturalHeight*scale;
 c.save();
 c.translate(x,y-5);
 c.scale(w*.51,Math.min(26,h*.13));
 const shadow=c.createRadialGradient(0,0,0,0,0,1);
 shadow.addColorStop(0,'#39270a80');shadow.addColorStop(1,'#39270a00');
 c.fillStyle=shadow;c.fillRect(-1,-1,2,2);
 c.restore();
 c.drawImage(img,x-w/2,y-h,w,h);
}
async function saveSafariPhoto(){
 const button=$('safariPhotoSave'),choice=$('safariPhotoChoice'),note=$('safariPhotoNote');
 const w=safariPhotoWorld(),id=choice.value,f=w?.safariGrowth?.[id]?.family;
 if(button.disabled||!f||!Object.hasOwn(SAFARI_NURSERIES,id))return;
 const area=SAFARI_AREAS.find(a=>a.background===SAFARI_NURSERIES[id]);
 const animal=items('safari').find(a=>a.id===id);
 const current=()=>safariPhotoWorld()===w&&w.safariGrowth?.[id]?.family===f&&choice.value===id;
 button.disabled=choice.disabled=true;note.textContent='画像を準備中…';
 try{
  const [bg,adult,calf]=await Promise.all(['assets/safari/'+area.background+'.webp',safariArt(id),safariJuvenile(id)].map(loadLocalImage));
  if(!current())return;
  if(!bg||!adult||!calf)throw Error('image');
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=820;
  const c=canvas.getContext('2d');
  drawCover(c,bg,0,0,1280,720);
  safariPhotoAnimal(c,adult,790,628,625,550);
  safariPhotoAnimal(c,calf,339,663,345,id==='safari-1'?360:272);
  c.fillStyle='#183632';c.fillRect(0,720,1280,100);
  c.fillStyle='#f4cb74';c.fillRect(0,720,1280,4);
  c.font='bold 34px sans-serif';c.fillText('サファリ　／　'+area.name,44,783,395);
  c.fillStyle='#fffaf0';c.font='bold 28px sans-serif';
  c.fillText(animal.name+'　 第'+f.generation+'世代の誕生',474,765,740);
  c.font='21px sans-serif';
  c.fillText(new Date(f.bornAt).toLocaleString('ja-JP')+'　｜　ゲーム内の誕生記録をイラストで再現',474,801,775);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!current())return;
  if(!blob)throw Error('png');
  download('QuietQuest-'+id+'-G'+f.generation+'-'+localDateStamp(new Date(f.bornAt))+'.png',blob,'image/png');
  note.textContent='画像を作成しました。ダウンロード先をご確認ください。';
 }catch{
  if(current())note.textContent='画像を作成できませんでした。通信や空き容量を確認してもう一度お試しください。';
 }finally{
  button.disabled=choice.disabled=false;
  if(!current())note.textContent='';
 }
}

// One-way references only. Never put a trail key into the classroom ID space.
const SAFARI_TRAIL_KEYS={
 'safari-0':'S01','safari-1':'S17','safari-2':'S09','safari-3':'S10',
 'safari-4':'S19','safari-5':'S23','safari-6':'S03','safari-7':'S11'
};
function safariTrailLink(code,text){
 const link=el('a','safari-trail-link',text+'（見本・別画面）');
 link.href='safari-trail.html?focus='+code;
 link.target='_blank';link.rel='noopener noreferrer';
 return link;
}
// Read-only, profile-scoped birth record. No inference from catalog counts.
function safariFamilyCard(tile,animal,w){
 const id=animal.id;
 if(!Object.hasOwn(SAFARI_NURSERIES,id))return;
 tile.append(safariTrailLink(SAFARI_TRAIL_KEYS[id],'観察する'));
 const family=w?.safariGrowth?.[id]?.family;
 if(!family)return;
 const area=SAFARI_AREAS.find(a=>a.background===SAFARI_NURSERIES[id]);
 const stage={calf:'子ども',junior:'若い個体',grown:'おとな'}[safariStage(id,family.seconds)];
 const card=el('details','safari-record');
 card.append(el('summary','','親子の記録 ／ 第'+family.generation+'世代'));
 card.append(el('p','',area.name+'で誕生　'+new Date(family.bornAt).toLocaleString('ja-JP')));
 const young=el('img','safari-record-young');
 young.loading='lazy';young.alt=animal.name+'の子どもの見本';young.src=safariJuvenile(id);
 young.style.cssText='width:100%;height:88px;object-fit:contain';
 card.append(young,el('p','','子どものころの姿 ／ 現在は'+stage),el('p','muted',SAFARI_FAMILY[id][2]));
 if(id==='safari-2')card.append(el('p','muted','ゲーム内の誕生記録です。特別観察の獲得にはなりません。'),safariTrailLink('E02','水辺の親子'));
 tile.append(card);
}

// Opt-in shadow draw. Never attach a trial result to a world or broadcast state.
const safariTrials=new WeakMap();
const safariTrialEnabled=typeof location!=='undefined'&&typeof URLSearchParams!=='undefined'&&new URLSearchParams(location.search).get('safariTrial')==='water';
function safariTrialPanel(){
 const panel=$('safariTrialPanel');
 if(!panel||!safariTrialEnabled)return;
 panel.hidden=$('safariStyle').value!=='lineage';
 $('safariTrialMode').disabled=!!run;
 if(!run||!safariTrials.has(run)){
  const status=$('safariTrialStatus'),text=run?'観察の機会を待っています。':'活動開始を待っています。';
  if(status.textContent!==text)status.textContent=text;
 }
}
function safariTrialStep(state,serial,mode,random){
 if(state.found||!serial||state.serial===serial)return state;
 const probability=mode==='fixed'&&state.misses>=15?1:
  mode==='gradual'?Math.min(1,.05+.95*state.misses/15):.05;
 const found=probability>=1||random()<probability;
 return {serial,found,tries:state.tries+1,misses:found?0:state.misses+(mode==='off'?0:1)};
}
function safariTrialEligible(r,serial){
 if(run!==r||r.test||r.mode!=='continue'||r.off||r.paused||message?.pause||
    r.theme!=='safari'||r.discovery?.serial!==serial||stateFor(vol)==='invalid'||
    $('safariStyle').value!=='lineage'||document.hidden)return false;
 const family=r.world.safariGrowth?.['safari-2']?.family;
 return !!family&&r.world.seen.includes('safari-2')&&safariStage('safari-2',family.seconds)!=='grown'&&
  habitatSelected('safari',r.world.total,$('habitatVisit').value,r.world.total-1)?.background==='water';
}
async function safariTrialObserve(r,serial){
 if(!safariTrialEnabled||!safariTrialEligible(r,serial))return;
 const previous=safariTrials.get(r)||{tries:0,misses:0};
 if(previous.found||previous.serial===serial)return;
 const pair=$('preview').querySelector('.objects[data-alert="none"] .safari-animal[data-id="safari-2"][data-family="pair"]');
 if(!pair)return;
 const images=[pair.querySelector('.safari-picture'),pair.querySelector('.safari-young')];
 if(images.some(i=>!i))return;
 try{await Promise.all(images.map(i=>i.decode()))}catch{return}
 if(!safariTrialEligible(r,serial)||!pair.isConnected||pair.closest('.objects')?.dataset.alert!=='none'||
    images.some(i=>!i.isConnected||!i.naturalWidth||!i.getClientRects().length||getComputedStyle(i).visibility!=='visible'))return;
 const state=safariTrialStep(safariTrials.get(r)||previous,serial,$('safariTrialMode').value,
  ()=>crypto.getRandomValues(new Uint32Array(1))[0]/4294967296);
 safariTrials.set(r,state);
 $('safariTrialStatus').textContent='有効な観察 '+state.tries+'回 ／ '+(state.found?'試験当選（記録なし）':'今回は見送り');
}
