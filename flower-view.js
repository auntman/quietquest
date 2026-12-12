'use strict';
let flowerExportBusy=false;
function flowerViewingState(w){
 const motion=$('flowerViewMotion').value;
 return {theme:'flowers',title:T.flowers[0],status:'観賞',state:'ready',layout:'theater',motion,daylight:$('flowerViewDay').value,effect:'off',gauge:'off',noticeMode:'none',total:w.total,seen:w.seen.length,objects:flowerResidents(w),progress:0,flowerLevels:flowerLevels(w),flowerEnv:flowerClimate(w.total,$('flowerViewSeason').value,$('flowerViewWeather').value,motion==='off'?'light':'standard'),flowerLifeMode:$('flowerViewLife').value,off:false}
}
function flowerGuideRow(o,w){
 const row=el('article','flower-guide-row'),strip=el('div','farm-strip flower-strip'),colors=el('div','farm-strip flower-colors');
 row.append(el('h4','',o.name));
 for(const stage of FLOWER_STAGES){
  const figure=el('figure'),pic=el('img'),current=stage===o.lifeStage;
  pic.loading='lazy';pic.alt=o.name+'・'+FLOWER_LABELS[stage];pic.src=flowerArt(o.id,stage,o.flowerColor);
  if(current)figure.setAttribute('aria-current','step');
  figure.append(pic,el('figcaption','',FLOWER_LABELS[stage]+(current?'（今）':'')));strip.append(figure)
 }
 for(const [i,label] of FLOWER_COLORS[flowerIndex(o.id)].entries()){
  const figure=el('figure'),earned=flowerColorCount(w,o.id)>i;
  figure.dataset.earned=String(earned);
  if(earned){const pic=el('img');pic.loading='lazy';pic.alt=o.name+'・'+label;pic.src=flowerArt(o.id,'bloom',i);figure.append(pic)}
  else figure.append(el('div','flower-unknown','？'));
  figure.append(el('figcaption','',label+' '+(earned?'収集済':'未収集')));colors.append(figure)
 }
 const e=flowerEntry(w,o.id);row.append(strip,el('p','muted','開花 '+e.blooms+'回 ／ 採種 '+e.seeds+'回'),colors);return row
}
function renderFlowerViewing(){
 if(!p)return;
 renderFlowerWorldList();renderFlowerRecords();
 const w=p.worlds.flowers,available=!!w?.seen.length;
 $('flowerViewNote').textContent=p.name+' ／ '+(available?flowerProgress(w)+(run?' ／ 保存済みの状態を表示しています。':' ／ 観賞で育成や記録は変わりません。'):'「継続育成」で庭園を保存すると観賞できます。');
 $('flowerViewPreview').hidden=$('flowerViewLedger').hidden=!available;
 $('flowerViewFull').disabled=!available;
 $('flowerViewSave').disabled=flowerExportBusy||!available;
 $('flowerCertificate').disabled=flowerExportBusy||!available||!flowerTitleIds(w).length;
 if(!available){$('flowerViewPreview').replaceChildren();$('flowerGuide').replaceChildren();$('flowerAchievements').replaceChildren();$('flowerViewGoal').textContent='';return}
 const state=flowerViewingState(w),earned=flowerTitleIds(w);renderProjection($('flowerViewPreview'),state);
 $('flowerViewGoal').textContent=flowerLongGoal(w);
 $('flowerViewResources').textContent=flowerDecorText(w)+' ／ '+flowerFacilityText(w);
 $('flowerAchievements').replaceChildren(...Object.entries(FLOWER_GOALS).map(([key,label])=>{
  const card=el('div','titlecard'),has=earned.includes(key),date=w.flowerTitleDates?.[key];card.dataset.earned=String(has);
  card.append(el('b','',FLOWER_TITLES[key]),el('small','',label),el('small','',has?(date?'獲得 '+new Date(date).toLocaleString('ja-JP'):'獲得済み（日時不明）'):'挑戦中'));return card
 }));
 const picks=new Map([...$('flowerGuide').querySelectorAll('.flower-pick')].map(node=>[node.value,node.checked]));
 const scope=JSON.stringify([p.id,worldIdentity(p,'flowers').id]);
 const same=$('flowerGuide').dataset.scope===scope;
 $('flowerGuide').dataset.scope=scope;
 $('flowerGuide').replaceChildren(...state.objects.filter(o=>flowerLiving(o.id)).map(o=>{
  const row=flowerGuideRow(o,w);
  flowerPrintControls(row,o);
  if(same&&picks.has(o.id))row.querySelector('.flower-pick').checked=picks.get(o.id);
  return row;
 }));
 $('flowerPrint').disabled=!$('flowerGuide').childElementCount;
 $('flowerPrintStatus').textContent='';
}
async function flowerMemorialCanvas(state){
 const canvas=el('canvas');canvas.width=1600;canvas.height=700;
 const ctx=canvas.getContext('2d'),background=await gardenSvgImage(flowerBackdrop(state.total,state.daylight,state.flowerLevels,state.flowerEnv));
 if(!background)throw Error('庭園背景を読み込めませんでした');ctx.drawImage(background,0,0,1600,700);
 const images=await Promise.all(state.objects.map(o=>loadLocalImage(flowerArt(o.id,o.lifeStage,o.flowerColor))));
 for(const [i,o] of state.objects.entries()){
  const im=images[i];if(!im)throw Error('花の素材を読み込めませんでした');
  const scale=Math.min((o.id==='flowers-8'?368:288)/im.naturalWidth,175/im.naturalHeight),width=im.naturalWidth*scale,height=im.naturalHeight*scale;
  ctx.drawImage(im,o.x*16-width/2,o.y*7-height,width,height);
 }
 const holder=el('div');renderFlowerLife(holder,{...state,motion:'off'},state.daylight);
 const layer=holder.querySelector('.flower-life');if(layer){const image=await gardenSvgImage(layer);if(!image)throw Error('訪花演出を読み込めませんでした');ctx.drawImage(image,0,0,1600,700)}
 drawTownWeather(ctx,state.flowerEnv,1600,700);
 return canvas
}
async function saveFlowerImage(certificate=false){
 const w=p?.worlds.flowers;if(flowerExportBusy||!w?.seen.length)return;
 const earned=flowerTitleIds(w);if(certificate&&!earned.length)return;
 const state=flowerViewingState(w),name=p.name+' ／ '+worldIdentity(p,'flowers').name,stamp=localDateStamp(),progress=flowerProgress(w),status=$('flowerImageStatus');
 flowerExportBusy=true;$('flowerViewSave').disabled=$('flowerCertificate').disabled=true;status.textContent='画像を作成中…';
 try{
  const scene=await flowerMemorialCanvas(state);let canvas=scene,ctx=canvas.getContext('2d');
  if(certificate){
   canvas=el('canvas');canvas.width=1440;canvas.height=960;ctx=canvas.getContext('2d');
   ctx.fillStyle='#fffaf2';ctx.fillRect(0,0,1440,960);ctx.drawImage(scene,0,0,1600,700,40,40,1360,320);
   ctx.strokeStyle='#51785d';ctx.lineWidth=5;ctx.strokeRect(28,28,1384,904);ctx.strokeStyle='#b69761';ctx.lineWidth=2;ctx.strokeRect(40,40,1360,880);
   ctx.textAlign='center';ctx.fillStyle='#305c49';ctx.font='bold 62px serif';ctx.fillText('庭園の達成証',720,447);ctx.font='bold 40px serif';ctx.fillText(name,720,517,1200);
   ctx.font='32px sans-serif';earned.forEach((k,i)=>ctx.fillText(FLOWER_TITLES[k]+'　'+FLOWER_GOALS[k],720,584+i*54,1200));
   ctx.font='25px sans-serif';ctx.fillText(progress,720,838,1240);ctx.fillText('QuietQuest　発行日 '+stamp,720,887)
  }else{ctx.fillStyle='#24493ee8';ctx.fillRect(24,20,1552,54);ctx.fillStyle='white';ctx.font='bold 25px sans-serif';ctx.fillText('QuietQuest ／ '+name+' ／ '+progress+' ／ '+flowerClimateText(state.flowerEnv),44,56,1512)}
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNGの変換に失敗しました');
  download('QuietQuest-庭園'+(certificate?'の達成証':'')+'-'+stamp+'.png',blob,'image/png');status.textContent='画像の保存を開始しました。';
 }catch(error){status.textContent='保存できませんでした。'+error.message}
 finally{flowerExportBusy=false;const current=p?.worlds.flowers;$('flowerViewSave').disabled=!current?.seen.length;$('flowerCertificate').disabled=!current?.seen.length||!flowerTitleIds(current).length}
}
function bindFlowerViewing(){
 bindFlowerWorlds();bindFlowerPrint();
 for(const id of ['flowerViewDay','flowerViewSeason','flowerViewWeather','flowerViewMotion','flowerViewLife'])$(id).onchange=renderFlowerViewing;
 $('flowerViewSave').onclick=()=>saveFlowerImage(false);$('flowerCertificate').onclick=()=>saveFlowerImage(true);
 $('flowerViewFull').onclick=()=>$('flowerViewPreview').requestFullscreen?.().catch(()=>warn('全画面に切り替えられませんでした。'));
}

