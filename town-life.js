'use strict';
// Decorative life: derived from discovered facilities only. No save mutation,
// no timers, no rewards, no external resources.
function townLifePlan(objects,day='day',mode='on',weather='sun'){
 if(mode==='off')return [];
 const ids=new Set(objects.map(o=>o.id)), has=i=>ids.has('town-'+i),night=day==='night',wet=['rain','snow'].includes(weather),out=[];
 if(has(0)){
  out.push({id:'resident',kind:'person',x:104,y:246,color:'#cf9168',motion:night?'still':'walk'});
  if(has(2))out.push({id:'shopper',kind:'person',x:448,y:246,color:'#739ba5',motion:night?'still':'shop'});
  if(has(3)&&!night)out.push({id:'school',kind:'person',x:136,y:303,color:'#d7af65',motion:'school'});
 }
 if(has(1)&&!night&&!wet){
  out.push({id:'park-a',kind:'person',x:256,y:241,color:'#e2b96f',motion:'park'});
  out.push({id:'park-b',kind:'person',x:288,y:243,color:'#83a9a0',motion:'still'});
 }
 if(has(2)||has(4)||has(5))out.push({id:'car-a',kind:'car',x:140,y:260,color:'#e5c17d',motion:'drive'});
 if(has(4)&&!night)out.push({id:'car-b',kind:'car',x:660,y:318,color:'#9cbbc4',motion:'return'});
 if(has(6))out.push({id:'rail',kind:'train',x:472,y:342,color:'#6b9ca4',motion:'train'});
 return out.map(a=>a.kind==='person'&&wet?{...a,umbrella:true,motion:a.motion==='still'?'still':'shelter'}:a);
}
function townLifeKey(plan){return JSON.stringify(plan)}
function townLifeStatus(objects,day,mode,weather){if(mode==='off')return '生活演出：OFF';const p=townLifePlan(objects,day,mode,weather);if(!p.length)return '施設が建つと、街の生活が始まります。';const counts=k=>p.filter(a=>a.kind===k).length;return '生活演出：住民 '+counts('person')+'人 ／ 自動車 '+counts('car')+'台 ／ 電車 '+counts('train')+'編成（ゲーム上の演出）'}
function townLifeNode(tag,attrs={}){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e}
function townLifeShape(a){
 const g=townLifeNode('g',{class:'town-life-actor town-life-'+a.motion});
 const body=townLifeNode('g',{transform:'translate('+a.x+' '+a.y+')'});g.append(body);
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
 const plan=townLifePlan(s.objects,day,s.townLifeMode,s.townEnv?.weather),key=townLifeKey(plan);
 if(!layer){layer=townLifeNode('svg',{class:'town-life',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});world.append(layer)}
 layer.setAttribute('data-motion',s.motion==='natural'||s.motion==='active'?'on':'off');
 layer.setAttribute('data-paused',s.status==='一時停止'||s.status==='終了'||s.status==='デモ停止'||s.townPaused||s.message?.pause?'yes':'no');
 if(layer.getAttribute('data-key')===key)return;
 layer.setAttribute('data-key',key);layer.replaceChildren();
 if(plan.some(a=>a.kind==='train')){const track=townLifeNode('g',{class:'town-track',stroke:'#52666b','stroke-width':1.3});for(let x=0;x<800;x+=12)track.append(townLifeNode('path',{d:'M'+x+' 334 v12',stroke:'#887963','stroke-width':2}));track.append(townLifeNode('path',{d:'M0 337 H800 M0 344 H800',fill:'none'}));layer.append(track)}
 for(const a of plan)layer.append(townLifeShape(a))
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
