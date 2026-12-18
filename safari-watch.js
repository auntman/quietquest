'use strict';
// Observation prompts are view-only. No visit, inspect, award or game RNG.
function safariWatch(){
 const panel=get('watch'),prompt=get('watchPrompt'),result=get('watchResult');
 const birds=[
  ['S15','くちばしに赤・黒・黄色が見えるのは？','黄色い部分は、馬の背にのせる鞍（くら）のような形だよ。'],
  ['S16','くちばしの下に、袋がたれ下がっているのは？','のどの袋と、頭の羽毛が少ないところに注目しよう。'],
  ['S14','白い頭と胸、先が曲がった短いくちばしをもつのは？','ほかの2羽と、くちばしの長さや先の形を比べよう。']
 ];
 const plains=[
  ['S01','遠くの群れにもいる、脚にもしまのある動物は？','手前と奥で、しまの見え方を比べてみよう。'],
  ['S02','遠くの群れにもいる、左右に曲がる角をもつ動物は？','高く盛り上がった肩も手がかりだよ。'],
  ['S05','手前の3頭のうち、奥の群れにはいない動物は？','この場面では、奥をヌーとシマウマが左へ進むよ。']
 ];
 let tasks=[],index=0;
 function ask(){
  clearHighlight();
  const [id,text,note]=tasks[index];
  prompt.textContent=(index+1)+' / '+tasks.length+'　'+text;
  result.textContent='';
  get('watchChoices').replaceChildren(...[...get('wild').children].map((animal,i)=>{
   const key=animal.dataset.species;
   const choice=button(['左','中央','右'][i],()=>{
    clearHighlight();
    if(key!==id){
     result.textContent='もう一度、手がかりと絵を見比べてみよう。';
     return;
    }
    animal.classList.add('watch-target');
    result.textContent=fieldGuide[id][0]+'　'+note;
   });
   return choice;
  }));
 }
 function clearHighlight(){
  get('wild').querySelector('.watch-target')?.classList.remove('watch-target');
 }
 function stop(){
  panel.hidden=!(area==='water'&&current===2||area==='plain'&&current===0);
  panel.open=false;
  get('watchChoices').replaceChildren();
  result.textContent='';
  if(panel.hidden)return;
  tasks=area==='water'?birds:plains;
  get('watchTitle').textContent=area==='water'?'浅瀬の3羽を見比べる':'手前の3頭と奥の群れを見比べる';
  index=0;
  ask();
 }
 panel.ontoggle=()=>{
  if(panel.open)run(false);
  else clearHighlight();
  updateHerd();
 };
 get('watchNext').onclick=()=>{index=(index+1)%tasks.length;ask()};
 function updateHerd(){
  if(area!=='plain'||current!==0)return;
  const flock=get('flock');
  if(!panel.open&&!get('scene').hasAttribute('data-migration')){
   flock.replaceChildren();return;
  }
  if(flock.childElementCount)return;
  // Offset the departures. The rear group follows the leaders without a timer.
  for(const [i,[x,y,width]] of [[4,59,7],[13,60,6],[38,60,7],[47,59,7],[56,61,6],[65,59,7]].entries()){
   const img=new Image();
   img.src='assets/safari/trail/'+(i%2?'zebra':'gnu')+'-step.webp';
   img.alt='';
   img.style.cssText='left:'+x+'%;bottom:'+y+'%;width:'+width+'%;--lag:'+(i<3?i*.43:2+i*.34)+'s';
   flock.append(img);
  }
 }
 document.addEventListener('safari-stop',stop);
 document.addEventListener('safari-season',updateHerd);
 stop();updateHerd();
}
