'use strict';
(()=>{
 const $=id=>document.getElementById(id),view=$('view'),g=view.getContext('2d');
 const params=new URLSearchParams(location.search),screen=params.has('screen');
 const jelly=params.has('jelly'),catalog=jelly?Jelly:Ocean,title=jelly?'クラゲの世界':'大海原';
 const asset=()=>state.id==='AQ41'&&state.life&&state.life!=='adult'?'AQ41-'+state.life:state.id+(state.stage==='egg'?'-egg':state.stage==='young'?'-young':'');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const {sin,cos,PI}=Math,cache=new Map();
 let state={},timer,previous,time=0,close=false,revision=0;
 function load(key){
   if(!cache.has(key)){
     const img=new Image();img.src='assets/aquarium/'+key+'.webp?v='+(key==='reef-rock'?'08156':'08143');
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
   const img=load(asset());
   if(!img.naturalWidth)return;
   if(state.stage==='egg'){
     const width=close?640:213,height=width*img.height/img.width;
     g.drawImage(img,480-width/2,(close?264:454)-height/2,width,height);
     return;
   }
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
     if(screen&&!state.paused)window.observedScene=id==='AQ31'?'silver':'school';
     return;
   }
   const turtle=k===6||k===7,rest=k===5?Math.max(0,sin(time*.4))**2:0;
   const a=k===5?.22*time+.55*cos(.4*time)-.55:time*[0,0,0,.235,.18,0,.157,.14,.143,.125][k];
   const near=(1+cos(a))/2;
   const w=close?(turtle?490:735):(state.stage==='young'?.62:1)*[0,0,0,330,415,452,242,257,476,550][k]*(.64+.36*near);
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
 let backdrop;
 function jellyTank(rank){
   const k=Jelly.ids.indexOf(state.id),fixed=k===0&&['polyp','strobila'].includes(state.life),floor=k===3||fixed;
   const flow=state.flow==='off'?0:state.flow==='slow'?.45:1;
   const dark=state.backdrop==='AE32',blue=state.backdrop==='AE31';
   if(!backdrop||backdrop.rank!==rank){
     const layer=document.createElement('canvas');
     layer.width=960;layer.height=540;
     const ctx=layer.getContext('2d');
     const water=ctx.createRadialGradient(430,147,8,480,257,575);
     water.addColorStop(0,dark?'#08122a':blue?'#094794':rank>=3?'#146293':'#274564');
     water.addColorStop(1,dark?'#08122a':blue?'#010a39':'#030d20');
     ctx.fillStyle=water;ctx.fillRect(0,0,960,540);
     if(state.soft){
       const lamp=ctx.createRadialGradient(480,40,0,480,40,545);
       lamp.addColorStop(0,'#e9f9ff44');lamp.addColorStop(1,'#e9f9ff00');
       ctx.fillStyle=lamp;ctx.fillRect(0,0,960,540);
     }
     if(rank>=4&&!dark&&!state.noTint){
       const tint=ctx.createLinearGradient(0,0,960,100);
       tint.addColorStop(0,'#17eef337');tint.addColorStop(.5,'#14245e00');tint.addColorStop(1,'#ac56df52');
       ctx.fillStyle=tint;ctx.fillRect(0,0,960,540);
     }
     backdrop={rank,layer};
   }
   g.drawImage(backdrop.layer,0,0);
   if(rank>=2&&flow){
     g.fillStyle='#d0faff69';g.beginPath();
     for(let i=0;i<(state.quality===1?16:46);i++){
       const a=i*1.78+time*flow*.085;
       const x=480+(265+i%9*21)*cos(a),y=270+(151+i%6*19)*sin(a),r=i%3*.46+.75;
       g.moveTo(x+r,y);g.arc(x,y,r,0,2*PI);
     }
     g.fill();
   }
   if(floor){
     const sand=g.createLinearGradient(0,422,0,540);
     sand.addColorStop(0,'#8fc1e000');sand.addColorStop(1,'#b1dadb');
     g.fillStyle=sand;g.fillRect(0,422,960,118);
   }
   if(k>=0){
     const img=load(asset());
     if(img.naturalWidth&&fixed){
       const h=close?408:329,w=h*img.width/img.height;
       g.drawImage(img,480-w/2,471-h,w,h);
     }else if(img.naturalWidth){
       const group=k===0&&state.soft&&state.life==='adult'&&!close;
       if(screen&&!state.paused&&!floor&&(!state.life||state.life==='adult'))window.observedScene='pulse';
       if(group){
         // The light comes from the exhibit, not the animals.
         for(const side of [-1,1]){
           const a=time*.19*flow+side;
           const width=(side<0?125:145)*(1+.045*sin(time*2+side));
           const height=width*img.height/img.width;
           const cx=side<0?130:830,cy=side<0?197:337;
           g.drawImage(img,cx-width/2+20*sin(a),cy-height/2+30*cos(a),width,height);
         }
         if(screen&&!state.paused)window.observedScene='dance';
       }
       const beat=time*[2.15,2.8,1.62,1.85,2.35,1.97,1.6,1.52,1.23,2.04][k];
       const pulse=sin(beat),s=close?1:0;
       const h=Math.min(close?380:245,(close?510:325)*img.height/img.width);
       const w=h*img.width/img.height;
       const x=floor?480:480+(s?46:group?100:rank>=2?181:96)*sin(time*flow*.18);
       const y=floor?481-h:270-h/2+(s?29:68)*sin(time*flow*.27)+9*cos(beat);
       const edge=[1,.49,.28,.76,.30,.32,.26,1,.44,.55][k];
       const cut=Math.round(img.height*edge),joint=h*cut/img.height;
       g.save();g.translate(x,y+joint);
       const width=w*(1-.068*pulse);
       const top=joint*(1+.06*pulse);
       g.drawImage(img,0,0,img.width,cut,-width/2,-top,width,top+.3);
       if(cut<img.height){
         // Anchor the bell rim and let the oral arms trail the current.
         g.transform(1,0,floor?0:.095*sin(beat-.9)-.12*cos(time*.18),1,0,0);
         g.drawImage(img,0,cut,img.width,img.height-cut,-width/2,0,width,h-joint);
       }
       g.restore();
     }
   }
   if(rank>=5){
     g.beginPath();g.ellipse(480,270,475,265,0,0,2*PI);
     g.strokeStyle='#06162b';g.lineWidth=16;g.stroke();
     g.strokeStyle='#78adc2';g.lineWidth=2;g.stroke();
   }
   if(state.id==='AQ41'){
     g.fillStyle='#06162bef';g.fillRect(18,12,395,44);
     g.fillStyle='#e1f6ff';g.font='bold 21px sans-serif';
     g.fillText('ミズクラゲ　'+Jelly.life[state.life||'adult'][0]+'（拡大見本）',38,42);
   }
 }
 let ridge;
 function distantWall(){
   const img=load('AE10');
   if(!img.naturalWidth)return;
   if(!ridge){
     ridge=document.createElement('canvas');
     ridge.width=960;ridge.height=174;
     const ctx=ridge.getContext('2d');
     ctx.drawImage(img,0,0,960,174);
     ctx.globalCompositeOperation='destination-in';
     const fade=ctx.createLinearGradient(0,130,0,174);
     fade.addColorStop(0,'#000');fade.addColorStop(1,'transparent');
     ctx.fillStyle=fade;ctx.fillRect(0,0,960,174);
   }
   g.save();g.globalAlpha=.65;g.drawImage(ridge,0,289);g.restore();
 }
 function draw(){
   const scale=view.width/960,rank=state.rank;
   g.setTransform(scale,0,0,scale,0,0);
   if(jelly){jellyTank(rank);return}
   g.fillStyle='#005988';g.fillRect(0,0,960,540);
   const bg=load('ocean');
   if(bg.naturalWidth)g.drawImage(bg,0,0,960,540);
   if(state.deep){g.fillStyle='#001d5d60';g.fillRect(0,0,960,540)}
   if(state.wall&&rank>=3)distantWall();
   if(rank>=2&&!state.noSand){
     const sand=g.createLinearGradient(0,418,0,540);
     sand.addColorStop(0,'#f7ffed00');sand.addColorStop(1,'#f7ffedba');
     g.fillStyle=sand;g.fillRect(0,418,960,122);
   }
   if(rank>=3){
     const rock=load('reef-rock');
     if(rock.naturalWidth)g.drawImage(rock,state.right?729:-54,376,285,184);
   }
   if(state.light==='AE28'||state.light==='AE29'){
     const lamp=g.createRadialGradient(480,0,0,480,0,620);
     lamp.addColorStop(0,state.light==='AE28'?'#fff6c6aa':'#56e5ffba');
     lamp.addColorStop(1,state.light==='AE28'?'#fffcdf00':'#08269833');
     g.fillStyle=lamp;g.fillRect(0,0,960,540);
   }else if(rank>=4){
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
   $('status').textContent=still?'静止観察':close?'拡大観察':jelly?(['polyp','strobila'].includes(state.life)?'付着する姿を観察':'拍動を観察'):state.stage==='egg'?'卵鞘を観察':'回遊中';
   draw();
   if(still||state.paused||!state.id||state.stage==='egg'||(jelly&&state.flow==='off'&&['polyp','strobila'].includes(state.life)))return;
   previous=performance.now();
   timer=setInterval(()=>{
     const now=performance.now();
     time+=Math.min(now-previous,150)/1000;previous=now;draw();
   },mode===1?100:50);
 }
 function apply(next){
   if(screen)window.observedScene=null;
   if(next.id!==state.id)time=0;
   if(next.noTint!==state.noTint||next.backdrop!==state.backdrop||next.soft!==state.soft)backdrop=null;
   state=next;
   view.dataset.life=state.life||'adult';
   view.dataset.scenery=[state.noSand,state.wall,state.noTint].map(Boolean).join(',');
   view.dataset.flow=state.flow||'normal';
   view.dataset.backdrop=state.backdrop||'base';
   const ticket=++revision;
   const row=catalog.entries[state.id];
   view.dataset.stage=state.stage||'adult';
   view.dataset.light=state.light||'base';
   view.dataset.right=String(!!state.right);
   view.dataset.id=state.id||'';view.dataset.rank=state.rank;
   view.setAttribute('aria-label',row?.name||title);
   $('save').disabled=true;
   const keys=jelly?[]:['ocean'];
   if(!jelly&&state.wall)keys.push('AE10');
   if(state.id)keys.push(asset());
   if(!jelly&&state.rank>=3)keys.push('reef-rock');
   restart();
   Promise.all(keys.map(k=>load(k).decode())).then(()=>{
     if(ticket!==revision)return;
     draw();$('save').disabled=false;
   }).catch(()=>{if(ticket===revision)$('status').textContent='画像の読込に失敗しました'});
 }
 motion.addEventListener('change',restart);
 document.addEventListener('visibilitychange',restart);
 if(screen){window.applyTank=apply;return}
 if(jelly){
   document.title='クラゲの世界｜QuietQuest';
   document.querySelector('h1').textContent=title;
   $('next').href='./ocean.html';$('next').textContent='大海原へ';
   ['個別展示','水流','青い照明','多色照明','観覧窓'].forEach((v,i)=>$('rank').options[i].text='Lv.'+(i+1)+'　'+v);
 }
 for(const [id,[name]] of Object.entries(Jelly.life))$('life').add(new Option(name,id));
 $('life').value=Object.hasOwn(Jelly.life,params.get('life'))?params.get('life'):'adult';
 for(const id of catalog.ids)$('fish').add(new Option(catalog.entries[id].name,id));
 $('fish').value=catalog.ids.includes(params.get('fish'))?params.get('fish'):jelly?'AQ41':'AQ40';
 if(/^[1-5]$/.test(params.get('rank')))$('rank').selectedIndex=Number(params.get('rank'))-1;
 if(['young','egg'].includes(params.get('stage')))$('stage').value=params.get('stage');
 function choose(){
   const id=$('fish').value,row=catalog.entries[id];
   $('stage').hidden=!Ocean.grows(id);
   $('stage').options[1].text=Ocean.label(id,'young');
   $('stage').options[2].hidden=id!=='AQ36';
   if(id!=='AQ36'&&$('stage').value==='egg')$('stage').value='adult';
   const stage=Ocean.grows(id)?$('stage').value:'adult';
   $('name').textContent=row.name+(Ocean.grows(id)?'・'+Ocean.label(id,stage):'');
   const life=id==='AQ41'?$('life').value:'adult';
   $('life').hidden=$('lifeNote').hidden=id!=='AQ41';
   if(id==='AQ41')$('name').textContent+='・'+Jelly.life[life][0];
   $('note').textContent=id==='AQ41'?Jelly.life[life][1]:jelly?row.note:Ocean.task(id,stage);
   $('source').href=row.source;
   apply({id,stage,life,noSand:params.get('noSand')==='true',wall:params.get('wall')==='true',noTint:params.get('noTint')==='true',flow:params.get('flow'),backdrop:params.get('backdrop'),soft:params.get('soft')==='true',light:params.get('light'),right:params.get('right')==='true',deep:params.get('deep')==='true',
     rank:$('rank').selectedIndex+1,quality:$('quality').selectedIndex});
 }
 $('life').onchange=$('stage').onchange=$('fish').onchange=$('rank').onchange=$('quality').onchange=choose;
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
   if(!close&&state.id==='AQ40')time=0;
   draw();pen.drawImage(view,0,0,1440,810);time=saved;draw();
   pen.fillStyle='#103c50';pen.font='bold 44px sans-serif';pen.fillText(title+' Lv.'+state.rank+'　'+$('name').textContent,48,886);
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
