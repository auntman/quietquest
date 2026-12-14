'use strict';

// Illustration review only. The order and positions are unrelated to classroom draws.
const PARK_ART=[
 ['balloons',117,284,82,100],['carousel',267,285,145,108],
 ['tent',279,156,142,110],['popcorn',682,284,82,95],
 ['wheel',125,156,145,141],['coaster',513,157,157,119],
 ['theatre',679,155,145,113],['fountain',402,286,107,98],['castle',541,285,142,125]
];
const PARK_LIGHT={lake:'昼',sunset:'夕方',night:'夜'};
function parkState(count,trial=null){
 return {grade:trial?0:Number($('parkGrade').value),time:$('parkTime').value,count:trial?trial.seen.length:Math.min(9,count),visitors:$('parkVisitors').checked,effects:$('parkMotion').value!=='off',weather:parkWeather(count,$('parkWeather').value),eventMode:$('parkEvent').value,...(trial?{ids:trial.seen.slice(),trial:true,levels:parkTrialLevels(trial),amenities:{...trial.amenities},guestGroups:parkTrialGuests(trial)}:{})};
}
function parkPath(file,time){
 return 'assets/park/'+file+(time==='night'?'-night':'')+'.webp';
}
// Six facilities change silhouette. Moving rides keep their articulated layers.
const PARK_ADDITIONS={wheel:'hub',carousel:'ticket',coaster:'station'};
const PARK_GRAND_NAMES=['星とハートの風船屋','白馬の切符売り場','星の大テント','ポップコーンの大売店','太陽の飾り','翼の駅舎','竪琴の大劇場','イルカの噴水','時計塔のあるお城'];
function parkGrand(name){return 'grand/'+(PARK_ADDITIONS[name]||name)}
function parkBuilding(name,level){return level===3&&!PARK_ADDITIONS[name]?parkGrand(name):name}
// Decorative milestones only. Do not depend on draw order or time spent away.
function parkGardenStage(scene){
 const n=scene.ids?.length??scene.count;
 return n>=8?3:n>=5?2:n>=3?1:0
}
function parkGarden(root,scene){
 const stage=parkGardenStage(scene);
 if(!stage)return;
 const shift=scene.time==='lake'?0:12;
 const place=(kind,x,y,width,height)=>root.append(townLifeNode('image',{
  href:parkPath('life/'+kind,scene.time),class:'park-garden','data-part':kind,
  x:x-width/2,y:y+shift,width,height,preserveAspectRatio:'none'
 }));
 place('path',178,166,34,132);
 if(stage>=2){
  place('path',616,166,30,132);
  for(const x of [104,266,500,685])place('hedge',x,186,66,24);
 }
 if(stage>=3)for(const x of [178,616])place('arch',x,186,57,53)
}
// Each group has its own stretch of path. Offsets leave room at shared stops.
const PARK_WALKS=[
 ['wheel',134,'tent',252],['tent',308,'coaster',479],['coaster',547,'theatre',678],
 ['balloons',123,'carousel',247],['fountain',402,'castle',509],['castle',572,'popcorn',678]
];
function parkVisit(guest,i,x,selected){
 const [from,left,to,right]=PARK_WALKS[i];
 const built=name=>selected.some(item=>item[0]===name);
 const start=built(from),end=built(to);
 guest.setAttribute('data-park-route',i);
 if(!start&&!end)return;
 const a=start?left:right-34,b=end?right:left+34;
 guest.setAttribute('data-stop',end&&i>=2&&i!==4?to:start?from:to);
 if(start&&end)guest.setAttribute('data-trip',from+'-'+to);
 // Use viewport coordinates so the same matrix works in standalone PNG exports.
 guest.setAttribute('style','--left:'+(a-x)+'px;--right:'+(b-x)+'px;--mirror:'+2*x+'px;--pace:'+Math.max(16,Math.round((b-a)/4))+'s');
}
// A shared pair of paths keeps contact shadows inexpensive on school displays.
function parkGround(root,selected,time,lights){
 const night=time==='night',sunset=time==='sunset';
 const ellipse=(x,y,rx,ry)=>'M'+(x-rx)+' '+y+'a'+rx+' '+ry+' 0 1 0 '+2*rx+' 0a'+rx+' '+ry+' 0 1 0 '+(-2*rx)+' 0Z';
 const layer=(d,fill,opacity)=>root.append(townLifeNode('path',{class:'park-ground',d,fill,opacity}));
 if(selected.length)for(const soft of [true,false]){
  const d=selected.map(([name,x,y,w])=>{
   const bottom=y+(time==='lake'?0:y>180?7:14);
   const width=Math.round(w*(soft?.46:.35));
   return ellipse(x+(soft?(sunset?9:3):0),bottom-2,width,soft?8:4);
  }).join('');
  layer(d,night?'#061f37':'#244219',soft?.14:.21);
 }
 if(night&&lights){
  for(const r of [16,10,5])layer(lights.map(([x,y])=>ellipse(x,y-33,r,r)).join(''),'#ffe294',r===5?.26:.095);
 }
}
function parkPicture(scene){
 const root=townLifeNode('svg',{class:'scenery park-scenery',viewBox:'0 0 800 350',preserveAspectRatio:'none','aria-hidden':'true'});
 const art=(file,x,y,width,height,kind)=>{
  const image=townLifeNode('image',{href:parkPath(file,(kind==='ride'||kind==='addition')?scene.time:'lake'),x:x-width/2,y:y-height,width,height,
   preserveAspectRatio:kind==='sky'?'none':'xMidYMax meet',class:'park-'+kind});
  root.append(image);return image;
 };
 const {count,time,visitors}=scene,selected=Array.isArray(scene.ids)?PARK_ART.filter((_,i)=>scene.ids.includes('park-'+i)):PARK_ART.slice(0,count);
 const nightPath=time!=='lake';
 art(time,400,350,800,350,'sky');
 const event=parkEventFor(scene);if(event==='fireworks')root.append(parkEventShape(event,time));
 const effects=scene.effects?parkEffectPlan(scene):[];
 const lights=(scene.trial?scene.amenities?.lights:scene.grade===3&&count>=6)?
  [[52,185],[360,185],[745,185],[55,305],[340,305],[745,305]]:null;
 parkGarden(root,scene);
 parkGround(root,selected,time,lights);
 if(scene.trial?scene.amenities?.bench:count>=2)art('bench',389,157,57,37,'prop');
 if(scene.trial?scene.amenities?.rest:count>=4)art('icecream',598,153,49,56,'prop');
 if(lights){
  for(const [x,y] of lights)
   art(time==='night'?'decor/lamp-night':'decor/lamp',x,y,16,43,'lamp');
 }
 if(scene.trial?scene.amenities?.bench:scene.grade>=2&&count>=2)
  art('decor/sign',438,157,22,34,'sign');
 const people=[
  ['family',183,176,48,42],['lady',332,176,31,38],['worker',584,177,29,39],
  ['couple',195,307,53,48],['child',478,307,38,37],['rider',621,310,47,46]
 ];
 for(const row of [0,1]){
  for(const item of selected){
   if(Number(item[2]>180)===row){
    const [name,x,y,w,h]=item;
    const bottom=y+(nightPath?(row?7:14):0),index=PARK_ART.indexOf(item);
    const level=scene.trial?scene.levels?.['park-'+index]:scene.grade;
    const file=parkBuilding(name,level);
    const ride=art(file,x,bottom,w,name==='castle'&&level===3?116:h,'ride');
    const effect=effects.find(e=>e.name===name);
    if(['wheel','coaster','carousel'].includes(effect?.kind))ride.setAttribute('visibility','hidden');
    const motion=effect&&parkEffectShape(effect,time,level,visitors?Math.min(3,parkVisibleGuests(scene)):0,!!scene.wheelBoarding,!!scene.ponyBoarding);
    if(motion&&name!=='coaster')root.append(motion);
    if(level===3&&PARK_ADDITIONS[name]){
     // In the static illustration the original coaster has a different track.
     if(name==='carousel'||(!effect&&name==='coaster')){
      const ticket=name==='carousel';
      art(parkGrand(name),x+(ticket?-57:-45),bottom-4,ticket?25:46,ticket?44:30,'addition');
     }else if(name==='wheel'){
      art(parkGrand(name),x,bottom-(time==='night'?83:82)+14,28,28,'addition');
     }
    }
    if(level>=2)art('decor/bed'+index%3,x-35,bottom+4,31,19,'bed');
    if(level>=3)art('decor/'+index,x+(name==='coaster'?55:35),bottom+4,29,36,'ornament');
    if(motion&&name==='coaster')root.append(motion);

   }
  }
  if(visitors)for(const [i,item] of people.entries()){
   if(i<parkVisibleGuests(scene)&&Math.floor(i/3)===row){
    const [name,x,y,w,h]=item;
    const guest=art(name,x,y+(nightPath?(row?6:14):0),w,h,'guest');
    if(scene.effects){
     parkVisit(guest,i,x,selected);
    }
   }
  }
 }
 if(time==='sunset')root.append(townLifeNode('rect',{width:800,height:350,fill:'#ee7323',opacity:.09}));
 if(event==='parade'||event==='illumination')root.append(parkEventShape(event,time));
 const weather=parkWeatherShape(scene.weather,time);if(weather)root.append(weather);
 if(scene.trial)for(const [i,item] of PARK_ART.entries()){
  const lv=scene.levels?.['park-'+i]||0;if(!lv)continue;
  const [,x,y]=item,yy=y+(nightPath?(y>180?7:14):0)+5;
  root.append(townLifeNode('rect',{class:'park-level-bg',x:x-19,y:yy-10,width:38,height:14,rx:4,fill:lv===3?'#a88048':'#355e56',opacity:.94}));
  const label=townLifeNode('text',{class:'park-level',x,y:yy,'text-anchor':'middle','font-family':'sans-serif','font-weight':'bold','font-size':10,fill:'#fff','data-id':'park-'+i,'data-level':lv});label.textContent='Lv.'+lv;root.append(label);
 }
 return root;
}
function bindParkPreview(render,show){
 for(const id of ['parkVisitors','parkGrade','parkStyle','parkMotion','parkWeather','parkEvent'])$(id).onchange=render;
 $('parkShow').onclick=()=>show(Number($('parkCount').value));
 $('parkCount').onchange=$('parkShow').onclick;
 $('parkSave').onclick=()=>saveParkScene($('demoPreview').querySelector('.park-scenery'),$('parkSave'),$('parkSaveStatus'));
 const select=$('parkDetail');
 for(const item of items('park'))select.add(new Option(item.name,item.id));
 select.onchange=()=>{
  const index=select.selectedIndex;
  const pic=$('parkDetailImage');
  pic.src=parkPath(PARK_ART[index][0],$('parkTime').value);
  pic.alt=select.selectedOptions[0].text;
  const name=PARK_ART[index][0],upgrade=$('parkGrandImage');
  upgrade.src=parkPath(parkGrand(name),$('parkTime').value);
  upgrade.alt=PARK_GRAND_NAMES[index];
  $('parkGrandCaption').textContent=(PARK_ADDITIONS[name]?'Lv.3 の追加部分　':'Lv.3　')+upgrade.alt;
  $('parkSamples').dataset.night=String($('parkTime').value==='night');
 };
 $('parkTime').onchange=()=>{if($('parkInspect').open)select.onchange();render()};
 $('parkInspect').ontoggle=()=>{if($('parkInspect').open)select.onchange()};
}

