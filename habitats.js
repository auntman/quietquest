'use strict';
const FIELD_HABITATS={
 insects:[{name:'花の草原',background:'meadow',species:[0,1,2,3,5,6,9]},{name:'雑木林',background:'grove',species:[0,1,4,6,7,8,10]}],
 ice:[{name:'南極の海辺',background:'antarctic',species:[0,1,3,5,6,7]},{name:'北極の氷原',background:'arctic',species:[1,2,4,5,6,7,8]}]
};
function routeHabitat(key,n){
 if(key==='safari')return safariArea(n);
 if(key==='aquarium')return aquariumTank(n);
 const pair=FIELD_HABITATS[key];
 return pair?pair[n<8?0:Math.floor((n-8)/4)%2===0?1:0]:null;
}
function fieldObjects(key,w){
 const area=routeHabitat(key,Math.max(0,w.total-1));
 return w.objects.filter(o=>area.species.some(i=>o.id===key+'-'+i)).slice(-12).map((o,i)=>{
  const airborne=key==='insects'&&['insects-2','insects-3','insects-7','insects-8'].includes(o.id);
  return {...o,x:12+(i%6)*15,y:(airborne?32:63)+Math.floor(i/6)*13+i%2*4,airborne};
 });
}

const HABITAT_UNLOCKS={safari:[0,6,15],aquarium:[0,12],insects:[0,8],ice:[0,8]};
function habitatAreas(key){return key==='safari'?SAFARI_AREAS:key==='aquarium'?AQUARIUM_TANKS:FIELD_HABITATS[key]||[]}
function habitatUnlocked(key,total){return habitatAreas(key).filter((_,i)=>total>=HABITAT_UNLOCKS[key][i])}
function habitatSelected(key,total,preference='auto',routeCount=total){const areas=habitatAreas(key),selected=areas.find(a=>a.background===preference);return selected&&habitatUnlocked(key,total).includes(selected)?selected:routeHabitat(key,Math.max(0,routeCount))}
function habitatFromState(key,total,background){return habitatAreas(key).find(a=>a.background===background)||routeHabitat(key,Math.max(0,total-1))}
function habitatCandidates(key,area){const list=area?items(key):[];return area?area.species.map(i=>list[i]).filter(Boolean):[]}
function habitatResidents(key,w,area,discoverySerial){if(!area)return [];const allowed=new Set(habitatCandidates(key,area).map(a=>a.id)),recent=w.objects.filter(o=>allowed.has(o.id)),seen=new Set(w.seen),out=[],serials=new Set(),species=new Set(),limit=key==='safari'?8:12;
 const add=o=>{if(o&&out.length<limit&&!serials.has(o.serial)){out.push(o);serials.add(o.serial);species.add(o.id)}};
 if(discoverySerial)add(recent.find(o=>o.serial===discoverySerial));
 for(const o of iceLifeRepresentatives(w,key,area))add(o);
 for(const o of insectLifeRepresentatives(w,key,area))add(o);
 for(const a of habitatCandidates(key,area)){if(!seen.has(a.id)||species.has(a.id))continue;add(recent.findLast(o=>o.id===a.id)||{...a,img:'',serial:'resident-'+key+'-'+a.id})}
 for(const o of recent.slice().reverse())add(o);
 if(key==='aquarium')return aquariumLayout(out);
 if(key==='ice')return icePairResidents(iceResidents(out.map(o=>iceLifeMark(w,o))),w);
 if(key==='safari')return out.sort((a,b)=>a.id.localeCompare(b.id)).map((o,i)=>({...o,x:12+i%4*23+Math.floor(i/4)*4,y:59+Math.floor(i/4)*22+i%2*3}));
 return key==='insects'?out.map((o,i)=>insectPosition(insectLifeMark(w,o),i)):out.map((o,i)=>({...o,x:12+i%6*15,y:63+Math.floor(i/6)*13+i%2*4,airborne:false}));
}

const INSECT_ART=Object.freeze(['ant','ladybug','butterfly','bee','beetle','grasshopper','caterpillar','fly','fantasy-butterfly','flowers','fallen-log']);
function insectArt(id){if(!/^insects-\d+$/.test(id))return '';const name=INSECT_ART[Number(id.slice(8))];return name?'assets/insects/'+name+'.webp':''}
function insectKind(id){return id==='insects-8'?'幻想（架空）':id==='insects-9'||id==='insects-10'?'環境素材':insectArt(id)?'昆虫（AIイラスト・種の同定未確認）':''}
function insectMotion(id){return ['insects-9','insects-10'].includes(id)?'scenery':['insects-2','insects-3','insects-7','insects-8'].includes(id)?'fly':id==='insects-5'?'hop':'crawl'}

