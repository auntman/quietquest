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
