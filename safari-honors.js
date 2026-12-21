'use strict';
// Derived trial state only. Never infer a date or convert classroom records.
function safariHonors(lab,s){
 const developed=i=>lab.level(s,i)===3;
 const fantasy=s.bonus.found.slice(0,4).filter(Boolean).length;
 const special=s.bonus.found.slice(4).filter(Boolean).length;
 const slots=s.size+fantasy+special;
 const goals=[
  ['初めてのサファリ','最初の発見',s.total>0],
  ['草原の観察者','草原をLv.3にする',developed(0)],
  ['群れの見守り人','群れの場面を観察する',!!s.observed[0]],
  ['水辺の探検家','水辺をLv.3にする',developed(1)],
  ['岩山の案内人','岩山をLv.3にする',developed(3)],
  ['湿地の観察者','湿地をLv.3にする',developed(4)],
  ['幻の目撃者','幻想の動物を発見する',fantasy>0],
  ['サファリの案内人','全区域の発展と3場面の観察',lab.complete(s)],
  ['野生動物博士','実在の動物を40種発見する',s.size===40],
  ['伝説の探検家','図鑑の全48枠を集める',slots===48]
 ];
 const [visits,kinds]=lab.targets(s);
 let next;
 if(!goals[7][2]){
  const i=lab.keys.findIndex((_,j)=>!developed(j));
  if(i<5&&i>=0)next=['草原','水辺','林','岩山','湿地'][i]+'を育てよう。観察 '+Math.min(s.hits[i],visits)+' / '+visits+'回、発見 '+Math.min(s.types[i],kinds)+' / '+kinds+'種';
  else if(i===5)next=lab.open(s,5)?'星の拠点を完成させよう。あと'+(3-s.hits[5])+'回':'星の区域を開こう。通算100回と実在24種が目標だよ。';
  else next=['草原で群れ','水辺で水飲み','草原で親子'][s.observed.findIndex(n=>!n)]+'の場面を観察しよう。';
 }else if(s.size<40){
  const i=s.types.indexOf(Math.min(...s.types));
  next='世界完成！　'+['草原','水辺','林','岩山','湿地'][i]+'で、まだ出会っていない動物を探そう。あと'+(8-s.types[i])+'種';
 }else if(slots<48)next='世界と実在図鑑が完成！　巡回図鑑で出会い方を調べよう。残りは幻想'+(4-fantasy)+'枠、特別'+(4-special)+'枠';
 else next='世界も図鑑も完成！　浅瀬の鳥と草原の群れを見比べ、仲間に見分け方を伝えよう。';
 return {goals,next,slots,size:s.size,total:s.total};
}

