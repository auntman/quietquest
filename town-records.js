'use strict';
// All achievements derive from saved world data, including legacy worlds.
const TOWN_TITLES=Object.freeze([
 {id:'first',name:'はじめの一歩',condition:'施設を1枠建設',test:w=>items('town').some(a=>w.seen.includes(a.id))},
 ...TOWN_DISTRICTS.map((d,i)=>({id:d.key,name:['緑豊かな暮らし','にぎわう商店街','みんなの公共施設','つながる都市'][i],condition:d.name+'の全施設を整備',test:w=>townDistrictProgress(w,d).complete})),
 {id:'city',name:'まちづくりマスター',condition:'全9枠を発見',test:w=>townMilestones(w).developed},
 {id:'upgrades',name:'街のリフォーム名人',condition:'全8施設をLv.3に改良',test:w=>townMilestones(w).upgraded},
 {id:'perfect',name:'未来へつながる街',condition:'全9枠の発見・全8施設の改良完了',test:w=>townMilestones(w).developed&&townMilestones(w).upgraded},
 {id:'50',name:'街を育て続ける仲間',condition:'建設記録50回',test:w=>w.total>=50},
 {id:'100',name:'街の歴史をつくる仲間',condition:'建設記録100回',test:w=>w.total>=100}
]);
function townTitleIds(w){return TOWN_TITLES.filter(t=>t.test(w)).map(t=>t.id)}
function townTitleDelta(before,w){return TOWN_TITLES.filter(t=>!before.includes(t.id)&&t.test(w)).map(t=>t.name)}
function townLongGoal(w){const m=townMilestones(w);if(!m.developed||!m.upgraded)return townGoal(w);if(w.total<50)return '次の目標：建設記録50回まであと'+(50-w.total)+'回。';if(w.total<100)return '次の目標：建設記録100回まであと'+(100-w.total)+'回。';return '全称号獲得！ 街を観賞したり、次のテーマに進んだりできます。'}
function savedTown(){return p?.worlds?.town||makeWorld()}
function renderTownTitles(){
 if(!p)return;const w=savedTown(),ids=new Set(townTitleIds(w)),m=townMilestones(w),districts=townDistricts(w);
 $('townTitleScope').textContent='セーブ：'+p.name+' ／ '+townIdentity(p).name+(p.worlds.town?'':'（まだ保存なし）');
 $('townTitleGoal').textContent=townLongGoal(w);
 $('townTitleGrid').replaceChildren(...TOWN_TITLES.map(t=>{const box=el('div','titlecard');box.dataset.earned=String(ids.has(t.id));box.append(el('b','',t.name),el('small','muted',t.condition),el('small','',ids.has(t.id)?'獲得済み':'未獲得'));return box}));
 const metrics=[['建設した施設・景観',items('town').filter(a=>w.seen.includes(a.id)).length,9],['地区整備完了',districts.filter(d=>d.complete).length,4],['施設改良完了',townMaxCount(w),8],['称号',ids.size,TOWN_TITLES.length]];
 $('townTitleProgress').replaceChildren(...metrics.map(([label,n,max])=>{const b=el('div','title-progress'),bar=el('progress');bar.max=max;bar.value=n;b.append(el('b','',label),el('p','',n+' / '+max),bar);return b}));
 $('townCertificate').disabled=!p.worlds.town||!m.developed;
 $('townNextFarm').disabled=!!run||!writable;
}
function townViewState(w,{day='day',motion='natural',life='on',district='auto',season='cycle',weather='auto',quality='standard',style='classic'}={}){
 return {theme:'town',townArtStyle:style,townEnv:townClimate(w.total,season,weather,quality),townDistrict:townDistrictFocus(w,district)?.key||'auto',townLifeMode:life,title:'街づくり',activity:'',goal:'',tasks:'',off:false,remaining:null,status:'観賞',state:'ready',manual:false,objects:townResidents(w),total:w.total,seen:w.seen.length,participants:0,progress:0,discovery:null,layout:'theater',gauge:'off',motion,effect:'off',daylight:day,noticeMode:'none',showClock:false,showCount:false,showSound:false,showDiscovery:false,message:null}
}
let townImageBusy=false;
function renderTownViewing(){
 if(!p)return;renderTownWorldList();renderTownWorldCatalog();const w=savedTown();townDistrictOptions($('townViewDistrict'),w);
 $('townViewNote').textContent=(run?'活動中：進行中の活動は停止しません。 ':'')+(p.worlds.town?townProgress(w)+' ／ '+townLongGoal(w):'継続活動で街を保存すると、ここに施設が表示されます。');
 $('townViewSave').disabled=townImageBusy||!p.worlds.town;
 renderProjection($('townViewPreview'),townViewState(w,{day:$('townViewDay').value,motion:$('townViewMotion').value,life:$('townViewLife').value,district:$('townViewDistrict').value,season:$('townViewSeason').value,weather:$('townViewWeather').value,quality:$('townViewQuality').value,style:$('townViewArtStyle').value}));
}
async function saveTownCertificate(){
 const w=structuredClone(savedTown()),name=p?.name+' ／ '+townIdentity(p).name;if(!p?.worlds?.town||!townMilestones(w).developed)return;
 const status=$('townCertificateStatus');
 try{const canvas=el('canvas');canvas.width=1440;canvas.height=960;const c=canvas.getContext('2d');if(!c)throw Error('画像合成を利用できません');
 const perfect=townMilestones(w).upgraded,stamp=localDateStamp();
 c.fillStyle='#faf4e7';c.fillRect(0,0,1440,960);c.strokeStyle='#376366';c.lineWidth=5;c.strokeRect(40,40,1360,880);c.strokeStyle='#c49d61';c.lineWidth=2;c.strokeRect(55,55,1330,850);
 c.textAlign='center';c.fillStyle='#294e52';c.font='36px serif';c.fillText('QuietQuest ／ 街づくり',720,155);c.font='bold 82px serif';c.fillText(perfect?'街の完全達成証':'街の完成達成証',720,300);
 c.font='48px serif';c.fillText(name,720,420,1220);c.font='32px sans-serif';c.fillText(perfect?'全9枠を発見し、全8施設の改良を完了しました。':'力を合わせ、全9枠の街を整備しました。',720,545,1220);
 c.font='30px sans-serif';c.fillText('建設 9/9　改良 '+townMaxCount(w)+'/8　建設記録 '+w.total+'回',720,655);c.fillText('称号 '+townTitleIds(w).length+'/'+TOWN_TITLES.length,720,710);c.font='26px sans-serif';c.fillText('発行日 '+stamp,720,830);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG変換に失敗しました');download('QuietQuest-街の達成証-'+stamp+'.png',blob,'image/png');status.textContent='達成証の保存を開始しました。';
 }catch(e){status.textContent='達成証を作れませんでした：'+e.message}
}
async function saveTownMemorial(){
 if(townImageBusy||!p?.worlds?.town)return;townImageBusy=true;const status=$('townViewImageStatus');$('townViewSave').disabled=true;
 status.textContent='記念画像を合成中…';let url=null;
 try{const w=structuredClone(savedTown()),name=p.name+' ／ '+townIdentity(p).name,day=$('townViewDay').value,showStats=$('townViewStats').checked,objects=townResidents(w),stamp=localDateStamp(),style=$('townViewArtStyle').value,life=$('townViewLife').value;
 const climate=townClimate(w.total,$('townViewSeason').value,$('townViewWeather').value,$('townViewQuality').value);const svg=illustratedScenery('town',w.total,day,climate,style);svg.setAttribute('width','800');svg.setAttribute('height','350');svg.setAttribute('preserveAspectRatio','none');
 // Serialized SVG images cannot resolve relative resources in a blob URL.
 const valley=svg.querySelector('.town-valley');
 if(valley){
  const scenery=await loadLocalImage(valley.getAttribute('href'));
  if(scenery){
   const layer=el('canvas');layer.width=scenery.naturalWidth;layer.height=scenery.naturalHeight;
   layer.getContext('2d').drawImage(scenery,0,0);
   valley.setAttribute('href',layer.toDataURL('image/png'));
  }else valley.remove();
 }
 url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
 const [bg,lifeImage,...imgs]=await Promise.all([loadLocalImage(url),townLifeStillImage(objects,day,life,climate.weather,style),...objects.map(o=>loadLocalImage(townArt(o.id,o.townLevel,day,style)))]);if(!bg||imgs.some(x=>!x))throw Error('必要な素材の読込に失敗しました');
 const canvas=el('canvas');canvas.width=1600;canvas.height=700;const c=canvas.getContext('2d');if(!c)throw Error('画像合成を利用できません');const W=canvas.width,H=canvas.height;c.drawImage(bg,0,0,W,H);
 for(const plan of townDistrictPlan(w.total,'auto',objects)){c.fillStyle=plan.color+'44';c.fillRect(W*plan.x/100-120,H*plan.y/100-34,240,38)}
 const list=objects.map((o,i)=>({o,im:imgs[i]})).sort((a,b)=>a.o.y-b.o.y);
 for(const {o,im} of list){const level=o.townLevel||1,city=o.id==='town-8',maxW=W*(city?.30:level===3?.22:level===2?.21:.20),maxH=H*(city?.30:o.y===90?.20:level>=2?.24:.23),scale=Math.min(maxW/im.naturalWidth,(maxH-18)/im.naturalHeight),iw=im.naturalWidth*scale,ih=im.naturalHeight*scale,x=W*o.x/100,y=H*o.y/100;c.drawImage(im,x-iw/2,y-ih-18,iw,ih);if(townCanUpgrade(o.id)){c.fillStyle='#243f48e6';c.fillRect(x-26,y-18,52,20);c.fillStyle='#fff';c.font='16px sans-serif';c.textAlign='center';c.fillText('Lv.'+level,x,y-3)}}
 if(lifeImage)c.drawImage(lifeImage,0,0,W,H);
 drawTownWeather(c,climate,W,H);
 if(showStats){c.textAlign='left';c.fillStyle='#163f47dd';c.fillRect(24,20,1080,84);c.fillStyle='#fff';c.font='bold 30px sans-serif';c.fillText('QuietQuest ／ '+name+' ／ '+stageLabel('town',w.total),44,54,1040);c.font='23px sans-serif';c.fillText(townProgress(w)+' ／ '+townClimateText(climate)+' ／ '+stamp,44,88,1040)}
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG変換に失敗しました');download('QuietQuest-街の記念画像-'+stamp+'.png',blob,'image/png');status.textContent='記念画像の保存を開始しました。';
 }catch(e){status.textContent='記念画像を作れませんでした：'+e.message}finally{if(url)URL.revokeObjectURL(url);townImageBusy=false;$('townViewSave').disabled=!p?.worlds?.town}
}
function bindTownRecords(){
 $('townCertificate').onclick=saveTownCertificate;
 $('townViewOpen').onclick=()=>selectTab('town-view');
 $('townViewFull').onclick=()=>$('townViewPreview').requestFullscreen?.().catch(()=>warn('全画面に切り替えられませんでした。'));
 $('townViewSave').onclick=saveTownMemorial;
 for(const id of ['townViewDay','townViewMotion','townViewLife','townViewDistrict','townViewSeason','townViewWeather','townViewQuality','townViewArtStyle'])$(id).onchange=renderTownViewing;
 $('townNextFarm').onclick=()=>{if(run||!writable)return;if(!themeChoices().includes('farm'))$('themeStatus').value='all';$('theme').value='farm';$('theme').dispatchEvent(new Event('input'));selectTab('main')};
}
