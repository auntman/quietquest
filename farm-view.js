'use strict';

const FARM_GUIDE = {
 'farm-1':['葉が広がるころ、土の中では根が太くなります。','タキイ種苗','https://www.takii.co.jp/tsk/manual/pdf/ninjin.pdf'],
 'farm-2':['スイートコーンは、春に種をまくと夏に収穫できます。','タキイ種苗','https://shop.takii.co.jp/info/calendar/detail/corn'],
 'farm-3':['赤くなる品種では、実の色が収穫の目印になります。','タキイ種苗','https://shop.takii.co.jp/info/calendar/detail/tomato'],
 'farm-4':['めんどりは、おんどりがいなくても卵を産みます。受精していない卵はひよこになりません。','農林水産省','https://www.maff.go.jp/j/pr/aff/2404/spe1_03.html'],
 'farm-5':['羊の毛を順に刈ると、毛が一枚の布のようにつながって取れます。','畜産技術協会','https://jlta.jp/test/archives/850'],
 'farm-6':['子牛を産んだ母牛が乳を出します。ゲームでは出産の場面を省いています。','Ｊミルク','https://www.j-milk.jp/findnew/chapter1/0103.html']
};

function setFarmPicture(pic,object,style){
 const {id,lifeStage,name,lifeLabel}=object;
 pic.alt=[name,lifeLabel].filter(Boolean).join(' ');
 pic.onerror=()=>{
  const fallback=farmArt(id,lifeStage);
  if(pic.getAttribute('src')!==fallback)pic.src=fallback;
  else pic.replaceWith(el('span','symbol',object.emoji));
 };
 pic.src=object.picture||farmArt(id,lifeStage,style);
}

function farmGuideRow(object,style){
 const row=el('article','farm-guide-row');
 const [fact,source,url]=FARM_GUIDE[object.id];
 const stages=farmCrop(object.id)?['seed','sprout','growing','harvest']:['young','adult'];
 const strip=el('div','farm-strip');
 for(const stage of stages){
  const current=stage===object.lifeStage;
  const label=FARM_STAGE_LABEL[stage];
  const figure=el('figure'),pic=el('img');
  pic.loading='lazy';
  setFarmPicture(pic,{...object,lifeStage:stage,lifeLabel:label},style);
  if(current)figure.setAttribute('aria-current','step');
  figure.append(pic,el('figcaption','',label+(current?'（今）':'')));
  strip.append(figure);
 }
 const link=el('a','',source);
 link.href=url;link.target='_blank';link.rel='noopener noreferrer';
 const description=el('p','',fact+'　');
 description.append(link);
 row.append(el('h4','',object.name),strip,description);
 return row;
}

function farmViewingState(world){
 const motion=$('farmViewMotion').value;
 return {
  theme:'farm',title:'農場経営',status:'観賞',state:'ready',layout:'theater',
  motion,daylight:$('farmViewDay').value,effect:'off',gauge:'off',noticeMode:'none',
  total:world.total,seen:world.seen.length,objects:farmResidents(world),progress:0,
  farmEnv:farmClimate(world.total,$('farmViewSeason').value,$('farmViewWeather').value,motion==='off'?'light':'standard'),
  farmLevels:farmEconomySnapshot(world),farmLifeMode:'on',farmZone:'auto',
  farmArtStyle:$('farmViewArtStyle').value
 };
}

