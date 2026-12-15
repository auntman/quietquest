// Display-only anchors in percentages of the unzoomed scene. Never edit resident data.
const FOREST_ACTIONS = {
 squirrel:{id:'forest-1',area:'beginning',prop:'trunk',support:[16,82,22,82],home:[24,80,8],
   poses:{climb:[22,80,7],down:[22,80,7]},hint:'木の実を持つ前足と、幹を登るときの前足を見比べよう。'},
 owl:{id:'forest-4',area:'deep-green',prop:'branch',support:[81,59,38],home:[75,49,7],
   poses:{wings:[75,49,13]},hint:'枝で休む姿と翼を広げる姿を比べよう。夜は翼を広げる間隔が短くなります。'},
 kingfisher:{id:'forest-27',area:'stream',prop:'branch',support:[19,58,38],mirror:true,home:[25,48,7],
   poses:{dive:[25,48,8],return:[25,48,9]},hint:'枝から水面へ向かうとき、長いくちばしはどちらを向くかな。'}
};
function forestActionPlan(objects,area){
 const action=Object.values(FOREST_ACTIONS).find(a=>a.area===area);
 const plan=[];
 if(action){
  const i=objects.findIndex(o=>o.id===action.id);
  if(i>=0)plan[i]=action;
 }
 return plan;
}
function forestActionSrc(name){return 'assets/forest/action/'+(name==='down'?'climb':name)+'.webp'}
function forestActionNode(o,a,s,env){
 const n=el('div','creature forest-art forest-action');
 n.dataset.id=o.id;n.dataset.serial=o.serial;
 forestArtMotion(n,o,s);
 const scale=env?.camera==='far'?.75:1;
 function picture(parent,src,[x,y,w,h],alt=''){
  const pic=el('img');
  pic.alt=alt;pic.src=src;
  Object.assign(pic.style,{left:x+'%',bottom:(100-y)+'%',width:w*(h||parent===n?1:scale)+'%',height:h?h+'%':'auto'});
  parent.append(pic);
  return pic;
 }
 const support=picture(n,forestActionSrc(a.prop),a.support);
 if(a.mirror)support.style.transform='translateX(-50%) scaleX(-1)';
 support.onerror=()=>{support.hidden=true;n.dataset.play='no'};
 const base=el('div','fa-track home');
 picture(base,forestLifeImage(o.id,env?.season||'spring',o.lifeStage),a.home,o.name);
 n.append(base);
 if(!['natural','active'].includes(s.motion)||['light','still'].includes(env?.quality))return n;
 const seconds=a===FOREST_ACTIONS.owl&&env?.day!=='night'?36:16;
 n.style.setProperty('--cycle',(s.motion==='active'?seconds*.75:seconds)+'s');
 base.style.setProperty('--pose','rest-'+Object.keys(a.poses)[0]);
 const ready=[support,base.firstChild];
 for(const [key,box] of Object.entries(a.poses)){
  const layer=el('div','fa-track '+key);
  layer.style.setProperty('--pose','fa-'+key);
  ready.push(picture(layer,forestActionSrc(key),box));
  n.append(layer);
 }
 if(a.mirror){
  const ripple=el('div','fa-track ripple');
  ripple.style.setProperty('--pose','fa-ripple');n.append(ripple);
 }
 Promise.all(ready.map(im=>im.decode())).then(()=>n.dataset.play='yes',()=>n.dataset.play='no');
 return n;
}
// Memorials use the quiet resting pose even during movement.
function drawForestAction(ctx,a,prop,animal,W,H,camera){
 function draw(im,[x,y,w,h],flip=false){
  const width=W*w/100*(im===animal&&camera==='far'?.75:1);
  const height=h?H*h/100:width*im.naturalHeight/im.naturalWidth;
  ctx.save();ctx.translate(W*x/100,H*y/100);if(flip)ctx.scale(-1,1);
  ctx.drawImage(im,-width/2,-height,width,height);ctx.restore();
 }
 draw(prop,a.support,a.mirror);draw(animal,a.home);
}

// Move a group together, preserving its height, family spacing and saved coordinates.
// Only repair conflicts with an encounter, leaving plant visitors at their host.
function forestActionLayout(objects,poses){
 const a=poses.find(Boolean);
 if(!a)return objects;
 const layout=objects.slice(),visited=new Set();
 function blocked(x,y){
  if(a===FOREST_ACTIONS.squirrel)return x<33&&y<94;
  if(a===FOREST_ACTIONS.owl)return Math.abs(x-75)<13&&y<68;
  return y<70?x>=16&&x<=46:x>=31&&x<=56;
 }
 for(const o of objects){
  if(visited.has(o.id)||o.id==='forest-15')continue;
  visited.add(o.id);
  const group=objects.map((v,i)=>v.id===o.id&&!poses[i]?i:-1).filter(i=>i>=0);
  if(!group.some(i=>blocked(objects[i].x,forestHeight(objects[i]))))continue;
  let shift=0,best=Infinity;
  for(let dx=-82;dx<=82;dx+=2){
   let cost=Math.abs(dx);
   for(const i of group){
    const x=objects[i].x+dx,y=forestHeight(objects[i]);
    if(x<9||x>91||blocked(x,y)){cost=Infinity;break}
    layout.forEach((other,j)=>{
     if(poses[j]||other.id===o.id)return;
     const distance=Math.hypot(x-other.x,(y-forestHeight(other))*.75);
     cost+=Math.max(0,13-distance)*15;
    });
   }
   if(cost<best){best=cost;shift=dx}
  }
  if(shift)for(const i of group)layout[i]={...objects[i],x:objects[i].x+shift};
 }
 return layout;
}

