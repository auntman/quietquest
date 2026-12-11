'use strict';
// Old worlds retain both their discovery count and stable identifiers.
const GROWTH_FAMILIES={
 observation:{themes:['forest','safari','insects','ice'],label:'観察した種類',unit:'種'},
 habitat:{themes:['aquarium','dino'],label:'飼育・環境の発見',unit:'回'},
 building:{themes:['town','park','kingdom','island','robot'],label:'整備した区画',unit:'区画'},
 cultivation:{themes:['farm','flowers'],label:'育成サイクル',unit:'回'},
 exploration:{themes:['dungeon','space','mine','deep'],label:'探索した区域',unit:'区域'},
 companions:{themes:['monster','mythical'],label:'仲間の種類',unit:'種'},
 collection:{themes:['box'],label:'そろったシリーズ',unit:'組'}
};
function themeGrowth(key,world){
 const entry=Object.entries(GROWTH_FAMILIES).find(([,g])=>g.themes.includes(key));if(!entry)return '';
 const [kind,config]=entry,total=world.total,found=new Set(world.seen);
 let score;
 switch(kind){
 case 'observation':if(key==='ice'||key==='insects'){const list=items(key);return '観察記録 '+list.filter(a=>found.has(a.id)).length+' / '+list.length+'枠'}score=key==='forest'?forestCount(world.seen):found.size;break;
 case 'habitat':score=total;break;
 case 'building':if(key==='town')return townProgress(world);score=Math.floor(total/5);break;
 case 'cultivation':score=Math.floor(total/4);break;
 case 'exploration':score=1+Math.floor(total/8);break;
 case 'companions':score=found.size;break;
 case 'collection':{
  const set=items(key);score=0;
  for(let i=0;i<set.length;i+=3)if(set.slice(i,i+3).every(a=>found.has(a.id)))score++;
  break;
 }
 }
 return config.label+' '+score+config.unit;
}