const ICE_ART=Object.freeze(['penguin','seal','polar-bear','whale','arctic-fox','snowflake','iceberg','aurora','ice-spirit']);
function iceArt(id){if(!/^ice-[0-8]$/.test(id))return '';return 'assets/ice/'+ICE_ART[Number(id.slice(4))]+'.webp'}
function iceKind(id){if(!iceArt(id))return '';return id==='ice-8'?'幻想（架空）':['ice-5','ice-6','ice-7'].includes(id)?'自然の観察・景観':'動物（AIイラスト・種の同定未確認）'}
function iceMotion(id){return id==='ice-7'?'aurora':id==='ice-5'?'crystal':id==='ice-6'?'iceberg':id==='ice-3'?'swim':id==='ice-1'?'slide':'walk'}
function iceResidents(out){
 const animals=out.filter(o=>!['ice-5','ice-6','ice-7'].includes(o.id)),natural=out.filter(o=>['ice-5','ice-6','ice-7'].includes(o.id));
 const unique=[...new Map(natural.slice().reverse().map(o=>[o.id,o])).values()];
 const scenery=unique.map(o=>({...o,...(o.id==='ice-7'?{x:57,y:23}:o.id==='ice-6'?{x:80,y:60}:{x:14,y:31}),airborne:false}));
 const placed=animals.map((o,i)=>({...o,x:14+i%5*18,y:o.id==='ice-3'?65+i%2*4:76+Math.floor(i/5)*8+i%2*3,airborne:false}));
 return [...scenery,...placed]
}

