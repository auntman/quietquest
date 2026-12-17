'use strict';
// Art coordinates are those of the uncropped painting. Independent of the game RNG.
const FOREST_VISTAS={
 beginning:{sky:[780,120,315],floor:525,rocks:[[160,754,111],[1435,819,93]]},
 'deep-green':{sky:[663,210,190],floor:561,rocks:[[253,536,76],[1460,700,93],[590,445,70]]},
 stream:{sky:[702,158,149],floor:625,river:true,rocks:[[253,570,125],[387,738,111],[1370,654,133],[1430,473,132]]},
 sky:{sky:[894,149,487],floor:688,rocks:[[149,725,202],[1208,607,103],[1130,846,75]]},
 secret:{sky:[1172,150,247],floor:610,pond:true,rocks:[[289,722,84],[1286,762,124],[530,855,71]]}
};
function forestRandom(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}
function forestGlow(c,x,y,w,h,color){
 c.save();c.translate(x,y);c.scale(w,h);
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function forestOval(c,x,y,w,h,color,angle=0){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,angle,0,2*Math.PI);c.fill();
}
function forestWash(c,colors){
 const g=c.createLinearGradient(0,0,0,900);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 c.fillStyle=g;c.fillRect(0,0,1600,900);
}
function forestFrost(c,v,rand,light){
 const cap=(x,y,w,h)=>{
  c.save();c.translate(x,y);c.scale(w,h);
  c.beginPath();c.moveTo(-1,0);
  for(let i=1;i<=14;i++){
   const t=i/14;
   c.lineTo(2*t-1,-Math.sin(Math.PI*t)*(.56+rand()*.42));
  }
  c.bezierCurveTo(.63,.28,.32,.04,-.12,.25);
  c.quadraticCurveTo(-.65,.39,-1,0);
  const g=c.createLinearGradient(0,-.84,0,.3);
  g.addColorStop(0,'#fff');g.addColorStop(.65,'#e9f6ff');g.addColorStop(1,'#aec6dc');
  c.fillStyle=g;c.fill();c.restore();
 };
 // Leave open water visible even in winter.
 const bottom=v.pond?665:900;
 for(let i=0;i<(light?72:165);i++){
  const t=rand(),x=rand()*1600,y=v.floor+t*(bottom-v.floor);
  if(v.river&&x>315&&x<1320)continue;
  c.globalAlpha=.36+rand()*.43;
  cap(x,y,25+rand()*(55+t*120),6+t*rand()*26);
 }
 c.globalAlpha=.92;
 for(const [x,y,w] of v.rocks)cap(x,y,w,w*.25);
 c.globalAlpha=1;
}
function forestSnowPlan(quality){
 const rand=forestRandom(873);
 return Array.from({length:quality==='light'?58:quality==='high'?222:144},()=>{
  const near=rand()<.28;
  return {near,x:rand()*1600,y:rand()*950,phase:rand()*6.28,
   radius:(near?4:1.45)+rand()*(near?4.3:2.1),speed:(near?82:31)+rand()*47,
   sway:9+rand()*38,alpha:(near?.74:.41)+rand()*.24};
 });
}
function paintForestSnow(c,flakes,time,w,h,front){
 c.save();c.scale(w/1600,h/900);
 const breeze=24*Math.sin(time*.63);
 for(const f of flakes){
  if(f.near!==front)continue;
  const y=(f.y+time*f.speed)%950-25;
  const a=f.phase+time*(.65+f.radius*.083);
  const x=(f.x+1600+f.sway*Math.sin(a)+breeze)%1600;
  const r=f.radius;
  c.globalAlpha=f.alpha;
  if(front)forestOval(c,x,y,r*1.46,r*1.35,'#cbe7fd50');
  forestOval(c,x,y,r,r*(.83+.14*Math.sin(a)),'#f9fdff',a);
  if(r>6.4){
   c.strokeStyle='#ffffffda';c.lineWidth=1.65;c.beginPath();
   for(let i=0;i<3;i++){
    const dx=Math.cos(a+i*Math.PI/3)*r*1.52,dy=Math.sin(a+i*Math.PI/3)*r*1.52;
    c.moveTo(x-dx,y-dy);c.lineTo(x+dx,y+dy);
   }
   c.stroke();
  }
 }
 c.restore();
}
// Reuse the rain element's visibility, lifecycle and clock. Rain itself is unchanged.
if(typeof customElements!=='undefined')customElements.define('qq-forest-snow',class extends customElements.get('qq-forest-rain'){
 configure(area,env,moving){
  const host=this.parentElement.querySelector('.forest-weather');
  if(this.back.parentElement!==host)host.append(this.back);
  const key=[area,env.quality].join('/');
  if(key!==this.key){
   this.key=key;this.plan=forestSnowPlan(env.quality);
   this.canvas.width=env.quality==='high'?1280:env.quality==='light'?640:960;
   this.canvas.height=this.canvas.width*9/16;
   this.back.width=env.quality==='light'?480:720;
   this.back.height=this.back.width*9/16;
   this.interval=1000/(env.quality==='high'?24:env.quality==='light'?10:18);
   this.elapsed=0;this.draw();
  }
  if(this.moving!==moving){this.moving=moving;this.schedule()}
 }
 draw(){
  for(const front of [false,true]){
   const ctx=front?this.ctx:this.backCtx;
   if(!ctx)continue;
   const {width,height}=ctx.canvas;
   ctx.clearRect(0,0,width,height);
   paintForestSnow(ctx,this.plan,this.elapsed,width,height,front);
  }
 }
});
function syncForestSnow(world,s,env){
 let layer=world.querySelector(':scope > qq-forest-snow');
 if(env?.weather!=='snow'||s.off){layer?.remove();return}
 if(!layer){
  layer=document.createElement('qq-forest-snow');layer.setAttribute('aria-hidden','true');world.append(layer);
 }
 layer.configure(world.querySelector('.forest-scene').dataset.area,env,
  s.motion!=='still'&&env.quality!=='still'&&!s.message?.pause&&
  !['準備中','一時停止','終了','デモ停止'].includes(s.status));
}
function forestAtmosphere(c,area,env,w,h){
 if(env.weather==='rain')return;
 const v=FOREST_VISTAS[area],light=env.quality==='light';
 c.save();c.scale(w/1600,h/900);
 if(env.season==='autumn')forestWash(c,['#c84c1660','#f19d3529','#af451b52']);
 if(env.season==='summer')forestWash(c,['#00643950','#46991522','#10723933']);
 forestSkyWeather(c,v,env,forestRandom(216),light);
 if(env.weather==='snow'||env.season==='winter'){
  forestWash(c,env.weather==='snow'?['#344d7070','#9fbaca72','#aecada86']:['#82afe044','#b5dcff36','#daeafa65']);
  forestFrost(c,v,forestRandom(43),light);
 }
 forestBoughs(c,env.season,forestRandom(424),light);
 forestDailyLight(c,v,env,forestRandom(914),light);
 c.restore();
}

