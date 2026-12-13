'use strict';
const economySliceStats={slices:0,maxMs:0,totalMs:0};
function updateCityEconomy(){return withShopDirectory(()=>{for(const slice of cityEconomySteps(false)){} })}
function* cityEconomySteps(cooperative=false){const night=phase()==='夜晚';updateCityOutbreak();prepareVillageResidents(npcs);adaptVillageJobs();
const water=cities[activeCity].waterSupply??100, cold=coldWeather();
const waterStress=Math.max(0,(55-water)/55);

maintainLocalFreight();recoverWarehouseFood();tickCityPastures();
yield* preparePublicCareSteps(cooperative);
const farms=targets('farm',true),trees=resourceCandidates('tree',p=>!protectedWoodlandTree(at(p.x,p.y))&&(GenesisStream.store(world)?.stockAt(p.x,p.y)??at(p.x,p.y).stock)>=1),rocks=resourceCandidates('rock');let treeGoals=null,rockGoals=null,readyFarms=null;
let sliceStart=cooperative?performance.now():0;
for(const n of npcs){
try{
if(routinePlanning)travelIntents.delete(n);
if(time%36===0&&waterStress>0&&!(n.sickUntil>time)&&
   GenesisWorld.noise(seed,n.id,time)<waterStress*.21)n.sickUntil=time+144;
const sick=n.sickUntil>time;
n.hunger=clamp(n.hunger+(cold?(n.coat?.64:.76):.55),0,100);
n.energy=clamp(n.energy-(cold&&!n.coat?.8:.45)-waterStress*.2,0,100);if(!n.home||at(n.home.x,n.home.y)?.type!=='house')n.home=chooseHome();n.health=clamp(n.health+(n.hunger>85?-.35:n.hunger<45?.22:0)-(cold&&!n.coat?.12:0)-(n.age>=65?.025:0)-waterStress*.135-(sick?.10:0),0,100);
const meal=n.hunger>50&&n.hunger<85?residentMealChoice(n):null;if(meal){travelIntents.delete(n);n.action=meal.action;const hadItem=Object.hasOwn(n,meal.key);if(approach(n,shops[meal.id])&&buy(n,meal.id,meal.key)){n[meal.key]--;if(!hadItem&&meal.key==='food'&&n.food===0)delete n.food;n.hunger=Math.max(0,n.hunger-meal.relief);n.action=meal.finished}continue}
if(n.hunger>65&&food>0){travelIntents.delete(n);delete n.remoteJourney;food--;n.hunger=Math.max(0,n.hunger-38);let paid=Math.min(n.money,price);n.money-=paid;treasury+=paid;n.action='用餐';continue}
let clinic=(n.health<65||GenesisWorldEvents.ill(n,time)&&n.health<80)&&time-(n.lastCare??-144)>=72?nearestShop(n,'clinic','care'):null;if(clinic){travelIntents.delete(n);n.action='前往診所';if(approach(n,shops[clinic]))buy(n,clinic,'care');continue}
if(residentWorkPaused(n)){travelIntents.delete(n);delete n.remoteJourney;n.routine='home';n.action=GenesisWorldEvents.ill(n,time)?'病中居家休養':'減少聚集・輪休';if(!n.home||approach(n,n.home))n.energy=Math.min(100,n.energy+3);continue}
if(night&&!(n.shop&&shopOpen(n.shop))||n.energy<24){travelIntents.delete(n);n.routine=night?'sleep':n.routine;n.action=night?'回家休息':'休息';if(!n.home||approach(n,n.home))n.energy=Math.min(100,n.energy+10);continue}
let tailor=cold&&!n.coat?nearestShop(n,'tailor','coat'):null;if(tailor){travelIntents.delete(n);n.action='購買外套';if(approach(n,shops[tailor]))buy(n,tailor,'coat');continue}
if(animalResidentEconomy(n))continue;
if(n.age<18){travelIntents.delete(n);delete n.remoteJourney;let school=n.routine==='school'&&n.age>=6&&time-(n.lastLesson??-144)>=144?nearestShop(n,'school','lesson'):null;if(school){n.action='上學';if(approach(n,shops[school]))buy(n,school,'lesson')}else{n.routine=n.routine==='play'?'family':n.routine;if(!residentCommunityTime(n)){n.action='在住宅附近成長';if(n.home)approach(n,n.home)}}continue}if(n.age>=65){travelIntents.delete(n);delete n.remoteJourney;if(!residentCommunityTime(n)){n.action='退休生活';if(n.home)approach(n,n.home)}continue}
if(n.shop&&shops[n.shop]){if(!shopOpen(n.shop)&&residentCommunityTime(n))continue;const route=travelIntents.get(n);if(!routinePlanning&&(route&&route.index<route.route.length||n.remoteJourney&&!n.remoteJourney.blocked))continue;travelIntents.delete(n);n.action='經營'+def(n.shop).name;approach(n,shops[n.shop]);continue}
if(routinePlanning&&localOfType('smith').some(shopOpen)&&((n.job==='農夫'&&!n.hoe)||(n.job==='伐木工'&&!n.axe))){let k=n.job==='農夫'?'hoe':'axe';let id=nearestShop(n,'smith',k);if(id){n.action='購買工具';if(approach(n,shops[id]))buy(n,id,k);continue}}
chooseResidentActivity(n);if(residentCommunityTime(n))continue;
if(n.job==='運輸員'&&workLocalFreight(n))continue;
if(n.job==='畜牧人'&&workPasture(n))continue;
if(n.job==='伐木工'&&workReplanting(n))continue;
if(n.job==='農夫'&&farms.length){n.action='耕作';const yieldBase=(n.hoe?6:4)+Math.min(2,Math.floor(n.learn/5))+Math.floor(n.skill/50);let f=nearTile(n,'farm',t=>t.growth>=100&&canStoreHarvest(t,yieldBase));if(f){travelIntents.delete(n);delete n.remoteJourney;const result=harvestField(at(f.x,f.y),(n.hoe?6:4)+Math.min(2,Math.floor(n.learn/5))+Math.floor(n.skill/50));readyFarms=null;wage(n,3);gainWorkSkill(n,result.food+result.feed);n.action=result.feed?'採收牧草':'採收糧食'}else if(routinePlanning){if(!readyFarms)readyFarms=farms.filter(t=>at(t.x,t.y).growth>=100&&canStoreHarvest(at(t.x,t.y),yieldBase));path(n,readyFarms)}}
else if(n.job==='伐木工'&&trees.length){n.action='採集木材';let t=nearTile(n,'tree',t=>t.stock>=1&&!protectedWoodlandTree(t));if(t){travelIntents.delete(n);delete n.remoteJourney;const result=cutTreeAt(t,Math.min(n.axe?2:1,storageSpace('wood')),n);wood+=result.quantity;wage(n,result.quantity);if(result.quantity)gainWorkSkill(n,result.quantity);if(result.felled)treeGoals=null}else if(routinePlanning){treeGoals??=trees.filter(p=>at(p.x,p.y).type==='tree').flatMap(around);path(n,treeGoals)}}
else if(n.job==='礦工'&&rocks.length){n.action='開採礦石';if(nearTile(n,'rock')){travelIntents.delete(n);delete n.remoteJourney;if(time%3===0&&storageSpace('ore')>0){ore++;wage(n,2);gainWorkSkill(n)}}else if(routinePlanning){rockGoals??=rocks.flatMap(around);path(n,rockGoals)}}
else{delete n.remoteJourney;n.action=n.job==='採集者'?'採集野生食材及纖維':'探索';if(Math.random()<.2){let [dx,dy]=moves[Math.floor(Math.random()*4)];if(walk(n.x+dx,n.y+dy)){n.x+=dx;n.y+=dy}}if(n.job==='採集者'&&time%8===0){const meals=Math.min(2,storageSpace('food')),cloth=Math.min(1,storageSpace('fiber'));food+=meals;fiber+=cloth;if(meals||cloth){wage(n,2);gainWorkSkill(n,meals+cloth)}}}
}finally{if(cooperative){const elapsed=performance.now()-sliceStart;if(elapsed>=4){economySliceStats.slices++;economySliceStats.maxMs=Math.max(economySliceStats.maxMs,elapsed);economySliceStats.totalMs+=elapsed;yield; sliceStart=performance.now()}}}
}
price=GenesisWorldEvents.foodPrice(worldEvents,activeCity,clamp(Math.round(30*npcs.length/(food+20)*(cold?1.32:1)),1,15));yield* developmentSteps(cooperative);if(minutes()%1440===0)note('第 '+day()+' 天｜人口 '+npcs.length+'｜糧食 '+food+'｜住宅 '+homeList().length);if(openShop&&!jumping)renderShop()
}


