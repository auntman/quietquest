'use strict';
const questions=[
 '家の外で、家族がいっしょに過ごせそうな場所はどこかな。',
 '夜も歩きやすいように、どこに明かりがあるかな。',
 'お店が広がると、店先にどんな品物が増えたかな。',
 '校舎のほかに、どんな場所ができたかな。何に使えそうかな。',
 '救急車が止まっているのはどこかな。なぜそこが便利なのかな。',
 '改良したビルの屋上を見てみよう。どんな過ごし方ができるかな。',
 '駅の入り口から電車に乗るまで、どこを通るのかな。',
 '窓から見える展示物を見比べよう。何を調べてみたいかな。',
 'ビルの高さや形、明かりのつき方を見比べよう。'
];
const names=T.town[3].split('|').map(s=>s.slice(s.indexOf(' ')+1));
const nav=document.querySelector('nav'),sheets=document.querySelector('#sheets');
function add(parent,tag,text){
 const node=document.createElement(tag);
 if(text)node.textContent=text;
 parent.append(node);
 return node;
}
function card(i){
 const sheet=document.createElement('article');
 add(sheet,'h2',names[i]);
 add(sheet,'p',TOWN_FACTS[i]+'　／　QuietQuest　街づくりの見本');
 const grid=add(sheet,'div');
 if(i===8)grid.className='city';
 for(const level of i===8?[1]:[1,2,3]){
  const pair=add(grid,'section');
  if(i!==8)add(pair,'h3',['建設直後','改良','改良完了'][level-1]);
  for(const day of ['day','night']){
   const figure=add(pair,'figure'),time=day==='day'?'昼':'夜';
   figure.className=day;
   add(figure,'figcaption',time);
   const image=add(figure,'img');
   image.alt=names[i]+'の'+time;
   image.src=townArt('town-'+i,level,day,'painted');
  }
 }
 add(sheet,'aside',questions[i]);
 add(sheet,'small','絵はゲームの中の見本です。実際の建物とは異なります。');
 return sheet;
}
function show(){
 let i=TOWN_FILES.indexOf(location.hash.slice(1));
 if(i<0)i=0;
 Array.from(nav.children).forEach((a,j)=>a.setAttribute('aria-current',String(i===j)));
 sheets.replaceChildren(card(i));
 document.querySelector('#status').textContent='';
}
names.forEach((name,i)=>add(nav,'a',name).href='#'+TOWN_FILES[i]);
window.addEventListener('hashchange',show);
show();
async function printCards(all){
 const buttons=document.querySelectorAll('footer button');
 buttons.forEach(b=>b.disabled=true);
 const extra=all?names.map((_,i)=>card(i)):[];
 try{
  if(all){
   sheets.firstChild.hidden=true;
   sheets.append(...extra);
  }
  await Promise.all(Array.from(document.images,img=>img.decode()));
  window.print();
 }catch{
  document.querySelector('#status').textContent='絵を読み込めませんでした。ページを開き直してください。';
 }finally{
  extra.forEach(s=>s.remove());
  sheets.firstChild.hidden=false;
  buttons.forEach(b=>b.disabled=false);
 }
}
document.querySelector('#saveOne').onclick=()=>printCards(false);
document.querySelector('#saveAll').onclick=()=>printCards(true);
