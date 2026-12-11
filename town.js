'use strict';
const TOWN_UNLOCKS=Object.freeze([0,0,0,5,5,12,12,12,24]);
const TOWN_SLOTS=Object.freeze([[13,57],[35,40],[63,57],[87,40],[13,86],[86,58],[60,86],[86,86],[62,40]]);
const TOWN_FILES=Object.freeze(['house','park','shop','school','hospital','office','station','museum','city']);
const TOWN_FACTS=Object.freeze(['生活する場所。','遊びや休息、緑のある場所。','品物やサービスを提供する場所。','子どもたちが学ぶ場所。','診療や治療を受ける場所。','仕事や事業の拠点となる建物。','鉄道に乗り降りする場所。','資料を収集し、保存・展示する施設。','ゲーム内の街の発展を表す特別な景観。']);
function townIndex(id){return /^town-[0-8]$/.test(id)?Number(id.slice(5)):-1}
function townArt(id){const i=townIndex(id);return i<0?'':'assets/town/'+TOWN_FILES[i]+'.webp'}
function townKind(id){const i=townIndex(id);return i<0?'':i===8?'街の発展景観（ゲーム表現）':'施設・街区（箱庭イラスト）'}
function townCandidates(total){return TOWN_UNLOCKS.flatMap((n,i)=>total>=n?[i]:[])}
const TOWN_DISTRICTS=['住宅街','商業地区','公共施設地区'];
const TOWN_ZONE=[0,0,1,2,2,1,1,2,0];
const TOWN_ANNEX={
 'town-0':['集合住宅','apartments',35,57],
 'town-2':['パン屋','bakery',35,86],
 'town-3':['図書館','library',13,40]
};
function townDraw(w,weights,rng=Math.random,focus='all'){
 const available=townCandidates(w.total);
 const local=available.filter(i=>String(TOWN_ZONE[i])===focus);
 const pool=local.length&&rng()<.65?local:available;
 return habitatDraw({species:pool},items('town'),weights,rng,w.seen);
}
function validTownWorks(w){
 const works=w.townWorks;
 return works===undefined||(works!==null&&typeof works==='object'&&!Array.isArray(works)&&Object.entries(works).every(([id,n])=>townIndex(id)>=0&&w.seen.includes(id)&&Number.isSafeInteger(n)&&n>=0&&n<=w.total));
}
function townImprove(w,id){
 const works=w.townWorks??={};
 // When a completed site receives another construction turn, help its district.
 let target=id;
 if(townLevel(w,id)===3){
  const zone=TOWN_ZONE[townIndex(id)],open=w.seen.filter(key=>townIndex(key)>=0&&townLevel(w,key)<3);
  const local=open.filter(key=>TOWN_ZONE[townIndex(key)]===zone);
  const eligible=local.length?local:open;
  if(eligible.length)target=eligible.reduce((a,b)=>(works[a]||0)<=(works[b]||0)?a:b);
 }
 works[target]=(works[target]||0)+1;
}
function townLevel(w,id){const n=w.townWorks?.[id]||0;return n>=6?3:n>=2?2:1}
function townResidents(w){
 const out=[];
 for(const [i,a] of items('town').entries()){
  if(!w.seen.includes(a.id))continue;
  const level=townLevel(w,a.id),[x,y]=TOWN_SLOTS[i];
  out.push({...a,x,y,serial:'plot-'+a.id,level});
  const annex=TOWN_ANNEX[a.id];
  if(annex&&level===3)out.push({...a,name:annex[0],annex:annex[1],x:annex[2],y:annex[3],serial:'annex-'+a.id,level});
 }
 return out;
}
function townMilestones(w){
 const built=w.seen.filter(id=>townIndex(id)>=0);
 const districts=new Set(built.map(id=>TOWN_ZONE[townIndex(id)]));
 return [
 ['街の開拓者',built.length>0],['三街区のまとめ役',districts.size===3],
 ['街の設計士',built.length===9],['にぎわいの街',Object.keys(TOWN_ANNEX).every(id=>townLevel(w,id)===3)],
 ['街区の名匠',built.length===9&&built.every(id=>townLevel(w,id)===3)]
 ];
}
function townProgress(w){
 const facilities=w.seen.filter(id=>townIndex(id)>=0);
 const improved=facilities.filter(id=>townLevel(w,id)>=2).length;
 return '施設 '+facilities.length+' / 9　改良 '+improved+'棟　建設 '+w.total+'回';
}
function townScene(day){
 const node=el('div','scenery town-land');node.dataset.day=day;
 const picture=el('img');picture.src='assets/town/riverside.webp';picture.alt='';node.append(picture);return node;
}
function townTraffic(world,s){
 const old=world.querySelector('.town-traffic');
 if(s.theme!=='town'){old?.remove();return}
 const ids=new Set(s.objects.map(o=>o.id));
 const routes=[];
 if(ids.has('town-0')&&(ids.has('town-2')||ids.has('town-3')))routes.push('walkers');
 if(ids.has('town-2')&&ids.has('town-5'))routes.push('car');
 if(ids.has('town-6'))routes.push('train');
 const key=routes.join('|')+'-'+s.motion+'-'+s.status;
 if(old?.dataset.key===key)return;
 const layer=el('div','town-traffic');layer.dataset.key=key;
 layer.dataset.moving=String(!['一時停止','終了'].includes(s.status)&&s.motion!=='still');
 layer.setAttribute('aria-hidden','true');
 for(const route of routes){const im=el('img');im.className='town-'+route;im.src='assets/town/'+route+'.webp';im.alt='';layer.append(im)}
 if(old)old.replaceWith(layer);else world.append(layer);
}
function townReport(){
 const w=p?.worlds.town||makeWorld(),milestones=townMilestones(w);
 $('townReport').textContent=townProgress(w)+' ／ '+(milestones.filter(m=>m[1]).map(m=>m[0]).join('・')||'まだ建設していません');
 const next=milestones.find(m=>!m[1]);$('townTarget').textContent=next?'次の称号：'+next[0]:'全施設の改良を達成しました。保存した街を観賞できます。';
 $('townDiploma').disabled=!milestones[2][1];
 $('townView').disabled=!p?.worlds.town;
 $('townDistricts').replaceChildren(...TOWN_DISTRICTS.map((name,zone)=>{
  const list=items('town').filter(a=>TOWN_ZONE[townIndex(a.id)]===zone&&w.seen.includes(a.id));
  return el('p','',name+'：'+(list.map(a=>a.name+' Lv.'+townLevel(w,a.id)).join('、')||'未建設'));
 }));
}
function townCertificate(){
 const w=p?.worlds.town;if(!w||!townMilestones(w)[2][1])return;
 const page=el('canvas');page.width=1280;page.height=800;
 const c=page.getContext('2d');c.fillStyle='#faf5e7';c.fillRect(0,0,1280,800);
 c.strokeStyle='#437067';c.lineWidth=4;c.strokeRect(36,36,1208,728);c.textAlign='center';c.fillStyle='#204740';
 for(const [size,y,txt] of [[36,150,'QuietQuest　街づくり'],[80,305,'街の設計士　達成証'],[48,435,p.name],[32,545,'三つの街区に九つの施設がそろいました。'],[28,637,townProgress(w)],[24,715,localDateStamp()]]){
 c.font=size+'px serif';c.fillText(txt,640,y,1150)}
 page.toBlob(b=>{if(b)download('QuietQuest-town-'+localDateStamp()+'.png',b,'image/png')},'image/png');
}
