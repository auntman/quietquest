'use strict';

// The simplified game sequence is separate from botanical information.
const FLOWER_NOTES={
 'flowers-1':['tulipa','チューリップは球根から育てられます。','つぼみのときと開いたときで、花の形はどう変わるかな。'],
 'flowers-2':['','「小花」は、このゲームで小さな花をまとめた名前です。','中心とまわりで、どんな色のちがいがあるかな。'],
 'flowers-3':['helianthus-annuus','ヒマワリは、小さな花が集まって一つの大きな花のように見えます。','中心とまわりの花は、どこがちがうかな。'],
 'flowers-4':['hibiscus-rosa-sinensis','ハイビスカスの仲間には、花の中心に長い柱のような部分があります。','横から見ると、花びらより前に出ているのはどこかな。'],
 'flowers-5':['rosa','バラは木の仲間です。つるのように長く伸びるものもあります。','花びらが重なる様子を、中心から追ってみよう。'],
 'flowers-6':['hyacinthus-orientalis','ヒヤシンスは球根から育ち、香りの強い花を咲かせます。','小さな花がどのように並んでいるかな。'],
 'flowers-7':['nelumbo-nucifera','ハスには、水面に浮かぶ葉と、水面より上に出る葉があります。','水面から、葉と花がどんな高さにあるか見てみよう。']
};
const FLOWER_REFERENCE='https://plants.ces.ncsu.edu/plants/';
function flowerNote(id){
 const [slug,fact,question]=FLOWER_NOTES[id];
 const box=el('div','flower-note');
 box.append(el('b','',slug?'本物の植物の話':'ゲームの設定'),el('span','',fact),el('strong','',question));
 if(slug){
  const link=el('a','','出典　ノースカロライナ州立大学・植物図鑑（英語）');
  link.href=FLOWER_REFERENCE+slug+'/';link.rel='noopener noreferrer';link.target='_blank';
  box.append(link);
 }
 return box;
}
async function flowerPoster(item){
 const [slug,fact,question]=FLOWER_NOTES[item.id];
 const paths=FLOWER_STAGES.map(stage=>flowerArt(item.id,stage,item.flowerColor));
 const pictures=await Promise.all(paths.map(loadLocalImage));
 if(pictures.some(im=>!im))throw Error('イラストの読み込みに失敗しました。');
 const canvas=el('canvas');canvas.width=1800;canvas.height=1200;
 const ctx=canvas.getContext('2d');
 function panel(x,y,w,h,fill,r=0){
  ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
 }
 function text(value,x,y,size,width,color='#194d43',align='left'){
  ctx.fillStyle=color;ctx.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';ctx.textAlign=align;
  ctx.fillText(value,x,y,width);
 }
 function place(im,x,y,w,h){
  const k=Math.min(w/im.naturalWidth,h/im.naturalHeight);
  const a=im.naturalWidth*k,b=im.naturalHeight*k;
  ctx.drawImage(im,x+(w-a)/2,y+h-b,a,b);
 }
 panel(0,0,1800,1200,'#fcfaf2');
 panel(0,0,1800,20,'#23634e');
 text('QuietQuest   /   花の観察カード',78,97,32,650);
 text(item.name,76,237,100,1070);
 text(slug?'本物の植物の話':'ゲームの設定',82,336,32,600,'#94612a');
 text(fact,82,420,42,1100);
 panel(74,482,1088,152,'#e6efdc',28);
 text('観察してみよう',104,539,30,600);
 text(question,104,599,42,1028);
 place(pictures[3],1190,57,528,568);
 text('ゲームの中での育ち方',80,732,38,770);
 text('絵札と種袋は種類の目印です。実際の育て方とは異なります。',1718,729,26,935,'#4d665d','right');
 pictures.forEach((image,i)=>{
  const x=78+i*332;
  panel(x,770,314,320,'#ffffff',22);
  place(image,x+32,793,250,213);
  text(FLOWER_LABELS[FLOWER_STAGES[i]],x+157,1060,33,281,'#235a4b','center');
 });
 text(slug?'出典　NC State Extension　'+FLOWER_REFERENCE+slug+'/':'小花は特定の植物を指す名前ではありません。',80,1158,24,1620,'#465f56');
 return canvas;
}
async function exportFlowerCards(itemsToPrint,status,asPrint){
 if(!itemsToPrint.length||printBusy)return;
 status.textContent='観察カードを作成中…';
 if(asPrint)printBusy=true;
 try{
  if(!asPrint){
   const item=itemsToPrint[0],canvas=await flowerPoster(item);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('PNGに変換できませんでした。');
   download('QuietQuest-'+item.name+'-観察.png',blob,'image/png');
   status.textContent='観察カードを作成しました。';
   return;
  }
  const root=$('printRoot'),style=el('style');
  style.id='qqPageStyle';style.textContent='@page{size:A4 landscape;margin:10mm}';
  document.head.append(style);root.replaceChildren();
  for(const item of itemsToPrint){
   const sheet=el('section','qq-print-page');
   const card=await flowerPoster(item);
   card.style.cssText='display:block;width:100%;height:auto;max-height:185mm;object-fit:contain';
   sheet.append(card);root.append(sheet);
  }
  root.hidden=false;document.body.classList.add('qq-printing');
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  window.print();status.textContent='印刷用のカードを作成しました。';
 }catch(e){
  if(asPrint)cleanupCatalogPrint();
  status.textContent='作成できませんでした。'+e.message;
 }
}
function flowerPrintControls(row,item){
 const line=el('div','row'),label=el('label'),pick=el('input');
 pick.type='checkbox';pick.checked=true;pick.value=item.id;pick.className='flower-pick';
 label.append(pick,document.createTextNode('印刷に含める'));
 const button=el('button','','この花の観察カードを保存（PNG）');
 const status=el('span','muted');status.setAttribute('role','status');
 button.onclick=async()=>{
  button.disabled=true;
  try{await exportFlowerCards([item],status,false)}finally{button.disabled=false}
 };
 line.append(label,button,status);
 row.append(flowerNote(item.id),line);
}
function bindFlowerPrint(){
 $('flowerPrint').onclick=()=>{
  const w=p?.worlds.flowers;if(!w)return;
  const selected=new Set([...$('flowerGuide').querySelectorAll('.flower-pick:checked')].map(node=>node.value));
  const rows=flowerResidents(w).filter(item=>flowerLiving(item.id)&&selected.has(item.id));
  if(!rows.length){$('flowerPrintStatus').textContent='印刷する花を選んでください。';return}
  exportFlowerCards(rows,$('flowerPrintStatus'),true);
 };
}
