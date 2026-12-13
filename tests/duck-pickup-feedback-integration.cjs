'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./helpers/game-vm.cjs');
const rows=[];
for(const streaming of [false,true]){
 const {run}=create(7);
 run(`init({seed:7,terrainVersion:4});paused=false;${streaming?'enableStreamWorld();':''}
  for(let y=8;y<=16;y++)for(let x=8;x<=16;x++)Object.assign(at(x,y),{type:'grass',city:'capital',growth:0});
  const originalIDs=JSON.stringify(npcs.map(n=>n.id)),originalCash=GenesisCommerce.worldCash(snapshot()),humanPack=JSON.stringify({gold:player.gold,bread:player.bread,food:player.food,feed:player.feed});
  for(const n of npcs)Object.assign(n,{x:25,y:20});const farmer=npcs.find(n=>n.job==='農夫');Object.assign(farmer,{age:30,health:100,hunger:10,energy:100,sickUntil:0,home:null,shop:null,action:'耕作',routine:'work'});
  player.x=10;player.y=11;animalFormChange('duck');mode='player';const field=at(10,10);`);
 for(const crop of ['wheat','rice','corn','potato','carrot','tomato','cabbage','pumpkin','soybean','fodder']){
  run(`Object.assign(at(10,10),{type:'farm',city:'capital',cropId:'${crop}',cropLocked:true,growth:100});animalSetPosition();animalRuntime.stunnedUntil=0;
   var foodBefore=food,feedBefore=cities.capital.agriculture.feed,harvestBefore=cities.capital.agriculture.harvests['${crop}']||0;`);
  assert.equal(run('animalPickupOffer().kind'),'crop');assert(run("animalAct('interact')"));
  assert.equal(run('animalHeld().cropId'),crop);assert.equal(run('at(10,10).growth'),0);
  assert.equal(run('animalHeld().good'),crop==='fodder'?'feed':'food');
  assert.equal(run('food+(animalHeld().good==="food"?1:0)-foodBefore'),crop==='fodder'?0:1);
  assert.equal(run('cities.capital.agriculture.feed+(animalHeld().good==="feed"?1:0)-feedBefore'),crop==='fodder'?3:0);
  run('var actualItemID=animalHeld().id;animalAct("interact")');assert.equal(run('animalHeld()'),null);
  const saved=run('JSON.stringify(snapshot())');run('applySavedRecord({name:"田邊物品控制保存",data:'+saved+'});paused=false;mode="player"');
  assert(run('GenesisCivilization.validState(snapshot())'));assert.equal(run('player.duck.items.length'),1);assert(run('animalAct("interact")'));assert.equal(run('animalHeld().id'),run('actualItemID'));
  assert(run('animalReturn()'));assert.equal(run('animalReturn()'),false);assert.equal(run('player.duck.items.length'),0);
  assert.equal(run('food-foodBefore'),crop==='fodder'?0:1);assert.equal(run('cities.capital.agriculture.feed-feedBefore'),crop==='fodder'?3:0);
  assert.equal(run('cities.capital.agriculture.harvests["'+crop+'"]-harvestBefore'),crop==='fodder'?3:1);
  assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert.equal(run('JSON.stringify(npcs.map(n=>n.id))'),run('originalIDs'));
  assert.equal(run('JSON.stringify({gold:player.gold,bread:player.bread,food:player.food,feed:player.feed})'),run('humanPack'));
  assert(run('GenesisCivilization.validState(snapshot())'));
 }
 run('const currentField=at(10,10);currentField.growth=99;const immatureBefore=JSON.stringify(snapshot())');
 assert.equal(run('animalAct("interact")'),false);assert.equal(run('JSON.stringify(snapshot())'),run('immatureBefore'));
 for(const type of ['tree','rock']){run('currentField.type="'+type+'";var blockedBefore=JSON.stringify(snapshot())');assert.equal(run('animalAct("interact")'),false);assert.equal(run('JSON.stringify(snapshot())'),run('blockedBefore'))}
 // Working residents visibly acknowledge a sound without losing work, moving,
 // replacing their action, or changing any resident/stock/currency field.
 run('currentField.type="farm";currentField.growth=0;const actualFarmer=npcIndex.get(farmer.id);Object.assign(actualFarmer,{x:11,y:11,home:null,shop:null,action:"耕作",routine:"work",age:30,health:100,hunger:10,energy:100,sickUntil:0});animalRuntime.callReady=0;const residentsBefore=JSON.stringify(npcs),cityBefore=JSON.stringify(cities);animalAct("quack")');
 assert(run('animalRuntime.notices.has(actualFarmer.id)'));assert.equal(run('animalOwnsResident(actualFarmer)'),false);
 assert.equal(run('JSON.stringify(npcs)'),run('residentsBefore'));assert.equal(run('JSON.stringify(cities)'),run('cityBefore'));
 assert(run('player.duck.completed.hello!=null'));
 run('const queryBefore=JSON.stringify(snapshot()),realRandom=Math.random;Math.random=()=>{throw Error("readonly duck UI used RNG")};animalOpportunities();renderAnimalUI();draw();Math.random=realRandom');
 assert.equal(run('JSON.stringify(snapshot())'),run('queryBefore'));
 assert(run('villageLabels.pending.some(p=>p.id==="duck-reaction:"+actualFarmer.id)'));
 run('actualFarmer.hunger=95;animalRuntime.callReady=0;animalAct("quack")');assert.equal(run('animalRuntime.notices.has(actualFarmer.id)'),false);
 // A genuine farmer reaction also returns a crop once through the ordinary
 // one-minute reaction flow, using the same public harvest ledger.
 run('Object.assign(actualFarmer,{x:11,y:11,hunger:10,energy:100,action:"耕作"});Object.assign(currentField,{type:"farm",cropId:"carrot",cropLocked:true,growth:100});player.duck.cooldowns={};animalRuntime.stunnedUntil=0;const beforeRecoveryFood=food;animalAct("interact");minutePart++;updateAnimalMinute();minutePart++;updateAnimalMinute()');
 assert.equal(run('player.duck.items.length'),0);assert.equal(run('food-beforeRecoveryFood'),1);assert.equal(run('animalReturn()'),false);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'));
 rows.push({streaming,tenCrops:true,physicalSingleUnit:true,fullSaveDropAndPickup:true,returnOnce:true,unchanged2010AndHumanPack:true,immatureTreeRockAtomic:true,workingAdultVisualResponseWithoutWorkInterruption:true,urgentHungerPreserved:true,renderAndRNGPure:true});
}
console.log(JSON.stringify({status:'passed',scope:'Controlled dense/stream ten-crop conservation and actual working-resident response; not natural-growth or normal-gameplay evidence',rows},null,2));