const INSECT_LIFE_SOURCE='https://www.aist.go.jp/aist_j/press_release/pr2022/pr20220222/pr20220222.html';
const INSECT_LIFE=Object.freeze({
 'insects-1':{name:'テントウムシ',kind:'完全変態',steps:[{at:0,key:'egg',label:'卵',art:'assets/insects/ladybug-egg.svg',diagram:true},{at:300,key:'larva',label:'幼虫',art:'assets/insects/ladybug-larva.webp'},{at:900,key:'pupa',label:'さなぎ',art:'assets/insects/ladybug-pupa.webp'},{at:1800,key:'adult',label:'成虫'}],fact:'ナナホシテントウの例。黄色で細長い卵から、灰色に黒・橙色の模様をもつ幼虫がかえる。幼虫は脱皮を繰り返してさなぎになり、成虫になる。幼虫も成虫もアブラムシを食べる。',source:'https://www.kyoiku-shuppan.co.jp/docs/pages/rika/guide/insect/nanahositentou.html',sourceLabel:'教育出版 Webずかん',extraSource:'https://www.ugui-vc.jp/nature_info/5071/'},
 'insects-2':{name:'チョウ',kind:'完全変態',steps:[{at:0,key:'egg',label:'卵',art:'assets/insects/butterfly-egg.svg',diagram:true},{at:300,key:'larva',label:'幼虫',art:'assets/insects/caterpillar.webp'},{at:900,key:'pupa',label:'さなぎ',art:'assets/insects/butterfly-pupa.webp'},{at:1800,key:'adult',label:'成虫'}],fact:'卵からかえった幼虫は脱皮して成長し、さなぎを経て成虫になる。',source:INSECT_LIFE_SOURCE},
 'insects-5':{name:'バッタ',kind:'不完全変態',steps:[{at:0,key:'egg',label:'卵（卵鞘の例）',art:'assets/insects/grasshopper-eggs.svg',diagram:true},{at:300,key:'nymph',label:'幼虫',art:'assets/forest/characters/locust-young.webp'},{at:1500,key:'adult',label:'成虫'}],fact:'卵からかえった幼虫は脱皮を繰り返し、さなぎを経ずに成虫になる。トノサマバッタの卵は卵鞘に包まれる。',source:'https://www.my.metro.tokyo.lg.jp/w/000-20240705-42348273'}
});
function validInsectLife(w){const l=w.insectLife;if(l===undefined)return true;if(!l||typeof l!=='object'||Array.isArray(l)||!Number.isFinite(l.clock)||l.clock<0||!l.entries||typeof l.entries!=='object'||Array.isArray(l.entries))return false;const ids=new Set();for(const [id,e] of Object.entries(l.entries)){if(!Object.hasOwn(INSECT_LIFE,id)||!w.seen.includes(id)||!e||typeof e!=='object'||Array.isArray(e)||typeof e.serial!=='string'||!e.serial||ids.has(e.serial)||!Number.isFinite(e.joined)||e.joined<0||e.joined>l.clock)return false;ids.add(e.serial)}return true}
function insectLifeStage(id,clock,joined){const c=INSECT_LIFE[id];if(!c)return null;const age=Math.max(0,clock-joined);return c.steps.findLast(step=>age>=step.at)||c.steps[0]}
function insectLifeStart(w,o,{fresh=false,manual=false,area=''}={}){if(fresh||manual||!Object.hasOwn(INSECT_LIFE,o.id)||!w.seen.includes(o.id)||!FIELD_HABITATS.insects.find(a=>a.background===area)?.species.includes(Number(o.id.slice(8)))||w.insectLife?.entries[o.id])return false;const l=w.insectLife??={clock:0,entries:{}};l.entries[o.id]={serial:o.serial,joined:l.clock};return true}
function insectLifeAdvance(w,dt,rate,speed=1){const l=w.insectLife;if(!l||!Number.isFinite(dt)||!Number.isFinite(rate)||!Number.isFinite(speed)||dt<=0||rate<=0)return;const active=Object.entries(l.entries).some(([id,e])=>insectLifeStage(id,l.clock,e.joined).key!=='adult');if(active)l.clock+=dt*Math.min(1,rate)*Math.max(.5,Math.min(2,speed))}
function insectLifeImage(id,stage){return INSECT_LIFE[id]?.steps.find(x=>x.key===stage)?.art||insectArt(id)}
function insectLifeMark(w,o){const l=w.insectLife,e=l?.entries[o.id];if(!e||e.serial!==o.serial)return o;const step=insectLifeStage(o.id,l.clock,e.joined);return {...o,lifeStage:step.key,lifeLabel:step.label}}
function insectLifeRepresentatives(w,key,area){if(key!=='insects'||!w.insectLife)return [];return habitatCandidates(key,area).flatMap(a=>{const e=w.insectLife.entries[a.id];if(!e)return [];return [w.objects.find(o=>o.serial===e.serial&&o.id===a.id)||{...a,img:'',serial:e.serial}]})}
function insectLifeSummary(w){return Object.entries(INSECT_LIFE).map(([id,c])=>{const e=w.insectLife?.entries[id];if(!e)return c.name+'：'+(w.seen.includes(id)?'再発見で観察開始':'未発見');const step=insectLifeStage(id,w.insectLife.clock,e.joined);return c.name+'：'+step.label+(step.key==='adult'?'（成長観察完了）':'（観察中）')}).join(' ／ ')}
function insectMotionFor(o){return o.lifeStage==='egg'||o.lifeStage==='pupa'?'scenery':o.lifeStage==='larva'?'crawl':o.lifeStage==='nymph'?'hop':insectMotion(o.id)}
function insectPosition(o,i){const motion=insectMotionFor(o),airborne=motion==='fly';return {...o,x:12+i%6*15,y:motion==='scenery'?87-i%2*4:(airborne?32:63)+Math.floor(i/6)*13+i%2*4,airborne}}
function insectDemoResidents(key,out,stage){if(key!=='insects'||stage==='adult')return out;return out.map((o,i)=>{const step=INSECT_LIFE[o.id]?.steps.find(x=>x.key===(stage==='juvenile'?(o.id==='insects-5'?'nymph':'larva'):stage));return step?insectPosition({...o,lifeStage:step.key,lifeLabel:step.label},i):o})}
function insectMetamorphosis(id){return ['insects-0','insects-1','insects-2','insects-3','insects-4','insects-7'].includes(id)?'完全変態':id==='insects-5'?'不完全変態':''}

