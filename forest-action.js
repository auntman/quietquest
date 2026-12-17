// Display-only anchors in percentages of the unzoomed scene. Never edit resident data.
// Alternate illustrations are decorative. Keep the original in flow until decoding succeeds.
function forestSpirit(n,o,arriving){
 const pose=FOREST_POSE_NOTES[o.id][0][1][1];
 if(!arriving)n.style.setProperty('--phase',({ 'forest-43':5,'forest-44':10,'forest-45':0,'forest-46':15 })[o.id]+'s');
 const light=el('i','forest-aura');
 light.setAttribute('aria-hidden','true');
 const alt=el('img','spirit-pose');
 alt.alt='';alt.src=forestActionSrc(pose);
 n.append(alt,light);
 if(arriving||o.serial==='sample-45')n.dataset.arrive='yes';
 alt.decode().then(()=>{
  if(alt.parentNode===n)n.dataset.spirit=pose;
 },()=>alt.remove());
}
const FOREST_ACTIONS = {
 copper:{id:'forest-33',layer:22,area:'sky',sprite:'copper-step',home:[32,89,17],reserve:[36,85,11],diurnal:true,
   poses:{'copper-peck':[37,89,17]},hint:'地面をついばむとき、長い尾の先と頭の高さを比べよう。'},
 marten:{id:'forest-34',area:'sky',sprite:'marten-search',prop:'forage',support:[51,92,8],home:[70,91,14],reserve:[61,88,12],
   poses:{'marten-bound':[70,91,16]},hint:'落ち葉のそばで鼻を下げる姿と、跳ねて移動する姿を比べよう。'},
 nutcracker:{id:'forest-37',area:'sky',prop:'pine-seeds',support:[50,76,9],sprite:'nut-pick',home:[46,75,11],reserve:[49,71,9],diurnal:true,
   poses:{'nut-seed':[46,75,9]},hint:'くちばしの先に小さな種子が見えるかな？'},
 bluetail:{id:'forest-41',area:'sky',prop:'branch',mirror:true,support:[19,68,38,16],sprite:'tail-perch',home:[17,61,6],
   poses:{'tail-flight':[17,61,7]},reserve:[22,58,9],diurnal:true,hint:'低い枝を移るとき、わきのオレンジ色と青い尾を見つけよう。'},
 eagle:{id:'forest-39',area:'sky',sprite:'eagle-glide',home:[43,33,15],reserve:[43,26,9],diurnal:true,
   poses:{'eagle-bank':[43,33,15]},hint:'大きく向きを変えるとき、翼の先の形と背中の色を見よう。'},
 hawk:{id:'forest-40',area:'sky',sprite:'hawk-glide',home:[55,49,12],reserve:[55,43,8],diurnal:true,
   poses:{'hawk-bank':[55,50,11]},hint:'クマタカの翼の幅と、尾のしま模様に注目しよう。'},
 shrike:{id:'forest-12',area:'beginning',prop:'branch',support:[81,48,38,17],home:[69,40,7],
   poses:{'shrike-land':[68,41,8],'shrike-watch':[69.5,40,9]},reserve:[69,36,7],diurnal:true,
   hint:'枝に下りたあと、尾の先とくちばしの高さを比べよう。'},
 bunting:{id:'forest-13',area:'beginning',prop:'branch',support:[81,48,38,17],home:[82,39.5,6.5],
   poses:{'bunting-land':[81,40,7],'bunting-song':[82,39.5,6.5]},reserve:[82,35,7],diurnal:true,
   hint:'さえずる姿に変わるとき、胸とくちばしはどちらを向くかな？（音は出ません）'},
 flycatcher:{id:'forest-22',area:'deep-green',prop:'branch',mirror:true,support:[19,45,38,16],home:[19,39,6],
   poses:{'blue-up':[19,39,8],'blue-down':[19,37,9]},reserve:[19,35,7],diurnal:true,
   hint:'枝から飛び出したオオルリの、青い背と白いおなかを探そう。'},
 crested:{id:'forest-29',area:'stream',prop:'branch',mirror:true,support:[19,40,38,15],home:[18,34,8],
   poses:{'crest-dive':[18,34,9],'crest-rise':[18,34,10]},reserve:[18,30,9],diurnal:true,wave:'crest-wave',
   hint:'水面に飛び込むときと枝へ戻るとき、翼の開き方を見比べよう。'},
 tanuki:{id:'forest-9',area:'beginning',prop:'forage',support:[39,86,8],home:[31,84,10],
   motion:'leaf-search',reserve:[34,79,10],hint:'落ち葉に近づくとき、鼻の先がどこを向くか見てみよう。'},
 pheasant:{id:'forest-10',area:'beginning',prop:'sedge',support:[68,65,10],home:[64,68,10],
   motion:'grass-walk',reserve:[62,63,9],hint:'草のそばを進むとき、長い尾はどちらに伸びているかな？'},
 lizard:{id:'forest-14',area:'beginning',prop:'ledge',support:[75,89,16,10],home:[71,82,8],
   motion:'sun-bask',reserve:[74,83,9],hint:'昼の晴れと雨を切り替えて、岩のどこにいるか比べよう。'},
 serow:{id:'forest-17',area:'deep-green',prop:'ledge',support:[48,65,21,12],home:[53,60,9],
   motion:'rock-step',reserve:[48,55,12],hint:'低い岩から高い岩へ移るとき、足元を見てみよう。'},
 newt:{id:'forest-25',area:'stream',prop:'shore',support:[52,100,22,23],home:[47,92,7],
   motion:'shore-wade',reserve:[52,91,10],hint:'小石の上から水辺へ。水面の近くで、赤いおなかはどう見えるかな？'},
 lark:{id:'forest-11',area:'beginning',prop:'sedge',support:[46,82,13],home:[54,80,7],
   poses:{'lark-up':[54,80,8],'lark-down':[54,83,9]},reserve:[52,78,10],
   hint:'草地から空へ上がるときと、地面に戻るときの翼を比べよう。'},
 badger:{id:'forest-18',area:'deep-green',prop:'earth',support:[51,89,18],home:[43,85,12],
   poses:{dig:[44,86,16]},reserve:[47,85,13],hint:'顔を下げたときに前足のつめがどこまで届くかな。'},
 dormouse:{id:'forest-20',area:'deep-green',home:[76,82,6],reserve:[76,82,7],
   motion:'mouse-pause',hint:'季節を冬にすると、落ち葉の巣で体を丸める姿に変わります。'},
 momonga:{id:'forest-36',area:'sky',prop:'trunk',support:[30,89,17,89],end:[81,88,17,88],home:[33,37,6],
   poses:{sail:[33,37,12]},reserve:[33,37,6],hint:'夕方や夜、木から飛び出すときの膜と尾を見てみよう。'},
 tit:{id:'forest-42',area:'sky',prop:'branch',support:[81,53,38,18],home:[71,45,6.5],
   sprite:'tit-rest',poses:{'tit-land':[71,45,7]},reserve:[71,45,7],
   hint:'春の昼に単独で見ると、朽ち木の穴をつつきます。夕方にモモンガが近づくと小さく跳ねるのはゲーム内の演出です。'},
 wagtail:{id:'forest-28',area:'stream',prop:'stone',support:[37,86,15,9],home:[38,79,11],
   sprite:'wag',motion:'wag-rest',reserve:[38,79,9],hint:'岩に立つ足と、上下する尾を見比べよう。水しぶきに反応して跳ねるのはゲーム内の演出です。'},
 nuthatch:{id:'forest-38',layer:21,area:'sky',prop:'trunk',support:[30,89,17,89],home:[25.7,38,6.5],
   sprite:'descend',motion:'bark-step',reserve:[26,48,8],hint:'頭を下にして木を下りるとき、足が幹のどこにあるか見てみよう。'},
 pecker:{id:'forest-21',area:'deep-green',prop:'trunk',support:[30,89,17,89],home:[26,56,6],
   motion:'tap',reserve:[26,56,6],hint:'幹につかまり、くちばしで木をたたくところを探そう。'},
 glider:{id:'forest-19',area:'deep-green',prop:'trunk',support:[30,89,17,89],end:[65,85,16,85],home:[34,35,8],
   poses:{glide:[34,35,14]},reserve:[34,35,7],hint:'夜、前あしと後ろあしの間の膜を広げて、どの木へ滑空するかな。'},
 dipper:{id:'forest-30',area:'stream',prop:'stone',support:[69,81,16,10],home:[71,73.5,7],
   motion:'dip',reserve:[71,73.5,9],hint:'流れの中の岩と、もぐったあとに広がる波紋を見よう。'},
 squirrel:{id:'forest-1',area:'beginning',prop:'trunk',support:[16,82,22,82],home:[24,80,8],
   poses:{climb:[22,80,7],down:[22,80,7]},hint:'木の実を持つ前足と、幹を登るときの前足を見比べよう。'},
 owl:{id:'forest-4',area:'deep-green',prop:'branch',support:[81,59,38],home:[75,49,7],
   poses:{wings:[75,49,13]},hint:'枝で休む姿と翼を広げる姿を比べよう。夜は翼を広げる間隔が短くなります。'},
 kingfisher:{id:'forest-27',area:'stream',prop:'branch',support:[19,58,38],mirror:true,home:[25,48,7],
   poses:{dive:[25,48,8],return:[25,48,9]},hint:'枝から水面へ向かうとき、長いくちばしはどちらを向くかな。'}
};
function forestActionPlan(objects,area,env={}){

 const plan=[];
 for(const action of Object.values(FOREST_ACTIONS)){
  if(action.area!==area)continue;
  const i=objects.findIndex(o=>o.id===action.id);
  if(i>=0)plan[i]=action;
 }
 const {dormouse,momonga,nuthatch,tit}=FOREST_ACTIONS;
 const blue=plan.indexOf(FOREST_ACTIONS.bluetail);
 if(blue>=0&&env.camera==='zoom')plan[blue]={...plan[blue],home:[21,61,6],poses:{'tail-flight':[21,61,7]}};
 // The camera clips the outer edges, so keep high and low tracks in its field.
 if(area==='sky'&&['near','zoom'].includes(env.camera)){
  const zoom=env.camera==='zoom';
  for(const [species,dy] of [[FOREST_ACTIONS.eagle,zoom?12:4],[FOREST_ACTIONS.hawk,zoom?5:0],
                             [FOREST_ACTIONS.marten,zoom?-4:0],[FOREST_ACTIONS.copper,zoom?-2:0]]){
   const i=plan.indexOf(species);
   if(i<0||!dy)continue;
   const shift=([x,y,...size])=>[x,y+dy,...size];
   plan[i]={...species,home:shift(species.home),reserve:shift(species.reserve),
    support:species.support&&shift(species.support),
    poses:Object.fromEntries(Object.entries(species.poses).map(([k,v])=>[k,shift(v)]))};
  }
 }
 const lizard=plan.indexOf(FOREST_ACTIONS.lizard);
 if(lizard>=0&&(env.day!=='day'||env.weather!=='sun'||env.season==='winter'))
  plan[lizard]={...plan[lizard],home:[79,89,7],still:true};
 if(plan.includes(tit)&&env.day==='day'&&env.season==='spring'&&!plan.includes(momonga))
  plan[plan.indexOf(tit)]={...tit,prop:'snag',support:[75,85,22,42],home:[67,57,6.5],
   poses:{'tit-land':[67,57,7]},motion:'nest-peck',reserve:[72,60,12]};
 const {shrike,bunting}=FOREST_ACTIONS;
 if(plan.includes(shrike)&&plan.includes(bunting))plan[plan.indexOf(bunting)]={...bunting,shared:true};
 const mouse=plan.indexOf(dormouse);
 if(mouse>=0&&env.season==='winter')plan[mouse]={...dormouse,sprite:'winter-nest',home:[76,82,10],still:true};
 if(plan.includes(momonga)&&plan.includes(nuthatch))
  plan[plan.indexOf(nuthatch)]={...nuthatch,shared:true};
 if(plan.includes(momonga)&&plan.includes(tit)&&env.day==='dusk'){
  const group=[];
  for(const a of [momonga,tit])plan[plan.indexOf(a)]={...a,group};
 }
 const both=plan.includes(FOREST_ACTIONS.pecker)&&plan.includes(FOREST_ACTIONS.glider);
 if(both)plan[plan.indexOf(FOREST_ACTIONS.pecker)]={...FOREST_ACTIONS.pecker,shared:true};
 if(plan.includes(FOREST_ACTIONS.wagtail)&&plan.includes(FOREST_ACTIONS.dipper)){
  const group=[];
  for(const a of [FOREST_ACTIONS.wagtail,FOREST_ACTIONS.dipper])
   plan[plan.indexOf(a)]={...a,group};
 }
 // In the close view, reserve room for the full body at the edge of the frame.
 // Shift the common rest position and the corresponding motion frames together.
 if(env.camera==='zoom'){
  for(const [id,dx,dy] of [['forest-13',-3,0],['forest-29',4,2],['forest-25',0,-7],['forest-22',2,0]]){
   const i=plan.findIndex(a=>a?.id===id);
   if(i<0)continue;
   const a=plan[i],move=([x,y,...size])=>[x+dx,y+dy,...size];
   plan[i]={...a,home:move(a.home),reserve:move(a.reserve),
    support:id==='forest-25'?move(a.support):a.support,
    poses:a.poses&&Object.fromEntries(Object.entries(a.poses).map(([key,box])=>[key,move(box)]))};
  }
 }
 return plan;
}
function forestActionSrc(name){if(name==='stone')return FOREST_CRAB_STONE;return 'assets/forest/action/'+(name==='down'?'climb':name)+'.webp'}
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
 if(a.id==='forest-22')n.style.setProperty('--blue-anchor',a.home[0]+'% '+a.home[1]+'%');
 if(a.area==='sky')n.style.setProperty('--sky-anchor',a.home[0]+'% '+a.home[1]+'%');
 n.dataset.encounter=a.motion||Object.keys(a.poses)[0];
 const support=a.prop&&picture(n,forestActionSrc(a.prop),a.support);
 if(a.shared)support.hidden=true;
 const end=a.end&&picture(n,support.src,a.end);
 if(a.layer)n.style.zIndex=String(a.layer);
 if(a.motion==='dip')n.style.zIndex='42';
 if(a.mirror)support.style.transform='translateX(-50%) scaleX(-1)';
 if(support)support.onerror=()=>{support.hidden=true;n.dataset.play='no'};
 const base=el('div','fa-track home');
 const body=picture(base,a.sprite?forestActionSrc(a.sprite):forestLifeImage(o.id,env?.season||'spring',o.lifeStage),a.home,a.sprite==='winter-nest'?o.name+'（冬眠中）':o.name);
 if(a.sprite)body.onerror=()=>{body.onerror=null;body.src=forestArt(o.id);n.dataset.play='no'};
 n.append(base);
 if(!['natural','active'].includes(s.motion)||['light','still'].includes(env?.quality))return n;
 if(a.still||a.end&&env?.day==='day')return n;
 if(a.id==='forest-36'&&!['dusk','night'].includes(env?.day))return n;
 if((a.diurnal||a.id==='forest-42')&&env?.day==='night')return n;
 const seconds=a.id==='forest-39'?24:a.id==='forest-40'?20:a===FOREST_ACTIONS.owl&&env?.day!=='night'?36:16;
 n.style.setProperty('--cycle',(s.motion==='active'?seconds*.75:seconds)+'s');
 base.style.setProperty('--pose',a.motion||'rest-'+Object.keys(a.poses)[0]);
 const ready=[support,base.firstChild].filter(Boolean);
 if(a.id==='forest-42'&&a.group)base.style.setProperty('--pose','tit-reply');
 if(a.motion==='grass-walk'){
  // Reuse the decoded adult illustration. The untouched base is the fallback.
  body.className='pheasant-body';
  for(const name of ['lead','trail']){
   const leg=picture(base,body.src,a.home);
   leg.className='pheasant-foot '+name;
   ready.push(leg);
  }
 }
 if(a.sprite==='wag'){
  const tail=picture(base,body.src,a.home);
  tail.className='wag-tail';ready.push(tail);
  if(a.group)base.style.setProperty('--pose','splash-hop');
 }
 if(end)ready.push(end);
 for(const [key,box] of Object.entries(a.poses||{})){
  const layer=el('div','fa-track '+key);
  layer.style.setProperty('--pose','fa-'+key);
  ready.push(picture(layer,forestActionSrc(key),box));
  n.append(layer);
 }
 if(a.motion==='dip'||a===FOREST_ACTIONS.kingfisher||a.wave){
  const ripple=el('div','fa-track ripple');
  ripple.style.setProperty('--pose',a.wave||(a.motion==='dip'?'dip-wave':'fa-ripple'));n.append(ripple);
 }
 // Start paired tracks in one frame, even with a cold image cache.
 const decoded=Promise.all(ready.map(im=>im.decode()));
 if(a.group){
  a.group.push({node:n,decoded});
  if(a.group.length===2)Promise.allSettled(a.group.map(g=>g.decoded)).then(results=>{
   a.group.forEach(({node},i)=>node.dataset.play=results[i].status==='fulfilled'?'yes':'no');
  });
 }else decoded.then(()=>n.dataset.play='yes',()=>n.dataset.play='no');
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
 if(a.end)draw(prop,a.end);
 if(prop&&!a.shared)draw(prop,a.support,a.mirror);
 draw(animal,a.home);
}