// Adult illustrations share a single foot anchor. CSS controls all the poses,
// including the return trip. Only the first adult of each species loads them.
const FOREST_GROUND={
 deer:{id:'forest-3',hint:'頭を下げたときの首の長さや、季節による毛の色を比べてみよう。'},
 hare:{id:'forest-0',frames:['graze','leap'],hint:'草を食べるときと跳ぶとき、後ろ足の曲がり方を比べてみよう。'},
 fox:{id:'forest-2',frames:['step-a','step-b','curl'],hint:'歩くときと丸くなって休むとき、しっぽはどこにあるかな。'}
};
function forestGroundNode(n,pic,o,visible,s,env){
 const deer=o.id==='forest-3';
 if(!deer&&o.id!=='forest-0'&&o.id!=='forest-2')return;
 const hare=o.id==='forest-0';
 if(o.lifeStage==='cub'){
  const parent=visible.find(a=>a.id===o.id&&a.serial===o.parentSerial);
  if(parent)n.dataset.cubSide=parent.x>o.x?'left':'right';
  return;
 }
 if(o.lifeStage==='leveret'||o.lifeStage==='fawn')return;
 const key=deer?'deer':hare?'hare':'fox';
 n.dataset.ground=key;
 if(!['natural','active'].includes(s.motion)||['light','still'].includes(env?.quality)||
    matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const family=visible.find(a=>a.lifeStage==='cub'&&a.parentSerial);
 const adult=(!hare&&family&&visible.find(a=>a.id===o.id&&a.serial===family.parentSerial))||
  visible.find(a=>a.id===o.id&&(!a.lifeStage||a.lifeStage==='grown'));
 const herd=deer?visible.filter(v=>v.id===o.id&&v.lifeStage!=='fawn'):[];
 if(deer?herd.indexOf(o)>=2:adult!==o)return;
 const cub=visible.find(a=>a.parentSerial===o.serial&&a.lifeStage==='cub');
 // Preserve the family gap. Leave room for the full stretched silhouette.
 function room(direction){
  let space=direction<0?o.x-9:91-o.x;
  for(const other of visible){
   if(o===other||Math.abs(forestHeight(o)-forestHeight(other))>12)continue;
   const distance=(other.x-o.x)*direction;
   if(distance>0)space=Math.min(space,distance-12);
  }
  return Math.max(0,space);
 }
 const left=cub?cub.x>o.x:room(-1)>=room(1);
 const span=Math.min(hare?6.3:5.16,room(left?-1:1));
 const stage=el('div','ground-stage');
 n.dataset.depart=left?'left':'right';
 const seconds=deer?18:hare?14:env?.day==='night'?15:20;
 n.style.setProperty('--ground-time',(s.motion==='active'?seconds*.8:seconds)+'s');
 stage.style.setProperty('--stride',(left?-1:1)*span*100/(hare?7.5:12)+'%');
 stage.style.setProperty('--face',left?'1':'-1');
 stage.style.setProperty('--back',left?'-1':'1');
 pic.classList.add('ground-home');
 n.replaceChild(stage,pic);stage.append(pic);
 const frames=deer?[env?.season==='winter'?'doe-winter':'doe']:FOREST_GROUND[key].frames;
 if(deer&&herd.indexOf(o)===1)n.style.setProperty('--forage-delay','calc(var(--ground-time)*-.5)');
 const layers=frames.map(name=>{
  const image=el('img','ground-frame '+name);
  image.alt='';image.src=forestActionSrc(name);stage.append(image);return image;
 });
 Promise.all([pic,...layers].map(im=>im.decode())).then(()=>n.dataset.ready='yes',()=>{
  stage.replaceWith(pic);pic.classList.remove('ground-home');
 });
}
function forestDemoLink(tile,id){
 const entry=Object.entries({...FOREST_ACTIONS,...FOREST_GROUND}).find(([,a])=>a.id===id);
 const focus=entry?.[0]||({'forest-16':'family','forest-26':'stone'})[id];
 if(!focus)return;
 if(FOREST_GROUND[focus])tile.append(el('p','muted','観察のヒント　'+entry[1].hint+'（ゲーム内の演出）'));
 const a=el('a','forest-demo-link','動きの見本を見る（別画面）');
 a.href='?view=demo&theme=forest&focus='+focus;a.rel='noopener noreferrer';a.target='_blank';tile.append(a);
}