// Local freight is a serializable inventory ledger. A shipment is the only
// owner of reserved/in-transit units; payment remains in escrow until arrival.
(function(root){
 'use strict';
 const keys=['food','wood','ore','fiber','feed'],prices={food:1,wood:1,ore:2,fiber:1,feed:1};
 const sum=goods=>Object.values(goods).reduce((n,q)=>n+q,0);
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 const goodsValid=g=>g&&typeof g==='object'&&!Array.isArray(g)&&Object.entries(g).every(([k,q])=>keys.includes(k)&&integer(q));
 function ensure(city){return city.logistics??={version:1,nextWarehouseId:1,nextShipmentId:1,warehouses:[],shipments:[],stats:{deliveredUnits:0,returnedUnits:0,deliveredLoads:0,wages:0}}}
 function warehouse(id,x,y){return {id,x,y,capacity:320,stock:Object.fromEntries(keys.map(k=>[k,0])),enabled:true}}
 function incoming(state,id){return state.shipments.filter(s=>s.to.kind==='warehouse'&&s.to.id===id).reduce((n,s)=>n+sum(s.goods),0)}
 function reservedAt(state,id){return state.shipments.filter(s=>s.status==='waiting'&&s.from.kind==='warehouse'&&s.from.id===id).reduce((n,s)=>n+sum(s.goods),0)}
 function space(state,wh){return Math.max(0,wh.capacity-sum(wh.stock)-incoming(state,wh.id)-reservedAt(state,wh.id))}
 function quote(source,wanted,money=Infinity,capacity=12){
  const result={};let cost=0,left=capacity;
  for(const key of keys){const price=prices[key],quantity=Math.max(0,Math.min(Math.floor(source[key]||0),Math.floor(wanted[key]||0),left,Math.floor((money-cost)/price)));if(quantity){result[key]=quantity;left-=quantity;cost+=quantity*price}}
  return {goods:result,cost};
 }
 function order(city,source,from,to,wanted,now,buyer=null,capacity=12){
  const state=ensure(city),proposal=quote(source,wanted,buyer?buyer.cash:Infinity,capacity);
  if(!sum(proposal.goods))return null;
  const shipment={id:city.id+'-load-'+state.nextShipmentId++,city:city.id,from:{...from},to:{...to},goods:proposal.goods,escrow:buyer?proposal.cost:0,buyer:buyer?.id||null,carrier:null,status:'waiting',createdAt:now,retryAt:0,location:{x:from.x,y:from.y},returning:false};
  for(const [key,q] of Object.entries(shipment.goods))source[key]-=q;
  if(buyer)buyer.cash-=shipment.escrow;
  state.shipments.push(shipment);return shipment;
 }
 function assign(state,shipment,id){if(shipment.carrier!=null||!Number.isSafeInteger(id)||state.shipments.some(s=>s.carrier===id))return false;shipment.carrier=id;return true}
 const near=(actor,p)=>Math.abs(actor.x-p.x)+Math.abs(actor.y-p.y)<=1;
 function pickup(shipment,actor){if(shipment.status!=='waiting'||shipment.carrier!==actor.id||!near(actor,shipment.from))return false;shipment.status='carrying';shipment.location={x:actor.x,y:actor.y};return true}
 function deliver(state,shipment,target,actor){
  if(shipment.status!=='carrying'||shipment.carrier!==actor.id||!near(actor,shipment.to))return null;
  const units=sum(shipment.goods);for(const [key,q] of Object.entries(shipment.goods))target[key]=(target[key]||0)+q;
  const cost=shipment.escrow;shipment.escrow=0;shipment.status='delivered';shipment.carrier=null;
  if(shipment.returning)state.stats.returnedUnits+=units;else {state.stats.deliveredUnits+=units;state.stats.deliveredLoads++}
  return {cost,units,returning:shipment.returning};
 }
 function drop(shipment,point){if(shipment.status==='carrying'){shipment.from={kind:'roadside',id:null,x:point.x,y:point.y};shipment.location={x:point.x,y:point.y};shipment.status='waiting'}shipment.carrier=null;shipment.retryAt=0}
 function cancel(shipment,destination,buyer){
  if(shipment.returning||shipment.status==='delivered')return false;
  if(shipment.escrow&&buyer){buyer.cash+=shipment.escrow;shipment.escrow=0}
  shipment.to={...destination};shipment.returning=true;return true;
 }
 function prune(state){state.shipments=state.shipments.filter(s=>s.status!=='delivered')}
 function validState(data){
  if(!data||typeof data!=='object')return false;
  const point=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<data.W&&p.y<data.H;
  const warehouseIds=new Set(),shipmentIds=new Set(),carriers=new Set();
  for(const c of Object.values(data.cities||{})){
   const state=c?.logistics;if(state==null)continue;
   if(state.version!==1||!integer(state.nextWarehouseId)||state.nextWarehouseId<1||!integer(state.nextShipmentId)||state.nextShipmentId<1||!Array.isArray(state.warehouses)||!Array.isArray(state.shipments)||!state.stats||!['deliveredUnits','returnedUnits','deliveredLoads','wages'].every(k=>integer(state.stats[k])))return false;
   if(state.shipments.some(s=>!s||!s.from||!s.to||!goodsValid(s.goods)))return false;
   for(const wh of state.warehouses){
    if(!wh||typeof wh.id!=='string'||!wh.id||warehouseIds.has(wh.id)||!point(wh)||wh.x+1>=data.W||wh.y<1||!integer(wh.capacity)||wh.capacity<1||typeof wh.enabled!=='boolean'||!goodsValid(wh.stock)||keys.some(k=>!integer(wh.stock[k]))||sum(wh.stock)+incoming(state,wh.id)+reservedAt(state,wh.id)>wh.capacity)return false;
    warehouseIds.add(wh.id);const tile=data.world?.[wh.y*data.W+wh.x];if(tile?.type!=='warehouse'||tile.footprint!==2||tile.warehouseId!==wh.id||tile.city!==c.id)return false;
    for(const [dx,dy]of [[0,-1],[1,-1],[1,0]]){const part=data.world[(wh.y+dy)*data.W+wh.x+dx];if(part?.type!=='building-part'||part.anchorX!==wh.x||part.anchorY!==wh.y)return false}
   }
   for(const s of state.shipments){
    if(!s||typeof s.id!=='string'||shipmentIds.has(s.id)||s.city!==c.id||!goodsValid(s.goods)||sum(s.goods)<1||sum(s.goods)>24||!integer(s.escrow)||!['waiting','carrying'].includes(s.status)||typeof s.returning!=='boolean'||!integer(s.createdAt)||!integer(s.retryAt)||s.status==='carrying'&&s.carrier==null||!point(s.location)||!point(s.from)||!point(s.to)||!['reserve','warehouse','roadside'].includes(s.from.kind)||!['reserve','warehouse','shop'].includes(s.to.kind)||s.carrier!=null&&(!integer(s.carrier)||carriers.has(s.carrier)))return false;
    if(s.from.kind==='warehouse'&&!state.warehouses.some(w=>w.id===s.from.id)||s.to.kind==='warehouse'&&!state.warehouses.some(w=>w.id===s.to.id)||s.to.kind==='shop'&&(!data.shops?.[s.to.id]||(data.shops[s.to.id].city||'capital')!==c.id)||s.buyer!=null&&(!data.shops?.[s.buyer]||(data.shops[s.buyer].city||'capital')!==c.id)||s.carrier!=null&&!data.npcs?.some(n=>n.id===s.carrier&&(n.city||'capital')===c.id))return false;
    shipmentIds.add(s.id);if(s.carrier!=null)carriers.add(s.carrier);
   }
  }
  for(const [,tile]of (data.world||[]).entries())if(tile?.type==='warehouse'&&!warehouseIds.has(tile.warehouseId))return false;
  return true;
 }
 root.GenesisLogistics={keys,prices,sum,ensure,warehouse,incoming,reservedAt,space,quote,order,assign,pickup,deliver,drop,cancel,prune,validState};
})(typeof window==='undefined'?globalThis:window);

