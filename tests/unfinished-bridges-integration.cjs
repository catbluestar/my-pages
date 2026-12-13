'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),create=require('./helpers/game-vm.cjs');
const input=path.join(__dirname,'fixtures/normal-village-v024-river1.json'),raw=fs.readFileSync(input,'utf8'),rows=[];
function loaded(stream){const g=create(707);g.run('applySavedRecord({name:"原正常43人河岸",data:'+raw+'});paused=true;'+(stream?'enableStreamWorld();':''));return g}
for(const stream of [false,true]){
 const {run}=loaded(stream);
 assert.equal(run('npcs.length'),43);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
 assert.equal(run("at(27,27).type+'|'+at(27,28).type"),'water|water');
 run('globalThis.originalBridgeIDs=npcs.map(n=>n.id);globalThis.bridgePlan=planPioneerLink(unfinishedBridgeCoasts(),true)');
 assert(run('!!bridgePlan'),'the real existing bridge tip has a funded walkable opposite bank');
 assert.equal(run('bridgePlan.coast.x'),27);assert.equal(run('bridgePlan.coast.y'),26);assert.equal(run('bridgePlan.water.length'),2);
 assert(run('bridgePlan.completion&&bridgePlan.landing.home===null'),'traffic does not require or create a bridgehead house');
 assert.equal(run('bridgePlan.cost'),run('bridgePlan.water.length*6+bridgePlan.roads.length'));
 const available=run('wood');run('wood=bridgePlan.cost+23;globalThis.insufficientBridge=JSON.stringify(snapshot())');
 assert.equal(run('buildPioneerLink(bridgePlan)'),false);assert.equal(run('JSON.stringify(snapshot())'),run('insufficientBridge'),'whole project refuses insufficient reserve without partial road/house/bridge');
 run('wood='+available+';globalThis.beforeBridgeWood=wood;globalThis.beforeBridgeHomes=homeList().map(p=>({...p}));globalThis.bridgeNPCs=JSON.stringify(npcs)');
 assert(run('buildPioneerLink(bridgePlan)'));
 assert.equal(run('wood'),run('beforeBridgeWood-bridgePlan.cost'));assert.equal(run('JSON.stringify(npcs)'),run('bridgeNPCs'),'no residents injected or teleported');
 assert(run('beforeBridgeHomes.every(p=>homeList().some(q=>sameHome(p,q)))'),'original homes retained');
 assert.equal(run('homeList().length'),run('beforeBridgeHomes.length'),'completion does not insert a free or unwanted house');
 assert(run("[27,28].every(y=>at(27,y).type==='bridge'&&at(27,y).bridgeAxis==='vertical')"));
 assert(run('reachableTiles()[29*W+27]'),'landing becomes reachable');
 assert(run('sparseRoute({x:player.x,y:player.y},bridgePlan.landing.route[bridgePlan.landing.route.length-1])?.some(p=>p.x===27&&p.y===28)'),'actual path crosses both newly funded water cells');
 assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'));
 run('globalThis.finishedBridge=snapshot();applySavedRecord({data:finishedBridge})');assert(run("[27,28].every(y=>at(27,y).type==='bridge')"));
 // Two untouched, normally grown worlds advance through the normal daily
 // dispatcher. The observer is detached and must not alter model or RNG.
 let control,observed;
 for(const observe of [false,true]){
  const g=loaded(stream),r=g.run;
  r('globalThis.bridgeTrace=[];globalThis.startMinute=minutes();globalThis.originalIDs=npcs.map(n=>n.id)');
  if(observe)r('globalThis.actualBridgeBuilder=buildPioneerLink;buildPioneerLink=function(plan){const before=wood,result=actualBridgeBuilder(plan);if(result)bridgeTrace.push({cost:plan.cost,water:plan.water,roads:plan.roads.length,woodBefore:before,woodAfter:wood,minute:minutes(),population:npcs.length,currency:GenesisCommerce.worldCash(snapshot())});return result}');
  r('for(let i=0;i<1440;i++){advanceMinute();if(i%60===0&&GenesisCommerce.worldCash(snapshot())!==2010)throw Error("bridge daily currency")}syncCity()');
  assert.equal(r('minutes()-startMinute'),1440);assert.equal(r('GenesisCommerce.worldCash(snapshot())'),2010);assert(r('GenesisCivilization.validState(snapshot())'));
  assert(r("[27,28].every(y=>at(27,y).type==='bridge')"),'normal daily development finishes the original bridge despite spare housing');
  const model=r('JSON.stringify(snapshot())'),rng=JSON.parse(r('JSON.stringify(Array.from({length:8},()=>Math.random()))'));
  if(observe){observed={model,rng};const trace=JSON.parse(r('JSON.stringify(bridgeTrace)'));assert.equal(trace.length,1);assert.equal(trace[0].water.length,2);assert.equal(trace[0].woodAfter,trace[0].woodBefore-trace[0].cost);assert.equal(trace[0].currency,2010);rows.push({stream,initialPopulation:43,finalPopulation:r('npcs.length'),elapsedMinutes:1440,originalIDsRetained:r('originalIDs.every(id=>npcs.some(n=>n.id===id))'),bridge:trace[0],currency:2010,valid:true,scope:'Untouched original43 world, normal daily dispatcher; no resources/NPCs/money injected. Separate direct insufficient-budget fixture above is not natural-growth proof.'})}else control={model,rng};
 }
 assert.equal(observed.model,control.model);assert.deepEqual(observed.rng,control.rng);
}
if(process.env.BRIDGE_COMPLETION_REPORT){const p=path.resolve(process.env.BRIDGE_COMPLETION_REPORT);fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify({status:'passed',inputSHA256:crypto.createHash('sha256').update(raw).digest('hex'),rows,allObservedModelsEqual:true,next8RandomEqual:true},null,2)+'\n')}
console.log('Real43-person unfinished bridge: exact full cost/atomic reserve/oldNPCs/homes/save; normal daily dense+stream completion anddetached observation whole-model/RNG equality passed');