function setupSafariHonors(lab,read,context=null){
 const get=id=>document.getElementById(id);
 function button(text,onClick){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=onClick;return b;
 }
 const list=get('honorList'),dialog=get('safariDiploma'),canvas=get('diplomaPicture');
 const rows=[],save=get('diplomaSave'),status=get('diplomaStatus');
 let ticket=0,owner,active=-1;
 const names=['世界完成','実在図鑑完成','全48枠達成'];
 async function open(index,sample=false){
  const report=safariHonors(lab,read());
  report.context=context?.()||'巡回試験';
  if(!sample&&!report.goals[index+7][2])return;
  if(context&&!sample)report.when=read().life?.titles[index+7];
  const token=++ticket;
  active=index;
  canvas.hidden=true;save.disabled=true;save.hidden=sample;
  get('diplomaTitle').textContent=names[index]+'の達成証'+(sample?'（見本）':'（'+report.context+'）');
  status.textContent='絵を準備しています…';
  dialog.showModal();
  try{
   const files=[
    ['trail/sunset','trail/gnu-step','trail/zebra-step'],
    ['trail/dawn','trail/elephant-step','trail/calf-step'],
    ['trail/stars','trail/F01','trail/F02']
   ][index];
   const pictures=await Promise.all(files.map(async file=>{
    const img=new Image();img.src='assets/safari/'+file+'.webp';await img.decode();return img;
   }));
   if(token!==ticket||!dialog.open)return;
   canvas.width=1600;canvas.height=1000;
   paintSafariDiploma(canvas.getContext('2d'),pictures,report,index,sample);
   canvas.hidden=false;save.disabled=false;
   status.textContent=sample?'デザイン見本です。記録には残りません。':context?report.context:'巡回試験の記録です。授業の実績には加わりません。';
  }catch{
   if(token===ticket)status.textContent='達成証を表示できませんでした。閉じてからもう一度お試しください。';
  }
 }
 const reportLabel=()=>context?.()||'巡回試験';
 save.onclick=()=>{
  if(save.disabled||save.hidden||!dialog.open)return;
  const token=ticket;
  save.disabled=true;
  canvas.toBlob(blob=>{
   if(token!==ticket||!dialog.open)return;
   save.disabled=false;
   if(!blob){status.textContent='画像を作成できませんでした。';return}
   const a=document.createElement('a');
   a.href=URL.createObjectURL(blob);a.download='QuietQuest-サファリ'+reportLabel()+'-'+names[active]+'.png';a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  },'image/png');
 };
 get('diplomaClose').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>{
  ticket++;canvas.width=canvas.height=1;canvas.hidden=true;
 });
 get('honorSample').onclick=()=>open(get('sampleKind').selectedIndex,true);
 if(!context&&params.get('honors')==='sample'){
  get('honors').open=true;
  requestAnimationFrame(()=>get('sampleKind').scrollIntoView({block:'center'}));
 }
 return ()=>{
  const s=read();
  if(owner!==s&&dialog.open)dialog.close();
  owner=s;
  const {goals,next}=safariHonors(lab,s);
  get('honorSummary').textContent='称号 '+goals.filter(g=>g[2]).length+' / '+goals.length+'　・　達成証';
  get('honorNext').textContent=next;
  goals.forEach(([title,condition,earned],i)=>{
   if(!rows[i]){
    const row=document.createElement('li'),label=document.createElement('strong'),detail=document.createElement('span');
    detail.textContent=condition;row.append(label,detail);
    const view=i>=7?button('達成証を見る',()=>open(i-7)):null;
    if(view)row.append(view);
    list.append(row);rows[i]={row,label,view};
   }
   const {row,label,view}=rows[i];
   if(context){
    const stamp=s.life?.titles[i];
    label.title=earned?SafariLife.fmt(stamp):'';
    row.querySelector('span').textContent=condition+(earned?'　達成 '+label.title:'');
   }
   if(row.dataset.earned===String(earned))return;
   row.dataset.earned=earned;
   label.textContent=(earned?'達成　':'未達　')+title;
   if(view)view.disabled=!earned;
  });
 };
}

function paintSafariDiploma(c,[sky,first,second],report,i,sample){
 const ink='#203d33',gold='#ab7131';
 const text=(str,y,size,color=ink,font='serif')=>{
  c.font='bold '+size+'px '+font;c.textAlign='center';c.fillStyle=color;c.fillText(str,800,y,1390);
 };
 c.fillStyle='#fff9e9';c.fillRect(0,0,1600,1000);
 c.save();c.beginPath();c.rect(0,0,1600,410);c.clip();
 c.drawImage(sky,0,-49,1600,466);
 function animal(img,x,foot,height){
  const width=height*img.width/img.height;
  c.fillStyle='#2519034a';c.beginPath();c.ellipse(x+width*.51,foot-5,width*.47,9,0,0,Math.PI*2);c.fill();
  c.drawImage(img,x,foot-height,width,height);
 }
 if(i===0){
  animal(first,333,362,182);animal(second,823,332,136);animal(second,1050,379,200);
 }else if(i===1){
  animal(first,400,369,252);animal(second,802,383,151);
 }else{
  animal(first,298,381,222);animal(second,958,375,223);
 }
 c.restore();
 c.fillStyle=ink;c.fillRect(0,410,1600,68);
 text('Q U I E T Q U E S T     /     S A F A R I      •      '+(sample?'見本':report.context||'巡回試験'),455,27,'#fff0cd','sans-serif');
 for(const d of [22,30]){
  c.lineWidth=d===22?4:2;c.strokeStyle='#d2a563';c.strokeRect(d,d,1600-2*d,1000-2*d);
 }
 if(report.when)text('達成 '+SafariLife.fmt(report.when),970,25,ink,'sans-serif');
 text('達　成　証',565,53,gold);
 text(report.goals[7+i][0],695,102);
 text(['すべての区域を育て、群れ・水飲み・親子の姿を観察しました。','サファリにすむ実在の動物40種を発見しました。','実在・幻想・特別観察の全48枠を集めました。'][i],786,39);
 c.fillStyle='#d2a563';c.fillRect(310,841,980,2);
 text(sample?'サファリ観察隊　・　デザイン見本':'巡回 '+report.total+' 回　　　実在 '+report.size+' / 40 種　　　図鑑 '+report.slots+' / 48 枠',917,34,ink,'sans-serif');
}