// Static light and moisture. Draw once on the existing plant canvas.
function forestCloud(c,x,y,r,rand,night){
 forestGlow(c,x,y+r*.12,r*1.6,r*.34,night?'#222941cc':'#445874b3');
 for(let i=0;i<22;i++){
  const t=rand()*2-1,size=r*(.16+.34*rand())*(1-.42*Math.abs(t));
  forestGlow(c,x+t*r,y-size*.45-r*.08*rand(),size*1.42,size,
    night?'#8395b65e':i<10?'#b6cbdfac':'#f1f6fc9a');
 }
 forestGlow(c,x,y+r*.06,r*1.24,r*.22,night?'#43547077':'#8a9cb2b0');
}
function forestBeams(c,x,y,slant,night,rand){
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<9;i++){
  const a=x+rand()*212-106,length=350+rand()*460,w=8+rand()*45;
  const g=c.createLinearGradient(a,y,a,y+length);
  g.addColorStop(0,night?'#bee5ff23':'#fffbd943');
  g.addColorStop(1,'#fffade00');c.fillStyle=g;
  c.beginPath();c.moveTo(a,y);c.lineTo(a+w*.34,y);
  c.lineTo(a+length*slant+w*2,y+length);c.lineTo(a+length*slant-w,y+length);c.fill();
 }
 c.restore();
}
function forestSkyWeather(c,v,env,rand,light){
 const [x,skyY,r]=v.sky,y=env.teacherPreview?Math.max(224,skyY):skyY,night=env.day==='night'||v.pond;
 switch(env.weather){
  case 'cloud':
   forestWash(c,night?['#151c3d92','#1a284044','#18243919']:['#455d75ad','#42587657','#24364a39']);
   forestCloud(c,x-r*.58,y+101,r*.86,rand,night);
   forestCloud(c,x+r*.60,y+54,r,rand,night);
   forestGlow(c,810,640,620,125,'#23304e55');
   break;
  case 'fog':
   forestWash(c,['#c5d5df18','#e3eff3a1','#d9ede820']);
   c.globalAlpha=night?.58:1;
   for(let i=0;i<(light?16:32);i++){
    const x=rand()*1700-50,band=i%3;
    const top=305+band*146+Math.sin(x/250+band*4)*46;
    forestGlow(c,x,top+rand()*45,220+rand()*420,35+rand()*95,'#edf9fd60');
   }
   break;
  case 'sun':
   forestBeams(c,x,y-110,-.47,night,rand);
   forestGlow(c,x,y,r*.93,190,night?'#d0edff45':'#fff9c7bb');
   for(let i=0;i<(light?9:26);i++){
    const px=rand()*1400+95,py=v.floor+rand()*(870-v.floor);
    forestGlow(c,px,py,26+rand()*121,7+rand()*27,night?'#c8eeff31':'#fff9bf7c');
   }
   break;
  case 'rainbow':{
   const cx=v.pond?945:810,cy=v.floor+12,rad=cy-(env.teacherPreview?238:132);
   forestGlow(c,cx,cy-180,rad*1.7,440,'#d9effe78');
   const colors=['#ff6066','#ffab48','#ffef71','#76e28a','#59ceff','#7786e5','#b38cdc'];
   const g=c.createRadialGradient(cx,cy,0,cx,cy,rad);
   g.addColorStop(0,'#ffffff00');g.addColorStop(.81,'#ffffff00');
   colors.reverse().forEach((color,i)=>g.addColorStop(.846+i*.022,color+'bd'));
   g.addColorStop(1,'#ff706700');
   c.fillStyle=g;
   for(let i=0;i<48;i++){
    c.globalAlpha=Math.min(1,(48-i)/17)*(night?.64:.93);
    const top=cy-rad+i*rad/48;
    c.fillRect(cx-rad,Math.floor(top),2*rad,Math.floor(top+rad/48)-Math.floor(top));
   }
   c.globalAlpha=1;
   for(const px of [cx-rad*.91,cx+rad*.91])forestGlow(c,px,cy-43,146,100,'#eefbffd2');
   // Last droplets on the leaves after a shower.
   for(let i=0;i<(light?10:26);i++){
    const px=(i%2?1260:30)+rand()*300,py=595+rand()*270;
    forestOval(c,px,py,4,5,'#c2edff83');forestOval(c,px-1,py-2,1.6,1.6,'#fff');
   }
  }
 }
}

