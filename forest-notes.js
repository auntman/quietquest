'use strict';

// A question about the picture, not an extra claim about the species.
const FOREST_QUESTIONS=Object.freeze({
 0:'長い耳と後ろあし。子どもにも見つかるかな？',
 1:'木の実を持つ前あしは、どんな形かな？',
 2:'子どもとおとなの耳やしっぽを比べよう。',
 3:'体のどこに白い模様が見えるかな？',
 4:'顔をふちどる羽の並びを目でたどろう。',
 6:'胸の模様を見つけたら、形を言葉で伝えよう。',
 9:'目のまわりと鼻の色を見比べよう。',
 10:'尾と体の長さを比べてみよう。',
 11:'草むらにいるとき、どの色が目立ちにくいかな？',
 12:'くちばしの先はどちらに曲がっているかな？',
 13:'目の上と下の模様を見比べよう。',
 14:'頭から尾の先まで、太さはどう変わるかな？',
 15:'背中のはねは、成長するとどう変わるかな？',
 16:'座る姿と歩く姿。前あしの使い方を比べよう。',
 17:'耳と角はどこにあるかな？　形を比べよう。',
 18:'鼻から目のまわりにかけての模様をたどろう。',
 19:'木から木へ移るとき、体のどこが広がるかな？',
 20:'顔の大きさに対して、目はどれくらいかな？',
 21:'頭、背中、おなか。どんな色を見つけた？',
 22:'背中とおなかで色が変わるところを探そう。',
 23:'あしが出るころ、尾はどうなっているかな？',
 24:'卵を包む泡と、その後の姿を比べてみよう。',
 25:'背中とおなかで、見える色はどう違うかな？',
 26:'横に歩くとき、あしはどう動くと思う？',
 27:'水に飛び込むとき、どこから入ると思う？',
 28:'おなかの色と尾の長さに注目しよう。',
 29:'頭の羽と翼の模様を言葉で伝えよう。',
 30:'水の中と外で、どんな動きができそうかな？',
 31:'小さな光を見つけやすいのは、どんな場所かな？',
 32:'ヤゴと成虫。あしのつき方や、はねを比べよう。',
 33:'尾の模様を付け根から先までたどろう。',
 34:'顔から体にかけて、毛の色はどう変わるかな？',
 35:'毛の色が変わっても、変わらない部分はどこ？',
 36:'前あしと後ろあしの間を見てみよう。',
 37:'白い模様が多いのは体のどの部分かな？',
 38:'木の幹を移動するとき、どこで体を支えるかな？',
 39:'くちばしの先と足先に似ているところはある？',
 40:'翼と尾の縞模様を見比べよう。',
 41:'体の横と尾にどんな色が見えるかな？',
 42:'頭のてっぺんとほおの色を比べよう。'
});
function forestPanels(id){
 if(id==='forest-35')return [['夏毛の例',forestArt(id,'summer')],['冬毛の例',forestArt(id,'winter')]];
 return FOREST_LIFECYCLES[id]?.steps.map(s=>[s.label,forestLifeImage(id,'summer',s.key)])||[['',forestArt(id,'summer')]];
}
// These panels compare poses, not ages. Keep life-cycle cards available.
const FOREST_SPIRIT_STORIES={
 'forest-43':'金色の光が集まると、キツネは大きな尾で前足を包みます。',
 'forest-44':'星空を見上げると、枝分かれした角の間に星が宿ります。',
 'forest-45':'月明かりの中で銀色の翼を広げ、そっと枝に舞い降ります。',
 'forest-46':'森を見守る大樹の根から、生命の光が広がります。'
};
const FOREST_POSE_NOTES={
 'forest-10':[[['オスの例'],['メスの例','pheasant-hen']],'顔の色と、背中のもようを比べよう。'],
 'forest-6':[[['成獣'],['見上げる子グマ','cub-look']],'胸の白いもようは、どんな形に見えるかな？'],
 'forest-43':[[['森を歩く'],['光を集める','fox-gold']],'座ったとき、尾の先はどこにあるかな？'],
 'forest-44':[[['森を見渡す'],['星を宿す','deer-stars']],'角と星の形を見比べよう。'],
 'forest-45':[[['枝で休む'],['舞い降りる','owl-moon']],'翼を広げると三日月はいくつ見えるかな？'],
 'forest-46':[[['森を見守る'],['生命の光','guardian-light']],'金色の光を根の先までたどってみよう。'],
 'forest-33':[[['立ち姿'],['歩く','copper-step'],['ついばむ','copper-peck']],'頭を下げたとき、尾はどこまで伸びているかな？'],
 'forest-34':[[['岩に乗る'],['跳ねる','marten-bound'],['地面を探る','marten-search']],'移動中の前足と後ろ足、尾の向きを見比べよう。'],
 'forest-37':[[['岩にとまる'],['種子を拾う','nut-pick'],['種子をくわえる','nut-seed']],'種子の大きさをくちばしの長さと比べよう。'],
 'forest-41':[[['枝にとまる'],['飛び移る','tail-flight']],'飛ぶときにも青い尾とわきの色が見えるかな？'],
 'forest-39':[[['翼を上げる'],['滑空','eagle-glide'],['旋回','eagle-bank']],'翼の先と後頭部の色を比べよう。'],
 'forest-40':[[['足を出す'],['滑空','hawk-glide'],['旋回','hawk-bank']],'尾と翼のしま模様を探そう。'],
 'forest-12':[[['着地','shrike-land'],['枝にとまる'],['尾を上げる','shrike-watch']],'尾の先がいちばん高くなるのはどの姿？'],
 'forest-13':[[['着地','bunting-land'],['枝にとまる'],['さえずる','bunting-song']],'くちばしと胸の向きを比べよう。'],
 'forest-22':[[['枝にとまる'],['翼を上げる','blue-up'],['翼を下げる','blue-down']],'翼の下の白い部分はどこかな？'],
 'forest-29':[[['枝で待つ'],['飛び込む','crest-dive'],['水面から上がる','crest-rise']],'長いくちばしの向きと翼の開き方を見比べよう。'],
 'forest-11':[[['草地に立つ'],['翼を上げる','lark-up'],['翼を下げる','lark-down']],'飛ぶときに翼の先はどう動くかな？'],
 'forest-18':[[['顔を上げる'],['土を掘る','dig']],'前足のつめに注目しよう。'],
 'forest-20':[[['活動中'],['冬眠中','winter-nest']],'丸くなったとき、鼻と尾はどこにあるかな？'],
 'forest-36':[[['枝にとまる'],['滑空する','sail']],'前足と後ろ足を広げると何が見えるかな？'],
 'forest-42':[[['足を伸ばす','tit-land'],['枝で休む','tit-rest']],'着地する前と後で、翼はどこにあるかな？'],
 'forest-28':[[['尾を下げる'],['尾を上げる','wag']],'尾の先と、地面についた足の高さを比べよう。'],
 'forest-38':[[['幹につかまる'],['頭を下にして進む','descend']],'頭の向きと、幹をつかむ足の位置を見よう。'],
 'forest-19':[[['木にとまる'],['滑空する','glide']],'前あしと後ろあしの間の膜と、尾の向きを比べよう。'],
 'forest-31':[[['昼の休息','firefly-day'],['夜の飛翔','firefly-flight']],'光っているのは体のどのあたり？　羽の開き方も比べよう。'],
 'forest-3':[[['夏毛で草を食べる','doe'],['冬毛で草を食べる','doe-winter']],'毛の色と白い斑点がどう変わるか比べよう。'],
 'forest-0':[[['耳を立てる','listen'],['草を食べる','graze'],['跳ぶ','leap']],'跳ぶとき、耳と後ろ足の向きはどう変わる？'],
 'forest-1':[[['木の実を持つ'],['幹を登る','climb']],'前足の開き方と、尾の位置を比べよう。'],
 'forest-2':[[['周りを見る'],['歩く','step-b'],['丸く休む','curl']],'歩くときと休むとき、尾の先はどこにある？'],
 'forest-4':[[['翼を閉じる'],['翼を広げる','wings']],'翼を広げると、どんな模様が見えるかな？'],
 'forest-27':[[['枝で待つ'],['飛び込む','dive'],['戻る','return']],'水面に向かうときと戻るとき、くちばしの向きは？']
};
async function forestNote(id,motion=false){
 const spirit=Object.hasOwn(FANTASY_ART,id);
 if(!spirit&&!Object.hasOwn(FOREST_ART,id))throw Error('対象外の記録です');
 const comparison=(motion||spirit)&&FOREST_POSE_NOTES[id];
 const [name,fact,url]=spirit?[items('forest').find(a=>a.id===id).name,FOREST_SPIRIT_STORIES[id],null]:FOREST_FIELD_GUIDE[id],area=forestAreaOf(id);
 const panels=comparison?comparison[0].map(([caption,file])=>[caption,file?forestActionSrc(file):forestArt(id,'summer')]):forestPanels(id);
 const pictures=await Promise.all([loadLocalImage('assets/forest/backgrounds/'+area.background+'.webp'),...panels.map(a=>loadLocalImage(a[1]))]);
 if(pictures.some(pic=>!pic))throw Error('画像を読み込めませんでした');
 const canvas=el('canvas');canvas.width=1440;canvas.height=960;
 const ctx=canvas.getContext('2d');
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)};
 const ink='#153d35',gold='#ffdc91';
 function type(text,x,y,size,max,color=ink,align='left',weight=600){
  ctx.font=weight+' '+size+'px sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(text,x,y,max);
 }
 rect('#faf6e9',0,0,1440,960);
 const bg=pictures.shift();
 ctx.drawImage(bg,0,bg.height*.3,bg.width,bg.height*.27,0,0,1440,190);
 rect('#062f29bd',0,0,1440,190);
 type(spirit?'神秘の森    /    幻想生物（架空）':comparison?'森の観察カード    /    動きを比べよう':'森の観察カード    /    実在の生き物',62,58,29,700,gold);
 type(name,58,143,66,870,'white');
 type('QuietQuest',1380,60,33,400,'white','right');
 type('ゲーム内の場所　'+area.name,1380,141,28,530,gold,'right');
 const width=1320/panels.length;
 pictures.forEach((pic,i)=>{
  const center=60+width*(i+.5),height=panels.length===1?372:318;
  const scale=Math.min((width-70)/pic.width,height/pic.height),w=pic.width*scale,h=pic.height*scale;
  ctx.drawImage(pic,center-w/2,213+(height-h)/2,w,h);
  type(panels[i][0],center,580,30,width-40,ink,'center');
  if(i&&!comparison)type('→',60+width*i,389,51,60,'#8f6a3b','center');
 });
 rect('#dce8d7',60,615,1320,2);
 type(spirit?'森の物語':'くらしのヒント',64,670,29,320,'#486952');
 type(fact,64,724,34,1310);
 rect(ink,0,765,1440,110);
 type('観察しよう',64,834,32,210,gold);
 type(comparison?comparison[1]:FOREST_QUESTIONS[id.slice(7)],286,835,39,1090,'white');
 type(spirit?'QuietQuest　星降る神秘の森':'資料　'+url,64,909,21,1305,ink,'left',400);
 type(spirit?'この生き物と物語はゲームのために創作したものです。':'絵は観察用のイメージです。大きさの比率やゲームでの成長時間は実際とは異なります。',64,944,21,1305,ink,'left',400);
 return canvas;
}
function forestNoteButton(tile,id){
 if(Object.hasOwn(FANTASY_ART,id)){
  tile.append(el('p','muted','幻想（架空）　'+FOREST_SPIRIT_STORIES[id]));
  forestSaveNoteButton(tile,id,true);
  return;
 }
 if(!Object.hasOwn(FOREST_ART,id))return;
 forestSaveNoteButton(tile,id,false);
 if(FOREST_POSE_NOTES[id])forestSaveNoteButton(tile,id,true);
}
function forestSaveNoteButton(tile,id,motion){
 const button=el('button','',Object.hasOwn(FANTASY_ART,id)?'幻想カードを保存（PNG）':motion?(id==='forest-10'?'雌雄の比較カードを保存（PNG）':id==='forest-6'?'親子の比較カードを保存（PNG）':'動き比べカードを保存（PNG）'):'観察カードを保存（PNG）'),status=el('small','muted');
 button.dataset[motion?'poseNote':'note']=id;button.type='button';status.setAttribute('role','status');
 button.onclick=async()=>{
  if(button.disabled)return;
  button.disabled=true;status.textContent='作成中…';
  try{
   const canvas=await forestNote(id,motion);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob)throw Error('PNG変換に失敗しました');
   if(button.isConnected){download('QuietQuest-'+id+(motion?'-motion':'')+'.png',blob,'image/png');status.textContent='保存を開始しました。'}
  }catch(e){status.textContent=e.message}
  finally{button.disabled=false}
 };
 tile.append(button,status);
}

