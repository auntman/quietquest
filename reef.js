'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const params=new URLSearchParams(location.search),screen=params.has('screen');
 const canvas=el('view'),g=canvas.getContext('2d'),motion=matchMedia('(prefers-reduced-motion: reduce)');
 const cache=new Map(), {sin,cos,PI}=Math;
 let state={rank:1,quality:2,paused:true},timer,time=0,meal=-Infinity,previous;
 function preload(key){
   if(!cache.has(key)){
     const img=new Image();
     img.onload=draw;
     img.onerror=()=>el('status').textContent='画像を読み込めませんでした。再読込してください。';
     img.src='assets/aquarium/'+key+'.webp?v='+(key==='reef-rock'?'08156':'08143');
     cache.set(key,img);
   }
   return cache.get(key);
 }
 const asset=id=>state.young?id+'-young':id==='AQ21'?'reef-fish':id;
 const host=()=>state.id==='AQ21'&&state.rank>=4&&state.host!=='none'?(state.host==='AE25'?'AE25':'AE26'):null;
 const soft=k=>['AE24','AE25','AE26'].includes(k);
 function keys(){
   if(state.specimen)return state.specimen==='AE23'?['lagoon','AE23']:['lagoon','reef-rock',state.specimen];
   const list=['lagoon'];
   if(state.id)list.push(asset(state.id));
   if(!state.bareRock&&state.rank>=2)list.push('reef-rock');
   if(!state.bareRock&&state.rank>=3)list.push('coral');
   if(host())list.push(host());
   return list;
 }
 function sprite(key,x,y,w,rotation=0,face=1,h=1){
   const img=cache.get(key);
   if(!img?.naturalWidth)return;
   const height=w*img.naturalHeight/img.naturalWidth;
   g.save();g.translate(x,y);g.rotate(rotation);g.scale(face,h);
   if(soft(key)&&state.quality===0&&!motion.matches){
     const pivot=Math.round(img.height*.62),offset=height*(pivot/img.height-.5);
     g.translate(0,offset);
     g.drawImage(img,0,pivot,img.width,img.height-pivot,-w/2,0,w,height/2-offset);
     g.transform(1,0,(key==='AE25'?.025:.064)*sin(time*1.35),1,0,0);
     g.drawImage(img,0,0,img.width,pivot,-w/2,-height/2-offset,w,height/2+offset);
   }else if((key==='AQ28'||key==='AQ29')&&state.quality===0&&!motion.matches){
     // Continuous sections share the same edge at the antenna and claw bases.
     g.translate(-w/2,-height/2);
     const a=Math.round(img.height*.37),b=Math.round(img.height*.63),s=height/img.height;
     function part(start,end,hinge,shear){
       g.save();g.translate(0,hinge*s);g.transform(1,0,shear,1,0,0);
       g.drawImage(img,0,start,img.width,end-start,0,(start-hinge)*s,w,(end-start)*s);
       g.restore();
     }
     part(0,a,a,.14*sin(time*2.1));
     part(a,b,a,0);
     part(b,img.height,b,(key==='AQ28'?.091:.048)*sin(time*3.4));
   }else g.drawImage(img,-w/2,-height/2,w,height);
   g.restore();
 }
 function animals(t){
   const id=state.id;
   if(!id)return;
   const light=state.quality===1,age=t-meal;
   const feeding=age>=0&&age<6.5&&!motion.matches&&state.quality!==2;
   const shrimp=id==='AQ28'||id==='AQ29';
   const pull=feeding?sin(PI*age/6.5)**2:0;
   const foodY=shrimp?Math.min(399,35+age*120):Math.min(284,35+age*68);
   if(feeding){
     g.fillStyle='#ffcf74';
     for(let j=0;j<7;j++){
       g.beginPath();g.arc(463+j*9+6*sin(t+j),foodY+9*sin(j*3),3,0,2*PI);g.fill();
     }
   }
   const count=id==='AQ22'?(light?3:7):1;
   for(let i=0;i<count;i++){
     let a=t*.27-i*.41,x=480+255*sin(a),y=228+54*sin(2*a),vx=cos(a),w=158,tilt=.08*cos(2*a);
     switch(id){
       case 'AQ21':
         if(host()){
           if(state.quality===2||motion.matches)a=1.5*PI;
           x=248+120*sin(a);y=278+101*Math.max(0,-sin(a))**3+17*sin(2*a);
         }
         w=112;break;
       case 'AQ22': x=422+202*sin(a);y=166+27*(i%3)+32*sin(2*a);w=76-i*2;break;
       case 'AQ23': y+=50*sin(a);break;
       case 'AQ24': x=530+202*sin(a);y=260+102*sin(a);tilt=.28+.2*sin(t*4);break;
       case 'AQ25': x=553+159*sin(a);y=280+99*sin(a);tilt=.27+.14*sin(t*2);break;
       case 'AQ26': x=645+93*sin(a);y=277+145*Math.max(0,sin(a))**6;w=124;break;
       case 'AQ27': x=437+49*sin(a);y=225+17*sin(t*.69);vx=1;w=145;break;
       case 'AQ28': case 'AQ29': x=549+85*sin(a);y=405+5*sin(t*3);w=156;tilt=.053*sin(t*2);break;
       case 'AQ30': sprite(id,654,416,145,0,1,.94+.06*sin(t*.63));continue;
     }
     if(pull){
       x+=(484-x)*pull*.72;
       y+=(foodY-y)*pull*.65;
       if(pull>.6)vx=484>x?1:-1;
     }
     if(screen&&host()&&!state.paused&&x>=90&&x<=220&&y>=360&&
        cache.get(asset(id))?.naturalWidth&&cache.get(host())?.naturalWidth)
       window.observedScene='pair';
     const dir=vx>=0?1:-1;
     sprite(asset(id),x,y,state.young?w*.68:w,dir*tilt,dir*(id==='AQ21'&&!state.young?-1:1)*(.26+.74*Math.tanh(4*Math.abs(vx))));
   }
 }
 // Reuse a single transparent sand layer across frames.
 let beach;
 function sandLayer(){
   if(beach)return beach;
   beach=document.createElement('canvas');beach.width=960;beach.height=110;
   const ctx=beach.getContext('2d'),gradient=ctx.createLinearGradient(0,0,0,110);
   gradient.addColorStop(0,'#fffbe100');gradient.addColorStop(1,'#fffae7ca');
   ctx.fillStyle=gradient;ctx.fillRect(0,0,960,110);
   for(let i=0;i<1550;i++){
     ctx.fillStyle=i%3?'#fffde973':'#4b828c40';
     ctx.fillRect((i*193)%960,110-((i*i*17)%103),1+i%3,1);
   }
   return beach;
 }
 function draw(){
   const scale=canvas.width/960;
   g.setTransform(scale,0,0,scale,0,0);
   g.fillStyle='#075780';g.fillRect(0,0,960,540);
   const bg=cache.get('lagoon');
   if(bg?.naturalWidth)g.drawImage(bg,0,0,960,540);
   if(state.mirror)g.transform(-1,0,0,1,960,0);
   if(state.specimen){
     const key=state.specimen,img=cache.get(key);
     if(key==='AE23')g.drawImage(sandLayer(),0,430);
     else sprite('reef-rock',480,448,380);
     if(img?.naturalWidth){
       const w=Math.min(550,368*img.width/img.height);
       sprite(key,480,(key==='AE23'?500:448)-w*img.height/img.width/2,w);
     }
     return;
   }
   if(state.sand)g.drawImage(sandLayer(),0,430);
   if(!state.bareRock&&state.rank>=2)sprite('reef-rock',790,427,297);
   if(!state.bareRock&&state.rank>=3)sprite('coral',833,308,219);
   if(state.natural){
     const sun=g.createRadialGradient(310,0,12,310,0,535);
     sun.addColorStop(0,'#fffacf9e');sun.addColorStop(1,'#f9ffff00');
     g.fillStyle=sun;g.fillRect(0,0,960,540);
   }else if(state.rank>=5){
     g.save();g.globalCompositeOperation='screen';
     for(const x of [315,412,562]){
       const beam=g.createLinearGradient(x-53,0,x+53,0);
       beam.addColorStop(0,'#b6f9ff00');beam.addColorStop(.5,'#d3ffff34');beam.addColorStop(1,'#b6f9ff00');
       g.save();g.transform(1,0,-.43,1,140,0);g.fillStyle=beam;g.fillRect(x-54,0,108,540);g.restore();
     }
     g.restore();
   }
   const partner=host();
   if(partner&&cache.get(partner)?.naturalWidth){
     sprite(partner,158,431,partner==='AE25'?290:226);
     // Clip only the fish behind the near tentacles. No second host draw.
     g.save();g.beginPath();g.rect(0,0,960,540);
     g.moveTo(246,444);g.ellipse(151,444,95,56,0,0,2*PI);g.clip('evenodd');
     animals(time);
     g.restore();
   }else animals(time);
 }
 function restart(){
   clearInterval(timer);
   draw();
   if((!state.id&&!(soft(state.specimen)&&state.quality===0))||state.paused||state.quality===2||motion.matches||document.hidden)return;
   previous=performance.now();
   timer=setInterval(()=>{
     const now=performance.now();time+=Math.min(150,now-previous)/1000;previous=now;draw();
   },state.quality===1?100:50);
 }
 function apply(next){
   if(screen&&(next.id!==state.id||next.host!==state.host||next.paused||next.rank<4||next.mirror!==state.mirror))window.observedScene=null;
   if(next.id!==state.id)meal=-Infinity;
   if(next.meal&&next.meal!==state.meal)meal=time;
   state=next;
   const w=state.quality===1?960:1440;
   if(canvas.width!==w){canvas.width=w;canvas.height=w*9/16}
   keys().forEach(preload);
   canvas.dataset.bareRock=String(!!state.bareRock);
   canvas.dataset.layout=[state.mirror,state.sand,state.natural].map(Boolean).join(',');
   canvas.dataset.stage=state.young?'young':'adult';
   canvas.dataset.specimen=state.specimen||'';
   canvas.dataset.host=host()||'';
   canvas.setAttribute('aria-label',Reef.life[state.specimen]?.[0]||Reef.entries[state.id]?.name||'サンゴ礁');
   restart();
 }
 document.addEventListener('visibilitychange',restart);
 motion.addEventListener('change',restart);
 if(screen){window.applyTank=apply;apply(state);return}
 for(const [key,[name]] of Object.entries(Reef.life))el('specimen').add(new Option(name,key));
 if(Object.hasOwn(Reef.life,params.get('specimen')))el('specimen').value=params.get('specimen');
 if(['AE25','AE26','none'].includes(params.get('host')))el('host').value=params.get('host');
 for(const [id,row] of Object.entries(Reef.entries))el('fish').add(new Option(row.name,id));
 if(Reef.ids.includes(params.get('fish')))el('fish').value=params.get('fish');
 el('rank').selectedIndex=/^[1-5]$/.test(params.get('rank'))?Number(params.get('rank'))-1:4;
 if(params.get('stage')==='young')el('stage').value='young';
 function note(scene){
   if(scene.specimen)return Reef.life[scene.specimen][1];
   if(scene.id==='AQ21'&&scene.host==='none')return '泳ぐとき、どのひれを使っているかな？';
   if(scene.id==='AQ21')return scene.rank>=4?'イソギンチャクの触手の間に入って、また出てくるところを探そう。':'白い帯はいくつ？　Lv.4からはイソギンチャクとの共生を観察できます。';
   return Reef.entries[scene.id].note;
 }
 const controls=['mirror','sand','natural'];
 for(const key of controls)el(key).checked=params.get(key)==='true';
 function choose(event){
   if(event?.target===el('fish'))el('specimen').value='';
   const specimen=el('specimen').value;
   el('rank').hidden=!!specimen;
   el('host').hidden=!!specimen||el('fish').value!=='AQ21'||el('rank').selectedIndex<3;
   for(const key of controls)el(key).disabled=!!specimen;
   if(specimen){
     const [name,hint,ref]=Reef.life[specimen];
     el('name').textContent=name;el('note').textContent=hint;
     el('status').textContent='';el('feed').hidden=el('stage').hidden=true;
     el('source').href=ref?'https://churaumi.okinawa/fishbook/'+ref+'/':'https://www.oist.jp/ja/image/heteractis-and-stichodactyla-giant-sea-anemones';
     apply({specimen,id:null,rank:5,quality:el('quality').selectedIndex,paused:false});
     return;
   }
   const id=el('fish').value,row=Reef.entries[id];
   el('stage').hidden=!Reef.grows(id);
   const young=Reef.grows(id)&&el('stage').value==='young';
   el('name').textContent=row.name+(young?'（若魚見本）':'');el('source').href=row.source;
   el('feed').hidden=id==='AQ30';el('status').textContent='';
   apply({id,young,host:el('host').value,bareRock:params.get("bareRock")==="true",...Object.fromEntries(controls.map(key=>[key,el(key).checked])),rank:el('rank').selectedIndex+1,quality:el('quality').selectedIndex,paused:false});el('note').textContent=note(state);
 }
 for(const id of ['specimen','host','fish','stage','rank','quality',...controls])el(id).onchange=choose;
 el('feed').onclick=()=>{meal=time;draw();el('status').textContent=motion.matches||state.quality===2?'静止・減動では餌は動きません。':'餌をあげました。'};
 el('save').onclick=async()=>{
   const scene=state;
   try{
     await Promise.all(keys().map(k=>preload(k).decode()));
     if(scene!==state)return;
     draw();
     const out=document.createElement('canvas');out.width=1440;out.height=1060;
     const pen=out.getContext('2d'),row=scene.specimen?{name:Reef.life[scene.specimen][0]}:Reef.entries[scene.id];
     pen.fillStyle='#eefafa';pen.fillRect(0,0,1440,1060);pen.drawImage(canvas,0,0,1440,810);
     pen.fillStyle='#123949';pen.font='bold 46px sans-serif';pen.fillText(el('name').textContent,52,885);
     pen.font='32px sans-serif';pen.fillText(note(scene),52,950,1330);
     pen.font='24px sans-serif';pen.fillText('QuietQuest　サンゴ礁 '+(scene.specimen?'単独展示':'Lv.'+scene.rank)+'　｜　気付いたこと　_________________________________________________',52,1020,1330);
     const a=document.createElement('a');a.download='QuietQuest-'+row.name+(scene.young?'-young':'')+'.png';
     a.href=URL.createObjectURL(await new Promise(resolve=>out.toBlob(resolve)));
     a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
   }catch{el('status').textContent='保存できませんでした。画像の読み込みを確認してください。'}
 };
 choose();
})();
