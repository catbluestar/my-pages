const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
function differences(a,b,path=''){if(JSON.stringify(a)===JSON.stringify(b))return [];if(!a||!b||typeof a!=='object'||typeof b!=='object')return [{path,a,b}];return [...new Set([...Object.keys(a),...Object.keys(b)])].flatMap(k=>differences(a[k],b[k],path+'.'+k)).slice(0,12)}
for(const streamed of [false,true]){
 const {run}=create(7);
 run(`init({seed:5});paused=true;${streamed?'enableStreamWorld();':''}
  const cutter=npcs[0];cutter.x=7;cutter.y=26;cutter.job='伐木工';cutter.shop=null;
  Object.assign(at(8,26),{type:'tree',stock:2,city:'capital',zone:'green'});invalidate();
  const cashBefore=GenesisCommerce.worldCash(snapshot()),woodBefore=wood;
  const cut1=cutTreeAt({x:8,y:26},1,cutter);wood+=cut1.quantity;`);
 assert.equal(run('at(8,26).type'),'tree');assert.equal(run('at(8,26).stock'),1);
 run('const cut2=cutTreeAt({x:8,y:26},2,cutter);wood+=cut2.quantity');
 assert.equal(run('at(8,26).type'),'grass');assert(run('walk(8,26)'));
 assert.equal(run('wood-woodBefore'),2);assert.equal(run('forestry.harvested'),2);
 assert(run('workReplanting(cutter)'));assert.equal(run('cutter.action'),'種植樹苗');
 const planted=run('time');assert.equal(run('forestry.planted'),1);
 run('const forestSave=snapshot();applySavedRecord({name:"樹苗備份",data:forestSave});paused=true');
 assert(run('GenesisCivilization.validState(snapshot())'));
 assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('cashBefore'));
 run(`time=${planted}+GenesisForestry.maturity-1;updateForestGrowth()`);
 assert.equal(run('at(8,26).type'),'grass','cannot mature before ten resident years');
 run(`npcs[0].x=8;npcs[0].y=26;time++;updateForestGrowth()`);
 assert.equal(run('at(8,26).type'),'grass','do not grow a blocking tree under a resident');
 run('npcs[0].x=7;time+=6;updateForestGrowth()');
 assert.equal(run('at(8,26).type'),'tree');assert.equal(run('at(8,26).stock'),24);
 assert.equal(run('forestry.matured'),1);assert.equal(run('Object.keys(forestry.plots).length'),0);
 run('time++;updateForestGrowth()');assert.equal(run('at(8,26).stock'),24);
 run('const lowStock=cutTreeAt({x:8,y:26},5,npcs[0]);wood+=lowStock.quantity;time+=144;updateForestGrowth()');
 assert.equal(run('at(8,26).stock'),19,'mature trees no longer regenerate timber every tick');
 // A reclaimed planting must never turn a new road or building back into a tree.
 run(`cutTreeAt({x:8,y:26},24,npcs[0]);plantForestPlot(forestry.plots[at(8,26).forestPlot]);at(8,26).type='road';time+=GenesisForestry.maturity;updateForestGrowth()`);
 assert.equal(run('at(8,26).type'),'road');assert.equal(run('Object.keys(forestry.plots).length'),0);
 run('const badForest=snapshot();badForest.forestry.plots["tree-999"]={id:"tree-999",x:1,y:1,city:"capital",felledAt:0,plantedAt:-1};');
 assert.equal(run('GenesisCivilization.validState(badForest)'),false);
 // Trees felled by the player also vanish, and can be replanted by a resident.
 run(`Object.assign(at(9,26),{type:'tree',stock:1,zone:'green'});player.x=9;player.y=25;godCamera={...cam};mode='player';player.energy=100;const oldPlayerWood=player.wood;act('gather')`);
 assert.equal(run('at(9,26).type'),'grass');assert.equal(run('player.wood-oldPlayerWood'),1);
 const beforeDraw=run('JSON.stringify(snapshot())');run('draw()');const afterDraw=run('JSON.stringify(snapshot())');if(beforeDraw!==afterDraw)console.log(differences(JSON.parse(beforeDraw),JSON.parse(afterDraw)));assert(beforeDraw===afterDraw,'draw must not mutate the world');
 console.log('Forestry lifecycle, exact maturity, safe occupation, save/reload, conservation and rendering: '+(streamed?'stream':'dense'));
}

