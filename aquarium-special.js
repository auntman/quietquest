'use strict';
const AquariumSpecial=(()=>{
  const entries={
    silver:['銀色の大群','大海原でマイワシの群れを観察','ocean','AQ31'],
    pair:['小さな共生の世界','サンゴ礁Lv.4以上でカクレクマノミがイソギンチャクの触手に入る様子を観察','reef','AQ21'],
    dance:['透明な舞踏会','柔らかな展示照明を使い、ミズクラゲの成体の群れを観察（光は水槽の照明です）','jelly','AQ41']
  };
  const empty=()=>({miss:0,rescue:'fixed',records:{}});
  function validate(s){
    if(s===undefined)return;
    const dict=x=>x&&typeof x==='object'&&!Array.isArray(x);
    if(!dict(s)||!dict(s.records)||!Number.isInteger(s.miss)||s.miss<0||s.miss>15||
      !['fixed','gradual','off'].includes(s.rescue)||Object.entries(s.records).some(([id,t])=>
        !Object.hasOwn(entries,id)||!Number.isSafeInteger(t)||t<1||t>=8640000000000000))
      throw Error('特別観察の記録が不正です');
  }
  function roll(w,key,random=Math.random,now=Date.now()){
    if(!Object.hasOwn(entries,key)||w.special1?.records[key])return '';
    const s=w.special1??=empty();
    const chance=s.rescue==='gradual'?.05+.95*s.miss/15:s.rescue==='fixed'&&s.miss>=15?1:.05;
    if(random()>=chance){
      s.miss=Math.min(15,s.miss+1);
      return '';
    }
    s.records[key]=now;
    s.miss=0;
    return '　特別観察「'+entries[key][0]+'」';
  }
  // The preview still contains the exhibit that ran during the completed interval.
  function observe(r){
    if(r.fantasyVisit||r.off||r.test||r.paused||!r.freshTank)return '';
    const frame=document.querySelector('#preview .freshViewport');
    const state=frame?.snapshot;
    if(!state||state.paused||state.zone!==r.zone||!state.id)return '';
    const key=frame.contentWindow?.observedScene;
    if(!Object.hasOwn(entries,key))return '';
    const [,,zone,id]=entries[key];
    if(state.zone!==zone||state.id!==id||!r.world[zone+'1']?.[id])return '';
    if(key==='dance'&&(!state.soft||state.life!=='adult'))return '';
    if(key==='pair'&&state.rank<4)return '';
    return roll(r.world,key);
  }
  function show(w){
    const panel=$('specialBook'),s=w.special1||empty();
    const normal=[w.freshTank1?.rows,w.tropical1,w.reef1,w.ocean1,w.jelly1].reduce((n,t)=>n+Object.keys(t||{}).length,0);
    const fantasy=Object.keys(w.fantasy1?.rows||{}).length;
    const count=Object.keys(s.records).length;
    const select=$('specialRescue');
    select.disabled=!!run&&!run.freshTank;
    select.value=s.rescue;
    select.onchange=()=>{
      if(run&&!run.freshTank)return;
      const world=run?.world||p.worlds.aquarium;
      (world.special1??=empty()).rescue=select.value;
      p.worlds.aquarium=structuredClone(world);
      persist(true);
    };
    const signature=JSON.stringify([s,normal,fantasy]);
    if(panel.dataset.signature===signature)return;
    panel.dataset.signature=signature;
    const title=document.createElement('h3');
    title.textContent='生き物と観察　'+(normal+fantasy+count)+' / 58枠';
    panel.replaceChildren(title,'通常 '+normal+'/50　幻想 '+fantasy+'/4　特別観察 '+count+'/4（1枠は承認待ち）');
    for(const [key,[name,hint,zone,id]] of Object.entries(entries)){
      const line=document.createElement('p');
      const date=s.records[key];
      line.textContent=name+'　'+(date?new Date(date).toLocaleString('ja-JP'):'未記録')+'　'+hint+' ';
      if(date){
        const link=document.createElement('a');
        link.href=(zone==='reef'?'./reef.html?':'./ocean.html?')+new URLSearchParams({fish:id,rank:5,...(key==='dance'?{jelly:1,soft:true}:{})});
        link.target='_blank';link.rel='noopener';link.textContent='観察見本';
        line.append(link);
      }
      panel.append(line);
    }
    panel.append('黄金の出会い　承認待ち・抽選対象外。現在の上限は57枠です。');
    const note=document.createElement('p');
    note.textContent='特別観察の連続不発 '+s.miss+'回（上限15）。未記録の場面が表示された自動発見時だけ抽選します。';
    panel.append(note);
  }
  return {validate,roll,observe,show};
})();
