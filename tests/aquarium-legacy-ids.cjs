'use strict';
// Baseline from the classroom build, before applying the v0.1 aquarium handoff.
// Artwork reuse alone cannot establish species identity or unlock an environment.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const context=vm.createContext({});
for(const file of ['themes.js','aquarium.js'])vm.runInContext(fs.readFileSync(file,'utf8'),context);
const old=vm.runInContext("items('aquarium')",context);
const names=['小魚','熱帯魚','サンゴ','カニ','タコ','イカ','ウミガメ','イルカ','クジラ','アマモ','飾り岩'];
const files=['fish','reef-fish','coral','crab','octopus','squid','turtle','dolphin','whale','eelgrass','rock'];
for(const [i,name] of names.entries()){
 const id='aquarium-'+i;
 assert.equal(old.find(o=>o.id===id)?.name,name);
 const path=context.aquariumArt(id);
 assert.equal(path,'assets/aquarium/'+files[i]+'.webp');
 assert(fs.existsSync(path));
}
console.log('PASS legacy 11 aquarium ID, label and art references');
