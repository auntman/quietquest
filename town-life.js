'use strict';
// Decorative life: derived from discovered facilities only. No save mutation,
// no timers, no rewards, no external resources.
function townLifePlan(objects,day='day',mode='on',weather='sun'){
 if(mode==='off')return [];
 const ids=new Set(objects.map(o=>o.id)), has=i=>ids.has('town-'+i),night=day==='night',wet=['rain','snow'].includes(weather),out=[];
 if(has(0)){
  out.push({id:'resident',kind:'person',x:150,y:246,color:'#cf9168',motion:night?'still':'walk'});
  if(has(2))out.push({id:'shopper',kind:'person',x:505,y:246,color:'#739ba5',motion:night?'still':'shop'});
  if(has(3)&&!night)out.push({id:'school',kind:'person',x:183,y:303,color:'#d7af65',motion:'school'});
 }
 if(has(1)&&!night&&!wet){
  out.push({id:'park-a',kind:'person',x:256,y:241,color:'#e2b96f',motion:'park'});
  out.push({id:'park-b',kind:'person',x:288,y:243,color:'#83a9a0',motion:'still'});
 }
 if(has(2)||has(4)||has(5))out.push({id:'car-a',kind:'car',x:140,y:260,color:'#e5c17d',motion:'drive'});
 if(has(4)&&!night)out.push({id:'car-b',kind:'car',x:720,y:318,color:'#9cbbc4',motion:'return'});
 if(has(6))out.push({id:'rail',kind:'train',x:640,y:342,color:'#6b9ca4',motion:'train'});
 return out.map(a=>a.kind==='person'&&wet?{...a,umbrella:true,motion:a.motion==='still'?'still':'shelter'}:a);
}
function townLifeKey(plan){return JSON.stringify(plan)}
function townLifeStatus(objects,day,mode,weather){if(mode==='off')return '生活演出：OFF';const p=townLifePlan(objects,day,mode,weather);if(!p.length)return '施設が建つと、街の生活が始まります。';const counts=k=>p.filter(a=>a.kind===k).length;return '生活演出：住民 '+counts('person')+'人 ／ 自動車 '+counts('car')+'台 ／ 電車 '+counts('train')+'編成（ゲーム上の演出）'}
function townLifeNode(tag,attrs={}){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e}
function townLifeShape(a,style='classic',day='day',embedded){
 const g=townLifeNode('g',{class:'town-life-actor town-life-'+a.motion});
 const body=townLifeNode('g',{transform:'translate('+a.x+' '+a.y+')'});g.append(body);
 if(style==='painted'){if(a.umbrella&&a.id==='shopper')body.setAttribute('class','town-wet-shopper');townWatercolorActor(body,a,day,embedded);return g}
 const R=(x,y,w,h,fill,rx=2)=>townLifeNode('rect',{x,y,width:w,height:h,fill,rx,stroke:'#354d59','stroke-width':.7});
 const C=(cx,cy,r,fill)=>townLifeNode('circle',{cx,cy,r,fill,stroke:'#354d59','stroke-width':.6});
 const P=(d,fill)=>townLifeNode('path',{d,fill,stroke:'#354d59','stroke-width':.7,'stroke-linejoin':'round'});
 if(a.kind==='person'){body.append(C(0,-13,3.5,'#ead0ad'),R(-3,-9,6,7,a.color),P('M-2 -2 L-4 4 L-1 4 L1 -2 L3 4 L5 4 L3 -2Z','#546b78'))}
 if(a.umbrella){body.append(P('M-13 -20 Q0 -34 13 -20Z',a.color),townLifeNode('path',{d:'M0 -20 V-6 Q0 -3 3 -5',fill:'none',stroke:'#354d59','stroke-width':1.2}))}
 if(a.kind==='car'){body.append(R(-13,-6,26,10,a.color,3),P('M-8 -6 L-4 -12 L6 -12 L10 -6Z','#bbdce5'),C(-8,4,2.7,'#344b59'),C(8,4,2.7,'#344b59'),R(10,-3,2,3,'#fff3c2',0))}
 if(a.kind==='train'){body.append(R(-37,-15,37,15,a.color,3),R(2,-15,37,15,a.color,3));for(let i=0;i<6;i++)body.append(R(-32+i%3*11+Math.floor(i/3)*39,-12,8,7,'#d3e6df',1));body.append(R(-1,-5,4,3,'#52636a',0));for(const x of [-27,-8,12,30])body.append(C(x,0,2.5,'#344b59'))}
 return g
}
function renderTownLife(world,s,day){
 let layer=world.querySelector('.town-life');
 if(s.theme!=='town'||s.off||s.townLifeMode==='off'){layer?.remove();return}
 const plan=townLifePlan(s.objects,day,s.townLifeMode,s.townEnv?.weather),key=townLifeKey(plan)+'|'+(s.townArtStyle||'classic')+'|'+day;
 if(!layer){layer=townLifeNode('svg',{class:'town-life',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});world.append(layer)}
 layer.setAttribute('data-motion',s.motion==='natural'||s.motion==='active'?'on':'off');
 layer.setAttribute('data-paused',s.status==='一時停止'||s.status==='終了'||s.status==='デモ停止'||s.townPaused||s.message?.pause?'yes':'no');
 if(layer.getAttribute('data-key')===key)return;
 layer.setAttribute('data-key',key);layer.replaceChildren();
 if(plan.some(a=>a.kind==='train'))layer.append(townLifeTrack());
 for(const a of plan)layer.append(townLifeShape(a,s.townArtStyle,day))
}

