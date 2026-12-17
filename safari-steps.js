'use strict';
// Short, replayable sequences. No timer, persistence or classroom event.
const safariSteps=(()=>{
 const byId=id=>document.getElementById(id);
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const canMove=()=>!motion.matches&&!document.body.classList.contains('still')&&!document.hidden;
 const names=[['出発','草原を横切る','群れの先へ'],['親が出発','子が近づく','水を飲む']];
 const questions={
  S01:'子どもとおとなのしまの色を比べてみよう。',
  S02:'角と肩の高さはどう違うかな？',
  S03:'この絵のおとなはオスだよ。顔のまわりの毛に注目しよう。',
  S09:'鼻の長さときばの大きさを順番に見比べよう。',
  S10:'耳と目の位置は、どちらも頭のどこにあるかな？',
  S11:'しっぽのしま模様に注目しよう。',
  S17:'子どものころから長いところはどこかな？',
  S19:'鼻の上の角はどのように違うかな？',
  S23:'子どもの毛にも輪のような模様があるかな？'
 };
 let rows=[];
 const stages=[
  [['ヌー',['trail/gnu-young','trail/S02']],['シマウマ',['zebra-young','zebra']]],
  [['ゾウ',['elephant-young','trail/elephant-juvenile','elephant']]]
 ];
 let actors=[],animations=[],scene=-1,generation=0;
 function cancel(){
  generation++;
  for(const a of animations)a.cancel();
  animations=[];
 }
 function show(step){
  byId('phaseLabel').textContent=names[scene][step];
  [...byId('frames').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(step===i)));
  for(const actor of actors){
   actor.el.style.translate=actor.positions[step]+'% 0';
   if(actor.poses)actor.image.src='assets/safari/'+actor.poses[step]+'.webp';
  }
 }
 function freeze(step){
  cancel();
  show(step);
 }
 async function play(){
  if(!canMove())return;
  freeze(0);
  const token=generation;
  for(let i=0;i<2;i++){
   animations=actors.map(({el,positions,lag})=>el.animate(
    [i,i+1].map(j=>({translate:positions[j]+'% 0'})),
    {duration:scene===0?2200:1750,delay:i===0?lag:0,easing:scene===0?'linear':'ease-in-out',fill:'both'}));
   try{await Promise.all(animations.map(a=>a.finished))}catch{return}
   if(token!==generation)return;
   show(i+1);
   for(const a of animations)a.cancel();
   animations=[];
  }
 }
 function sync(){
  if(scene<0)return;
  byId('replay').hidden=!canMove();
  if(!canMove()&&animations.length)freeze(2);
 }
 function clear(){
  cancel();
  actors=[];scene=-1;rows=[];
  byId('sequence').hidden=byId('ages').hidden=true;
  byId('ages').open=false;
  byId('ageRows').replaceChildren();
  byId('frames').replaceChildren();
 }
 function select(id){
  if(scene>=0)return;
  const ages=byId('ages');
  ages.hidden=!questions[id];
  byId('ageRows').replaceChildren();
  rows=[];
  if(ages.hidden){ages.open=false;return}
  const [name,adult]=fieldGuide[id];
  rows=id==='S02'?[stages[0][0]]:id==='S09'?stages[1]:[[name,[adult+'-young',adult]]];
  byId('agePrompt').textContent=questions[id];
  growth();
 }
 function growth(){
  if(!byId('ages').open||!rows.length||byId('ageRows').childElementCount)return;
  for(const [animal,paths] of rows){
   const row=document.createElement('div');
   for(const [i,path] of paths.entries()){
    const fig=document.createElement('figure'),caption=document.createElement('figcaption'),img=new Image();
    const label=i===0?'子ども':i===paths.length-1?'おとな':'若い個体';
    caption.textContent=animal+'の'+label;
    img.alt=caption.textContent;img.src='assets/safari/'+path+'.webp';
    img.style.height=['62%','81%','100%'][i===paths.length-1?2:i];
    fig.append(img,caption);row.append(fig);
   }
   byId('ageRows').append(row);
  }
 }
 function start(index){
  scene=index;
  rows=stages[index];
  byId('agePrompt').textContent=questions[index===0?'S02':'S09'];
  byId('sequence').hidden=byId('ages').hidden=false;
  const group=[...byId('flock').children],subject=byId('wild').firstElementChild;
  if(index===0){
   actors=[...group,subject].map((el,i)=>{
    const distance=i<8?40:i<13?46:31;
    return {el,positions:[distance,distance/2,0],lag:(i%4)*100};
   });
  }else{
   const parent=group[0];
   actors=[
    {el:parent,image:parent,positions:[42,0,0],lag:0,poses:['trail/elephant-step','elephant','trail/drink']},
    {el:subject,image:subject.firstElementChild,positions:[100,44,0],lag:520,poses:['trail/calf-step','trail/calf-step','elephant-young']}
   ];
  }
  for(const [i,name] of names[index].entries()){
   const b=document.createElement('button');
   b.textContent=name;b.onclick=()=>{run(false);freeze(i)};
   byId('frames').append(b);
  }
  sync();
  if(canMove())play();else show(2);
 }
 byId('ages').ontoggle=growth;
 byId('replay').onclick=()=>{run(false);play()};
 motion.addEventListener('change',sync);
 return {start,clear,sync,select};
})();
