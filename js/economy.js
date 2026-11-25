'use strict';
function updateCityEconomy(){const night=phase()==='夜晚';prepareVillageResidents(npcs);adaptVillageJobs();
const water=cities[activeCity].waterSupply??100, cold=coldWeather();
const waterStress=Math.max(0,(55-water)/55);

maintainLocalFreight();recoverWarehouseFood();tickCityPastures();
const farms=targets('farm',true),trees=targets('tree').filter(t=>at(t.x,t.y).stock>=1),rocks=targets('rock'),treeGoals=trees.flatMap(around),rockGoals=rocks.flatMap(around);let readyFarms=farms;
for(const n of npcs){
if(routinePlanning)travelIntents.delete(n);
if(time%36===0&&waterStress>0&&!(n.sickUntil>time)&&
   GenesisWorld.noise(seed,n.id,time)<waterStress*.21)n.sickUntil=time+144;
const sick=n.sickUntil>time;
n.hunger=clamp(n.hunger+(cold?(n.coat?.64:.76):.55),0,100);
n.energy=clamp(n.energy-(cold&&!n.coat?.8:.45)-waterStress*.2,0,100);if(!n.home||at(n.home.x,n.home.y)?.type!=='house')n.home=chooseHome();n.health=clamp(n.health+(n.hunger>85?-.35:n.hunger<45?.22:0)-(cold&&!n.coat?.12:0)-(n.age>=65?.025:0)-waterStress*.135-(sick?.10:0),0,100);
let breadShop=n.hunger>50&&n.hunger<85?nearestShop(n,'bakery','bread'):null;if(breadShop){travelIntents.delete(n);n.action='前往麵包店';if(approach(n,shops[breadShop])&&buy(n,breadShop,'bread')){n.bread--;n.hunger=Math.max(0,n.hunger-45);n.action='購買並食用麵包'}continue}
if(n.hunger>65&&food>0){travelIntents.delete(n);food--;n.hunger=Math.max(0,n.hunger-38);let paid=Math.min(n.money,price);n.money-=paid;treasury+=paid;n.action='用餐';continue}
let clinic=n.health<65&&time-(n.lastCare??-144)>=72?nearestShop(n,'clinic','care'):null;if(clinic){travelIntents.delete(n);n.action='前往診所';if(approach(n,shops[clinic]))buy(n,clinic,'care');continue}
if(night&&!(n.shop&&shopOpen(n.shop))||n.energy<24){travelIntents.delete(n);n.routine=night?'sleep':n.routine;n.action=night?'回家休息':'休息';if(!n.home||approach(n,n.home))n.energy=Math.min(100,n.energy+10);continue}
let tailor=cold&&!n.coat?nearestShop(n,'tailor','coat'):null;if(tailor){travelIntents.delete(n);n.action='購買外套';if(approach(n,shops[tailor]))buy(n,tailor,'coat');continue}
if(n.age<18){travelIntents.delete(n);let school=n.routine==='school'&&n.age>=6&&time-(n.lastLesson??-144)>=144?nearestShop(n,'school','lesson'):null;if(school){n.action='上學';if(approach(n,shops[school]))buy(n,school,'lesson')}else{n.routine=n.routine==='play'?'family':n.routine;if(!residentCommunityTime(n)){n.action='在住宅附近成長';if(n.home)approach(n,n.home)}}continue}if(n.age>=65){travelIntents.delete(n);if(!residentCommunityTime(n)){n.action='退休生活';if(n.home)approach(n,n.home)}continue}
if(n.shop&&shops[n.shop]){if(!shopOpen(n.shop)&&residentCommunityTime(n))continue;const route=travelIntents.get(n);if(!routinePlanning&&route&&route.index<route.route.length)continue;travelIntents.delete(n);n.action='經營'+def(n.shop).name;approach(n,shops[n.shop]);continue}
if(routinePlanning&&localOfType('smith').some(shopOpen)&&((n.job==='農夫'&&!n.hoe)||(n.job==='伐木工'&&!n.axe))){let k=n.job==='農夫'?'hoe':'axe';let id=nearestShop(n,'smith',k);if(id){n.action='購買工具';if(approach(n,shops[id]))buy(n,id,k);continue}}
if(residentCommunityTime(n))continue;
n.skill=Math.min(100,n.skill+.02);
if(n.job==='運輸員'&&workLocalFreight(n))continue;
if(n.job==='畜牧人'&&workPasture(n))continue;
if(n.job==='農夫'&&farms.length){n.action='耕作';let f=nearTile(n,'farm',t=>t.growth>=100);if(f){travelIntents.delete(n);const result=harvestField(at(f.x,f.y),(n.hoe?6:4)+Math.min(2,Math.floor(n.learn/5))+Math.floor(n.skill/50));readyFarms=null;wage(n,3);n.action=result.feed?'採收牧草':'採收糧食'}else if(routinePlanning){if(!readyFarms)readyFarms=farms.filter(t=>at(t.x,t.y).growth>=100);path(n,readyFarms)}}
else if(n.job==='伐木工'&&trees.length){n.action='採集木材';let t=nearTile(n,'tree',t=>t.stock>=1);if(t){travelIntents.delete(n);let qty=Math.min(Math.floor(at(t.x,t.y).stock),n.axe?2:1);at(t.x,t.y).stock-=qty;wood+=qty;wage(n,qty)}else if(routinePlanning)path(n,treeGoals)}
else if(n.job==='礦工'&&rocks.length){n.action='開採礦石';if(nearTile(n,'rock')){travelIntents.delete(n);if(time%3===0){ore++;wage(n,2)}}else if(routinePlanning)path(n,rockGoals)}
else{n.action=n.job==='採集者'?'採集野生食材及纖維':'探索';if(Math.random()<.2){let [dx,dy]=moves[Math.floor(Math.random()*4)];if(walk(n.x+dx,n.y+dy)){n.x+=dx;n.y+=dy}}if(n.job==='採集者'&&time%8===0){food+=2;fiber++;wage(n,2)}}
}
price=clamp(Math.round(30*npcs.length/(food+20)*(cold?1.32:1)),1,15);develop();if(minutes()%1440===0)note('第 '+day()+' 天｜人口 '+npcs.length+'｜糧食 '+food+'｜住宅 '+homeList().length);if(openShop&&!jumping)renderShop()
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
  for(let i=0;i<(data.world?.length||0);i++)if(data.world[i]?.type==='warehouse'&&!warehouseIds.has(data.world[i].warehouseId))return false;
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
 wood-=48;ore-=4;treasury-=40;connectWarehouseAccess(route);placeBuilding(site.x,site.y,activeCity,'warehouse',2);at(site.x,site.y).warehouseId=wh.id;state.warehouses.push(wh);invalidate();logisticsMessage='倉庫已建成，容量320；運輸員會從城市儲備取貨。';note(logisticsMessage);return true;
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
  if(!GenesisLogistics.order(city,source.stock,localShipmentPoint('warehouse',source.id),localShipmentPoint('shop',id),needed,time,localBuyer(id)))return;
 }
}
function maintainLocalFreight(){
 const city=cities[activeCity],state=GenesisLogistics.ensure(city);
 for(const shipment of state.shipments){
  if(shipment.status==='delivered')continue;
  const buyer=shipment.buyer?localBuyer(shipment.buyer):null;
  if(shipment.to.kind==='shop'&&(!shops[shipment.to.id]||shops[shipment.to.id].commerce?.status==='closed')){
   if(!buyer){if(shipment.escrow){treasury+=shipment.escrow;shipment.escrow=0}shipment.buyer=null}
   GenesisLogistics.cancel(shipment,localShipmentPoint('reserve',city.id),buyer);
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
  const result=GenesisLogistics.deliver(state,shipment,container,n);if(result){localCargoVisual.delete(n);treasury+=result.cost;const payment=Math.min(1,treasury);treasury-=payment;n.money+=payment;state.stats.wages+=payment;n.skill=Math.min(100,(n.skill||0)+.1);GenesisLogistics.prune(state)}return true;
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

function advanceLocalFreightArrivals(){
 for(const city of Object.values(cities)){
  if(!city.research.unlocked.includes('roads'))continue;
  for(const shipment of [...(city.logistics?.shipments||[])]){
   const n=npcIndex.get(shipment.carrier),point=shipment.status==='carrying'?shipment.to:shipment.from;
   if(n&&n.job==='運輸員'&&!n.shop&&(n.city||'capital')===city.id&&(adjacent(n,point)||sameHome(n,point)))withCity(city.id,()=>workLocalFreight(n));
  }
 }
}
