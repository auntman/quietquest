'use strict';
// Coordinates follow the original 16:9 paintings, including their centre crop.
const FOREST_LANDINGS={
 beginning:[.25,.62,.72,.84],
 'deep-green':[.30,.66,.73,.83],
 sky:[.39,.78,.63,.88],
 stream:[.41,.69,.62,.83],
 secret:[.42,.875,.64,.935]
};
function forestRainLight(ctx,area,env,w,h){
 const dark=area==='secret'||env.day==='night';
 ctx.save();
 const g=ctx.createLinearGradient(0,0,0,h);
 g.addColorStop(0,dark?'#12264147':'#20395882');
 g.addColorStop(.52,dark?'#98bbd31e':'#537e9757');
 g.addColorStop(1,dark?'#12243628':'#193c4d65');
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 const mist=ctx.createRadialGradient(w*.48,h*.48,0,w*.48,h*.48,w*.48);
 mist.addColorStop(0,dark?'#c8e4ff18':'#e2f3f744');
 mist.addColorStop(1,'#ddf4ff00');
 ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
 ctx.restore();
}
function forestRainPlan(area,quality,day){
 const light=quality==='light',high=quality==='high';
 const [left,top,right,bottom]=FOREST_LANDINGS[area]||FOREST_LANDINGS.beginning;
 const water=area==='stream'||area==='secret';
 // Local seed keeps stills reproducible without consuming game randomness.
 let seed=3671;
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const drops=[],hits=[];
 for(let i=0;i<(light?70:high?240:165);i++){
  const near=random()<.37;
  drops.push({near,x:random()*1600,phase:random(),speed:(near?1.05:.56)+random()*.48,
   length:(near?15:5)+random()*(near?18:9),width:(near?2.1:1.3)+random()*.94,
   alpha:(near?.55:.29)+random()*.31,drift:45+random()*92});
 }
 for(let i=0;i<(light?4:water?15:9);i++){
  hits.push({x:1600*(left+random()*(right-left)),y:900*(top+random()*(bottom-top)),
   phase:random(),speed:.62+random()*.57,radius:(water?24:10)*(1+random()*.8)});
 }
 return {drops,hits,water,shade:area==='secret'||day==='night'?.68:1};
}
function paintForestRain(ctx,plan,time,w,h,front){
 ctx.save();ctx.scale(w/1600,h/900);ctx.lineCap='round';
 ctx.strokeStyle='#edfaff';ctx.fillStyle='#f6ffff';
 for(const d of plan.drops){
  if(d.near!==front)continue;
  const f=(d.phase+time*d.speed)%1;
  const x=(d.x+1600-d.drift*f)%1600,y=f*942-5;
  const dx=d.length*d.drift/942;
  ctx.lineWidth=d.width;
  ctx.globalAlpha=d.alpha*plan.shade*.80;
  ctx.beginPath();ctx.moveTo(x+dx,y-d.length);ctx.lineTo(x,y);ctx.stroke();
  ctx.globalAlpha=d.alpha*plan.shade;
  ctx.beginPath();ctx.ellipse(x,y,d.width*.74,d.width*1.32,.12,0,Math.PI*2);ctx.fill();
 }
 if(!front)for(const hit of plan.hits){
  const f=(hit.phase+time*hit.speed)%1,r=2+hit.radius*f;
  const {x,y}=hit;
  // Follow each impact with a short splash, then a fading ring.
  if(f>.78){
   const dy=(1-f)*460;
   ctx.globalAlpha=plan.shade*.69;ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(x+dy*.10,y-dy);ctx.lineTo(x+dy*.10+1.4,y-dy-14);ctx.stroke();
  }
  ctx.lineWidth=2.3;
  ctx.globalAlpha=plan.shade*(1-f)*.85;
  ctx.beginPath();ctx.ellipse(x,y,r,r*.25,0,0,Math.PI*2);ctx.stroke();
  if(plan.water&&f>.23){
   ctx.globalAlpha*=.66;
   ctx.beginPath();ctx.ellipse(x,y,r*.61,r*.15,0,.4,5.5);ctx.stroke();
  }
  if(f<.45){
   const lift=Math.sin(f*Math.PI/.45)*6;
   ctx.beginPath();ctx.arc(x-r*.55,y-lift,1.8,0,Math.PI*2);
   ctx.moveTo(x+r*.63+1.5,y-lift*.72);ctx.arc(x+r*.63,y-lift*.72,1.5,0,Math.PI*2);ctx.fill();
  }
 }
 ctx.restore();
}

