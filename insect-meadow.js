// Visual examples only. Stage numbers and observations stay in InsectTrial.
const InsectMeadow=(()=>{
 const questions=[
  ['後ろ脚の太さに注目しよう。','成虫のはねと見比べよう。'],
  ['頭の先から背中までの線をたどろう。','細長い体と後ろ脚を比べよう。'],
  ['頭の先はどんな形かな？','ショウリョウバッタと体の幅を比べよう。'],
  ['触角はどこから伸びているかな？','後ろ脚と前脚の太さを比べよう。'],
  ['細い触角を目で追ってみよう。','成虫と背中の形を比べよう。'],
  ['触角と体はどちらが長いかな？','後ろ脚の曲がる位置を探そう。'],
  ['丸みのある卵鞘（らんしょう）から幼虫が出る様子を見よう。','前脚を折りたたむ位置を探そう。'],
  ['枝についた卵鞘（らんしょう）の形を見比べよう。','胸と腹の幅を比べよう。'],
  ['巣の幼虫と働きアリの脚を比べよう。','体の曲がり方に注目しよう。'],
  ['長い触角をたどってみよう。','成虫の葉のようなはねと見比べよう。']
 ];
 function info(i,k){
  if(!questions[i-30]||k===4)return null;
  const mantis=i===36||i===37;
  if(!k)return ['egg',mantis?(i===36?'丸みのある卵鞘（らんしょう）。枝のどこを包んでいるかな？':'縦長の卵鞘（らんしょう）。枝に沿った形をたどろう。'):'卵の拡大見本'];
  if(k===3)return i===38?['cocoon','まゆの中で蛹になるよ。見えているのはまゆの外側だよ。']:null;
  return [mantis&&k===1?'hatch':['jump','bound','hop','run','feel','climb','reach','pose','brood','rock'][i-30],questions[i-30][k-1]];
 }
 function show(node,i,k,src,egg){
  const [action]=info(i,k);
  node.classList.add('meadowStudy');node.dataset.action=action;
  node.dataset.stage=k;
  node.replaceChildren();
  function add(path,cls,alt){
   const pic=new Image();pic.src=path;pic.className=cls;pic.alt=alt;node.append(pic);
  }
  if(action==='hatch'){
   add(egg,'case171','卵鞘');
   for(let n=0;n<3;n++)add(src,'young171 emerging'+n,'幼虫');
  }else add(src,'young171',k===3?'まゆ':k?'幼虫':'卵の見本');
 }
 return {info,show};
})();
