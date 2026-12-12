'use strict';

// Coordinates use the same percentage grid for projection and the 1600×700 souvenir.
function farmSceneObject(object,state,day){
 const activity=farmActivity(object.id,day,state.farmEnv?.weather,state.farmLifeMode);
 const painted=state.farmArtStyle==='painted';
 const resting=painted&&activity==='rest';
 const sheltered=resting&&state.farmLevels?.barn>0;
 const feeding=activity&&painted&&!resting&&object.lifeStage==='adult'&&state.farmLevels?.pasture===2;
 const parked=painted&&activity==='park'&&state.total>=16;
 const index=farmIndex(object.id);
 const x=sheltered?[16,37,58][index-4]:parked?90:object.x;
 const y=sheltered||parked?94:object.y;
 let picture=farmArt(object.id,object.lifeStage,state.farmArtStyle);
 let activityLabel=FARM_ACTIVITY_LABEL[activity];
 if(resting)picture=picture.replace('.webp','-rest.webp');
 if(feeding){
  picture=picture.replace('.webp','-feed.webp');
  if(object.id==='farm-6')activityLabel='水を飲む';
 }
 if(sheltered)activityLabel='畜舎で休息';
 if(parked)activityLabel='車庫で待機';
 return {...object,x,y,activity,sheltered,parked,picture,activityLabel};
}

function farmSceneProps(state,day){
 if(state.farmArtStyle!=='painted'||state.farmLifeMode==='off')return [];
 const props=[];
 function add(name,x,y,width,height){
  props.push({name,x,y,width,height,picture:'assets/farm/painted/'+name+'.webp'});
 }
 const levels=state.farmLevels||{};
 const animals=state.objects.filter(o=>farmAnimal(o.id));
 const resting=farmActivity('farm-4',day,state.farmEnv?.weather)==='rest';
 if(resting&&levels.barn&&animals.length)add('shelter',37,94,64,27);
 for(const animal of animals){
  if(!resting&&levels.pasture&&!(levels.pasture===2&&animal.lifeStage==='adult')){
   if(animal.id==='farm-4')add('grain',11,85,5,8);
   if(animal.id==='farm-5')add('forage',30,85,7,9);
   if(animal.id==='farm-6')add('water',50,85,5,10);
  }
  if(levels.store&&animal.inStock){
   const index=farmIndex(animal.id)-4;
   add(FARM_ANIMAL_PRODUCTS[animal.id],64+index*5,41,4.8,10);
  }
 }
 return props;
}

function renderFarmObject(node,object,state,day){
 const view=farmSceneObject(object,state,day);
 node.classList.add('farm-object');
 node.dataset.id=view.id;
 node.dataset.life=view.lifeStage;
 node.dataset.farmActivity=view.activity;
 node.dataset.sheltered=String(view.sheltered);
 node.dataset.parked=String(view.parked);
 node.style.left=view.x+'%';
 node.style.top=view.y+'%';
 const pic=el('img','farm-picture');
 setFarmPicture(pic,view,state.farmArtStyle);
 node.append(pic);
 const label=[view.lifeLabel,view.activityLabel].filter(Boolean).join('・');
 if(label)node.append(el('span','farm-stage',label));
}

function renderFarmProps(root,state,day){
 const nodes=farmSceneProps(state,day).map(prop=>{
  const image=el('img','farm-prop');
  image.src=prop.picture;
  image.alt='';
  image.dataset.prop=prop.name;
  image.style.left=prop.x+'%';
  image.style.top=prop.y+'%';
  image.style.width=prop.width+'%';
  image.style.height=prop.height+'%';
  image.onerror=()=>image.remove();
  return image;
 });
 root.prepend(...nodes);
}

function farmProductionText(world){
 const economy=farmEconomy(world);
 const entries=[];
 for(const [id,resource] of Object.entries(FARM_ANIMAL_PRODUCTS)){
  if(!world.seen.includes(id)||farmEntry(world,id).units<farmLimit(id))continue;
  const remaining=FARM_PRODUCT_INTERVAL-(economy.cycles[id]||0);
  entries.push(FARM_RESOURCE_NAMES[resource]+'まであと'+remaining+'回');
 }
 return entries.length?'自動獲得で生産　'+entries.join(' ／ '):'';
}

function farmSessionDay(session){
 const mode=$('farmDayMode').value;
 if(mode==='game')return forestGameDay(session?.elapsed||0,num('farmDayMinutes',1,120,15));
 if(mode==='random')return session?.forestRandomDay||'day';
 return actualDay($('daylight').value);
}

function farmSessionClimate(world,session){
 const mode=$('farmSeason').value;
 const season=mode==='cycle'?mode:forestSeasonValue(mode,0,session?.forestRandomSeason);
 return farmClimate(world.total,season,$('farmWeather').value,$('farmQuality').value);
}