const ICE_DAYS=['day','dusk','night','dawn'];
const ICE_DAY_LABEL={day:'昼',dusk:'夕方',night:'夜',dawn:'朝'};
function iceDayFor(total,mode='cycle'){return ICE_DAYS.includes(mode)?mode:ICE_DAYS[Math.floor(Math.max(0,Number(total)||0)/3)%4]}
function iceDrawArea(area,day){if(!area||day==='night')return area;return {...area,species:area.species.filter(i=>i!==7)}}
function iceVisibleResidents(key,objects,day){return key==='ice'&&day!=='night'?objects.filter(o=>o.id!=='ice-7'):objects}
function iceAuroraAllowed(area,day){return day==='night'&&!!area?.species.includes(7)}
const ICE_FIELD_GUIDE=Object.freeze({
 'ice-0':{label:'環境省 南極キッズ',url:'https://www.env.go.jp/nature/nankyoku/kankyohogo/nankyoku_kids/hakase/kagaku/penguin_idou.html',fact:'ペンギンは空を飛ばない鳥の仲間。翼を使って水の中を泳ぐ。南極にすむ種類もいる。'},
 'ice-1':{label:'サンシャイン水族館',url:'https://sunshinecity.jp/aquarium/animals/azarashi.html',fact:'アザラシは水中で多くの時間を過ごす哺乳類。北極・南極だけでなく、日本近海などにもすむ種類がいる。'},
 'ice-2':{label:'WWFジャパン',url:'https://www.wwf.or.jp/activities/basicinfo/3565.html',fact:'ホッキョクグマは北極圏にすみ、南極には自然分布しない。海氷を利用してアザラシなどを狩る。'},
 'ice-3':{label:'環境省 南極キッズ',url:'https://www.env.go.jp/nature/nankyoku/kankyohogo/nankyoku_kids/donnatokoro/ikimono/umi.html',fact:'クジラは魚ではなく哺乳類。南極の海では、オキアミを食べるヒゲクジラの仲間も見られる。'},
 'ice-4':{label:'米国アラスカ州魚類野生生物局（英語）',url:'https://www.awc.adfg.alaska.gov/index.cfm?adfg=arcticfox.printerfriendly',fact:'ホッキョクギツネは北極圏のツンドラなどにすむ。白色型は夏に褐色の短い毛、冬に白い厚い毛になる。冬も暗い色の型がいる。'},
 'ice-5':{label:'気象庁 雨・雪について',url:'https://www.jma.go.jp/jma/kishou/know/faq/faq1.html',fact:'雪は大気中の水蒸気からできる氷の結晶。気温などの条件によって結晶の形はさまざま。'},
 'ice-6':{label:'環境省 南極地域観測隊同行日記',url:'https://www.env.go.jp/nature/nankyoku/message/article65/65-3.html',fact:'氷山は氷河や棚氷などから分かれて海に浮かぶ大きな氷の塊。海水が凍ってできる海氷とは由来が異なる。'},
 'ice-7':{label:'国立極地研究所',url:'https://www.nipr.ac.jp/antarctic/science-plan9/houga-spuas01.html',fact:'宇宙から降り込む電子などが大気の粒子に衝突して光を出す現象。南北両極で見られる。ゲームでは夜だけ観察できる。'},
 'ice-8':{label:'',url:'',fact:'氷の幻獣はQuietQuestの架空の生き物。実在動物や自然現象ではない。'}
});

