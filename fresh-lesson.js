'use strict';
const FreshLesson = (() => {
  const names = {medaka:'ミナミメダカ',oikawa:'オイカワ',kawamutsu:'カワムツ',dojo:'ドジョウ',tamoroko:'タモロコ'};
  const ids = Object.keys(names);
  const stages = ['卵','稚魚','成魚'];
  function validateBook(book){
    if(book===undefined)return;
    const validTime = t=>Number.isSafeInteger(t)&&t>0&&t<8640000000000000;
    const validCount = n=>Number.isSafeInteger(n)&&n>=0&&n<1e9;
    if(!book||typeof book!=='object'||Array.isArray(book)||Object.entries(book).some(([id,r])=>
      !ids.includes(id)||!r||!validCount(r.auto)||!validCount(r.manual)||!(r.auto+r.manual)||
      !Array.isArray(r.steps)||r.steps.length!==Math.min(3,r.auto+r.manual)||!r.steps.every(validTime)||!validTime(r.last)))
      throw Error('淡水の授業図鑑を読み込めません。');
  }
  function show(world){
    const book=world.freshLesson1||{};
    const box=$('freshRecords');
    const signature=JSON.stringify(book);
    if(box.dataset.signature===signature)return;
    box.dataset.signature=signature;
    const lines=[document.createTextNode('淡水の授業図鑑　'+Object.keys(book).length+' / 5種')];
    for(const id of ids){
      const row=book[id];
      if(!row)continue;
      const stage=row.steps.length-1;
      const link=document.createElement('a');
      link.href='./aquarium-fresh.html?fish='+id+'&level='+stage;
      link.target='_blank';
      link.rel='noopener';
      link.textContent=names[id]+'　'+stages[stage]+'を観察 ↗';
      const entry=document.createElement('details');
      entry.dataset.fish=id;
      entry.open=!!box.querySelector('details[data-fish="'+id+'"][open]');
      const summary=document.createElement('summary');
      summary.textContent=names[id]+'・'+stages[stage]+'　自動 '+row.auto+'／手動 '+row.manual;
      entry.append(summary,link);
      [...row.steps,row.last].forEach((time,i)=>{
        const line=document.createElement('div');
        line.textContent=(i===row.steps.length?'最終':stages[i])+'　'+new Date(time).toLocaleString('ja-JP');
        entry.append(line);
      });
      lines.push(entry);
    }
    box.replaceChildren(...lines);
  }
  function advance(session,manual){
    if(!session.freshEnabled||session.off||session.test||session.theme!=='aquarium'||session.mode!=='continue')return;
    const book=session.world.freshLesson1||={};
    const count=id=>book[id]?book[id].manual+book[id].auto:0;
    const id=ids.reduce((a,b)=>count(a)<=count(b)?a:b);
    const r=book[id]||={manual:0,auto:0,steps:[]};
    if(count(id)>=999999999)return;
    r[manual?'manual':'auto']++;
    r.last=Date.now();
    if(r.steps.length<3)r.steps.push(r.last);
    session.discovery.text+=' ／ 淡水：'+names[id]+'・'+stages[r.steps.length-1];
    show(session.world);
  }
  return {advance,show,validateBook};
})();
