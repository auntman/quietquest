'use strict';

// Illustration review only. The order and positions are unrelated to classroom draws.
const PARK_ART=[
 ['balloons',117,284,82,100],['carousel',267,285,145,108],
 ['tent',279,156,142,110],['popcorn',682,284,82,95],
 ['wheel',125,156,145,141],['coaster',513,157,157,119],
 ['theatre',679,155,145,113],['fountain',402,286,107,98],['castle',541,285,142,125]
];
const PARK_LIGHT={lake:'昼',sunset:'夕方',night:'夜'};
function parkState(count){
 return {time:$('parkTime').value,count:Math.min(9,count),visitors:$('parkVisitors').checked};
}
function parkPath(file,time){
 return 'assets/park/'+file+(time==='night'?'-night':'')+'.webp';
}
function parkPicture(scene){
 const root=townLifeNode('svg',{class:'scenery park-scenery',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});
 const art=(file,x,y,width,height,kind)=>{
  const image=townLifeNode('image',{href:parkPath(file,kind==='ride'?scene.time:'lake'),x:x-width/2,y:y-height,width,height,
   preserveAspectRatio:kind==='sky'?'none':'xMidYMax meet',class:'park-'+kind});
  root.append(image);
 };
 const {count,time,visitors}=scene;
 const nightPath=time!=='lake';
 art(time,400,350,800,350,'sky');
 if(count>=2)art('bench',389,157,57,37,'prop');
 if(count>=4)art('icecream',598,153,49,56,'prop');
 const people=[
  ['family',183,176,48,42],['lady',332,176,31,38],['worker',584,177,29,39],
  ['couple',195,307,53,48],['child',478,307,38,37],['rider',621,310,47,46]
 ];
 for(const row of [0,1]){
  for(const item of PARK_ART.slice(0,count)){
   if(Number(item[2]>180)===row){
    const [name,x,y,w,h]=item;
    art(name,x,y+(nightPath?(row?7:14):0),w,h,'ride');
   }
  }
  if(visitors)for(const [i,item] of people.entries()){
   if(i<Math.ceil(count*people.length/PARK_ART.length)&&Math.floor(i/3)===row){
    const [name,x,y,w,h]=item;
    art(name,x,y+(nightPath?(row?6:14):0),w,h,'guest');
   }
  }
 }
 if(time==='sunset')root.append(townLifeNode('rect',{width:800,height:350,fill:'#ee7323',opacity:.09}));
 return root;
}
function bindParkPreview(render,show){
 for(const id of ['parkVisitors','parkStyle'])$(id).onchange=render;
 $('parkShow').onclick=()=>show(Number($('parkCount').value));
 $('parkCount').onchange=$('parkShow').onclick;
 $('parkSave').onclick=async()=>{
  const scene=$('demoPreview').querySelector('.park-scenery');
  if(!scene)return;
  const status=$('parkSaveStatus');
  $('parkSave').disabled=true;status.textContent='画像を準備中…';
  try{
   const image=await gardenSvgImage(scene.cloneNode(true));
   if(!image)throw Error('画像を読み込めませんでした。');
   const canvas=el('canvas');canvas.width=1600;canvas.height=700;
   canvas.getContext('2d').drawImage(image,0,0,1600,700);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('PNGを作成できませんでした。');
   download('QuietQuest-park-preview.png',blob,'image/png');
   status.textContent='見本をPNGにしました。';
  }catch(e){status.textContent=e.message}
  finally{$('parkSave').disabled=false}
 };
 const select=$('parkDetail');
 for(const item of items('park'))select.add(new Option(item.name,item.id));
 select.onchange=()=>{
  const index=select.selectedIndex;
  const pic=$('parkDetailImage');
  pic.src=parkPath(PARK_ART[index][0],$('parkTime').value);
  pic.alt=select.selectedOptions[0].text;
 };
 $('parkTime').onchange=()=>{if($('parkInspect').open)select.onchange();render()};
 $('parkInspect').ontoggle=()=>{if($('parkInspect').open)select.onchange()};
}
