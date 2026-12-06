const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');

for(const streamed of [false,true]){
 const {run}=create(7);
 run(`init({seed:7,terrainVersion:4});paused=true;${streamed?'enableStreamWorld();':''}
  for(let y=5;y<=22;y++)for(let x=5;x<=30;x++){const tile=at(x,y);for(const key of Object.keys(tile))delete tile[key];Object.assign(tile,{type:'grass',growth:0,shade:.5,city:'capital'})}
  shops={};placeBuilding(10,10,'capital','house',1);Object.assign(at(10,11),{type:'road'});
  const walker=npcs[0];npcs=[walker];npcIndex.clear();npcIndex.set(walker.id,walker);Object.assign(walker,{x:10,y:9,home:{x:10,y:10},shop:null,action:'回家休息'});invalidate();
  const beforeQueries=JSON.stringify(snapshot()),sourceRandom=Math.random;let queryRandomCalls=0;Math.random=()=>{queryRandomCalls++;return .5};
  for(let i=0;i<20;i++){buildingAccess(walker.home);atApproachTarget(walker,walker.home);approachGoals(walker.home)}
  Math.random=sourceRandom;`);
 assert.equal(run('queryRandomCalls'),0);
 assert.equal(run('JSON.stringify(snapshot())'),run('beforeQueries'),'door queries preserve every saved field');
 assert.equal(run('buildingAccess(walker.home).direction'),'south');
 assert.equal(run('atApproachTarget(walker,walker.home)'),false,'north wall is not the south door');
 assert.equal(run('indoorNPC(walker,{moving:false})'),false,'resident stays visible while behind the house');
 assert.equal(run('communityApproach(walker,walker.home)'),false,'family routine must also use the door');
 run(`const trace=[{x:walker.x,y:walker.y}];for(let i=0;i<20&&!atApproachTarget(walker,walker.home);i++){travel();trace.push({x:walker.x,y:walker.y})}`);
 assert.equal(run('walker.x'),10);assert.equal(run('walker.y'),11);
 assert(run('trace.every((p,i)=>walk(p.x,p.y)&&(!i||Math.abs(p.x-trace[i-1].x)+Math.abs(p.y-trace[i-1].y)<=1))'));
 assert.equal(run('indoorNPC(walker,{moving:true})'),false,'last visual step must finish');
 assert.equal(run('indoorNPC(walker,{moving:false})'),true);
 // A three-tile facade has its door near the middle, not the lower-left corner.
 run(`placeBuilding(18,14,'capital','house',3);invalidate();const largeDoor=buildingAccess({x:18,y:14}).entry`);
 assert.equal(run('largeDoor.x'),19);assert.equal(run('largeDoor.y'),15);
 // Only accepted definitions may change physical access. These metadata-only
 // fixtures are not formal art, an asset delivery or natural growth evidence.
 run(`const originalEast=GENESIS_ASSETS.buildings['house-1-east-original'],originalWest=GENESIS_ASSETS.buildings['house-1-west-original'],originalNorth=GENESIS_ASSETS.buildings['house-1-north-original'];GENESIS_ASSETS.buildings['house-1-west-original']={...originalWest,enabled:false};GENESIS_ASSETS.buildings['house-1-north-original']={...originalNorth,enabled:false};GENESIS_ASSETS.buildings['house-1-east-original']={...GENESIS_ASSETS.buildings['house-1-original'],facade:'east',qualityAccepted:false};at(10,11).type='grass';at(11,10).type='road';invalidate()`);
 assert.equal(run('buildingAccess(walker.home).direction'),'south','unaccepted direction cannot affect navigation');
 run(`GENESIS_ASSETS.buildings['house-1-east-original'].qualityAccepted=true;invalidate()`);
 assert.equal(run('buildingAccess(walker.home).direction'),'east');
 run(`at(11,10).type='wall';invalidate()`);assert.equal(run('buildingAccess(walker.home).direction'),'south');
 run(`at(10,11).type='wall';invalidate()`);assert.equal(run('buildingAccess(walker.home).fallback'),true);
 assert(run('approachGoals(walker.home).length>0'),'edited old buildings retain emergency access');
 run(`GENESIS_ASSETS.buildings['house-1-east-original']=originalEast;GENESIS_ASSETS.buildings['house-1-west-original']=originalWest;GENESIS_ASSETS.buildings['house-1-north-original']=originalNorth;at(10,11).type='road';invalidate();Object.assign(walker,{x:10,y:9});currentCityTier='far';simulationMode='auto';approach(walker,walker.home);advanceRemoteResident(walker,minutes()+20)`);
 assert.equal(run('walker.x'),10);assert.equal(run('walker.y'),11);
 run(`currentCityTier='near';placeBuilding(24,12,'capital','bakery',1);at(24,13).type='road';shops.bakery={x:24,y:12,type:'bakery',city:'capital',owner:walker.id,stock:{bread:8},cash:100,sales:0};walker.shop='bakery';walker.action='經營麵包店';walker.x=24;walker.y=11;player.x=24;player.y=11;invalidate()`);
 assert.equal(run("ownerPresent('bakery')"),false,'owner is not inside from the back wall');
 assert.equal(run('playerShopTarget()'),null,'E must not enter through the rear wall');
 assert(run('shopDoorHint().includes("南側")'));
 run(`const shopRoute=findVillageRoute(player,{id:'shop:bakery',kind:'shop',x:24,y:12,shopId:'bakery'})`);
 assert.equal(run('shopRoute.status'),'ready');assert.equal(run('shopRoute.path.at(-1).x'),24);assert.equal(run('shopRoute.path.at(-1).y'),13);
 run(`walker.x=player.x=24;walker.y=player.y=13`);
 assert.equal(run("ownerPresent('bakery')"),true);assert.equal(run('playerShopTarget()'),'bakery');
 run(`const oldDoorSnapshot=snapshot();applySavedRecord({name:'門前保存',data:oldDoorSnapshot});paused=true`);
 assert.equal(run('playerShopTarget()'),'bakery');assert.equal(run('buildingAccess({x:24,y:12}).entry.y'),13);
 // Harvesting/social destinations keep their original adjacent semantics.
 assert(run('atApproachTarget({x:6,y:5},{x:6,y:6})'));
 console.log('Real doors, full walking, no premature indoor hiding, facade gates, blocked legacy access, remote travel, E/guide and save/load: '+(streamed?'stream':'dense'));
}
{
 const {run}=create(7);run(`paused=true;for(let y=10;y<=20;y++)for(let x=20;x<=30;x++)Object.assign(at(x,y),{type:'grass',shade:.5,city:'capital'});placeBuilding(24,16,'capital','house',1);const directionResident=npcs[0];Object.assign(directionResident,{home:{x:24,y:16},action:'回家休息',shop:null})`);
 for(const [direction,x,y,fromX,fromY]of [['south',24,17,24,18],['east',25,16,26,16],['west',23,16,22,16],['north',24,15,24,14]]){
  run(`for(const p of [{x:24,y:17},{x:25,y:16},{x:23,y:16},{x:24,y:15}])at(p.x,p.y).type='grass';at(${x},${y}).type='road';Object.assign(directionResident,{x:${fromX},y:${fromY}});travelIntents.delete(directionResident);invalidate();approach(directionResident,directionResident.home);for(let i=0;i<20&&!atApproachTarget(directionResident,directionResident.home);i++)travel()`);
  assert.equal(run('buildingAccess(directionResident.home).direction'),direction);assert.equal(run('directionResident.x'),x);assert.equal(run('directionResident.y'),y);assert(run('indoorNPC(directionResident,{moving:false})'));
 }
 console.log('All four accepted facades use actual road-side doors and real resident walking');
}
{
 const {run}=create(7);run('paused=true;enableStreamWorld();GenesisStream.store(world).resize(8192,8192);W=H=8192;Object.assign(at(31,31),{type:"house",level:1,footprint:1});invalidate();const unloadedBefore=JSON.stringify(snapshot());buildingAccess({x:31,y:31})');
 assert.equal(run('JSON.stringify(snapshot())'),run('unloadedBefore'),'unloaded streamed neighbors cannot change saved world');
 console.log('8192×8192 streamed-neighbor query preserves exact saved data without whole-world allocation');
}