function renderTownDistricts(world,s){
 let layer=world.querySelector('.town-districts');
 if(s.theme!=='town'||s.off){layer?.remove();return}
 const plan=townDistrictPlan(s.total,s.townDistrict,s.objects),key=JSON.stringify(plan);
 if(!layer){layer=townLifeNode('svg',{class:'town-districts',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});world.append(layer)}
 if(layer.getAttribute('data-key')===key)return;
 layer.setAttribute('data-key',key);layer.replaceChildren();
 for(const p of plan){const x=p.x*8,y=p.y*3.5;layer.append(townLifeNode('rect',{x:x-60,y:y-17,width:120,height:19,rx:7,fill:p.color,'fill-opacity':p.focused?.55:.26,stroke:p.focused?'#fff4bb':p.color,'stroke-width':p.focused?3:1,'stroke-dasharray':p.focused?'none':'4 3'}))}
}

// Small, hand-authored vector sprites with softer shading, independent of buildings.
function townPaintedActor(body,a,day){
 const night=day==='night',ink=night?'#394b58':'#647a78',light=night?'#b1c3ca':'#e6ebe0';
 const P=(d,fill,stroke=ink,sw=.65)=>townLifeNode('path',{d,fill,stroke,'stroke-width':sw,'stroke-linejoin':'round','stroke-linecap':'round'});
 const E=(cx,cy,rx,ry,fill,opacity=1)=>townLifeNode('ellipse',{cx,cy,rx,ry,fill,opacity});
 const R=(x,y,w,h,fill,rx=1)=>townLifeNode('rect',{x,y,width:w,height:h,rx,fill,stroke:ink,'stroke-width':.6});
 const shade=night?.72:1;
 body.setAttribute('opacity',shade);
 if(a.kind==='person'){
  body.append(E(0,5,6,1.7,'#334b51',.25),P('M-3 -3 L-4 3 -5 4 -1 4 1 -2 3 4 6 4 4 -3Z','#6b7880'),P('M-3 -10Q0 -12 4 -9L5 -2Q0 0 -4 -2Z',a.color),P('M-4 -9L-7 -4M4 -9L7 -5','none',ink,1.5),E(0,-14,3.6,4.2,'#ebccaa'),P('M-3.5 -14Q-5 -20 1 -19Q5 -18 3.5 -14L2 -16 -3 -15Z','#75675a'),E(1.2,-13,.6,.5,ink));
  if(a.umbrella)body.append(P('M-13 -20Q-10 -31 0 -33Q10 -31 13 -20Q8 -23 4 -20Q0 -23 -4 -20Q-8 -23 -13 -20Z',a.color),P('M0 -33V-6Q0 -3 3 -5','none',ink,1.15),P('M-10 -22Q-5 -30 0 -33','none',light,.7));
 }else if(a.kind==='car'){
  body.append(E(0,5,16,3,'#314951',.28),P('M-15 -4Q-15 -8 -8 -8L-3 -14 7 -14 12 -8Q17 -7 17 -3V2H-15Z',a.color),P('M-7 -8L-2 -12H3V-8Z','#abcbd0'),P('M5 -12H7L10 -8H5Z','#abcbd0'),P('M-13 -5Q0 -7 14 -5','none',light,1),R(-5,-7,1,6,ink,0),E(-9,3,3.3,3.3,'#44575d'),E(10,3,3.3,3.3,'#44575d'),E(-9,3,1.4,1.4,'#aab3ac'),E(10,3,1.4,1.4,'#aab3ac'),R(13,-3,3,2,night?'#ffe2a2':'#f7e9c8'),R(-15,-3,2,2,'#b67765'));
 }else if(a.kind==='train'){
  body.append(E(0,3,42,3,'#354a54',.3));
  for(const x of [-40,2]){
   body.append(P('M'+x+' -15Q'+(x+1)+' -20 '+(x+7)+' -20H'+(x+34)+'Q'+(x+39)+' -20 '+(x+39)+' -15V0H'+x+'Z',a.color),R(x+3,-17,33,2,light,1),R(x+3,-5,33,2,night?'#8ca6b1':'#c6d9cc',0));
   for(let j=0;j<3;j++)body.append(R(x+4+j*11,-14,9,7,night?'#f5daa2':'#c7e0dd'));
   for(const xx of [x+8,x+30])body.append(E(xx,1,2.9,2.9,'#42545c'),E(xx,1,1.1,1.1,'#aeb9b1'));
  }
  body.append(R(-2,-7,5,4,ink,0),R(38,-4,2,2,'#f4e3b4'));
 }
}
// Keep the same anchors and movement rules as the standard vector layer.
function townWatercolorSpec(a,day){
 const train=a.kind==='train',car=a.kind==='car',person=a.kind==='person';
 const night=day==='night'&&!person&&a.id!=='car-b';
 const suffix=a.umbrella?'-wet':night?'-night':'';
 const height=train?23:car?19:a.umbrella?30:a.id==='school'||a.id.startsWith('park-')?20:24;
 const width=train?115:car?34:a.umbrella?22:15;
 const bottom=train?3:car?6:5;
 return {class:'town-illustration',href:'assets/town/life/'+a.id+suffix+'.webp',width,height,x:-width/2,y:bottom-height,preserveAspectRatio:'xMidYMax meet',opacity:person&&day==='night'?.82:1};
}
function townWatercolorActor(body,a,day,embedded){
 if(embedded===null){townPaintedActor(body,a,day);return}
 const spec=townWatercolorSpec(a,day);
 const image=townLifeNode('image',{...spec,href:embedded===undefined?spec.href:embedded});
 image.onerror=()=>{image.remove();townPaintedActor(body,a,day)};
 body.append(image);
}

