'use strict';
(()=>{
 const $=id=>document.getElementById(id),view=$('view'),g=view.getContext('2d');
 const [bg,fish]=['ocean','AQ40'].map(key=>{
   const image=new Image();
   image.src='assets/aquarium/'+key+'.webp?v=08139';
   return image;
 });
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let ready=false,timer,previous,time=0,close=false;
 function draw(){
   const {sin,cos,PI}=Math;
   const light=$('quality').selectedIndex===1;
   const scale=view.width/960;
   g.setTransform(scale,0,0,scale,0,0);
   g.drawImage(bg,0,0,960,540);
   const a=time*PI/23,dir=cos(a)>=0?1:-1;
   const near=(1+cos(a))/2;
   const w=close?750:285+253*near,h=w*fish.height/fish.width;
   // Turn outside the viewing window. Keep the head steady in the observation view.
   g.save();
   g.translate(480+(close?28*sin(a):705*2/PI*Math.asin(sin(a))),close?269:210+87*near+34*sin(a*2));
   g.scale(close?1:dir,1);
   g.rotate(.046*cos(a*2));
   g.globalAlpha=close?1:.69+.31*near;
   const n=light?10:28;
   const offset=u=>w*.043*(1-u)**3*sin(time*2.15+u*6);
   for(let i=0;i<n;i++){
     const left=i/n,y=offset(left),slope=(offset((i+1)/n)-y)*n/w;
     g.save();
     g.translate(w*(left-.5),y);
     g.transform(1,slope,0,1,0,0);
     g.drawImage(fish,fish.width*left,0,fish.width/n,fish.height,0,-h/2,w/n+.72,h);
     g.restore();
   }
   g.restore();
 }
 function restart(){
   clearInterval(timer);
   if(!ready||document.hidden)return;
   const mode=$('quality').selectedIndex,still=motion.matches||mode===2;
   if(still)time=0;
   view.width=mode===1?960:1440;view.height=view.width*9/16;
   $('status').textContent=still?'静止観察':close?'尾の動きに注目':'手前と奥を回遊中';
   draw();
   if(still)return;
   previous=performance.now();
   timer=setInterval(()=>{
     const now=performance.now();
     time+=Math.min(now-previous,150)/1000;previous=now;draw();
   },mode===1?100:50);
 }
 $('closeup').onclick=()=>{
   close=!close;
   $('closeup').setAttribute('aria-pressed',String(close));
   $('closeup').textContent=close?'水槽全体を見る':'近くで見る';
   restart();
 };
 $('quality').onchange=restart;
 motion.addEventListener('change',restart);
 document.addEventListener('visibilitychange',restart);
 $('save').onclick=()=>{
   const card=document.createElement('canvas');card.width=1440;card.height=1060;
   const pen=card.getContext('2d');
   pen.fillStyle='#eefafa';pen.fillRect(0,0,1440,1060);
   // Keep the subject in the picture even if it has just left the viewing window.
   const saved=time;
   if(!close)time=0;
   draw();pen.drawImage(view,0,0,1440,810);time=saved;draw();
   pen.fillStyle='#103c50';pen.font='bold 44px sans-serif';pen.fillText('大海原の世界　ジンベエザメ',48,886);
   pen.font='31px sans-serif';pen.fillText($('note').textContent,48,948,1330);
   pen.fillText('気付いたこと　____________________________________________________',48,1020,1330);
   card.toBlob(blob=>{
     if(!blob){$('status').textContent='保存できませんでした';return}
     const link=document.createElement('a');link.href=URL.createObjectURL(blob);
     link.download='QuietQuest-ジンベエザメ.png';link.click();
     setTimeout(()=>URL.revokeObjectURL(link.href),5000);
   });
 };
 Promise.all([bg.decode(),fish.decode()]).then(()=>{
   ready=true;$('save').disabled=false;restart();
 }).catch(()=>{$('status').textContent='画像を読み込めませんでした。再読込してください。'});
})();
