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
function swim(light){
  for(const {id,i,el} of river){
    const visible = (stage === id || stage === 'all') && (!light || !i);
    el.style.display = visible ? '' : 'none';
    if(!visible) continue;
    const bottom = id === 'dojo';
    const fast = id === 'oikawa';
    const phase = (bottom ? .22*clock + .11*Math.sin(2*clock) : clock*(fast ? .34 : .22)) + (fast ? 0 : 2) + i*.53;
    const turn = Math.cos(phase);
    const dir = turn < 0 ? -1 : 1;
    const size = (stage === 'all' ? 1 : 1.26) - i*.1;
    const x = bottom ? 510 + 94*Math.sin(phase) : 542 + 263*Math.sin(phase);
    const dip = Math.max(0, -Math.cos(phase*2)) ** 5;
    const y = bottom ? 466 + 23*dip : (fast ? 179 : 316) + i*43 + 8*Math.sin(phase*3);
    const angle = bottom ? dir*(3+7*dip) : 3*Math.sin(phase*6);
    const sx = dir*size*Math.max(.24,Math.abs(Math.tanh(turn*7)));
    el.setAttribute('transform', 'translate('+x+' '+y+') rotate('+angle+') scale('+sx+' '+size+') translate(-80 -27)');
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
    const y = (stage === 'all' ? 48 : 69) + [2,61,82,120,39,18,135][i] + 7*Math.sin(phase*4+i);
    const size = (stage === 'fry' ? .39 : .84) * (1 - i*.047);
    const facing = (dx < 0 ? -1 : 1) * Math.max(.19, Math.abs(Math.tanh(dx*8)));
    el.setAttribute('opacity',1-i*.043);
    el.setAttribute('transform', 'translate('+x+' '+y+') rotate('+(3*Math.sin(clock*3+i))+') scale('+
      size*(facing || .01)+' '+size+') translate(-80 -26)');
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
