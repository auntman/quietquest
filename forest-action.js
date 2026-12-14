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
