'use strict';
// The route owns the clock. Scenery only reads the last completed observation.
function safariSky(readEnvironment){
 const scene=get('scene'),preview=get('skyPreview'),light=get('skyLight');
 const examples={
  dry:[0,'day','sun'],morning:[1,'dawn','cloud'],wet:[2,'day','rain'],
  clear:[2,'day','after'],evening:[3,'dusk','sun'],night:[0,'night','sun']
 };
 if(Object.hasOwn(examples,params.get('sky')))preview.value=params.get('sky');
 const sky=document.createElement('canvas'),rain=document.createElement('canvas');
 sky.id='safariSky';rain.id='safariRain';
 for(const layer of [sky,rain])layer.setAttribute('aria-hidden','true');
 scene.prepend(sky);scene.append(rain);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let previous='',visible=false,animation=0,plan=null,last=0;
 function drops(time){
  const c=rain.getContext('2d'),{width:w,height:h}=rain;
  c.clearRect(0,0,w,h);
  for(const front of [false,true])paintForestRain(c,plan,time,w,h,front);
 }
 function frame(now){
  if(now-last>=80){last=now;drops(now/1000)}
  animation=requestAnimationFrame(frame);
 }
 function motion(){
  const run=plan&&visible&&!document.hidden&&!light.checked&&!reduced.matches&&!document.body.classList.contains('still');
  if(run&&!animation)animation=requestAnimationFrame(frame);
  if(!run&&animation){cancelAnimationFrame(animation);animation=0}
  rain.dataset.moving=animation?'yes':'no';
 }
 function update(){
  const sample=examples[preview.value],env=readEnvironment();
  const [season,time,weather]=sample||[env?.season,env?.time,env?.weather];
  const dedicated=area==='stars'||area==='special';
  const salt=scene.classList.contains('salt');
  const key=[area,salt,season,time,weather,light.checked].join('/');
  get('skyNote').textContent=dedicated?'この区域は専用の景色です':sample?'景観見本（抽選条件は変わりません）':env?'直前の観察と連動':'最初の観察から景色が変わります';
  const bank=get('bankNote');
  bank.hidden=area!=='water'||!time;
  if(bank.hidden)delete scene.dataset.bank;
  else{
   scene.dataset.bank=['low','rising','high','falling'][season];
   bank.textContent=['乾季　岸が広がる','移行期　水が増えるころ','雨季　水が岸まで広がる','移行期　水が引くころ'][season]+'（観察用の表現）';
  }
  scene.classList.toggle('skyLight',light.checked);
  scene.toggleAttribute('data-migration',area==='plain'&&(season===1||season===3));
  document.dispatchEvent(new Event('safari-season'));
  if(key===previous)return;
  previous=key;
  sky.hidden=dedicated||!time;
  rain.hidden=sky.hidden||weather!=='rain';
  plan=null;
  if(sky.hidden){delete scene.dataset.sky;motion();return}
  scene.dataset.sky=time;
  const w=light.checked?640:960,h=w*9/16;
  sky.width=w;sky.height=h;
  paintSavanna(sky.getContext('2d'),w/960,area,salt,season,time,weather);
  if(!rain.hidden){
   rain.width=w;rain.height=h;
   plan=forestRainPlan(area==='water'||area==='marsh'?'stream':'beginning','normal',time);
   drops(0);
  }
  motion();
 }
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;motion()}).observe(scene);
 reduced.addEventListener('change',motion);
 document.addEventListener('visibilitychange',motion);
 document.addEventListener('safari-stop',update);
 get('still').addEventListener('click',motion);
 preview.onchange=light.onchange=update;
 return update;
}

