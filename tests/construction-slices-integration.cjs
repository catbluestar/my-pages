'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./helpers/game-vm.cjs');
const reference=fs.readFileSync('tests/fixtures/construction-v0182.js','utf8');
let queries=0;
for(const seed of [1,2,3,7,42,507784373]){
 const {run}=create(seed);run(reference);
 for(const version of [4,5]){
  run(`init({seed:${seed},terrainVersion:${version}});paused=true`);
  for(const [type,size]of [['house',2],['house',3],['farm',2],['bakery',2],['market',2],['hall',2],['pasture',2],['warehouse',2]])for(const woodland of [false,true]){
   const args=JSON.stringify(type)+',occupiedCells(),'+size+','+woodland;
   const before=run('JSON.stringify(snapshot())');
   const old=run(`JSON.stringify(referenceConstructionSite(${args}))`),current=run(`JSON.stringify(findConstructionSite(${args}))`);
   assert.equal(current,old,`same complete lot/street/farm relocation: seed${seed}/v${version}/${type}/${size}/${woodland}`);
   assert.equal(run('JSON.stringify(snapshot())'),before,'both query paths are read-only');queries++;
  }
  assert(run(`JSON.stringify([...constructionCandidates('market')].map(p=>p.y*W+p.x))===JSON.stringify([...constructionCells()].filter(p=>['grass','tree'].includes(at(p.x,p.y).type)).map(p=>p.y*W+p.x))`),'all eligible terrain in identical row order, with no search-radius limit');
 }
}

(async()=>{
 const sync=create(31),asyncWorld=create(31),fixture=fs.readFileSync('tests/fixtures/large-town.js','utf8');
 for(const g of [sync,asyncWorld]){g.run(fixture);g.run(`makeStressTown('full');time=143;minutePart=9`)}
 let clock=0;asyncWorld.sandbox.performance.now=()=>clock+=5;
 const cash=asyncWorld.run('GenesisCommerce.worldCash(snapshot())');sync.run('advanceMinute()');const pending=asyncWorld.run('advanceMinuteAsync()');let observations=0,constructionObservations=0;
 while(asyncWorld.run('simulationBusy')){
  assert.equal(asyncWorld.run('activeCity'),'capital');assert.equal(asyncWorld.run('shopDirectoryDepth'),0);
  assert.equal(asyncWorld.run('npcs.length'),asyncWorld.run('npcIndex.size'),'new residents are published before any browser yield');
  assert.equal(asyncWorld.run('GenesisCommerce.worldCash(snapshot())'),cash,'every complete construction unit conserves all accounts');
  if(asyncWorld.run('developmentSliceStats.slices')>0)constructionObservations++;
  asyncWorld.run('draw();refresh()');observations++;await new Promise(r=>setTimeout(r,0));
 }
 await pending;assert(constructionObservations>8,'construction phases actually yield within the same city');
 assert.equal(asyncWorld.run('JSON.stringify(snapshot())'),sync.run('JSON.stringify(snapshot())'),'full daily governance/construction/stock/tax/growth equals synchronous execution');
 assert(asyncWorld.run('GenesisCivilization.validState(snapshot())'));
 assert.equal(asyncWorld.run('shopDirectoryDepth'),0);
 console.log(JSON.stringify({status:'passed',exhaustivePlannerQueries:queries,observations,constructionObservations,constructionSlices:asyncWorld.run('developmentSliceStats.slices'),population:asyncWorld.run('npcs.length'),scope:'Historical exhaustive planner oracle; artificial8city1000 correctness fixture, not natural growth evidence'}));
})().catch(e=>{console.error(e);process.exitCode=1});
