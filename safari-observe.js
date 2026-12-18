'use strict';

// Optional comparison illustrations, independent of population and growth.
const SAFARI_FAMILY={
 'safari-0':['zebra','子どもは、お母さんのしま模様を覚えます。','しまの向きは、顔・背中・足でどうちがうかな。'],
 'safari-1':['giraffe','生まれて約1時間で立って歩けるようになります。','首の長さと足の長さを見比べてみよう。'],
 'safari-2':['elephant','生まれたばかりのゾウは、鼻が短く、体に毛が生えています。','鼻や耳の形に注目しよう。'],
 'safari-3':['hippo','カバは、水の中でも陸の上でも子どもを産むことができます。','目や耳、鼻の穴は顔のどのあたりにあるかな。'],
 'safari-4':['rhinoceros','お母さんは、大きなネコの仲間やハイエナなどから子どもを守ります。','鼻の上の角に注目しよう。'],
 'safari-5':['leopard','子どもは、きょうだいやお母さんと追いかけっこをして遊びます。','背中やしっぽの模様はどんな形かな。'],
 'safari-6':['lion','ライオンは群れで暮らし、メスが協力して子育てをします。','この大人の絵はオスです。顔のまわりを見比べてみよう。'],
 'safari-7':['crocodilian','ワニの仲間には、卵や生まれた子どもを守るものがいます。','しっぽは、先にいくほどどうなっているかな。']
};
const SAFARI_REF='https://animals.sandiegozoo.org/animals/';
function safariJuvenile(id){
 return Object.hasOwn(SAFARI_FAMILY,id)?safariArt(id).replace('.webp','-young.webp'):'';
}
function safariIllustrate(node,o,mode,first,position,count){
 node.dataset.id=o.id;
 if(mode==='pair'&&count<=6){
  const back=Math.ceil(count/2),front=position>=back;
  const span=front?count-back:back;
  node.style.left=(50+((front?position-back:position)-(span-1)/2)*30)+'%';
  node.style.top=(front?83:58)+'%';
 }
 node.classList.add('safari-animal');
 const adult=artOrEmoji(o,'safari-picture');
 if((mode==='growth'||mode==='lineage')&&['calf','junior'].includes(o.lifeStage)&&safariJuvenile(o.id)){
  const junior=o.lifeStage==='junior';
  adult.src=junior?'assets/safari/trail/elephant-juvenile.webp':safariJuvenile(o.id);
  adult.alt=o.name+(junior?'の若い個体':'の子ども');
  adult.style.height=junior?'87%':'70%';
  node.dataset.safariStage=o.lifeStage;
 }
 node.append(adult);
 if(mode==='lineage'&&o.safariChild&&safariJuvenile(o.id)){
  const child=el('img','safari-young');
  child.src=o.safariChild==='grown'?safariArt(o.id):o.safariChild==='junior'?'assets/safari/trail/elephant-juvenile.webp':safariJuvenile(o.id);
  child.alt=o.name+'の次世代（'+({calf:'子ども',junior:'若い個体',grown:'おとな'})[o.safariChild]+'）';
  node.dataset.family='pair';node.dataset.descendant=o.safariChild;
  child.onerror=()=>{child.remove();delete node.dataset.family};
  node.append(child);
  return;
 }
 const src=safariJuvenile(o.id);
 if(!src||mode==='adult'||!['young','pair'].includes(mode)||(!first&&mode==='pair'))return;
 const pic=el('img','safari-young');
 pic.src=src;pic.alt=o.name+'の子ども';
 node.dataset.family=mode;
 pic.onerror=()=>{pic.remove();delete node.dataset.family};
 node.append(pic);
}
function safariCompare(prefix,seen){
 const select=$(prefix+'Animal'),card=$(prefix+'Panel');
 const list=items('safari').filter(a=>safariJuvenile(a.id)&&(!seen||seen.includes(a.id)));
 const key=list.map(a=>a.id).join(',');
 if(select.dataset.key===key)return;
 select.dataset.key=key;
 const old=select.value;
 select.replaceChildren(...list.map(a=>new Option(a.name,a.id)));
 if(list.some(a=>a.id===old))select.value=old;
 select.disabled=!list.length;
 const draw=()=>{
  if(!list.length){card.textContent='実在の動物を発見すると、子どもと大人の姿を見比べられます。';return}
  const id=select.value,[slug,fact,question]=SAFARI_FAMILY[id];
  const strip=el('div','safari-compare'),source=el('a','','出典　サンディエゴ動物園（英語）');
  source.href=SAFARI_REF+slug;source.target='_blank';source.rel='noopener noreferrer';
  for(const [title,path] of [['子ども',safariJuvenile(id)],['大人',safariArt(id)]]){
   const fig=el('figure'),pic=el('img');pic.alt=select.selectedOptions[0].text+'の'+title;pic.src=path;
   fig.append(pic,el('figcaption','',title));strip.append(fig);
  }
  const save=el('button','','見比べカードを保存（PNG）'),status=el('span','muted');
  status.setAttribute('role','status');
  save.onclick=async()=>{
   save.disabled=true;
   try{
    const canvas=await safariCard(list.find(a=>a.id===id));
    const png=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!png)throw Error('変換できませんでした');
    download('QuietQuest-'+id+'.png',png,'image/png');status.textContent='画像を作成しました。';
   }catch(e){status.textContent='画像を作成できませんでした。'}
   finally{save.disabled=false}
  };
  card.replaceChildren(strip,el('p','',fact),el('strong','',question),el('p','muted','絵の大きさの比率は実際とは異なります。2頭が親子とは限りません。'),source,el('br'),save,status);
 };
 select.onchange=draw;draw();
}
async function safariCard(item){
 const id=item.id,[slug,fact,question]=SAFARI_FAMILY[id];
 const [young,adult]=await Promise.all([safariJuvenile(id),safariArt(id)].map(loadLocalImage));
 if(!adult||!young)throw Error('画像なし');
 const canvas=el('canvas');canvas.width=1800;canvas.height=1200;
 const c=canvas.getContext('2d');
 function panel(x,y,w,h,fill,radius=0){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,radius);c.fill()}
 function text(value,x,y,size,width,color='#443729'){
  c.fillStyle=color;c.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';c.fillText(value,x,y,width);
 }
 panel(0,0,1800,1200,'#fcf7e9');panel(0,0,1800,22,'#ad5b24');
 text('QuietQuest   /   サファリの観察カード',75,91,32,900,'#904923');
 text(item.name,70,208,92,720);
 text('子どもと大人を見比べよう',1000,189,51,715);
 for(const [x,im,label] of [[75,young,'子ども'],[920,adult,'大人']]){
  panel(x,260,806,521,'white',32);
  const k=Math.min(720/im.naturalWidth,390/im.naturalHeight);
  const w=im.naturalWidth*k,h=im.naturalHeight*k;
  c.drawImage(im,x+(806-w)/2,685-h,w,h);
  c.textAlign='center';text(label,x+403,748,38,530);c.textAlign='left';
 }
 text(fact,78,870,44,1640);
 panel(74,915,1650,115,'#f6e3bd',20);text(question,110,990,43,1570);
 text('絵の大きさの比率は実際とは異なります。2頭が親子とは限りません。',78,1094,28,1640);
 text('出典　San Diego Zoo Wildlife Alliance　'+SAFARI_REF+slug,78,1153,25,1640);
 return canvas;
}
