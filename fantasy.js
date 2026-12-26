'use strict';
(()=>{
  const get=id=>document.getElementById(id);
  const exhibits=[
    ['manta','星紋のマンタ','翼の星模様と、あとに残る星の並びを見比べよう。','夜'],
    ['prism','虹色のクマノミ','頭から尾まで、どんな順に色が並んでいるかな？','多彩な光'],
    ['moon','月光クラゲ','傘の中に月の形を探してみよう。','夜'],
    ['dragon','水晶竜アクアドラゴン','角とひれを見比べよう。光を受けて輝くところはどこ？','全6水槽がLv.5']
  ];
  const menu=get('menu'), tank=get('tank');
  function refresh(){
    const night=get('time').selectedIndex===0, rainbow=get('lamp').selectedIndex===1;
    const eligible=[night,rainbow,night,get('max').checked];
    tank.className=[['','light','still'][get('mode').selectedIndex],rainbow?'rainbow':'',night?'':'day'].join(' ');
    get('result').textContent='抽選候補（試案）　'+(exhibits.filter((_,i)=>eligible[i]).map(x=>x[1]).join('・')||'なし');
  }
  function show(index){
    const [key,name,task,rule]=exhibits[index];
    tank.dataset.kind=key;
    get('animal').src='assets/aquarium/fantasy-'+key+'.webp';
    get('animal').alt=name;
    get('title').textContent=name;
    get('task').textContent=task;
    get('rule').textContent='出現条件の試案　'+rule;
    Array.from(menu.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
  }
  exhibits.forEach(([,name],i)=>{
    const b=document.createElement('button');
    b.textContent=name;
    b.onclick=()=>show(i);
    menu.append(b);
  });
  for(const id of ['time','lamp','mode','max'])get(id).onchange=refresh;
  refresh();
  show(Math.max(0,exhibits.findIndex(x=>x[0]===new URLSearchParams(location.search).get('fish'))));
})();
