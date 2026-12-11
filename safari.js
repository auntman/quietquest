'use strict';
const SAFARI_AREAS=[
 {name:'草原',background:'savanna',species:[0,1,2,4,6]},
 {name:'水辺',background:'water',species:[0,2,3,7]},
 {name:'アカシアの林',background:'woods',species:[1,2,4,5,8]}
];
function safariArea(count){
 if(count<6)return SAFARI_AREAS[0];
 if(count<15)return SAFARI_AREAS[[1,0,1][Math.floor((count-6)/3)]];
 return SAFARI_AREAS[[2,0,1][Math.floor((count-15)/3)%3]];
}
function safariChoose(count,candidates,weights,rng=Math.random){
 return habitatDraw(safariArea(count),candidates,weights,rng);
}
function habitatDraw(area,candidates,weights,rng=Math.random,seen=[]){
 const pool=area.species.map(i=>candidates[i]);
 const kinds=[...new Set(pool.map(a=>a.rarity))];
 const sum=kinds.reduce((n,k)=>n+weights[k],0);
 if(!sum){const fresh=pool.filter(a=>!seen.includes(a.id)),eligible=fresh.length?fresh:pool;return eligible[Math.floor(rng()*eligible.length)]}
 let roll=rng()*sum;
 const rarity=kinds.find(k=>(roll-=weights[k])<0);
 const list=pool.filter(a=>a.rarity===rarity),fresh=list.filter(a=>!seen.includes(a.id)),eligible=fresh.length?fresh:list;
 return eligible[Math.floor(rng()*eligible.length)];
}
function safariArt(id){
 const name={'safari-0':'zebra','safari-1':'giraffe','safari-2':'elephant','safari-3':'hippo','safari-4':'rhino','safari-5':'leopard','safari-6':'lion','safari-7':'crocodile','safari-8':'unicorn'}[id];
 return name?'assets/safari/'+name+'.webp':'';
}
function safariHerd(world){
 const area=safariArea(Math.max(0,world.total-1));
 const latest=world.objects.at(-1);
 const residents=world.objects.filter(o=>area.species.some(i=>o.id==='safari-'+i)||o===latest).slice(-8);
 // Group repeated sightings beside each other without changing the saved objects.
 residents.sort((a,b)=>a.id.localeCompare(b.id));
 return residents.map((o,i)=>({...o,x:12+(i%4)*23+(Math.floor(i/4)*4),y:59+Math.floor(i/4)*22+i%2*3}));
}