// Move a group together, preserving its height, family spacing and saved coordinates.
// Only repair conflicts with an encounter, leaving plant visitors at their host.
function forestActionLayout(objects,poses){
 const a=poses.find(p=>p&&!p.reserve);
 const tree=poses.some(p=>p?.prop==='trunk'&&p.reserve);
 const second=poses.find(p=>p?.end)?.end[0];
 const floor=poses.filter(p=>p?.prop==='ledge'||p?.prop==='forage'||p?.prop==='shore'||p?.id==='forest-18'||p?.id==='forest-20'||p?.id==='forest-11');
 const rocks=poses.filter(p=>p?.prop==='stone');
 if(!a&&!tree&&!rocks.length&&!floor.length)return objects;
 const layout=objects.slice(),visited=new Set();
 function blocked(x,y){
  if(tree&&Math.abs(x-30)<10||second&&Math.abs(x-second)<10)return true;
  if(floor.some(({reserve:[cx,cy,r]})=>Math.hypot(x-cx,(y-cy)*.76)<r+5))return true;
  if(rocks.some(p=>Math.abs(x-p.home[0])<10&&Math.abs(y-p.home[1])<16))return true;
  if(!a)return false;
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
function forestGroundRole(o,visible){
 if(!['forest-0','forest-2','forest-3'].includes(o.id))return null;
 if(o.lifeStage==='cub'){
  const parent=visible.find(a=>a.id===o.id&&a.serial===o.parentSerial);
  return parent?(parent.x>o.x?'left':'right'):null;
 }
 const hare=o.id==='forest-0',deer=o.id==='forest-3';
 const family=visible.find(a=>a.lifeStage==='cub'&&a.parentSerial);
 const adult=(!hare&&family&&visible.find(a=>a.id===o.id&&a.serial===family.parentSerial))||
  visible.find(a=>a.id===o.id&&(!a.lifeStage||a.lifeStage==='grown'));
 const herd=deer?visible.filter(v=>v.id===o.id&&v.lifeStage!=='fawn'):[];
 return deer?herd.indexOf(o):adult===o?0:-1;
}
function forestStride(n,stage,o,visible){
 const hare=o.id==='forest-0';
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
 n.dataset.depart=left?'left':'right';
 stage.style.setProperty('--stride',(left?-1:1)*span*100/(hare?7.5:12)+'%');
 stage.style.setProperty('--face',left?'1':'-1');
 stage.style.setProperty('--back',left?'-1':'1');
}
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
 const rank=forestGroundRole(o,visible);
 if(rank<0||rank>=2)return;
 const stage=el('div','ground-stage');
 forestStride(n,stage,o,visible);
 const seconds=deer?18:hare?14:env?.day==='night'?15:20;
 n.style.setProperty('--ground-time',(s.motion==='active'?seconds*.8:seconds)+'s');
 pic.classList.add('ground-home');
 n.replaceChild(stage,pic);stage.append(pic);
 const frames=deer?[env?.season==='winter'?'doe-winter':'doe']:FOREST_GROUND[key].frames;
 if(deer&&rank===1)n.style.setProperty('--forage-delay','calc(var(--ground-time)*-.5)');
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
 const focus=entry?.[0]||({'forest-6':'canopy','forest-43':'spirit-43','forest-44':'spirit-44','forest-45':'spirit-45','forest-46':'spirit-46','forest-23':'frogs','forest-16':'family','forest-26':'stone','forest-31':'firefly','forest-32':'dragonfly'})[id];
 if(!focus)return;
 if(FOREST_GROUND[focus])tile.append(el('p','muted','観察のヒント　'+entry[1].hint+'（ゲーム内の演出）'));
 const a=el('a','forest-demo-link','動きの見本を見る（別画面）');
 a.href='?view=demo&theme=forest&focus='+focus;a.rel='noopener noreferrer';a.target='_blank';tile.append(a);
}

// Stream coordinates are percentages of the scene before camera zoom.
// The extra points of light are scenery for the seasonal record, never residents.
const STREAM_SPARKS=[[26,60],[34,55],[41,65],[48,52],[54,60],[58,45],[68,63],[74,52],[39,43]];
function streamPlan(objects,env={}){
 const bankX=env.camera==='zoom'?75:84;
 const night=['night','dusk'].includes(env.day);
 const result=[];
 let flies=0,dragons=0;
 objects.forEach((o,i)=>{
  const fire=o.id==='forest-31';
  if(!fire&&(o.id!=='forest-32'||o.lifeStage==='nymph'))return;
  const rank=fire?flies++:dragons++;
  const lit=fire&&night;
  let x,y;
  if(!rank)[x,y]=fire?(night?[62,54]:[bankX+4,76.5]):(night?[bankX+1,76]:[44,38]);
  else [x,y]=[21+(rank-1)%5*13,(fire?60:34)+Math.floor((rank-1)/5)*10+(rank%2)*4];
  result[i]={fire,lit,x,y,bankX,w:(fire?5.3:8.4)*(env.camera==='far'?.75:1),
    src:fire?forestActionSrc(lit?'firefly-flight':'firefly-day'):forestArt(o.id),
    grass:fire&&!rank,fly:!rank&&(fire?night:!night),
    sparks:lit&&!rank&&env.season==='summer'&&env.lightDance?STREAM_SPARKS.slice(0,env.quality==='light'?3:9):[]};
 });
 return result;
}
function streamNode(o,plan,s,env){
 const node=el('div','creature forest-art river-insect');
 node.dataset.id=o.id;node.dataset.serial=o.serial;
 node.dataset.insect=plan.fire?'firefly':'dragonfly';
 node.dataset.lit=String(plan.lit);
 node.dataset.move=String(['natural','active'].includes(s.motion)&&!['still','light'].includes(env.quality));
 node.dataset.flight=String(plan.fly);
 node.style.setProperty('--river-time',s.motion==='active'?'11s':'17s');
 if(plan.grass){
  const plant=el('img','river-grass');plant.alt='';plant.style.left=(plan.bankX-12)+'%';plant.src=forestActionSrc('sedge');
  plant.onerror=()=>plant.remove();node.append(plant);
 }
 const path=el('div','river-path'),body=el('div','river-body'),image=el('img');
 Object.assign(body.style,{left:plan.x+'%',bottom:(100-plan.y)+'%',width:plan.w+'%'});
 image.alt=o.name;image.src=plan.src;
 image.onerror=()=>{image.onerror=null;image.src=forestArt(o.id)};
 body.append(image);path.append(body);node.append(path);
 plan.sparks.forEach(([x,y],i)=>{
  const dot=el('i','river-spark');
  dot.style.left=x+'%';dot.style.top=y+'%';dot.style.animationDelay=(-i*1.7)+'s';
  node.append(dot);
 });
 return node;
}
function drawStreamNode(ctx,plan,im,plant,W,H){
 const image=(p,x,y,w)=>{
  const width=w*W/100,height=width*p.naturalHeight/p.naturalWidth;
  ctx.drawImage(p,x*W/100-width/2,y*H/100-height,width,height);
 };
 const glow=(x,y,r)=>{
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,'#ffffc4');g.addColorStop(.15,'#ecff79ed');g.addColorStop(1,'#dcff4b00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 };
 ctx.save();
 if(plan.grass)ctx.drawImage(plant,W*(plan.bankX-12)/100,H*.70,W*.24,H*.24);
 for(const [x,y] of plan.sparks)glow(W*x/100,H*y/100,14);
 image(im,plan.x,plan.y,plan.w);
 if(plan.lit)glow(W*(plan.x-plan.w*.26)/100,H*plan.y/100-W*plan.w*.08/100,24);
 ctx.restore();
}

// Reserve resting places only at scene changes. Never edit the saved residents.
function forestSpacing(objects,poses,river,env){
 // Spread the four spirits across the banks in samples and saved-world views.
 // Classroom objects and their stored coordinates stay on the ordinary path.
 if(objects.length>1&&objects.every(o=>/^view-secret-|^sample-4[3-6]$/.test(o.serial)&&Object.hasOwn(FANTASY_ART,o.id))){
  const close=env.camera==='zoom';
  const anchors=close?{'forest-43':[27,81],'forest-44':[44,66],'forest-45':[58,48],'forest-46':[69,80]}:
    {'forest-43':[19,80],'forest-44':[40,67],'forest-45':[56,47],'forest-46':[76,76]};
  return objects.map(o=>({...o,x:anchors[o.id][0],displayHeight:anchors[o.id][1]}));
 }
 const layout=forestActionLayout(objects,poses).slice();
 const occupied=[],fixed=new Set();
 // Keep the bases of both trees clear, even when creatures rest at different heights.
 if(poses.some(p=>p?.prop==='trunk'&&p.reserve))occupied.push({x:30,y:78,r:5});
 if(poses.some(p=>p?.sprite==='descend'))occupied.push({x:26,y:64,r:7});
 if(forestBankVisible(env))occupied.push({x:12,y:95,r:10});
 for(const p of poses)if(p?.end)occupied.push({x:p.end[0],y:78,r:5});
 const zoom=env?.camera==='zoom',left=zoom?22:env?.camera==='near'?15:9,right=100-left;
 const radius=o=>o.id==='forest-46'?13.5:['forest-39','forest-40','forest-44'].includes(o.id)?9:o.id==='forest-23'?7:o.id==='forest-15'?3:
   ['forest-3','forest-6','forest-17','forest-26'].includes(o.id)?8:5.5;
 function reserve(i,x,y,r){occupied.push({x,y,r});fixed.add(i)}
 const pairs=[];
 for(const [i,o] of layout.entries()){
  if(o.viewRepresentative&&['forest-2','forest-3','forest-6','forest-16'].includes(o.id)){
   if(layout[i+1]?.id===o.id){pairs.push(i);continue}
   if(layout[i-1]?.id===o.id)continue;
  }
  const insect=river[i];
  if(insect)reserve(i,insect.x,insect.y,insect.w/2+1);
  else if(poses[i]){
   const p=poses[i];
   if(p.end)occupied.push({x:p.end[0]-4,y:58,r:8});
   const [x,y,r]=p.reserve?p.reserve:p===FOREST_ACTIONS.squirrel?[21,72,12]:p===FOREST_ACTIONS.owl?[75,50,11]:[35,53,12];
   reserve(i,x,y,r);
  }else if(o.parentSerial||(o.serial&&layout.some(a=>a.parentSerial===o.serial))||
    (o.id==='forest-3'&&layout.some(a=>a.lifeStage==='fawn'))||o.lifeStage==='spawn')reserve(i,o.x,forestHeight(o),radius(o));
 }
 // Score each viewing pair as a unit, after reserving scenery and before placing singles.
 for(const i of pairs){
  const parent=layout[i],child=layout[i+1];
  const gap=clamp(Math.abs(child.x-parent.x),9,16);
  let best=Infinity,choice;
  for(const h of (zoom?[59,73,66]:[60,77,68,84]))for(let x=left+4;x<=right-4;x+=2)for(const side of [-1,1]){
   const cx=x+gap*side;
   if(cx<left+3||cx>right-3)continue;
   let cost=Math.abs(x-parent.x)+Math.abs(h-forestHeight(parent));
   for(const b of occupied){
    cost+=6*Math.max(0,9+b.r-Math.hypot(x-b.x,(h-b.y)*.76))**2;
    cost+=6*Math.max(0,6+b.r-Math.hypot(cx-b.x,(h+2-b.y)*.76))**2;
   }
   if(cost<best){best=cost;choice=[x,cx,h]}
  }
  const [x,cx,h]=choice;
  layout[i]={...parent,x,displayHeight:h};
  layout[i+1]={...child,x:cx,displayHeight:h+2};
  reserve(i,x,h,8);reserve(i+1,cx,h+2,5);
 }
 // Give aquatic larvae the central channel. Older frogs rest on the banks.
 const order=layout.map((o,i)=>i).filter(i=>!fixed.has(i));
 const priority=o=>o.id==='forest-15'?0:o.id==='forest-23'?1:2;
 order.sort((a,b)=>priority(layout[a])-priority(layout[b]));
 let frogs=0;
 for(const i of order){
  const o=layout[i],r=radius(o),y=forestHeight(o);
  const swim=['tadpole','hindlegs','nymph'].includes(o.lifeStage);
  const leaf=o.id==='forest-23'&&!swim;
  const margin=o.viewRepresentative&&zoom?Math.max(4,r-4):Math.max(0,r-8);
  const lo=swim?30:left+margin,hi=swim?70:right-margin;
  const home=leaf?(frogs++%2?right-3:left+6):clamp(o.x,lo,hi);
  const base=leaf?(frogs%2?82:73):y;
  let best=Infinity,x=home,h=base;
  for(const dy of (leaf?[0,8,-9]:swim?[0,-8,6]:[0,-12,12])){
   const yy=base+dy;
   if(yy<56||yy>92)continue;
   for(let dx=0;dx<=hi-lo;dx+=1){
    if(dx+Math.abs(dy)*2>=best)break;
    for(const xx of dx?[home-dx,home+dx]:[home]){
     if(xx<lo||xx>hi)continue;
     let cost=dx+Math.abs(dy)*2;
     for(const b of occupied){
      const gap=Math.hypot(xx-b.x,(yy-b.y)*.76);
      cost+=Math.max(0,r+b.r+1-gap)**2*6;
     }
     if(cost<best){best=cost;x=xx;h=yy}
    }
   }
  }
  layout[i]={...o,x,displayHeight:h,leaf,reply:leaf&&frogs%2===0};
  reserve(i,x,h,r);
 }
 return layout;
}

function forestFrogNode(n,pic,o,s,env){
 if(o.id!=='forest-23')return;
 n.dataset.frog=o.leaf?'bank':'water';
 n.dataset.reply=String(o.reply);
 n.dataset.move=String(['natural','active'].includes(s.motion)&&!['light','still'].includes(env.quality));
 if(o.leaf){
  const leaf=el('img','frog-leaf');
  leaf.alt='';leaf.src=forestActionSrc('frog-leaf');
  leaf.onerror=()=>leaf.remove();n.prepend(leaf);
 }
 pic.classList.add('frog-body');
}

// Leave room for the nearest feet. The same percentage is used by the PNG.
function forestFernWidth(layout,poses,river){
 let width=31;
 layout.forEach((o,i)=>{
  if(poses[i]||river[i]||forestHeight(o)<75)return;
  width=Math.min(width,Math.max(12,o.x-6));
 });
 return width;
}

function forestYoungPose(n,o,s,env){
 const pose={cub:'kit-play',bearCub:'cub-look',fawn:'fawn-rest'}[o.lifeStage];
 if(!pose||s.effect==='off'||!['natural','active'].includes(s.motion)||['light','still'].includes(env?.quality))return;
 const alt=el('img','young-pose');
 alt.alt='';alt.src=forestActionSrc(pose);
 n.append(alt);
 alt.decode().then(()=>{
  if(alt.parentNode!==n)return;
  n.style.setProperty('--young-delay',-(forestSerialHash(o.serial)%23)+'s');
  n.dataset.youngPose=pose;
 },()=>alt.remove());
}

// The discovery is listed first, but that must not restart the other tracks.
// Never serialize a live group (it contains nodes and decode promises).
function reconcileForest(root,animals,poses,river,s,env,build){
 const previous=new Map(Array.from(root.children,n=>[n.dataset.serial,n]));
 const groups=new Map();
 poses.forEach((p,i)=>{
  if(!p?.group)return;
  if(!groups.has(p.group))groups.set(p.group,[]);
  groups.get(p.group).push(animals[i].serial);
 });
 const nodes=animals.map((o,i)=>{
  const pose=poses[i],old=o.serial&&previous.get(o.serial);
  previous.delete(o.serial);
  const role=pose?.group?{...pose,group:groups.get(pose.group).slice().sort()}:pose;
  const signature=JSON.stringify([o.id,o.name,o.lifeStage,o.lifeLabel,o.parentSerial,o.leaf,o.reply,o.spiritSolo,
   s.motion,s.effect,env?.quality,env?.season,env?.day,env?.camera,role,river[i],
   forestGroundRole(o,animals)]);
  if(old&&old.forestSignature===signature){
   if(!pose&&!river[i]){
    old.style.left=clamp(o.x,9,91)+'%';old.style.top=forestHeight(o)+'%';
    old.style.zIndex=String(Math.round(clamp(o.y,15,90)));
    const stage=old.querySelector('.ground-stage');
    if(stage)forestStride(old,stage,o,animals);
   }
   return old;
  }
  const node=build(o,i);
  node.forestSignature=signature;
  return node;
 });
 const keep=new Set(nodes);
 for(const child of Array.from(root.children))if(!keep.has(child))child.remove();
 let cursor=root.firstChild;
 for(const node of nodes){
  if(!node.parentNode)root.insertBefore(node,cursor);
  else if(node!==cursor&&root.moveBefore)root.moveBefore(node,cursor);
  // On older engines preserve connected players rather than detach to reorder.
  if(node===cursor)cursor=cursor.nextSibling;
 }
}