let logisticsMessage='';
let localCargoVisual=new WeakMap();
const localMaterialTargets={bakery:{food:12},smith:{ore:4,wood:8},market:{food:12,wood:12,fiber:8,feed:8},tailor:{fiber:12}};
function initializeLogistics(){localCargoVisual=new WeakMap();for(const city of Object.values(cities)){const state=GenesisLogistics.ensure(city);for(const shipment of state.shipments)if(shipment.status==='carrying'&&npcIndex.has(shipment.carrier))localCargoVisual.set(npcIndex.get(shipment.carrier),shipment)}logisticsMessage=''}
function cityReserveInventory(){
 const inventory={};for(const key of GenesisLogistics.keys)Object.defineProperty(inventory,key,{enumerable:true,get:()=>stock(key),set:value=>stock(key,value-stock(key))});return inventory;
}
function localBuyer(id){const sh=shops[id];return sh?{id,get cash(){return sh.cash},set cash(value){sh.cash=value}}:null}
function localShipmentPoint(kind,id,city=cities[activeCity]){
 if(kind==='reserve')return {kind,id:city.id,x:city.x,y:city.y};
 const object=kind==='warehouse'?GenesisLogistics.ensure(city).warehouses.find(w=>w.id===id):shops[id];
 return object?{kind,id,x:object.x,y:object.y}:null;
}
function localWarehouseAvailable(wh){return wh.enabled&&inside(wh.x,wh.y)&&at(wh.x,wh.y).type==='warehouse'&&at(wh.x,wh.y).warehouseId===wh.id}
function warehouseAccessCost(route){return route.filter(p=>['grass','sand'].includes(at(p.x,p.y).type)).length}
function connectWarehouseAccess(route){
 const cost=warehouseAccessCost(route);wood-=cost;
 for(const p of route){const t=at(p.x,p.y);t.logisticsAccess=true;if(['grass','sand'].includes(t.type)){t.type='road';t.city=activeCity}}
}
function buildWarehouse(point=null){
 if(wood<48||ore<4||treasury<40){logisticsMessage='倉庫需木材48、礦石4、公庫40G，以及通行支路每格1木材。';return false}
 const site=point||findConstructionSite('warehouse',occupiedCells()),route=site?pastureAccess(site.x,site.y):null;
 if(!site||!route||!canPlaceBuilding(site.x,site.y,2,'warehouse',activeCity,occupiedCells())){logisticsMessage='倉庫需2×2工坊空地及可通往城心的南側入口。';return false}
 const cost=48+warehouseAccessCost(route);if(wood<cost){logisticsMessage='倉庫與支路共需'+cost+'木材，尚未扣料。';return false}
 const city=cities[activeCity],state=GenesisLogistics.ensure(city),wh=GenesisLogistics.warehouse(activeCity+'-warehouse-'+state.nextWarehouseId++,site.x,site.y);
 wood-=48;ore-=4;payConstruction(40);connectWarehouseAccess(route);placeBuilding(site.x,site.y,activeCity,'warehouse',2);at(site.x,site.y).warehouseId=wh.id;state.warehouses.push(wh);urbanRegisterBuilding('warehouse',site,route);invalidate();logisticsMessage='倉庫已建成，容量320；運輸員會從城市儲備取貨。';note(logisticsMessage);return true;
}
function developWarehouses(){
 const state=GenesisLogistics.ensure(cities[activeCity]);
 if(time%144===0&&npcs.length>=12&&food>npcs.length*4&&wood>=64&&ore>=4&&treasury>=100&&state.warehouses.length<Math.max(1,Math.ceil(npcs.length/100)))buildWarehouse();
}
function warehousePending(state,id,key){return state.shipments.filter(s=>s.to.kind==='warehouse'&&s.to.id===id).reduce((n,s)=>n+(s.goods[key]||0),0)}
function orderWarehouseSupplies(wh){
 const city=cities[activeCity],state=GenesisLogistics.ensure(city),population=npcs.filter(n=>(n.city||'capital')===activeCity).length,reserve={food:population*4,wood:48,ore:6,fiber:8,feed:feedReserve()},caps={food:96,wood:64,ore:32,fiber:64,feed:64};
 for(let i=0;i<5&&state.shipments.filter(s=>s.to.kind==='warehouse'&&s.to.id===wh.id).length<4;i++){
  const index=((state.nextGood||0)+i)%5,key=GenesisLogistics.keys[index],quantity=Math.min(12,Math.floor(stock(key)-reserve[key]),caps[key]-wh.stock[key]-warehousePending(state,wh.id,key),GenesisLogistics.space(state,wh));
  if(quantity<=0)continue;
  GenesisLogistics.order(city,cityReserveInventory(),localShipmentPoint('reserve',city.id),localShipmentPoint('warehouse',wh.id),{[key]:quantity},time,null,quantity);state.nextGood=(index+1)%5;
 }
}
function orderShopSupplies(id){
 const sh=shops[id],wanted=localMaterialTargets[sh.type];if(!wanted||sh.commerce?.status==='closed')return;
 const city=cities[activeCity],state=GenesisLogistics.ensure(city),warehouses=state.warehouses.filter(localWarehouseAvailable).sort((a,b)=>Math.abs(a.x-sh.x)+Math.abs(a.y-sh.y)-Math.abs(b.x-sh.x)-Math.abs(b.y-sh.y));
 sh.materials??={};
 for(let slot=0;slot<3;slot++){
  const pending=state.shipments.filter(s=>s.to.kind==='shop'&&s.to.id===id);if(pending.length>=3)return;
  const needed={};for(const [key,cap]of Object.entries(wanted))needed[key]=Math.max(0,cap-(sh.materials[key]||0)-pending.reduce((n,s)=>n+(s.goods[key]||0),0));
  const source=warehouses.find(wh=>Object.entries(needed).some(([key,q])=>q>0&&wh.stock[key]>0));if(!source)return;
  const ordered=GenesisLogistics.order(city,source.stock,localShipmentPoint('warehouse',source.id),localShipmentPoint('shop',id),needed,time,localBuyer(id));if(!ordered)return;recordShopFinance(sh,'purchases',ordered.escrow);
 }
}
function maintainLocalFreight(){
 const city=cities[activeCity],state=GenesisLogistics.ensure(city);
 for(const shipment of state.shipments){
  if(shipment.status==='delivered')continue;
  const buyer=shipment.buyer?localBuyer(shipment.buyer):null;
  if(shipment.to.kind==='shop'&&(!shops[shipment.to.id]||shops[shipment.to.id].commerce?.status==='closed')){
   if(!buyer){if(shipment.escrow){treasury+=shipment.escrow;shipment.escrow=0}shipment.buyer=null}
   const refund=shipment.escrow;if(GenesisLogistics.cancel(shipment,localShipmentPoint('reserve',city.id),buyer)&&refund&&buyer)recordShopFinance(shops[buyer.id],'refunds',refund);
  }
  if(shipment.from.kind!=='roadside'){const point=localShipmentPoint(shipment.from.kind,shipment.from.id);if(point)shipment.from=point}
  const destination=localShipmentPoint(shipment.to.kind,shipment.to.id);if(destination)shipment.to=destination;
  const carrier=shipment.carrier==null?null:npcIndex.get(shipment.carrier);
  if(shipment.carrier!=null&&(!carrier||carrier.job!=='運輸員'||carrier.shop||carrier.age>=65||carrier.health<=0||(carrier.city||'capital')!==activeCity))GenesisLogistics.drop(shipment,carrier||shipment.location);
 }
 GenesisLogistics.prune(state);
 const workers=npcs.filter(n=>n.age>=18&&n.age<65&&!n.shop&&n.health>=50),desired=Math.min(Math.max(1,Math.ceil(Object.values(shops).filter(s=>(s.city||'capital')===activeCity).length/4)),Math.max(1,Math.floor(workers.length/5)));
 if(state.warehouses.length&&workers.filter(n=>n.job==='運輸員').length<desired){
  const counts={};for(const n of workers)counts[n.job]=(counts[n.job]||0)+1;
  const candidate=workers.find(n=>n.job==='採集者')||workers.find(n=>!['運輸員','畜牧人'].includes(n.job)&&(counts[n.job]||0)>(n.job==='農夫'?2:1));
  if(candidate){candidate.job='運輸員';travelIntents.delete(candidate)}
 }
}
function localFreightFor(n){return GenesisLogistics.ensure(cities[n.city||'capital']).shipments.find(s=>s.carrier===n.id)||null}
function workLocalFreight(n){
 const city=cities[activeCity],state=GenesisLogistics.ensure(city);let shipment=state.shipments.find(s=>s.carrier===n.id);
 if(!shipment){
  const available=state.shipments.filter(s=>s.carrier==null&&s.retryAt<=time).sort((a,b)=>(a.from.kind==='roadside'?-100:0)-(b.from.kind==='roadside'?-100:0)||a.createdAt-b.createdAt||Math.abs(a.from.x-n.x)+Math.abs(a.from.y-n.y)-Math.abs(b.from.x-n.x)-Math.abs(b.from.y-n.y));
  shipment=available[0];if(!shipment)return false;GenesisLogistics.assign(state,shipment,n.id);
 }
 const carrying=shipment.status==='carrying',target=carrying?shipment.to:shipment.from;
 n.action=(carrying?(shipment.returning?'退回物資':'運送物資'):'前往取貨')+'・'+(target.kind==='shop'?shopDefs[shops[target.id]?.type]?.name||'商店':target.kind==='warehouse'?'倉庫':target.kind==='roadside'?'遺落貨物':'城市儲備');
 if(adjacent(n,target)||sameHome(n,target)){
  travelIntents.delete(n);
  if(!carrying){if(GenesisLogistics.pickup(shipment,n))localCargoVisual.set(n,shipment);return true}
  const container=target.kind==='reserve'?cityReserveInventory():target.kind==='warehouse'?state.warehouses.find(w=>w.id===target.id)?.stock:shops[target.id]?.materials;
  if(!container)return true;
  const result=GenesisLogistics.deliver(state,shipment,container,n);if(result){localCargoVisual.delete(n);treasury+=result.cost;const payment=Math.min(1,treasury);treasury-=payment;n.money+=payment;state.stats.wages+=payment;gainWorkSkill(n,result.units);GenesisLogistics.prune(state)}return true;
 }
 if(routinePlanning&&shipment.retryAt<=time){
  const goals=walk(target.x,target.y)?[target,...around(target)]:around(target);path(n,goals);const intent=travelIntents.get(n);
  if(!intent?.route.length){if(carrying){GenesisLogistics.drop(shipment,n);localCargoVisual.delete(n)}else shipment.carrier=null;shipment.retryAt=time+12;n.action='等待貨運道路恢復';travelIntents.delete(n)}
 }
 return true;
}
function updateLocalFreightPositions(){
 localCargoVisual=new WeakMap();
 for(const city of Object.values(cities)){const state=city.logistics;if(!state)continue;for(const s of state.shipments)if(s.status==='carrying'&&s.carrier!=null){const n=npcIndex.get(s.carrier);if(n){s.location={x:n.x,y:n.y};localCargoVisual.set(n,s)}}}
 advanceLocalFreightArrivals();
}

