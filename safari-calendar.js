'use strict';
// The weather codes are part of classroom replay, never wall-clock lookups during restore.
const SafariCalendar=(()=>{
 const times=['dawn','day','dusk','night'],weather=['sun','cloud','rain','after'];
 const names=['乾季','雨季への移行期','雨季','乾季への移行期'];
 function decode(n){return {season:n>>4,time:times[(n>>2)&3],weather:weather[n&3]}}
 function encode(e){return e.season*16+times.indexOf(e.time)*4+weather.indexOf(e.weather)}
 function validate(c,total){
  if(c===undefined)return;
  if(!c||!Number.isSafeInteger(c.sessions)||c.sessions<0||c.sessions>1000000||
     !Number.isFinite(c.seconds)||c.seconds<0||c.seconds>1e10||
     !Number.isInteger(c.start)||c.start<0||!Array.isArray(c.scenes)||c.start+c.scenes.length!==total||
     !c.scenes.every(n=>Number.isInteger(n)&&n>=0&&n<64)||
     !['standard','short','deep'].includes(c.pace)||(c.start&&c.pace!=='standard'))
   throw Error('サファリの活動暦が不正です');
 }
 function init(s){
  s.calendar??={sessions:0,seconds:0,start:s.total,scenes:[],pace:s.total?'standard':$('classPace').value};
  s.pace=s.calendar.pace;
  s.activeSeconds=0;
 }
 function current(s){
  const c=s.calendar;
  if(!c)return s.bonus.env;
  const n=Math.floor(c.seconds/225),preset=$('classClimate').value;
  const season=preset==='4'?1:preset==='7'?0:preset==='8'?2:Math.floor(c.sessions/3)%4;
  let t=n%4;
  if(preset==='9'){
   const hour=new Date().getHours();
   t=hour<5||hour>=19?3:hour<9?0:hour<16?1:2;
  }else if(preset==='10')t=Math.floor(SafariLab.sample(s.bonus.seed,n,20)*4);
  const time=({'1':'dusk','2':'night','5':'dawn','6':'day'})[preset]||times[t];
  const u=SafariLab.sample(s.bonus.seed,n,21),clear=[.65,.55,.35,.5][season];
  const sky=preset==='3'?'after':preset==='11'?'rain':u<clear?'sun':u<clear+.18?'cloud':u<.93?'rain':'after';
  return {time,season,weather:sky};
 }
 function status(s){
  const c=s?.calendar;
  $('classClock').textContent=c?names[Math.floor(c.sessions/3)%4]+'（自動）・次の季節まで '+(3-c.sessions%3)+'活動　今回の有効進行 '+Math.floor((s.activeSeconds||0)/60)+'分　発展 '+({standard:'標準',short:'短期',deep:'じっくり'})[c.pace]:'';
 }
 function advance(r,dt,rate){
  if(r.paused||r.off||!(dt>0&&dt<=1.25&&rate>0&&rate<=1))return;
  const s=r.safari48,c=s.calendar,old=Math.floor(c.seconds/60),minutes=Math.floor(s.activeSeconds/60);
  c.seconds+=dt*rate;s.activeSeconds+=dt*rate;
  if(minutes!==Math.floor(s.activeSeconds/60))status(s);
  if(old!==Math.floor(c.seconds/60)&&!r.test&&r.mode==='continue'){SafariClass.save(r);persist()}
 }
 function finish(r){
  const s=r.safari48;
  if(s&&!r.test&&r.mode==='continue'&&s.activeSeconds>=300-1e-8&&!s.counted){
   s.calendar.sessions++;s.counted=true;
  }
 }
 return {validate,init,advance,finish,encode,decode,current,status};
})();
