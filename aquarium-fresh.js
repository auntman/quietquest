'use strict';
const byId = id => document.getElementById(id);
let tank=null;
const notes = {
  ayu:['石の表面で何をしているかな？','川の石に付いた藻類を食べます。川と海を行き来するアユの、川での姿を紹介しています。','岩の近くのアユ'],
  tamoroko:['水草の近くを探してみよう','川岸の流れがゆるいところや、ため池の水草の中などにすみます。','タモロコの群れ'],
  young:['成魚とどこが違って見えるかな？','成魚と切り替えて、目と体の大きさを比べよう。稚魚の姿はイメージです。','稚魚の観察見本'],
  model:['卵から何が生まれるかな？','卵は共通の模式図です。次の段階に切り替えてみよう。','卵の模式図'],
  oikawa:['赤みのある模様はいくつ見える？','体の横に短い模様が並んでいます。カワムツと切り替えて比べよう。','オイカワの群れ'],
  kawamutsu:['太い帯はどこまで続くかな？','体の横を１本の太い帯が通ります。流れのゆるい淵などにすんでいます。','カワムツの群れ'],
  dojo:['口のまわりに何があるかな？','口ひげに注目。水底でじっとしたり、やわらかい泥に潜ったりします。','泥のそばのドジョウ'],
  all:['水面から水底まで、６種を探そう','ミナミメダカ、赤い模様のオイカワ、太い帯のカワムツ、水草の近くのタモロコ、底のドジョウ、岩場のアユ。上のメニューで１種ずつ拡大できます。','６種の観察用配置'],
  eggs:['丸い卵から何が伸びているかな？','細い糸に注目しよう。メダカはこの糸で水草などに卵を付けます。','水草に付いたミナミメダカの卵'],
  fry:['目と体の大きさを比べよう','成魚の絵と切り替えて、目の後ろから尾までの体の太さを見比べよう。','水面近くの稚魚'],
  adult:['どの深さを泳いでいるかな？','水面に近いところで群れをつくります。口が向いている方向にも注目しよう。','水面近くを泳ぐミナミメダカ']
};
const svgNode = tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
function swimmer(){
  const group=svgNode('g');
  for(const mask of ['head','mid','tail']){
    const part=svgNode('use');
    part.setAttribute('clip-path','url(#'+mask+'Mask)');
    group.append(part);
  }
  return group;
}
function skin(group,id){
  for(const part of group.children)part.setAttribute('href','#'+id);
}
function flex(group,beat,power){
  if(!power && group.atRest)return;
  group.atRest=!power;
  const mid=power*.085*Math.sin(beat);
  const tail=power*.24*Math.sin(beat-.85);
  group.children[1].setAttribute('transform','matrix(1 '+mid+' 0 1 0 '+(-67*mid)+')');
  group.children[2].setAttribute('transform','matrix(1 '+tail+' 0 1 0 '+(-36*mid-31*tail)+')');
}
const fish = Array.from({length:7}, () => {
  const el = swimmer();
  byId('school').append(el);
  return el;
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const quality = byId('quality');
let level = 2;
let stage = 'adult', clock = 0, timer, previous;
// Each lane is a viewing aid, not a fixed biological depth.
const river = ['oikawa','kawamutsu','dojo','tamoroko','ayu'].flatMap(id =>
  Array.from({length:['dojo','ayu'].includes(id) ? 1 : 3}, (_,i) => {
    const el = swimmer();
    skin(el,id);
    byId('river').append(el);
    return {id,i,el};
  }));
// Closed routes projected onto a side view. The derivative sets the heading.
const occupied=[];
function pose(el,x,y,vx,vy,depth,size){
  // Separate nearby projected bodies, easing the correction over several frames.
  let offset=0;
  for(const other of occupied){
    const gap=(size+other.size)*16;
    const overlap=gap-Math.abs(y+offset-other.y);
    if(overlap>0 && Math.abs(x-other.x)<(size+other.size)*64)
      offset+=Math.sign(y+offset-other.y||1)*overlap;
  }
  const still=motion.matches||quality.selectedIndex===2||tank?.paused;
  const target=Math.max(-26,Math.min(26,offset));
  el.shift=still?target:(el.shift||0)*.8+target*.2;
  y=Math.min(485,Math.max(35,y+el.shift));
  occupied.push({x,y,size});
  const dir = vx < 0 ? -1 : 1;
  const angle = Math.atan2(vy*dir,Math.abs(vx)+24)*180/Math.PI;
  const scale = size*(.84+.16*depth);
  const width = dir*scale*(.31+.69*Math.tanh(Math.abs(vx)/28));
  el.setAttribute('opacity',.88+.12*depth);
  el.setAttribute('transform', 'translate('+x+' '+y+') rotate('+angle+') scale('+width+' '+scale+') translate(-80 -27)');
}
function swim(light){
  for(const {id,i,el} of river){
    const age=tank?tank.levels[id]:level;
    const visible = age>0 && (stage === id || stage === 'all') && (!light || !i) && (stage!=='all'||id!=='tamoroko'||i<2);
    el.style.display = visible ? '' : 'none';
    if(!visible) continue;
    const size = ((stage === 'all' ? 1 : 1.26) - i*.08)*(age===1 ? .58 : 1);
    if(id==='kawamutsu' && i===2)el.style.opacity='';
    const active=!light && !motion.matches && quality.selectedIndex===0;
    flex(el,clock*(id==='oikawa'?10:7)-i*.86,active ? (id==='dojo' && clock%12>9 ? 0 : 1) : 0);
    if(id==='tamoroko'){
      // Slow down on entry into the left foreground leaves.
      const a=clock*.32-i*.7;
      const t=a-.48*Math.cos(a);
      pose(el,300+176*Math.sin(t),327+i*39+36*Math.cos(t),43*Math.cos(t),-11*Math.sin(t),Math.cos(t),size*.76);
      continue;
    }
    if(id === 'dojo'){
      // Pause at each end of the search before surfacing from the mud.
      const t = clock%24;
      const u = Math.min(1,(t%12)/9);
      const dir = t<12 ? 1 : -1;
      const dip = Math.max(Math.sin(Math.PI*u/2)**10,Math.max(0,1-u*6));
      const x = 510 - dir*97*Math.cos(Math.PI*u);
      const y = 463 + 24*dip + 4*Math.cos(6*Math.PI*u);
      const turn = Math.max(0,(t%12-10)/2);
      const face = Math.tanh((.5-turn)*6);
      pose(el,x,y,dir*face*53,4+12*dip,1,size);
      continue;
    }
    const fast = id === 'oikawa';
    const rate = fast ? .34 : .23;
    const t = clock*rate + (fast ? 0 : 2) - i*.58;
    const a = t+.19*Math.sin(2*t)+.09*Math.sin(t*3+i);
    const speed = rate*(1+.38*Math.cos(2*t)+.27*Math.cos(t*3+i));
    const depth = Math.cos(a);
    const height = stage==='all' ? 26 : fast ? 96 : 80;
    const arc = (fast ? 2 : 1)*a+i*.15;
    const y = (stage==='all' ? (fast ? 182 : 326) : 209)+i*44+height*Math.sin(arc);
    const narrow = stage==='all' && !fast;
    const refuge = narrow && i===2 ? Math.max(0,Math.sin(a))**4 : 0;
    el.style.opacity = refuge ? String(1-.58*refuge) : '';
    pose(el,(narrow?665:535)+(narrow?160:260)*Math.sin(a),y,(narrow?160:260)*depth*speed,
      height*Math.cos(arc)*speed*(fast ? 2 : 1),depth,size);
  }
}
function draw(){
  occupied.length=0;
  if(tank?.rank===5 && !tank.paused && !tank.quality && !motion.matches)
    byId('bubbles').setAttribute('transform','translate('+5*Math.sin(clock)+' '+(-16*Math.sin(clock*.55))+')');
  const light = quality.selectedIndex === 1;
  swim(light);
  fish.forEach((el,i) => {
    const visible = (!tank||tank.levels.medaka>0) && (stage === 'all' ? i < (light ? 2 : 3) : ['adult','fry'].includes(stage) && (!light || i < 4));
    el.style.display = visible ? '' : 'none';
    if (!visible) return;
    flex(el,clock*9-i*1.13,!light&&!motion.matches&&quality.selectedIndex===0 ? .78 : 0);
    const phase = clock * .21 + [0,.44,-.37,.21,-.18,.63,-.62][i];
    const dx = Math.cos(phase);
    const x = 530 + (271 - i*6)*Math.sin(phase);
    const h = stage==='all' ? 12 : 25;
    const arc = phase*2+i*.2;
    const y = (stage==='all' ? 51 : 74)+[2,61,82,120,39,18,135][i]+h*Math.sin(arc);
    pose(el,x,y,(271-i*6)*dx*.21,.42*h*Math.cos(arc),dx,
      (stage==='fry'||tank?.levels.medaka===1 ? .39 : .84)*(1-i*.047));
  });
}
function restart(){
  clearInterval(timer);
  draw();
  if(tank?.paused || (tank&&!Object.values(tank.levels).some(n=>n>0)) || document.hidden || motion.matches || quality.selectedIndex === 2 || level===0) return;
  previous = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    clock += Math.min(150, now-previous)/1000;
    previous = now;
    draw();
  },quality.selectedIndex === 1 ? 100 : 50);
}
const buttons = document.querySelectorAll('[data-id]');
function choose(id){
  const species=byId('species').value;
  level = id==='eggs'?0:id==='fry'?1:2;
  const medaka=species==='medaka';
  stage = medaka?id:species;
  const art=level===0?(medaka?'eggs':'commonEggs'):medaka?id:species+(level===1?'-young':'');
  for(const r of river)skin(r.el,r.id+(level===1?'-young':''));
  const labelId=level===0&&!medaka?'model':level===1&&!medaka?'young':stage;
  byId('saveCard').hidden = id==='all';
  byId('status').textContent = '';
  byId('nursery').style.display = id==='eggs' && medaka ? '' : 'none';
  byId('stages').hidden = ['all','ayu'].includes(species);
  byId('bed').style.display = ['all','dojo'].includes(stage) && level>0 ? '' : 'none';
  byId('detail').parentNode.style.display = id === 'all' ? 'none' : '';
  for(const button of buttons) button.setAttribute('aria-pressed',button.dataset.id === ['eggs','fry','adult'][level]);
  const [question,note,label] = notes[labelId];
  byId('question').textContent = question;
  byId('note').textContent = note;
  byId('pond').setAttribute('aria-label',label);
  byId('detail').setAttribute('href','#'+art);
  byId('cluster').setAttribute('href',medaka?'#eggs':'#commonEggs');
  byId('cluster').style.display = id === 'eggs' ? '' : 'none';
  for(const el of fish)skin(el,id==='fry'?'fry':'adult');
  restart();
}
for(const button of buttons) button.onclick = () => choose(button.dataset.id);
quality.onchange = restart;
motion.addEventListener('change',restart);
document.addEventListener('visibilitychange',restart);
byId('species').onchange = e => choose(e.target.value === 'medaka' ? 'adult' : e.target.value);
byId('species').onchange({target:byId('species')});

