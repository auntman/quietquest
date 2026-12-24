'use strict';
(()=>{
 const $=id=>document.getElementById(id),view=$('view'),g=view.getContext('2d');
 const params=new URLSearchParams(location.search),screen=params.has('screen');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,PI}=Math,cache=new Map();
 let state={},timer,previous,time=0,close=false,revision=0;
 function load(key){
   if(!cache.has(key)){
     const img=new Image();img.src='assets/aquarium/'+key+'.webp?v=08140';
     cache.set(key,img);
   }
   return cache.get(key);
 }
 function swimmer(img,x,y,w,dir,tilt,phase,school=false){
   const h=w*img.height/img.width,id=state.id;
   g.save();g.translate(x,y);g.scale(dir,1);g.rotate(tilt);
   const turtle=id==='AQ37'||id==='AQ38',ray=id==='AQ35'||id==='AQ39';
   if(turtle||ray){
     // Preserve the shell and head. Flex the distal flipper or wing tips.
     const lower=turtle?.64:id==='AQ35'?.75:.79,upper=ray?.22:0;
     const flap=sin(phase),reach=1-.33*(1+flap);
     function band(a,b,hinge,moving){
       const y0=Math.round(img.height*a),y1=Math.round(img.height*b);
       g.save();g.translate(-w/2,(hinge-.5)*h);
       if(moving)g.transform(1,0,turtle?.34*flap:.16*flap,reach,0,0);
       g.drawImage(img,0,y0,img.width,y1-y0,0,(y0/img.height-hinge)*h,w,(y1-y0)*h/img.height+.4);
       g.restore();
     }
     if(upper)band(0,upper,upper,true);
     band(upper,lower,upper,false);band(lower,1,lower,true);
   }else{
     const n=school?(state.quality===1?1:4):state.quality===1?10:28;
     const offset=u=>w*(school?.027:.043)*(1-u)**3*sin(phase+u*6);
     for(let i=0;i<n;i++){
       const left=i/n,y=offset(left),slope=(offset((i+1)/n)-y)*n/w;
       g.save();g.translate(w*(left-.5),y);g.transform(1,slope,0,1,0,0);
       g.drawImage(img,img.width*left,0,img.width/n,img.height,0,-h/2,w/n+.65,h);
       g.restore();
     }
   }
   g.restore();
 }
 function animals(id){
   const img=load(id);
   if(!img.naturalWidth)return;
   const k=Ocean.ids.indexOf(id);
   if(k<3){
     const count=state.quality===1?[9,6,5][k]:[24,14,11][k];
     const a=time*[.30,.24,.21][k];
     for(let i=count-1;i>=0;i--){
       // Trail the lead along an arc so individuals turn in sequence.
       const col=i%5,row=Math.floor(i/5);
       const spacing=[.248,.317,.304][k];
       const lag=col-2+.34*sin(row*4)+.08*sin(time*.8+row);
       const b=a-lag*spacing*(close?1.14:1);
       const vx=cos(b),dir=vx<0?-1:1;
       const x=480+(close?369:391)*sin(b);
       const y=([172,201,161][k])+row*(k?68:51)+[60,47,33][k]*sin(2*b)
          +7*sin(i*4+time)+9*cos(row*3+b);
       swimmer(img,x,y,([68,91,84][k]-row*2)*(close?1.23:1),
         dir*(.16+.84*Math.abs(vx)),.19*cos(2*b)*dir,time*6+i,true);
     }
     return;
   }
   const turtle=k===6||k===7,rest=k===5?Math.max(0,sin(time*.4))**2:0;
   const a=k===5?.22*time+.55*cos(.4*time)-.55:time*[0,0,0,.235,.18,0,.157,.14,.143,.125][k];
   const near=(1+cos(a))/2;
   const w=close?(turtle?490:735):[0,0,0,330,415,452,242,257,476,550][k]*(.64+.36*near);
   let x=480+264*sin(a),y=212+75*near+45*sin(2*a);
   if(turtle)y=251-143*Math.max(0,sin(a*2))**2+32*cos(a);
   if(k===5)y=364+rest*51-32*cos(a);
   if(k===3)y+=60*sin(a);
   if(k===9)x=480+705*2/PI*Math.asin(sin(a));
   const vx=cos(a),dir=k===9?Math.sign(vx):Math.sign(vx)*(.28+.72*Math.tanh(4*Math.abs(vx)));
   g.globalAlpha=close?1:.74+.26*near;
   swimmer(img,close?480+20*sin(a):x,close?265:y,w,close?1:dir,
     close?.035*cos(a):turtle?-.21*sin(4*a)*Math.sign(vx):.07*cos(2*a),
     time*[0,0,0,3.6,2,1.45,1.65,1.38,1.34,2.15][k]);
   g.globalAlpha=1;
 }
 function draw(){
   const scale=view.width/960,rank=state.rank;
   g.setTransform(scale,0,0,scale,0,0);
   g.fillStyle='#005988';g.fillRect(0,0,960,540);
   const bg=load('ocean');
   if(bg.naturalWidth)g.drawImage(bg,0,0,960,540);
   if(rank>=2){
     const sand=g.createLinearGradient(0,418,0,540);
     sand.addColorStop(0,'#f7ffed00');sand.addColorStop(1,'#f7ffedba');
     g.fillStyle=sand;g.fillRect(0,418,960,122);
   }
   if(rank>=3){
     const rock=load('reef-rock');
     if(rock.naturalWidth)g.drawImage(rock,-54,376,285,184);
   }
   if(rank>=4){
     g.save();g.transform(1,0,-.44,1,0,0);
     for(const x of [391,435,727]){
       const beam=g.createLinearGradient(x-35,0,x+35,0);
       beam.addColorStop(0,'#c5faff00');beam.addColorStop(.5,'#c5faff36');beam.addColorStop(1,'#c5faff00');
       g.fillStyle=beam;g.fillRect(x-35,0,70,540);
     }
     g.restore();
   }
   if(state.id)animals(state.id);
   if(rank>=5){
     g.beginPath();g.roundRect(0,0,960,540,76);
     g.strokeStyle='#062939';g.lineWidth=26;g.stroke();
     g.strokeStyle='#94d5dc';g.lineWidth=3;g.stroke();
   }
 }
 function restart(){
   clearInterval(timer);
   if(!state.rank||document.hidden)return;
   const mode=state.quality,still=motion.matches||mode===2;
   if(still)time=0;
   const width=mode===1?960:1440;
   if(view.width!==width){view.width=width;view.height=width*9/16}
   $('status').textContent=still?'静止観察':close?'拡大観察':'回遊中';
   draw();
   if(still||state.paused||!state.id)return;
   previous=performance.now();
   timer=setInterval(()=>{
     const now=performance.now();
     time+=Math.min(now-previous,150)/1000;previous=now;draw();
   },mode===1?100:50);
 }
 function apply(next){
   if(next.id!==state.id)time=0;
   state=next;
   const ticket=++revision;
   const row=Ocean.entries[state.id];
   view.dataset.id=state.id||'';view.dataset.rank=state.rank;
   view.setAttribute('aria-label',row?.name||'大海原');
   $('save').disabled=true;
   const keys=['ocean'];
   if(state.id)keys.push(state.id);
   if(state.rank>=3)keys.push('reef-rock');
   restart();
   Promise.all(keys.map(k=>load(k).decode())).then(()=>{
     if(ticket!==revision)return;
     draw();$('save').disabled=false;
   }).catch(()=>{if(ticket===revision)$('status').textContent='画像の読込に失敗しました'});
 }
 motion.addEventListener('change',restart);
 document.addEventListener('visibilitychange',restart);
 if(screen){window.applyTank=apply;return}
 for(const id of Ocean.ids)$('fish').add(new Option(Ocean.entries[id].name,id));
 $('fish').value=Ocean.ids.includes(params.get('fish'))?params.get('fish'):'AQ40';
 if(/^[1-5]$/.test(params.get('rank')))$('rank').selectedIndex=Number(params.get('rank'))-1;
 function choose(){
   const id=$('fish').value,row=Ocean.entries[id];
   $('name').textContent=row.name;$('note').textContent=row.note;$('source').href=row.source;
   apply({id,rank:$('rank').selectedIndex+1,quality:$('quality').selectedIndex});
 }
 $('fish').onchange=$('rank').onchange=$('quality').onchange=choose;
 choose();
 $('closeup').onclick=()=>{
   close=!close;
   $('closeup').setAttribute('aria-pressed',String(close));
   $('closeup').textContent=close?'水槽全体を見る':'近くで見る';
   restart();
 };
 $('save').onclick=()=>{
   const card=document.createElement('canvas');card.width=1440;card.height=1060;
   const pen=card.getContext('2d');
   pen.fillStyle='#eefafa';pen.fillRect(0,0,1440,1060);
   // Keep the subject in the picture even if it has just left the viewing window.
   const saved=time;
   if(!close)time=0;
   draw();pen.drawImage(view,0,0,1440,810);time=saved;draw();
   pen.fillStyle='#103c50';pen.font='bold 44px sans-serif';pen.fillText('大海原 Lv.'+state.rank+'　'+$('name').textContent,48,886);
   pen.font='31px sans-serif';pen.fillText($('note').textContent,48,948,1330);
   pen.fillText('気付いたこと　____________________________________________________',48,1020,1330);
   card.toBlob(blob=>{
     if(!blob){$('status').textContent='保存できませんでした';return}
     const link=document.createElement('a');link.href=URL.createObjectURL(blob);
     link.download='QuietQuest-'+$('name').textContent+'.png';link.click();
     setTimeout(()=>URL.revokeObjectURL(link.href),5000);
   });
 };
})();
