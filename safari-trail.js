'use strict';
// Standalone preview. S-codes belong to the planning ledger, never the classroom save.
const plainGuide={
 S01:['シマウマ','zebra','顔と足のしまは、同じ向きに走っているかな？','サバンナシマウマには白と黒のしまがあります。絵はシマウマの代表例です。','https://www.marwell.org.uk/animals/plains-zebra/'],
 S02:['オグロヌー','trail/S02','肩の高さと、角が曲がる向きを見てみよう。','幅の広い肩と、左右に張り出す角が特徴です。','https://animaldiversity.org/accounts/Connochaetes_taurinus/'],
 S03:['ライオン','lion','顔のまわりの毛と、尾の先の毛を比べよう。','この絵はたてがみのあるオスです。尾の先にも毛のふさがあります。','https://animaldiversity.org/accounts/Panthera_leo/'],
 S04:['チーター','trail/S04','目から口もとに向かう黒い線を探そう。','体には黒い斑点があり、長い脚をもっています。','https://animals.sandiegozoo.org/animals/cheetah'],
 S05:['トムソンガゼル','trail/S05','背中からおなかまで、何色が並んでいるかな？','体の横の黒い帯と白いおなかが目印です。','https://animaldiversity.org/accounts/Eudorcas_thomsonii/'],
 S06:['ダチョウ','trail/S06','黒い羽と白い羽の場所を見比べよう。','飛べない鳥ですが、走って向きを変えるときに翼でバランスをとります。','https://animals.sandiegozoo.org/animals/ostrich'],
 S07:['イボイノシシ','trail/S07','鼻の横で上に曲がっているのは何だろう？','口もとには牙があります。走るときには尾を立てます。','https://animals.sandiegozoo.org/animals/warthog'],
 S08:['ブチハイエナ','trail/S08','肩から腰へ、背中の線をなぞってみよう。','前足は後ろ足よりも長く、肩の方が高く見えます。','https://animals.sandiegozoo.org/animals/spotted-hyena']
};
const plainStops=[
 ['草原の入口','しまのある動物と、左右に角が広がる動物を探そう。',17,[['S02',27,35,23],['S01',58,24,23],['S05',82,42,12]]],
 ['風の通り道','長い首の鳥、体に黒い帯がある動物、牙がある動物を探そう。',43,[['S06',23,29,18],['S05',48,44,14],['S07',74,24,21]]],
 ['岩場の奥','斑点のある2種を見比べよう。背中の傾きはどう違うかな？',68,[['S03',19,23,26],['S04',52,44,18],['S08',80,27,21]]]
];
const get=id=>document.getElementById(id);
const routes={
 plain:{name:'はじまりの草原',guide:plainGuide,stops:plainStops},
 water:{name:'命の水辺',...waterRoute},
 woods:{name:'アカシアの林',...woodsRoute},
 ridge:{name:'岩山の見晴らし台',...ridgeRoute},
 marsh:{name:'緑豊かな湿地',...marshRoute},
 stars:{name:'星降るサバンナ（架空）',...starRoute},
 special:{name:'特別観察のアルバム',...specialRoute}
};
const notebooks=Object.fromEntries(Object.keys(routes).map(key=>[key,new Set()]));
let area,seen,fieldGuide,stops,clues;
const url=id=>'assets/safari/'+fieldGuide[id][1]+'.webp';
let current=0,timer=null;
function button(label,action){
 const b=document.createElement('button');
 b.textContent=label;b.onclick=action;return b;
}
function run(enabled){
 clearInterval(timer);timer=null;
 if(enabled)timer=setInterval(()=>visit((current+1)%stops.length),30000);
 get('play').setAttribute('aria-pressed',String(enabled));
 get('play').textContent=enabled?'巡回を止める':'自動巡回';
 get('drive').textContent=enabled?'30秒ごとに次の地点へ':'動物を選んで観察しよう';
}
function inspect(id){
 run(false);
 if(area==='special'||area==='stars'){
  const stop=stops.findIndex(s=>s[3].some(a=>a[0]===id));
  if(stop>=0&&stop!==current)visit(stop);
 }
 safariSteps.select(id);
 seen.add(id);
 get('drinkStep').hidden=id!=='S09';
 get('drinkStep').textContent='鼻を口へ運ぶ姿を見る';
 const [name,,question,fact,source]=fieldGuide[id];
 get('portrait').alt=name;get('portrait').src=url(id);
 prepareDetail(id);
 get('portrait').hidden=false;get('tip').hidden=true;
 get('animal').textContent=name;get('fact').textContent=fact;get('question').textContent=question;
 get('source').hidden=!source;
 if(source)get('source').href=source;
 else get('source').removeAttribute('href');
 updateBook();
}
const plainClues=[
 ['S04','顔に黒い線があり、体には丸い黒い斑点があるよ。','S08','S03'],
 ['S02','肩の幅が広く、角が左右に大きく曲がっているよ。','S05','S07'],
 ['S06','長い首と2本の脚があるよ。翼を広げてバランスをとるよ。','S01','S05'],
 ['S08','黒い斑点があり、肩から腰に向かって背中が下がっているよ。','S04','S02'],
 ['S01','顔にも脚にも、黒と白のしまがあるよ。','S06','S02'],
 ['S07','鼻のそばに、上向きに曲がる牙が見えるよ。','S02','S05'],
 ['S03','この絵では、顔のまわりに大きなたてがみがあるよ。','S08','S04'],
 ['S05','茶色い背中と白いおなかの間に黒い帯があるよ。','S01','S02']
];
let clueIndex=0;
function showClue(){
 const [target,hint,a,b]=clues[clueIndex];
 get('clue').textContent=hint;
 get('answer').textContent='';
 const options=[a,b];
 options.splice((clueIndex*2+1)%3,0,target);
 get('choices').replaceChildren(...options.map(id=>{
  const choice=button(fieldGuide[id][0],()=>{
   get('answer').textContent=id===target?'見つけたね！　'+fieldGuide[id][0]+'。'+fieldGuide[id][3]:'もう一度、絵と手がかりを見比べてみよう。';
  });
  const photo=new Image();photo.src=url(id);photo.alt='';choice.prepend(photo);
  return choice;
 }));
}
get('nextClue').onclick=()=>{clueIndex=(clueIndex+1)%clues.length;showClue()};
function updateBook(){
 const total=Object.keys(fieldGuide).length,unit=area==='special'?'場面':'種';
 if(seen.size===total&&get('challenge').hidden){get('challenge').hidden=false;showClue()}
 get('count').textContent='観察済み　'+seen.size+' / '+total+' '+unit;
 get('goal').textContent=seen.size===total?'全'+total+unit+'を観察！　下の手がかりに挑戦しよう。':'見つけた動物はここから見返せます。';
 for(const [id,[name]] of Object.entries(fieldGuide)){
  const b=get(id);
  if(!seen.has(id)||!b.disabled)continue;
  b.disabled=false;b.textContent=name;
  const img=new Image();img.src=url(id);img.alt='';b.prepend(img);
 }
}
function visit(index){
 safariSteps.clear();
 get('jeep').classList.toggle('reverse',index<current);
 current=index;
 prepareDetail();
 get('ridgeInfo').hidden=area!=='ridge'&&area!=='marsh';
 const salt=area==='marsh'&&index===2;
 get('scene').classList.toggle('salt',salt);
 get('flock').replaceChildren();
 get('scene').dataset.stop=index;
 if(area==='special')specialScenery(index);
 if(salt){
  for(const [left,bottom,width,flip] of [[10,48,5,1],[18,45,6,-1],[26,47,5,1],[35,45,6,1],[74,44,6,-1],[85,41,7,1],[18,23,12,-1],[33,29,10,1],[79,20,13,-1]]){
   const bird=new Image();
   bird.alt='';bird.src=url('S36');
   bird.style.cssText='left:'+left+'%;bottom:'+bottom+'%;width:'+width+'%;transform:scaleX('+flip+')';
   get('flock').append(bird);
  }
 }
 get('scene').classList.toggle('dusk',area==='ridge'&&index===2);
 get('underwater').hidden=area!=='water'||index===0;
 waterCutaway(false);
 get('drinkStep').hidden=true;
 const [name,hint,x,animals]=stops[index];
 get('scene').style.setProperty('--stop',x+'%');
 get('position').textContent='観察地点　'+(index+1)+' / '+stops.length;
 get('spot').textContent=name;
 get('question').textContent=hint;get('animal').textContent='探してみよう';get('fact').textContent='';
 get('tip').hidden=false;get('portrait').hidden=true;get('source').hidden=true;
 for(const [i,b] of [...get('stops').children].entries())b.setAttribute('aria-current',i===index?'step':'false');
 get('wild').replaceChildren(...animals.map(([id,left,bottom,width])=>{
  const b=button('',()=>inspect(id)),img=new Image();
  b.dataset.species=id;img.src=url(id);img.alt=fieldGuide[id][0];
  b.style.cssText='--x:'+left+'%;--y:'+bottom+'%;--w:'+width+'%';
  b.append(img);
  if(area==='water')waterAnimal(b,id);
  if(id==='S22'){
   const branch=new Image();branch.alt='';branch.src='assets/safari/trail/branch.webp';branch.className='bough';
   b.prepend(branch);
  }
  return b;
 }));
 if(area==='special'&&index<2)safariSteps.start(index);
 if(!get('lab').hidden)document.dispatchEvent(new Event('safari-stop'));
}
function waterCutaway(show){
 get('scene').classList.toggle('cutaway',show);
 get('underwater').setAttribute('aria-pressed',String(show));
 get('underwater').textContent=show?'水面だけに戻す':'水の下を透かす';
 get('waterNote').hidden=!show;
}
get('underwater').onclick=()=>{
 run(false);
 waterCutaway(!get('scene').classList.contains('cutaway'));
};
get('drinkStep').onclick=()=>{
 const pic=get('portrait'),raised=pic.src.endsWith('/drink.webp');
 pic.src=raised?url('S09'):'assets/safari/trail/drink.webp';
 pic.alt=raised?'ゾウ':'鼻を口元に運ぶゾウ';
 get('drinkStep').textContent=raised?'鼻を口へ運ぶ姿を見る':'鼻を下ろした姿を見る';
};
function chooseArea(key){
 run(false);
 area=key;
 const route=routes[key];
 for(const region of Object.keys(routes)){
  document.body.classList.toggle(region,region===key);
  get(region).setAttribute('aria-pressed',String(region===key));
 }
 get('areaName').textContent=route.name;
 get('routeNote').hidden=!route.note;
 get('routeNote').textContent=route.note||'';
 fieldGuide=route.guide;
 stops=route.stops;
 clues=route.clues;
 seen=notebooks[key];
 clueIndex=0;
 get('challenge').hidden=true;
 get('stops').replaceChildren();
 get('entries').replaceChildren();
 stops.forEach(([name],i)=>get('stops').append(button((i+1)+'　'+name,()=>{run(false);visit(i)})));
for(const id of Object.keys(fieldGuide)){
 const b=button('未観察　'+id.slice(1),()=>inspect(id));
 b.disabled=true;b.id=id;get('entries').append(b);
}
 visit(0);updateBook();
}
for(const key of Object.keys(routes))get(key).onclick=()=>{
 if(key===area)return;
 chooseArea(key);
 const next=new URL(location.href);next.searchParams.delete('focus');
 if(key==='plain')next.searchParams.delete('area');else next.searchParams.set('area',key);
 history.replaceState(null,'',next);
};
get('windowView').onclick=()=>{
 const close=document.body.classList.toggle('passenger');
 get('windowView').textContent=close?'広域に戻す':'車窓から見る';
 get('windowView').setAttribute('aria-pressed',String(close));
};
get('play').onclick=()=>run(timer===null);
get('still').onclick=()=>{
 const still=document.body.classList.toggle('still');
 get('still').setAttribute('aria-pressed',String(still));
 get('play').disabled=still;
 if(still)run(false);
 safariSteps.sync();
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)run(false);safariSteps.sync()});
window.addEventListener('pagehide',()=>run(false));
routes.plain.clues=plainClues;
const params=new URLSearchParams(location.search),requested=params.get('area');
const focusCode=params.get('focus');
const focusedArea=Object.keys(routes).find(key=>Object.hasOwn(routes[key].guide,focusCode));
chooseArea(focusedArea||(Object.hasOwn(routes,requested)?requested:'plain'));
if(focusedArea){
 const stop=stops.findIndex(s=>s[3].some(a=>a[0]===focusCode));
 if(stop>0)visit(stop);
 inspect(focusCode);
}
for(const key of Object.keys(routes))get(key).disabled=false;
document.querySelector('main').inert=false;
get('loading').hidden=true;

function prepareDetail(id){
 const control=get('detail'),canvas=get('detailView'),pic=get('portrait');
 const detail=routes[area].details?.[id];
 canvas.hidden=true;
 control.hidden=!detail;
 control.onclick=null;
 pic.onload=null;
 if(!detail)return;
 control.disabled=!pic.complete||!pic.naturalWidth;
 pic.onload=()=>{control.disabled=false};
 const [part,x,y,w,h]=detail,label=part+'を拡大';
 control.textContent=label;
 control.onclick=()=>{
  if(!canvas.hidden){
   canvas.hidden=true;pic.hidden=false;control.textContent=label;
   return;
  }
  if(!pic.complete||!pic.naturalWidth)return;
  const W=pic.naturalWidth,H=pic.naturalHeight;
  canvas.width=Math.round(w*W);canvas.height=Math.round(h*H);
  canvas.getContext('2d').drawImage(pic,x*W,y*H,w*W,h*H,0,0,canvas.width,canvas.height);
  canvas.setAttribute('aria-label',pic.alt+'の'+part);
  canvas.hidden=false;pic.hidden=true;control.textContent='全身に戻す';
 };
}
