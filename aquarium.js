'use strict';
const AQUARIUM_TANKS=[
 {name:'沿岸の水槽',background:'coast',species:[0,1,2,3,4,9,10]},
 {name:'沖合の水槽',background:'offshore',species:[0,5,6,7,8]}
];
function aquariumTank(n){return AQUARIUM_TANKS[n<12?0:Math.floor((n-12)/4)%2===0?1:0]}
function aquariumSchool(world){
 const tank=aquariumTank(Math.max(0,world.total-1));
 const display=world.objects.filter(o=>tank.species.some(i=>o.id==='aquarium-'+i)||o===world.objects.at(-1)).slice(-12);
 const swimming=display.filter(o=>!aquariumBottom(o.id)).sort((a,b)=>a.id.localeCompare(b.id));
 const bed=display.filter(o=>aquariumBottom(o.id));
 return [...swimming.map((o,i)=>({...o,x:12+(i%5)*18,y:30+Math.floor(i/5)*16+(i%2)*5})),
 ...bed.map((o,i)=>({...o,x:9+i*82/Math.max(1,bed.length-1),y:83+i%2*4}))];
}
function aquariumBottom(id){return ['aquarium-2','aquarium-3','aquarium-9','aquarium-10'].includes(id)}
const AQUARIUM_ART=['fish','reef-fish','coral','crab','octopus','squid','turtle','dolphin','whale','eelgrass','rock'];
function aquariumArt(id){
 if(!/^aquarium-\d+$/.test(id))return '';
 const name=AQUARIUM_ART[Number(id.slice(9))];
 return name?'assets/aquarium/'+name+'.webp':'';
}
