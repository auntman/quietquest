'use strict';
// Candidate numbers are local to this experiment. There is no legacy ID mapping.
const InsectTrial=(()=>{
 const {species,materials,pools}=InsectCandidates;
 const areas=['はじまりの花畑','樹液の雑木林','きらめきの水辺','風の草原','熱帯昆虫の森','光の幻想庭園'];
 const requirements=[[0,0,0,0,0],[12,3,1,2,0],[28,8,2,2,0],[48,13,2,3,1],[72,20,3,3,0],[100,30,3,3,2]];
 const tiers=['N','UC','R','SR'];
 // Derive progress from existing trial time. Never add rows to a save on inspection.
 const incomplete=new Set(InsectCandidates.incomplete);
 function life(s,i){
   const short=incomplete.has(species[i][0]);
   const steps=short?['卵','幼虫','成虫']:['卵','幼虫','蛹','成虫'];
   const times=short?[0,600,2400]:[0,600,2400,3600];
   const start=s.families[i]?.at(-1)?.start??s.joined[i];
   const age=start===null?-1:s.time-start;
   const phase=times.filter(t=>age>=t).length-1;
   return {kind:short?'不完全変態':'完全変態',steps,phase,age,
     left:phase<0||phase===steps.length-1?0:Math.ceil((times[phase+1]-age)/60)};
 }
 // Links are observation prompts only. They never change the lottery or growth rate.
 const links={
  6:[0,'花の中に入ったとき、体のどこに花粉がつきそう？'],
  8:[15,'葉の裏にアブラムシがいたら、どうやって見つけるかな？'],
  15:[8,'木の幹と成虫のはねの色を比べてみよう。'],
  16:[9,'葉が重なり合うと、林の明るさはどう変わるかな？'],
  20:[23,'水の中と空中で、獲物の捕まえ方はどう違うかな？'],
  21:[23,'池の中と水面の上で、食べ物の候補を一つずつ考えよう。'],
  23:[22,'流れの底で砂や泥にもぐると、獲物からどう見えるかな？'],
  25:[23,'池で見つけた獲物の食べ方を、幼虫と成虫で比べよう。'],
  32:[14,'イネ科の草とキク科の草では、どちらをより好むかな？'],
  33:[19,'落ち葉の下には、どんな食べ物が見つかりそう？'],
  34:[19,'落ち葉の周りで植物質と動物質の食べ物を一つずつ考えよう。'],
  35:[14,'草の葉とそこにいる虫、どちらも食べると何がよいかな？'],
  36:[15,'茂みの枝に卵の袋があったら、どんな形で見つかるかな？'],
  38:[27,'巣へ食べ物を運ぶ道を地面の上でたどってみよう。'],
  39:[15,'葉を食べる虫がいることを、どんな跡から探せそう？'],
  40:[16,'木の幹と地面で、成虫の食べ物を一つずつ探すとしたら？'],
  41:[16,'東南アジアの林を想像して、木陰と日なたを探そう。'],
  42:[16,'熱帯雨林の木漏れ日の中で体の色はどう見えるかな？'],
  43:[17,'朽ち木の中で幼虫は何を食べて育つかな？'],
  45:[16,'花のそばにいるとき、どんな姿なら獲物に気づかれにくいかな？'],
  47:[16,'木の葉と地面の果物を、それぞれどの段階で食べるかな？'],
  48:[16,'葉を運んだあと、巣の中では何を育てるのかな？'],
  49:[16,'木の幹と花で、どんな食べ物を探せそう？'],
  0:[0,'葉のふちに幼虫が食べた跡があるとしたら、どんな形かな？'],
  1:[3,'小さな葉を幼虫の目線で見てみよう。'],
  2:[1,'幼虫の色はミカンの若葉の上で目立つかな？'],
  3:[2,'ニンジンの細い葉に幼虫がいたら、どこを探す？'],
  4:[4,'スイバの葉と幼虫の色を比べてみよう。'],
  5:[5,'スミレの葉にいる幼虫を探すならどこを見る？'],
  7:[3,'花から花へ移ると、花粉はどこにつきそう？'],
  9:[7,'クチナシの葉にどんな食べ跡が残るかな？'],
  10:[18,'土の中に作る蛹の部屋にはどんな役割があるかな？'],
  11:[17,'朽ち木の中と外で、明るさはどう違うかな？'],
  12:[17,'幼虫が朽ち木を食べ進むと何が残るかな？'],
  13:[17,'幼虫の朽ち木と成虫の樹液、使い方はどう違う？'],
  14:[11,'ヤナギの枯れた部分と樹液の出る部分を比べよう。'],
  17:[12,'樹液を吸うとき、口をどう使うかな？'],
  18:[11,'幹の中に幼虫がいる手がかりは何かな？'],
  19:[8,'生きたクヌギと朽ち木のどちらに卵を産むかな？'],
  22:[24,'水から出るとき、茎につかまるのはなぜかな？'],
  24:[22,'流れの中で水草はどんな役に立ちそう？'],
  26:[24,'水面より上の茎で卵を守るのはどちらの親かな？'],
  27:[23,'水面の波からどんなことが分かるかな？'],
  28:[22,'幼虫が食べるカワニナはどこで探せそう？'],
  29:[20,'水の中から岸の土へ移るのはいつかな？'],
  30:[14,'草の葉と体の色を比べよう。'],
  31:[14,'細長い葉に沿うと、どこから見つけにくいかな？'],
  37:[15,'茂みで待つとき、前あしをどう構えるかな？'],
  44:[16,'葉と体の輪郭を比べてみよう。'],
  46:[6,'幼虫はどの部分を食べて育つかな？']
 };
 // Compare the drawings. A display layer does not establish diet or an egg-laying site.
 const adultCompare=[
  '白い翅と花の色は、どちらがよく目立つかな？',
  '黄色い翅は白い花と緑の葉のどちらに近い色かな？',
  '翅のふちとミカンの葉のふちを指でたどってみよう。',
  '翅の黒い線とニンジンの葉の細い線を比べよう。',
  'スイバの葉と翅の先は、どちらがとがって見える？',
  '翅の白い帯は、スミレの葉の色を背景にすると見つけやすいかな？',
  null,null,null,'クチナシの葉の上に重ねると、透明な翅から何が見えそう？',
  '角と体の色は、土の色とどう違うかな？',null,'大あごの曲がり方を朽ち木の輪郭と比べよう。',
  '朽ち木の色に近いのは、頭と背中のどちらかな？',
  '大あごとヤナギの枝を比べ、曲がり方の違いを探そう。',
  null,null,null,'白い点と黒い体は、木の幹の上でどう見えそう？',
  '背中のすじと幹の模様は、どちら向きにのびているかな？',
  '水面の色と腹の色は、どこが似ているかな？',
  '赤い腹がいちばん目立ちそうな水辺の色を探そう。',
  'ヨシの茎と細長い腹を、同じ向きに並べて想像しよう。',
  '腹のしま模様は、流れの明るい所と暗い所のどちらで目立ちそう？',
  '黒い翅の輪郭が見やすい場所を水辺の絵から探そう。',
  '水の中を進むときに使いそうなあしを探そう。',
  'ヨシにつかまるとしたら、どのあしが使えそう？',
  null,'流れの白い所と暗い所で、光の見え方を想像しよう。',
  '岸辺の土の色と、背中の色を比べよう。',
  null,null,'草の中にかくれるなら、体をどちらに向けるとよいかな？',
  '落ち葉に重なると、長い触角と体のどちらが見つけやすいかな？',
  '黒い体と落ち葉の色を比べてみよう。',
  '草の葉と重なると、長い後ろあしはどこまで見えそう？',
  '枝に似ているのは体のどの部分かな？',null,null,
  '葉のふちと、背中をおおう翅のふちを比べよう。',
  '長い角の先が見やすい背景を探そう。','角の先と林の枝の形を比べよう。','木漏れ日の中で体の色はどう見えそう？',
  '大あごと朽ち木の色は、どこが違うかな？',null,null,
  '白い翅の黒いすじと葉のすじを比べよう。',
  '青い翅のふちがはっきり見える背景はどこかな？',
  '運ぶ葉とまわりの葉を見比べるなら、どこに注目する？',
  '背中の白い模様が目立つ場所を林の絵から探そう。'
 ];
 function comparison(i,step,pair){
  if(step===4)return adultCompare[i]||pair[1];
  if(step===0)return [36,37,45].includes(i)?
   '卵を包む形と、背景にある形を見比べよう。':
   '卵の絵と似た色や形を、背景から探そう。';
  if(step===3)return '蛹の色は背景のどこに近いかな？ 輪郭をたどろう。';
  if(step===1&&[0,1,2,3,4,5,9,12,18,23,28,43,46].includes(i))return pair[1];
  const early=step===1;
  return [
   early?'幼虫の体の色と、植物の色を比べよう。':'幼虫の体のふしと植物の模様を見比べよう。',
   early?'木や土に似た色を幼虫の絵から探そう。':'幼虫の頭と体では、どちらが背景にまぎれそう？',
   early?'水辺の絵で、幼虫の輪郭が見やすそうな場所はどこ？':'幼虫の体を水辺の明るい所と暗い所に重ねて想像しよう。',
   early?'幼虫と草原の色の似ている所を探そう。':'草原の中で幼虫を探すなら、どんな形を目印にする？',
   early?'幼虫の色に似ている場所を林の絵から探そう。':'幼虫の体のふちと、林の中の形を比べよう。'
  ][Math.floor(i/10)];
 }
 function field(s,i){
  if(!Number.isInteger(i)||i<0||i>=species.length||!s.seen[i])return null;
  const l=life(s,i),zone=Math.floor(i/10),z=s.zones[zone],pair=links[i];
  const records=s.families[i]||[],generation=records.length||1;
  const current=records.at(-1),adult=l.phase===l.steps.length-1;
  const step=adult?4:l.phase===2?3:l.age>=1500?2:l.phase;
  const event=['産卵','孵化','脱皮','蛹化','羽化'][step];
  const material=pair?.[0],placed=pair&&z.placed.includes(material);
  const context=InsectCandidates.notes[species[i][0]][1];
  const task=[
   '卵が成長する場所には、どんな隠れ場所があるとよいかな？',
   '卵から出た幼虫と成虫では、体の形がどう違うかな？',
   '脱皮する前と後で、体の大きさはどう変わるかな？',
   '蛹を幼虫と比べよう。成虫になると何が変わるかな？',
   l.steps.length===3?'蛹を経ずに成虫になるまでの順を説明しよう。':'卵から成虫までの４つの段階を順に説明しよう。'
  ][step];
  const colony=[6,7,38,48].includes(i);
  const wait=Math.max(0,Math.ceil(((l.steps.length===3?2400:3600)+300-l.age)/60));
  return {...l,zone,generation,records,step,event,adult,task,context,challenge:placed?comparison(i,step,pair):null,colony,material,
   placed:!!placed,owned:z.owned.includes(material),checked:!!current?.checks.some(c=>c.step===step),
   wait,ready:adult&&!wait&&!!current?.checks.some(c=>c.step===4)};
 }
 function record(s,op,i,value){
  const f=field(s,i);
  if(!f||value!==(op===2?f.step:f.generation)||(op===2?f.checked:!f.ready))
   throw Error('育成段階や観察記録を確認してください');
  const rows=s.families[i]??=[{start:s.joined[i],checks:[]}];
  if(op===2)rows.at(-1).checks.push({step:f.step,time:s.time,material:f.placed?f.material:null});
  else rows.push({start:s.time,checks:[]});
 }
 const fresh=seed=>({seed,families:{},log:[],total:0,time:0,size:0,open:1,miss:0,
  seen:Array(50).fill(0),joined:Array(50).fill(null),goals:[false,false,false,false],
  bonus:[[],[]],misses:[0,0],zones:areas.map((_,i)=>({visits:0,last:0,types:0,level:i?0:1,owned:[],placed:[],manual:false}))});
 const categories=z=>new Set(z.placed.map(i=>materials[i][1])).size;
 function unlocked(s,i){
  const [n,k,z,lv,g]=requirements[i];
  return s.total>=n&&s.size>=k&&s.zones.slice(0,5).filter(a=>a.level>=lv).length>=z&&s.goals.filter(Boolean).length>=g;
 }
 function stream(s,id){
  let x=(s.seed^Math.imul(s.total+1,0x9e3779b1)^Math.imul(id,0x85ebca6b))>>>0;
  return ()=>{x=(x+0x6D2B79F5)>>>0;let t=Math.imul(x^x>>>15,1|x);
   t^=t+Math.imul(t^t>>>7,61|t);return ((t^t>>>14)>>>0)/4294967296};
 }
 function pick(list,r,weight=()=>1){
  let x=r()*list.reduce((sum,i)=>sum+weight(i),0);
  return list.find(i=>(x-=weight(i))<0)??list.at(-1);
 }
 function award(z,zone,r,guaranteed){
  const pool=pools[zone].filter(i=>!z.owned.includes(i));
  if(!pool.length)return;
  const newCategory=pool.filter(i=>!z.owned.some(j=>materials[i][1]===materials[j][1]));
  const id=pick(guaranteed&&newCategory.length?newCategory:pool,r);
  z.owned.push(id);
  if(!z.manual)z.placed.push(id);
 }
 function develop(s,i,r){
  const z=s.zones[i],v=z.visits;
  const target=i===5?1+[2,5,9,13].filter(n=>v>=n).length:
   v>=13&&z.types>=5&&categories(z)>=2?5:v>=9&&z.types>=4?4:v>=5&&z.types>=3?3:v>=2?2:1;
  while(z.level<target){z.level++;award(z,i,r,true)}
 }
 function route(s,mode,r){
  const ids=s.zones.map((_,i)=>i).slice(0,s.open);
  if(mode>=0)return mode;
  if(mode===-2)return pick(ids,r);
  const oldest=ids.filter(i=>s.total-s.zones[i].last>=29);
  const next=ids.find(i=>!s.zones[i].visits);
  if(next!==undefined)return next;
  const incomplete=ids.filter(i=>s.zones[i].level<5);
  return (oldest.length?oldest:incomplete.length?incomplete:ids).sort((i,j)=>s.zones[i].last-s.zones[j].last)[0];
 }
 function bonus(s,k,valid,r){
  const available=valid.flatMap((ok,i)=>ok&&!s.bonus[k].includes(i)?[i]:[]);
  if(!available.length)return;
  if(s.misses[k]>=15||r()<(k ? .05 : .10)){
   s.bonus[k].push(pick(available,r));s.misses[k]=0;
  }else s.misses[k]++;
 }
 // Accelerated trial only. Proxies are NOT species-specific biological requirements.
 function observe(s,a){
  const age=i=>s.joined[i]===null?-1:s.time-s.joined[i];
  const mature=(start,end,t)=>s.joined.some((_,i)=>i>=start&&i<=end&&age(i)>=t);
  const active=s.zones[a].placed.length>0;
  if(a===0&&active){
   s.goals[0]||=mature(0,5,3600);
   s.goals[2]||=mature(0,5,1);
   s.goals[3]||=mature(6,7,1);
  }
  if(active&&a===2)s.goals[1]||=mature(20,24,2400);
  if(active&&a===3){s.goals[1]||=mature(30,37,2400);s.goals[3]||=age(38)>0}
  const phase=Math.floor(s.total/4)%4,night=phase===3;
  if(a===5)bonus(s,0,[phase===2,night,night||s.total%7===0,s.zones.every(z=>z.level===5)],stream(s,3));
  bonus(s,1,[a===0&&age(2)>=3600&&age(2)%3600<600,a===2&&age(28)>0&&night,a===3&&age(38)>0],stream(s,4));
 }
 function draw(s,mode,help,selected=null,lesson=false){
  const r=stream(s,1),e=stream(s,2),a=route(s,mode,r);
  let b=a;
  if(a===5){
   const ids=[0,1,2,3,4];
   b=ids.sort((i,j)=>(s.zones[i].level===5)-(s.zones[j].level===5)||s.zones[i].visits-s.zones[j].visits)[0];
  }
  const ids=Array.from({length:10},(_,j)=>10*b+j);
  const weights=[55,25,15,5],extra=help===2?Math.min(80,s.miss*4):help===1&&s.miss>=20?80:0;
  const rates=weights.map((w,i)=>i<2?w*(80-extra)/80:w*(20+extra)/20);
  const tier=pick(tiers.filter(t=>ids.some(i=>species[i][1]===t)),r,t=>rates[tiers.indexOf(t)]);
  const i=selected??pick(ids.filter(j=>species[j][1]===tier),r,j=>s.seen[j]?1:4);
  if(help)s.miss=tiers.indexOf(tier)>1?0:s.miss+1;
  if(!lesson)s.time+=s.total?60:20;s.total++;
  s.zones[a].last=s.total;
  if(a===5){s.zones[a].visits++;develop(s,a,e)}
  const z=s.zones[b];z.visits++;
  if(!s.seen[i]++){s.size++;z.types++;s.joined[i]=s.time}
  if(e()<.15)award(z,b,e,false);
  develop(s,b,e);
  if(z.visits%5===0)award(z,b,e,true);
  observe(s,a);
  s.last={a,b,i};
 }
 function act(s,row){
  if(!Array.isArray(row)||!row.every(Number.isInteger)||row.length!==3||s.log.length>=12000)throw Error('操作を確認してください');
  const [op,a,x]=row;
  if(op===0&&a>=-2&&a<s.open&&x>=0&&x<=2&&s.total<10000)draw(s,a,x);
  else if(op===1&&a>=0&&a<s.open){
   const z=s.zones[a];
   if(x===-1){z.manual=false;z.placed=z.owned.slice()}
   else if(z.owned.includes(x)){
    z.manual=true;z.placed=z.placed.includes(x)?z.placed.filter(i=>i!==x):[...z.placed,x];
   }else throw Error('未取得の素材です');
   develop(s,a,stream(s,5));
  }else if(op===2||op===3)record(s,op,a,x);
  else throw Error('試験上限または未解放の区域です');
  while(s.open<6&&unlocked(s,s.open))s.zones[s.open++].level=1;
  s.log.push(row);
 }
 function restore(data){
  if(!['QQ-insect-trial-1','QQ-insect-trial-2'].includes(data?.format)||!Number.isInteger(data.seed)||data.seed<0||data.seed>4294967295||
   !Array.isArray(data.log)||data.log.length>12000)throw Error('昆虫専用の試験記録を選んでください');
  const s=fresh(data.seed);
  for(const row of data.log){
   if(data.format==='QQ-insect-trial-1'&&row?.[0]>=2)throw Error('旧形式に新しい操作があります');
   act(s,row);
  }
  return s;
 }
 function lessonDraw(s,selected=null){
  if(s.total>=10000||selected!==null&&(!Number.isInteger(selected)||selected<0||selected>=Math.min(s.open,5)*10))
   throw Error('授業の対象種または発見上限を確認してください');
  draw(s,selected===null?-1:Math.floor(selected/10),1,selected,true);
  while(s.open<6&&unlocked(s,s.open))s.open++;
 }
 // Only draw acquired scenery. Keep the observed habitat visible without changing save order.
 const leafQuestions=Object.freeze({
  8:'細長い葉のふちに、どんなぎざぎざがあるかな？',
  9:'葉のつけ根から先まで、どこがいちばん広いかな？',
  10:'葉のつけ根からのびる太いすじをたどろう。',
  11:'絵はシダレヤナギの例。葉の細さと枝の向きを見よう。'
 });
 const scenery=Object.freeze({0:'blossom',1:'host-citrus',2:'host-carrot',3:'host-trefoil',4:'host-sorrel',5:'host-violet',6:'parsonsia',7:'gardenia',8:'kunugi',9:'konara',10:'enoki',11:'willow',12:'kabuto-bark',13:'miscanthus',14:'tussock',15:'shrub',16:'understory',17:'log',
  18:'humus',19:'litter',20:'bank',21:'sand',22:'brook',23:'marsh',24:'reed',25:'river-stones',26:'pond-moss',27:'ant-nest',28:'bee-nest',29:'perch',30:'starflower',31:'moongrass',32:'prism-leaf',33:'glow-log'});
 function layers(zone,preferred,feeding=false){
  const ids=zone.placed.filter(id=>scenery[id]);
  const priority=id=>feeding&&id===0?2:id===preferred?1:0;
  ids.sort((a,b)=>priority(b)-priority(a));
  // Show one water type per scene. Pair it with a shelter or perch if available.
  const first=ids[0];
  if(first===22||first===23){
   const companion=first===22?25:29;
   const next=ids.includes(companion)?companion:ids.find(id=>id!==22&&id!==23);
   return next===undefined?[first]:[first,next];
  }
  return ids.slice(0,2);
 }
 return {leafQuestions,scenery,layers,field,life,fresh,act,areas,requirements,restore,unlocked,categories,lessonDraw};
})();