const FARM_GOALS={collected:'全9枠を発見',harvested:'3種類の作物を収穫',produced:'6種類の資源を生産',expanded:'4施設をすべてLv.2に拡張'};
let farmCertificateBusy=false;
let farmImageBusy=false;
function farmNextGoal(world){
 const goals=farmMilestones(world),all=items('farm'),economy=farmEconomy(world);
 if(!goals.harvested){
  const crops=all.filter(a=>farmCrop(a.id)&&!farmEntry(world,a.id).harvests);
  const known=crops.filter(a=>world.seen.includes(a.id));
  return known.length?'次の目標　'+known.map(a=>a.name).join('・')+'を収穫しよう。':'次の目標　畑で新しい作物を見つけよう。';
 }
 if(!goals.produced){
  const pending=FARM_RESOURCES.filter(k=>!(economy.produced[k]>0));
  return '次の目標　'+pending.map(k=>FARM_RESOURCE_NAMES[k]).join('・')+'を生産しよう。';
 }
 if(!goals.expanded)return '次の目標　'+FARM_FACILITIES.filter(f=>farmFacilityLevel(world,f.id)<2).map(f=>f.name).join('・')+'をLv.2にしよう。';
 if(!goals.collected){
  const missing=all.filter(a=>!world.seen.includes(a.id));
  return '全施設の拡張を達成！ 次の目標　未発見の'+missing.length+'枠を見つけよう。';
 }
 const count=farmHarvests(world);
 return '全4実績達成！ 次の目標は収穫'+(Math.floor(count/10)+1)*10+'回。今の農場を保管して周回することもできます。';
}
function renderFarmViewing(){
 if(!p)return;
 renderFarmWorldList();
 renderFarmRecords();
 const world=p.worlds.farm;
 $('farmNextGoal').textContent=world?farmNextGoal(world):'';
 const available=!!world?.seen.length;
 $('farmViewNote').textContent=p.name+' ／ '+worldIdentity(p,'farm').name+' ／ '+(available?farmProgress(world)+(run?'　活動は別画面で継続中です。':'　観賞中の育成・生産は進みません。'):'「継続育成」で農場の活動を保存すると、ここで観賞できます。');
 $('farmViewSave').disabled=farmImageBusy||!available;
 $('farmViewFull').disabled=!available;
 $('farmCertificate').disabled=farmCertificateBusy||!available||!Object.values(farmMilestones(world)).some(Boolean);
 $('farmLedger').hidden=$('farmViewPreview').hidden=!available;
 if(!available){
  $('farmViewPreview').replaceChildren();
  $('farmGuide').replaceChildren();
  return;
 }
 const state=farmViewingState(world);
 renderProjection($('farmViewPreview'),state);
 const goals=farmMilestones(world);

 $('farmAchievements').replaceChildren(...Object.entries(FARM_GOALS).map(([key,label])=>{
  const card=el('div','titlecard');
  card.dataset.earned=String(goals[key]);
  const date=world.farmTitleDates?.[key];
  const earned=date?'獲得 '+new Date(date).toLocaleString('ja-JP'):'獲得済み（日時不明）';
  card.append(el('b','',FARM_TITLES[key]),el('small','',label),el('small','',goals[key]?earned:'挑戦中'));
  return card;
 }));
 $('farmViewResources').textContent=[farmResourceText(world),farmProductionText(world)].filter(Boolean).join(' ／ ');
 $('farmViewFacilities').textContent=farmFacilityText(world);
 const living=state.objects.filter(o=>farmLiving(o.id));
 $('farmGuide').replaceChildren(...(living.length?living.map(o=>farmGuideRow(o,state.farmArtStyle)):[el('p','muted','作物や家畜を発見すると、成長の様子を見比べられます。')]));
}

async function farmBackgroundImage(state){
 // A standalone SVG image cannot load its own external image dependencies.
 const svg=farmBackdrop(state.total,state.daylight,state.farmLevels,state.farmEnv,state.farmZone,state.farmArtStyle);
 return gardenSvgImage(svg);
}
async function gardenSvgImage(svg){
 const sources=new Map();
 for(const node of svg.querySelectorAll('image')){
  const path=node.getAttribute('href');
  if(!sources.has(path))sources.set(path,loadLocalImage(path).then(image=>{
   if(!image)throw Error('背景を読み込めませんでした');
   const layer=el('canvas');
   layer.width=image.naturalWidth;layer.height=image.naturalHeight;
   layer.getContext('2d').drawImage(image,0,0);
   return layer.toDataURL('image/png');
  }));
 }
 const nodes=[...svg.querySelectorAll('image')];
 await Promise.all(nodes.map(async node=>{
  node.setAttribute('href',await sources.get(node.getAttribute('href')));
 }));
 svg.setAttribute('width','1600');svg.setAttribute('height','700');
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
 try{return await loadLocalImage(url)}finally{URL.revokeObjectURL(url)}
}

async function saveFarmMemorial(){
 if(farmImageBusy||!p?.worlds.farm?.seen.length)return;
 const world=p.worlds.farm,state=farmViewingState(world);
 const caption=farmProgress(world)+' ／ '+farmClimateText(state.farmEnv);
 const status=$('farmImageStatus');
 farmImageBusy=true;$('farmViewSave').disabled=true;
 status.textContent='記念画像を作成中…';
 try{
  const props=farmSceneProps(state,state.daylight);
  const residents=state.objects.map(o=>farmSceneObject(o,state,state.daylight));
  const layers=[...props,...residents];
  const [background,...images]=await Promise.all([farmBackgroundImage(state),...layers.map(o=>loadLocalImage(o.picture))]);
  if(!background||images.some(im=>!im))throw Error('農場の素材を読み込めませんでした');
  const canvas=el('canvas');
  canvas.width=1600;canvas.height=700;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(background,0,0);
  layers.forEach((object,index)=>{
   const im=images[index],x=object.x*16,y=object.y*7;
   if(object.name==='shelter'){
    ctx.drawImage(im,x-object.width*8,y-object.height*7,object.width*16,object.height*7);
    return;
   }
   const maxWidth=object.width?object.width*16:object.parked?168:270;
   const maxHeight=object.height?object.height*7:object.sheltered||object.parked?105:142;
   const scale=Math.min(maxWidth/im.naturalWidth,maxHeight/im.naturalHeight);
   const width=im.naturalWidth*scale,height=im.naturalHeight*scale;
   ctx.drawImage(im,x-width/2,y-height,width,height);
  });
  drawTownWeather(ctx,state.farmEnv,1600,700);
  ctx.fillStyle='#15362fdd';ctx.fillRect(24,20,960,58);
  ctx.fillStyle='white';ctx.font='bold 26px sans-serif';
  ctx.fillText('QuietQuest ／ '+caption,44,58,916);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNGの変換に失敗しました');
  download('QuietQuest-農場-'+localDateStamp()+'.png',blob,'image/png');
  status.textContent='記念画像の保存を開始しました。';
 }catch(error){status.textContent='保存できませんでした。'+error.message}
 finally{farmImageBusy=false;$('farmViewSave').disabled=!p?.worlds.farm?.seen.length}
}