function localLogistics(){
 const city=cities[activeCity],state=GenesisLogistics.ensure(city);developWarehouses();
 // Existing v0.10 timed deliveries finish exactly once after migration.
 for(const sh of Object.values(shops))if((sh.city||'capital')===activeCity){sh.materials??={};if(sh.delivery&&Number.isFinite(sh.delivery.arrives)&&sh.delivery.arrives<=time){for(const [key,q]of Object.entries(sh.delivery.goods))sh.materials[key]=(sh.materials[key]||0)+q;sh.delivery=null}}
 if(time%36!==0)return;
 for(const wh of state.warehouses)if(localWarehouseAvailable(wh))orderWarehouseSupplies(wh);
 for(const [id,sh]of Object.entries(shops))if((sh.city||'capital')===activeCity&&!sh.delivery)orderShopSupplies(id);
}
function recoverWarehouseFood(){
 if(food>=npcs.length*2)return;const state=GenesisLogistics.ensure(cities[activeCity]);
 for(const wh of state.warehouses){const quantity=Math.min(Math.max(0,npcs.length*3-food),wh.stock.food);if(!quantity||state.shipments.some(s=>s.from.kind==='warehouse'&&s.from.id===wh.id&&s.to.kind==='reserve'))continue;GenesisLogistics.order(cities[activeCity],wh.stock,localShipmentPoint('warehouse',wh.id),localShipmentPoint('reserve',activeCity),{food:quantity},time,null,12)}
}

function ensureCityFinance(city){return city.finance??={externalGold:0,exportRevenue:0,constructionWages:0}}
function initializeCommerce(){for(const city of Object.values(cities))ensureCityFinance(city);for(const sh of Object.values(shops))GenesisCommerce.ensure(sh,time)}
function recordShopFinance(shop,key,amount){GenesisCommerce.record(shop,key,amount,time)}
function recordExternalPayment(amount){ensureCityFinance(cities[activeCity]).externalGold+=amount}
function payConstruction(amount){
 const city=cities[activeCity],workers=npcs.filter(n=>(n.city||'capital')===activeCity&&n.age>=18&&n.age<65);
 if(!workers.length){treasury-=amount;ensureCityFinance(city).externalGold+=amount;return}
 treasury-=amount;const base=Math.floor(amount/workers.length);let left=amount;
 for(let i=0;i<workers.length;i++){const paid=i===workers.length-1?left:base;workers[i].money+=paid;left-=paid}
 ensureCityFinance(city).constructionWages+=amount;
}
function exportCitySurplus(){
 const city=cities[activeCity],finance=ensureCityFinance(city);if(!localOfType('market').length||finance.externalGold<2)return;
 for(const [key,reserve]of [['food',npcs.length*12],['wood',npcs.length*8]]){
  const q=Math.min(Math.max(0,Math.floor(stock(key)-reserve)),Math.floor(finance.externalGold/2),Math.max(12,npcs.length));if(!q)continue;
  stock(key,-q);finance.externalGold-=q*2;treasury+=q*2;finance.exportRevenue+=q*2;
 }
}
function collectPrivateBusinessUpkeep(){
 if(time%144!==0)return;
 for(const sh of Object.values(shops))if((sh.city||'capital')===activeCity&&GenesisCommerce.privateTypes.includes(sh.type)&&sh.commerce?.status!=='closed'){const fee=Math.min(2,sh.cash);sh.cash-=fee;treasury+=fee;recordShopFinance(sh,'maintenance',fee)}
}
function reviewCityBusinesses(feesPaid=false){
 if(time%144!==0)return;
 if(!feesPaid)collectPrivateBusinessUpkeep();
 for(const [id,sh]of Object.entries(shops))if((sh.city||'capital')===activeCity){
  const result=GenesisCommerce.review(sh,time,npcs.length);if(result?.closed){const keeper=npcIndex.get(sh.owner);if(keeper&&keeper.shop===id){keeper.shop=null;keeper.job=keeper.baseJob||'採集者';travelIntents.delete(keeper)}sh.owner=null;note(cities[activeCity].name+' 的'+shopDefs[sh.type].name+'因持續虧損暫停營業，保留全部庫存與資金。')}
 }
 maintainLocalFreight();
}
function canDevelopBusiness(type){
 const closed=Object.values(shops).filter(sh=>(sh.city||'capital')===activeCity&&sh.type===type&&sh.commerce?.status==='closed');
 return !closed.length||closed.every(sh=>time-sh.commerce.closedAt>=7*144&&npcs.length>=sh.commerce.closedPopulation+12);
}
function reopenBusiness(id){
 const sh=shops[id];if(!sh||mode!=='god'||jumping||transitioning)return false;
 return withCity(sh.city||'capital',()=>{if(treasury<40||sh.commerce?.status!=='closed')return false;if(!GenesisCommerce.reopen(sh,time))return false;treasury-=40;sh.cash+=40;recordShopFinance(sh,'grants',40);assignOwner(id);note(shopDefs[sh.type].name+'取得40G重整資金，重新營業。');return true});
}
function cityStorageLimit(key){
 const population=npcs.length,houses=homeList().length,warehouses=GenesisLogistics.ensure(cities[activeCity]).warehouses.length;
 return ({food:Math.max(400,population*18+houses*16),wood:Math.max(400,population*20+warehouses*160),ore:Math.max(120,population*3+warehouses*32),fiber:Math.max(160,population*4+warehouses*48),feed:Math.max(120,Math.ceil(feedReserve()*5)+warehouses*64)})[key]||0;
}
function storageSpace(key){return Math.max(0,Math.floor(cityStorageLimit(key)-stock(key)))}
function canStoreHarvest(tile,base){const d=GenesisAgriculture.crop(tile);return d.feed?storageSpace('feed')>=Math.floor(base*d.feed):storageSpace('food')>=Math.max(1,Math.floor(base*d.yield))}

