'use strict';
const byId = id => document.getElementById(id);
let tank=null;
const params=new URLSearchParams(location.search);
const tropical=params.has('tropical');
const exhibits={pristella:'プリステラ',honey:'ハニードワーフグラミー',glass:'トランスルーセントグラスキャットフィッシュ',discus:'ディスカスの一種'};
const individual=['kinbuna','aburahaya','shima','tenaga'];
const extra=tropical?['neon','cardinal','guppy-fry','guppy-young','guppy-male','guppy-female']:[...individual,'oikawa-eggs','kawamutsu-eggs','dojo-eggs','tamoroko-eggs'];
byId('water').src='assets/aquarium/'+(tropical?'tropical':'stream')+'.webp?v=08143';
if(tropical){
  document.title='熱帯淡水の世界｜QuietQuest';
  document.querySelector('h1').textContent='熱帯淡水の世界';
  document.querySelector('header small').textContent='QuietQuest　/　熱帯淡水の観察見本';
  byId('switchTank').textContent='日本の淡水に戻る';
  byId('switchTank').href='./aquarium-fresh.html';
  byId('species').replaceChildren(new Option('テトラ２種を見比べる','all'),new Option('ネオンテトラ','neon'),new Option('カージナルテトラ','cardinal'));
  for(const [i,id] of extra.slice(2).entries())
    byId('species').add(new Option('グッピー・'+['仔魚','若魚','成魚（雄）','成魚（雌）'][i],id));
  byId('species').add(new Option('コリドラス・パレアトゥス','cory'));
  byId('species').add(new Option('エンゼルフィッシュ','angel'));
  byId('species').add(new Option('ベタ・スプレンデンス','betta'));
  document.querySelector('details').hidden=true;
  for(const id of ['shore','weed'])byId(id).style.display='none';
}
if(!tropical)for(const node of document.querySelectorAll('[data-fresh]'))node.setAttribute('href',node.dataset.fresh);
if(tropical){
  for(const [id,name] of Object.entries(exhibits))byId('species').add(new Option(name,id));
  extra.push(...Object.keys(exhibits),'glass-young','pristella-young','pristella-eggs','betta','angel','angel-young','angel-eggs','cory','cory-eggs','cory-young','neon-young','cardinal-young','neon-eggs','cardinal-eggs');
  if(!params.has('screen')){
    const select=document.createElement('select');
    select.setAttribute('aria-label','熱帯淡水の発展段階');
    for(const [i,label] of ['はじまり','水草','岩組み','根張り流木','水中照明'].entries())
      select.add(new Option('Lv.'+(i+1)+' '+label,i+1));
    select.value=/^[1-5]$/.test(params.get('rank'))?params.get('rank'):'5';
    select.onchange=()=>decorate(Number(select.value));
    byId('species').after(select);
    decorate(Number(select.value));
  }
  const root=document.createElementNS('http://www.w3.org/2000/svg','image');
  root.id='driftwood';
  for(const [key,value] of Object.entries({x:493,y:385,width:510,height:160,preserveAspectRatio:'xMidYMax meet',href:'assets/aquarium/driftwood.webp?v=08143'}))
    root.setAttribute(key,value);
  byId('cluster').before(root);
}
for(const id of extra){
  const art=document.createElementNS('http://www.w3.org/2000/svg','image');
  art.id=id;art.setAttribute('width','160');art.setAttribute('height','54');
  if(id==='betta'){
    art.setAttribute('y',-17);art.setAttribute('height',88);
  }
  art.setAttribute('href','assets/aquarium/'+(tropical&&['neon-eggs','cardinal-eggs','pristella-eggs'].includes(id)?'tetra-eggs':id)+'.webp?v=08143');
  document.querySelector('#pond defs').append(art);
}
function decorate(rank){
  const pond=byId('pond');
  if(pond.dataset.tier===String(rank))return;
  pond.dataset.tier=rank;
  for(const [level,name,x,y,w,h] of [[2,'sword-plant',20,259,260,274],[3,'rocks',720,303,252,224],[4,'root-wood',80,369,282,164]]){
    let image=byId('reward'+level);
    if(rank>=level&&!image){
      image=document.createElementNS('http://www.w3.org/2000/svg','image');
      image.id='reward'+level;
      for(const [attr,value] of Object.entries({x,y,width:w,height:h,preserveAspectRatio:'xMidYMax meet',href:'assets/aquarium/'+name+'.webp?v=08143'}))image.setAttribute(attr,value);
      byId('school').before(image);
    }
    if(image)image.style.display=rank>=level?'':'none';
  }
  if(!byId('tropicalLight')){
    const light=document.querySelector('#habitatRewards [data-rank="4"]').cloneNode(true);
    light.id='tropicalLight';light.removeAttribute('data-rank');
    light.querySelectorAll('linearGradient,radialGradient').forEach(g=>g.remove());
    byId('school').before(light);
  }
  byId('tropicalLight').style.display=rank===5?'':'none';
}
let lastMeal=-Infinity, mealStart=-Infinity;
const particles=Array.from({length:8},()=>{
  const part=document.createElementNS('http://www.w3.org/2000/svg','circle');
  part.setAttribute('r','3.5');byId('meal').append(part);return part;
});
byId('feedDemo').onclick=()=>{
  if(performance.now()-lastMeal<12000){byId('status').textContent='少し待ってから試そう。';return}
  lastMeal=performance.now();mealStart=clock;draw();
  byId('status').textContent='餌をあげました。静止・減動中は動きません。';
};
const notes = {
  kinbuna:['背中からおなかまでの形は？','黄色みのある体の輪郭と、泳ぐときの尾の動きを観察しよう。','キンブナ'],
  shima:['体の横にどんな模様が並ぶかな？','砂の近くで、暗い色の斑点の列と口ひげを探そう。','シマドジョウ'],
  tenaga:['長いはさみと触角を見分けよう','第2胸脚が長く、先にはさみがあります。歩くときの向きにも注目しよう。','テナガエビ'],
  aburahaya:['体の側面をじっくり見てみよう','黒っぽい筋と細かな斑点が目印です。流れのゆるい場所で群れることがあります。','アブラハヤの群れ'],
  neon:['赤い模様はどこから始まるかな？','背中側の青い線と、尾に近い側の赤い部分に注目しよう。','ネオンテトラ'],
  'guppy-fry':['生まれたときの姿は？','グッピーは子を産む魚です。小さな体にある目や尾を探そう。成長の絵は観察用の見本です。','グッピーの仔魚'],
  'guppy-young':['尾の色を見てみよう','仔魚と切り替えて、体の厚みや尾びれの模様を見比べよう。色の出方には個体差があります。','グッピーの若魚'],
  'guppy-male':['尾びれに何色見つかるかな？','観賞用グッピーの雄の一例です。青と橙の模様がどこまで続くか追ってみよう。','グッピーの雄'],
  'guppy-female':['おなかから尾までを見比べよう','雌の一例です。雄の見本と切り替えて、体の輪郭や尾びれの広がりを比べよう。','グッピーの雌'],
  pristella:['黄色、黒、白はどのひれに見える？','背中とおなかのひれに注目。向きを変えたときにも模様を見つけられるかな？','プリステラの群れ'],
  honey:['おなかから伸びる細い線を探そう','細長い腹びれと、のどの色を見てみよう。雄の色の一例です。','ハニードワーフグラミー'],
  glass:['どこまで背景が透けて見えるかな？','頭から尾までをたどり、口ひげと背骨の位置を見てみよう。透け方は観察用の表現です。','グラスキャットフィッシュの群れ'],
  glassYoung:['口ひげの長さを体と比べよう','成魚の絵と見比べてみよう。若魚の姿は観察用のイメージです。','グラスキャットフィッシュの若魚'],
  discus:['横を向いたとき、どんな形に見える？','背びれからおなかまでの輪郭を追おう。模様は試験展示用の一例です。','ディスカスの一種'],
  betta:['水面に近づくと、口はどこを向くかな？','ベタは水面で空気も吸います。長いひれは観賞用品種の雄の一例です。浮き草の陰でひれの動きを見比べよう。','ベタ・スプレンデンスの雄'],
  angel:['向きを変えると、体の幅はどう見える？','薄い体と長いひれをもつ魚です。水草の手前と奥を通るとき、縦じまがどう見えるか追ってみよう。','エンゼルフィッシュ'],
  cory:['口ひげをどこに近づけているかな？','砂の底で餌を探す魚です。餌を落としたら、口元と流木の陰を見てみよう。動きはゲームでの表現です。','コリドラス・パレアトゥス'],
  cardinal:['赤い帯はどこまで続くかな？','ネオンテトラと比べると、赤い帯が頭の近くまで伸びています。','カージナルテトラ'],
  ayu:['石の表面で何をしているかな？','川の石に付いた藻類を食べます。川と海を行き来するアユの、川での姿を紹介しています。','岩の近くのアユ'],
  tamoroko:['水草の近くを探してみよう','川岸の流れがゆるいところや、ため池の水草の中などにすみます。','タモロコの群れ'],
  young:['成魚とどこが違って見えるかな？','成魚と切り替えて、目と体の大きさを比べよう。稚魚の姿はイメージです。','稚魚の観察見本'],
  model:['卵から何が生まれるかな？','卵は共通の模式図です。次の段階に切り替えてみよう。','卵の模式図'],
  oikawa:['赤みのある模様はいくつ見える？','体の横に短い模様が並んでいます。カワムツと切り替えて比べよう。','オイカワの群れ'],
  kawamutsu:['太い帯はどこまで続くかな？','体の横を１本の太い帯が通ります。流れのゆるい淵などにすんでいます。','カワムツの群れ'],
  dojo:['口のまわりに何があるかな？','口ひげに注目。水底でじっとしたり、やわらかい泥に潜ったりします。','泥のそばのドジョウ'],
  all:['水面から水底まで、６種を探そう','ミナミメダカ、赤い模様のオイカワ、太い帯のカワムツ、水草の近くのタモロコ、底のドジョウ、岩場のアユ。上のメニューで１種ずつ拡大できます。','６種の観察用配置'],
  eggs:['丸い卵から何が伸びているかな？','細い糸に注目しよう。メダカはこの糸で水草などに卵を付けます。','水草に付いたミナミメダカの卵'],
  fry:['目と体の大きさを比べよう','成魚の絵と切り替えて、目の後ろから尾までの体の太さを見比べよう。','水面近くの稚魚'],
  adult:['どの深さを泳いでいるかな？','水面に近いところで群れをつくります。口が向いている方向にも注目しよう。','水面近くを泳ぐミナミメダカ']
};
if(tropical)notes.all=['２種の赤い帯を見比べよう','上はネオンテトラ、下はカージナルテトラ。頭の近くまで赤いのはどちらかな？','熱帯淡水のテトラ２種'];
const svgNode = tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
function swimmer(){
  const group=svgNode('g');
  for(const mask of ['head','mid','tail']){
    const part=svgNode('use');
    part.setAttribute('clip-path','url(#'+mask+'Mask)');
    group.append(part);
  }
  return group;
}
function skin(group,id){
  for(const part of group.children)part.setAttribute('href','#'+id);
}
function flex(group,beat,power){
  if(!power && group.atRest)return;
  group.atRest=!power;
  const mid=power*.085*Math.sin(beat);
  const tail=power*.24*Math.sin(beat-.85);
  group.children[1].setAttribute('transform','matrix(1 '+mid+' 0 1 0 '+(-67*mid)+')');
  group.children[2].setAttribute('transform','matrix(1 '+tail+' 0 1 0 '+(-36*mid-31*tail)+')');
}
const fish = Array.from({length:7}, () => {
  const el = swimmer();
  byId('school').append(el);
  return el;
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const quality = byId('quality');
let level = 2;
let stage = 'adult', clock = 0, timer, previous;
// Each lane is a viewing aid, not a fixed biological depth.
const river = (tropical?[...Object.keys(exhibits),'betta','angel','cory','neon','cardinal','guppy-fry','guppy-young','guppy-male','guppy-female']:['oikawa','kawamutsu','dojo','tamoroko','ayu',...individual]).flatMap(id =>
  Array.from({length:['betta','angel','honey','discus'].includes(id)?1:id==='glass'?4:id==='cory'?3:id.startsWith("guppy-")?2:tropical?6:['dojo','ayu','tenaga','kinbuna','shima'].includes(id) ? 1 : 3}, (_,i) => {
    const el = ['angel','honey','discus'].includes(id)?svgNode('g'):swimmer();
    if(id==='betta'){
      // The tall fan extends past the regular schooling fish masks.
      for(const [j,x,w] of [[0,68,94],[1,32,37],[2,-2,35]]){
        const mask=svgNode('clipPath'),rect=svgNode('rect');
        mask.id='fan'+j;
        rect.setAttribute('x',x);rect.setAttribute('y',-23);
        rect.setAttribute('width',w);rect.setAttribute('height',102);
        mask.append(rect);document.querySelector('#pond defs').append(mask);
        el.children[j].setAttribute('clip-path','url(#'+mask.id+')');
      }
    }
    if(['angel','honey','discus'].includes(id))el.append(svgNode('use'));
    el.dataset.kind=id;el.lane=i;skin(el,id);
    byId('river').append(el);
    return {id,i,el};
  }));
// Closed routes projected onto a side view. The derivative sets the heading.
const occupied=[];
function pose(el,x,y,vx,vy,depth,size){
  const since=clock-mealStart;
  if(since>=0&&since<6.5&&el.dataset.kind!=='cory'&&el.dataset.kind!=='ayu'&&!motion.matches&&quality.selectedIndex!==2){
    if(el.dataset.kind==='dojo'){
      const gather=Math.sin(Math.PI*since/6.5)**2;
      x+=(480-x)*gather*.77;
      y+=(462-y)*gather;
      vy+=gather*(9+7*Math.sin(10*since));
    }else if(tropical){
      // Stagger the approach within each school, then ease back to its route.
      const kind=el.dataset.kind, lane=el.lane;
      const surface=kind.startsWith('guppy-');
      const lag=(surface?0:kind==='neon' ? .35 : .85)+lane*.14;
      const t=Math.max(0,(since-lag)/(6.5-lag));
      const pull=Math.sin(Math.PI*t)**2*(surface ? .76 : .63);
      const tx=450+22*(lane%4)+12*Math.sin(since+lane);
      const ty=Math.min(surface?155:384,30+since*(48+6*lane));
      const dx=tx-x, dy=ty-y;
      const slope=Math.PI*Math.sin(2*Math.PI*t)*(surface ? .76 : .63)/(6.5-lag);
      vx=vx*(1-pull)+dx*slope+pull*12*Math.cos(since+lane);
      vy=vy*(1-pull)+dy*slope+(ty<(surface?155:384)?pull*(48+6*lane):0);
      x+=dx*pull;
      y+=dy*pull;
    }else{
      const amount=Math.sin(Math.PI*since/6.5)**2;
      const target=Math.min(el.dataset.kind?350:128,40+since*59);
      const reach=.48;
      x+=(490-x)*amount*reach;
      y+=(target-y)*amount*reach;
      if(amount>.65)vx=Math.sign(490-x||1)*Math.max(22,Math.abs(vx));
    }
  }
  // Separate nearby projected bodies, easing the correction over several frames.
  let offset=0;
  for(const other of occupied){
    const gap=(size+other.size)*16;
    const overlap=gap-Math.abs(y+offset-other.y);
    if(overlap>0 && Math.abs(x-other.x)<(size+other.size)*64)
      offset+=Math.sign(y+offset-other.y||1)*overlap;
  }
  const still=motion.matches||quality.selectedIndex===2||tank?.paused;
  const target=Math.max(-26,Math.min(26,offset));
  el.shift=still?target:(el.shift||0)*.8+target*.2;
  y=Math.min(485,Math.max(35,y+el.shift));
  occupied.push({x,y,size});
  const dir = vx < 0 ? -1 : 1;
  const angle = Math.atan2(vy*dir,Math.abs(vx)+24)*180/Math.PI;
  const scale = size*(.84+.16*depth);
  const width = dir*scale*(.31+.69*Math.tanh(Math.abs(vx)/28));
  el.setAttribute('opacity',.88+.12*depth);
  el.setAttribute('transform', 'translate('+x+' '+y+') rotate('+angle+') scale('+width+' '+scale+') translate(-80 -27)');
}
// Bottom lanes cross behind the existing foreground wood. No per-fish timer.
function bottomSwim(el,i,size){
  const a=clock*(.235+i*.018)-1.17*i-.56;
  const base=467+215*Math.sin(a);
  const since=clock-mealStart-.18*i;
  const t=Math.min(1,Math.max(0,since/6.1));
  const pull=Math.sin(Math.PI*t)**2;
  const goal=312+94*i;
  const x=base+(goal-base)*pull;
  const vx=215*Math.cos(a)*(.235+i*.018)*(1-pull)
    +(goal-base)*Math.PI/6.1*Math.sin(2*Math.PI*t);
  const dip=(.5+.5*Math.sin(clock*4+Math.PI*10*t+i))**3;
  const y=453-i*32+7*Math.sin(2*a)+pull*(i*3-3)+dip*5;
  const facing=vx<0?-1:1;
  pose(el,x,y,vx+facing*pull*23,3+dip*9,1-i*.13,size*.92);
}
// Keep the full fin silhouette. The plants straddle the swimming layer.
let leaves;
let floating;
function showPlants(zone){
  if(!tropical)return;
  if(zone==='betta'&&!floating){
    floating=svgNode('image');
    for(const [key,value] of Object.entries({href:'assets/aquarium/floating.webp?v=08143',x:590,y:-9,width:344,height:220,preserveAspectRatio:'none'}))
      floating.setAttribute(key,value);
    byId('driftwood').before(floating);
  }
  if(floating)floating.style.display=zone==='betta'?'':'none';
  const show=zone==='angel';
  if(!tropical)return;
  if(show&&!leaves){
    leaves=[0,1].map(i=>{
      const plant=svgNode('image');
      plant.setAttribute('href','assets/aquarium/ribbon-leaves.webp?v=08143');
      plant.setAttribute('width',i?216:190);
      plant.setAttribute('height',i?440:405);
      plant.setAttribute('preserveAspectRatio','none');
      plant.setAttribute('transform',i?'translate(535 100)':'translate(412 117) scale(-1 1)');
      plant.setAttribute('opacity',i?1:.78);
      if(i)byId('driftwood').before(plant);
      else byId('river').before(plant);
      return plant;
    });
  }
  if(leaves)for(const plant of leaves)plant.style.display=show?'':'none';
}
function angelSwim(el,age){
  const t=.207*clock;
  const a=t+.13*Math.sin(2*t);
  const depth=Math.cos(a);
  const since=clock-mealStart;
  const feed=since>0&&since<6.5?Math.sin(Math.PI*since/6.5)**2:0;
  const x=475+310*Math.sin(a)*(1-.81*feed);
  const y=246+63*Math.sin(2*a)+18*Math.sin(t*3);
  const targetY=feed?190+since*12:y;
  const slope=feed?Math.PI/6.5*Math.sin(2*Math.PI*since):0;
  const speed=.207*(1+.26*Math.cos(2*t));
  const vx=310*(depth*speed*(1-.81*feed)-.81*Math.sin(a)*slope);
  const vy=(126*Math.cos(2*a)*speed+11*Math.cos(t*3))*(1-feed)+12*feed+(targetY-y)*slope;
  const scale=(age===1?1.85:3.6)*(1+.12*depth);
  const dir=vx<0?-1:1;
  const yaw=.17+.83*Math.tanh(Math.abs(vx)/30);
  const pitch=dir*12*Math.tanh(vy/33);
  el.setAttribute('transform','translate('+x+' '+(y+(targetY-y)*feed)+') rotate('+pitch+') scale('+dir*yaw*scale+' '+scale+') translate(-80 -27)');
  el.setAttribute('opacity',.94+.06*depth);
}
// Seconds, centre, heading, pitch. Ease into cover and pause below the roots.
// Timing is for classroom observation, not a breathing interval.
const bettaRoute=[
  [0,315,221,1,-5],[5,465,73,1,-34],[6,482,71,1,-35],
  [11,708,159,1,4],[17,716,155,1,0],[19,734,182,-1,-9],
  [26,380,290,-1,2],[31,207,227,-1,10],[33,214,203,1,0],[36,315,221,1,-5]
];
function bettaSwim(el,light){
  const t=clock%36;
  const i=bettaRoute.findIndex(row=>row[0]>t);
  const a=bettaRoute[i-1],b=bettaRoute[i];
  const u=(t-a[0])/(b[0]-a[0]),v=u*u*(3-2*u);
  const mix=k=>a[k]+(b[k]-a[k])*v;
  const resting=t>=11&&t<17, still=quality.selectedIndex===2||motion.matches;
  const elapsed=clock-mealStart;
  const feed=elapsed>0&&elapsed<6.5?Math.sin(Math.PI*elapsed/6.5)**2:0;
  const face=mix(3);
  const dir=face<0?-1:1;
  const x=mix(1)*(1-feed)+(485-face*82)*feed;
  const y=mix(2)*(1-feed)+159*feed+2*Math.sin(clock*2);
  const pitch=mix(4)*(1-feed)-dir*11*feed;
  const size=1.32+.06*Math.sin(clock*.35);
  const width=dir*(.16+.84*Math.abs(face))*size;
  el.setAttribute('transform','translate('+x+' '+y+') rotate('+pitch+') scale('+width+' '+size+') translate(-80 -27)');
  flex(el,clock*3.3+.7*Math.sin(clock*1.3),still?0:(light ? .48 : 1)*(resting&&!feed ? .27 : .86));
}
function exhibitSwim(el,id,i,age,light){
  const k=age===1 ? .64:1;
  if(id==='glass'){
    const a=clock*.48-i*.9;
    flex(el,clock*5+i,light||motion.matches||quality.selectedIndex===2?0:.31);
    pose(el,344+80*(i%2)+36*Math.sin(a),178+48*i+12*Math.cos(a),38,3*Math.sin(a),.8,k*1.28);
    el.setAttribute('opacity',.77);
  }else if(id==='pristella'){
    const a=clock*.34-i*.36;
    flex(el,clock*8-i,light||motion.matches||quality.selectedIndex===2?0:.83);
    pose(el,465+251*Math.sin(a),235+55*Math.sin(2*a)+28*(i%3),85*Math.cos(a),37*Math.cos(2*a),Math.cos(a),k*1.15);
  }else{
    const high=id==='honey';
    const a=clock*(high ? .225:.16);
    const rise=high?Math.pow(Math.max(0,Math.sin(a*2)),4):0;
    pose(el,470+246*Math.sin(a),(high?190:254)+42*Math.cos(a*2)-110*rise,
      (high?55:39)*Math.cos(a),-15*Math.sin(2*a),Math.cos(a),high?2.05:3.35);
  }
}
function swim(light){
  for(const {id,i,el} of river){
    if(Object.hasOwn(exhibits,id)){
      const age=tank?tank.levels[id]:level;
      const visible=(tank?tank.zone:stage)===id && age>0 && (!light||i<2);
      el.style.display=visible?'':'none';
      if(visible)exhibitSwim(el,id,i,age,light);
      continue;
    }
    if(id==='betta'){
      const visible=tank?tank.zone==='betta'&&tank.levels.betta===2:stage==='betta';
      el.style.display=visible?'':'none';
      if(visible)bettaSwim(el,light);
      continue;
    }
    if(id==='angel'){
      const age=tank?tank.levels.angel:level;
      const visible=(tank?tank.zone:stage)==='angel' && age>0;
      el.style.display=visible?'':'none';
      if(visible)angelSwim(el,age);
      continue;
    }
    const guppy=id.startsWith('guppy-');
    const age=tank?tank.levels[guppy?'guppy':id]:level;
    const visible = guppy ? (!light||!i) && (tank?
      (age===3 ? ['guppy-male','guppy-female'].includes(id) : age===1?id==='guppy-fry':age===2&&id==='guppy-young')
      :stage===id) : age>0 && (stage === id || (stage === 'all' && !individual.includes(id) && (id!=='cory'||tank?.zone==='cory'))) && (!light || i<(tropical&&id!=='cory'?3:1)) && (stage!=='all'||id!=='tamoroko'||i<2);
    el.style.display = visible ? '' : 'none';
    if(!visible) continue;
    const size = ((stage === 'all' ? 1 : 1.26) - i*.08)*(age===1 ? .58 : 1);
    if(id==='kawamutsu' && i===2)el.style.opacity='';
    const active=!light && !motion.matches && quality.selectedIndex===0;
    flex(el,clock*(id==='oikawa'?10:7)-i*.86,active ? id==='tenaga'?.18:(id==='dojo' && clock%12>9 ? 0 : 1) : 0);
    if(id==='cory'){bottomSwim(el,i,size);continue}
    if(guppy){
      const female=id==='guppy-female';
      const a=clock*.34-i*1.8+(female?2.6:0);
      const k=id==='guppy-fry'?.42:id==='guppy-young'?.64:female?1:.88;
      pose(el,476+258*Math.sin(a),132+i*58+(female?126:0)+39*Math.sin(2*a),88*Math.cos(a),26*Math.cos(2*a),Math.cos(a),k);
      continue;
    }
    if(id==='kinbuna'){
      const a=clock*.17;
      pose(el,472+258*Math.sin(a),304+53*Math.sin(2*a),44*Math.cos(a),18*Math.cos(2*a),Math.cos(a),1.6);
      continue;
    }
    if(id==='shima'){
      const a=clock*.26,dip=Math.max(0,Math.sin(a))**6;
      pose(el,492+202*Math.sin(a),443+40*dip+3*Math.sin(13*a),53*Math.cos(a),6*Math.sin(2*a),1,1.38);
      el.setAttribute('opacity',1-.58*dip);
      continue;
    }
    if(id==='tenaga'){
      const t=clock%14,walk=Math.min(1,t/10),back=Math.max(0,Math.min(1,(t-11)/1.7));
      const x=422+170*(walk-back*back*(3-2*back));
      el.setAttribute('transform','translate('+x+' '+(406+2*Math.sin(clock*7)-28*Math.sin(back*Math.PI))+') scale(2.14) translate(-80 -27)');
      continue;
    }
    if(tropical||id==='aburahaya'){
      const a=clock*.28-i*.37+(id==='cardinal'?2:0);
      const center=stage==='all'?(id==='neon'?126:318):224;
      pose(el,482+248*Math.sin(a),center+36*Math.sin(2*a)+i*18,81*Math.cos(a),20*Math.cos(2*a),Math.cos(a),size*.76);
      continue;
    }
    if(id==='tamoroko'){
      // Slow down on entry into the left foreground leaves.
      const a=clock*.32-i*.7;
      const t=a-.48*Math.cos(a);
      pose(el,300+176*Math.sin(t),327+i*39+36*Math.cos(t),43*Math.cos(t),-11*Math.sin(t),Math.cos(t),size*.76);
      continue;
    }
    if(id === 'dojo'){
      // Pause at each end of the search before surfacing from the mud.
      const t = clock%24;
      const u = Math.min(1,(t%12)/9);
      const dir = t<12 ? 1 : -1;
      const dip = Math.max(Math.sin(Math.PI*u/2)**10,Math.max(0,1-u*6));
      const x = 510 - dir*97*Math.cos(Math.PI*u);
      const y = 463 + 24*dip + 4*Math.cos(6*Math.PI*u);
      const turn = Math.max(0,(t%12-10)/2);
      const face = Math.tanh((.5-turn)*6);
      pose(el,x,y,dir*face*53,4+12*dip,1,size);
      continue;
    }
    const fast = id === 'oikawa';
    const rate = fast ? .34 : .23;
    const t = clock*rate + (fast ? 0 : 2) - i*.58;
    const a = t+.19*Math.sin(2*t)+.09*Math.sin(t*3+i);
    const speed = rate*(1+.38*Math.cos(2*t)+.27*Math.cos(t*3+i));
    const depth = Math.cos(a);
    const height = stage==='all' ? 26 : fast ? 96 : 80;
    const arc = (fast ? 2 : 1)*a+i*.15;
    const y = (stage==='all' ? (fast ? 182 : 326) : 209)+i*44+height*Math.sin(arc);
    const narrow = stage==='all' && !fast;
    const refuge = narrow && i===2 ? Math.max(0,Math.sin(a))**4 : 0;
    el.style.opacity = refuge ? String(1-.58*refuge) : '';
    pose(el,(narrow?665:535)+(narrow?160:260)*Math.sin(a),y,(narrow?160:260)*depth*speed,
      height*Math.cos(arc)*speed*(fast ? 2 : 1),depth,size);
  }
}
function draw(){
  occupied.length=0;
  const elapsed=clock-mealStart;
  const falling=elapsed>=0&&elapsed<6.5&&!motion.matches&&quality.selectedIndex!==2;
  byId('meal').style.display=falling?'':'none';
  if(falling)particles.forEach((dot,i)=>{
    const cory=stage==='cory'||tank?.zone==='cory';
    const bed=cory||stage==='dojo'||tank?.levels.dojo>0&&i>=5;
    if(bed){
      const end=cory?470-i%3*28:472;
      const drop=Math.min(1,elapsed/(2.1+.15*i));
      dot.setAttribute('cx',(cory?292+29*i:441+15*i)+8*Math.sin(drop*5+i));
      dot.setAttribute('cy',30+(end-30)*drop);
      dot.setAttribute('opacity',Math.min(1,Math.max(0,4.2+.28*i-elapsed)));
      return;
    }
    dot.removeAttribute('opacity');
    dot.setAttribute('cx',450+22*(i%4)+12*Math.sin(elapsed+i));
    dot.setAttribute('cy',Math.min(466,30+elapsed*(48+6*i)));
  });
  if(tank?.rank===5 && !tank.paused && !tank.quality && !motion.matches)
    byId('bubbles').setAttribute('transform','translate('+5*Math.sin(clock)+' '+(-16*Math.sin(clock*.55))+')');
  const light = quality.selectedIndex === 1;
  swim(light);
  fish.forEach((el,i) => {
    const visible = !tropical && (!tank||tank.levels.medaka>0) && (stage === 'all' ? i < (light ? 2 : 3) : ['adult','fry'].includes(stage) && (!light || i < 4));
    el.style.display = visible ? '' : 'none';
    if (!visible) return;
    flex(el,clock*9-i*1.13,!light&&!motion.matches&&quality.selectedIndex===0 ? .78 : 0);
    const phase = clock * .21 + [0,.44,-.37,.21,-.18,.63,-.62][i];
    const dx = Math.cos(phase);
    const x = 530 + (271 - i*6)*Math.sin(phase);
    const h = stage==='all' ? 12 : 25;
    const arc = phase*2+i*.2;
    const y = (stage==='all' ? 51 : 74)+[2,61,82,120,39,18,135][i]+h*Math.sin(arc);
    pose(el,x,y,(271-i*6)*dx*.21,.42*h*Math.cos(arc),dx,
      (stage==='fry'||tank?.levels.medaka===1 ? .39 : .84)*(1-i*.047));
  });
}
function restart(){
  clearInterval(timer);
  draw();
  if(tank?.paused || (tank&&!Object.values(tank.levels).some(n=>n>0)) || document.hidden || motion.matches || quality.selectedIndex === 2 || level===0) return;
  previous = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    clock += Math.min(150, now-previous)/1000;
    previous = now;
    draw();
  },quality.selectedIndex === 1 ? 100 : 50);
}
const buttons = [...document.querySelectorAll('[data-id]')];
const fieldTasks={
  medaka:'卵から伸びた糸を探そう。稚魚と成魚では、頭に対して目が大きく見えるのはどちら？',
  oikawa:'卵のまわりを見たあと、稚魚と成魚の体の横にある模様を見比べよう。',
  kawamutsu:'目の後ろから尾まで、横の線を指でたどろう。稚魚と成魚でどこが違う？',
  dojo:'稚魚と成魚の口もとを見比べよう。水槽では砂と体の間にどれくらいすき間がある？',
  tamoroko:'卵のそばに何がある？ 稚魚と成魚の背中からおなかまでの幅にも注目しよう。',
  ayu:'口の先と尾の先を結ぶ線を想像しよう。向きを変えるとき、その線はどう傾く？',
  kinbuna:'背中とおなかの丸みを指でなぞろう。体のどこから尾に向かって細くなる？',
  aburahaya:'群れの先頭と最後の魚を探そう。向きを変える前と後で、魚どうしの間はどう変わる？',
  shima:'体の横の黒い模様をたどろう。砂の色にまぎれても見つけられる目印はどこ？',
  tenaga:'長いはさみの先を探そう。前に進むときと後ろに下がるとき、はさみはどちらを向く？'
};
function fieldGuide(species,level){
  const panel=byId('fieldNotes');
  panel.hidden=tropical||params.has('screen')||!fieldTasks[species];
  if(panel.hidden)return;
  const compare=!byId('stages').hidden;
  byId('fieldTitle').textContent=byId('species').selectedOptions[0].textContent+'の観察ミッション';
  byId('fieldTask').textContent=fieldTasks[species];
  byId('fieldHint').textContent=compare?'絵を選ぶと水槽が切り替わります。見比べやすいように拡大しているため、実物の大きさの比とは異なります。':'成体の展示です。動きはゲーム用の表現です。';
  const strip=byId('growthStrip');
  strip.hidden=!compare;
  if(strip.dataset.species!==species){
    strip.dataset.species=species;
    strip.replaceChildren();
    if(compare)buttons.forEach((source,i)=>{
      const b=document.createElement('button');
      const svg=svgNode('svg'),use=svgNode('use');
      svg.setAttribute('viewBox','0 -6 160 66');
      svg.setAttribute('aria-hidden','true');
      use.setAttribute('href','#'+(species==='medaka'?source.dataset.id:species+['-eggs','-young',''][i]));
      svg.append(use);
      b.append(svg,source.textContent);
      b.onclick=()=>source.click();
      strip.append(b);
    });
  }
  Array.from(strip.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===level));
}
function choose(id){
  const species=byId('species').value;
  mealStart=-Infinity;
  byId('feedDemo').hidden=id==='eggs'||species==='ayu'||individual.includes(species);
  level = id==='eggs'?0:id==='fry'?1:2;
  const medaka=species==='medaka';
  stage = medaka?id:species;
  showPlants(stage);
  byId('detail').parentNode.setAttribute('viewBox',stage==='betta'?'-2 -20 164 94':stage==='angel'?'46 -6 68 66':'0 -6 160 66');
  const art=level===0?(medaka?'eggs':species+'-eggs'):medaka?id:species+(level===1?'-young':'');
  for(const r of river)skin(r.el,r.id+(level===1?'-young':''));
  const labelId=species==='glass'&&level===1?'glassYoung':level===0&&!medaka?'model':level===1&&!medaka?'young':stage;
  byId('saveCard').hidden = id==='all';
  byId('status').textContent = '';

  buttons.find(b=>b.dataset.id==='eggs').hidden=species==='glass';
  buttons.find(b=>b.dataset.id==='fry').textContent=species==='glass'?'若魚':'稚魚';
  byId('stages').hidden = tropical ? !['pristella','glass','neon','cardinal','cory','angel'].includes(species) : ['all','ayu',...individual].includes(species);
  fieldGuide(species,level);
  byId('bed').style.display = !tropical && ['all','dojo','shima'].includes(stage) && level>0 ? '' : 'none';
  byId('detail').parentNode.style.display = id === 'all' ? 'none' : '';
  for(const button of buttons) button.setAttribute('aria-pressed',button.dataset.id === ['eggs','fry','adult'][level]);
  const locations={neon:'水草',cardinal:'水草',dojo:'水草の葉',tamoroko:'水辺の根',oikawa:'砂や小石',kawamutsu:'川底の石'};
  const [question,note,label] = labelId==='model'?['卵のまわりに何が見えるかな？',['angel','cory'].includes(species)?'葉についた卵の拡大見本です。数と大きさは観察用のイメージです。':tropical?'小型テトラ３種に共通の拡大見本です。卵の数や場所は観察用のイメージです。':locations[species]+'と卵を描いた拡大イメージです。卵の数や大きさは観察用です。','卵の観察イメージ']:notes[labelId];
  const pos={pristella:[243,388],angel:[328,267],cory:[215,364],neon:[243,388],cardinal:[243,388],medaka:[122,285],dojo:[145,302],tamoroko:[138,400],oikawa:[307,451],kawamutsu:[574,446]};
  const [x,y]=pos[species]||[122,285];
  byId('cluster').setAttribute('transform',medaka?'translate(122 285) rotate(-26) scale(1.35)':'translate('+x+' '+y+') scale(1.85)');
  byId('question').textContent = question;
  byId('note').textContent = note;
  byId('pond').setAttribute('aria-label',label);
  byId('detail').setAttribute('href','#'+art);
  if(level===0)byId('cluster').setAttribute('href',medaka?'#eggs':'#'+species+'-eggs');
  byId('cluster').style.display = id === 'eggs' ? '' : 'none';
  for(const el of fish)skin(el,id==='fry'?'fry':'adult');
  restart();
}
for(const button of buttons) button.onclick = () => choose(button.dataset.id);
quality.onchange = restart;
motion.addEventListener('change',restart);
document.addEventListener('visibilitychange',restart);
byId('species').onchange = e => choose(e.target.value === 'medaka' ? 'adult' : e.target.value);
byId('species').onchange({target:byId('species')});