function bindFarmViewing(){
 bindFarmWorlds();
 for(const id of ['farmViewDay','farmViewSeason','farmViewWeather','farmViewArtStyle','farmViewMotion']){
  $(id).onchange=renderFarmViewing;
 }
 $('farmViewSave').onclick=saveFarmMemorial;
 $('farmCertificate').onclick=saveFarmCertificate;
 $('farmViewFull').onclick=()=>$('farmViewPreview').requestFullscreen?.().catch(()=>warn('全画面に切り替えられませんでした。'));
}

// The sample pays the regular upgrade costs using simulated production only.
function farmDemoWorld(units,level){
 const world={total:24,objects:[],seen:items('farm').map(a=>a.id),farmLife:{},farmEconomy:farmEmptyEconomy()};
 for(const id of world.seen.filter(farmLiving)){
  const growth=farmCrop(id)?units:(units===12?16:0);
  world.farmLife[id]={units:growth,harvests:0};
 }
 for(let i=0;i<level;i++){
  for(const facility of FARM_FACILITIES){
   const produced=world.farmEconomy.produced;
   for(const [key,n] of Object.entries(farmCost(world,facility))){
    produced[key]=(produced[key]||0)+n;
   }
   farmExpand(world,facility.id);
  }
 }
 for(const id of world.seen.filter(farmCrop)){
  world.farmLife[id].harvests=world.farmEconomy.produced[FARM_NAMES[farmIndex(id)]]||0;
 }
 return world;
}

async function saveFarmCertificate(){
 const world=p?.worlds.farm;
 if(farmCertificateBusy||!world)return;
 const goals=farmMilestones(world);
 const earned=Object.keys(FARM_GOALS).filter(key=>goals[key]);
 if(!earned.length)return;
 const status=$('farmImageStatus');
 const name=p.name+' ／ '+worldIdentity(p,'farm').name,stamp=localDateStamp(),progress=farmProgress(world);
 farmCertificateBusy=true;$('farmCertificate').disabled=true;
 try{
  const canvas=el('canvas');
  canvas.width=1440;canvas.height=960;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#fffaf0';ctx.fillRect(0,0,1440,960);
  const hills=await loadLocalImage(FARM_HILLS);
  if(hills)ctx.drawImage(hills,0,0,1440,252);
  ctx.strokeStyle='#375d4b';ctx.lineWidth=5;ctx.strokeRect(28,28,1384,904);
  ctx.strokeStyle='#b78a40';ctx.lineWidth=2;ctx.strokeRect(40,40,1360,880);
  ctx.textAlign='center';ctx.fillStyle='#24483e';
  ctx.font='bold 68px serif';ctx.fillText('農場の達成証',720,353);
  ctx.font='bold 46px serif';ctx.fillText(name,720,449,1200);
  ctx.font='34px sans-serif';
  earned.forEach((key,i)=>ctx.fillText(FARM_TITLES[key]+'　'+FARM_GOALS[key],720,548+i*54,1200));
  ctx.font='28px sans-serif';ctx.fillText(progress,720,795);
  ctx.font='24px sans-serif';ctx.fillText('QuietQuest　発行日 '+stamp,720,878);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNGの変換に失敗しました');
  download('QuietQuest-農場の達成証-'+stamp+'.png',blob,'image/png');
  status.textContent='達成証の保存を開始しました。';
 }catch(error){status.textContent='保存できませんでした。'+error.message}
 finally{
  farmCertificateBusy=false;
  $('farmCertificate').disabled=!p?.worlds.farm||!Object.values(farmMilestones(p.worlds.farm)).some(Boolean);
 }
}