function townLifeTrack(){
 const track=townLifeNode('g',{class:'town-track',stroke:'#52666b','stroke-width':1.3});
 for(let x=0;x<800;x+=12)track.append(townLifeNode('path',{d:'M'+x+' 334 v12',stroke:'#887963','stroke-width':2}));
 track.append(townLifeNode('path',{d:'M0 337 H800 M0 344 H800',fill:'none'}));return track
}
// Export uses the same stationary anchors and sprite sizes as the projection.
// All external image dependencies are embedded before serializing the SVG.
async function townLifeStillSvg(objects,day,mode,weather,style,embed){
 const plan=townLifePlan(objects,day,mode,weather);
 if(!plan.length)return null;
 const layer=townLifeNode('svg',{viewBox:'0 0 800 350',width:1600,height:700,preserveAspectRatio:'none','aria-hidden':'true'});
 if(plan.some(a=>a.kind==='train'))layer.append(townLifeTrack());
 const sources=style==='painted'?await Promise.all(plan.map(async a=>{
  try{const data=await embed(townWatercolorSpec(a,day).href);return typeof data==='string'&&data.startsWith('data:image/png;base64,')?data:null}catch{return null}
 })):plan.map(()=>undefined);
 for(const [i,a] of plan.entries())layer.append(townLifeShape(a,style,day,sources[i]));
 return layer
}
async function townLifeStillImage(objects,day,mode,weather,style){
 const svg=await townLifeStillSvg(objects,day,mode,weather,style,async path=>{
  const im=await loadLocalImage(path);if(!im)return null;
  const canvas=el('canvas');canvas.width=im.naturalWidth;canvas.height=im.naturalHeight;
  canvas.getContext('2d').drawImage(im,0,0);return canvas.toDataURL('image/png')
 });
 if(!svg)return null;
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml;charset=utf-8'}));
 try{const im=await loadLocalImage(url);if(!im)throw Error('生活演出の合成に失敗しました');return im}finally{URL.revokeObjectURL(url)}
}
