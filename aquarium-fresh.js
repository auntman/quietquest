'use strict';
const byId = id => document.getElementById(id);
const notes = {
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
function draw(){
  const light = quality.selectedIndex === 1;
  fish.forEach((el,i) => {
    const visible = stage !== 'eggs' && (!light || i < 4);
    el.style.display = visible ? '' : 'none';
    if (!visible) return;
    const phase = clock * .21 + [0,.44,-.37,.21,-.18,.63,-.62][i];
    const dx = Math.cos(phase);
    const x = 530 + (271 - i*6)*Math.sin(phase);
    const y = 69 + [2,61,82,120,39,18,135][i] + 7*Math.sin(phase*4+i);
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
  for(const button of buttons) button.setAttribute('aria-pressed',button.dataset.id === id);
  const [question,note,label] = notes[id];
  byId('question').textContent = question;
  byId('note').textContent = note;
  byId('pond').setAttribute('aria-label',label);
  byId('detail').setAttribute('href','#'+id);
  byId('cluster').style.display = id === 'eggs' ? '' : 'none';
  for(const el of fish) el.setAttribute('href',id === 'eggs' ? '#adult' : '#'+id);
  restart();
}
for(const button of buttons) button.onclick = () => choose(button.dataset.id);
quality.onchange = restart;
motion.addEventListener('change',restart);
document.addEventListener('visibilitychange',restart);
choose(stage);
