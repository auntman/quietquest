'use strict';
const byId = id => document.getElementById(id);
const notes = {
  oikawa:['赤みのある模様はいくつ見える？','体の横に短い模様が並んでいます。カワムツと切り替えて比べよう。','オイカワの群れ'],
  kawamutsu:['太い帯はどこまで続くかな？','体の横を１本の太い帯が通ります。流れのゆるい淵などにすんでいます。','カワムツの群れ'],
  dojo:['口のまわりに何があるかな？','口ひげに注目。水底でじっとしたり、やわらかい泥に潜ったりします。','泥のそばのドジョウ'],
  all:['水面から水底まで、４種を探そう','ミナミメダカ、赤い模様のオイカワ、太い帯のカワムツ、底のドジョウ。上のメニューで１種ずつ拡大できます。','４種の観察用配置'],
  eggs:['卵はどこに付いているかな？','葉のそばにある丸い粒を探そう。メダカは水草などに卵を付けます。','水草に付いたミナミメダカの卵'],
  fry:['目と体の大きさを比べよう','成魚の絵と切り替えて、目の後ろから尾までの体の太さを見比べよう。','水面近くの稚魚'],
  adult:['どの深さを泳いでいるかな？','水面に近いところで群れをつくります。口が向いている方向にも注目しよう。','水面近くを泳ぐミナミメダカ']
};
const fish = Array.from({length:7}, () => {
  const el = document.createElementNS('http://www.w3.org/2000/svg','use');
  byId('school').append(el);
  return el;
});
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const quality = byId('quality');
let stage = 'adult', clock = 0, timer, previous;
// Each lane is a viewing aid, not a fixed biological depth.
const river = ['oikawa','kawamutsu','dojo'].flatMap(id =>
  Array.from({length:id === 'dojo' ? 1 : 3}, (_,i) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg','use');
    el.setAttribute('href','#'+id);
    byId('river').append(el);
    return {id,i,el};
  }));
// Closed routes projected onto a side view. The derivative sets the heading.
function pose(el,x,y,vx,vy,depth,size){
  const dir = vx < 0 ? -1 : 1;
  const angle = Math.atan2(vy*dir,Math.abs(vx)+24)*180/Math.PI;
  const scale = size*(.84+.16*depth);
  const width = dir*scale*(.31+.69*Math.tanh(Math.abs(vx)/28));
  el.setAttribute('opacity',.88+.12*depth);
  el.setAttribute('transform', 'translate('+x+' '+y+') rotate('+angle+') scale('+width+' '+scale+') translate(-80 -27)');
}
function swim(light){
  for(const {id,i,el} of river){
    const visible = (stage === id || stage === 'all') && (!light || !i);
    el.style.display = visible ? '' : 'none';
    if(!visible) continue;
    const size = (stage === 'all' ? 1 : 1.26) - i*.08;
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
    const a = t+.19*Math.sin(2*t);
    const speed = rate*(1+.38*Math.cos(2*t));
    const depth = Math.cos(a);
    const height = stage==='all' ? 26 : fast ? 96 : 80;
    const arc = (fast ? 2 : 1)*a+i*.15;
    const y = (stage==='all' ? (fast ? 182 : 326) : 209)+i*44+height*Math.sin(arc);
    pose(el,535+260*Math.sin(a),y,260*depth*speed,
      height*Math.cos(arc)*speed*(fast ? 2 : 1),depth,size);
  }
}
function draw(){
  const light = quality.selectedIndex === 1;
  swim(light);
  fish.forEach((el,i) => {
    const visible = (stage === 'all' ? i < (light ? 2 : 3) : ['adult','fry'].includes(stage) && (!light || i < 4));
    el.style.display = visible ? '' : 'none';
    if (!visible) return;
    const phase = clock * .21 + [0,.44,-.37,.21,-.18,.63,-.62][i];
    const dx = Math.cos(phase);
    const x = 530 + (271 - i*6)*Math.sin(phase);
    const h = stage==='all' ? 12 : 25;
    const arc = phase*2+i*.2;
    const y = (stage==='all' ? 51 : 74)+[2,61,82,120,39,18,135][i]+h*Math.sin(arc);
    pose(el,x,y,(271-i*6)*dx*.21,.42*h*Math.cos(arc),dx,
      (stage==='fry' ? .39 : .84)*(1-i*.047));
  });
}
function restart(){
  clearInterval(timer);
  draw();
  if(document.hidden || motion.matches || quality.selectedIndex === 2 || stage === 'eggs') return;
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
  stage = id;
  byId('saveCard').hidden = id==='all';
  byId('status').textContent = '';
  byId('nursery').style.display = id==='eggs' ? '' : 'none';
  byId('stages').hidden = byId('species').value !== 'medaka';
  byId('bed').style.display = ['all','dojo'].includes(id) ? '' : 'none';
  byId('detail').parentNode.style.display = id === 'all' ? 'none' : '';
  for(const button of buttons) button.setAttribute('aria-pressed',button.dataset.id === id);
  const [question,note,label] = notes[id];
  byId('question').textContent = question;
  byId('note').textContent = note;
  byId('pond').setAttribute('aria-label',label);
  byId('detail').setAttribute('href','#'+id);
  byId('cluster').style.display = id === 'eggs' ? '' : 'none';
  for(const el of fish) el.setAttribute('href',id === 'fry' ? '#fry' : '#adult');
  restart();
}
for(const button of buttons) button.onclick = () => choose(button.dataset.id);
quality.onchange = restart;
motion.addEventListener('change',restart);
document.addEventListener('visibilitychange',restart);
byId('species').onchange = e => choose(e.target.value === 'medaka' ? 'adult' : e.target.value);
byId('species').onchange({target:byId('species')});
