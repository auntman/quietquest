'use strict';
const FantasyTank=(()=>{
  const names={manta:'星紋のマンタ',prism:'虹色のクマノミ',moon:'月光クラゲ',dragon:'水晶竜アクアドラゴン'};
  const decor={AE33:'星砂',AE34:'月光岩',AE35:'虹色の光幕',AE36:'星雲珊瑚'};
  const areas=['fresh','tropical','reef','ocean','jelly'];
  const empty=()=>({visits:0,miss:0,rows:{},decor:{},cursor:0,day:false,color:false,rescue:'fixed'});
  const thresholds=[2,5,9,13];
  function status(report,f=empty()){
    const kinds=areas.reduce((n,k)=>n+report[k].kinds,0);
    const developed=areas.filter(k=>report[k].rank>=3).length;
    const open=report.total>=100&&kinds>=30&&developed>=3;
    const rank=open?1+thresholds.filter(n=>f.visits>=n).length:0;
    return {open,kinds,developed,rank,complete:rank===5&&areas.every(k=>report[k].rank===5)};
  }
  function target(report,f=empty()){
    const order=areas.slice(f.cursor).concat(areas.slice(0,f.cursor));
    const k=order.sort((a,b)=>Number(report[a].rank===5)-Number(report[b].rank===5)||report[a].count-report[b].count)[0];
    return k==='tropical'?'tour':k;
  }
  function candidates(f,complete){
    return Object.keys(names).filter(k=>!f.rows[k]&&(k==='dragon'?complete:k==='prism'?f.color:!f.day));
  }
  function visit(w,report,zone,rand=Math.random,now=Date.now()){
    if(!status(report,w.fantasy1).open)return '';
    const f=w.fantasy1??=empty();
    f.cursor=(areas.indexOf(zone==='tour'?'tropical':zone)+1)%areas.length;
    f.visits++;
    const {rank,complete}=status(report,f);
    let msg=thresholds.includes(f.visits)?'　幻想 Lv.'+rank:'';
    const pool=candidates(f,complete);
    if(pool.length){
      const chance=f.rescue==='gradual'?.1+.9*Math.min(15,f.miss)/15:
        f.rescue==='fixed'&&f.miss>=15?1:.1;
      if(rand()<chance){
        const id=pool[Math.floor(rand()*pool.length)];
        f.rows[id]=now;
        f.focus=id;
        f.miss=0;
        msg+='　＋'+names[id];
      }else f.miss=Math.min(15,f.miss+1);
    }
    const left=Object.keys(decor).filter(k=>!f.decor[k]);
    if(left.length&&rand()<.15){
      const id=left[Math.floor(rand()*left.length)];
      f.decor[id]=now;
      msg+='　＋'+decor[id];
    }
    return msg;
  }
  function validate(f){
    if(f===undefined)return;
    const dict=o=>o&&typeof o==='object'&&!Array.isArray(o);
    const valid=(o,table)=>dict(o)&&Object.entries(o).every(([k,v])=>Object.hasOwn(table,k)&&Number.isSafeInteger(v)&&v>0&&v<=8640000000000000);
    if(!dict(f)||!Number.isSafeInteger(f.visits)||f.visits<0||!Number.isInteger(f.miss)||f.miss<0||f.miss>Math.min(15,f.visits)||
      !Number.isInteger(f.cursor)||f.cursor<0||f.cursor>=5||typeof f.day!=='boolean'||typeof f.color!=='boolean'||
      !['fixed','off','gradual'].includes(f.rescue)||!valid(f.rows,names)||!valid(f.decor,decor)||
      (f.focus!==undefined&&(!Object.hasOwn(names,f.focus)||!Object.hasOwn(f.rows,f.focus)))||
      Math.max(Object.keys(f.rows).length+f.miss,Object.keys(f.decor).length)>f.visits)
      throw Error('幻想水槽の記録が不正です');
  }
  function frame(r,report,hide,active){
    const f=r.world.fantasy1||empty();
    return {zone:'fantasy',rank:status(report,f).rank,day:f.day,color:f.color,
      id:hide?null:f.focus||null,decor:hide?[]:Object.keys(f.decor),paused:!active};
  }
  function panel(w,report){
    const f=w.fantasy1||empty(),s=status(report,f);
    const text=$('fantasyInfo');
    text.textContent=s.open?'幻想 Lv.'+s.rank+'　有効観察 '+f.visits+'回'+(s.rank<5?' ／ 次は'+thresholds[s.rank-1]+'回':'')+
       '　幻想の抽選不発 '+f.miss+'回（上限15）':'幻想水槽の解放まで　自動発見 '+report.total+'/100回・実在 '+s.kinds+'/30種・Lv.3以上 '+s.developed+'/3水槽';
    $('fantasyControls').hidden=!s.open;
    $('fantasyControls').disabled=!!run&&!run.freshTank;
    const book=$('fantasyBook');
    const key=JSON.stringify([s,f,run?.zone]);
    if(book.dataset.key===key)return;
    book.dataset.key=key;
    for(const k of ['day','color','rescue']){
      const input=$('fantasy-'+k);
      const prop=k==='rescue'?'value':'checked';
      input[prop]=f[k];
      input.onchange=()=>update(k,input[prop]);
    }
    function update(k,value){
      if(run&&!run.freshTank)return;
      const world=run?.world||p.worlds.aquarium;
      (world.fantasy1??=empty())[k]=value;
      p.worlds.aquarium=structuredClone(world);
      persist(true);
      panel(world,report);
      if(run)draw(true);
    }
    const pool=candidates(f,s.complete);
    book.replaceChildren('幻想図鑑　'+Object.keys(f.rows).length+' / 4種');
    if(!s.open)return;
    for(const [id,name] of Object.entries(names)){
      const line=document.createElement('p');
      if(f.rows[id]){
        const a=document.createElement('a');
        a.textContent=name;
        a.href='./fantasy.html?fish='+id;
        a.target='_blank';a.rel='noopener';
        line.append(a,'　'+new Date(f.rows[id]).toLocaleString('ja-JP'));
        if(run?.freshTank&&run.zone==='fantasy'){
          const b=document.createElement('button');
          b.textContent='展示する';b.onclick=()=>update('focus',id);
          line.append(b);
        }
      }else line.textContent='未発見　'+(id==='dragon'?'全6水槽Lv.5':id==='prism'?'多彩な光':'夜')+(pool.includes(id)?'　抽選対象':'');
      book.append(line);
    }
    book.append('環境　'+(Object.keys(f.decor).map(k=>decor[k]).join('・')||'未獲得'));
  }
  return {decor,status,visit,validate,target,panel,frame,empty};
})();
