'use strict';
(()=>{
  const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
  const {catalog,allowed}=AquariumHabitat;
  const notes={
    AE15:'マツモの茎をたどろう。細かく分かれた葉が、茎のまわりを囲む様子を探せるかな？',
    AE16:'セキショウモの葉を上から下までたどろう。細長いリボンのような葉はどこから出ているかな？',
    AE17:'アヌビアスの葉はどんな形？ 流木の上から伸びる葉の幅に注目しよう。',
    AE18:'ミクロソリウムは水中で育つシダの仲間です。アヌビアスの見本と葉の長さや幅を比べよう。',
    AE19:'クリプトコリネの見本では、葉のふちや表面がどんなふうに波打っているかな？',
    AE20:'エキノドルスの葉が重なっているところを見よう。中心の葉と外側の葉はどの方向に伸びているかな？'
  };
  const files={AE15:'AE15',AE16:'AE16',AE17:'AE17',AE18:'AE18',AE19:'AE19',AE20:'sword-plant',AE06:'rock',AE07:'AE07',AE09:'AE09',AE11:'AE11',AE12:'root-wood',AE13:'AE13',AE14:'AE11'};
  const cache=new Map();
  function load(name){
    if(!cache.has(name)){
      const img=new Image();
      img.src='assets/aquarium/'+name+'.webp';
      cache.set(name,img.decode().then(()=>img));
    }
    return cache.get(name);
  }
  function gravel(id){
    const dark=id==='AE02',fine=id==='AE05';
    const gradient=g.createLinearGradient(0,421,0,540);
    gradient.addColorStop(0,'transparent');
    gradient.addColorStop(.55,dark?'#243436':fine?'#c4bfa1':'#838476');
    gradient.addColorStop(1,dark?'#101e22':fine?'#928468':'#535246');
    g.fillStyle=gradient;g.fillRect(0,421,960,119);
    let seed=347;
    const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let i=0;i<3800;i++){
      const x=rnd()*960,y=430+i/33,r=(fine?.9:dark?3:6)*(.3+rnd())*(y-400)/125;
      g.globalAlpha=Math.min(.84,(y-430)/70);
      g.fillStyle='hsl('+(dark?185:33)+' 15% '+((dark?10:fine?50:24)+rnd()*38)+'%)';
      g.beginPath();g.ellipse(x,y,r*1.4,r,rnd()-.5,0,Math.PI*2);g.fill();
      g.fillStyle='#ebffff66';g.fillRect(x-r*.5,y-r*.65,r,.65);
    }
    g.globalAlpha=1;
  }
  let serial=0,signature='';
  async function render({area,layout}){
    if(!['fresh','tropical'].includes(area))return;
    const key=JSON.stringify([area,layout]);
    if(signature===key)return;
    signature=key;
    const ticket=++serial;
    const chosen=Object.entries(layout).filter(([slot,id])=>allowed(area,id)&&catalog[id][1]===slot).map(([,id])=>id);
    const tropical=area==='tropical';
    const [bg,...props]=await Promise.all([load(tropical?'tropical':'stream'),...chosen.filter(id=>files[id]).map(async id=>[id,await load(files[id])])]);
    if(ticket!==serial)return;
    g.setTransform(1.2,0,0,1.2,0,0);
    g.drawImage(bg,0,0,960,540);
    if(chosen.includes(layout.bottom))gravel(layout.bottom);
    const plant=props.find(([id])=>notes[id]);
    if(plant){
      const [id,img]=plant;
      const floating=id==='AE15';
      const w=Math.min(225,(floating?258:330)*img.width/img.height),h=w*img.height/img.width;
      const x=floating?305:449,y=floating?289:467;
      if(!floating){
        g.fillStyle='#03282d70';g.beginPath();g.ellipse(x,y-3,w*.28,8,0,0,Math.PI*2);g.fill();
      }
      g.drawImage(img,x-w/2,y-h,w,h);
    }
    for(const [id,img] of props){
      if(notes[id])continue;
      const rock=catalog[id][1]==='stone',max=rock?236:id==='AE14'?185:340;
      const w=Math.min(max,208*img.width/img.height),h=w*img.height/img.width;
      const x=rock?252:685,y=rock?506:493;
      g.fillStyle='#041f2588';g.beginPath();g.ellipse(x,y-10,w*.43,10,0,0,Math.PI*2);g.fill();
      g.drawImage(img,x-w/2,y-h,w,h);
    }
    if(chosen.includes('AE27')){
      g.save();g.transform(1,0,-.5,1,220,0);
      for(const x of [258,311,427,440,701]){
        const ray=g.createLinearGradient(x-43,0,x+43,0);
        ray.addColorStop(0,'transparent');ray.addColorStop(.5,'#fffee226');ray.addColorStop(1,'transparent');
        g.fillStyle=ray;g.fillRect(x-43,0,86,540);
      }
      g.restore();
    }else if(chosen.includes('AE28')){
      const glow=g.createRadialGradient(480,40,0,480,40,540);
      glow.addColorStop(0,'#e9ffff75');glow.addColorStop(1,'transparent');g.fillStyle=glow;g.fillRect(0,0,960,540);
    }
    $('title').textContent=(tropical?'熱帯淡水':'日本の淡水')+'の環境観察';
    $('items').textContent=chosen.map(id=>catalog[id][0]).join('・')||'追加素材なし';
    $('plantNote').textContent=plant?notes[plant[0]]:'';
    $('prompt').hidden=!!plant;
    $('runner').hidden=plant?.[0]!=='AE16';
    if(!params.has('screen')){
      $('zoom').hidden=!plant;
      $('specimen').hidden=!plant||!zoomed;
      if(plant){
        $('leaf').src=plant[1].src;
        $('leaf').alt=catalog[plant[0]][0];
        $('leafTitle').textContent=catalog[plant[0]][0]+'　観察用イラスト（縮尺は種類ごとに異なります）';
      }
    }
    canvas.dataset.items=chosen.join(',');
    canvas.setAttribute('aria-label',$('title').textContent+'　'+$('items').textContent);
  }
  const params=new URLSearchParams(location.search);
  if(params.has('screen')){
    document.body.className='screen';window.applyTank=render;return;
  }
  const area=params.get('area')==='tropical'?'tropical':'fresh';
  const layout=params.has('bottom')?Object.fromEntries(params):area==='fresh'?
    {bottom:'AE01',stone:'AE06',wood:'AE11',light:'AE27'}:{bottom:'AE02',stone:'AE07',wood:'AE12',light:'AE28'};
  const pick=$('plant');
  pick.add(new Option('水草なし','none'));
  for(const id of Object.keys(notes))if(allowed(area,id))pick.add(new Option(catalog[id][0],id));
  if(!params.has('bottom'))layout.plant=params.get('plant')||(area==='fresh'?'AE15':'AE17');
  if(!Object.hasOwn(notes,layout.plant)||!allowed(area,layout.plant))layout.plant='none';
  pick.value=layout.plant;
  pick.onchange=()=>{
    layout.plant=pick.value;
    render({area,layout});
  };
  let before=false,zoomed=false;
  $('zoom').onclick=()=>{
    zoomed=!zoomed;
    $('zoom').setAttribute('aria-pressed',String(zoomed));
    $('zoom').textContent=zoomed?'拡大を閉じる':'水草を拡大';
    $('specimen').hidden=!zoomed;
    if(zoomed)$('specimen').scrollIntoView({block:'nearest'});
  };
  $('compare').onclick=()=>{
    before=!before;pick.disabled=before;
    $('compare').textContent=before?'配置後を見る':'配置前を見る';
    render({area,layout:before?{}:layout});
  };
  render({area,layout});
})();
