'use strict';

const MBA_BASE='https://www.montereybayaquarium.org/animals-the-ocean/animals-a-to-z/';
const AQUARIUM_NOTES=[
 ['魚の例','小魚の例として、イワシの仲間は群れで動きます。','同じ向きに泳ぐ魚を見つけてみよう。',MBA_BASE+'pacific-sardine'],
 ['魚の例','熱帯魚の例として、クマノミの仲間はイソギンチャクの間で暮らします。','体を横切る白い帯はいくつあるかな。',MBA_BASE+'clownfish'],
 ['動物','サンゴは、植物のように見えても動物です。','枝のように分かれたところを探そう。','https://oceanservice.noaa.gov/facts/coral.html'],
 ['動物','カニの仲間は、からをぬいで大きくなります。','はさみのある脚と、ほかの脚を比べよう。','https://www.fisheries.noaa.gov/national/outreach-and-education/fun-facts-about-intriguing-invertebrates'],
 ['動物','タコの仲間は、うでと吸盤を使って海底を移動します。','うでの表と裏を見比べてみよう。',MBA_BASE+'two-spot-octopus'],
 ['動物','イカの仲間のダイオウイカには、8本のうでと、長い2本の触腕があります。','絵の中で長く伸びている部分を探そう。','https://ocean.si.edu/ocean-life/invertebrates/giant-squid-anatomy'],
 ['は虫類','ウミガメは空気を吸って呼吸します。','陸を歩くカメと、足の形を比べてみよう。','https://www.fisheries.noaa.gov/feature-story/10-tremendous-turtle-facts'],
 ['ほ乳類','イルカは、魚のようにえらを使わず、肺で空気を吸います。','背中と尾のひれは、向きがどうちがうかな。','https://oceanservice.noaa.gov/facts/dolphin.html'],
 ['ほ乳類','ヒゲクジラの仲間には、頭の上に呼吸のための穴が二つあります。','イルカと似ているところを探そう。','https://oceantoday.noaa.gov/graywhalemigration/'],
 ['植物','アマモは海の中で花を咲かせる植物です。','細長い葉がどこから伸びているかな。',MBA_BASE+'eelgrass'],
 ['水槽の飾り','飾り岩は、水槽に置く景観用のアイテムです。','岩にかくれられそうな生き物を探そう。','']
];
function aquariumNotes(item){
 const [kind,fact,ask,url]=AQUARIUM_NOTES[Number(item.id.slice(9))];
 const source=url.startsWith(MBA_BASE)?'Monterey Bay Aquarium':url.includes('si.edu')?'Smithsonian Ocean':'NOAA';
 return {kind,fact,ask,url,source};
}
function aquariumCompare(prefix,seen){
 const select=$(prefix+'Animal'),panel=$(prefix+'Panel');
 const list=items('aquarium').filter(a=>!seen||seen.includes(a.id));
 const key=list.map(a=>a.id).join(',');
 if(select.dataset.key===key)return;
 select.dataset.key=key;
 const old=select.value;
 select.replaceChildren(...list.map(a=>new Option(a.name,a.id)));
 if(list.some(a=>a.id===old))select.value=old;
 select.disabled=!list.length;
 select.onchange=()=>{
  const item=list.find(a=>a.id===select.value);
  if(!item){panel.textContent='発見すると観察メモが開きます。';return}
  const {kind,fact,ask,url,source}=aquariumNotes(item);
  const im=el('img','aquarium-closeup');
  im.src=aquariumArt(item.id);im.alt=item.name;
  panel.replaceChildren(im,el('b','',kind),el('p','',fact),el('strong','',ask),el('p','muted','イラストはイメージです。水槽の組み合わせと縮尺はゲーム用です。'));
  if(url){
   const a=el('a','','出典　'+source+'（英語）');
   a.target='_blank';a.rel='noopener noreferrer';a.href=url;
   panel.append(a,el('br'));
  }
  const button=el('button','','観察カードを保存（PNG）'),status=el('span','muted');
  button.onclick=async()=>{
   button.disabled=true;
   try{
    const canvas=await aquariumCard(item);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG');
    download('QuietQuest-'+item.id+'.png',blob,'image/png');
    status.textContent='観察カードを作りました。';
   }catch(e){status.textContent='画像を作成できませんでした。'}
   finally{button.disabled=false}
  };
  panel.append(button,status);
 };
 select.onchange();
}
async function aquariumCard(item){
 const {kind,fact,ask,url,source}=aquariumNotes(item);
 const art=await loadLocalImage(aquariumArt(item.id));
 if(!art)throw Error('画像なし');
 const canvas=el('canvas');canvas.width=1800;canvas.height=1200;
 const ctx=canvas.getContext('2d');
 const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const line=(s,x,y,size,w)=>{
  ctx.fillStyle='#113e52';ctx.font='bold '+size+'px "Noto Sans CJK JP",sans-serif';ctx.fillText(s,x,y,w);
 };
 fill('#eff9fa',0,0,1800,1200);fill('#15748b',0,0,1800,22);
 line('QuietQuest   /   水槽の観察カード',80,96,34,950);
 line(item.name,74,254,108,900);line(kind,84,339,46,820);
 const k=Math.min(790/art.width,490/art.height);
 ctx.drawImage(art,1300-art.width*k/2,322-art.height*k/2,art.width*k,art.height*k);
 fill('#fff',74,605,1652,162);line(fact,114,704,46,1572);
 fill('#caeae7',74,799,1652,190);line('観察してみよう',114,866,34,1400);line(ask,114,945,49,1572);
 line('絵はイメージです。水槽の組み合わせや体の大きさはゲーム用です。',80,1070,30,1640);
 if(url)line('出典　'+source+'　'+url,80,1144,24,1640);
 return canvas;
}