// Provisional teacher-review model. Deliberately isolated from classroom
// worlds, catalogs, profiles and all persistent storage.
const PARK_TRIAL_UNLOCKS=Object.freeze([0,0,0,4,4,8,12,16,24]);
function parkTrialWorld(){return {total:0,seen:[],counts:{},amenities:{}}}
function parkTrialCandidates(total){return PARK_TRIAL_UNLOCKS.flatMap((n,i)=>total>=n?[i]:[])}
function parkTrialDraw(w,weights,rng=Math.random){
 return habitatDraw({species:parkTrialCandidates(w.total)},items('park'),weights,rng,w.seen)
}
function parkTrialAward(w,weights,rng=Math.random,mode='auto',rescue='off',threshold=20,manual=false,chosen=null){
 const plan=parkTrialRescuePlan(w,weights,rescue,threshold),item=chosen?items('park').find(a=>a.id===chosen):manual?parkTrialDraw(w,weights,rng):parkTrialRescueDraw(w,weights,rng,plan),fresh=!w.seen.includes(item.id),before=parkTrialLevel(w,item.id);
 if(!manual)parkTrialRescueRecord(w,plan,item.id);
 if(fresh)w.seen.push(item.id);
 w.total++;w.counts[item.id]=(w.counts[item.id]||0)+1;
 const visits=w.visits??={},stamp=w.titles?new Date().toISOString():new Date().toLocaleString("ja-JP");
 const previous=visits[item.id];
 visits[item.id]={first:visits[item.id]?.first||stamp,last:stamp};
 if(w.titles){
  const visit=visits[item.id];
  visit.auto=(previous?.auto||0)+Number(!manual);
  visit.manual=(previous?.manual||0)+Number(manual);
 }
 const level=parkTrialLevel(w,item.id),improved=!fresh&&level>before;
 const amenity=mode==='auto'?PARK_TRIAL_AMENITIES.find(a=>parkTrialCanImprove(w,a.id)):null;
 const developed=amenity?parkTrialImprove(w,amenity.id):'';
 return {item,fresh,level,improved,developed}
}
function parkTrialStatus(w){
 const next=PARK_TRIAL_UNLOCKS.find(n=>n>w.total);
 const available=parkTrialCandidates(w.total).length;
 return '建設試行：発見 '+w.seen.length+'/9枠 ／ 獲得 '+w.total+'回 ／ 解放 '+available+'/9枠'+(next===undefined?' ／ 全枠解放':' ／ 次の解放まで '+(next-w.total)+'回')
}
function parkTrialDetail(w){
 return items('park').map((a,i)=>a.name+'：'+(w.seen.includes(a.id)?'Lv.'+parkTrialLevel(w,a.id)+'（獲得 '+w.counts[a.id]+'回）':w.total>=PARK_TRIAL_UNLOCKS[i]?'解放済・未発見':'あと '+(PARK_TRIAL_UNLOCKS[i]-w.total)+'回')).join(' ／ ')
}

