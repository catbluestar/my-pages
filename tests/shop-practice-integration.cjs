'use strict';
const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
function setup(stream,type='bakery'){
 const vm=create(7),{run}=vm;
 run(`init({seed:7,terrainVersion:4});paused=true;${stream?'enableStreamWorld();':''}
  for(let y=12;y<=20;y++)for(let x=20;x<=29;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',shade:.5,city:'capital'})}
  for(const n of npcs)n.home=null;placeBuilding(24,16,'capital','${type}',1);at(24,17).type='road';
  const worker=npcs[0],customer=npcs[1];Object.assign(worker,{x:24,y:17,age:30,shop:'shop',job:shopDefs['${type}'].job,action:'經營'+shopDefs['${type}'].name,skill:24.99,profession:{rank:0,actions:0,lastWorkTick:0}});
  Object.assign(customer,{x:24,y:17,shop:null,age:20,health:40,energy:30,lastCare:-144});treasury-=40;food-=20;shops={shop:{type:'${type}',city:'capital',x:24,y:16,owner:worker.id,cash:40,sales:0,stock:Object.fromEntries(shopDefs['${type}'].goods.map(g=>[g.key,0])),materials:{food:20}}};time=4;invalidate();syncCity();`);
 assert.equal(run('npcs.length'),12);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);return vm;
}
(async()=>{
 for(const stream of[false,true]){
  const {run,el}=setup(stream);
  run("produce('shop')");assert.equal(run('shops.shop.stock.bread'),3);assert.equal(run('shops.shop.materials.food'),18);assert.equal(run('worker.profession.actions'),1);assert.equal(run('worker.profession.rank'),1);assert(Math.abs(run('worker.skill')-25.08)<1e-8);
  run("for(let i=0;i<9;i++)produce('shop');const fullPractice=worker.profession.actions;const fullState=JSON.stringify(snapshot());produce('shop')");assert.equal(run('shops.shop.stock.bread'),30);assert.equal(run('worker.profession.actions'),10);assert.equal(run('JSON.stringify(snapshot())'),run('fullState'),'full shelves produce neither materials nor idle practice');
  assert(run("buy(player,'shop','bread')"));assert.equal(run('worker.profession.actions'),11);assert.equal(run('shops.shop.stock.bread'),29);assert.equal(run('player.bread'),1);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
  run("const noMaterial=JSON.stringify(snapshot());produce('shop')");assert.equal(run('JSON.stringify(snapshot())'),run('noMaterial'),'no materials means no work');
  run("food-=2;shops.shop.materials.food+=2;const skillBeforePartial=worker.skill;produce('shop')");assert.equal(run('shops.shop.stock.bread'),30);assert.equal(run('worker.profession.actions'),12);assert(Math.abs(run('worker.skill-skillBeforePartial')-.03)<1e-8,'only one actual added loaf earns practice');
  assert(run("buy(customer,'shop','bread')"));run('food-=2;shops.shop.materials.food+=2');
  for(const [change,restore]of[
   ["worker.y=15","worker.y=17"],
   ["worker.action='回家休息'","worker.action='經營麵包店'"],
   ["worker.age=17","worker.age=30"],
   ["worker.age=65","worker.age=30"],
   ["worker.city='other'","worker.city='capital'"],
   ["worker.shop=null","worker.shop='shop'"],
   ["shops.shop.commerce.status='closed'","shops.shop.commerce.status='open'"]
  ]){
   run(change+";globalThis.failedProduction=JSON.stringify(snapshot());produce('shop')");assert.equal(run('JSON.stringify(snapshot())'),run('failedProduction'),change+' cannot produce from a wrong door or while not working');run(restore);
  }
  run("const absenceFee=itemPrice('shop','bread'),absenceNeed=Math.max(0,absenceFee-customer.money);treasury-=absenceNeed;customer.money+=absenceNeed;worker.y=15;globalThis.noProvider=JSON.stringify(snapshot())");assert.equal(run("buy(customer,'shop','bread')"),false,'a stored product cannot be served through the back wall by an absent shopkeeper');assert.equal(run('JSON.stringify(snapshot())'),run('noProvider'));assert.equal(run("nearestShop(customer,'bakery','bread')"),null);run('worker.y=17');
  run("treasury+=customer.money;customer.money=0;globalThis.failedBuy=JSON.stringify(snapshot())");assert.equal(run("buy(customer,'shop','bread')"),false);assert.equal(run('JSON.stringify(snapshot())'),run('failedBuy'),'failed transaction gives no experience');
  run("globalThis.readOnlyBefore=JSON.stringify(snapshot());globalThis.savedRandom=Math.random;Math.random=()=>{throw Error('read query used world RNG')};for(let i=0;i<20;i++){workingShopOwner('shop');draw();snapshot()}Math.random=savedRandom");assert.equal(run('JSON.stringify(snapshot())'),run('readOnlyBefore'));
  assert(run('GenesisCivilization.validState(snapshot())'));run('globalThis.savedPractice=JSON.stringify({skill:worker.skill,profession:worker.profession,stock:shops.shop.stock,cash:GenesisCommerce.worldCash(snapshot())})');el('saveSlot').value='slot3';await el('save').onclick();run('init({seed:7,terrainVersion:4})');await el('load').onclick();assert.equal(el('saveStatus').textContent,'讀取成功');assert.equal(run('JSON.stringify({skill:npcs[0].skill,profession:npcs[0].profession,stock:shops.shop.stock,cash:GenesisCommerce.worldCash(snapshot())})'),run('savedPractice'));
  for(const[type,key,result]of[['clinic','care','customer.health===75'],['school','lesson','customer.learn===1'],['library','study','customer.learn===1'],['inn','rest','customer.energy===100']]){
   const {run}=setup(stream,type);run("produce('shop');globalThis.availability=JSON.stringify(snapshot());produce('shop')");assert.equal(run('worker.profession.actions'),0,'refilling availability is not delivered service');assert.equal(run('JSON.stringify(snapshot())'),run('availability'));
   run(`const fee=itemPrice('shop','${key}'),needed=Math.max(0,fee-customer.money);treasury-=needed;customer.money+=needed`);
   assert(run(`buy(customer,'shop','${key}')`),type+' actual paid service');assert(run(result));assert.equal(run('worker.profession.actions'),1);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
   run(`const selfNeeded=Math.max(0,fee-worker.money);treasury-=selfNeeded;worker.money+=selfNeeded;globalThis.beforeSelf=worker.profession.actions`);assert(run(`buy(worker,'shop','${key}')`));assert.equal(run('worker.profession.actions'),run('beforeSelf'),'serving yourself gives no professional practice');assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'));
  }
  // Exercise the real need dispatcher, which changes the action before buy.
  for(const [type,key,needAction]of[['bakery','bread','前往麵包店'],['tailor','coat','購買外套']]){
   const {run}=setup(stream,type);run(`time=${type==='tailor'?'90*144':'4'};weatherOverride={type:'clear',until:minutes()+1000};updateWeather();worker.hunger=${type==='bakery'?55:0};worker.energy=100;worker.health=100;worker.coat=${type==='bakery'?'true':'false'};shops.shop.stock['${key}']=8;const ownFee=itemPrice('shop','${key}'),ownNeed=Math.max(0,ownFee-worker.money);treasury-=ownNeed;worker.money+=ownNeed;const ownBefore={wallet:worker.money,cash:shops.shop.cash,stock:shops.shop.stock['${key}'],practice:worker.profession.actions,skill:worker.skill};const originalOwnBuy=buy;let ownTransaction=null;buy=function(n,id,item){const before=n===worker&&item==='${key}'?{wallet:n.money,cash:shops[id].cash,stock:shops[id].stock[item],practice:n.profession.actions,skill:n.skill}:null;const ok=originalOwnBuy(n,id,item);if(before&&ok)ownTransaction={before,after:{wallet:n.money,cash:shops[id].cash,stock:shops[id].stock[item],practice:n.profession.actions,skill:n.skill}};return ok};updateCityEconomy();buy=originalOwnBuy;syncCity()`);
   assert.equal(run('shops.shop.sales'),1,'actual owner need must finish, not alternate purchase/work without buying');assert(run('ownTransaction'));assert.equal(run('ownTransaction.after.wallet'),run('ownTransaction.before.wallet-ownFee'));assert.equal(run('ownTransaction.after.cash'),run('ownTransaction.before.cash+ownFee'));assert.equal(run('ownTransaction.after.stock'),run('ownTransaction.before.stock-1'));assert.equal(run(`shops.shop.stock['${key}']`),7);assert.equal(run('worker.profession.actions'),run('ownBefore.practice'));assert.equal(run('worker.skill'),run('ownBefore.skill'));assert(run(type==='bakery'?'worker.hunger<30':'worker.coat'));assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'));
   run(`worker.action='${needAction}';worker.coat=false;const secondOwnNeed=Math.max(0,ownFee-worker.money);treasury-=secondOwnNeed;worker.money+=secondOwnNeed;const customerFee=itemPrice('shop','${key}'),customerNeed=Math.max(0,customerFee-customer.money);treasury-=customerNeed;customer.money+=customerNeed;globalThis.selfOnly=JSON.stringify(snapshot());produce('shop')`);assert.equal(run('JSON.stringify(snapshot())'),run('selfOnly'),'purchase intent must not manufacture');assert.equal(run(`buy(customer,'shop','${key}')`),false,'owner private purchase must not ghost-staff other transactions');assert.equal(run('JSON.stringify(snapshot())'),run('selfOnly'));
   for(const [change,restore]of[['worker.y=15','worker.y=17'],['worker.age=17','worker.age=30'],['worker.age=65','worker.age=30'],["worker.city='other'","worker.city='capital'"],["worker.shop=null","worker.shop='shop'"],["shops.shop.commerce.status='closed'","shops.shop.commerce.status='open'"]]){run(change+';globalThis.selfDenied=JSON.stringify(snapshot())');assert.equal(run(`buy(worker,'shop','${key}')`),false);assert.equal(run('JSON.stringify(snapshot())'),run('selfDenied'));run(restore)}
   assert(run(`buy(worker,'shop','${key}')`),'eligible self-purchase positive control after every denial guard');assert.equal(run('worker.profession.actions'),run('ownBefore.practice'));assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
  }
  console.log('Actual shop work, exact successful quantities, real frontage/age/owner/work intent, paid services, no idle or self practice, save and2010G: '+(stream?'stream':'dense'));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