// Match the existing lottery conditions, with no extra draws or saves.
function forestWatchHint(w,area,env){
 const [id,record]=Object.entries(SEASON_RECORDS).find(([,r])=>r.season===env.season);
 const destination=FOREST_AREAS.find(a=>a.key===record.area);
 const season=FOREST_SEASON_LABEL[env.season]+'の特別観察';
 let tip;
 if(w.seen.includes(id))tip='記録済み';
 else if(!env.open&&!forestUnlocked(w,destination))tip=destination.name+'の解放を目指そう';
 else if(area.key!==record.area)tip=destination.name+'を訪ねよう';
 else if(!w.seen.includes(record.base))tip='この場所で、手がかりになる生き物を探そう';
 else if(!seasonalEligible(w,area,env).length)tip='夕方か夜に観察しよう';
 else tip='条件がそろいました。次の自動発見で抽選の機会があります';
 if(area.key!=='secret')return season+'　'+tip;
 const candidates=fantasyEligible(w,env).filter(a=>!w.seen.includes(a.id));
 const clue=candidates.length?'未発見の幻想生物に出会える条件です':fantasyCount(w.seen)===4?'4種を発見済み':
  !w.seen.includes('forest-44')?'晴れた夜に訪ねよう':!w.seen.includes('forest-45')?'夜に訪ねよう':'通常4エリアをLv.3にしよう';
 return '神秘の森　'+clue+' ／ '+season+'　'+tip;
}