const PARK_TRIAL_AMENITIES=Object.freeze([
 {id:'bench',name:'ベンチ・休憩所',unlock:4,cost:4},
 {id:'rest',name:'アイス屋台',unlock:8,cost:6},
 {id:'lights',name:'園内灯',unlock:12,cost:8}
]);
function parkTrialLevel(w,id){
 if(!w.seen.includes(id))return 0;
 const n=w.counts[id]||0;return n>=6?3:n>=3?2:1
}
function parkTrialLevels(w){return Object.fromEntries(items('park').map(a=>[a.id,parkTrialLevel(w,a.id)]))}
function parkTrialPoints(w){return w.total-PARK_TRIAL_AMENITIES.reduce((sum,a)=>sum+(w.amenities?.[a.id]?a.cost:0),0)}
function parkTrialCanImprove(w,id){
 const a=PARK_TRIAL_AMENITIES.find(x=>x.id===id);return !!a&&!w.amenities?.[id]&&w.total>=a.unlock&&parkTrialPoints(w)>=a.cost
}
function parkTrialImprove(w,id){
 if(!parkTrialCanImprove(w,id))return '';
 const a=PARK_TRIAL_AMENITIES.find(x=>x.id===id);(w.amenities??={})[id]=true;return a.name+'を整備'
}
function parkTrialGuests(w){
 if(!w.seen.length)return 0;
 const levels=Object.values(parkTrialLevels(w)),upgrades=levels.reduce((n,l)=>n+Math.max(0,l-1),0),amenities=PARK_TRIAL_AMENITIES.filter(a=>w.amenities?.[a.id]).length;
 return Math.min(6,Math.ceil((w.seen.length+upgrades*.5+amenities)/2))
}
function parkTrialEconomyText(w){
 const upgraded=w.seen.filter(id=>parkTrialLevel(w,id)===3).length;
 return '整備ポイント '+parkTrialPoints(w)+' ／ Lv.3 '+upgraded+'/9枠 ／ 来園者の見本 '+parkTrialGuests(w)+'/6組（人数ではありません）'
}
function parkTrialAmenityText(w){return PARK_TRIAL_AMENITIES.map(a=>a.name+'：'+(w.amenities?.[a.id]?'整備済':w.total<a.unlock?'あと '+(a.unlock-w.total)+'回で解放':'必要 '+a.cost+'ポイント')).join(' ／ ')}