// North/south separation must receive a vertical bridge, using the same daily
// simulation and funding rules rather than a horizontal-only special case.
for(const streamed of [false,true]){
 const {run}=create(7);
 run(`init({seed:5});paused=true;for(const t of world){for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',stock:24,growth:0,shade:.5,zone:'auto'})}
  shops={};cities={capital:GenesisCivilization.city('capital','南向試驗城',22,8)};activeCity=selectedCity='capital';territoryOwner=null;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(y<14)at(x,y).zone='green';if(y>=14&&y<=21)at(x,y).type='water'}
  for(let y=8;y<14;y++)Object.assign(at(22,y),{type:'road',city:'capital'});
  for(const x of [10,14,18]){placeBuilding(x,12,'capital','house',1);at(x,12).plannedSize=2}
  for(const [i,n]of npcs.entries()){n.x=22;n.y=8;n.home={x:10+Math.floor(i/4)*4,y:12};n.shop=null;n.city='capital';n.hunger=10;n.health=100;n.energy=90}
  player.x=22;player.y=8;food=2000;wood=500;treasury=1880;syncCity();invalidate();initializeAgriculture(false);initializeLogistics();initializeCommerce();initializeLife();initializeGovernance(false);initializeWorldEvents(null,false);initializeForestry();
  ${streamed?'enableStreamWorld();':''}time=143;minutePart=9;advanceMinute();syncCity()`);
 assert.equal(run('cities.capital.pioneering.bridgeTiles'),8);
 assert(run("Array.from({length:8},(_,i)=>at(22,14+i)).every(t=>t.type==='bridge'&&t.bridgeAxis==='vertical')"));
 assert(run('homeList().some(p=>p.y>=22)'));assert(run('GenesisCivilization.validState(snapshot())'));
 assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
 console.log('Autonomous vertical sea crossing and funded southern bridgehead: '+(streamed?'stream':'dense'));
}