// Two depth planes share one clock per rainy world. No per-particle DOM or background timers.
function syncForestRain(world,state,env){
 let layer=world.querySelector(':scope > qq-forest-rain');
 if(env?.weather!=='rain'||state.off){layer?.remove();return}
 if(!layer){
  layer=document.createElement('qq-forest-rain');
  layer.setAttribute('aria-hidden','true');
  world.append(layer);
 }
 layer.configure(world.querySelector('.forest-scene').dataset.area,env,
  state.motion!=='still'&&env.quality!=='still'&&!state.message?.pause&&
  !['準備中','一時停止','終了','デモ停止'].includes(state.status));
}
if(typeof customElements!=='undefined')customElements.define('qq-forest-rain',class extends HTMLElement{
 connectedCallback(){
  this.back=document.createElement('canvas');
  this.back.className='forest-rain-back';
  this.back.setAttribute('aria-hidden','true');
  this.backCtx=this.back.getContext('2d');
  this.canvas=document.createElement('canvas');
  this.replaceChildren(this.canvas);
  this.ctx=this.canvas.getContext('2d');
  this.reduce=matchMedia('(prefers-reduced-motion: reduce)');
  this.refresh=()=>this.schedule();
  this.reduce.addEventListener('change',this.refresh);
  document.addEventListener('visibilitychange',this.refresh);
  this.observer=new IntersectionObserver(entries=>{
   this.visible=entries.at(-1).isIntersecting;
   this.schedule();
  });
  this.observer.observe(this);
 }
 disconnectedCallback(){
  this.back.remove();
  this.observer.disconnect();
  this.reduce.removeEventListener('change',this.refresh);
  document.removeEventListener('visibilitychange',this.refresh);
  cancelAnimationFrame(this.frame);this.frame=0;
  this.key=null;
 }
 configure(area,env,moving){
  const host=this.parentElement.querySelector('.forest-weather');
  if(this.back.parentElement!==host)host.append(this.back);
  const key=[area,env.quality,env.day].join('/');
  if(this.key!==key){
   this.key=key;
   this.plan=forestRainPlan(area,env.quality,env.day);
   this.canvas.width=({high:1440,light:640})[env.quality]||960;
   this.canvas.height=this.canvas.width*9/16;
   this.back.width=env.quality==='light'?480:env.quality==='high'?960:720;
   this.back.height=this.back.width*9/16;
   this.interval=1000/(({high:30,light:12})[env.quality]||24);
   this.elapsed=0;this.draw();
  }
  if(this.moving!==moving){this.moving=moving;this.schedule()}
 }
 draw(){
  if(!this.ctx)return;
  const {width,height}=this.canvas;
  this.ctx.clearRect(0,0,width,height);
  if(this.backCtx){
   const {width:w,height:h}=this.back;
   this.backCtx.clearRect(0,0,w,h);
   paintForestRain(this.backCtx,this.plan,this.elapsed,w,h,false);
  }
  paintForestRain(this.ctx,this.plan,this.elapsed,width,height,true);
 }
 schedule(){
  cancelAnimationFrame(this.frame);this.frame=0;
  if(!this.isConnected||!this.visible||!this.moving||document.hidden||!this.ctx||this.reduce.matches)return;
  let last=performance.now(),next=last+this.interval;
  const tick=now=>{
   if(now>=next){
    this.elapsed+=Math.min(now-last,120)/1000;last=now;
    next=Math.max(next+this.interval,now+this.interval*.45);
    this.draw();
   }
   this.frame=requestAnimationFrame(tick);
  };
  this.frame=requestAnimationFrame(tick);
 }
});