function paintSavanna(c,scale,region,salt,season,time,weather){
 c.scale(scale,scale);
 let seed=721;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const night=time==='night',wet=season===2,cloud=weather==='cloud'||weather==='rain';
 const pool=region==='water'||region==='marsh',land=region==='plain'||region==='woods';
 function wash(y,h,...colors){
  const g=c.createLinearGradient(0,y,0,y+h);
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
  c.fillStyle=g;c.fillRect(0,y,960,h);
 }
 function oval(x,y,w,h,color){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill();
 }
 if(!salt){
  if(region!=='water')wash(190,350,'#0000',['#d5872350','#93ae4348','#47934182','#bfaf4145'][season]);
  if(land){
   if(wet||weather==='after'){
    for(const [x,y,w] of [[320,362,78],[663,427,118],[489,306,42]]){
     oval(x,y,w,11,'#57462766');
     oval(x,y-2,w*.95,9,'#87adbd88');
     for(let i=0;i<14;i++)oval(x+(random()-.5)*w,y-9+random()*14,w*(.15+random()*.4),1.5,'#aedbe985');
     oval(x-12,y-3,w*.53,.9,'#fffadac9');
    }
   }
   for(let i=0;i<110;i++){
    const x=random()*960,y=340+random()*201,height=(y-280)*(.018+.09*random())*(wet?1.6:1);
    c.fillStyle=(wet?['#375c29a0','#9db542d0','#c4d354b0']:['#98632b86','#ecc367b0','#fff5b086'])[i%3];
    c.beginPath();
    for(let j=-2;j<=2;j++){
     c.moveTo(x-1.4,y);c.quadraticCurveTo(x+j,y-height*.58,x+j*height*.35,y-height*(.5+random()*.5));c.lineTo(x+1.4,y);
    }
    c.fill();
   }
  }
 }
 wash(0,540,...({
  dawn:['#6165a08c','#ffc58c73','#ffe7b027','#58528a42'],
  day:['#5bc2ff20','#fff6bf1c','#0000','#0000'],
  dusk:['#482460b5','#fa77399e','#c542245c','#401a4a88'],
  night:['#071537fa','#172961c9','#132545bc','#071732ce']
 })[time]);
 if(cloud)wash(0,540,'#263b59b8','#7c94a66b','#34496056');
 const x=region==='woods'?530:region==='ridge'?390:277,y=night?65:time==='day'?54:108;
 if(cloud&&time==='dawn'){
  const light=c.createRadialGradient(x,117,0,x,117,180);
  light.addColorStop(0,'#ffd08e99');light.addColorStop(1,'#ffbb8400');
  c.fillStyle=light;c.fillRect(0,0,960,310);
 }
 if(!cloud){
  if(night){
   for(let i=0;i<86;i++)oval(random()*960,random()*98,.4+random(),1,'#fffce1be');
  }
  const glow=c.createRadialGradient(x,y,1,x,y,night?80:159);
  glow.addColorStop(0,night?'#b9eaffaa':'#ffefb7f0');glow.addColorStop(1,'#fff4a400');
  c.fillStyle=glow;c.fillRect(0,0,960,300);
  if(time!=='day')oval(x,y,night?16:20,night?16:20,night?'#f0f9ff':'#fff5c6');
  if(weather==='after'&&!night){
   for(let i=0;i<6;i++){
    const band=c.createLinearGradient(0,55,0,168);
    band.addColorStop(0,['#ff664e73','#ffb44470','#ffe46170','#6ad97b70','#73bcff73','#9c78ff73'][i]);
    band.addColorStop(1,'#ffffff00');
    c.strokeStyle=band;
    c.lineWidth=4;c.beginPath();c.arc(575,372,339-i*4,Math.PI*1.19,Math.PI*1.81);c.stroke();
   }
  }
 }else{
  for(let i=0;i<42;i++){
   const a=random()*960,b=random()*115;
   const g=c.createRadialGradient(a,b,0,a,b,105);
   g.addColorStop(0,'#23395430');g.addColorStop(1,'#31446400');
   oval(a,b,111,48,g);
  }
 }
 if(pool){
  for(let i=0;i<65;i++){
   const d=random(),px=x+(random()-.5)*(60+d*205);
   oval(px,255+d*(region==='water'?101:157),2+random()*18,.4+random(),cloud?'#daf7ff38':night?'#cceaff8a':'#fff6bd85');
  }
 }
}
