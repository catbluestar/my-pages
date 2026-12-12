'use strict';
const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');

// Controlled transaction fixtures retain the original 12 residents and 2010 G.
// Resources are transferred from existing public stock or actually mined from
// an existing rock; these are not natural
// growth or ordinary-play evidence.
function setup(stream,type='bakery'){
 const vm=create(7),{run}=vm;
 run(`init({seed:7,terrainVersion:4});paused=true;
  for(let y=12;y<=20;y++)for(let x=20;x<=29;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',shade:.5,city:'capital'})}
  for(const n of npcs)n.home=null;placeBuilding(24,16,'capital','${type}',1);at(24,17).type='road';
  const keeper=npcs[0];Object.assign(keeper,{x:24,y:17,age:30,shop:'shop',job:shopDefs['${type}'].job,action:'經營'+shopDefs['${type}'].name,hunger:0,energy:100,health:100});
  treasury-=40;shops={shop:{type:'${type}',city:'capital',x:24,y:16,owner:keeper.id,cash:40,sales:0,stock:Object.fromEntries(shopDefs['${type}'].goods.map(g=>[g.key,0])),materials:{}}};
  player.food+=12;food-=12;player.wood+=8;wood-=8;
  mode='player';room={id:'shop',x:9,y:5};time=4;initializeCommerce();initializeLogistics();invalidate();syncCity();
  ${stream?'enableStreamWorld();':''}
  ${type==='smith'?`const mineOrigin={x:player.x,y:player.y};const miningPoint=resourceCandidates('rock').flatMap(p=>around(p)).find(p=>walk(p.x,p.y));if(!miningPoint)throw Error('fixture has no actual rock access');room=null;player.x=miningPoint.x;player.y=miningPoint.y;for(let i=0;i<4;i++)act('mine');player.x=mineOrigin.x;player.y=mineOrigin.y;room={id:'shop',x:9,y:5};`:''}`);
 assert.equal(run('npcs.length'),12);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);return vm;
}
function unchanged(run,operation,label){
 run('globalThis.beforeDenied=JSON.stringify(snapshot())');
 assert.equal(run(operation).ok,false,label);
 assert.equal(run('JSON.stringify(snapshot())'),run('beforeDenied'),label+' must be atomic');
}
function conserved(run){assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'))}

(async()=>{
 for(const stream of[false,true]){
  const {run,el}=setup(stream);
  run("globalThis.queryBefore=JSON.stringify(snapshot());const originalQueryRandom=Math.random;Math.random=()=>{throw Error('supply quote used world RNG')};for(let i=0;i<100;i++){shopMaterialNeed('shop','food');shopSupplyQuote('shop','food');for(const key of ['__proto__','constructor','toString']){if(shopSupplyQuote('shop',key).quantity!==0)throw Error('prototype material accepted')}}Math.random=originalQueryRandom");
  assert.equal(run('JSON.stringify(snapshot())'),run('queryBefore'));
  assert.equal(run("shopSupplyQuote('shop','food').need"),12);assert.equal(run("shopSupplyQuote('shop','food').quantity"),3);
  for(const [change,restore]of[
   ["mode='god'","mode='player'"],
   ["player.form='duck';player.duck={}","delete player.form;delete player.duck"],
   ['room=null',"room={id:'shop',x:9,y:5}"],
   ["room.id='other'","room.id='shop'"],['room.y=6','room.y=5'],
   ['jumping=true','jumping=false'],['transitioning=true','transitioning=false'],['simulationBusy=true','simulationBusy=false'],
   ['keeper.y=15','keeper.y=17'],["keeper.action='回家休息'","keeper.action='經營麵包店'"],
   ['keeper.age=17','keeper.age=30'],['keeper.age=65','keeper.age=30'],
   ["keeper.city='other'","keeper.city='capital'"],["keeper.shop=null","keeper.shop='shop'"],
   ["shops.shop.commerce.status='closed'","shops.shop.commerce.status='open'"]
  ]){run(change);unchanged(run,"supplyShopMaterial('shop','food',1)",change);run(restore)}
  for(const q of['NaN','Infinity','-1','0','1.5','4','Number.MAX_SAFE_INTEGER'])unchanged(run,`supplyShopMaterial('shop','food',${q})`,'invalid quantity '+q);
  unchanged(run,"supplyShopMaterial('missing','food',1)",'unknown shop');
  unchanged(run,"supplyShopMaterial('shop','wood',1)",'unneeded material');
  run('const priorBag=player.food;food+=player.food;player.food=0');unchanged(run,"supplyShopMaterial('shop','food',1)",'empty bag');run('food-=priorBag;player.food=priorBag');
  run('const priorCash=shops.shop.cash;treasury+=priorCash;shops.shop.cash=0');unchanged(run,"supplyShopMaterial('shop','food',1)",'unfunded store');run('treasury-=priorCash;shops.shop.cash=priorCash');
  // Actual public funds and food may both be exhausted, while paid private
  // ingredients still belong to this bakery. No minting or public subsidy.
  run('player.food+=food;food=0;keeper.money+=treasury;treasury=0;const beforeSupply={bag:player.food,gold:player.gold,cash:shops.shop.cash,practice:keeper.profession.actions};syncCity()');
  assert.equal(run("supplyShopMaterial('shop','food',3).paid"),3);
  assert.equal(run('player.food'),run('beforeSupply.bag-3'));assert.equal(run('player.gold'),run('beforeSupply.gold+3'));assert.equal(run('shops.shop.cash'),run('beforeSupply.cash-3'));assert.equal(run('shops.shop.materials.food'),3);assert.equal(run('shops.shop.stock.bread'),0,'supply does not manufacture inside its callback');assert.equal(run('keeper.profession.actions'),run('beforeSupply.practice+1'));assert.equal(run('shops.shop.commerce.period.purchases'),3);assert.equal(run('food'),0);assert.equal(run('treasury'),0);conserved(run);
  run("produce('shop');syncCity()");assert.equal(run('shops.shop.stock.bread'),3);assert.equal(run('shops.shop.materials.food'),1);assert.equal(run('food'),0);assert.equal(run('treasury'),0);conserved(run);
  run('globalThis.supplySaved=snapshot();globalThis.supplySavedState=JSON.stringify({materials:shops.shop.materials,stock:shops.shop.stock,shopCash:shops.shop.cash,player,profession:keeper.profession})');
  el('saveSlot').value='slot4';el('saveName').value='玩家真供貨';await el('save').onclick();run('init({seed:7,terrainVersion:4})');await el('load').onclick();assert.equal(el('saveStatus').textContent,'讀取成功');
  assert.equal(run('JSON.stringify({materials:shops.shop.materials,stock:shops.shop.stock,shopCash:shops.shop.cash,player,profession:npcs[0].profession})'),run('supplySavedState'));conserved(run);

  // Incoming paid freight suppresses duplicate counter demand both before and
  // after pickup. Cancellation releases the demand, not the returning cargo.
  {
   const {run}=setup(stream);
   run("const city=cities.capital,state=city.logistics,origin=localShipmentPoint('reserve','capital');const shipment=GenesisLogistics.order(city,cityReserveInventory(),origin,localShipmentPoint('shop','shop'),{food:12},time,localBuyer('shop'));syncCity()");
   assert.equal(run('shipment.goods.food'),12);assert.equal(run("shopMaterialNeed('shop','food')"),0);unchanged(run,"supplyShopMaterial('shop','food',1)",'reserved incoming food');conserved(run);
   run('const carrier=npcs[1];Object.assign(carrier,{x:origin.x,y:origin.y});GenesisLogistics.assign(state,shipment,carrier.id);GenesisLogistics.pickup(shipment,carrier)');assert.equal(run('shipment.status'),'carrying');assert.equal(run("shopSupplyQuote('shop','food').quantity"),0);
   run("const beforeCancelCash=shops.shop.cash,beforeReturnFood=food;GenesisLogistics.cancel(shipment,origin,localBuyer('shop'));syncCity()");assert(run('shipment.returning'));assert.equal(run('shops.shop.cash-beforeCancelCash'),12);assert.equal(run('food'),run('beforeReturnFood'));assert.equal(run("shopMaterialNeed('shop','food')"),12);assert.equal(run("supplyShopMaterial('shop','food',3).paid"),3);conserved(run);
   run('carrier.x=origin.x;carrier.y=origin.y;const returned=GenesisLogistics.deliver(state,shipment,cityReserveInventory(),carrier);GenesisLogistics.prune(state);syncCity()');assert(run('returned.returning'));assert.equal(run('food-beforeReturnFood'),12);assert.equal(run('shops.shop.materials.food'),3);assert.equal(run('state.shipments.length'),0);conserved(run);
  }
  // Legacy timed cargo was already deducted/paid by the old game. Count it
  // until its single arrival, and never generate a second packet in a query.
  {
   const {run}=setup(stream);
   run("food-=11;shops.shop.cash-=11;treasury+=11;shops.shop.delivery={goods:{food:11},arrives:time+1};syncCity()");assert.equal(run("shopMaterialNeed('shop','food')"),1);assert.equal(run("shopSupplyQuote('shop','food').quantity"),1);
   unchanged(run,"supplyShopMaterial('shop','food',3)",'stale amount after incoming delivery');assert.equal(run("supplyShopMaterial('shop','food',1).paid"),1);
   run('time++;localLogistics();localLogistics();syncCity()');assert.equal(run('shops.shop.materials.food'),12);assert.equal(run('shops.shop.delivery'),null);assert.equal(run("shopMaterialNeed('shop','food')"),0);conserved(run);
  }
  // Full products and existing materials change real demand without creating
  // transactions; consuming a loaf reopens only the ingredients it requires.
  {
   const {run}=setup(stream);
   run('shops.shop.stock.bread=30');assert.equal(run("shopMaterialNeed('shop','food')"),0);unchanged(run,"supplyShopMaterial('shop','food',1)",'full product stock');
   run('shops.shop.stock.bread=29;food-=1;shops.shop.materials.food=1');assert.equal(run("shopMaterialNeed('shop','food')"),1);assert.equal(run("shopSupplyQuote('shop','food').quantity"),1);assert.equal(run("supplyShopMaterial('shop','food',1).paid"),1);assert.equal(run('shops.shop.materials.food'),2);conserved(run);
  }
  // Ore uses the established 2 G logistics price. Both tool recipes consume
  // actual input and can be purchased back; cash and material owners transfer.
  {
   const {run}=setup(stream,'smith');
   assert.equal(run("shopSupplyQuote('shop','ore').unitPrice"),2);assert.equal(run("supplyShopMaterial('shop','ore',2).paid"),4);assert.equal(run("supplyShopMaterial('shop','wood',3).paid"),3);assert.equal(run("supplyShopMaterial('shop','wood',1).paid"),1);
   run("produce('shop');syncCity()");assert.equal(run('shops.shop.stock.hoe'),1);assert.equal(run('shops.shop.stock.axe'),1);assert.equal(run('shops.shop.materials.ore'),0);assert.equal(run('shops.shop.materials.wood'),0);
   assert(run("buy(player,'shop','hoe')"));assert(run('player.hoe'));assert.equal(run('shops.shop.stock.hoe'),0);conserved(run);
  }
  // An actual foreign shop uses its own private cash and ledger. withCity must
  // restore the original active city and leave both public treasuries alone.
  {
   const {run}=setup(stream);
   run("const foreign=GenesisCivilization.city('foreign','遠城',24,16);cities.foreign=foreign;Object.assign(foreign,{treasury:0,food:0,wood:0,ore:0,fiber:0});shops.shop.city='foreign';keeper.city='foreign';at(24,16).city='foreign';at(24,17).city='foreign';syncCity();const publicBefore=JSON.stringify(Object.fromEntries(Object.entries(cities).map(([id,c])=>[id,c.treasury])));const capitalFood=food");
   assert.equal(run("supplyShopMaterial('shop','food',3).paid"),3);assert.equal(run('activeCity'),'capital');assert.equal(run('food'),run('capitalFood'));assert.equal(run('JSON.stringify(Object.fromEntries(Object.entries(cities).map(([id,c])=>[id,c.treasury])))'),run('publicBefore'));assert.equal(run('shops.shop.materials.food'),3);conserved(run);
  }
  // The separate public market sale also belongs to the shop's actual city,
  // even when its entry tile is attributed to another city at a boundary.
  {
   const {run}=setup(stream,'market');
   run("const foreign=GenesisCivilization.city('foreign','遠城市集',24,16);cities.foreign=foreign;shops.shop.city='foreign';keeper.city='foreign';at(24,16).city='foreign';treasury-=10;foreign.treasury=10;syncCity();const publicCapitalBefore=JSON.stringify({cash:treasury,food,wood,ore,fiber});const beforePublicBag=player.food,beforePublicGold=player.gold;const outsideCity=cityAt(player.x,player.y)");
   assert.equal(run('outsideCity'),'capital','fixture crosses actual shop/entry ownership');
   run('sellResources();syncCity()');assert.equal(run('player.gold-beforePublicGold'),10);assert.equal(run('beforePublicBag-player.food'),2);assert.equal(run('cities.foreign.treasury'),0);assert.equal(run('cities.foreign.food'),2);assert.equal(run('JSON.stringify({cash:treasury,food,wood,ore,fiber})'),run('publicCapitalBefore'),'foreign store public sale must leave capital untouched');conserved(run);
  }
  console.log('Counter supply '+(stream?'stream':'dense')+': actual private payment/demand, no duplicate incoming, refunds/legacy arrival, 0-public-food manufacturing, tools, guards, save/cross-city and 2010G passed');
 }
})().catch(error=>{console.error(error);process.exitCode=1});
