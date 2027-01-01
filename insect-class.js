'use strict';
// Separate, opt-in profile log. The independent trial's draw clock and JSON never enter this record.
const InsectClass=(()=>{
 const lab=InsectTrial,{species}=InsectCandidates,by=id=>document.getElementById(id);
 const regions=['共通','熱帯アメリカ','東南アジア','オーストラリア北東部','熱帯アフリカ'];
 const plants=['understory','bromeliad','rattan','tree-fern','ensete'];
 const artFor=(id,region)=>id===16?plants[region]||plants[0]:scenery[id];
 let cached=null,view=null;
 const code=i=>'INS'+String(i+1).padStart(2,'0');
 function blank(seed){return {s:lab.fresh(seed),events:[],focus:-1,clock:0}}
 function apply(session,row){
  const {s,events}=session;
  if(!Array.isArray(row)||row.length!==4||!row.every(Number.isSafeInteger)||events.length>=12000)throw Error('昆虫の授業ログが不正です');
  const [ms,op,id,value]=row;
  if(ms<s.time*1000-.01||ms>1e12)throw Error('昆虫の活動時間が不正です');
  const before=s.time;
  s.time=ms/1000;
  try{
   if(op===0||op===1){
    if(id<0||id>=50||![0,1].includes(value)||op===0&&value)throw Error('発見記録が不正です');
    lab.lessonDraw(s,value?id:null);
    if(s.last.i!==id)throw Error('昆虫の抽選記録が一致しません');
   }else if(op===2||op===3)lab.act(s,[op,id,value]);
   else if(op===4){
    if(value===-1&&!s.zones[id]?.manual)throw Error('自動配置済みです');
    lab.act(s,[1,id,value]);
   }else if(op===5&&id===4&&s.open>4&&s.zones[4].owned.includes(16)&&value>=0&&value<regions.length){
    session.region=value;
   }else throw Error('昆虫の記録種別が不正です');
  }catch(error){s.time=before;throw error}
  events.push(row);if(op<4)session.focus=id;else session.edited=true;
 }
 function restore(record){
  if(!['QQ-insect-lesson-1','QQ-insect-lesson-2'].includes(record?.format)||!Number.isInteger(record.seed)||record.seed<0||record.seed>4294967295||
   !Array.isArray(record.events)||record.events.length>12000||!Number.isSafeInteger(record.ms)||record.ms<0||record.ms>1e12)
   throw Error('昆虫50種の授業記録を確認してください');
  const a=blank(record.seed);
  for(const row of record.events){
   if(record.format==='QQ-insect-lesson-1'&&row?.[1]>=4)throw Error('旧形式に配置記録があります');
   apply(a,row);
  }
  if(record.ms<a.s.time*1000-.01)throw Error('昆虫の経過時間が不正です');
  a.clock=record.ms;a.s.time=a.clock/1000;
  return a;
 }
 function reset(){cached=view=null;by('insectLesson').hidden=true}
 function start(mode,test){
  return !test&&mode==='continue'&&p.insect50?restore(p.insect50):blank(crypto.getRandomValues(new Uint32Array(1))[0]);
 }
 function save(r){
  if(r.test||r.mode!=='continue')return;
  const a=r.insect50;
  p.insect50={format:a.edited?'QQ-insect-lesson-2':'QQ-insect-lesson-1',seed:a.s.seed,ms:Math.floor(a.clock),events:a.events.slice()};
  cached=p.insect50;view=a;
 }
 function checkpoint(r){if(!r.test&&r.mode==='continue'){save(r);persist(true)}}
 function options(a){
  const sel=by('specific'),old=sel.value;
  sel.replaceChildren(...species.slice(0,Math.min(5,a.s.open)*10).map(([name],i)=>new Option(name,code(i))));
  if([...sel.options].some(o=>o.value===old))sel.value=old;
  panel();
 }
 function current(){
  if(run)return run.insect50;
  if(!by('insect50').checked||!p?.insect50)return null;
  if(cached!==p.insect50){view=restore(p.insect50);cached=p.insect50}
  return view;
 }
 const phases=['卵','幼虫','脱皮後の幼虫','蛹','成虫'];
 let limit=8,notebookKey='';
 function notebook(a,f){
  const book=by('insectNotebook');
  book.hidden=!f;
  if(!f||!book.open)return;
  const key=[a.focus,f.generation,f.step,a.events.length].join('/');
  if(key!==notebookKey){limit=8;notebookKey=key}
  const line=by('insTimeline'),list=by('insHistory');
  line.replaceChildren();list.replaceChildren();
  const steps=f.steps.length===3?[0,1,2,4]:[0,1,2,3,4];
  for(const j of steps){
   const cell=document.createElement('div');
   if(j===f.step)cell.setAttribute('aria-current','step');
   const path=InsectClassArt[a.focus][j];
   if(path&&j<=f.step){
    const img=new Image();img.alt='';img.src='assets/insects/'+path+'.webp';cell.append(img);
   }
   cell.append(phases[j]+(f.records.at(-1)?.checks.some(c=>c.step===j)?' ✓':''));
   line.append(cell);
  }
  const unit=f.colony?'組':'世代';
  by('insHistoryTitle').textContent=species[a.focus][0]+' ・ 第'+f.generation+unit+'　観察した時点の累計育成時間（ゲーム内）';
  outer:for(let j=f.records.length-1;j>=0;j--){
   for(const c of [...f.records[j].checks].reverse()){
    if(list.childElementCount>=limit)break outer;
    const item=document.createElement('li');
    item.textContent='第'+(j+1)+unit+'　'+phases[c.step]+' ・ '+Math.floor(c.time/60)+'分'+(c.material==null?'':' ・ '+(beetle(a.focus)&&c.step===4?'区域の素材：':'')+InsectCandidates.materials[c.material][0]);
    list.append(item);
   }
  }
  by('insMore').hidden=list.childElementCount>=f.records.reduce((n,r)=>n+r.checks.length,0);
  if(!list.childElementCount)list.textContent='この昆虫の観察記録はまだありません。';
 }
 by('insectNotebook').ontoggle=()=>{if(by('insectNotebook').open)panel()};
 by('insMore').onclick=()=>{limit+=8;panel()};
 const beetle=i=>i===10||i===11;
 function beetleStudy(i,step,sap){
  const stag=i===11,home=stag?'朽ち木の中':'腐葉土の中';
  if(step===4)return sap?['樹液の出る幹','樹液に近づいたとき、口はどこにあるかな？']:['雑木林','樹液の出る幹が加わると、どこに向かうかな？'];
  if(step===3)return [stag?'朽ち木の中の蛹室':'土の中の蛹室',stag?'蛹の大あごを探そう。':'蛹の角と脚を探そう。'];
  return [home,step===0?'卵の形をたどってみよう。':step===1?'幼虫の頭と脚はどこかな？':'体の曲がり方と節を見比べよう。'];
 }
 const scenery=lab.scenery;
 const materialName=id=>InsectCandidates.materials[id][0];
 function arrange(op,zone,value){
  const a=run?.insect50;if(!a)return;
  try{apply(a,[Math.floor(a.clock),op,zone,value])}catch(e){warn(e.message);return}
  if(a.exhibit===zone+'-'+value&&op===4)a.exhibit='';
  checkpoint(run);options(a);draw(true);
 }
 function garden(a,f){
  const menu=by('insGarden'),compare=by('insCompare');
  menu.hidden=!a;
  compare.textContent=f?.placed&&!a.side?'環境と比べよう ・ '+materialName(f.material)+'　'+f.challenge:'';
  if(f?.adult&&beetle(a.focus))compare.textContent='';
  compare.hidden=!compare.textContent;
  const pick=by('insShow');
  by('insShowLabel').hidden=!run||!a;
  if(!a)return;
  const zones=a.s.zones.slice(0,a.s.open);
  const total=new Set(zones.flatMap(z=>z.owned)).size;
  const choices=zones.flatMap((z,i)=>z.placed.map(id=>new Option(lab.areas[i]+' ・ '+materialName(id),i+'-'+id)));
  pick.replaceChildren(new Option('昆虫の観察',''),...choices);
  pick.value=a.exhibit||'';
  by('insShowLabel').hidden=!run||!choices.length;
  by('insGardenTitle').textContent='環境のコレクション　'+total+' / '+InsectCandidates.materials.length+'種類';
  by('insGardenList').replaceChildren(...zones.map((z,i)=>{
   const row=document.createElement('p'),title=document.createElement('strong');
   title.textContent=(i===f?.zone?'観察中 ・ ':'')+lab.areas[i]+'　Lv.'+(z.level||1)+'　'+lab.categories(z)+'分類';
   row.append(title,document.createElement('br'));
   if(!z.owned.length)row.append('まだ素材がありません');
   else row.append(z.manual?'手動配置　':'自動配置　');
   if(run&&z.manual){
    const auto=document.createElement('button');auto.type='button';auto.dataset.auto=i;
    auto.textContent='すべて自動配置に戻す';auto.onclick=()=>arrange(4,i,-1);row.append(auto);
   }
   if(i===4&&z.owned.includes(16)){
    const label=document.createElement('label'),select=document.createElement('select');
    label.textContent='植生の見本（生息地の指定ではありません）';
    select.id='insRegion';select.disabled=!run;
    regions.forEach((name,n)=>select.add(new Option(name,n)));
    select.value=a.region||0;select.onchange=()=>arrange(5,4,+select.value);
    label.append(select);row.append(label);
   }
   for(const id of z.owned){
    const item=document.createElement('button'),placed=z.placed.includes(id);
    item.type='button';item.disabled=!run;item.dataset.slot=i+'-'+id;
    item.setAttribute('aria-pressed',String(placed));
    item.onclick=()=>arrange(4,i,id);
    item.className='insMaterial';
    if(scenery[id]){
     const img=new Image();img.loading='lazy';img.alt='';
     img.src='assets/insects/trail/'+artFor(id,a.region)+'.webp';
     item.append(img);
    }
    item.append(materialName(id)+(placed?' ・ 配置中':' ・ 保管中'));
    if(lab.leafQuestions[id]){
     item.classList.add('insTree');
     const question=document.createElement('small');
     question.textContent=lab.leafQuestions[id];item.append(question);
    }
    row.append(item);
   }
   return row;
  }));
 }
 function panel(){
  const box=by('insectLesson'),a=current(),sel=by('insectWatch');
  box.hidden=!by('insect50').checked;
  if(box.hidden)return;
  const f=a&&lab.field(a.s,a.focus);
  garden(a,f);
  const zone=f&&a.s.zones[f.zone];
  by('insectZone').textContent=f?lab.areas[f.zone]+'　Lv.'+zone.level+'　環境素材 '+zone.owned.length+'点　観察 '+f.records.reduce((n,r)=>n+r.checks.length,0)+'回':'';
  by('insectReport').textContent=a?'発見 '+a.s.size+' / 50種　区域 '+a.s.open+' / 6　有効育成 '+Math.floor(a.s.time/60)+'分':'50種版は「継続育成」で保存。図鑑・単発・テストは保存しません。';
  sel.replaceChildren(...species.flatMap(([name],i)=>a?.s.seen[i]?[new Option(name+' × '+a.s.seen[i],i)]:[]));
  if(f)sel.value=a.focus;
  by('insectPrompt').textContent=f?'第'+f.generation+(f.colony?'組':'世代')+'・'+f.steps[f.phase]+'　'+f.task+' '+(f.challenge||f.context):'発見すると観察課題が表示されます。';
  if(f){
   if(beetle(a.focus)){
    const [home,question]=beetleStudy(a.focus,f.step,zone.placed.includes(12));
    by('insectPrompt').textContent='第'+f.generation+'世代 ・ '+phases[f.step]+' ・ '+home+'　'+question;
   }
   if(InsectEarly.tasks[a.focus]&&!f.adult)by('insectPrompt').append(' '+InsectEarly.tasks[a.focus][f.step]);
   const study=InsectPond.info(a.focus,f.step);
   const meadow=InsectMeadow.info(a.focus,f.step)||InsectTropical.info(a.focus,f.step);
   if(meadow)by('insectPrompt').append(' '+meadow[1]);
   if(study)by('insectPrompt').append(' '+study[2]);
   const leaf=InsectLeaves[a.focus];
   if(InsectWoodStudy[a.focus]&&!f.adult)by('insectPrompt').append(' '+InsectWoodStudy[a.focus][f.step]);
   if(leaf&&[1,2].includes(f.step))by('insectPrompt').append(' 食草の例は'+leaf[1]+'。'+leaf[2]);
   if(f.adult&&InsectViews[a.focus])by('insectPrompt').append(' '+InsectViews[a.focus].at(-1));
   if(f.adult&&!f.ready)by('insectPrompt').append(f.checked?' 次の育成まであと'+f.wait+'分。':' 成虫の観察を記録しよう。');
  }
  const colony=f?.colony&&!!run;
  by('insColony').hidden=!colony;
  by('insSide').value=colony?a.side||'':'';
  if(colony){
   const [,kind,,task,role]=InsectNests[a.focus];
   const [,question,explanation]=InsectRooms[kind];
   const {level,checks}=insectNestRank(f);
   by('insColonyHint').textContent='巣の発展 '+level+' / 3 ・ 全組の観察 '+checks+'回'+(level<3?'（あと'+(level*2-checks)+'回で発展）':'');
   if(a.side){
    const inside=a.side==='in';
    by('insectPrompt').textContent=(inside?question:task)+' '+(inside?explanation:role)+'　観察記録は第'+f.generation+'組の'+phases[f.step]+'に共通です。';
   }
  }
  notebook(a,f);
  by('insectCheck').disabled=!run||!f||f.checked;
  by('insectCheck').textContent=f?.checked?'記録済み':'観察を記録';
  by('insectNext').disabled=!run||!f?.ready;
  if(run&&a?.exhibit){
   const [area,id]=a.exhibit.split('-').map(Number);
   by('insColony').hidden=by('insCompare').hidden=true;
   by('insectCheck').disabled=by('insectNext').disabled=true;
   by('insectZone').textContent=lab.areas[area]+' ・ '+materialName(id);
   by('insectPrompt').textContent=area===5?'物語の中の素材です。どこが光って見えるかな？':lab.leafQuestions[id]||'形や色を見比べよう。';
  }
 }
 function advance(r,seconds){
  const a=r.insect50,prior=Math.floor((a.s.time-(a.s.families[a.focus]?.at(-1)?.start??a.s.joined[a.focus]??0))/60);
  a.clock+=seconds*1000;a.s.time=Math.floor(a.clock)/1000;
  if(Math.floor((a.s.time-(a.s.families[a.focus]?.at(-1)?.start??a.s.joined[a.focus]??0))/60)!==prior)panel();
 }
 function award(r,manual,chosen){
  const a=r.insect50,s=a.s,selected=chosen===null?null:species.findIndex((_,i)=>code(i)===chosen);
  if(a.events.length>=12000||s.total>=10000){warn('昆虫50種の試験上限です。記録を保持します。');return false}
  if(selected!==null&&(!manual||selected<0||selected>=s.open*10))return false;
  lab.lessonDraw(s,selected);
  a.side="";a.exhibit="";
  const i=a.focus=s.last.i,[name,tier]=species[i],rarity=['N','UC','R','SR'].indexOf(tier);
  a.events.push([Math.floor(a.clock),manual?1:0,i,Number(selected!==null)]);
  r.world.total=s.total;
  if(manual)r.manual++;else r.auto++;
  r.recent.unshift({name,emoji:'',rarity,rarityLabel:lab.areas[s.last.b],manual});
  r.recent.length=Math.min(5,r.recent.length);
  const filter=by('noticeFilter').value;
  r.discovery=filter==='none'||filter==='rare'&&rarity<2?null:{text:name,serial:s.total,until:performance.now()+(by('noticeSeconds').value==='auto'?4200:num('noticeSeconds',2,15,5)*1000)};
  checkpoint(r);options(a);draw(true);return true;
 }
 function note(op){
  const a=run?.insect50;if(!a)return;
  const f=lab.field(a.s,a.focus);
  if(!f||(op===2?f.checked:!f.ready))return;
  try{apply(a,[Math.floor(a.clock),op,a.focus,op===2?f.step:f.generation])}catch(e){warn(e.message);return}
  checkpoint(run);panel();draw(true);
 }
 by('insectCheck').onclick=()=>note(2);
 by('insectNext').onclick=()=>{if(confirm('今の記録を残して次の卵から育てますか？'))note(3)};
 by('insect50').onchange=panel;
 by('insectWatch').onchange=()=>{const a=current();if(a){a.exhibit='';a.side='';a.focus=+by('insectWatch').value;panel();draw(true)}};
 by('insSide').onchange=()=>{
  const a=run?.insect50;
  if(!a||!lab.field(a.s,a.focus)?.colony)return;
  a.side=by('insSide').value;panel();draw(true);
 };
 by('insShow').onchange=()=>{
  const a=run?.insect50;if(!a)return;
  a.exhibit=by('insShow').value;panel();draw(true);
 };
 function frame(a,hide){
  if(!hide&&a.exhibit){
   const [area,id]=a.exhibit.split('-').map(Number);
   if(area<a.s.open&&a.s.zones[area]?.placed.includes(id))return {i:a.focus,size:a.s.size,area,material:id,region:id===16?a.region:undefined};
  }
  const i=a.focus,f=lab.field(a.s,i);
  const x={i,hide,size:a.s.size,step:f?.step??0};
  if(!hide&&a.side&&f?.colony){
   x.side=a.side;x.level=insectNestRank(f).level;
  }
  if(f&&!hide&&!x.side){
   x.layers=lab.layers(a.s.zones[f.zone],beetle(i)&&f.adult?12:f.material);
  }
  if(x.layers?.includes(16))x.region=a.region;
  return x;
 }
 function render(world,x,state){
  let box=world.querySelector('.insLessonScene');
  if(!x){box?.remove();return}
  const key=[x.i,x.step,x.hide,x.side,x.level,x.layers,x.area,x.material,x.region].join('/');

  if(!box){box=document.createElement('div');box.className='insLessonScene';world.append(box)}
  box.classList.toggle('low',state.motion==='still'||['light','still'].includes(state.habitatQuality));
  box.classList.toggle('paused',!!state.message?.pause||['一時停止','終了','準備中'].includes(state.status));
  if(box.dataset.key===key)return;
  box.dataset.key=key;
  const area=x.area??Math.max(0,Math.floor(x.i/10));
  box.style.background='center / cover url(assets/insects/trail/'+['flowers','woods','pond','grass','tropics','fantasy'][area]+'.webp)';
  if(!x.hide&&!x.side&&x.layers?.length){
   const base=box.style.backgroundImage;
   const plants=x.layers.filter(id=>scenery[id]&&!(beetle(x.i)&&id===(x.step===4?12:x.i===10?18:17))).slice(0,2).map((id,j)=>
    'url(assets/insects/trail/'+artFor(id,x.region)+'.webp) no-repeat '+(j?'right':'left')+' bottom / 24% auto');
   if(plants.length)box.style.background=[...plants,base+' center / cover'].join(',');
  }
  box.replaceChildren();
  if(x.hide||!species[x.i])return;
  const file=InsectClassArt[x.i][x.step];
  const picture=(parent,cls,path)=>{
   const pic=new Image();pic.src='assets/insects/'+path+'.webp';pic.alt='';pic.className=cls;parent.append(pic);
  };
  if(scenery[x.material]){
   picture(box,'insStill','trail/'+artFor(x.material,x.region));
   const label=document.createElement('span');
   label.textContent=lab.areas[area]+' ・ '+materialName(x.material)+(area===5?'（架空）':'')+(x.material===16&&x.region?' ・ '+regions[x.region]+'の例':'');
   box.append(label);return;
  }
  if(x.side&&InsectNests[x.i]){
   const [,kind,food,task]=InsectNests[x.i],inside=x.side==='in';
   const [brood,question]=InsectRooms[kind];
   const parent=document.createElement('div'),scene=document.createElement('div');
   parent.className='insColonyParent';
   scene.className='insNestScene'+(inside?' inside':'');scene.dataset.kind=kind;
   parent.append(scene);box.append(parent);
   if(!inside)picture(scene,'insNestHome','trail/'+({bumble:'moss',cutter:'ant'}[kind]||kind)+'-nest');
   picture(scene,'insNestFood','trail/'+(inside?brood:food));
   function add(job,slot){
    const holder=document.createElement('div');
    holder.className='insNest-'+job;holder.style.setProperty('--slot',slot);
    picture(holder,'insWorkerPic','trail/'+kind+'-worker');
    if(job==='worker'){
     const cargo=document.createElement('i');cargo.className='insNest-cargo';holder.append(cargo);
    }
    scene.append(holder);
   }
   for(let j=0;j<(inside?1:x.level);j++)add('worker',j);
   if(inside)add('nurse',0);
   const caption=document.createElement('span');
   caption.textContent=species[x.i][0]+(inside?' ・ 巣の中　':' ・ 巣の外　')+(inside?question:task);
   box.append(caption);return;
  }
  const detail=x.step===4&&InsectViews[x.i];
  const sap=x.layers?.includes(12);
  if(beetle(x.i)&&x.step<4){
   const chamber=document.createElement('div');
   chamber.className='insWoodLife insBeetleRoom';
   chamber.dataset.stage=x.step;
   chamber.dataset.kind=x.i===10?'soil':'timber';
   const id=x.i===10?18:17;
   if(x.layers?.includes(id))chamber.style.setProperty('--floor','url(assets/insects/trail/'+scenery[id]+'.webp)');
   picture(chamber,'insYoung',file);box.append(chamber);
  }else if(detail){
   const scene=document.createElement('div');
   if(area===0){
    scene.className='insflowerScene';scene.dataset.move=detail[2];
    picture(scene,'insflowerPlant','trail/'+detail[1]);picture(scene,'insflowerBug',file);
   }else if(area===3||area===4){
    scene.className='insfieldStage';scene.dataset.move=detail[1];
    scene.dataset.zone=area===3?'grass':'tropics';
    picture(scene,'fieldAdult',file);
   }else if(area===1){
    scene.className='inswoodStage';scene.dataset.move=detail[1];
    if(beetle(x.i)){
     scene.dataset.kind=x.i===10?'horn':'jaw';
     scene.dataset.move=sap?'sap':'wait';
    }
    picture(scene,'woodAdult',file);
   }else{
    scene.className='inswaterScene';scene.dataset.form=detail[0];
    scene.dataset.zone=x.i<25?'air':x.i<27?'deep':x.i===27?'surface':'night';
    const holder=document.createElement('div');holder.className='inswaterAnimal';
    picture(holder,'inswaterPic',file);scene.append(holder);
   }
   box.append(scene);
  }else if(file&&InsectEarly.tasks[x.i]&&x.step<4){
   const scene=document.createElement('div');
   InsectEarly.show(scene,x.i,x.step,'assets/insects/'+file+'.webp');box.append(scene);
  }else if(file&&InsectTropical.info(x.i,x.step)){
   const scene=document.createElement('div');
   InsectTropical.show(scene,x.i,x.step,'assets/insects/'+file+'.webp');box.append(scene);
  }else if(file&&InsectMeadow.info(x.i,x.step)){
   const meadow=document.createElement('div');
   InsectMeadow.show(meadow,x.i,x.step,'assets/insects/'+file+'.webp','assets/insects/'+InsectClassArt[x.i][0]+'.webp');
   box.append(meadow);
  }else if(file&&InsectPond.info(x.i,x.step)){
   const pond=document.createElement('div');
   InsectPond.show(pond,x.i,x.step,'assets/insects/'+file+'.webp');box.append(pond);
  }else if(file&&InsectLeaves[x.i]&&[1,2].includes(x.step)){
   const scene=document.createElement('div');scene.className='insFeeding';
   picture(scene,'insLeaf','trail/host-'+InsectLeaves[x.i][0]);
   picture(scene,'insLarva',file);box.append(scene);
  }else if(file&&InsectWoodStudy[x.i]&&[1,2].includes(x.step)){
   const habitat=document.createElement('div');
   habitat.className='insWoodLife '+(x.i<15?'decay':'below');
   picture(habitat,'insYoung',file);
   box.append(habitat);
  }else if(file)picture(box,'insStill',file);
  const text=document.createElement('span');
  text.textContent=species[x.i][0]+'　'+phases[x.step]+(InsectWoodStudy[x.i]&&[1,2].includes(x.step)?(x.i<15?' ・ 朽ち木の周り':' ・ 土の中'):'')+(InsectLeaves[x.i]&&[1,2].includes(x.step)?' ・ 食草の例　'+InsectLeaves[x.i][1]:'');
  if(beetle(x.i))text.append(' ・ '+beetleStudy(x.i,x.step,sap)[0]);
  const study=InsectPond.info(x.i,x.step);
  if(study)text.append(' ・ '+study[1]);
  const meadow=InsectMeadow.info(x.i,x.step);
  if(meadow&&['hatch','cocoon','egg'].includes(meadow[0]))text.append(' ・ '+(x.step===1?'卵鞘からふ化':x.step===3?'まゆの中':meadow[1]));
  if(x.i===45&&!x.step)text.append(' ・ 卵鞘');
  box.append(text);
 }
 function areaLabel(x){
  if(x.hide)return '';
  return (lab.areas[x.area??Math.floor(x.i/10)]||'昆虫の楽園')+' ・ 発見 '+x.size+' / 50種';
 }
 return {areaLabel,start,restore,reset,options,panel,award,advance,frame,render,save};
})();