// Teacher view. No RNG and no writes to the world. Refresh only changed rows.
function forestChecklist(w,area,env){
 const levels=specialLevel(env),rows=[];
 const visit=a=>!env.open&&!forestUnlocked(w,a)?a.name+'を解放':a.key!==area.key?a.name+'へ移動':'';
 const help=(n,max)=>{
  const pct=Number((specialChance(env,n,max)*100).toFixed(1))+'%';
  if(env.assist===false)return pct+'（救済OFF）';
  return n>=max?'次の対象抽選で確定':pct+' ・ あと最大'+(max+1-n)+'回';
 };
 for(const [id,r] of Object.entries(SEASON_RECORDS)){
  const a=FOREST_AREAS.find(a=>a.key===r.area),done=w.seen.includes(id);
  const todo=[visit(a),env.season!==r.season?FOREST_SEASON_LABEL[r.season]+'に観察':'',
   !w.seen.includes(r.base)?'手がかりの生き物を発見':'',
   r.season==='summer'&&!['dusk','night'].includes(env.day)?'夕方か夜':''].filter(Boolean);
  rows.push([FOREST_SEASON_LABEL[r.season],done?r.name+'　記録済み':(todo.join(' ・ ')||'対象')+' ／ '+help(forestMissCount(w.seasonMisses?.[id]),levels.seasonMiss),done]);
 }
 const secret=FOREST_AREAS.find(a=>a.key==='secret');
 const conditions=['','晴れの夜','夜','通常4区域をLv.3にする'];
 const pool=fantasyEligible(w,env);
 for(const [i,id] of Object.keys(FANTASY_ART).entries()){
  const done=w.seen.includes(id);
  const todo=[visit(secret),pool.some(x=>x.id===id)?'':conditions[i]].filter(Boolean);
  rows.push(['幻想 '+(i+1),done?items('forest').find(a=>a.id===id).name+'　記録済み':todo.join(' ・ ')||'抽選対象',done]);
 }
 if(fantasyCount(w.seen)<4)rows.push(['幻想共通','未発見のいずれか　'+help(forestMissCount(w.fantasyMisses),levels.fantasyMiss),false]);
 return rows;
}
function renderForestChecklist(w,area,env){
 const box=$('forestChecklist'),rows=forestChecklist(w,area,env),key=JSON.stringify(rows);
 if(box.dataset.key===key)return;
 box.dataset.key=key;
 const list=el('dl','forest-checklist');
 for(const [label,note,done] of rows){
  const row=el('div',done?'recorded':'');
  row.append(el('dt','',label),el('dd','',note));list.append(row);
 }
 box.replaceChildren(list,el('p','muted','回数は未発見の候補があるときの自動抽選だけを数えます。現在の難易度での目安です。幻想の救済は4種で共通です。'));
}

