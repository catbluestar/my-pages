'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
const reference=fs.readFileSync(path.join(__dirname,'fixtures/shop-search-v030.js'),'utf8');
const reports=[];
const inputs=[['normal43',path.join(__dirname,'fixtures/normal-village-v024-woodland12.json')]];
if(process.env.SHOP_SEARCH_REAL_CITY_SAVE)inputs.push(['realOldCity',process.env.SHOP_SEARCH_REAL_CITY_SAVE]);
for(const[label,input]of (process.env.SHOP_SEARCH_ONLY_QUOTE_CASES==='1'?[]:inputs))for(const stream of[false,true]){
 const raw=fs.readFileSync(input,'utf8'),old=create(707),next=create(707);
 for(const vm of[old,next])vm.run('applySavedRecord({name:"原村商店查詢完整日對照",data:'+raw+'});paused=true;'+(stream?'enableStreamWorld();':''));
 old.run(reference);
 for(const vm of[old,next])vm.run('globalThis.priceQueries=0;const countedItemPrice=itemPrice;itemPrice=function(...args){priceQueries++;return countedItemPrice(...args)}');
 assert.equal(next.run('JSON.stringify(snapshot())'),old.run('JSON.stringify(snapshot())'));
 for(const vm of[old,next])vm.run('for(let i=0;i<1440;i++)advanceMinute()');
 assert.equal(next.run('JSON.stringify(snapshot())'),old.run('JSON.stringify(snapshot())'),'every world field must equal historical search after a complete day');
 assert.equal(next.run('JSON.stringify(Array.from({length:8},()=>Math.random()))'),old.run('JSON.stringify(Array.from({length:8},()=>Math.random()))'),'subsequent world RNG must remain equal');
 const before=old.run('priceQueries'),after=next.run('priceQueries');assert(after<=before);if(before>0)assert(after<before,'real queries must fall without skipping simulation');
 for(const vm of[old,next]){assert.equal(vm.run('GenesisCommerce.worldCash(snapshot())'),2010);assert(vm.run('GenesisCivilization.validState(snapshot())'))}
 const row={scope:'Actual normallygrown save, one whole1440minute day; no population/money/resources injected. Querycounts are not walltime/device proof.',world:label,stream,initialPopulation:JSON.parse(raw).npcs.length,finalPopulation:next.run('npcs.length'),allWorldFieldsEqual:true,next8RandomEqual:true,currency:2010,oldPriceQueries:before,newPriceQueries:after};reports.push(row);console.log(JSON.stringify(row));
}

// Live same-tick query changes, including a historically valid tiny price
// factor which rounds a loaf to zero. Never assume poor people cannot buy it.
{
 const {run}=create(707),raw=fs.readFileSync(inputs[0][1],'utf8');run('applySavedRecord({name:"即時報價與舊零價相容",data:'+raw+'});paused=true');
 run('const actualBuyer=npcs.find(n=>!n.shop&&n.age>=18&&n.age<65),actualBakery=shops.bakery,actualBaker=npcIndex.get(actualBakery.owner);const heldMoney=actualBuyer.money;treasury+=heldMoney;actualBuyer.money=0;actualBakery.priceFactor=.01;syncCity()');
 assert.equal(run("itemPrice('bakery','bread')"),0);assert.equal(run("nearestShop(actualBuyer,'bakery','bread')"),'bakery');assert.equal(run("residentMealChoice(actualBuyer).id"),'bakery');
 run("const firstOffer=nearestShop(actualBuyer,'bakery','bread',true);const queryBefore=JSON.stringify(snapshot());const quoteRandom=Math.random;Math.random=()=>{throw Error('quote used world RNG')};const readonlyOffer=nearestShop(actualBuyer,'bakery','bread',true);Math.random=quoteRandom");assert.equal(run('JSON.stringify(snapshot())'),run('queryBefore'));assert.equal(run('firstOffer.cost'),0);
 run('actualBakery.priceFactor=.45;actualBuyer.money=1;treasury--;syncCity()');assert.equal(run("itemPrice('bakery','bread')"),1);assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true).cost"),1,'legacy discounted1Gloaf remains affordable');run('actualBakery.priceFactor=.5');assert.equal(run("itemPrice('bakery','bread')"),2);assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true)"),null);run('treasury++;actualBuyer.money=0;syncCity()');
 run('actualBakery.priceFactor=1');assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true)"),null,'fresh price must make the formerly free loaf unaffordable');
 run('treasury-=heldMoney;actualBuyer.money=heldMoney;syncCity()');assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true).cost"),run("itemPrice('bakery','bread')"));
 run('const remainingBread=actualBakery.stock.bread;actualBakery.stock.bread=0');assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true)"),null,'sold-out stock must remain live');run('actualBakery.stock.bread=remainingBread;const beforeKeeperAction=actualBaker.action;actualBaker.action="回家休息"');assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true)"),null,'changed proprietor need must remove staffing immediately');
 run('actualBaker.action=beforeKeeperAction;actualBakery.commerce.status="closed"');assert.equal(run("nearestShop(actualBuyer,'bakery','bread',true)"),null);run('actualBakery.commerce.status="open"');assert(run("nearestShop(actualBuyer,'bakery','bread',true)"));assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'));
 console.log('Live search quotes: old0Gloaf, same-tick price/affordability/stock/provider/closure/reopen, no RNG or snapshot writes passed');
}

if(process.env.SHOP_SEARCH_REPORT)fs.writeFileSync(process.env.SHOP_SEARCH_REPORT,JSON.stringify({status:'passed',cases:reports,livePriceStockProviderAndOldZeroPricePreserved:true},null,2)+'\n');