function advanceLocalFreightArrivals(){
 for(const city of Object.values(cities)){
  if(!city.research.unlocked.includes('roads'))continue;
  for(const shipment of [...(city.logistics?.shipments||[])]){
   const n=npcIndex.get(shipment.carrier),point=shipment.status==='carrying'?shipment.to:shipment.from;
   if(n&&!residentWorkPaused(n)&&n.job==='運輸員'&&!n.shop&&(n.city||'capital')===city.id&&(adjacent(n,point)||sameHome(n,point)))withCity(city.id,()=>workLocalFreight(n));
  }
 }
}

// Runtime adapter: extracted without changing function bodies or shared state.
const kind=id=>shops[id]?.type||id,def=id=>shopDefs[kind(id)];
// Membership is shared; live opening hours, stock, prices and solvency are not.
// Keep Object.keys order so equal-price/distance choices retain their old ties.
let shopDirectoryCache=null,shopDirectoryDepth=0;
const shopDirectoryStats={rebuilds:0,scanned:0,keyChecks:0};
// Only a synchronous simulation slice may trust the directory. The guard is
// restored even on errors and before any generator yield/browser interaction.
function withShopDirectory(fn){
 shopDirectory();shopDirectoryDepth++;
 try{return fn()}finally{shopDirectoryDepth--}
}
function shopDirectory(){
 let entry=shopDirectoryCache;
 const current=entry&&entry.source===shops&&entry.tick===time&&entry.revision===worldRevision;
 if(current&&shopDirectoryDepth)return entry;
 const ids=Object.keys(shops);shopDirectoryStats.keyChecks++;
 // Plain-object callers can add/remove a branch in the same tick. Check keys
 // before reusing membership; only changed membership rereads shop records.
 if(current&&entry.ids.length===ids.length){
  let same=true;for(let i=0;i<ids.length;i++)if(entry.ids[i]!==ids[i]){same=false;break}
  if(same)return entry;
 }
 entry={source:shops,tick:time,revision:worldRevision,ids,types:new Map(),cities:new Map()};
 for(const id of ids){
  const type=kind(id),city=shops[id].city||'capital';
  if(!entry.types.has(type))entry.types.set(type,[]);entry.types.get(type).push(id);
  if(!entry.cities.has(city))entry.cities.set(city,new Map());const local=entry.cities.get(city);
  if(!local.has(type))local.set(type,[]);local.get(type).push(id);
  shopDirectoryStats.scanned++;
 }
 shopDirectoryStats.rebuilds++;return shopDirectoryCache=entry;
}
function ofType(type){return shopDirectory().types.get(type)?.slice()||[]}

function townHallReserve(){
 const city=cities[activeCity],key=activeCity+':hallReserve';let entry=cache[key];
 if(!entry||entry.tick!==time){const population=npcs.filter(n=>(n.city||'capital')===activeCity).length;
  entry=cache[key]={tick:time,value:population>=50&&city.urbanPlan?.hubs.some(urbanHubOpen)&&food>=population*4&&wood>=100&&!(worldEvents.markets[activeCity]?.ill>0)&&city.governance?.priority!=='health'&&!targets('hall').length?120:0};
 }
 return entry.value;
}
function wage(n,v){const amount=Math.min(Math.max(0,treasury-townHallReserve()),v);treasury-=amount;n.money+=amount}

function stock(k,delta=0){if(k==='feed'){const a=GenesisAgriculture.ensureCity(cities[activeCity]);a.feed+=delta;return a.feed}if(k==='food'){food+=delta;return food}if(k==='wood'){wood+=delta;return wood}if(k==='ore'){ore+=delta;return ore}if(k==='fiber'){fiber+=delta;return fiber}return 0}

function itemPrice(type,key){const goods=def(type).goods,sh=shops[type],retailFood=key==='food'&&kind(type)==='market';let base;if(key==='food')base=(cities[sh?.city]?.price||price)+(retailFood?1:0);else if(key==='bread')base=clamp((cities[sh?.city]?.price||price)+2,3,12);else base=goods.find(g=>g.key===key).cost;return Math.max(retailFood?2:0,Math.round(base*(sh?.priceFactor||1)*(['food','bread'].includes(key)?1:GenesisWorldEvents.factor(worldEvents,sh?.city||activeCity,key))))}

function shopOpen(type){if(shops[type]?.commerce?.status==='closed'||GenesisWorldEvents.ill(npcIndex.get(shops[type]?.owner),time))return false;return businessHours()||kind(type)==='inn'&&(hour()>=5||hour()<2)}