// Only discovered entries in the current catalog and filter are browsable.
function forestZoomButton(tile,a){
 const button=el('button','forest-zoom-button','拡大して見る');
 button.dataset.forestZoom=a.id;
 button.setAttribute('aria-label',a.name+'を拡大して見る');
 button.onclick=()=>{
  const visible=new Set([...$('catGrid').querySelectorAll('[data-forest-zoom]')].map(b=>b.dataset.forestZoom));
  const list=items('forest').filter(x=>visible.has(x.id));
  const dlg=el('dialog','forest-zoom'),header=el('div','row spread'),title=el('h2'),
   close=el('button','','閉じる'),pic=el('img'),note=el('p'),choices=el('div','row'),
   controls=el('div','row spread'),prev=el('button','','前の記録'),next=el('button','','次の記録'),count=el('span');
  dlg.setAttribute('aria-label','森の発見図鑑');
  title.setAttribute('aria-live','polite');
  header.append(title,close);controls.append(prev,count,next);
  dlg.append(header,pic,choices,note,controls);
  let i=list.findIndex(x=>x.id===a.id);
  if(i<0)return;
  function show(delta){
   i=(i+delta+list.length)%list.length;
   const {id,name}=list[i],season=SEASON_RECORDS[id],fantasy=FANTASY_ART[id];
   title.textContent=name;
   count.textContent=(i+1)+' / '+list.length;
   note.textContent=season?'季節の特別観察（別種ではありません）　'+season.fact:
     fantasy?'幻想生物（架空）　星降る神秘の森':'実在の生き物　'+FOREST_QUESTIONS[id.split('-')[1]];
   const frames=forestPanels(id);
   if(id==='forest-10')frames[0][0]='オスの例';
   if(id==='forest-2')frames.push(['遊ぶ子ギツネ',forestActionSrc('kit-play')]);
   if(id==='forest-3')frames.push(['伏せる子ジカ',forestActionSrc('fawn-rest')]);
   if(id==='forest-3')frames.push(['冬毛',forestArt(id,'winter')]);
   for(const [label,file] of FOREST_POSE_NOTES[id]?.[0]||[]){
    const path=file?forestActionSrc(file):forestArt(id);
    if(!frames.some(f=>f[1]===path))frames.push([label,path]);
   }
   choices.replaceChildren();
   function select(index){
    const [label,path]=frames[index];
    pic.alt=name+(label?'　'+label:'');pic.src=path;
    [...choices.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(index===j)));
   }
   if(frames.length>1)frames.forEach(([label],j)=>{
    const b=el('button','',label||'基本の姿');b.onclick=()=>select(j);choices.append(b);
   });
   select(Math.max(0,frames.findIndex(f=>f[1]===forestArt(id))));
   dlg.scrollTop=0;
  }
  prev.disabled=next.disabled=list.length===1;
  prev.onclick=()=>show(-1);next.onclick=()=>show(1);
  dlg.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();if(choices.contains(e.target))close.focus();show(e.key==='ArrowLeft'?-1:1)}
  };
  close.onclick=()=>dlg.close();
  dlg.onclose=()=>dlg.remove();
  document.body.append(dlg);show(0);dlg.showModal();
 };
 tile.append(button);
}