// Appearance and motion never affect the trial or classroom draw.
function parkEffectPlan(scene){
 const indices=Array.isArray(scene.ids)?PARK_ART.flatMap((_,i)=>scene.ids.includes('park-'+i)?[i]:[]):PARK_ART.slice(0,Math.max(0,Math.min(9,scene.count))).map((_,i)=>i);
 const types={1:'carousel',4:'wheel',5:'coaster',7:'fountain'};
 return indices.filter(i=>types[i]).map(i=>{
  const [name,x,y,w,h]=PARK_ART[i],bottom=y+(scene.time==='lake'?0:y>180?7:14);
  return {id:'park-'+i,name,kind:types[i],x,y:bottom,w,h};
 })
}
// Fixed supports and twelve hinged cabins share the same watercolor texture.
// Coordinates below refer to the original daytime and nighttime sprite sheets.
let parkWheelSerial=0;
function parkWheel(group,night,boarding=false,riders=0){
 const ride=boarding&&riders>0;if(ride)group.setAttribute('data-wheel-boarding','yes');
 const node=townLifeNode,key='park-wheel-'+(++parkWheelSerial);
 const [width,height,x,y,r,hub]=night?[319,335,160,137,137,30]:[363,383,184,159,150,34];
 const cabins=night?[[160,6],[96,24],[223,24]]:[[185,6],[109,27],[260,27]];
 const scale=141/height;
 const assembly=node('g',{transform:'translate(0 '+((y-height)*scale)+') scale('+scale+')'});
 const defs=node('defs',{});
 defs.append(node('image',{id:key,href:parkPath('wheel',night?'night':'lake'),width,height}));
 const clip=(id,d)=>{
  const mask=node('clipPath',{id:key+id});
  mask.append(node('path',{d}));defs.append(mask);
 };
 const stand=night?'M139 152L75 307L70 309L70 319L61 320L61 333H125V316L116 310L157 158H164L203 307L196 318L197 332H262V320L251 315L246 306L181 150Z':
  'M164 177L88 353L78 355L78 366L63 373V382H135V369L124 364L123 354L180 185H189L240 352L230 367V380H299V365L289 357L279 352L204 174Z';
 clip('-stand',stand);
 const center=node('clipPath',{id:key+'-center'});center.append(node('circle',{cx:x,cy:y,r:hub}));defs.append(center);
 const body='M-5 0Q0 -9 5 0L5 5Q20 9 25 17L23 20V37Q21 54 0 55Q-21 54 -23 37V20L-25 17Q-20 9 -5 5Z';
 cabins.forEach(([cx,cy],i)=>{
  const mask=node('clipPath',{id:key+'-pod'+i});
  mask.append(node('path',{d:body,transform:'translate('+cx+' '+cy+')'}));
  defs.append(mask);
 });
 const texture=(a,b,id)=>node('use',{href:'#'+key,x:-a,y:-b,'clip-path':'url(#'+key+id+')'});
 const rotor=node('g',{class:'park-rotor'});
 const stroke=night?'#d86b13':'#cc8847',gold=night?'#ffbd39':'#f9d18a';
 let lines='';
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6;
  lines+='M0 0L'+r*Math.sin(angle)+' '+(-r*Math.cos(angle));
 }
 for(const radius of [r,r*.66])lines+='M'+radius+' 0a'+radius+' '+radius+' 0 1 1 -'+(2*radius)+' 0a'+radius+' '+radius+' 0 1 1 '+(2*radius)+' 0';
 for(const [color,size] of [[stroke,9],[gold,6],[night?'#fff8ad':'#fff4de',3]]){
  rotor.append(node('path',{d:lines,fill:'none',stroke:color,'stroke-width':size,'stroke-dasharray':size===3?'3 7':'none','stroke-linecap':'round'}));
 }
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,[a,b]=cabins[i%3];
  const hinge=node('g',{transform:'translate('+(r*Math.sin(angle))+' '+(-r*Math.cos(angle))+')'});
  const pod=node('g',{class:'park-cabin'});
  pod.append(texture(a,b,'-pod'+(i%3)));
  if(ride&&i===6)pod.append(node('image',{class:'park-wheel-seat',href:parkPath('life/seat0','lake'),x:-11,y:19,width:22,height:26,preserveAspectRatio:'xMidYMax meet',opacity:1}));
  hinge.append(pod);rotor.append(hinge);
 }
 assembly.append(defs,rotor,texture(x,y,'-stand'),texture(x,y,'-center'));
 group.append(assembly);
 if(ride)group.append(node('image',{class:'park-wheel-platform',href:parkPath('life/walk0','lake'),x:-6,y:-23,width:12,height:16,preserveAspectRatio:'xMidYMax meet',opacity:0}));
}
// Project a closed track into the local SVG coordinates. The rail and cars
// use the same sampled curve. Space car centers by distance along the track.
function parkRailGeometry(){
 const N=360,points=[];
 let length=0;
 const sample=t=>{
  const z=Math.sin(t),hill=Math.max(0,-z);
  const h=hill*hill*(30+22*Math.sin(t*3+2.4))+5*Math.pow(Math.max(0,z),2)*Math.sin(4*t);
  const x=-63*Math.cos(t);
  // Flatten the platform and blend back into both approaches.
  const u=z>0?Math.min(1,Math.max(0,(Math.abs(x)-21)/32)):1;
  return {x,y:-17+(-15+15*z-h)*u*u*(3-2*u),z,h};
 };
 for(let i=0;i<=N;i++){
  const p=sample(2*Math.PI*i/N),a=points[i-1];
  if(a)length+=Math.hypot(p.x-a.x,38*(p.z-a.z),p.h-a.h);
  points.push({...p,s:length});
 }
 const at=distance=>{
  const d=(distance%length+length)%length;
  let lo=0,hi=N;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(points[mid].s<=d)lo=mid;else hi=mid}
  const a=points[lo],b=points[hi],f=(d-a.s)/(b.s-a.s);
  return sample(2*Math.PI*(lo+f)/N);
 };
 const round=v=>Number(v.toFixed(3));
 const pose=d=>{
  const p=at(d),a=at(d-2),b=at(d+2),dx=b.x-a.x;
  const slope=(b.y-a.y)/4,tilt=Math.atan2(slope,Math.abs(dx/4));
  const size=1.04+.04*p.z,side=dx<0?-1:1;
  const angle=round(tilt*side*180/Math.PI);
  const sx=round(size*side*Math.max(.55,Math.hypot(dx/4,slope)));
  return [round(p.x),round(p.y),angle,sx,round(size)];
 };
 let rail='',legs='',braces='',bases='';
 for(let i=0;i<=N;i+=3){
  const {x,y,z}=points[i],base=-8+6*z;
  rail+=(i?'L':'M')+round(x)+' '+round(y);
  if(i%24===0&&i<N){
   legs+='M'+round(x)+' '+round(y)+'V'+round(base);
   bases+='M'+round(x-2.6)+' '+round(base)+'h5.2';
   const next=points[(i+24)%N];
   braces+='M'+round(x)+' '+round(base)+'L'+round(next.x)+' '+round(next.y);
  }
 }
 // Slower lift on the return climb, faster descent, gentle stop at the station.
 const start=points[90].s+17,frames=[];
 let clock=0;
 for(let i=0;i<=180;i++){
  const d=start+length*i/180;
  if(i)clock+=1/(1.24-.012*at(d).h-.29*Math.max(0,at(d).z));
  frames.push({d,clock});
 }
 const poses=[],rules=[];
 for(let car=0;car<3;car++){
  const name='qqRail'+car;
  let lastSide=0,lastTransform='';
  const keys=frames.map(({d,clock:t},i)=>{
   const [x,y,angle,sx,sy]=pose(d-car*17);
   if(i===0)poses.push('translate('+x+' '+y+') rotate('+angle+') scale('+sx+' '+sy+')');
   // At a turn, swap sides without interpolating through a zero-width car.
   // Reserve the final 22% of the cycle for the platform stop.
   const u=t/clock,pct=round(78*(u+.06*Math.sin(2*Math.PI*u))),side=Math.sign(sx);
   const hold=lastSide&&side!==lastSide?round(pct-.001)+'%'+lastTransform:'';
   lastSide=side;
   lastTransform='{transform:translate('+x+'px,'+y+'px) rotate('+angle+'deg) scale('+sx+','+sy+')}';
   return hold+pct+'%'+lastTransform;
  });
  keys.push('100%'+lastTransform);
  rules.push('@keyframes '+name+'{'+keys.join('')+'}.park-scenery .park-car-'+car+'{animation-name:'+name+'}');
 }
 return {rail,legs,braces,bases,poses,css:'@media (prefers-reduced-motion:no-preference){'+rules.join('')+'}'};
}
let parkTrackCache;
function parkTrain(group,night,level,riders){
 const node=townLifeNode,track=parkTrackCache??=parkRailGeometry();
 if(typeof document!=='undefined'&&document.head&&!document.getElementById('parkRailKeys')){
  const style=document.createElement('style');
  style.id='parkRailKeys';style.textContent=track.css;document.head.append(style);
 }
 const stroke=(d,color,width,dash='none')=>group.append(node('path',{d,fill:'none',stroke:color,'stroke-width':width,'stroke-dasharray':dash,'stroke-linecap':'round','stroke-linejoin':'round'}));
 stroke(track.braces,night?'#274558':'#38736b',1.6);
 stroke(track.legs,night?'#132e43':'#265d58',4);
 stroke(track.legs,night?'#5ab0a3':'#7ec7a7',1.5);
 stroke(track.bases,'#b98f50',3);
 stroke(track.rail,night?'#682239':'#892d24',6);
 stroke(track.rail,'#ec5031',4);
 stroke(track.rail,night?'#fff7a4':'#ffd785',1.9,'1 3');
 const file=name=>parkPath('train/'+name,night?'night':'lake');
 group.append(node('image',level===3?
  {href:parkPath(parkGrand('coaster'),night?'night':'lake'),x:-30,y:-56,width:60,height:38,class:'park-addition'}:
  {href:file('station'),x:-23,y:-57,width:46,height:39}));
 for(const i of [2,1,0]){
  const car=node('g',{class:'park-car park-car-'+i,transform:track.poses[i]});
  car.append(node('path',{d:'M'+(i===2?-6:-10)+' -4H'+(i===0?6:10),stroke:'#774827','stroke-width':1.6,'stroke-linecap':'round'}));
  car.append(node('image',{href:file(i?'car':'engine'),x:-8,y:-15.5,width:16,height:14,preserveAspectRatio:'xMidYMax meet'}));
  if(i<riders)car.append(node('image',{class:'park-passenger',href:parkPath('life/seat'+i,'lake'),x:-4,y:-21,width:9,height:11,preserveAspectRatio:'xMidYMax meet'}));
  group.append(car);
 }
 // Each pair of walks shares the clock of the rail, even after pause.
 for(let i=0;i<riders;i++){
  group.append(node('image',{class:'park-platform',href:parkPath('life/walk'+i,'lake'),x:10-17*i,y:-29,width:14,height:18,opacity:0}));
 }
}

