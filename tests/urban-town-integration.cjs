const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
function scene(form,stream=false){
 const g=create(7);
 g.run(`init({seed:507784373});paused=true;cities.capital.x=20;cities.capital.y=12;shops={};forestry=GenesisForestry.create();for(const t of world){Object.assign(t,{type:'grass',zone:'auto',growth:0,stock:24});for(const k of ['footprint','plannedSize','anchorX','anchorY','ranch','urbanRole','urbanHub','urbanFeature','urbanObstacle','forestPlot','urbanForestReserve','streetLamp'])delete t[k]}for(const n of npcs){n.x=12;n.y=16;n.home=null}player.x=12;player.y=16;for(let x=10;x<=45;x++)Object.assign(at(x,16),{type:'road',city:'capital'});for(const x of [12,17,22]){placeBuilding(x,15,'capital','house',1);at(x,15).plannedSize=2}for(let y=4;y<=11;y++)for(let x=38;x<=43;x++)at(x,y).type='rock';for(let y=4;y<=10;y++)for(let x=2;x<=8;x++)at(x,y).type='tree';for(let y=0;y<H;y++)for(let x=32;x<=34;x++)at(x,y).type=y===16?'bridge':'water';food=800;wood=800;ore=80;time=144;cities.capital.urbanPlan=GenesisUrban.create(cities.capital,time,{focus:${JSON.stringify(form)},rotation:0},true);if(${JSON.stringify(form)}==='woodland')cities.capital.urbanPlan.workAnchor={x:5,y:7};else if(${JSON.stringify(form)}==='mining')cities.capital.urbanPlan.workAnchor={x:40,y:8};cities.capital.urbanPlan.bank={x:32,y:12};invalidate();syncCity();`);
 if(stream)g.run('enableStreamWorld()');return g;
}
for(const stream of [false,true]){
 for(const form of ['river','farming','woodland','mining']){
  const {run}=scene(form,stream),before=run('GenesisCommerce.worldCash(snapshot())');
  const project=JSON.parse(run('JSON.stringify(urbanHubPlan({x:20,y:12},true))'));assert(project,'real paid public space found');
  run('globalThis.urbanProject=urbanHubPlan({x:20,y:12},true);globalThis.urbanOldWood=wood');assert(run('buildUrbanHub(urbanProject)'));
  assert.equal(run('wood'),800-project.cost);assert(run('cities.capital.urbanPlan.hubs[0].active'));
  assert(run('cities.capital.urbanPlan.hubs[0].size>=3'));assert(run("at(cities.capital.urbanPlan.hubs[0].well.x,cities.capital.urbanPlan.hubs[0].well.y).urbanFeature==='well'"));
  assert(run("!walk(cities.capital.urbanPlan.hubs[0].well.x,cities.capital.urbanPlan.hubs[0].well.y)"));
  assert(run('urbanRoute({x:10,y:16},urbanHubEntrance(cities.capital.urbanPlan.hubs[0]),null,true)!==null'));
  assert(run('cities.capital.urbanPlan.blocks.length>0'),'adopt real old houses');
  assert(run('promoteUrbanMainStreet()'));assert(run('cities.capital.urbanPlan.streets.some(s=>s.id.startsWith("bridge:"))'),'bridge linked to public core');
  const house=JSON.parse(run("JSON.stringify(construct('house',16))"));assert(house);assert(run('isRoad(at('+house.x+','+(house.y+1)+').type)'),'new house south door faces a real paved street');
  const farm=JSON.parse(run("JSON.stringify(construct('farm',8))"));assert(farm);assert(run('urbanDistance('+JSON.stringify(farm)+',cities.capital.urbanPlan.hubs[0])>=8'),'new farm outside public/house core');
  assert(run('buildUrbanCourtyard()'),'a real block receives a protected courtyard');
  if(form==='river')assert(run('developUrbanLandscape()'),'river settlement builds actual shore path');
  if(form==='woodland'){assert(run('developUrbanLandscape()'),'woodland settlement reserves real mature trees');assert(run('cities.capital.urbanPlan.forestReserve.points.length>=6'));assert(run('cities.capital.urbanPlan.forestReserve.points.every(p=>protectedWoodlandTree(at(p.x,p.y)))'));if(!run('cities.capital.urbanPlan.forestBelt'))assert(run('developUrbanLandscape()'),'the next landscape project marks the ordinary rotation belt');assert(run('cities.capital.urbanPlan.forestBelt.trees>0'));}
  assert(run('addUrbanIndustryDetail()'));assert.equal(run('GenesisCommerce.worldCash(snapshot())'),before);
  assert(run('GenesisCivilization.validState(snapshot())'),'complete current town save validates');
  const old=run('JSON.stringify(cities.capital.urbanPlan)');run('globalThis.urbanSaved=snapshot();applySavedRecord({data:urbanSaved,name:"town"})');assert.equal(run('JSON.stringify(cities.capital.urbanPlan)'),old,'old center/streets/history survive ordinary reload');
 }
 const {run}=scene('river',stream);run('globalThis.urbanProject=urbanHubPlan({x:20,y:12},true);wood=0;globalThis.urbanBefore=JSON.stringify(snapshot())');assert.equal(run('buildUrbanHub(urbanProject)'),false);assert(run('JSON.stringify(snapshot())===urbanBefore'),'insufficient material performs no partial construction');
}
// Controlled street fixture, separate from natural-growth acceptance: a real
// door changes sides and a second shop of the same type needs its own link.
for(const stream of [false,true]){
 const {run}=scene('river',stream);
 run(`buildUrbanHub(urbanHubPlan({x:20,y:12},true));placeBuilding(26,15,'capital','market',1);shops.market={type:'market',city:'capital',x:26,y:15,cash:0,stock:{food:0}};invalidate();while(promoteUrbanMainStreet()){};const h=cities.capital.urbanPlan.hubs[0],streetID='shop:'+h.id+':market',oldStreet=cities.capital.urbanPlan.streets.find(s=>s.id===streetID);if(!oldStreet)throw Error('original funded market street missing');oldStreet.name='舊市集街';const oldStreetDates={knownSince:oldStreet.knownSince,builtAt:oldStreet.builtAt};Object.assign(at(26,16),{type:'rock'});Object.assign(at(27,15),{type:'road',city:'capital',urbanRole:'main'});placeBuilding(41,15,'capital','market',1);shops['market-second']={type:'market',city:'capital',x:41,y:15,cash:0,stock:{food:0}};Object.assign(at(41,16),{type:'rock'});Object.assign(at(42,15),{type:'road',city:'capital',urbanRole:'main'});invalidate();const beforeStreets=snapshot(),beforeWood=wood,paidBefore=cities.capital.urbanPlan.woodSpent,unchangedPeople=JSON.stringify(npcs);`);
 assert.equal(run('buildingAccess(shops.market).direction'),'east');
 assert.equal(run("buildingAccess(shops['market-second']).direction"),'east');
 const funded=run('wood');run('wood=0;globalThis.noStreetBudget=JSON.stringify(snapshot())');assert.equal(run('promoteUrbanMainStreet()'),false);assert.equal(run('JSON.stringify(snapshot())'),run('noStreetBudget'),'no partial path/name/history/material changes without budget');run('wood='+funded);
 run('for(let i=0;i<8&&promoteUrbanMainStreet();i++){};syncCity()');
 for(const id of ['market','market-second'])assert(run(`(()=>{const s=cities.capital.urbanPlan.streets.find(s=>s.id==='shop:'+h.id+':${id}'),entry=buildingAccess(shops['${id}']).entry,last=s?.path[s.path.length-1];return !!s&&last.x===entry.x&&last.y===entry.y&&s.path.every(p=>isRoad(at(p.x,p.y).type)&&walk(p.x,p.y))})()`),'each branch links to its actual east door');
 assert(run("oldStreet.name==='舊市集街'&&oldStreet.knownSince===oldStreetDates.knownSince&&oldStreet.builtAt===oldStreetDates.builtAt"),'existing street identity/name/dates preserved');
 assert(run('wood===beforeWood-(cities.capital.urbanPlan.woodSpent-paidBefore)'),'actual new paving paid exactly once');
 assert(run("beforeStreets.world.every((t,i)=>!isRoad(t.type)||isRoad(world[i].type))"),'old roads retained');
 assert.equal(run('JSON.stringify(npcs)'),run('unchangedPeople'));
 assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
 assert(run('GenesisCivilization.validState(snapshot())'));
 run('globalThis.connectedStreets=snapshot();applySavedRecord({data:connectedStreets})');assert(run("cities.capital.urbanPlan.streets.some(s=>s.id==='shop:'+h.id+':market-second')"),'branch street persists through normal reload');
}
// A new subcenter serves a genuinely developed remote residential district.
{
 const {run}=scene('farming');run('buildUrbanHub(urbanHubPlan({x:20,y:12},true));for(const x of [40,43,46,49]){placeBuilding(x,24,"capital","house",1);at(x,24).plannedSize=2;for(let y=17;y<=25;y++)at(x-1,y).type="road"}for(let i=0;i<8;i++)npcs[i].home={x:[40,43,46,49][i%4],y:24};invalidate();time+=144;wood=1000;food=1000');
 assert(run('developUrbanTown()'));assert(run('cities.capital.urbanPlan.hubs.length===2'));assert(run('cities.capital.urbanPlan.history.some(h=>h.kind==="subcenter")'));
}
// Real visitors arrive before gaining a visit, or purchase a real store unit.
{
 const {run}=scene('farming');
 run(`buildUrbanHub(urbanHubPlan({x:20,y:12},true));buildShop('market');const market=Object.keys(shops).find(id=>shops[id].type==='market');const owner=npcIndex.get(shops[market].owner);owner.x=shops[market].x;owner.y=shops[market].y+1;owner.action='經營市集';const guest=npcs.find(n=>n.id!==owner.id&&!n.shop);guest.x=shops[market].x;guest.y=shops[market].y+1;treasury-=10;guest.money+=10;food--;shops[market].stock.food++;guest.hunger=40;guest.health=100;guest.energy=80;const mealCash=GenesisCommerce.worldCash(snapshot()),mealFood=food,mealWallet=guest.money,mealStock=shops[market].stock.food;`);
 assert(run("urbanCommunityTime(guest,'lunch')"));assert.equal(run('shops[market].stock.food'),run('mealStock-1'));assert(run('guest.money<mealWallet'));assert.equal(run('food'),run('mealFood'));assert.equal(run('cities.capital.urbanPlan.hubs[0].marketVisits'),1);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('mealCash'));
 assert.equal(run("urbanCommunityTime(guest,'lunch')"),false,'one purchase per resident/day');
 run(`time=204;const resting=npcs.find(n=>(Math.floor(minutes()/20)+n.id)%3===0&&!n.shop);resting.hunger=20;resting.health=100;resting.energy=40;const h=cities.capital.urbanPlan.hubs[0],half=(h.size-1)/2;const spots=[{x:h.x-half,y:h.y+half},{x:h.x+half,y:h.y-half},{x:h.x,y:h.y+half},{x:h.x-half,y:h.y}];const entry=urbanHubEntrance(h);resting.x=entry.x;resting.y=entry.y;`);
 assert(run("urbanCommunityTime(resting,'leisure')"));run("for(let i=0;i<12&&!resting.urbanVisit?.arrived;i++){travel();urbanCommunityTime(resting,'leisure')}");assert.equal(run('cities.capital.urbanPlan.hubs[0].visits'),1);assert(run("resting.action.includes('休憩')"));assert(run('resting.energy>40'));
 const visits=run('cities.capital.urbanPlan.hubs[0].visits');run('resting.hunger=90');assert.equal(run("urbanCommunityTime(resting,'leisure')"),false);assert.equal(run('cities.capital.urbanPlan.hubs[0].visits'),visits,'survival needs override public recreation');assert(run('GenesisCivilization.validState(snapshot())'));
}
// Relocation preserves the crop and growth, and a restored public well cannot
// appear under a person just because its underlying type is a walkable road.
{
 const {run}=scene('river');run(`buildUrbanHub(urbanHubPlan({x:20,y:12},true));const h=cities.capital.urbanPlan.hubs[0];let oldField;for(let y=h.y-4;y<=h.y+4&&!oldField;y++)for(let x=h.x-4;x<=h.x+4;x++)if(inside(x,y)&&at(x,y).type==='grass'&&!housingReservation(x,y)&&urbanDistance(h,{x,y})<=5){oldField={x,y};break}Object.assign(at(oldField.x,oldField.y),{type:'farm',cropId:'rice',cropLocked:false,growth:73,city:'capital'});invalidate(false);const fieldWood=wood;`);
 assert(run('improveUrbanFarmland()'));assert.equal(run('wood'),run('fieldWood-8'));assert.equal(run('at(oldField.x,oldField.y).type'),'grass');assert(run("targets('farm').some(p=>at(p.x,p.y).cropId==='rice'&&at(p.x,p.y).growth===73&&urbanDistance(p,h)>=8)"));
 run(`const well=h.well;tool='grass';terrainEditor.size=1;beginTerrainStroke(well.x,well.y);finishTerrainStroke();const oldPerson={x:npcs[0].x,y:npcs[0].y};npcs[0].x=well.x;npcs[0].y=well.y;`);assert.equal(run('undoTerrain()'),false);run('Object.assign(npcs[0],oldPerson)');assert(run('undoTerrain()'));assert(run('at(well.x,well.y).urbanObstacle'));assert(run('GenesisCivilization.validState(snapshot())'));
}
console.log('Urban towns: four real forms/core/bridge/main/door/courtyard/outer farm; atomic cost, old-save/history/subcenter; real paid meals/rest/return work and safe well undo; dense+stream passed');
// A healthy town can actually save for a paid hall; emergencies release the
// wage floor. The reserve stays in treasury and never creates a second account.
{
 const {run}=scene('farming');run(`buildUrbanHub(urbanHubPlan({x:20,y:12},true));while(npcs.length<50)spawn(12,16);npcs[0].money+=treasury-100;treasury=100;invalidate();const cashBeforeHall=GenesisCommerce.worldCash(snapshot()),wallet=npcs[1].money;`);
 assert.equal(run('townHallReserve()'),120);run('wage(npcs[1],3)');assert.equal(run('npcs[1].money'),run('wallet'));assert.equal(run('treasury'),100);
 run('cities.capital.governance.priority="health";invalidate(false)');assert.equal(run('townHallReserve()'),0);run('wage(npcs[1],3)');assert.equal(run('npcs[1].money'),run('wallet+3'));
 run('cities.capital.governance.priority="finance";npcs[0].money-=23;treasury+=23;invalidate(false);buildTownHall()');assert.equal(run('targets("hall").length'),1);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('cashBeforeHall'));assert(run('urbanDistance(targets("hall")[0],cities.capital.urbanPlan.hubs[0])<=8'));
 const data=JSON.parse(run('JSON.stringify(snapshot())'));
 for(const mutate of [d=>d.cities.capital.urbanPlan.hubs[0].well.x=-1,d=>d.cities.capital.urbanPlan.projectCursor=100,d=>d.cities.capital.urbanPlan.form='__proto__',d=>d.cities.capital.urbanPlan.hubs[0].visits=-1,d=>d.cities.capital.urbanPlan.streets.push({id:'bad',name:'bad',path:[{x:1e20,y:0}],knownSince:0,builtAt:null})]){const malformed=structuredClone(data);mutate(malformed);run('globalThis.badTown='+JSON.stringify(malformed));assert.equal(run('GenesisCivilization.validState(badTown)'),false)}
}
// The same real new world, ordinary development, food and cash. This short
// regression proves the compact market/plaza/hall cluster; long growth is separate.
{
 const {run}=create(1);run('const originalCash=GenesisCommerce.worldCash(snapshot());while(time<20*144)step();syncCity()');assert.equal(run('GenesisCommerce.worldCash(snapshot())'),run('originalCash'));assert(run('targets("hall").length>0'),'public hall can finish through ordinary taxes/meals and funded construction');assert(run('cities.capital.urbanPlan.hubs.length>0'));assert(run('GenesisCivilization.validState(snapshot())'));
 const proximity=run('urbanDistance(cities.capital.urbanPlan.hubs.find(h=>h.primary),Object.values(shops).find(s=>s.type==="market"))');assert(proximity<=8,'first public plaza adopts the actual original market, without moving it');
}
console.log('Town civic savings, emergency priority, malformed-save rejection and normal20-day market/plaza/hall core passed');