// Reuse the world's discoveries only. Changing questions cannot award or save anything.
function forestObservationQuest(w){
 const prompts={
  'forest-10':'オスとメスの絵を比べて、顔と背中の違いを見つけよう。',
  'forest-2':'子ギツネが遊ぶとき、前足と尾はどちらを向いているかな？',
  'forest-6':'見上げる子グマの胸に、どんな形が見えるかな？',
  'forest-3':'立っている子ジカと伏せた子ジカで、脚の見え方を比べよう。'
 };
 const tasks=items('forest').filter(a=>w.seen.includes(a.id)&&Object.hasOwn(FOREST_ART,a.id))
  .sort((a,b)=>Number(!!prompts[b.id])-Number(!!prompts[a.id]))
  .map(a=>'図鑑で「'+a.name+'」を拡大しよう。'+(prompts[a.id]||FOREST_QUESTIONS[a.id.slice(7)]));
 tasks.push('観賞画面で同じ場所の朝と夜を比べ、光の変化を探そう。','観賞画面で季節を変え、森の色の違いを探そう。');
 const label=$('forestQuest');
 let index=Math.max(0,tasks.indexOf(label.textContent));
 label.textContent=tasks[index];
 $('forestQuestNext').onclick=()=>{index=(index+1)%tasks.length;label.textContent=tasks[index]};
}
