'use strict';
const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');

// Controlled liquidity regression. Keep the original 12 people and 2010 G;
// the two ingredient units come from existing public grain, never a grant.
for(const streaming of[false,true]){
 const {run}=create(7);
 run(`init({seed:7,terrainVersion:4});paused=true;
  for(let y=12;y<=20;y++)for(let x=20;x<=29;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',shade:.5,city:'capital'})}
  for(const n of npcs)n.home=null;placeBuilding(24,16,'capital','market',1);at(24,17).type='road';
  const keeper=npcs[0],customer=npcs[1];Object.assign(keeper,{age:30,x:24,y:17,shop:'market',job:'商人',action:'經營市集',hunger:0,energy:100,health:100});Object.assign(customer,{age:25,x:24,y:17,shop:null,hunger:60,energy:100,health:100});
  shops={market:{type:'market',city:'capital',x:24,y:16,owner:keeper.id,cash:0,sales:0,stock:{food:0,wood:0,fiber:0,feed:0},materials:{food:1}}};food-=2;player.food++;player.gold+=treasury;treasury=0;time=4;price=1;cities.capital.price=1;initializeCommerce();initializeLogistics();invalidate();syncCity();${streaming?'enableStreamWorld();':''}`);
 const valid=()=>{assert.equal(run('npcs.length'),12);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'))};
 valid();assert.equal(run('shops.market.cash'),0);assert.equal(run('shops.market.stock.food'),0);assert.equal(run('shops.market.materials.food'),1);
 run("const beforePacking={publicFood:food,money:GenesisCommerce.worldCash(snapshot()),work:keeper.profession.actions};produce('market');syncCity()");
 assert.equal(run('shops.market.stock.food'),1,'one real food must be sellable without buying two more first');assert.equal(run('shops.market.materials.food'),0);assert.equal(run('food'),run('beforePacking.publicFood'));assert.equal(run('shops.market.cash'),0);assert.equal(run('keeper.profession.actions'),run('beforePacking.work+1'));valid();
 run("produce('market')");assert.equal(run('shops.market.stock.food'),1);assert.equal(run('keeper.profession.actions'),run('beforePacking.work+1'),'no additional successful work without materials');
 assert.equal(run("itemPrice('market','food')"),2);run('const customerBefore={money:customer.money,hunger:customer.hunger};updateCityEconomy();syncCity()');
 assert.equal(run('shops.market.sales'),1);assert.equal(run('shops.market.stock.food'),0);assert.equal(run('shops.market.cash'),2,'actual customer payment restores private working capital');assert.equal(run('customer.money'),run('customerBefore.money-2'));assert(run('customer.hunger<30'));assert.equal(run('treasury'),0);valid();
 run("mode='player';room={id:'market',x:9,y:5};const beforeSupply={food:player.food,gold:player.gold};const supplied=supplyShopMaterial('market','food',1);syncCity()");assert(run('supplied.ok'));assert.equal(run('supplied.paid'),1);assert.equal(run('shops.market.cash'),1);assert.equal(run('player.food'),run('beforeSupply.food-1'));assert.equal(run('player.gold'),run('beforeSupply.gold+1'));assert.equal(run('shops.market.stock.food'),0,'a counter supply cannot manufacture inside the transaction');
 run("produce('market');syncCity()");assert.equal(run('shops.market.stock.food'),1);assert.equal(run('shops.market.materials.food'),0);assert.equal(run('treasury'),0);valid();
 // A single free shelf slot must consume one unit, not discard a three-unit
 // batch. These separate boundary fixtures assign shelf/material quantities
 // explicitly; only the main recovery above uses the normal initial supplies.
 for(const[key,capacity,maximum]of[['food',24,3],['wood',24,3],['fiber',16,2],['feed',16,2]]){
  run(`shops.market.materials['${key}']=3;shops.market.stock['${key}']=${capacity-1};globalThis.capBefore=shops.market.materials['${key}']+shops.market.stock['${key}'];produce('market');syncCity()`);
  assert.equal(run(`shops.market.stock['${key}']`),capacity);assert.equal(run(`shops.market.materials['${key}']`),2);assert.equal(run(`shops.market.materials['${key}']+shops.market.stock['${key}']`),run('capBefore'));assert.equal(run(`shopMaterialNeed('market','${key}')`),0);
  run(`shops.market.materials['${key}']=0;shops.market.stock['${key}']--;syncCity()`);assert.equal(run(`shopMaterialNeed('market','${key}')`),1,'counter demand must match the one-unit gap');
  run(`shops.market.materials['${key}']=3;shops.market.stock['${key}']=0;produce('market');syncCity()`);assert.equal(run(`shops.market.stock['${key}']`),maximum,'partial packaging preserves the original per-cycle throughput');
 }
 // Pricing keeps a margin over the existing 1 G wholesale grain and still
 // passes through the city's actual scarcity/event price, without changing it.
 run("const originalPrice=price,originalCityPrice=cities.capital.price;price=1;cities.capital.price=1;shops.market.priceFactor=1;const lowPrice=itemPrice('market','food');price=2;cities.capital.price=2;const raisedPrice=itemPrice('market','food');price=originalPrice;cities.capital.price=originalCityPrice");assert.equal(run('lowPrice'),2);assert.equal(run('raisedPrice'),3);
 run("const originalQuoteRandom=Math.random,quoteBefore=JSON.stringify(snapshot());Math.random=()=>{throw Error('quote consumed world RNG')};for(let i=0;i<10;i++){itemPrice('market','food');shopMaterialNeed('market','food');shopSupplyQuote('market','food')}Math.random=originalQuoteRandom");assert.equal(run('JSON.stringify(snapshot())'),run('quoteBefore'));valid();
 run("globalThis.recovered=snapshot();applySavedRecord({name:'真交易恢復市集',data:recovered});paused=true");assert.equal(run('shops.market.cash'),run('recovered.shops.market.cash'));assert.equal(run('JSON.stringify(shops.market.stock)'),run('JSON.stringify(recovered.shops.market.stock)'));valid();
 console.log('Market recovery '+(streaming?'stream':'dense')+': one-unit/no-cash packaging, real customer income/private resupply, exact partial/cap/throughput, scarcity price, readonly quote, save and 2010G passed');
}
