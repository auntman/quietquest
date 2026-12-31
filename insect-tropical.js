// Stage examples only. No rewards, timers or writes.
const InsectTropical=(()=>{
 const rows=[
  ['curl','幼虫の頭と腹の色を比べよう。','脚は体のどちら側に集まっているかな？','オスの蛹の見本。角になる部分を探そう。'],
  ['grub','丸まった幼虫の頭を探そう。','体の節はどこで曲がるかな？','オスの蛹と成虫の角の向きを比べよう。'],
  ['wood','幼虫の頭と口を探そう。','幼虫の色と成虫の光沢を比べよう。','蛹の脚はどちらを向いているかな？'],
  ['timber','朽ち木と幼虫の色を見比べよう。','頭の近くの脚を探そう。','蛹の体の節と成虫の背中を比べよう。'],
  ['leaf','葉に似ている部分を探そう。','脚と腹のふちを比べてみよう。'],
  ['orchid','花びらのような部分はどこかな？','前脚の曲がり方を見よう。'],
  ['stripe','しま模様がどこまで続くかたどろう。','細い突起があるところを探そう。','金色の蛹の黒い点を探そう。'],
  ['brush','毛の長いところと短いところはあるかな？','体の模様を頭からたどろう。','蛹の輪郭をオオゴマダラと見比べよう。'],
  ['nursery','脚の見え方を働きアリと比べよう。','葉を運んで巣で育てる菌にも注目しよう。','脚の形がどこに見えるかな？'],
  ['scarab','頭と体の大きさを見比べよう。','体が曲がっている場所を探そう。','オスの頭の先を成虫の見本と比べよう。']
 ];
 function info(i,k){
  const r=rows[i-40];
  if(!r||k===4)return null;
  if(!k)return ['egg',i===45?'卵鞘（卵の入ったかたまり）':'卵の拡大見本'];
  if(k===3)return r[3]?[i===46?'gold':i===47?'jade':i===48?'nestPupa':'pupa',r[3]]:null;
  return [r[0],r[k]];
 }
 function show(node,i,k,src){
  const [action]=info(i,k);
  node.className='tropicStudy';node.dataset.action=action;node.dataset.stage=k;
  const pic=new Image();pic.src=src;pic.className='tropicYoung';
  pic.alt=['卵の見本','幼虫','幼虫','蛹'][k];
  node.replaceChildren(pic);
 }
 return {info,show};
})();