function parkStill(scene){
 const still=scene.cloneNode(true);
 still.setAttribute('data-moving','no');
 const live=scene.querySelector('.park-rotor');
 if(live){
  const matrix=getComputedStyle(live).transform;
  if(matrix!=='none'){
   still.querySelector('.park-rotor').setAttribute('transform',matrix);
   const inverse=new DOMMatrix(matrix).inverse().toString();
   for(const cabin of still.querySelectorAll('.park-cabin'))cabin.setAttribute('transform',inverse);
  }
 }
 const moving='.park-car,.park-pony,.park-guest,.park-platform,.park-passenger,.park-wheel-platform,.park-wheel-seat,.park-pony-walk,.park-mounted,.park-empty,.park-parade,.park-event-glow,.park-firework,.park-weather-marks,.park-effect-water';
 const frozen=still.querySelectorAll(moving);
 scene.querySelectorAll(moving).forEach((item,i)=>{
  const style=getComputedStyle(item),pose=style.transform;
  if(item.matches('.park-platform,.park-passenger,.park-wheel-platform,.park-wheel-seat,.park-pony-walk,.park-mounted,.park-empty,.park-firework,.park-event-glow,.park-effect-water'))frozen[i].setAttribute('opacity',style.opacity);
  if(pose!=='none')frozen[i].setAttribute('transform',pose);
 });
 // Skip hidden reference art when encoding the moving versions.
 for(const image of still.querySelectorAll('image[visibility="hidden"]'))image.remove();
 return still;
}

// Each lane takes half a turn. Matching pairs meet at the ends of the deck.
function parkCarousel(group,night,level,riders,boarding){
 if(boarding)group.setAttribute('data-pony-stop','yes');
 const node=townLifeNode;
 const slice=(x,y,width,height)=>{
  const frame=node('svg',{x,y,width,height,viewBox:[x,y,width,height].join(' '),overflow:'hidden'});
  frame.append(node('image',{href:parkPath('carousel',night?'night':'lake'),x:-54,y:-108,width:108,height:108}));
  group.append(frame);
 };
 const lane=rear=>{
  const row=node('g',{transform:rear?'scale(-1 1)':'scale(1)',opacity:rear ? .74 : 1});
  for(let i=0;i<3;i++){
   const mounted=i<riders;
   const pony=node('g',{transform:'translate('+([-37,-10,28][i])+' '+(rear?-2:1)+') scale('+(i===1?1:.68)+' 1)',class:'park-pony','data-lane':rear?'back':'front','data-slot':i});
   pony.append(node('path',{d:'M0 -56V-15',stroke:night?'#e19339':'#b57030','stroke-width':1.6}));
   pony.append(node('image',{class:boarding&&mounted&&!rear?'park-mounted':'park-horse',href:parkPath('pony/'+(i+(mounted?3:0)),'lake'),x:-14,y:mounted?-48:-44,width:28,height:mounted?28:24,preserveAspectRatio:'xMidYMax meet'}));
   if(boarding&&mounted&&!rear){
    pony.append(node('image',{class:'park-empty',href:parkPath('pony/'+i,'lake'),x:-14,y:-44,width:28,height:24,opacity:0,preserveAspectRatio:'xMidYMax meet'}));
   }
   row.append(pony);
  }
  group.append(row);
 };
 slice(-54,-18,108,18);
 lane(true);
 slice(-10,-56,20,41);
 lane(false);
 slice(-54,-108,108,53);
 if(boarding)for(let i=0;i<riders;i++){
  group.append(node('image',{class:'park-pony-walk',href:parkPath('pony/walk'+i,'lake'),x:-41+31*i,y:-24,width:19,height:26,opacity:0}));
 }
 if(level>=2){
  group.append(node('path',{d:'M-45 -56Q-23 -47 0 -56Q23 -47 45 -56',stroke:'#b56123','stroke-width':2,fill:'none'}));
  group.append(node('path',{d:'M-45 -56Q-23 -47 0 -56Q23 -47 45 -56',stroke:'#fff6ae','stroke-width':2,'stroke-dasharray':'.5 4','stroke-linecap':'round',fill:'none'}));
 }
 if(level>=3){
  for(const side of [-1,1]){
   const flag=node('g',{transform:'scale('+side+' 1)'});
   flag.append(node('path',{d:'M34 -72V-94',stroke:'#aa6b25','stroke-width':1.5}));
   flag.append(node('path',{d:'M34 -93Q40 -97 51 -92L46 -89L51 -85Q43 -88 34 -85Z',fill:side===1?'#bc2946':'#117e83',stroke:'#ffcc60','stroke-width':1}));
   group.append(flag);
  }
 }
}