// The same tapering twigs carry blossoms, leaf fans, or a ridge of snow.
// They occupy the upper corners, outside the main observation area.
function forestBoughs(c,season,rand,light){
 const frost=season==='winter',spring=season==='spring',fall=season==='autumn';
 function leaf(x,y,length,angle,fallen){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(length,length);
  const g=c.createLinearGradient(0,-.45,.12,.44);
  const palette=fall?(rand()<.52?['#ffdb6c','#dc6118','#882c22']:['#ffc06a','#c23c19','#712416']):
    ['#d8ee72',rand()<.5?'#63a02d':'#3b8127','#153d25'];
  palette.forEach((color,i)=>g.addColorStop(i*.5,color));
  c.fillStyle=g;c.beginPath();c.moveTo(0,0);
  if(fall){
   for(const [u,v] of [[.08,-.28],[.24,-.2],[.43,-.52],[.51,-.3],[.76,-.38],[.69,-.18],[1,0],[.69,.18],[.76,.38],[.51,.30],[.43,.52],[.24,.2],[.08,.28]])c.lineTo(u,v);
  }else{
   c.bezierCurveTo(.15,-.35,.59,-.36,1,0);c.bezierCurveTo(.64,.19,.15,.42,0,0);
  }
  c.closePath();c.fill();
  if(!fallen){
   c.strokeStyle='#fffeb677';c.lineWidth=.018;c.beginPath();c.moveTo(-.09,0);c.lineTo(.88,0);
   for(let i=1;i<4;i++){
    const u=i*.17;c.moveTo(u,0);c.lineTo(u+.16,-.18);c.moveTo(u,0);c.lineTo(u+.13,.14);
   }
   c.stroke();
  }
  c.restore();
 }
 function bloom(x,y,r){
  c.save();c.translate(x,y);c.rotate(rand()*5);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,'#b62357');g.addColorStop(.39,'#ffb1c4');g.addColorStop(.9,'#fff3f4');g.addColorStop(1,'#ffc9d0');
  for(let i=0;i<5;i++){
   c.rotate(Math.PI*.4);forestOval(c,r*.55,0,r*.5,r*.32,g);
  }
  forestOval(c,0,0,r*.17,r*.17,'#f2bc51');c.restore();
 }
 function twig(x,y,length,angle,thickness,depth){
  const dx=Math.cos(angle)*length,dy=Math.sin(angle)*length;
  const bend=(rand()-.48)*length*.32;
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.57,y+dy*.5+bend,x+dx,y+dy);
  c.strokeStyle='#422e23';c.lineWidth=thickness;c.stroke();
  c.save();c.translate(0,-thickness*.37);
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.57,y+dy*.5+bend,x+dx,y+dy);
  c.strokeStyle=frost?'#f6fcff':'#b58960';
  c.lineWidth=thickness*(frost?.69:.22);c.stroke();c.restore();
  if(depth){
   for(let j=0;j<3;j++){
    const t=.42+j*.29;
    twig(x+dx*(1.14*t-.14*t*t),y+dy*t+2*bend*t*(1-t),length*(.28+.23*rand()),
     angle+(j===1?-1:1)*(.23+.73*rand()),thickness*.48,depth-1);
   }
  }else if(!frost){
   for(let j=0;j<(light?4:7);j++){
    const t=.18+.84*rand(),px=x+dx*t,py=y+dy*t+2*bend*t*(1-t);
    if(spring&&j!==0)bloom(px+rand()*18-9,py+rand()*22-11,9+rand()*14);
    else leaf(px,py,(spring?20:36)+rand()*32,angle+(j%2?1:-1)*(.6+rand()),false);
   }
  }
 }
 c.save();c.lineCap='round';
 for(const side of [0,1]){
  c.save();if(side){c.translate(1600,0);c.scale(-1,1)}
  twig(-4,side?44:12,side?388:428,side?.37:.24,13,2);
  twig(-5,side?264:239,side?248:182,-.28,8,2);
  c.restore();
 }
 if(fall||spring){
  for(let i=0;i<(light?22:57);i++){
   const x=rand()*1600,y=i%3?745+rand()*147:rand()*700;
   if(i%3&&x>480&&x<1120)continue;
   c.globalAlpha=.6+rand()*.36;
   if(fall)leaf(x,y,12+rand()*25,rand()*6,true);
   else forestOval(c,x,y,4+rand()*6,3+rand()*3,i%2?'#ffc3d0':'#fff3f1',rand()*3);
  }
 }
 c.restore();
}

