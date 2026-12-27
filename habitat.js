'use strict';
(()=>{
  const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
  const {catalog,allowed}=AquariumHabitat;
  const files={AE06:'rock',AE07:'AE07',AE09:'AE09',AE11:'AE11',AE12:'root-wood',AE13:'AE13',AE14:'AE11'};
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
    for(const [id,img] of props){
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
  let before=false;
  $('compare').onclick=()=>{
    before=!before;
    $('compare').textContent=before?'配置後を見る':'配置前を見る';
    render({area,layout:before?{}:layout});
  };
  render({area,layout});
})();