let publicCareSchedule=null;
function canUsePublicCare(n,id,cost=null,planning=false){
 const sh=shops[id];if(!n||n===player||npcIndex.get(n.id)!==n||!sh||kind(id)!=='clinic'||(n.city||'capital')!==(sh.city||'capital'))return false;if(cost===null)cost=itemPrice(id,'care');if(!Number.isFinite(cost)||cost<=0||n.money>=cost)return false;
 if(!planning&&publicCareSchedule?.shops===shops&&publicCareSchedule.tick===time&&publicCareSchedule.city===(n.city||'capital')&&publicCareSchedule.eligible.get(n)!==id)return false;
 const shortfall=cost-Math.max(0,n.money);if((sh.publicCareCredit||0)<shortfall||!shopOpen(id)||(sh.stock.care||0)<1||time-(n.lastCare??-144)<72)return false;
 if(!(n.health<65||GenesisWorldEvents.ill(n,time)&&n.health<80))return false;
 const selfCare=clinicianSelfCare(n,id);
 return ownerPresent(id)||selfCare;
}
function* preparePublicCareSteps(cooperative=false){
 const eligible=new WeakMap(),assigned=new Set(),needy=npcs.filter(n=>(n.city||'capital')===activeCity&&time-(n.lastCare??-144)>=72&&(n.health<65||GenesisWorldEvents.ill(n,time)&&n.health<80)),rank=n=>[n.action==='前往診所'?0:1,n.health<30?0:1];let sliceStart=performance.now();
 if(needy.length)for(const[id,sh]of Object.entries(shops)){
  if(sh.type!=='clinic'||(sh.city||'capital')!==activeCity||!(sh.publicCareCredit>0)||!(sh.stock.care>0))continue;
  const cost=itemPrice(id,'care'),limit=Math.min(12,Math.floor(sh.stock.care)),candidates=[];
  const compare=(a,b)=>a.rank[0]-b.rank[0]||a.rank[1]-b.rank[1]||a.distance-b.distance||a.n.health-b.n.health||a.n.id-b.n.id;
  for(const n of needy){if(assigned.has(n)||!canUsePublicCare(n,id,cost,true))continue;const c={n,rank:rank(n),distance:Math.abs(n.x-sh.x)+Math.abs(n.y-sh.y)};if(candidates.length===limit&&compare(c,candidates[candidates.length-1])>=0)continue;let i=0;while(i<candidates.length&&compare(candidates[i],c)<=0)i++;candidates.splice(i,0,c);if(candidates.length>limit)candidates.pop()}
  let remaining=sh.publicCareCredit;for(const{n}of candidates){const need=cost-Math.max(0,n.money);if(need<=remaining){eligible.set(n,id);assigned.add(n);remaining-=need}}
  // A whole clinic's selection is a read-only scheduling unit. No resource,
  // money or prepaid entitlement is held until the real treatment succeeds.
  if(cooperative&&performance.now()-sliceStart>=4){yield;sliceStart=performance.now()}
 }
 publicCareSchedule={shops,city:activeCity,tick:time,eligible};
}
function buy(n,type,key){
 const sh=shops[type];if(!sh)return false;const provider=workingShopOwner(type);if(!provider&&!(key==='care'&&clinicianSelfCare(n,type))&&!shopkeeperSelfPurchase(n,type,key))return false;
 const cost=itemPrice(type,key),bal=n===player?'gold':'money',supported=key==='care'&&canUsePublicCare(n,type,cost);
 if(!shopOpen(type)||(sh.stock[key]||0)<=0||n[bal]<cost&&!supported||(['hoe','axe','coat'].includes(key)&&n[key]))return false;
 const paid=supported?Math.min(cost,Math.max(0,n[bal])):cost,covered=cost-paid;
 n[bal]-=paid;sh.cash+=paid;recordShopFinance(sh,'sales',paid);
 if((n.city||cityAt(n.x,n.y))!==(sh.city||'capital'))recordShopFinance(sh,'foreignRevenue',paid);
 if(covered>0){sh.publicCareCredit-=covered;sh.publicCareSpent+=covered;sh.publicCareVisits++;n.publicCareVisits=(n.publicCareVisits||0)+1;n.lastPublicCare=time}
 sh.stock[key]--;sh.sales++;
 if(key==='rest')n.energy=100;
 else if(key==='study'||key==='lesson'){if(n===player)n.knowledge++;else{n.learn++;n.lastLesson=time}census.lessons++}
 else if(key==='care'){delete n.sickUntil;n.health=Math.min(100,(n.health??100)+35);n.lastCare=time;census.treatments++;GenesisWorldEvents.recover(worldEvents,n,time)}
 else if(['hoe','axe','coat'].includes(key))n[key]=true;else n[key]=(n[key]||0)+1;
 if(provider&&provider!==n)gainWorkSkill(provider);
 if(n===player)sound.effect('trade',performance.now());return true;
}

function assignOwner(id) {
  if(shops[id]?.commerce?.status==='closed')return;
  const shop=shops[id],current=npcIndex.get(shop.owner);
  if(current&&current.shop===id&&(current.city||'capital')===(shop.city||'capital'))return;
  shop.owner=null;
  const available=npcs.filter(n=>!n.shop&&n.age>=18&&n.age<65);
  const counts=new Map();
  for(const n of available)counts.set(n.job,(counts.get(n.job)||0)+1);
  const n=available.filter(n=>counts.get(n.job)>1||n.job==='採集者')
    .sort((a,b)=>counts.get(b.job)-counts.get(a.job)||b.money-a.money)[0];
  if(!n)return;
  n.job=def(id).job;
  n.shop=id;
  shop.owner=n.id;
  note(n.name+' 經營'+def(id).name);
}

function buildShop(type){nearestShopLists.clear();let d=shopDefs[type],p=construct(type,d.cost);if(!p)return false;let cash=Math.min(80,Math.max(0,treasury-townHallReserve()));treasury-=cash;let id=shops[type]?type+'-'+nextShop++:type;shops[id]={type,city:activeCity,x:p.x,y:p.y,stock:Object.fromEntries(d.goods.map(g=>[g.key,0])),cash,sales:0,owner:null};shopDirectoryCache=null;GenesisCommerce.ensure(shops[id],time);note('第 '+day()+' 天 '+stamp()+'｜'+d.name+' 開幕');assignOwner(id);return true}

function logistics(){localLogistics()}

function workingShopOwner(id){
 const sh=shops[id],n=sh&&npcIndex.get(sh.owner);
 return n&&n.age>=18&&n.age<65&&(n.city||'capital')===(sh.city||'capital')&&!residentWorkPaused(n)&&ownerPresent(id)?n:null;
}
const residentMeals=[{type:'bakery',key:'bread',relief:45,action:'前往麵包店',finished:'購買並食用麵包'},{type:'market',key:'food',relief:38,action:'前往市集採買',finished:'採買並用餐'}];
function residentMealChoice(n){
 let best=null,bestId=null,score=Infinity;
 for(const meal of residentMeals){if(meal.type==='market'&&n.money<2)continue;const offer=nearestShop(n,meal.type,meal.key,true);if(!offer)continue;const value=offer.distance+offer.cost*90/meal.relief;if(value<score){score=value;best=meal;bestId=offer.id}}
 return best?{...best,id:bestId}:null;
}
const shopkeeperPurchaseActions={bread:'前往麵包店',food:'前往市集採買',coat:'購買外套',hoe:'購買工具',axe:'購買工具'};
function shopkeeperSelfPurchase(n,id,key){
 const sh=shops[id],intent=Object.hasOwn(shopkeeperPurchaseActions,key)&&shopkeeperPurchaseActions[key];
 // A proprietor can pay for their own stocked goods while satisfying a need.
 // The changed purchase action does not make them a provider for anyone else,
 // authorize production, or award self-service professional experience.
 return !!(intent&&n&&npcIndex.get(n.id)===n&&sh&&sh.owner===n.id&&n.shop===id&&n.age>=18&&n.age<65&&(n.city||'capital')===(sh.city||'capital')&&n.action===intent&&!residentWorkPaused(n)&&atApproachTarget(n,sh)&&shopDefs[sh.type]?.goods.some(g=>g.key===key));
}
function clinicianSelfCare(n,id){
 const sh=shops[id];return !!(n&&npcIndex.get(n.id)===n&&sh?.type==='clinic'&&n.age>=18&&n.age<65&&sh.owner===n.id&&n.shop===id&&(n.city||'capital')===(sh.city||'capital')&&atApproachTarget(n,sh)&&n.action==='前往診所');
}
const shopOutputRecipes={
 bakery:{bread:{inputs:{food:2},quantity:3,capacity:30}},
 smith:{hoe:{inputs:{ore:1,wood:2},quantity:1,capacity:6},axe:{inputs:{ore:1,wood:2},quantity:1,capacity:6}},
 market:{food:{inputs:{food:3},quantity:3,capacity:24,partial:true},wood:{inputs:{wood:3},quantity:3,capacity:24,partial:true},fiber:{inputs:{fiber:2},quantity:2,capacity:16,partial:true},feed:{inputs:{feed:2},quantity:2,capacity:16,partial:true}},
 tailor:{coat:{inputs:{fiber:3},quantity:1,capacity:8}}
};
function shopMaterialNeed(id,key){
 const sh=shops[id],wanted=localMaterialTargets[sh?.type];if(!wanted||!Object.hasOwn(wanted,key))return 0;const target=wanted[key];
 let productionNeed=0;for(const [output,recipe]of Object.entries(shopOutputRecipes[sh.type]||{})){const gap=Math.max(0,recipe.capacity-(sh.stock[output]||0));productionNeed+=(recipe.partial?gap/recipe.quantity:Math.ceil(gap/recipe.quantity))*(recipe.inputs[key]||0)}
 const incoming=(cities[sh.city||'capital']?.logistics?.shipments||[]).filter(s=>s.to.kind==='shop'&&s.to.id===id&&s.status!=='delivered'&&!s.returning).reduce((sum,s)=>sum+(s.goods[key]||0),0)+(sh.delivery?.goods?.[key]||0);
 return Math.max(0,Math.min(target,productionNeed)-(sh.materials?.[key]||0)-incoming);
}
function shopSupplyQuote(id,key){
 const sh=shops[id],unitPrice=Object.hasOwn(GenesisLogistics.prices,key)?GenesisLogistics.prices[key]:0,need=shopMaterialNeed(id,key),quantity=Math.max(0,Math.min(3,Math.floor(need),Math.floor(player?.[key]||0),unitPrice?Math.floor((sh?.cash||0)/unitPrice):0));
 let reason='';if(!sh||!Object.hasOwn(localMaterialTargets[sh.type]||{},key))reason='這間店不收購此原料';else if(!shopOpen(id))reason='商店目前休息';else if(!workingShopOwner(id))reason='店主尚未值勤';else if(need<1)reason='原料與到貨已足夠目前生產';else if(!(player[key]>=1))reason='背包沒有這種原料';else if(!(sh.cash>=unitPrice))reason='店鋪現金不足';
 return {key,unitPrice,need,quantity:reason?0:quantity,reason};
}
function supplyShopMaterial(id,key,quantity){
 if(mode!=='player'||animalActive()||!room||room.id!==id||!atCounter()||jumping||transitioning||simulationBusy)return {ok:false,reason:'請走到店內櫃台供應原料'};
 const offer=shopSupplyQuote(id,key),q=quantity??offer.quantity;
 if(!Number.isSafeInteger(q)||q<1||q>offer.quantity)return {ok:false,reason:offer.reason||'需求、背包或店鋪資金已變動，請重新查看'};
 const sh=shops[id],provider=workingShopOwner(id),paid=q*offer.unitPrice;
 return withCity(sh.city||'capital',()=>{player[key]-=q;player.gold+=paid;sh.cash-=paid;sh.materials??={};sh.materials[key]=(sh.materials[key]||0)+q;recordShopFinance(sh,'purchases',paid);gainWorkSkill(provider);sound.effect('trade',performance.now());return {ok:true,key,quantity:q,paid}});
}
function produce(id){let type=kind(id),sh=shops[id],n=workingShopOwner(id);if(!n||time%4!==0)return;
function make(key,inputs,qty,cap,partial){const before=sh.stock[key]||0;if(before>=cap)return;const entries=Object.entries(inputs);if(partial){const made=Math.min(qty,cap-before,...entries.map(([k,v])=>Math.floor((sh.materials?.[k]||0)/(v/qty))));if(made<1)return;for(const[k,v]of entries)sh.materials[k]-=made*v/qty;sh.stock[key]=before+made;gainWorkSkill(n,made);return}if(entries.some(([k,v])=>(sh.materials?.[k]||0)<v))return;for(let[k,v]of entries)sh.materials[k]-=v;sh.stock[key]=Math.min(cap,before+qty);const made=sh.stock[key]-before;if(made>0)gainWorkSkill(n,made)}
// Already delivered private ingredients can be used even if the public granary
// is low. Procurement still preserves the public reserve; no public food is
// consumed here. Both manufacturing and counter demand share these recipes.
for(const [output,recipe]of Object.entries(shopOutputRecipes[type]||{}))make(output,recipe.inputs,recipe.quantity,recipe.capacity,recipe.partial);
if(type==='inn')sh.stock.rest=4;if(sh.cash>0){if(type==='library')sh.stock.study=8;if(type==='school')sh.stock.lesson=12;if(type==='clinic')sh.stock.care=12}
if(time%12===0&&sh.cash>10){sh.cash-=2;n.money+=2;recordShopFinance(sh,'wages',2)}}

