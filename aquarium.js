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

// Position the visible specimens without changing discovery history or draw order.
function aquariumLayout(residents){
 const swimmers=residents.filter(o=>!aquariumBottom(o.id)).sort((a,b)=>a.id.localeCompare(b.id));
 const bed=residents.filter(o=>aquariumBottom(o.id));
 const rows=swimmers.length<=2?1:swimmers.length<=8?2:3;
 const cols=Math.ceil(swimmers.length/rows);
 const positions=swimmers.map((o,i)=>{
  const row=Math.floor(i/cols),length=Math.min(cols,swimmers.length-row*cols);
  return {...o,x:50+((i%cols)-(length-1)/2)*Math.min(76/Math.max(1,length-1),31),
   y:(rows===1?45:rows===2?30+row*26:23+row*21)+(i%2?4:0)};
 });
 return positions.concat(bed.map((o,i)=>{
  const row=i>=7?1:0,length=row?bed.length-7:Math.min(7,bed.length);
  const x=50+(i%7-(length-1)/2)*Math.min(78/Math.max(1,length-1),26);
  return {...o,x,y:(bed.length<=7?83:row?88:72)+(i%2?2:0)};
 }));
}
function aquariumBackground(area,day){
 const variant=day==='night'||day==='dusk'?'-'+day:'';
 return 'assets/aquarium/'+area.background+variant+'.webp';
}
