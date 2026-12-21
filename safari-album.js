'use strict';
// Immutable event tuples for catalog-only sessions and partial exports.
// Continuing worlds retain the original log as the only discovery source.
const SafariAlbum=(()=>{
 const cache=new WeakMap();
 const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 const stamp=t=>Number.isSafeInteger(t)&&Math.abs(t)<=8640000000000000;
 const bad=()=>{throw Error('サファリの図鑑・写真の記録が不正です')};
 const code=i=>i<40?SafariLab.code(i):(i<44?'F0'+(i-39):'E0'+(i-43));
 const category=i=>i<40?'生き物':i<44?'幻想':'特別観察';
 const names=['群れ','水飲み','親子','水辺の親子を観察'];
 function validatePhotos(list,s){
  if(list===undefined)return;
  if(!Array.isArray(list)||list.length>(s?10012:500000))bad();
  for(const row of list){
   if(!Array.isArray(row)||row.length!==8)bad();
   const [seed,n,t,i,a,env,kind,g]=row;
   if(!valid(seed,4294967295)||!valid(n,10000)||!n||!stamp(t)||!valid(i,39)||!valid(a,5)||
      !valid(env,63)||!valid(kind,12)||!valid(g,10000)||(kind===12?g<2||!SafariLife.species.includes(i):g!==0))bad();
   if(kind<4&&(![[0,1],[8,11,12],[0,1],[8]][kind].includes(i)||a!==(kind===1||kind===3?1:0)))bad();
   if(s&&kind>=4&&(s.log[n-1]?.[2]!==a||s.log[n-1]?.[3]!==i||s.life.times[n-s.life.start-1]!==t||s.calendar?.scenes[n-s.calendar.start-1]!==env))bad();
   if(s&&(seed!==s.bonus.seed||n>s.total||
     (kind<3?s.observed[kind]!==n||s.ready[kind]?.subject!==i:
      kind===3?s.bonus.pairAt!==n||i!==8:
      kind===12?s.life.families[i]?.[g-1]?.at!==n:s.bonus.found[kind-4]!==n)))bad();
  }
 }
 function validate(q){
  if(q?.safariCards!==undefined){
   if(!Array.isArray(q.safariCards)||q.safariCards.length>1000000)bad();
   for(const row of q.safariCards){
    if(!Array.isArray(row)||row.length!==4||!valid(row[0],4294967295)||!valid(row[1],10000)||!row[1]||
      !(row[2]===null||stamp(row[2]))||!valid(row[3],47))bad();
   }
  }
  validatePhotos(q?.safariPhotos48);
 }
 function capture(r,kind,i,area,generation=0){
  if(r.test||r.mode==='single')return;
  const s=r.safari48;
  const t=kind<4?Date.now():s.life.times.at(-1);
  const env=kind<4?SafariCalendar.encode(SafariCalendar.current(s)):s.calendar.scenes.at(-1);
  const shot=[s.bonus.seed,s.total,t,i,area,env,kind,generation];
  (s.photos??=[]).push(shot);
  if(r.mode==='catalog')(p.safariPhotos48??=[]).push(shot);
 }
 function observed(r,j){
  if(!r?.safari48)return;
  const i=j===3?8:r.safari48.ready[j].subject;
  capture(r,j,i,j===1||j===3?1:0);
  if(!r.test&&r.mode==='catalog')persist(true);
 }
 function found(r,i,extra){
  if(r.test||r.mode==='single')return;
  const s=r.safari48,h=s.life.families[i];
  for(const k of extra)capture(r,k-36,i,s.last);
  if(h?.length>1&&h.at(-1).at===s.total)capture(r,12,i,s.last,h.length);
  if(r.mode==='catalog'){
   for(const id of [i,...extra])(p.safariCards??=[]).push([s.bonus.seed,s.total,s.life.times.at(-1),id]);
   persist(true);
  }
 }
 function cards(record){
  if(cache.has(record))return cache.get(record);
  const t=record.trial,life=record.life;
  const result=t.log.map((row,j)=>[t.bonus.seed,j+1,life?.times[j-life.start]??null,row[3]]);
  const restored=SafariClass.restore(record);
  restored.bonus.found.forEach((n,j)=>{if(n)result.push([...result[n-1].slice(0,3),40+j])});
  cache.set(record,result);return result;
 }
 function collect(profiles){
  const events=new Map(),photos=new Map();
  function include(rows,map){for(const row of rows||[])map.set(row.join('/'),row)}
  for(const q of profiles){
   include(q.safariCards,events);include(q.safariPhotos48,photos);
   for(const r of [...(q.safari48Rounds||[]),q.safari48])if(r){
    include(cards(r),events);include(r.photos,photos);
   }
  }
  return {events:[...events.values()],photos:[...photos.values()].sort((a,b)=>b[2]-a[2])};
 }
 function transfer(source,target){
  const {events,photos}=collect([source]);
  if(events.length)target.safariCards=structuredClone(events);
  if(photos.length)target.safariPhotos48=structuredClone(photos);
 }
 const art=k=>'assets/safari/'+k+'.webp';
 const entry=i=>SafariClass.entries[i];
 function title(row){
  const [,,,i,,,kind,g]=row;
  if(kind<4)return names[kind]+'・'+entry(i)[0];
  if(kind===12)return entry(i)[0]+'・第'+g+'世代の誕生';
  return (kind<8?'幻想・':'特別観察・')+entry(kind+36)[0];
 }
 let album=[],ticket=0,photo=null;
 const worldNames=new Map();
 const world=row=>worldNames.get(row[0])||'図鑑・引継ぎ';
 function changed(){
  if(!$('tab-catalog').hidden&&$('safariAlbum').open&&!$('safariAlbum').hidden){
   refresh();renderCatalogPrint();
  }
 }
 function refresh(){
  if(!$('safariAlbum').open)return;
  const profiles=$('catScope').value==='all'?data.profiles:[p];
  const {events,photos}=collect(profiles);
  const filter=$('albumWorld'),previous=filter.value;
  worldNames.clear();
  for(const q of profiles){
   const rounds=q.safari48Rounds||[];
   [...rounds,q.safari48].forEach((record,j)=>{
    if(!record)return;
    const seed=record.trial.bonus.seed;
    if(!worldNames.has(seed))worldNames.set(seed,(profiles.length>1?q.name+' ／ ':'')+'第'+(j+1)+'周'+(j<rounds.length?'（保管）':''));
   });
  }
  const keys=[...new Set(photos.map(row=>row[0]))];
  filter.replaceChildren(new Option('すべての写真','all'),...keys.map((seed,i)=>new Option(worldNames.get(seed)||'図鑑・引継ぎ '+(i+1),String(seed))));
  if(keys.some(seed=>String(seed)===previous))filter.value=previous;
  filter.parentElement.hidden=keys.length<2;
  album=photos.filter(row=>filter.value==='all'||String(row[0])===filter.value);
  const counts=Array.from({length:48},()=>({count:0}));
  for(const [,,date,id] of events){
   const c=counts[id];c.count++;
   if(date===null)c.unknown=true;
   else{c.first=Math.min(c.first??date,date);c.last=Math.max(c.last??date,date)}
  }
  const type=$('safariKind').value;
  rows=counts.flatMap((c,i)=>{
   if(type!=='all'&&category(i)!==type)return [];
   const [name,path,prompt]=entry(i);
   const first=c.unknown||!c.count?null:c.first;
   return [{id:'safari48-'+code(i),theme:'safari',kind:category(i),name,art:art(path),prompt,count:c.count,
    first:first==null?'未記録':localDateStamp(new Date(first)),start:first,last:c.last,slot:i}];
  });
  if($('safariOrder').value==='recent')rows.sort((a,b)=>(b.last??-Infinity)-(a.last??-Infinity));
  if($('safariOrder').value==='count')rows.sort((a,b)=>b.count-a.count);
  $('albumTotal').textContent='発見 '+rows.filter(r=>r.count).length+' / '+rows.length+'枠　記念写真 '+album.length+'枚';
  const grid=$('safariTiles');grid.replaceChildren();
  for(const r of rows){
   if(!r.count&&!$('catUnknown').checked)continue;
   const tile=el('article','tile');
   tile.append(el('small','',code(r.slot)+'　'+r.kind));
   if(r.count){
    const img=new Image();img.loading='lazy';img.src=r.art;img.alt=r.name;
    tile.append(img,el('strong','',r.name+' × '+r.count),el('small','','初回 '+SafariLife.fmt(r.start)),el('small','','最終 '+SafariLife.fmt(r.last)));
    if(r.prompt)tile.append(el('p','',r.prompt));
   }else tile.append(el('strong','','？？？'));
   grid.append(tile);
  }
  page=0;showPage();
 }
 let rows=[],page=0;
 function showPage(){
  const list=$('albumShots');list.replaceChildren();
  if(!album.length)list.append(el('p','muted','まだ写真がありません。授業中に観察カードを開いて、群れや水飲みの場面を見てみましょう。'));
  album.slice(page,page+8).forEach(row=>{
   const b=el('button','',title(row)+'　'+SafariLife.fmt(row[2])+' ／ '+world(row));
   b.type='button';b.onclick=()=>open(row);list.append(b);
  });
  $('albumBack').disabled=!page;$('albumMore').disabled=page+8>=album.length;
  $('albumNav').hidden=album.length<=8;
 }
 function render(key){
  const panel=$('safariAlbum');
  panel.hidden=!['all','safari'].includes(key);
  if(panel.hidden){rows=[];panel.dataset.last=key;return}
  const note=key==='safari'?'従来9枠　':'';
  $('catSummary').textContent=note+$('catSummary').textContent+'　／　サファリ授業用48枠は下の累計図鑑で別集計';
  if(key==='safari'&&panel.dataset.last!=='safari')panel.open=true;
  panel.dataset.last=key;
  if(panel.open)refresh();
 }
 function print(){
  if($('safariAlbum').hidden)return [];
  if($('safariAlbum').open)return rows.filter(r=>r.count);
  return [];
 }
 async function open(row){
  const token=++ticket,[,,t,i,a,sky,k]=row;
  const dialog=$('shotDialog'),canvas=$('shotCanvas'),note=$('shotNote');
  photo=null;canvas.hidden=true;$('shotSave').disabled=true;
  $('shotName').textContent=title(row)+' ／ '+world(row);note.textContent='画像を準備中…';dialog.showModal();
  const env=SafariCalendar.decode(sky),fantasy=k>=4&&k<8;
  const bg=fantasy?['trail/sunset','trail/stars','trail/rainbow','trail/dawn'][k-4]:SafariClass.backgrounds[a];
  const adult=entry(i)[1],young=i===1?'trail/gnu-young':adult+'-young';
  let poses=[[adult,640,648,720,510]];
  if(k===0||k===8){
   const path=k===0&&i===0?'trail/zebra-step':'trail/gnu-step';
   poses=[[path,266,444,301,174],[path,770,434,265,160],[path,1000,604,390,280],[k===8?'trail/zebra-step':path,452,661,576,389]];
  }else if(k===1)poses=i===8?[['trail/drink',640,640,795,530]]:[[adult,276,526,380,300],['trail/drink',830,666,660,496]];
  else if(k===2||k===3||k===9||k===12){
   const elephant=k===3||k===9;
   poses=[[elephant?'elephant':adult,817,635,690,520],[elephant?'elephant-young':young,317,673,355,284]];
  }else poses[0][0]=entry(k+36)[1];
  try{
   const [background,...images]=await Promise.all([bg,...poses.map(x=>x[0])].map(path=>loadLocalImage(art(path))));
   if(token!==ticket||!dialog.open)return;
   if(!background||images.some(im=>!im))throw Error();
   canvas.width=1280;canvas.height=840;
   const ctx=canvas.getContext('2d');
   drawCover(ctx,background,0,0,1280,720);
   if(!fantasy){
    ctx.save();paintSavanna(ctx,1280/960,SafariLab.keys[a],false,env.season,env.time,env.weather);ctx.restore();
   }
   poses.forEach((pose,j)=>safariPhotoAnimal(ctx,images[j],...pose.slice(1)));
   if(!fantasy&&env.weather==='rain'){
    const plan=forestRainPlan(a===1?'stream':'beginning','normal',env.time);
    for(const front of [false,true])paintForestRain(ctx,plan,0,1280,720,front);
   }
   ctx.fillStyle='#143a35';ctx.fillRect(0,720,1280,120);
   ctx.fillStyle='#f6d68a';ctx.fillRect(0,720,1280,4);
   ctx.font='bold 36px sans-serif';ctx.fillText(title(row),38,773,1190);
   ctx.fillStyle='#fff';ctx.font='25px sans-serif';
   const climate=['乾季','移行期','雨季','移行期'][env.season]+'・'+({day:'昼',night:'夜',dusk:'夕方',dawn:'朝'})[env.time]+'・'+({sun:'晴れ',rain:'雨',cloud:'曇り',after:'雨上がり'})[env.weather];
   ctx.fillText('サファリ ／ '+SafariClass.zones[a]+'　'+climate+'　｜　'+SafariLife.fmt(t),38,817,1200);
   note.textContent='ゲームの記録から再現したイラストです。';canvas.hidden=false;
   photo=row;$('shotSave').disabled=false;
  }catch{if(token===ticket)note.textContent='画像を作成できません。通信状態を確認して、もう一度開いてください。'}
 }
 function bind(){
  $('toSafariAlbum').onclick=()=>{
   $('catScope').value='profile';$('catTheme').value='safari';$('safariKind').value='all';
   $('albumWorld').value='all';$('safariAlbum').open=true;
   selectTab('catalog');$('safariAlbum').scrollIntoView({block:'start'});
  };
  $('albumWorld').onchange=refresh;
  $('shotDialog').onclose=()=>{ticket++;photo=null;$('shotCanvas').width=$('shotCanvas').height=1};
  $('shotClose').onclick=()=>$('shotDialog').close();
  $('shotSave').onclick=()=>{
   const current=photo;if(!current)return;
   $('shotCanvas').toBlob(blob=>{
    if(photo!==current)return;
    if(blob)download('QuietQuest-サファリ-'+title(current)+'-'+localDateStamp(new Date(current[2]))+'.png',blob,'image/png');
    else $('shotNote').textContent='PNGを作成できませんでした。';
   });
  };
  $('albumBack').onclick=()=>{page=Math.max(0,page-8);showPage()};
  $('albumMore').onclick=()=>{page+=8;showPage()};
  for(const id of ['safariKind','safariOrder'])$(id).onchange=()=>{refresh();renderCatalogPrint()};
  $('safariAlbum').ontoggle=()=>{if(p){refresh();renderCatalogPrint()}};
 }
 return {changed,bind,render,print,found,observed,validate,validatePhotos,transfer};
})();