function parkEffectShape(e,time,level,riders,wheelBoarding=false,ponyBoarding=false){
 const night=time==='night';
 const g=townLifeNode('g',{class:'park-effect','data-kind':e.kind,transform:'translate('+e.x+' '+e.y+')','aria-hidden':'true'});
 const N=(tag,attrs)=>townLifeNode(tag,attrs);
 if(e.kind==='wheel'){
  parkWheel(g,night,wheelBoarding,riders)
 }else if(e.kind==='coaster'){
  parkTrain(g,night,level,riders)
 }else if(e.kind==='carousel'){
  parkCarousel(g,night,level,riders,ponyBoarding&&riders>0);
 }else if(e.kind==='fountain'){
  const anchor=N('g',{transform:'translate(0 -16)'}),water=N('g',{class:'park-effect-water'});
  for(let i=0;i<5;i++)water.append(N('ellipse',{cx:(i-2)*5,cy:-6-Math.max(0,2-Math.abs(i-2))*3,rx:1.6,ry:2.3,fill:night?'#c8e8ed':'#e9f8f5',stroke:'#9bbfc0','stroke-width':.35}));
  anchor.append(water);g.append(anchor)
 }
 return g
}
function parkMotionAllowed(s){
 return !!s.parkPreview&&(s.parkPreview.effects||s.parkPreview.weather==='rain'||s.parkPreview.weather==='snow'||parkEventFor(s.parkPreview)!=='off')&&s.theme==='park'&&!s.off&&s.parkMotion==='natural'&&!s.parkPaused&&!s.message?.pause&&!['準備中','一時停止','終了','デモ停止'].includes(s.status);
}
function updateParkMotion(world,s){
 const scene=world.querySelector('.park-scenery');
 if(scene)scene.setAttribute('data-moving',parkMotionAllowed(s)?'yes':'no')
}
function parkEffectStatus(scene){
 if(!scene.effects)return '稼働演出：OFF';
 const labels={wheel:'観覧車と12台のゴンドラ',carousel:'木馬6頭のメリーゴーラウンド',coaster:'3両のコースター',fountain:'噴水の水滴'};
 const names=parkEffectPlan(scene).map(e=>labels[e.kind]);
 return '稼働演出：'+(names.join('・')||'対象施設が建設されると表示')+(scene.visitors?' ／ 来園者の回遊':' ／ 来園者非表示')
}

const PARK_WEATHERS=Object.freeze({sun:'晴れ',cloud:'曇り',rain:'雨',snow:'雪',off:'天候演出なし'});
const PARK_EVENTS=Object.freeze({off:'なし',illumination:'イルミネーション',parade:'パレード',fireworks:'花火'});
function parkWeather(total,setting='sun'){
 if(Object.hasOwn(PARK_WEATHERS,setting))return setting;
 if(setting!=='auto')return 'sun';
 return ['sun','cloud','sun','rain','sun','snow'][Math.floor(Math.max(0,Number(total)||0)/4)%6]
}
function parkVisibleGuests(scene){
 const n=Math.max(0,Math.min(6,scene.trial?(Number(scene.guestGroups)||0):Math.ceil(scene.count*6/9)));
 return ['rain','snow'].includes(scene.weather)?Math.ceil(n/2):n
}
function parkEventEligibility(scene){
 const count=Array.isArray(scene.ids)?scene.ids.length:Math.min(9,Math.max(0,Number(scene.count)||0));
 const clear=!['rain','snow'].includes(scene.weather),night=scene.time==='night',built=id=>Array.isArray(scene.ids)?scene.ids.includes('park-'+id):count>id;
 return {illumination:night&&count>=4&&(!scene.trial||!!scene.amenities?.lights),parade:clear&&!night&&count>=4,fireworks:clear&&night&&count>=6&&built(8)}
}
function parkEventFor(scene){
 const valid=parkEventEligibility(scene),mode=scene.eventMode||'off';
 if(mode==='auto')return ['fireworks','illumination','parade'].find(k=>valid[k])||'off';
 return Object.hasOwn(valid,mode)&&valid[mode]?mode:'off'
}
function parkEventHint(scene){
 const hints={fireworks:'晴れか曇りの夜・お城を含む6施設以上',parade:'晴れか曇りの昼か夕方・4施設以上',illumination:'夜・4施設以上'+(scene.trial?'・園内灯を整備':'')};
 return hints[scene.eventMode]?'（'+hints[scene.eventMode]+'）':'（開催条件未達）';
}
function parkEnvironmentText(scene){
 const event=parkEventFor(scene),eligible=parkEventEligibility(scene);
 const available=Object.keys(eligible).filter(k=>eligible[k]).map(k=>PARK_EVENTS[k]);
 return (PARK_WEATHERS[scene.weather]||'晴れ')+' ／ イベント：'+PARK_EVENTS[event]+(scene.eventMode&&scene.eventMode!=='off'&&event==='off'?parkEventHint(scene):'')+' ／ 開催可能：'+(available.join('・')||'なし')+' ／ 来園者表示 '+(scene.visitors?parkVisibleGuests(scene):0)+'組';
}
// Deterministic, bounded vector layers. No reward or save changes.
function parkWeatherShape(weather,time){
 if(!['cloud','rain','snow'].includes(weather))return null;
 const night=time==='night',N=townLifeNode,g=N('g',{class:'park-weather','data-weather':weather,'aria-hidden':'true'});
 g.append(N('rect',{width:800,height:350,fill:night?'#718399':'#a6b7c4',opacity:weather==='cloud'?.13:.19}));
 if(weather==='cloud')return g;
 const marks=N('g',{class:'park-weather-marks'});
 for(let i=0;i<36;i++){
  const x=(17+i*107)%800,y=(13+i*71)%350;
  if(weather==='rain')marks.append(N('path',{d:'M'+x+' '+y+'l-4 10',stroke:night?'#c6e1ee':'#d7e8ee','stroke-width':1.2,opacity:.68}));
  else marks.append(N('circle',{cx:x,cy:y,r:1.3+(i%3)*.65,fill:'#fffaf2',opacity:.82}))
 }
 g.append(marks);return g
}
function parkEventShape(event,time){
 const N=townLifeNode,g=N('g',{class:'park-event','data-event':event,'aria-hidden':'true'});
 const sprite=(file,x,y,size,cls,phase)=>N('image',{
  href:parkPath('events/'+file,'lake'),x:x-size/2,y:y-size/2,width:size,height:size,
  class:cls,'data-phase':phase,preserveAspectRatio:'xMidYMid meet'
 });
 if(event==='fireworks'){
  for(const [i,x,y,size] of [[0,215,40,66],[1,386,43,80],[2,562,39,68]]){
   g.append(sprite('burst'+i,x,y,size,'park-firework',i));
  }
 }else if(event==='illumination'){
  for(let i=0;i<21;i++){
   const x=25+i*37,y=325+Math.sin(i*.7)*3;
   if(i%5===0)g.append(sprite('float0',x,y,34,'park-event-glow',i%3));
   else g.append(N('circle',{class:'park-event-glow','data-phase':i%3,cx:x,cy:y,r:2.5,fill:['#ffe5aa','#f2c0cb','#c5e6e4'][i%3],opacity:.9}));
  }
 }else if(event==='parade'){
  const group=N('g',{class:'park-parade'});
  for(let i=0;i<3;i++){
   const x=249+i*129;
   group.append(sprite('float'+i,x,322,49,'park-float',i));
   group.append(sprite('march'+[2,1,0][i],x+60,325,39,'park-band',i));
  }
  g.append(group)
 }
 return g
}

