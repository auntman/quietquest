'use strict';
const SafariClass=(()=>{
 const entries=[["シマウマ", "zebra"],
  ["オグロヌー", "trail/S02"],
  ["ライオン", "lion"],
  ["チーター", "trail/S04"],
  ["トムソンガゼル", "trail/S05"],
  ["ダチョウ", "trail/S06"],
  ["イボイノシシ", "trail/S07"],
  ["ブチハイエナ", "trail/S08"],
  ["ゾウ", "elephant"],
  ["カバ", "hippo"],
  ["ワニ", "crocodile"],
  ["アフリカスイギュウ", "trail/S12"],
  ["ウォーターバック", "trail/S13"],
  ["サンショクウミワシ", "trail/S14"],
  ["クラハシコウ", "trail/S15"],
  ["アフリカハゲコウ", "trail/S16"],
  ["キリン", "giraffe"],
  ["インパラ", "trail/S18"],
  ["サイ", "rhino"],
  ["サバンナモンキー", "trail/S20"],
  ["ホロホロチョウ", "trail/S21"],
  ["ライラックニシブッポウソウ", "trail/S22"],
  ["ヒョウ", "leopard"],
  ["リカオン", "trail/S24"],
  ["ケープハイラックス", "trail/S25"],
  ["クリップスプリンガー", "trail/S26"],
  ["アヌビスヒヒ", "trail/S27"],
  ["セグロジャッカル", "trail/S28"],
  ["ラーテル", "trail/S29"],
  ["ツチブタ", "trail/S30"],
  ["アフリカタテガミヤマアラシ", "trail/S31"],
  ["シロエリハゲワシ", "trail/S32"],
  ["シタツンガ", "trail/S33"],
  ["レッチュエ", "trail/S34"],
  ["アフリカヘラサギ", "trail/S35"],
  ["オオフラミンゴ", "trail/S36"],
  ["ホオジロカンムリヅル", "trail/S37"],
  ["ハシビロコウ", "trail/S38"],
  ["アフリカレンカク", "trail/S39"],
  ["シュモクドリ", "trail/S40"],
  ["黄金のライオン", "trail/F01"],
  ["星紋のシマウマ", "trail/F02"],
  ["虹角のレイヨウ", "trail/F03"],
  ["天空のゾウ", "trail/F04"],
  ["草原を渡る大群", "trail/gnu-step"],
  ["水辺の親子", "elephant-young"],
  ["白いライオン", "trail/white"],
  ["黒いヒョウ", "trail/black"]];
 const zones=['草原','水辺','林','岩場','湿地','星空'];
 const backgrounds=['savanna','water','woods','trail/ridge','trail/marsh','trail/stars'];
 const url=file=>'assets/safari/'+file+'.webp';
 function restore(record){
  const t=record?.trial;
  if(record?.version!==1||t?.format!=='QQ-safari-lab-3'||t.start!==0||t.bonus?.start!==0)
   throw Error('授業用サファリの形式を確認してください');
  const s=SafariLab.restore(t);
  if(s.log.some(([m,r])=>m!=='auto'||r!=='fixed')||s.bonus.settings.some(n=>n!==1))
   throw Error('授業用の巡回設定が不正です');
  return s;
 }
 function save(r){
  if(!r.test&&r.mode==='continue')p.safari48={version:1,trial:structuredClone(SafariLab.exportTrial(r.safari48))};
 }
 function counts(s){return [...s.counts,...s.bonus.found.map(n=>Number(n>0))]}
 const blank=SafariLab.fresh();
 let journal;
 function book(){
  $('classWatch').hidden=!run?.safari48;
  if(run?.safari48&&!journal)journal=safariJournal(SafariLab,()=>run?.safari48||blank,()=>{
   if(run?.safari48&&!run.test&&run.mode==='continue'){save(run);persist(true)}
  },entries);
  journal?.refresh();
  if(!$('classBook').open)return;
  const s=run?.safari48||(p?.safari48?restore(p.safari48):SafariLab.fresh());
  const list=$('classList');
  list.replaceChildren();
  counts(s).forEach((n,i)=>{
   const id=i<40?SafariLab.code(i):(i<44?'F0'+(i-39):'E0'+(i-43));
   const row=el('div','',id+'　'+(n?(i>=40&&i<44?'幻想・':'')+entries[i][0]+' × '+n:'未発見'));
   if(n){
    const img=new Image(54,40);
    img.loading='lazy';img.alt='';img.style.objectFit='contain';img.src=url(entries[i][1]);
    row.prepend(img);
   }
   list.append(row);
  });
 }
 document.getElementById('classBook').ontoggle=book;
 function bonus(s){return s.bonus.found.flatMap((n,i)=>n&&n===s.total?[40+i]:[])}
 function award(r){
  const s=r.safari48;
  if(s.total>=10000){warn('先行版の上限に達しました。記録は保持されます。');return false}
  const i=SafariLab.step(s,'auto','fixed'),extra=bonus(s);
  r.auto++;r.world.total=s.total;
  const name=[i,...extra].map(k=>entries[k][0]).join(' ・ ');
  r.recent.unshift({name,emoji:'',rarity:SafariLab.levels[i],rarityLabel:zones[s.last],manual:false});
  r.recent.length=Math.min(5,r.recent.length);
  const filter=$('noticeFilter').value;
  r.discovery=filter==='none'||(filter==='rare'&&!extra.length&&SafariLab.levels[i]<2)?null:
   {text:name,serial:s.total,until:performance.now()+($('noticeSeconds').value==='auto'?4200:num('noticeSeconds',2,15,5)*1000)};
  if(!r.test&&r.mode==='continue'){save(r);persist(true)}
  book();draw(true);return true;
 }
 function frame(s,hide){
  const a=Math.max(0,s.last),ids=hide||!s.total?[]:[s.log.at(-1)[3],...bonus(s)];
  if(ids.includes(45)&&!ids.includes(8))ids.push(8);
  return {a,ids,total:s.total,size:counts(s).filter(Boolean).length};
 }
 function render(q,state){
  const f=state.safariFrame,w=q.querySelector('.world');
  let scene=w.querySelector('.classScene');
  if(!f){scene?.remove();return}
  if(!scene){scene=el('div','classScene');w.prepend(scene)}
  q.querySelector('.stageLabel').textContent='サファリ · '+zones[f.a]+(state.showCount?' · '+f.size+' / 48':'');
  const key=JSON.stringify(f);
  if(scene.dataset.key===key)return;
  scene.dataset.key=key;
  const sky=f.ids.find(i=>i>=40&&i<44);
  scene.style.backgroundImage='url('+url(['trail/sunset','trail/stars','trail/rainbow','trail/dawn'][sky-40]||backgrounds[f.a])+')';
  scene.replaceChildren();
  for(const i of f.ids){
   const img=new Image();
   img.alt=entries[i][0];img.dataset.slot=i;
   img.style.width=(i===45?16:f.ids.length>2?26:36)+'%';
   img.src=url(entries[i][1]);scene.append(img);
  }
 }
 return {restore,save,award,frame,render,book};
})();