const ICE_CHICK_GROW_SECONDS=1800;
function iceNorthSeason(total,mode='cycle'){return mode==='summer'||mode==='winter'?mode:Math.floor(Math.max(0,Number(total)||0)/12)%2?'summer':'winter'}
function iceSeasonFor(area,total,mode='cycle'){const north=iceNorthSeason(total,mode);return area?.background==='antarctic'?(north==='summer'?'winter':'summer'):north}
function iceSeasonLabel(season){return season==='summer'?'夏':'冬'}
function validIceLife(w){const l=w.iceLife;if(l===undefined)return true;return !!(l&&typeof l==='object'&&!Array.isArray(l)&&Number.isFinite(l.clock)&&l.clock>=0&&l.clock<=ICE_CHICK_GROW_SECONDS&&typeof l.serial==='string'&&l.serial&&typeof l.parentSerial==='string'&&l.parentSerial&&l.serial!==l.parentSerial&&w.seen.includes('ice-0'))}
function iceLifeStart(w,o,{fresh=false,manual=false,area=''}={}){if(o.id!=='ice-0'||fresh||manual||area!=='antarctic'||w.iceLife||!w.seen.includes('ice-0')||typeof o.serial!=='string'||!o.serial)return false;const parent=w.objects.findLast(x=>x.id==='ice-0'&&typeof x.serial==='string'&&x.serial&&x.serial!==o.serial);w.iceLife={clock:0,serial:o.serial,parentSerial:parent?.serial||'ice-parent-'+o.serial};return true}
function iceLifeAdvance(w,dt,rate){const l=w.iceLife;if(!l||!Number.isFinite(dt)||!Number.isFinite(rate)||dt<=0||rate<=0)return;l.clock=Math.min(ICE_CHICK_GROW_SECONDS,l.clock+dt*Math.min(1,rate))}
function iceLifeStage(w){return !w.iceLife?null:w.iceLife.clock>=ICE_CHICK_GROW_SECONDS?'grown':'chick'}
function iceLifeSummary(w){return !w.iceLife?(w.seen.includes('ice-0')?'南極で再発見するとヒナの観察が始まります':'ペンギン未発見'):iceLifeStage(w)==='grown'?'ペンギン：成長観察完了':'ペンギンのヒナ：成長観察中（あと'+Math.ceil((ICE_CHICK_GROW_SECONDS-w.iceLife.clock)/60)+'分・有効育成時間）'}
function iceLifeRepresentatives(w,key,area){if(key!=='ice'||area?.background!=='antarctic'||!w.iceLife)return [];const a=items('ice')[0],l=w.iceLife,child=w.objects.find(o=>o.id==='ice-0'&&o.serial===l.serial)||{...a,img:'',serial:l.serial};if(iceLifeStage(w)==='grown')return [child];const parent=w.objects.find(o=>o.id==='ice-0'&&o.serial===l.parentSerial)||{...a,img:'',serial:l.parentSerial};return [parent,child]}
function iceLifeMark(w,o){return w.iceLife&&o.id==='ice-0'&&o.serial===w.iceLife.serial?{...o,lifeStage:iceLifeStage(w),lifeLabel:iceLifeStage(w)==='chick'?'ヒナ':'成長後'}:o}
function icePairResidents(out,w){const l=w.iceLife;if(!l||iceLifeStage(w)!=='chick')return out;const p=out.find(o=>o.serial===l.parentSerial),c=out.find(o=>o.serial===l.serial);if(!p||!c)return out;return out.map(o=>o.serial===l.serial?{...o,x:Math.min(91,p.x+7),y:Math.min(88,p.y+5)}:o)}
function iceVariantArt(id,season,stage){if(id==='ice-0'&&stage==='chick')return 'assets/ice/penguin-chick.webp';if(id==='ice-4'&&season==='summer')return 'assets/ice/arctic-fox-summer.webp';return iceArt(id)}
function iceDemoResidents(key,out,mode){if(key!=='ice'||mode!=='family')return out;const p=out.find(o=>o.id==='ice-0');if(!p)return out;return [...out,{...p,serial:'demo-ice-chick-'+p.serial,x:Math.min(91,p.x+7),y:Math.min(88,p.y+5),lifeStage:'chick',lifeLabel:'ヒナ'}].slice(0,13)}

// Phase 1, v1.0. Keep the legacy IDs in the album and save file.
const HABITAT_EXTRAS = new Set(['aquarium-9','aquarium-10','insects-9','insects-10','ice-5','ice-6','ice-7']);
const HABITAT_FANTASY = new Set(['safari-8','insects-8','ice-8']);
function habitatSection(id){
 if(id==='ice-7')return '自然観察';
 if(HABITAT_EXTRAS.has(id))return '環境素材';
 return HABITAT_FANTASY.has(id)?'幻想':'生き物';
}
function habitatSummary(list,ids){
 const found=new Set(ids),counts=new Map();
 for(const a of list){
  const kind=habitatSection(a.id),pair=counts.get(kind)||[0,0];
  if(found.has(a.id))pair[0]++;
  pair[1]++;
  counts.set(kind,pair);
 }
 return [...counts].map(([kind,[n,total]])=>kind+' '+n+' / '+total).join(' ・ ');
}
// Keep the existing opportunity for scenery, and always give a regular sighting too.
function habitatEncounter(area,list,weights,seen,rng=Math.random){
 const first=habitatDraw(area,list,weights,rng,seen);
 if(!HABITAT_EXTRAS.has(first.id))return {animal:first};
 const species=area.species.filter(i=>habitatSection(list[i].id)==='生き物');
 if(!species.length)return {animal:first};
 return {animal:habitatDraw({species},list,weights,rng,seen),extra:first};
}
function habitatResponse(o){
 if(HABITAT_EXTRAS.has(o.id)||['egg','pupa'].includes(o.lifeStage)||o.id==='aquarium-2')return 'still';
 if(['safari-1','safari-2','safari-3','safari-4','ice-2','ice-3','aquarium-7','aquarium-8'].includes(o.id))return 'watch';
 if(o.id.startsWith('aquarium-')||['ice-0','ice-1'].includes(o.id))return 'dive';
 return 'shelter';
}
function habitatDisplay(key,objects,day,quality,width,cores){
 const residents=iceVisibleResidents(key,objects,day);
 const max=quality==='light'||(cores>0&&cores<=2)?4:width>0&&width<560?8:12;
 let count=0;
 return residents.filter(o=>HABITAT_EXTRAS.has(o.id)||++count<=max);
}