// Optional, independent discovery and improvement rescue. No bonus rewards.
function parkTrialDistribution(w,weights){
 const pool=parkTrialCandidates(w.total).map(i=>items('park')[i]),kinds=[...new Set(pool.map(a=>a.rarity))],sum=kinds.reduce((n,k)=>n+weights[k],0),out=Object.fromEntries(pool.map(a=>[a.id,0]));
 function spread(list,p){const fresh=list.filter(a=>!w.seen.includes(a.id)),eligible=fresh.length?fresh:list;for(const a of eligible)out[a.id]=p/eligible.length}
 if(!sum)spread(pool,1);else for(const k of kinds)spread(pool.filter(a=>a.rarity===k),weights[k]/sum);
 return pool.map(a=>({...a,prob:out[a.id]}))
}
function parkTrialRescuePlan(w,weights,mode='off',threshold=20){
 const m=['off','fixed','ramp'].includes(mode)?mode:'off',raw=String(threshold??'').trim(),n=raw&&Number.isFinite(Number(raw))?Math.min(100,Math.max(5,Math.round(Number(raw)))):20;
 const base=parkTrialDistribution(w,weights),eligible=base.filter(a=>a.prob>0&&weights[a.rarity]>0),discovery=eligible.filter(a=>!w.seen.includes(a.id)),upgrade=eligible.filter(a=>w.seen.includes(a.id)&&parkTrialLevel(w,a.id)<3),counts=w.rescue||{discovery:0,upgrade:0};
 const chance=(pool,key)=>!pool.length||m==='off'?0:m==='fixed'?Number(counts[key]>=n):Math.min(1,counts[key]/n);
 const d=chance(discovery,'discovery'),u=chance(upgrade,'upgrade');
 const current=base.map(a=>({...a,prob:d*(discovery.some(x=>x.id===a.id)?1/discovery.length:0)+(1-d)*u*(upgrade.some(x=>x.id===a.id)?1/upgrade.length:0)+(1-d)*(1-u)*a.prob}));
 return {mode:m,threshold:n,counts,discovery,upgrade,d,u,current}
}
function parkTrialRescueDraw(w,weights,rng,plan){
 if(plan.mode!=='off')for(const [chance,pool] of [[plan.d,plan.discovery],[plan.u,plan.upgrade]])if(chance>0&&(chance===1||rng()<chance))return pool[Math.floor(rng()*pool.length)];
 return parkTrialDraw(w,weights,rng)
}
function parkTrialRescueRecord(w,plan,id){
 if(plan.mode==='off'){if(w.rescue)w.rescue={discovery:0,upgrade:0};return}
 w.rescue={discovery:!plan.discovery.length||plan.discovery.some(a=>a.id===id)?0:Math.min(100,plan.counts.discovery+1),upgrade:!plan.upgrade.length||plan.upgrade.some(a=>a.id===id)?0:Math.min(100,plan.counts.upgrade+1)}
}
function parkTrialMilestones(w){return {built:items('park').every(a=>w.seen.includes(a.id)),upgraded:items('park').every(a=>parkTrialLevel(w,a.id)===3),amenities:PARK_TRIAL_AMENITIES.every(a=>w.amenities?.[a.id])}}
function parkTrialGoal(w){
 const m=parkTrialMilestones(w);
 if(!m.built)return '次の目標：全9枠を建設しよう。';
 if(!m.amenities)return '次の目標：3設備を整備しよう。';
 if(!m.upgraded)return '次の目標：全9枠をLv.3にしよう。';
 return '全3目標達成！ 次の長期目標：累計獲得 '+((Math.floor(w.total/25)+1)*25)+'回。'
}
function parkTrialRescueText(plan){
 return plan.mode==='off'?'救済OFF（従来の抽選）':'未発見救済：'+plan.counts.discovery+'回／次回 '+Math.round(plan.d*100)+'%　改良救済：'+plan.counts.upgrade+'回／未発見救済が出なかった場合 '+Math.round(plan.u*100)+'%'
}
function parkTrialProbabilityText(plan){return '次回の実効抽選確率：'+plan.current.map(a=>a.name+' '+(a.prob*100).toFixed(2)+'%').join(' ／ ')}

async function saveParkScene(scene,button,status){
  if(!scene)return;

  button.disabled=true;status.textContent='画像を準備中…';
  try{
   const still=parkStill(scene);
   const image=await gardenSvgImage(still);
   if(!image)throw Error('画像を読み込めませんでした。');
   const canvas=el('canvas');canvas.width=1600;canvas.height=700;
   canvas.getContext('2d').drawImage(image,0,0,1600,700);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('PNGを作成できませんでした。');
   download('QuietQuest-park-preview.png',blob,'image/png');
   status.textContent='見本をPNGにしました。';
  }catch(e){status.textContent=e.message}
  finally{button.disabled=false}
 }
