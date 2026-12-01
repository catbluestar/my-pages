const assert=require('node:assert/strict');const {run,el}=require('./helpers/game-vm.cjs')();
(async()=>{
assert.equal(run('new Set(world.filter(t=>t.type==="farm").map(t=>t.cropId)).size'),10);
assert.equal(run('snapshot().gameVersion'),'0.16.0');
// Real player harvest: every crop, no double stock, actual fodder inventory.
run("mode='player';player.x=25;player.y=12;player.energy=100;player.food=0;player.feed=0");
for(const id of run('Object.keys(GenesisAgriculture.crops)')){
 run(`Object.assign(at(25,12),{type:'farm',growth:100,cropId:'${id}',cropLocked:true,city:'capital'});invalidate();act('harvest')`);
 assert.equal(run('at(25,12).growth'),0);assert.equal(run('at(25,12).cropId'),id);
}
assert.equal(run('player.feed'),12);assert(run('player.food')>0);const originalFood=run('player.food');run("act('harvest')");assert.equal(run('player.food'),originalFood);
// Open fixture land, with real blockers, costs, indexes and collision.
run(`mode='god';Object.assign(cities.capital,{x:24,y:12});territoryOwner=null;world=world.map(()=>({type:'grass',zone:'agriculture',city:'capital'}));chunkWorld.rebuild(world,W,H);for(const n of npcs){n.x=24;n.y=12;n.home=null}player.x=21;player.y=12;food=2000;wood=500;treasury=2000;shops={};invalidate();initializeAgriculture(false)`);
for(const [i,species] of run('Object.keys(GenesisAgriculture.livestock)').entries()){
 assert(run(`buildPasture('${species}',{x:${18+i*4},y:8})`),species+' failed build');
 assert.equal(run(`at(${18+i*4},8).ranch.animals.length`),2);assert(!run(`walk(${18+i*4},8)`));
}
assert.equal(run("wood+world.filter(t=>t.type==='road').length"),380);assert.equal(run('treasury'),1832);assert(run('pastureReservation(18,9)'));run("editMapTile(18,9,'house')");assert.equal(run('at(18,9).type'),'road');assert.equal(run('agricultureOverview().pens.length'),5);
run('const beforeBad=JSON.stringify(snapshot())');assert(!run("buildPasture('cow',{x:18,y:8})"));assert.equal(run('JSON.stringify(snapshot())'),run('beforeBad'),'failed placement must not consume materials');
// Reachability through the future footprint cannot count as a safe entrance.
run("for(const [x,y] of [[44,19],[46,19],[45,20]])at(x,y).type='water';invalidate();const beforeTrap=JSON.stringify(snapshot())");assert(!run("buildPasture('pig',{x:45,y:18})"));assert.equal(run('JSON.stringify(snapshot())'),run('beforeTrap'));
// Food stays integer when fractional feed is supplemented with grain.
run("const cow=at(30,8).ranch;const chicken=at(18,8).ranch;GenesisAgriculture.ensureCity(cities.capital).feed=.4;cow.feed=0;const grainBefore=food;const feedBefore=cities.capital.agriculture.feed;const supplied=fillPasture(cow)");
assert(run('Number.isInteger(food)'));assert(Math.abs(run('grainBefore-food+feedBefore-cities.capital.agriculture.feed-supplied'))<1e-8);
// NPCs care for actual herds; births/products use exactly one economic tick.
run(`time=1;const herder=npcs[0];herder.job=herder.baseJob='畜牧人';herder.shop=null;herder.age=30;herder.hunger=10;herder.energy=100;herder.health=100;herder.x=18;herder.y=9;herder.routine='work';food=100;chicken.feed=0;workPasture(herder)`);assert(run('chicken.feed>0'));
run('for(const p of agricultureOverview().pens)p.tile.ranch.lastCare=100;chicken.lastCare=-1;chicken.products.eggs=2;const oldCityFood=food;workPasture(herder)');assert.equal(run('food-oldCityFood'),2);assert.equal(run('chicken.products.eggs'),0);
run('const oldAges=chicken.animals[0].age;tickCityPastures()');assert.equal(run('chicken.animals[0].age-oldAges'),1);
// Save and load preserves real herds, products, feed, crop selection and buffers.
run("player.feed=7;player.cropChoice='pumpkin';player.livestockChoice='cow';cow.products.milk=3;syncCity()");el('saveSlot').value='slot1';await el('save').onclick();run('init()');await el('load').onclick();assert.equal(el('saveStatus').textContent,'讀取成功');assert.equal(run('at(30,8).ranch.products.milk'),3);assert.equal(run('player.feed'),7);assert.equal(run('player.cropChoice'),'pumpkin');assert.equal(run('agricultureOverview().pens.length'),5);
// Relocating retains the same herd and feed, with a full footprint.
run("const moving=at(18,8).ranch;world.forEach(t=>{t.zone='agriculture'});const keptFeed=moving.feed");assert(run('relocateBuilding({x:18,y:8},18,20)'));assert(run('at(18,20).ranch===moving'));assert.equal(run('moving.feed'),run('keptFeed'));assert.equal(run('at(19,19).anchorX'),18);assert(run('GenesisCivilization.validState(snapshot())'));
run("editMapTile(18,20,'grass')");assert.equal(run('at(18,20).type'),'pasture','live pen cannot be overwritten');
// Player must stand outside the actual entrance, uses energy only on success.
run("mode='player';player.x=18;player.y=21;player.energy=20;moving.products.eggs=3;const inventoryBefore=player.food");assert(run("playerPastureAction('collect')"));assert.equal(run('player.food-inventoryBefore'),3);assert.equal(run('player.energy'),18);assert(!run("playerPastureAction('collect')"));assert.equal(run('player.energy'),18);assert(!run("playerPastureAction('cull')"));assert.equal(run('moving.animals.length'),2);
run('moving.animals.push({...moving.animals[0],id:moving.nextAnimalId++});const oldMeatFood=player.food');assert(run("playerPastureAction('cull')"));assert.equal(run('moving.animals.length'),2);assert.equal(run('player.food-oldMeatFood'),6);
// Feed caravans conserve resources and cash through a blocked route and arrival.
run("cities.east=GenesisCivilization.city('east','東城',60,12);GenesisAgriculture.ensureCity(cities.east).feed=2;syncCity();cities.capital.agriculture.feed=100;cities.east.treasury=100;const moneyBefore=cities.capital.treasury+cities.east.treasury;const shipment=GenesisCivilization.order(cities.capital,cities.east,'feed',10,[{x:40,y:12},{x:41,y:12},{x:42,y:12}]);let transit=[shipment]");assert.equal(run('cities.capital.agriculture.feed'),90);assert.equal(run('cities.east.agriculture.feed'),2);assert.equal(run('cities.capital.treasury+cities.east.treasury'),run('moneyBefore'));
run('transit=GenesisCivilization.advance(transit,cities,()=>false)');assert.equal(run('transit.length'),1);assert.equal(run('cities.east.agriculture.feed'),2);
run('transit=GenesisCivilization.advance(transit,cities,()=>true);transit=GenesisCivilization.advance(transit,cities,()=>true);transit=GenesisCivilization.advance(transit,cities,()=>true)');assert.equal(run('transit.length'),0);assert.equal(run('cities.east.agriculture.feed'),12);
// Legacy slots migrate wheat without resetting growth or inventing herds/feed.
run("init();for(const t of world)if(t.type==='farm'){delete t.cropId;t.growth=73}delete player.feed;delete player.cropChoice;delete player.livestockChoice;delete cities.capital.agriculture;shops.legacyMarket={type:'market',city:'capital',x:40,y:20,stock:{food:2,wood:0,fiber:0},cash:10,sales:0};syncCity()");await el('save').onclick();run('init()');await el('load').onclick();assert.equal(el('saveStatus').textContent,'讀取成功');assert(run("world.filter(t=>t.type==='farm').every(t=>t.cropId==='wheat'&&t.growth===73)"));assert.equal(run('player.feed'),0);assert.equal(run('shops.legacyMarket.stock.feed'),0);assert.equal(run('agricultureOverview().pens.length'),0);
console.log('v0.10 agriculture: 10 harvests, five paid pens, NPC care, feed/food/cash conservation, births clock, relocation, player controls and legacy saves passed');
})().catch(e=>{console.error(e);process.exitCode=1});