// Sun direction is an illustration convention, independent of the real clock.
function forestDailyLight(c,v,env,rand,light){
 const night=env.day==='night',morning=env.day==='dawn',evening=env.day==='dusk';
 const veiled=['fog','snow','cloud'].includes(env.weather);
 const [sx,sy,width]=v.sky;
 const x=sx+(morning?-.47:evening?.44:.08)*width;
 // Clear the title strip on the shallow teacher preview.
 const y=Math.max(env.teacherPreview?320:0,Math.max(166,sy)+(night?29:evening?109:morning?79:0));
 if(night){
  forestWash(c,v.pond?['#06144318','#08245229','#09193740']:['#071741dd','#0f2459ba','#071937cb']);
  if(!veiled){
   const stars=light?16:45;
   for(let i=0;i<stars;i++){
    const px=sx+(rand()*2-1)*width*1.27,py=rand()*300;
    if(Math.hypot(px-x,py-y)<66)continue;
    const r=1+rand()*2;
    forestOval(c,px,py,r,r,'#effbffcc');
    if(i%6===0){
     forestOval(c,px,py,1,r*4,'#f9feffbf');
     forestOval(c,px,py,r*3,1,'#f9feffad');
    }
   }
  }
 }else if(morning||evening){
  forestWash(c,morning?['#95bcd34f','#ffce8259','#45466542']:['#62295884','#ff994e88','#371c518e']);
  forestGlow(c,x,y,550,243,morning?'#ffe3a8c9':'#ff7836df');
  if(morning)forestGlow(c,770,v.floor-33,730,78,'#fff6efaa');
 }else{
  // Midday highlights below the canopy and in open gaps.
  if(!veiled&&!v.pond){
   forestGlow(c,823,v.floor+120,626,200,'#fff7bf51');
   forestGlow(c,x,y,238,156,'#fffdc565');
  }
  return;
 }
 c.save();
 if(veiled)c.globalAlpha=.27;
 const radius=night?47:evening?53:39;
 const shine=night?'#c8e8ff92':morning?'#fff6bfe6':'#ffa249ef';
 forestGlow(c,x,y,234,213,shine);
 forestGlow(c,x,y,97,92,shine);
 if(night){
  c.save();c.translate(x,y);c.rotate(-.45);
  c.beginPath();c.arc(0,0,radius,Math.PI*.27,Math.PI*1.73);
  c.bezierCurveTo(-26,-29,-26,29,radius*.661,radius*.75);
  c.fillStyle='#fffbe2';c.fill();c.restore();
 }else{
  forestOval(c,x,y,radius,radius,morning?'#fffdea':'#ffecad');
  forestBeams(c,x,y,morning?.78:-.94,false,rand);
  for(let i=0;i<7;i++){
   forestGlow(c,x+rand()*320-160,y+rand()*90-15,118+rand()*230,6+rand()*18,morning?'#fff8fab8':'#be515388');
  }
  // Long soft bands break up the clearing; do not shade across the river.
  if(!v.river&&!v.pond){
   c.save();c.translate(800,v.floor+142);c.scale(1,.32);c.rotate(morning?.46:-.46);
   for(const dx of [-650,-260,280,620])forestGlow(c,dx,dx*.7,520,93,'#35264b45');
   c.restore();
  }
 }
 if(v.river||v.pond){
  const start=v.pond?787:647;
  for(let i=0;i<(light?16:41);i++){
   const t=rand();
   forestOval(c,806+(rand()-.5)*(80+191*t),start+t*(888-start),
    8+rand()*33,1+rand()*2.2,night?'#d1f3ff96':'#fff1a59b');
  }
 }else if(night)forestGlow(c,770,v.floor+132,395,118,'#abd8ff35');
 c.restore();
}