const params=new URLSearchParams(location.search);
if(['medaka','oikawa','kawamutsu','dojo','tamoroko','ayu'].includes(params.get('fish'))){
  byId('species').value=params.get('fish');
  choose(params.get('fish')==='ayu'?'adult':['eggs','fry','adult'][params.get('level')]||'adult');
  document.querySelector('details').hidden=true;
}

if(params.has('screen')){
  byId('species').value='all';
  choose('all');
  const eggs=svgNode('g');
  byId('pond').append(eggs);
  window.applyTank=state=>{
    tank=state;
    byId('habitatRewards').removeAttribute('display');
    for(const item of document.querySelectorAll('[data-rank]'))
      item.style.display=state.rank>=Number(item.dataset.rank)?'':'none';
    quality.selectedIndex=state.quality;
    for(const item of river)skin(item.el,item.id+(tank.levels[item.id]===1?'-young':''));
    for(const el of fish)skin(el,tank.levels.medaka===1?'fry':'adult');
    eggs.replaceChildren();
    let i=0;
    for(const [id,age] of Object.entries(tank.levels)){
      if(age!==0)continue;
      const icon=svgNode('use');
      icon.setAttribute('href',id==='medaka'?'#eggs':'#commonEggs');
      icon.setAttribute('transform','translate('+(73+i*37)+' '+(301+i*39)+') scale(.78)');
      eggs.append(icon);
      i++;
    }
    restart();
  };
  window.applyTank({levels:{},quality:2,paused:true});
}