// Demo-only comparison. This does not create a world or record discoveries.
function initFlowerSampler(){
 const species=$('sampleSpecies'),color=$('sampleColor');
 for(const item of items('flowers').filter(item=>flowerLiving(item.id))){
  species.add(new Option(item.name,item.id));
 }
 const show=()=>{
  const id=species.value;
  const cards=FLOWER_STAGES.map(stage=>{
   const card=el('figure'),image=el('img');
   image.src=flowerArt(id,stage,Number(color.value));
   image.alt=species.selectedOptions[0].text+'・'+FLOWER_LABELS[stage];
   card.append(image,el('figcaption','',FLOWER_LABELS[stage]));
   return card;
  });
  $('sampleStrip').replaceChildren(...cards);
  $('sampleNote').replaceChildren(flowerNote(id));
  $('sampleStatus').textContent='';
 };
 species.onchange=()=>{
  const labels=FLOWER_COLORS[flowerIndex(species.value)];
  color.replaceChildren(...labels.map((label,i)=>new Option(label,String(i))));
  show();
 };
 $('sampleSave').onclick=async()=>{
  const item=items('flowers').find(o=>o.id===species.value);
  $('sampleSave').disabled=true;
  try{await exportFlowerCards([{...item,flowerColor:Number(color.value)}],$('sampleStatus'),false)}
  finally{$('sampleSave').disabled=false}
 };
 color.onchange=show;
 species.onchange();
}
