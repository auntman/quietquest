'use strict';
(()=>{
 const $=id=>document.getElementById(id),lab=InsectTrial,{species,materials}=InsectCandidates;
 const asset=file=>'assets/insects/trail/'+file+'.webp';
 const background=['flowers','woods','pond','grass','tropics','fantasy'];
 const hints=['モンシロチョウは発見前から見られる見本です。白いはねの模様を探そう。','木の幹と林の床を見比べよう。','左の流れと手前の池は別の環境です。','風を受ける草の高さを見比べよう。','地域ごとの展示を想定した架空の温室です。','架空の昆虫の庭です。実在の昆虫は別の区域に記録します。'];
 const stage=['卵','幼虫','蛹（さなぎ）','成虫'],art=['egg','larva','pupa','white'];
 const fantasy=['黄金のカブト','星翅のチョウ','水晶のホタル','六翅の花守'];
 const specials=['命のはじまり','水辺の光の舞','小さな社会'];
 let s=lab.fresh(crypto.getRandomValues(new Uint32Array(1))[0]),view=0;
 function btn(title,fn){
  const b=document.createElement('button');b.textContent=title;b.onclick=fn;return b;
 }
 function setPicture(img,key,alt){
  img.hidden=!key;
  if(key&&img.getAttribute('src')!==asset(key)){img.src=asset(key);img.alt=alt}
 }
 const tabs=lab.areas.map((name,i)=>{
  const b=btn(name,()=>{view=i;show()});b.append(document.createElement('span'));
  $('areas').append(b);$('route').add(new Option(name,i));return b;
 });
 const stages=stage.map((label,i)=>{
  const b=btn(label,()=>{
   $('stageName').textContent='モンシロチョウの'+label+'（見本）';
   setPicture($('detail'),art[i],label);$('zoom').showModal();
  });
  const pic=new Image();pic.src=asset(art[i]);pic.alt='';b.prepend(pic);$('steps').append(b);return b;
 });
 $('close').onclick=()=>$('zoom').close();
 function show(){
  const z=s.zones[view],locked=view>=s.open;
  tabs.forEach((b,i)=>{
   b.setAttribute('aria-pressed',String(i===view));
   b.lastChild.textContent=i<s.open?'Lv.'+s.zones[i].level+'　'+s.zones[i].visits+'回':'未解放・見本';
   $('route').options[i+2].disabled=i>=s.open;
  });
  $('area').textContent=lab.areas[view];
  $('badge').textContent=locked?'景観見本':(s.last?.a===view?'巡回中':'景観見本')+'　Lv.'+z.level;
  $('hint').textContent=hints[view];
  setPicture($('land'),background[view],lab.areas[view]);
  $('insect').hidden=view!==0;
  const images={0:'blossom',17:'log',24:'reed',15:'shrub'};
  const layers=z.placed.filter(j=>images[j]);
  for(const [n,id] of ['plant','second'].entries()){
   const j=layers[n];setPicture($(id),images[j],materials[j]?.[0]);
  }
  $('progress').textContent='通常 '+s.total+'回　候補 '+s.size+' / 50種';
  const last=s.last;
  $('last').textContent=last?(last.a===5?'幻想庭園を観察　／　':'')+lab.areas[last.b]+'　'+species[last.i][0]+'（'+species[last.i][1]+'）':'花畑から出発しよう。上の区域を選ぶと景色を見比べられます。';
  if(s.open<6){
   const [n,k,a,lv,g]=lab.requirements[s.open];
   $('next').textContent='次は'+lab.areas[s.open]+'。'+[n+'回',k+'種',a+'区域がLv.'+lv+'以上',g?'観察目標'+g+'件':''].filter(Boolean).join(' ＋ ');
  }else $('next').textContent='全区域を解放。Lv.5の区域 '+s.zones.filter(q=>q.level===5).length+' / 6';
  $('goals').textContent='試算上の観察目標　'+s.goals.map((v,i)=>(v?'達成 ':'未達 ')+['完全変態','不完全変態','訪花','集団行動'][i]).join(' ／ ');
  const {age,phase}=lab.life(s,0);
  stages.forEach((b,i)=>b.setAttribute('aria-current',i===phase?'step':'false'));
  $('age').textContent=phase<0?'見本を選ぶと拡大できます。発見後に別の個体の育成を開始します。':'育成中の個体　'+stage[phase]+'　／　経過 '+Math.floor(age/60)+'分';
  $('matTitle').textContent=lab.areas[view]+'の環境';
  $('placement').textContent=locked?'解放すると素材を集められます。':(z.manual?'手動配置':'自動配置')+'　所持 '+z.owned.length+'個　配置 '+lab.categories(z)+'カテゴリ';
  $('automatic').hidden=!z.manual;
  $('materials').replaceChildren(...z.owned.map(j=>{
   const on=z.placed.includes(j);
   const b=btn(materials[j][0]+' ・ '+(on?'配置中':'保管中'),()=>place(j));
   b.title=materials[j][1];b.setAttribute('aria-pressed',String(on));return b;
  }));
  $('album').textContent='試験図鑑　通常 '+s.size+' / 50　幻想 '+s.bonus[0].length+' / 4　特別 '+s.bonus[1].length+' / 3　素材 '+new Set(s.zones.flatMap(q=>q.owned)).size+' / 34';
  if($('album').parentNode.open)ledger();
 }
 function ledger(){
  const filter=$('lifeFilter').value,rows=[];
  let visible=0;
  species.forEach(([name,tier,check],i)=>{
   const row=document.createElement('span');
   if(!s.seen[i]){
    if(filter==='すべて'){row.textContent=lab.areas[Math.floor(i/10)]+'　？';rows.push(row)}
    return;
   }
   const {kind,steps,phase,left}=lab.life(s,i);
   if(filter!=='すべて'&&filter!==kind&&!(filter==='成虫になる前'&&left))return;
   const title=document.createElement('strong'),path=document.createElement('small');
   title.textContent=name+'　'+tier+'　'+s.seen[i]+'回';
   path.textContent=kind+'　'+steps.join(' → ');
   row.append(title,path,'育成　'+steps[phase]+(left?'　次の段階まで約'+left+'分':'')+(check?'　'+check:''));
   const [kindNote,hint]=InsectCandidates.notes[name];
   const note=document.createElement('small');
   note.className='fieldNote';note.textContent=kindNote+'　'+hint;
   row.append(note);
   rows.push(row);visible++;
  });
  $('lifeCount').textContent='発見済みのうち '+visible+'種を表示';
  $('ledger').replaceChildren(...rows);
  $('extras').textContent='幻想・特別の試算　'+(s.bonus.flatMap((list,k)=>list.map(i=>(k?specials:fantasy)[i])).join('、')||'未取得')+'。特別な翅の色は未確認のため保留中です。';
 }
 $('lifeFilter').onchange=ledger;
 $('album').parentNode.ontoggle=()=>{if($('album').parentNode.open)ledger()};
 function act(row){
  try{lab.act(s,row);return true}catch(e){$('last').textContent=e.message;return false}
 }
 function advance(n){
  if(s.total+n>10000||s.log.length+n>12000){$('last').textContent='試験の上限です。記録はJSONで保存できます。';return}
  for(let j=0;j<n;j++)if(!act([0,+$('route').value,+$('help').value]))return;
  view=s.last.a;show();
 }
 function place(j){if(act([1,view,j]))show()}
 $('automatic').onclick=()=>{if(confirm('この区域の素材をすべて自動配置に戻しますか？'))place(-1)};
 $('one').onclick=()=>advance(1);$('five').onclick=()=>advance(5);
 $('follow').onclick=()=>{view=s.last?.a??0;show()};
 $('still').onchange=()=>document.body.classList.toggle('still',$('still').checked);
 $('save').onclick=()=>{
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify({format:'QQ-insect-trial-1',seed:s.seed,log:s.log})],{type:'application/json'}));
  link.download='QuietQuest-insect-trial-'+s.total+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 $('load').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  const before=s,len=s.log.length;
  try{
   if(file.size>500000)throw Error();
   const next=lab.restore(JSON.parse(await file.text()));
   if(before!==s||len!==s.log.length)throw Error();
   if(len&&!confirm('現在の昆虫の試験記録を読み込んだ内容に切り替えますか？'))return;
   s=next;view=s.last?.a??0;
   const last=s.log.findLast(row=>row[0]===0);
   $('route').value=last?.[1]??-1;$('help').value=last?.[2]??1;
   show();$('message').textContent='試験記録を復元しました。';
  }catch{$('message').textContent='復元できません。現在の試験記録を維持しました。'}
 };
 show();
})();
