'use strict';
// Vector diorama: same coordinate space for roads, actors, plots and export.
let townBackdropSerial=0;
function townBackdrop(total,day='day',env={},style='classic'){
 const climate=townClimate(total,env.season,env.weather,env.quality);
 const skyId='town-sky-'+(++townBackdropSerial),painted=style==='painted';
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 800 350');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('class','scenery');svg.setAttribute('aria-hidden','true');
 const p={day:['#c3e1e9','#f2e7c3','#9bbba6','#70988a','#a9c4a3','#91a983','#7d8e91','#e7dfc8','#6a997a'],dawn:['#9eb8cf','#f2c9a1','#a4b7b0','#788e8b','#bdc3a2','#9da681','#899196','#efdcba','#7c9a7f'],dusk:['#9298bf','#f0bb98','#a0a2a6','#6d8585','#b2b49a','#929e81','#777f89','#f0d8b5','#6f8b79'],night:['#223c58','#415a72','#405e70','#304e5a','#536f6a','#415d59','#415363','#aaa995','#3a635c']}[day]||['#c3e1e9','#f2e7c3','#9bbba6','#70988a','#a9c4a3','#91a983','#7d8e91','#e7dfc8','#6a997a'];
 const seasonColors={spring:['#b6cda9','#7da58a','#b8d1a4','#92b385','#b992aa'],summer:['#a0c3a0','#609580','#9fc18b','#7fa472','#52936a'],autumn:['#c5b28b','#9e9474','#c9bd91','#b0a17c','#bc8755'],winter:['#d0d9d5','#a4b9b9','#e0e6df','#c9d7d1','#8aaca9']}[climate.season];
 if(day!=='night'){[p[2],p[3],p[4],p[5],p[8]]=seasonColors}else if(climate.season==='winter'){p[2]='#667b88';p[3]='#526b76';p[4]='#839698';p[8]='#728f93'}else if(climate.season==='autumn'){p[4]='#777961';p[8]='#8e785e'}else if(climate.season==='spring')p[8]='#827987';
 if(['cloud','rain','snow'].includes(climate.weather)){p[0]=day==='night'?'#34475a':'#a6b7c3';p[1]=day==='night'?'#52616d':'#d5d9d6';if(climate.weather==='rain')p[6]=day==='night'?'#344452':'#647a80'}
 const N=(tag,attrs,parent=svg)=>{const e=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e};
 const R=(x,y,width,height,fill,rx=0)=>N('rect',{x,y,width,height,fill,rx}),P=(d,fill,stroke='none',sw=1)=>N('path',{d,fill,stroke,'stroke-width':sw}),E=(cx,cy,rx,ry,fill)=>N('ellipse',{cx,cy,rx,ry,fill});
 const defs=N('defs',{}),grad=N('linearGradient',{id:skyId,x2:'0%',y2:'100%'},defs);N('stop',{offset:'0%','stop-color':p[0]},grad);N('stop',{offset:'100%','stop-color':p[1]},grad);
 R(0,0,800,350,'url(#'+skyId+')');if(painted)townSkyWash(svg,N,defs,skyId,p,day,climate);if(climate.weather==='sun')E(665,59,day==='night'?19:28,day==='night'?19:28,day==='night'?'#d8e1dc':'#f9e6b2');
 if(day==='night'&&climate.weather==='sun'){for(let i=0;i<22;i++)E((i*137+21)%800,(i*29+13)%106,1,1,'#c6d8dc')}
 else for(const [x,y] of (climate.weather==='sun'?[[106,59],[340,42],[535,85]]:[[80,48],[230,66],[395,39],[560,59],[725,44]])){E(x,y,climate.weather==='sun'?39:65,13,day==='night'?'#90a3b233':'#f2f5f26b');E(x-15,y-8,24,14,day==='night'?'#90a3b233':'#f2f5f26b')}
 P('M0 170Q90 90 202 144T410 117T610 139T800 115V350H0Z',p[2]);
 P('M0 185Q130 130 258 170T505 146T800 172V350H0Z',p[3]);
 P('M0 198Q210 180 420 197T800 191V350H0Z',p[4]);
 if(painted){
  const night=day==='night';
  N('image',{class:'town-valley',href:'assets/town/painted/valley-'+(night?'night':'day')+'.webp',x:0,y:0,width:800,height:229,preserveAspectRatio:'none'});
  if(day==='dusk'||day==='dawn')R(0,0,800,229,day==='dusk'?'#df763a54':'#f9c99840');
  if(climate.weather!=='sun')R(0,0,800,229,night?'#17233660':'#70899d60');
  if(climate.season==='winter')R(0,0,800,229,'#e3f3ff45');
  const fade=N('linearGradient',{id:skyId+'-edge',x2:'0%',y2:'100%'},defs);
  for(const [offset,opacity] of [['0%',0],['98%',1],['100%',1]])N('stop',{offset,'stop-color':p[4],'stop-opacity':opacity},fade);
  R(0,154,800,76,'url(#'+skyId+'-edge)');
 }
 const stage=total>=24?3:total>=12?2:total>=5?1:0;
 if(painted)townLandWash(N,p,day,climate,stage);
 for(const y of [252,310]){R(0,y-5,800,25,p[7]);R(0,y,800,15,p[6]);for(let x=0;x<800;x+=45)R(x,y+7,22,1.4,p[7]);R(0,y-1,800,1,'#ffffff36')}
 if(stage>=1){R(388,183,26,167,p[7]);R(392,183,18,167,p[6]);for(let y=188;y<350;y+=24)R(400,y,1.4,11,p[7]);for(const y of [247,305])for(let x=390;x<=407;x+=5)R(x,y,2,5,p[7])}
 for(let i=0;i<12+stage*5;i++){const x=(i*83+18)%800,y=i%2?205+(i%3)*5:286+(i%3)*5;if(Math.abs(x-400)<27)continue;E(x,y+7,11,3,'#243e4930');R(x-1.8,y-10,3.6,17,'#8b775c',1);if(climate.season==='winter'){P('M'+x+' '+(y-8)+'l-7 -14m7 14l8 -17m-8 7v-11','none','#8b775c',1.7);E(x,y+7,12,3,day==='night'?'#9eafb6':'#edf1e8')}else{E(x,y-12,9,13,p[8]);E(x-3,y-16,5,8,p[4]);if(climate.season==='spring')E(x+4,y-19,2.5,2.5,'#e6bbcd');if(climate.season==='autumn')E(x+6,y+5,3,1.5,'#b58d5d')}if(stage>=2&&i%3===0){R(x+13,y+2,9,3,p[7],1);R(x+14,y+5,1.5,4,p[6]);R(x+20,y+5,1.5,4,p[6])}}
 for(let i=0;i<6+stage*2;i++){const x=30+i*67;if(Math.abs(x-400)<20)continue;R(x,236,2,15,p[6],1);E(x+1,235,3.2,2.8,day==='night'?'#f6d794':p[7]);if(day==='night')E(x+1,243,9,8,'#f6d79418')}
 if(painted)townStreetDetails(N,p,day,climate,stage);
 return svg
}