if(tropical&&[...Object.keys(exhibits),'neon','cardinal','guppy','cory','angel','betta'].includes(params.get('fish'))){
  const id=params.get('fish');
  byId('species').value=id==='guppy'?(extra.slice(2,5)[params.get('level')]||'guppy-fry'):id;
  choose(['betta','honey','discus'].includes(id)||id==='glass'&&params.get('level')==='0'?'adult':id==='guppy'?byId('species').value:['eggs','fry','adult'][params.get('level')]||'adult');
}
if(!tropical&&['medaka','oikawa','kawamutsu','dojo','tamoroko','ayu',...individual].includes(params.get('fish'))){
  byId('species').value=params.get('fish');
  choose(individual.includes(params.get('fish'))||params.get('fish')==='ayu'?'adult':['eggs','fry','adult'][params.get('level')]||'adult');
  document.querySelector('details').hidden=true;
}

if(params.has('screen')){
  byId('species').value='all';
  choose('all');
  const eggs=svgNode('g');
  byId('pond').append(eggs);
  window.applyTank=state=>{
    if(tank?.zone!==state.zone)mealStart=-Infinity;
    if(state.meal&&state.meal!==tank?.meal)mealStart=clock;
    if(tank?.zone!==state.zone)showPlants(state.zone);
    tank=state;
    if(!tropical){
      stage=individual.includes(state.focus)&&state.levels[state.focus]===2?state.focus:'all';
      byId('bed').style.display=stage==='all'||stage==='shima'?'':'none';
      byId('pond').setAttribute('aria-label',notes[stage][2]);
    }
    if(tropical)decorate(state.rank||1);
    if(!tropical)byId('habitatRewards').removeAttribute('display');
    for(const item of document.querySelectorAll('[data-rank]'))
      item.style.display=state.rank>=Number(item.dataset.rank)?'':'none';
    quality.selectedIndex=state.quality;
    for(const item of river)skin(item.el,item.id+(tank.levels[item.id]===1?'-young':''));
    for(const el of fish)skin(el,tank.levels.medaka===1?'fry':'adult');
    eggs.replaceChildren();
    let i=0;
    for(const [id,age] of Object.entries(tank.levels)){
      if(age!==0||(!tropical&&stage!=='all'))continue;
      const icon=svgNode('use');
      icon.setAttribute('href',id==='medaka'?'#eggs':'#'+id+'-eggs');
      const [x,y]={pristella:[252,392],angel:[382,299],cory:[245,371],neon:[212,390],cardinal:[495,393],medaka:[112,260],dojo:[75,355],tamoroko:[164,405],oikawa:[320,463],kawamutsu:[555,453]}[id];
      icon.setAttribute('transform','translate('+x+' '+y+') scale(1.12)');
      eggs.append(icon);
      i++;
    }
    restart();
  };
  window.applyTank({levels:{},quality:2,paused:true});
}