for(const streamed of [false,true]){
 const {run}=create(7);
 run(`init({seed:5});paused=true;for(const t of world){for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',stock:24,growth:0,shade:.5,zone:'auto'})}
  shops={};cities={capital:GenesisCivilization.city('capital','試驗城',18,16)};activeCity=selectedCity='capital';territoryOwner=null;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(x<28)at(x,y).zone='green';if(x>=28&&x<=39)at(x,y).type='water'}
  for(let x=16;x<28;x++)Object.assign(at(x,16),{type:'road',city:'capital'});for(let x=24;x<28;x++)Object.assign(at(x,16),{type:'grass',zone:'auto'});
  for(const x of [16,20,24]){placeBuilding(x,20,'capital','house',1);at(x,20).plannedSize=2}
  for(const [i,n]of npcs.entries()){n.x=18;n.y=16;n.home={x:16+Math.floor(i/4)*4,y:20};n.shop=null;n.city='capital';n.hunger=10;n.health=100;n.energy=90}
  player.x=18;player.y=16;food=2000;wood=500;treasury=1880;syncCity();invalidate();initializeAgriculture(false);initializeLogistics();initializeCommerce();initializeLife();initializeGovernance(false);initializeWorldEvents(null,false);initializeForestry();
  ${streamed?'enableStreamWorld();':''}
  const crossingCash=GenesisCommerce.worldCash(snapshot()),crossingStart=npcs.length;
  const planned=planPioneerLink();`);
 // A source street need not touch the shore. This invokes nonempty sparse A*
 // routing with the public optional blocker argument omitted or explicitly null.
 assert(run('routeBetween({x:18,y:16},{x:27,y:16})?.length===10'));
 assert(run('routeBetween({x:18,y:16},{x:27,y:16},null)?.length===10'));
 assert.equal(run('routeBetween({x:18,y:16},{x:27,y:16},new Set([16*W+27]))'),null);
 assert(run('!!planned'));assert.equal(run('planned.water.length'),12,'wide sea exceeds the old eight-tile side-street limit');
 assert(run('planned.landing.home.x>=40'));
 run('const originalWorld=JSON.stringify(snapshot());const availableWood=wood;wood=planned.cost+23;const insufficient=JSON.stringify(GenesisStream.is(world)?GenesisStream.store(world).encode():world);');
 assert.equal(run('buildPioneerLink(planned)'),false);assert.equal(run('JSON.stringify(GenesisStream.is(world)?GenesisStream.store(world).encode():world)'),run('insufficient'));
 assert(run('planned.roads.some(p=>p.y===16&&p.x>=24&&p.x<=27)'),'planning includes a real bare-bank approach');
 // Keep the autonomous daily fixture paved: unrelated shop/farm development
 // can otherwise legitimately claim its four deliberately bare cells first.
 run("wood=availableWood;for(let x=24;x<28;x++)at(x,16).type='road';invalidate();syncCity();time=143;minutePart=9;advanceMinute();syncCity()");
 assert.equal(run('cities.capital.pioneering.homesBuilt'),1,'normal daily simulation must trigger the project');
 assert.equal(run('cities.capital.pioneering.bridgeTiles'),12);
 assert(run('homeList().some(p=>p.x>=40)'));assert.equal(run('npcs.length'),run('crossingStart'),'project does not create people');
 assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('crossingCash'));
 assert(run('GenesisCivilization.validState(snapshot())'));
 run(`const bridgeResidents=new Set();for(let i=0;i<2880;i++){advanceMinute();for(const n of npcs)if(n.x>=28&&n.x<=39&&at(n.x,n.y).type==='bridge')bridgeResidents.add(n.id)}syncCity()`);
 assert(run('bridgeResidents.size>0'),'real residents must walk across the new bridge');
 assert(run('npcs.some(n=>n.home?.x>=40&&n.x>=40)'),'the empty continent must become inhabited');
 assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('crossingCash'));
 run('const pioneerSave=snapshot();applySavedRecord({name:"跨海拓殖",data:pioneerSave});paused=true');
 assert(run('GenesisCivilization.validState(snapshot())'));assert.equal(run('cities.capital.pioneering.homesBuilt'),1);
 const after=run('wood');assert.equal(run('developPioneerLinks()'),false,'cooldown prevents duplicate construction');assert.equal(run('wood'),after);
 console.log('Autonomous funded twelve-tile crossing, empty continent, walking settlers, conservation and save/reload: '+(streamed?'stream':'dense'));
 if(streamed){
  run(`for(const n of npcs){n.x=18;n.y=16}W=30000;GenesisStream.store(world).resize(W,H);for(let x=28;x<=19000;x++)Object.assign(at(x,16),{type:'water'});wood=1000000;invalidate();delete cities.capital.pioneering.probe;cities.capital.pioneering.coastCursor=0;planPioneerLink()`);
  assert(run('cities.capital.pioneering.probe.length===8192'),'one coastline survey must yield at the work budget');
  run('planPioneerLink()');assert(run('cities.capital.pioneering.probe.length===16384'),'the next survey resumes rather than rescanning the same ocean');
  assert(run('GenesisStream.store(world).chunks.size<=96'));assert(run('validPioneeringState(snapshot())'));
  console.log('Huge sparse-ocean survey yields after 8192 cells, resumes and keeps the chunk cache bounded');
 }

}
