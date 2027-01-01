// Teaching scenes only. No changes to awards or clocks.
const InsectPond=(()=>{
 const rows=[
  ['bottom','水底','泥の色とヤゴの背中の色を比べよう。','腹の幅と脚の広がりを見よう。'],
  ['pause','浅い水中','水草の間で動きが止まるところを探そう。','背中のはねのもとはどこかな？'],
  ['dart','水中','細長いヤゴが向きを変える様子を追おう。','腹の先とはねのもとを探そう。'],
  ['sand','砂の底','砂に体を隠すと、どこが見えているかな？','頭の幅と腹の太さを比べよう。'],
  ['reed','水草の間','腹の先の葉のような部分を探そう。','ほかのヤゴと体の細さを比べよう。'],
  ['rise','水中','幼虫の頭にある曲がった大あごを探そう。','幼虫が息をするとき、水面に出すのはおしりだよ。大あごの反対側を見よう。'],
  ['wait','水草のそば','待ち伏せする幼虫の前脚に注目しよう。','獲物をつかむ脚と泳ぐ脚を比べよう。'],
  ['skim','水面','すべって止まったところの波紋を探そう。','長い脚が水面に広がる様子を見よう。'],
  ['stream','川底','石のそばを進む幼虫の背中をたどろう。','背中の節を頭から順に探そう。'],
  ['marsh','浅い水底','水草の根元にいる幼虫を探そう。','幼虫の脚は体のどのあたりかな？']
 ];
 function info(i,k){
  const row=rows[i-20];
  if(!row||k===4)return null;
  if(k===0)return [i===26?'stem':i>=28?'moss':'egg',i===26?'水面より上の茎':'卵の拡大見本',i===26?'卵のかたまりはどこについているかな？':'卵の形と長さに注目しよう。'];
  if(k===3)return [25,28,29].includes(i)?['bank','岸の土の中','水から上がって土の中で蛹になるよ。幼虫と形を比べよう。']:null;
  return [row[0],row[1],row[k+1]];
 }
 function show(node,i,k,src){
  const [move,place]=info(i,k);
  node.classList.add('pondStudy');
  node.dataset.action=move;
  const img=new Image();
  img.src=src;img.alt=place;img.className='pondYoung';
  node.replaceChildren(img);
 }
 return {info,show};
})();
