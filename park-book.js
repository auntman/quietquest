'use strict';

// Trial-only observations. Do not use classroom profiles or persistence here.
const PARK_QUESTIONS=[
 '風船の色は、夜の空にどんなふうに映るかな。',
 '屋根のふちと馬のまわりを見比べよう。',
 'テントの入り口はどこかな。夜は何が目印になるかな。',
 '売店を遠くから見つける手がかりを探そう。',
 '観覧車の中心から、外側に向かって光をたどろう。',
 'コースの一番高いところから、次の坂までを指でたどろう。',
 '劇場の入り口はどこかな。夜の明かりを手がかりにしよう。',
 '水が高く上がっているところを見つけよう。',
 'お城の一番高い塔はどこかな。窓の明かりも探そう。'
];
function parkHonors(w){
 const levels=Object.values(parkTrialLevels(w));
 const n=w.seen.length,props=PARK_TRIAL_AMENITIES.filter(a=>w.amenities[a.id]).length;
 return [
  ['開園の一歩','最初の施設を建設',n>=1],
  ['にぎわいの案内人','4種類を建設',n>=4],
  ['おもてなし名人','3設備を整備',props===3],
  ['遊園地の設計士','9種類を建設',n===9],
  ['改良の達人','3種類をLv.3に改良',levels.filter(l=>l===3).length>=3],
  ['夢の園長','全9種類をLv.3にして3設備を整備',props===3&&levels.every(l=>l===3)]
 ].map(([name,goal,earned],i)=>({name,goal,earned,image:'assets/park/badges/'+i+'.webp'}));
}
let parkBookWorld=null,parkBookStamp='',parkFocus='',parkCardBusy=false;
function parkCompare(w,id){
 const index=PARK_ART.findIndex((_,i)=>'park-'+i===id);
 if(index<0||!w.seen.includes(id))return;
 parkFocus=id;
 for(const b of $('parkCollection').children)b.setAttribute('aria-pressed',String(b.dataset.id===id));
 const name=items('park')[index].name,n=w.counts[id],lv=parkTrialLevel(w,id);
 $('parkPair').hidden=false;
 $('parkPairName').textContent=name+'　Lv.'+lv;
 for(const [key,time] of [['parkPairDay','lake'],['parkPairNight','night']]){
  const path=parkPath(parkBuilding(PARK_ART[index][0],lv),time);
  if($(key).getAttribute('src')!==path)$(key).src=path;
  $(key).alt=name+'の'+PARK_LIGHT[time];
 }
 const changes=$('parkChanges');
 if(changes.dataset.key!==id+'-'+lv){
  changes.dataset.key=id+'-'+lv;
  changes.replaceChildren();
  const add=(file,label)=>{
   const image=el('img');image.src=parkPath('decor/'+file,'lake');image.alt='';
   changes.append(image,el('span','',label));
  };
  if(lv>=2)add('bed'+index%3,'Lv.2 花壇');
  if(lv===3){
   const ride=PARK_ART[index][0];
   if(PARK_ADDITIONS[ride]){
    for(const time of ['lake','night']){
     const part=el('img');part.src=parkPath(parkGrand(ride),time);part.alt=PARK_GRAND_NAMES[index]+'の'+PARK_LIGHT[time];
     changes.append(part);
    }
   }
   changes.append(el('strong','','Lv.3 '+PARK_GRAND_NAMES[index]));
  }
  if(lv===3)add(index,'Lv.3 '+['風船の花飾り','白い木馬','サーカスの旗','ポップコーン','太陽の観覧車','市松模様の旗','仮面','イルカ','王冠'][index]);
 }
 $('parkPrompt').textContent=PARK_QUESTIONS[index];
 const log=w.visits[id];
 $('parkRecord').textContent='獲得 '+n+'回 ／ 初建設 '+(w.titles?new Date(log.first).toLocaleString('ja-JP'):log.first)+' ／ 最終獲得 '+(w.titles?new Date(log.last).toLocaleString('ja-JP')+' ／ 自動 '+log.auto+' 手動 '+log.manual:log.last)+' ／ '+(lv===3?'改良完了':'次の改良まであと '+((lv===1?3:6)-n)+'回');
}
function updateParkBook(w){
 if(parkBookWorld!==w){
  parkBookWorld=w;parkBookStamp='';parkFocus='';
  $('parkCollection').replaceChildren();$('parkBadges').replaceChildren();
  $('parkPair').hidden=true;$('parkCardStatus').textContent='';
  $('parkCard').disabled=true;
 }
 if(!w){$('parkAlbumCount').textContent='';return}
 const stamp=[w.total,Object.keys(w.amenities).length,$('parkBook').open].join('/');
 if(parkBookStamp===stamp)return;
 parkBookStamp=stamp;
 const honors=parkHonors(w);
 $('parkAlbumCount').textContent='施設 '+w.seen.length+'/9 ・ 称号 '+honors.filter(a=>a.earned).length+'/6';
 if(!$('parkBook').open)return;
 $('parkCard').disabled=parkCardBusy||!w.total;
 items('park').forEach((item,i)=>{
  const id=item.id,b=$('parkCollection').children[i]||el('button'),lv=parkTrialLevel(w,id);
  if(!b.parentNode){
   b.dataset.id=id;b.onclick=()=>parkCompare(w,id);
   $('parkCollection').append(b);
  }
  if(b.dataset.level===String(lv))return;
  b.dataset.level=lv;b.disabled=!lv;b.replaceChildren();
  if(lv){
   const im=el('img');im.src=parkPath(parkBuilding(PARK_ART[i][0],lv),'lake');im.alt='';
   b.append(im,el('span','',item.name+' Lv.'+lv));
  }else b.append(el('span','','未建設'),el('small','',w.total>=PARK_TRIAL_UNLOCKS[i]?'抽選対象':'累計'+PARK_TRIAL_UNLOCKS[i]+'回で解放'));
 });
 for(const [i,b] of [...$('parkCollection').children].entries()){
  if(b.disabled&&w.total>=PARK_TRIAL_UNLOCKS[i])b.lastChild.textContent='抽選対象';
 }
 if(w.seen.length)parkCompare(w,parkFocus||w.seen[0]);
 honors.forEach((a,i)=>{
  const tile=$('parkBadges').children[i]||el('div');
  if(tile.dataset.earned===String(a.earned))return;
  tile.dataset.earned=String(a.earned);
  const im=el('img');im.src=a.image;im.alt='';
  tile.replaceChildren(im,el('strong','',a.name),el('small','',(a.earned?'獲得済み　':'未達成　')+a.goal));
  if(w.titles?.[i])tile.append(el('small','',new Date(w.titles[i]).toLocaleString('ja-JP')));
  if(!tile.parentNode)$('parkBadges').append(tile);
 });
}
function bindParkBook(current,picture=()=>$('demoPreview').querySelector('.park-scenery'),label=null){
 $('parkBook').ontoggle=()=>updateParkBook(current());
 $('parkCard').onclick=async()=>{
  const w=current(),svg=picture(),name=label?.();
  if(!w?.total||parkCardBusy||!svg)return;
  const honors=parkHonors(w),complete=honors.every(a=>a.earned);
  const subtitle='建設 '+w.seen.length+'/9種類　　累計 '+w.total+'回　　称号 '+honors.filter(a=>a.earned).length+'/6';
  parkCardBusy=true;$('parkCard').disabled=true;$('parkCardStatus').textContent='準備中…';
  try{
   let still;
   if(svg.isConnected)still=parkStill(svg);
   else{
    const host=el('div');
    host.style.cssText='position:fixed;left:-9000px;width:800px;pointer-events:none';
    document.body.append(host);host.append(svg);
    try{still=parkStill(svg)}finally{host.remove()}
   }
   const [picture,...badges]=await Promise.all([gardenSvgImage(still),...honors.map(a=>loadLocalImage(a.image))]);
   if(!picture||badges.some(b=>!b))throw Error('画像を読み込めませんでした。');
   const canvas=el('canvas');canvas.width=1800;canvas.height=1280;
   const c=canvas.getContext('2d');
   c.fillStyle='#fff9e9';c.fillRect(0,0,1800,1280);
   c.strokeStyle='#b17c29';c.lineWidth=5;c.strokeRect(18,18,1764,1244);
   c.textAlign='center';c.fillStyle='#174e50';c.font='bold 57px sans-serif';
   c.fillText(complete?'遊園地　達成証':'遊園地　記念カード',900,93);
   c.font='30px sans-serif';c.fillText(subtitle,900,149);
   c.drawImage(picture,100,182,1600,700);
   honors.forEach((a,i)=>{
    const x=225+i*270;
    c.globalAlpha=a.earned?1:.2;c.drawImage(badges[i],x-87,908,174,174);c.globalAlpha=1;
    c.font='bold 26px sans-serif';c.fillText(a.name,x,1123,255);
    c.font='23px sans-serif';c.fillText(a.earned?'獲得済み':'未達成',x,1164);
   });
   c.font='24px sans-serif';c.fillText(name?'QuietQuest　／　'+name+'　・　開発版':'QuietQuest　／　建設試行の見本　・　授業の記録には残りません',900,1225,1630);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('画像を保存できませんでした。');
   if(w===current()){
    download('QuietQuest-park-'+(complete?'certificate':'card')+'.png',blob,'image/png');
    $('parkCardStatus').textContent='PNGの保存を開始しました。';
   }
  }catch(e){if(w===current())$('parkCardStatus').textContent=e.message}
  finally{parkCardBusy=false;$('parkCard').disabled=!current()?.total}
 };
}
