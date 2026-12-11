'use strict';
const FIELD_HABITATS={
 insects:[{name:'花の草原',background:'meadow',species:[0,1,2,3,5,6,9]},{name:'雑木林',background:'grove',species:[0,1,4,6,7,8,10]}],
 ice:[{name:'南極の海辺',background:'antarctic',species:[0,1,3,5,6]},{name:'北極の氷原',background:'arctic',species:[1,2,4,5,6,7,8]}]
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
 if(discoverySerial)add(w.objects.find(o=>o.serial===discoverySerial));
 for(const a of habitatCandidates(key,area)){if(!seen.has(a.id)||species.has(a.id))continue;add(recent.findLast(o=>o.id===a.id)||{...a,img:'',serial:'resident-'+key+'-'+a.id})}
 for(const o of recent.slice().reverse())add(o);
 if(key==='aquarium'){const swimmers=out.filter(o=>!aquariumBottom(o.id)).sort((a,b)=>a.id.localeCompare(b.id)),bed=out.filter(o=>aquariumBottom(o.id));return [...swimmers.map((o,i)=>({...o,x:12+i%5*18,y:30+Math.floor(i/5)*16+i%2*5})),...bed.map((o,i)=>({...o,x:9+i*82/Math.max(1,bed.length-1),y:83+i%2*4}))]}
 if(key==='ice')return iceResidents(out);
 if(key==='safari')return out.sort((a,b)=>a.id.localeCompare(b.id)).map((o,i)=>({...o,x:12+i%4*23+Math.floor(i/4)*4,y:59+Math.floor(i/4)*22+i%2*3}));
 return out.map((o,i)=>{const airborne=key==='insects'&&insectMotion(o.id)==='fly',scenery=key==='insects'&&insectMotion(o.id)==='scenery';return {...o,x:12+i%6*15,y:scenery?87-i%2*4:(airborne?32:63)+Math.floor(i/6)*13+i%2*4,airborne}});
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