const shopRatios={bakery:60,smith:110,market:100,tailor:140,inn:140,library:180,school:90,clinic:100};

const shopSiteFailures=new Map();

function shopBlocker(type,city,population) {
  const d=shopDefs[type],emergency=type==='clinic'&&(worldEvents.markets[city.id||activeCity]?.ill||0)>0;
  if(population<d.pop&&!(type==='clinic'&&(city.governance?.priority==='health'||emergency)&&population>=8))return '需 '+d.pop+' 位居民';
  if(time<d.delay&&!emergency)return '尚待發展';
  if(city.wood<d.cost)return '需 '+d.cost+' 木材';
  if(type==='smith'&&city.ore<4)return '需 4 礦石';
  if(['bakery','market'].includes(type)&&city.food<Math.max(30,population*2))return '需足夠糧食儲備';
  return '';
}

const developmentSliceStats={slices:0,maxMs:0,totalMs:0,lastStage:''};
function developmentDue(start,stage){
 const elapsed=performance.now()-start;if(elapsed<4)return false;
 developmentSliceStats.slices++;developmentSliceStats.maxMs=Math.max(developmentSliceStats.maxMs,elapsed);developmentSliceStats.totalMs+=elapsed;developmentSliceStats.lastStage=stage;return true;
}
function develop(){for(const slice of developmentSteps(false)){} }
function* developmentSteps(cooperative=false) {
  let sliceStart=cooperative?performance.now():0;
  logistics();
  if(cooperative&&developmentDue(sliceStart,'logistics')){yield;sliceStart=performance.now()}
  const growth=time%24===0||!cities[activeCity].growth?updateCityGrowthPlan():cities[activeCity].growth;
  if(time%24===0&&growth.housing>=50)improveHousing();
  if(cooperative&&developmentDue(sliceStart,'housing')){yield;sliceStart=performance.now()}
  if(time%144===0){
    updateCityGovernance();if(cities[activeCity].governance.priority==='housing')improveHousing();
    if(cooperative&&developmentDue(sliceStart,'governance')){yield;sliceStart=performance.now()}
    const governance=cities[activeCity].governance,localShops=Object.fromEntries(Object.entries(shops).filter(([,sh])=>(sh.city||'capital')===activeCity)),schoolPlan=governance?.mode==='auto'?GenesisCivic.educationPlan(npcs,localShops):null;
    const feesFirst=governance?.priority==='health'||schoolPlan?.schools.length>0;if(feesFirst)collectPrivateBusinessUpkeep();
    const report=GenesisCity.daily(localShops,treasury,policy,governance?.priority||'balanced',schoolPlan?.schools.length?schoolPlan:null);
    treasury=report.treasury;
    budgetReport=report;
    reviewCityBusinesses(feesFirst);
    if(cooperative&&developmentDue(sliceStart,'business-review')){yield;sliceStart=performance.now()}
    developUrbanTown();
    if(cooperative&&developmentDue(sliceStart,'town')){yield;sliceStart=performance.now()}
  }
  if(time%48===0)buildTownHall();
  if(cooperative&&developmentDue(sliceStart,'hall')){yield;sliceStart=performance.now()}
  for(const type of Object.keys(shopDefs).sort((a,b)=>{const priority=cities[activeCity].governance?.priority;const score=t=>((worldEvents.markets[activeCity]?.ill||0)>0&&t==='clinic')?-4:priority==='health'&&t==='clinic'?-2:priority==='food'&&t==='bakery'?-2:growth.priority==='industry'&&['smith','tailor'].includes(t)?-1:0;return score(a)-score(b)})){
    const ids=localOfType(type),population=npcs.length;
    if(time%24===0&&ids.length<Math.max(1,Math.floor(population/shopRatios[type]))&&
       !shopBlocker(type,{wood,ore,food,governance:cities[activeCity].governance},population)&&canDevelopBusiness(type)&&branchNeeded(type,ids)){
      const key=activeCity+':'+type;
      if(buildShop(type))shopSiteFailures.delete(key);
      else shopSiteFailures.set(key,true);
    }
    for(const id of ids){assignOwner(id);produce(id);}
    if(cooperative&&developmentDue(sliceStart,'shop:'+type)){yield;sliceStart=performance.now()}
  }
if(time%24===0){
 exportCitySurplus();improveHousing();
 if(cooperative&&developmentDue(sliceStart,'surplus-housing')){yield;sliceStart=performance.now()}
 buildStreetLamp();if(time%144===0)buildTownHall();
 if(cooperative&&developmentDue(sliceStart,'lamp-hall')){yield;sliceStart=performance.now()}
 if(terrainVersion<5?targets('farm').length<npcs.length*1.4:food<npcs.length*8||targets('farm').length<Math.ceil(npcs.length*.55))construct('farm',8);
 if(cooperative&&developmentDue(sliceStart,'field')){yield;sliceStart=performance.now()}
 developAgriculture();
 if(cooperative&&developmentDue(sliceStart,'agriculture')){yield;sliceStart=performance.now()}
}
// New residents must be added to the full population before the next yield.
// Keep this as the final unit; simulationSteps publishes members on completion.
if(time%48===0&&housingCapacity()>npcs.length&&food>=4*(npcs.length+1)){let p=targets('road').find(t=>Math.abs(t.x-cities[activeCity].x)+Math.abs(t.y-cities[activeCity].y)<8),family=GenesisVillage.parents(npcs,homeCap),child=time%144===0&&family.length===2;if(p){let count=Math.min(GenesisVillage.growthWave(npcs.length,housingCapacity(),food),child?homeCap(npcIndex.get(family[0]).home)-npcs.filter(n=>sameHome(n.home,npcIndex.get(family[0]).home)).length:Infinity);for(let j=0;j<count;j++)spawn(p.x,p.y,child,child?family:[]);if(count)note(child?'新一代居民誕生':'旅人移居村莊')}}}