function bindParkTheater(snapshot){
 const dialog=$('parkTheater'),root=$('parkPanorama');
 const views={sky:'150 0 496 217',festival:'152 133 496 217',walk:'47 150 448 196',station:'369 55 288 126',garden:'26 152 320 140',castle:'324 145 464 203',shops:'479 161 320 140',stage:'158 0 432 189',carousel:'107 170 320 140',all:'0 0 800 350',wheel:'0 0 432 189',train:'338 0 432 189',plaza:'175 152 432 189'};
 const moment=$('parkMoment'),wheelMoment=$('parkWheelMoment'),wheelBoarding=$('parkLookBoarding');
 const ponyMoment=$('parkPonyMoment'),ponyBoarding=$('parkPonyBoarding');
 const focus=()=>{
  const place=$('parkFocus').value;
  root.firstChild.setAttribute('viewBox',views[place]);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('parkPonyWrap').hidden=place!=='carousel'||!root.querySelector('.park-pony')||reduced;
  $('parkPonyMomentWrap').hidden=place!=='carousel'||!root.querySelector('.park-mounted')||reduced;
  $('parkMomentWrap').hidden=place!=='station'||!root.querySelector('.park-passenger')||reduced;
  $('parkWheelBoardingWrap').hidden=place!=='wheel'||!root.querySelector('.park-rotor')||reduced;
  $('parkWheelMomentWrap').hidden=place!=='wheel'||!root.querySelector('.park-wheel-seat')||reduced;
 };
 moment.onchange=()=>{
  if(!moment.value)return;
  $('parkLookMotion').checked=false;
  root.firstChild.setAttribute('data-moving','no');
  root.querySelectorAll('.park-car,.park-platform,.park-passenger').forEach(node=>{
   for(const animation of node.getAnimations())animation.currentTime=Number(moment.value);
  });
 };
 ponyMoment.onchange=()=>{
  if(!ponyMoment.value)return;
  $('parkLookMotion').checked=false;root.firstChild.setAttribute('data-moving','no');
  for(const a of root.querySelector('[data-pony-stop]').getAnimations({subtree:true}))a.currentTime=Number(ponyMoment.value);
 };
 wheelMoment.onchange=()=>{
  if(!wheelMoment.value||!root.querySelector('.park-wheel-seat'))return;
  $('parkLookMotion').checked=false;root.firstChild.setAttribute('data-moving','no');
  root.querySelectorAll('.park-rotor,.park-cabin,.park-wheel-platform,.park-wheel-seat').forEach(node=>{
   for(const animation of node.getAnimations())animation.currentTime=Number(wheelMoment.value);
  });
 };
 $('parkFocus').onchange=focus;
 let scene;
 const paint=()=>{
  scene.time=$('parkLookTime').value;
  scene.eventMode=$('parkLookEvent').value;
  views.station=scene.time==='lake'?'369 55 288 126':'369 67 288 126';
  views.garden=scene.time==='lake'?'26 162 320 140':'26 174 320 140';
  views.carousel=scene.time==='lake'?'107 170 320 140':'107 177 320 140';
  scene.visitors=$('parkLookVisitors').checked;scene.wheelBoarding=wheelBoarding.checked;scene.ponyBoarding=ponyBoarding.checked;
  if(scene.lesson&&['light','off'].includes($('plQuality').value))scene.eventMode='off';
  if(!scene.trial)scene.grade=Number($('parkLookGrade').value);
  const svg=parkPicture(scene);
  svg.setAttribute('data-moving',$('parkLookMotion').checked?'yes':'no');
  moment.value=ponyMoment.value=wheelMoment.value='';root.replaceChildren(svg);focus();
  $('parkLookNote').textContent=parkEnvironmentText(scene)+' ／ '+['草原','石畳の小道','花の生け垣','バラのアーチ'][parkGardenStage(scene)]+'　／　観賞中は獲得が止まります。変更はこの画面だけに反映されます。';
 };
 $('parkLook').onclick=()=>{
  scene=snapshot();
  const requested=new URLSearchParams(location.search).get('focus');
  $('parkFocus').value=Object.hasOwn(views,requested)?requested:'all';
  $('parkLookTime').value=scene.time;
  $('parkLookEvent').value=scene.eventMode||'off';
  $('parkLookVisitors').checked=scene.visitors;
  ponyBoarding.checked=scene.lesson?scene.ponyBoarding:new URLSearchParams(location.search).get('boarding')==='carousel';
  wheelBoarding.checked=scene.lesson?scene.wheelBoarding:new URLSearchParams(location.search).get('boarding')==='wheel';
  $('parkLookGradeWrap').hidden=!!scene.trial;
  $('parkLookGrade').value=String(scene.grade||1);
  $('parkLookMotion').disabled=(scene.lesson?$('plQuality').value:$('parkMotion').value)!=='natural'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('parkLookMotion').checked=false;
  $('parkLookStatus').textContent='';
  paint();dialog.showModal();
 };
 $('parkLookEvent').onchange=$('parkLookTime').onchange=$('parkLookGrade').onchange=$('parkLookVisitors').onchange=ponyBoarding.onchange=wheelBoarding.onchange=paint;
 $('parkLookMotion').onchange=()=>{
  moment.value=ponyMoment.value=wheelMoment.value='';
  root.firstChild.setAttribute('data-moving',$('parkLookMotion').checked?'yes':'no');
 };
 $('parkLookSave').onclick=()=>saveParkScene(root.firstChild,$('parkLookSave'),$('parkLookStatus'));
 $('parkLookClose').onclick=()=>dialog.close();
 const project=active=>{
  dialog.dataset.landscape=active?'yes':'no';
  $('parkRestore').hidden=!active;
  if(dialog.open)$(active?'parkRestore':'parkProject').focus({preventScroll:true});
 };
 $('parkProject').onclick=()=>project(true);
 $('parkRestore').onclick=()=>project(false);
 dialog.onkeydown=e=>{
  if(e.key==="Escape"&&dialog.dataset.landscape==="yes"){e.preventDefault();project(false)}
 };
 dialog.oncancel=e=>{
  if(dialog.dataset.landscape==='yes'){e.preventDefault();project(false)}
 };
 dialog.onclose=()=>{project(false);root.replaceChildren();scene=null};
}
