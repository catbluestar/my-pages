// Fixed-coordinate v4 save/construction regression. New v5 layouts have separate coverage.
const fs=require('fs'),vm=require('vm');const script=fs.readFileSync('js/game.js','utf8');
for(const seed of [7]) {let random=seed;const math=Object.create(Math);math.random=()=>((random=(random*1664525+1013904223)>>>0)/4294967296);const ctx=new Proxy({measureText:()=>({width:0})},{get:(t,p)=>t[p]||(()=>{})});const els={};function el(id){return els[id]??={id,textContent:'',value:'10',options:[],hidden:true,disabled:false,open:false,style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,addEventListener(){},append(){},replaceChildren(){},setAttribute(){},focus(){},showModal(){this.open=true},close(){this.open=false},getBoundingClientRect(){return {left:0,top:0,width:960,height:576}}};}const document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),activeElement:null};const sandbox={document,window:{addEventListener(){}},Image:function(){},performance:{now:()=>Date.now()},setInterval(){},requestAnimationFrame(){},setTimeout,localStorage:{data:{},setItem(k,v){this.data[k]=v},getItem(k){return this.data[k]||null}},confirm:()=>true,console,Math:math,Map,Set,Int32Array,Promise};sandbox.window.window=sandbox.window;vm.createContext(sandbox);for(const f of ['assets/manifest.js','js/assets.js','js/art.js','js/motion.js','js/clock.js','js/worldgen.js','js/city.js','js/storage.js','js/world-index.js','js/simulation.js','js/input.js','js/contracts.js','js/player-life.js','js/village.js','js/chunks.js','js/civilization.js','js/regions.js','js/economy.js','js/render.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);Object.assign(sandbox,sandbox.window);vm.runInContext(script,sandbox);vm.runInContext(fs.readFileSync('js/scenes.js','utf8'),sandbox);vm.runInContext('startGame()',sandbox);(async()=>{const assert=require('node:assert/strict');
vm.runInContext(`init({terrainVersion:4});food=1000;wood=1000;treasury=1000;for(const t of world){t.type='grass';t.zone='auto'}for(let x=0;x<W;x++)at(x,12).type='road';invalidate();for(const n of npcs){n.age=25;n.shop=null}foundCity('capital')`,sandbox);
assert.equal(vm.runInContext('Object.keys(cities).length',sandbox),2);assert.equal(vm.runInContext("npcs.filter(n=>n.city==='city-1').length",sandbox),6);assert.equal(vm.runInContext('food+cities["city-1"].food',sandbox),1000);assert.equal(vm.runInContext('wood+cities["city-1"].wood',sandbox),904);assert.equal(vm.runInContext('treasury+cities["city-1"].treasury',sandbox),1000);
vm.runInContext(`withCity('city-1',()=>{stock('food',-1);wage(npcs.find(n=>n.city==='city-1'),5)})`,sandbox);assert.equal(vm.runInContext('food',sandbox),880);assert.equal(vm.runInContext('cities["city-1"].food',sandbox),119);
assert.equal(vm.runInContext(`orderTrade('city-1','food',10)`,sandbox),true);const length=vm.runInContext('caravans[0].path.length',sandbox);vm.runInContext(`for(let i=0;i<${length};i++)advanceCaravans()`,sandbox);assert.equal(vm.runInContext('caravans.length',sandbox),0);assert.equal(vm.runInContext('cities["city-1"].food',sandbox),129);
vm.runInContext(`Object.assign(at(17,15),{type:'house',city:'capital',level:1});invalidate()`,sandbox);const capacity=vm.runInContext('homeCap(homeList()[0])',sandbox);vm.runInContext(`cities.capital.research.unlocked.push('agriculture','housing');at(19,7).type='farm';at(19,7).city='capital';at(19,7).growth=0;weatherOverride={type:'clear',until:minutes()+60};invalidate();step()`,sandbox);assert.equal(vm.runInContext('at(19,7).growth',sandbox),3.75);assert.equal(vm.runInContext('homeCap(homeList()[0])',sandbox),capacity+2);
els.saveSlot.value='slot1';await els.save.onclick();const saved=vm.runInContext('JSON.stringify(snapshot())',sandbox);vm.runInContext('init({terrainVersion:4})',sandbox);await els.load.onclick();assert.equal(vm.runInContext('Object.keys(cities).length',sandbox),2);assert.equal(vm.runInContext('chunkWorld.get(19,7)===world[7*W+19]',sandbox),true);assert.equal(vm.runInContext('cities.capital.research.unlocked.includes("housing")',sandbox),true);
// Legacy snapshots acquire a capital and partial chunks without regenerating cells.
const legacy=JSON.parse(saved);delete legacy.cities;delete legacy.nextCity;delete legacy.worldEvents;legacy.npcs.forEach(n=>delete n.city);vm.runInContext(`localStorage.setItem('genesis-slot-slot1',${JSON.stringify(JSON.stringify({id:'slot1',name:'legacy',data:legacy}))})`,sandbox);await els.load.onclick();assert.equal(vm.runInContext('Object.keys(cities).length',sandbox),1);assert.equal(vm.runInContext('world.length===W*H',sandbox),true);
vm.runInContext(`for(const t of world){t.type='grass';t.zone='auto'}invalidate();food=1000;wood=1000;treasury=1000;time=120*144;`,sandbox);
const dimensions=vm.runInContext('W+":"+H',sandbox);
assert.equal(vm.runInContext("foundCity('capital',true)",sandbox),false);
assert.equal(vm.runInContext('W+":"+H',sandbox),dimensions);
vm.runInContext(`for(const t of world)t.type='water';invalidate();develop();`,sandbox);
assert.equal(vm.runInContext('W+":"+H',sandbox),dimensions);
// Explicitly clear former lots and occupants before the empty-map building test.
vm.runInContext(`for(const t of world){t.type='grass';for(const key of ['anchorX','anchorY','footprint','plannedSize','streetLamp','pastureAccess','logisticsAccess'])delete t[key]}for(const n of npcs){n.x=24;n.y=12;n.home=null}player.x=24;player.y=12;invalidate();`,sandbox);

vm.runInContext(`editMapTile(21,16,'house3');editMapTile(22,15,'road');editMapTile(12,12,'water');editMapTile(12,12,'road');editMapTile(12,12,'lamp');editMapTile(13,12,'wall');editMapTile(14,12,'fence');`,sandbox);
assert.equal(vm.runInContext('at(21,16).level',sandbox),3);
assert.equal(vm.runInContext("buildingCells(21,16,3).filter(p=>at(p.x,p.y).type==='building-part').length",sandbox),8);
assert.equal(vm.runInContext("at(12,12).type==='bridge'&&at(12,12).streetLamp&&walk(12,12)",sandbox),true);
assert.equal(vm.runInContext('walk(13,12)||walk(14,12)',sandbox),false);
vm.runInContext(`editMapTile(21,16,'grass');for(let x=16;x<32;x++)at(x,12).type='road';invalidate();for(let i=0;i<40;i++)spawn(16,12);buildTownHall();buildTownHall();`,sandbox);
assert.equal(vm.runInContext("at(22,15).type==='grass'&&targets('hall').length===1",sandbox),true);
assert.equal(vm.runInContext('W+":"+H',sandbox),dimensions);

vm.runInContext(`for(const t of world)t.type='grass';for(let y=0;y<H;y++)if(y!==12)at(18,y).type='rock';invalidate();const routeWalker={x:16,y:10};path(routeWalker,[{x:20,y:10}])`,sandbox);let moves=1;while(!vm.runInContext('routeWalker.x===20&&routeWalker.y===10',sandbox)&&moves<50){vm.runInContext('moveOnField(routeWalker,flows.get((10*W+20).toString()))',sandbox);assert.equal(vm.runInContext('walk(routeWalker.x,routeWalker.y)',sandbox),true);moves++}assert.equal(moves,8);vm.runInContext(`const secondWalker={x:44,y:20};path(secondWalker,[{x:20,y:10}])`,sandbox);assert.equal(vm.runInContext('flows.get((10*W+20).toString())[secondWalker.y*W+secondWalker.x]',sandbox),33);
// Roads research accelerates real loading/unloading, rather than creating timer cargo.
vm.runInContext(`time=24;ore=10;wood=100;shops={smith:{type:'smith',city:'capital',x:36,y:12,cash:100,stock:{hoe:0,axe:0},materials:{}}};const freightCity=cities.capital,freightState=GenesisLogistics.ensure(freightCity),freightWorker=npcs[0];freightCity.research.unlocked=freightCity.research.unlocked.filter(k=>k!=='roads');const roadShipment=GenesisLogistics.order(freightCity,cityReserveInventory(),localShipmentPoint('reserve','capital'),localShipmentPoint('shop','smith'),{ore:1,wood:2},time,localBuyer('smith'));freightWorker.job='運輸員';freightWorker.shop=null;freightWorker.x=freightCity.x;freightWorker.y=freightCity.y;GenesisLogistics.assign(freightState,roadShipment,freightWorker.id);GenesisLogistics.pickup(roadShipment,freightWorker);freightWorker.x=35;freightWorker.y=12;freightWorker.action='運送物資';travelIntents.delete(freightWorker);advanceLocalFreightArrivals()`,sandbox);
assert.equal(vm.runInContext('roadShipment.status',sandbox),'carrying');assert.equal(vm.runInContext('shops.smith.materials.ore||0',sandbox),0);
vm.runInContext(`freightCity.research.unlocked.push('roads');advanceLocalFreightArrivals();advanceLocalFreightArrivals()`,sandbox);assert.equal(vm.runInContext('shops.smith.materials.ore',sandbox),1);assert.equal(vm.runInContext('shops.smith.materials.wood',sandbox),2);assert.equal(vm.runInContext('freightState.shipments.length',sandbox),0);
vm.runInContext(`init({terrainVersion:4});paused=true;`,sandbox);
assert(vm.runInContext("homeList().every(({x,y})=>at(x,y).plannedSize===2&&isRoad(at(x,y+1).type)&&buildingCells(x,y,2).filter(p=>p.x!==x||p.y!==y).every(p=>housingReservation(p.x,p.y)))",sandbox));
vm.runInContext(`editMapTile(18,14,'farm');for(const n of npcs)n.home={x:17,y:15};wood=100;improveHousing();`,sandbox);
assert.equal(vm.runInContext("at(17,15).level===2&&at(18,14).type==='building-part'",sandbox),true);
// Give the moved house an explicit accessible south-facing entrance. Its
// destination may otherwise be surrounded by the seeded river/rocks.
vm.runInContext(`at(33,16).type='grass';at(34,16).type='grass';at(33,15).type='grass';at(34,15).type='grass';at(33,17).type='road';invalidate();`,sandbox);
assert.equal(vm.runInContext("relocateBuilding({x:17,y:15},33,16)",sandbox),true);
assert(vm.runInContext("npcs.every(n=>n.home.x===33&&n.home.y===16)&&at(34,15).anchorX===33&&at(18,14).type==='grass'",sandbox));
vm.runInContext(`at(35,9).type='grass';at(19,7).growth=74;invalidate();`,sandbox);
assert(vm.runInContext("relocateBuilding({x:19,y:7},35,9)&&at(35,9).growth===74&&at(19,7).type==='grass'",sandbox));
vm.runInContext(`at(36,9).type='grass';at(47,9).type='bakery';shops.bakery={x:47,y:9,type:'bakery',city:'capital',owner:npcs[0].id,cash:38,stock:{bread:9}};invalidate();`,sandbox);
assert(vm.runInContext("relocateBuilding({x:47,y:9},36,9)&&shops.bakery.x===36&&shops.bakery.cash===38&&shops.bakery.stock.bread===9&&shops.bakery.owner===npcs[0].id",sandbox));
vm.runInContext(`init({terrainVersion:4});delete at(17,15).plannedSize;Object.assign(at(18,14),{type:'farm',growth:53});for(const n of npcs)n.home={x:17,y:15};wood=100;invalidate();improveHousing();`,sandbox);
assert(vm.runInContext("at(17,15).level===2&&world.some(t=>t.type==='farm'&&t.growth===53)",sandbox));
assert(vm.runInContext(`[0,30,60,90].every((date,i)=>climateAt(date*1440,1).season===i)&&
 Array.from({length:30},(_,i)=>i+30).some(date=>climateAt(date*1440+14*60,1).type==='storm'&&climateAt(date*1440+13*60,1).type!=='storm')`,sandbox));
vm.runInContext(`init({terrainVersion:4});weatherOverride={type:'drought',until:minutes()+6000};updateWeather();for(let i=0;i<576;i++)updateWaterSupplies();`,sandbox);
assert.equal(vm.runInContext('cities.capital.waterSupply',sandbox),0);
vm.runInContext(`for(let i=1;i<=8;i++){time=i*36;updateCityEconomy()}`,sandbox);
assert(vm.runInContext('npcs.some(n=>n.sickUntil>time)',sandbox));
vm.runInContext(`init({terrainVersion:4});time=1;food=30;weatherOverride={type:'clear',until:minutes()+60};updateWeather();updateCityEconomy();const warmPrice=price;weatherOverride.type='snow';updateWeather();updateCityEconomy();`,sandbox);
assert(vm.runInContext('price>warmPrice',sandbox));
vm.runInContext(`weatherOverride.until=minutes()+1;advanceMinute();`,sandbox);
assert(vm.runInContext("weatherOverride===null&&weather===climateAt(minutes(),seed).type",sandbox));
vm.runInContext(`init({terrainVersion:4});seed=1;time=400*144;food=1000;wood=1000;treasury=1000;
 for(const t of world)t.type='water';invalidate();const frontierOriginal=world;`,sandbox);
assert.equal(vm.runInContext("foundCity('capital',true,true)",sandbox),false);
assert(vm.runInContext("W===64&&H===32&&world===frontierOriginal&&food===1000&&wood===1000&&treasury===1000",sandbox));
vm.runInContext(`for(const t of world)t.type='grass';at(24,12).type='road';invalidate();`,sandbox);
assert.equal(vm.runInContext("foundCity('capital',true,true)",sandbox),true);
assert(vm.runInContext("Object.keys(cities).length===2&&(cities['city-1'].x>=64||cities['city-1'].y>=32)&&lastExpansion===time&&at(24,12).type==='road'",sandbox));

vm.runInContext(`init({terrainVersion:4});seed=1;time=400*144;food=1000;wood=1000;treasury=1000;
 for(const t of world){t.type='grass';t.zone='green'}
 at(24,12).type='road';
 for(let i=0;i<42;i++)spawn(24,12);
 syncCity();invalidate();developSettlements();`,sandbox);
assert(vm.runInContext("Object.keys(cities).length===2&&lastFounded===time&&npcs.filter(n=>n.city==='city-1').length===6",sandbox));

vm.runInContext(`init({terrainVersion:4});time=576;food=10;wood=1000;ore=0;
 for(const n of npcs)n.age=25;
 for(let i=0;i<20;i++)spawn(16,12);
 develop();`,sandbox);
assert(vm.runInContext("ofType('clinic').length===1&&ofType('school').length===1&&!ofType('bakery').length&&!ofType('smith').length",sandbox));
vm.runInContext(`commercePanel();`,sandbox);
vm.runInContext(`init({terrainVersion:4});time=96;
 for(const tile of world)Object.assign(tile,{type:'rock',zone:'auto'});
 at(24,16).type='road';
 for(let i=0;i<41;i++)placeBuilding(38+(i%20),3+Math.floor(i/20),'capital','house',1);
 for(const p of buildingCells(24,15,2))at(p.x,p.y).type='tree';
 invalidate();food=2000;wood=500;treasury=5000;
 while(npcs.length<164)spawn(24,16);
 `,sandbox);
assert(vm.runInContext("npcs.length===164&&housingCapacity()===164&&!findConstructionSite('house',occupiedCells())",sandbox));
vm.runInContext(`at(25,14).zone='green';improveHousing();`,sandbox);
assert(vm.runInContext("at(25,14).type==='tree'&&housingCapacity()===164",sandbox));
vm.runInContext(`at(25,14).zone='auto';improveHousing();develop();`,sandbox);
assert(vm.runInContext("npcs.length>164&&housingCapacity()===168&&at(24,15).plannedSize===2&&isRoad(at(24,16).type)",sandbox));

vm.runInContext(`init({terrainVersion:4});time=144;wood=31;invalidate();`,sandbox);
assert.equal(vm.runInContext('buildStreetLamp()',sandbox),false);
vm.runInContext(`wood=32;const streetBuilt=buildStreetLamp();`,sandbox);
assert(vm.runInContext("streetBuilt&&wood===24&&world.filter(t=>t.streetLamp&&isRoad(t.type)).length===1",sandbox));
vm.runInContext(`wood=100;time+=144;buildStreetLamp();const streetLights=targets('road').filter(p=>at(p.x,p.y).streetLamp);`,sandbox);
assert(vm.runInContext("streetLights.length===2&&Math.abs(streetLights[0].x-streetLights[1].x)+Math.abs(streetLights[0].y-streetLights[1].y)>=5",sandbox));
els.saveSlot.value='slot2';await els.save.onclick();vm.runInContext('init({terrainVersion:4})',sandbox);await els.load.onclick();
assert.equal(vm.runInContext("world.filter(t=>t.streetLamp&&isRoad(t.type)).length",sandbox),2);
console.log('city founding, size limits, footprints, bridge, street props, civic hall and saves: passed');
})().catch(e=>{console.error(e);process.exitCode=1});}