const TOWN_SEASON_NAMES=Object.freeze({spring:'春',summer:'夏',autumn:'秋',winter:'冬'});
const TOWN_WEATHER_NAMES=Object.freeze({sun:'晴れ',cloud:'曇り',rain:'雨',snow:'雪'});
function townClimate(total,season='cycle',weather='auto',quality='standard'){
 const n=Number.isFinite(total)?Math.max(0,total):0;
 const s=Object.hasOwn(TOWN_SEASON_NAMES,season)?season:['spring','summer','autumn','winter'][Math.floor(n/12)%4];
 const w=Object.hasOwn(TOWN_WEATHER_NAMES,weather)?weather:['sun','cloud','sun',s==='winter'?'snow':'rain'][Math.floor(n/4)%4];
 return {season:s,weather:w,quality:quality==='light'?'light':'standard'}
}
function townClimateText(e){return TOWN_SEASON_NAMES[e.season]+'・'+TOWN_WEATHER_NAMES[e.weather]}
function townWeatherMarks(env){
 if(!['rain','snow'].includes(env?.weather))return [];
 const snow=env.weather==='snow',count=env.quality==='light'?16:48;
 return Array.from({length:count},(_,i)=>({x:(i*97+19)%800,y:(i*61+7)%350,r:snow?1+(i%3)*.6:0,dx:snow?0:-4,dy:snow?0:9+i%5}));
}
function renderTownWeather(world,s){
 let layer=world.querySelector('.town-weather');
 const e=s.theme==='flowers'?s.flowerEnv:s.theme==='farm'?s.farmEnv:s.townEnv;
 if(!['town','farm','flowers'].includes(s.theme)||s.off||!e||!['rain','snow'].includes(e.weather)){layer?.remove();return}
 if(!layer){layer=townLifeNode('svg',{class:'town-weather',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});world.append(layer)}
 const key=e.weather+'|'+e.quality;
 layer.setAttribute('data-weather',e.weather);
 layer.setAttribute('data-moving',e.quality==='standard'&&(s.motion==='natural'||s.motion==='active')&&!(s.theme==='flowers'?s.flowerPaused:s.theme==='farm'?s.farmPaused:s.townPaused)&&!['準備中','一時停止','終了','デモ停止'].includes(s.status)?'yes':'no');
 if(layer.getAttribute('data-key')===key)return;
 layer.setAttribute('data-key',key);
 layer.replaceChildren(...townWeatherMarks(e).map(m=>m.r?townLifeNode('circle',{cx:m.x,cy:m.y,r:m.r,fill:'#f7fcff',opacity:.82}):townLifeNode('path',{d:'M'+m.x+' '+m.y+'l'+m.dx+' '+m.dy,stroke:'#d7edf8','stroke-width':1.2,'stroke-linecap':'round',opacity:.7})))
}
function drawTownWeather(ctx,env,width,height){
 ctx.save();ctx.scale(width/800,height/350);
 for(const m of townWeatherMarks(env)){ctx.beginPath();if(m.r){ctx.fillStyle='#f7fcffd1';ctx.arc(m.x,m.y,m.r,0,Math.PI*2);ctx.fill()}else{ctx.strokeStyle='#d7edf8b3';ctx.lineWidth=1.2;ctx.lineCap='round';ctx.moveTo(m.x,m.y);ctx.lineTo(m.x+m.dx,m.y+m.dy);ctx.stroke()}}
 ctx.restore()
}

