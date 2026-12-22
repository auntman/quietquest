'use strict';
(() => {
  if(params.has('screen'))return;
  const key = 'quietquest.trial.fresh.v1';
  const names = {medaka:'ミナミメダカ',oikawa:'オイカワ',kawamutsu:'カワムツ',dojo:'ドジョウ',tamoroko:'タモロコ'};
  const levels = ['卵','稚魚','成魚'];
  const stages = ['eggs','fry','adult'];
  const selector = byId('species');
  const info = byId('feedback');
  function read(){
    const raw = localStorage.getItem(key);
    if(raw === null) return {};
    const data = JSON.parse(raw);
    if(!data || Array.isArray(data) || typeof data!=='object') throw Error();
    for(const [id,row] of Object.entries(data)){
      if(!Object.hasOwn(names,id) || !Number.isSafeInteger(row.count) || row.count<1 ||
         !Array.isArray(row.steps) || row.steps.length!==Math.min(3,row.count) ||
         ![...row.steps,row.last].every(n=>Number.isSafeInteger(n)&&n>0&&n<8640000000000000)) throw Error();
    }
    return data;
  }
  function view(id,row){
    selector.value = id;
    choose(stages[row ? row.steps.length-1 : 2]);
  }
  function display(data){
    byId('total').textContent = Object.keys(data).length+' / 5種';
    const list = byId('book');
    list.replaceChildren();
    for(const [id,name] of Object.entries(names)){
      const row = data[id];
      const item = document.createElement('button');
      item.textContent = name+'　'+(row ? levels[row.steps.length-1]+'・'+row.count+'回' : '未記録');
      item.onclick = () => { view(id,row); byId('pond').scrollIntoView({block:'center'}); };
      if(row){
        [...row.steps,row.last].forEach((n,i)=>{
          const line = document.createElement('small');
          line.textContent = (i===row.steps.length ? '最終' : levels[i])+'　'+new Date(n).toLocaleString('ja-JP');
          item.append(line);
        });
      }
      list.append(item);
    }
  }
  function refresh(){
    try {display(read());}
    catch {info.textContent='試験記録を読み込めません。上書きしません。';}
  }
  window.addEventListener('storage',e=>{if(e.key===key)refresh();});
  refresh();
  byId('record').onclick = ()=>{
    const id = selector.value;
    if(id==='ayu'){info.textContent='アユは成魚の観察のみです。';return;}
    if(!Object.hasOwn(names,id)){info.textContent='１種を選んでください。';return;}
    try {
      const data = read();
      const row = data[id] ||= {count:0,steps:[]};
      row.last = Date.now();
      if(row.count===Number.MAX_SAFE_INTEGER) throw Error();
      row.count++;
      if(row.steps.length<3) row.steps.push(row.last);
      localStorage.setItem(key,JSON.stringify(data));
      display(data);
      view(id,row);
      info.textContent = names[id]+'の観察を記録しました。';
    }catch{info.textContent='保存できませんでした。試験記録を確認してください。';}
  };
  async function artwork(id){
    const img = new Image();
    if(stages.includes(id)){
      const svg = byId('pond').cloneNode(true);
      svg.querySelectorAll('image').forEach(node=>node.remove());
      svg.replaceChildren(svg.querySelector('defs'),byId('detail').cloneNode(true));
      svg.setAttribute('viewBox','0 -6 160 66');
      svg.setAttribute('width','960');
      svg.setAttribute('height','396');
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(svg));
    }else img.src=byId(id).getAttribute('href');
    await img.decode();
    return img;
  }
  byId('saveCard').onclick = async function(){
    const id = byId('detail').getAttribute('href').slice(1);
    const name = (selector.value==='ayu'?'アユ':names[selector.value])+'　'+levels[level];
    const ask=byId('question').textContent, note=byId('note').textContent;
    this.disabled=true;
    try{
      const image=await artwork(id);
      const plant=id==='eggs' ? new Image() : null;
      if(plant){plant.src='assets/aquarium/reeds.webp';await plant.decode();}
      const c=document.createElement('canvas');
      c.width=1440; c.height=960;
      const g=c.getContext('2d');
      g.fillStyle='#f5faf5';g.fillRect(0,0,1440,960);
      g.drawImage(byId('water'),0,0,1504,532,0,110,1440,510);
      g.fillStyle='#00344255';g.fillRect(0,110,1440,510);
      if(plant) g.drawImage(plant,60,110,650,510);
      const r=Math.min(960/image.width,400/image.height);
      g.drawImage(image,720-image.width*r/2,365-image.height*r/2,image.width*r,image.height*r);
      g.fillStyle='#09484c';
      g.font='bold 50px sans-serif';g.fillText(name,60,72);
      g.font='30px sans-serif';g.fillText('QuietQuest   /   淡水の観察',953,68,425);
      g.font='bold 42px sans-serif';g.fillText(ask,60,702,1320);
      g.font='34px sans-serif';
      let line='',y=771;
      for(const ch of note){
        if(g.measureText(line+ch).width>1300){g.fillText(line,60,y);line='';y+=49;}
        line+=ch;
      }
      g.fillText(line,60,y);
      g.font='26px sans-serif';g.fillText('気付いたこと　_______________________________________________________________',60,912);
      const blob=await new Promise(done=>c.toBlob(done,'image/png'));
      if(!blob)throw Error();
      const link=document.createElement('a');
      link.href=URL.createObjectURL(blob);
      link.download='QuietQuest-'+name.trim()+'.png';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),10000);
      byId('status').textContent=name+'のカードを作成しました。';
    }catch{byId('status').textContent='画像を読み込めません。もう一度お試しください。';}
    finally{this.disabled=false;}
  };
})();