function resourceCandidates(type,accept=()=>true){
 const index=ensureWorldIndex(),key=activeCity+':resources:'+type,revision=index.revision(type,activeCity),center=cities[activeCity];let sorted=cache[key];
 if(!sorted||cache[key+':revision']!==revision){cache[key+':revision']=revision;cache[key]=sorted=[...targets(type)].sort((a,b)=>Math.abs(a.x-center.x)+Math.abs(a.y-center.y)-Math.abs(b.x-center.x)-Math.abs(b.y-center.y)||a.y-b.y||a.x-b.x)}
 const limit=Math.max(32,Math.min(256,Math.ceil(npcs.length*.75))),result=[];for(const p of sorted)if(accept(p)){result.push(p);if(result.length>=limit)break}return result;
}

function registerFelledTree(point,actor=null){
 const tile=at(point.x,point.y),old=forestry.plots[tile.forestPlot];if(old)return old;
 const id='tree-'+forestry.nextId++,plot={id,x:point.x,y:point.y,city:actor?.city||cityAt(point.x,point.y),felledAt:time,plantedAt:null,retryAt:0};
 tile.type='grass';tile.stock=0;tile.forestPlot=id;forestry.plots[id]=plot;forestry.felled++;forestryRevision++;
 if(actor&&actor!==player)actor.replantPlot=id;
 invalidate();return plot;
}
function cutTreeAt(point,limit,actor=null){
 if(actor!==player&&protectedWoodlandTree(at(point.x,point.y)))return {quantity:0,felled:false};
 const result=GenesisForestry.harvest(at(point.x,point.y),limit);forestry.harvested+=result.quantity;
 if(result.felled)registerFelledTree(point,actor);return result;
}
function initializeForestry(saved=null){
 forestry=saved||GenesisForestry.create();forestryQueues.clear();forestryRevision++;forestryNextCheck=Infinity;
 for(const p of Object.values(forestry.plots))if(p.plantedAt!=null)forestryNextCheck=Math.min(forestryNextCheck,Math.max(p.plantedAt+GenesisForestry.maturity,p.retryAt||0));
 // Old saves can contain exhausted, fractional stock left by the former
 // continuous regeneration. Keep their landscape but finish those fellings.
 if(!saved)for(const [i,t]of world.entries())if(t.type==='tree'&&(t.stock??24)<1)registerFelledTree({x:i%W,y:Math.floor(i/W)});
}
function releaseForestPlot(plot){
 const tile=at(plot.x,plot.y);if(tile.forestPlot===plot.id){delete tile.forestPlot;invalidateRenderTile(plot.x,plot.y)}
 delete forestry.plots[plot.id];forestryRevision++;
}
function canPlantForest(plot){
 const tile=at(plot.x,plot.y);
 return tile.type==='grass'&&tile.forestPlot===plot.id&&!tile.streetLamp&&!tile.pastureAccess&&!tile.logisticsAccess&&
  (!tile.zone||['auto','green'].includes(tile.zone))&&!pastureReservation(plot.x,plot.y)&&
  (plot.plantedAt!=null||!nextToHousing(plot.x,plot.y)&&!moves.some(([dx,dy])=>inside(plot.x+dx,plot.y+dy)&&isShop(at(plot.x+dx,plot.y+dy).type)));
}
function plantForestPlot(plot){
 if(!plot||plot.plantedAt!=null||!canPlantForest(plot))return false;
 // Reserve the planted ground through the existing green-space rule. Without
 // this, the same cleared patch becomes farmland before its tree can mature.
 at(plot.x,plot.y).zone='green';
 plot.plantedAt=time;plot.retryAt=0;forestry.planted++;forestryRevision++;forestryNextCheck=Math.min(forestryNextCheck,time+GenesisForestry.maturity);
 invalidateRenderTile(plot.x,plot.y);return true;
}
function workReplanting(n){
 let plot=forestry.plots[n.replantPlot];
 if(!plot&&time%12===n.id%12){
  let queue=forestryQueues.get(activeCity);
  if(!queue||queue.revision!==forestryRevision){queue={revision:forestryRevision,plots:Object.values(forestry.plots).filter(p=>p.city===activeCity&&p.plantedAt==null)};forestryQueues.set(activeCity,queue)}
  plot=queue.plots.reduce((best,p)=>!best||Math.abs(p.x-n.x)+Math.abs(p.y-n.y)<Math.abs(best.x-n.x)+Math.abs(best.y-n.y)?p:best,null);
  if(plot)n.replantPlot=plot.id;
 }
 if(!plot||plot.plantedAt!=null){delete n.replantPlot;return false}
 if(!canPlantForest(plot)){releaseForestPlot(plot);delete n.replantPlot;return false}
 n.action='前往補種樹苗';
 if(!adjacent(n,plot)){if(routinePlanning)path(n,around(plot));return true}
 travelIntents.delete(n);delete n.remoteJourney;
 if(plantForestPlot(plot)){n.action='種植樹苗';n.energy=Math.max(0,n.energy-1);wage(n,1);gainWorkSkill(n,1)}
 delete n.replantPlot;return true;
}
function forestPreservesAccess(x,y){
 const neighbours=around({x,y});if(neighbours.length<2)return true;
 const key=(a,b)=>b*W+a,start=neighbours[0],queue=[start],seen=new Set([key(start.x,start.y)]);
 for(let i=0;i<queue.length;i++)for(const [dx,dy]of moves){const a=queue[i].x+dx,b=queue[i].y+dy,k=key(a,b);if(a===x&&b===y||Math.abs(a-x)>3||Math.abs(b-y)>3||seen.has(k)||!walk(a,b))continue;seen.add(k);queue.push({x:a,y:b})}
 return neighbours.every(p=>seen.has(key(p.x,p.y)));
}
function updateForestGrowth(){
 if(forestryNextCheck>time&&time%36!==0)return;
 let blocked=null,changed=false;forestryNextCheck=Infinity;
 for(const plot of Object.values(forestry.plots)){
  const tile=at(plot.x,plot.y);
  if(!canPlantForest(plot)){releaseForestPlot(plot);continue}
  if(plot.plantedAt==null)continue;
  const due=Math.max(plot.plantedAt+GenesisForestry.maturity,plot.retryAt||0);
  if(due>time){forestryNextCheck=Math.min(forestryNextCheck,due);continue}
  blocked??=new Set([...npcs,player].filter(Boolean).map(n=>n.y*W+n.x));
  if(blocked.has(plot.y*W+plot.x)||!forestPreservesAccess(plot.x,plot.y)){plot.retryAt=time+6;forestryNextCheck=Math.min(forestryNextCheck,plot.retryAt);continue}
  tile.type='tree';tile.stock=GenesisForestry.timber;delete tile.forestPlot;delete forestry.plots[plot.id];forestry.matured++;forestryRevision++;changed=true;
 }
 if(changed)invalidate();
}