// Bounded, deterministic vector washes: no external textures, filters or timers.
// Road positions and plot coordinates match classic mode.
function townSkyWash(svg,N,defs,id,p,day,climate){
 const wash=N('radialGradient',{id:id+'-wash'},defs);
 N('stop',{offset:'0%','stop-color':day==='night'?'#b8cadc':'#fff4d7','stop-opacity':.32},wash);
 N('stop',{offset:'100%','stop-color':day==='night'?'#b8cadc':'#fff4d7','stop-opacity':0},wash);
 for(let i=0;i<11;i++)N('ellipse',{cx:(i*137+79)%820,cy:(i*37+14)%139,rx:62+i%4*19,ry:18+i%3*12,fill:'url(#'+id+'-wash)'});
 if(day==='night'&&climate.weather==='sun')for(let i=0;i<9;i++)N('circle',{cx:(i*197+38)%800,cy:(i*41+13)%100,r:1.2,fill:'#d8e5e6',opacity:.6});
}
function townLandWash(N,p,day,climate,stage){
 const night=day==='night',winter=climate.season==='winter';
 for(let i=0;i<32;i++){
  const x=(i*127+19)%800,y=147+(i*29)%100;
  N('path',{d:'M'+(x-24)+' '+y+'q24 -11 54 -3q-12 9 -54 3Z',fill:i%2?p[2]:p[3],opacity:.22});
 }
 for(let i=0;i<28+stage*4;i++){
  const x=(i*109+11)%800,y=i%2?224+i%4*4:286+i%4*4;
  if(Math.abs(x-400)<30)continue;
  N('ellipse',{cx:x,cy:y,rx:9+i%4*2,ry:3+i%3,fill:winter?'#f4f3e8':i%2?p[8]:p[5],opacity:night?.26:.45});
  if(!winter&&i%3===0)for(let j=0;j<3;j++)N('path',{d:'M'+(x+j*3-3)+' '+y+'q-2 -4 -1 -6',fill:'none',stroke:p[8],'stroke-width':.8,opacity:.66});
 }
}
function townStreetDetails(N,p,day,climate,stage){
 const night=day==='night';
 for(const y of [252,310])for(let i=0;i<16;i++){
  const x=12+i*49;if(Math.abs(x-400)<31)continue;
  N('path',{d:'M'+x+' '+(y-3)+'h23',stroke:night?'#a6a99a':'#f3e9cf','stroke-width':.65,opacity:.55});
  if(climate.weather==='rain')N('ellipse',{cx:x+9,cy:y+12,rx:5+i%3,ry:1.1,fill:night?'#a6c1cf':'#b8d1d5',opacity:.35});
 }
 for(let i=0;i<6+stage*2;i++){
  const x=30+i*67;if(Math.abs(x-400)<20)continue;
  if(night){N('ellipse',{cx:x+1,cy:248,rx:11,ry:4,fill:'#f7d796',opacity:.13});N('circle',{cx:x+1,cy:235,r:5,fill:'#ffe4ad',opacity:.19})}
 }
}
