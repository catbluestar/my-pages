'use strict';
// Runtime integration with the existing simulation. All persistent data stays plain JSON.
function localOfType(type){return ofType(type).filter(id=>(shops[id].city||'capital')===activeCity&&shops[id].commerce?.status!=='closed')}
let territoryOwner=null,territoryWidth=0,territoryHeight=0,territoryKeys=[],territoryCells;
const territoryStreamCells=new Map();let territoryList=[];
function cityAt(x,y){const owner=world?.[y*W+x]?.city;return owner&&cities[owner]?owner:territoryAt(x,y)}
function territoryAt(x,y){
 if(territoryOwner!==cities||territoryWidth!==W||territoryHeight!==H){territoryOwner=cities;territoryWidth=W;territoryHeight=H;territoryKeys=Object.keys(cities);territoryList=Object.values(cities);territoryStreamCells.clear();territoryCells=null}
 if(GenesisStream.is(world)){
  const cx=Math.floor(x/32),cy=Math.floor(y/32),key=cx+','+cy;let chunk=territoryStreamCells.get(key);
  if(!chunk){if(territoryStreamCells.size>=128)territoryStreamCells.delete(territoryStreamCells.keys().next().value);const distances=territoryList.map(c=>Math.abs(c.x-(cx*32+15.5))+Math.abs(c.y-(cy*32+15.5))),minimum=Math.min(...distances);chunk={codes:new Uint32Array(1024),candidates:distances.map((d,i)=>({d,i})).filter(p=>p.d<=minimum+62).map(p=>p.i)};territoryStreamCells.set(key,chunk)}
  const cell=(y-cy*32)*32+x-cx*32;let code=chunk.codes[cell];
  if(!code){let best=0,distance=Infinity;for(const i of chunk.candidates){const c=territoryList[i],d=Math.abs(c.x-x)+Math.abs(c.y-y);if(d<distance){best=i;distance=d}}code=chunk.codes[cell]=best+1}
  return territoryKeys[code-1]||'capital';
 }
 if(!territoryCells){territoryCells=new Uint32Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let best=0,distance=Infinity;for(let i=0;i<territoryList.length;i++){const d=Math.abs(x-territoryList[i].x)+Math.abs(y-territoryList[i].y);if(d<distance){best=i;distance=d}}territoryCells[y*W+x]=best}}
 return territoryKeys[territoryCells[y*W+x]]||'capital';
}

function preferredZone(x,y){const c=cities[cityAt(x,y)];return villageZone(c,x,y)}
function cityValues(){return {food,wood,ore,fiber,treasury,price,policy,budgetReport}}
function loadCity(c){({food,wood,ore,fiber,treasury,price,policy,budgetReport}=c)}
function syncCity(){if(cities[activeCity])Object.assign(cities[activeCity],cityValues())}
function withCity(id,fn){if(id===activeCity){try{return fn()}finally{syncCity()}}const previous=activeCity,values=cityValues();syncCity();activeCity=id;loadCity(cities[id]);try{return fn()}finally{syncCity();activeCity=previous;loadCity(values)}}
function routeBetween(from,to,blocked=null){if(GenesisStream.is(world))return sparseRoute(from,to,blocked||new Set());if(!from||!to||!walk(from.x,from.y)||!walk(to.x,to.y)||blocked?.has(from.y*W+from.x)||blocked?.has(to.y*W+to.x))return null;const start={x:from.x,y:from.y},end=to.y*W+to.x,parents=new Int32Array(W*H);parents.fill(-1);const queue=[start.y*W+start.x];parents[queue[0]]=queue[0];for(let i=0;i<queue.length;i++){const k=queue[i];if(k===end)break;for(const [dx,dy] of moves){const x=k%W+dx,y=Math.floor(k/W)+dy,j=y*W+x;if(walk(x,y)&&!blocked?.has(j)&&parents[j]===-1){parents[j]=k;queue.push(j)}}}if(parents[end]===-1)return null;const path=[];for(let k=end;;k=parents[k]){path.push({x:k%W,y:Math.floor(k/W)});if(parents[k]===k)break}return path.reverse()}
function orderTrade(destination,key,quantity=10){syncCity();const to=cities[destination];if(!to)return false;const origins=Object.values(cities).filter(c=>c.id!==to.id&&(key==='feed'?(c.agriculture?.feed||0):c[key])>=quantity+(key==='food'?20:key==='feed'?feedReserve(c.id):10)).sort((a,b)=>Math.abs(a.x-to.x)+Math.abs(a.y-to.y)-Math.abs(b.x-to.x)-Math.abs(b.y-to.y));for(const from of origins){const path=routeBetween(from,to),shipment=GenesisCivilization.order(from,to,key,quantity,path);if(shipment){caravans.push(shipment);loadCity(cities[activeCity]);note(from.name+' → '+to.name+'：'+quantity+' 單位 '+({food:'糧食',wood:'木材',ore:'礦石',fiber:'纖維',feed:'飼料'})[key]);return true}}loadCity(cities[activeCity]);return false}
function advanceCaravans(){if(!caravans.length)return;syncCity();for(const s of caravans)if(s.blocked){const c=s.path[s.index],path=routeBetween(c,cities[s.to]);if(path){s.path=path;s.index=0;s.blocked=false}}caravans=GenesisCivilization.advance(caravans,cities,walk);loadCity(cities[activeCity])}
function autoTrade(){syncCity();for(const c of Object.values(cities)){const pop=npcs.filter(n=>(n.city||'capital')===c.id).length;for(const key of ['food','wood','feed']){const need=key==='food'?pop*4:key==='feed'?feedReserve(c.id):20;const available=key==='feed'?(c.agriculture?.feed||0):c[key];if(available<need&&!caravans.some(s=>s.to===c.id&&s.key===key))orderTrade(c.id,key,10)}}}
function findCitySite(origin,frontier) {
 const occupied = occupiedCells();
 let center = null, sites = [];
 for (let y=GenesisStream.is(world)?Math.max(5,origin.y-96):5;y<Math.min(H-5,GenesisStream.is(world)?origin.y+97:H)&&!center;y++) for (let x=GenesisStream.is(world)?Math.max(20,origin.x-96):20;x<Math.min(W-5,GenesisStream.is(world)?origin.x+97:W);x++) {
   if ((frontier&&(x<frontier.width&&y<frontier.height||Math.abs(origin.x-x)+Math.abs(origin.y-y)>96))||!isRoad(at(x,y).type) || Object.values(cities).some(c => Math.abs(c.x-x)+Math.abs(c.y-y)<32)) continue;
   const homes = [], farms = [], reserved = new Set();
   for (let b=y-4;b<=y+4&&homes.length<3;b++) for (let a=Math.max(1,x-8);a<=Math.min(W-3,x+8)&&homes.length<3;a++) {
     if (!isRoad(at(a,b+1).type)||!residentialLot(a,b,2,null,occupied,true)||
         homes.some(home=>Math.abs(home.x-a)<3&&Math.abs(home.y-b)<3))continue;
     const lot=buildingCells(a,b,2);
     if(lot.some(p=>!GenesisCity.accepts(at(p.x,p.y),'farm')))continue;
     homes.push({x:a,y:b});
     for(const p of lot)reserved.add(p.y*W+p.x);
   }
   if (homes.length<3) continue;
   for (let b=y+2;b<=y+4&&farms.length<3;b++) for (let a=x-4;a<=x+4&&farms.length<3;a++) {
     const key=b*W+a,tile=at(a,b);
     if(!occupied.has(key)&&!reserved.has(key)&&tile.type==='grass'&&!tile.streetLamp&&
        !nextToHousing(a,b)&&!moves.some(([dx,dy])=>reserved.has((b+dy)*W+a+dx))&&
        GenesisCity.accepts(tile,'farm'))farms.push({x:a,y:b});
   }
   if (farms.length<3 || !routeBetween(origin,{x,y})) continue;
   center = {x,y};
   sites = [...homes,...farms];
   break;
 }
 return center?{center,sites}:terrainVersion>=5?findNaturalCitySite(origin,frontier):null;
}

// New landscapes have no pre-painted infinite road grid. Founders can fund a
// real connection to a suitable clearing; existing worlds retain their rules.
function findNaturalCitySite(origin,frontier){
 const occupied=occupiedCells(),candidates=[];
 for(let y=Math.max(5,origin.y-80);y<Math.min(H-5,origin.y+81);y+=3)for(let x=Math.max(terrainVersion>=5?6:20,origin.x-80);x<Math.min(W-7,origin.x+81);x+=3){
  if(frontier&&x<frontier.width&&y<frontier.height||Object.values(cities).some(c=>Math.abs(c.x-x)+Math.abs(c.y-y)<32))continue;
  if(!['grass','sand','road'].includes(at(x,y).type))continue;
  const road=[];for(let a=x-5;a<=x+5;a++)road.push({x:a,y});
  if(road.some(p=>!inside(p.x,p.y)||!['grass','sand','road','bridge'].includes(at(p.x,p.y).type)||housingReservation(p.x,p.y)||at(p.x,p.y).zone==='green'))continue;
  const homes=[{x:x-4,y:y-1},{x,y:y-1},{x:x+4,y:y-1}],farms=[{x:x-2,y:y+2},{x,y:y+2},{x:x+2,y:y+2}];
  if(homes.some(p=>!residentialLot(p.x,p.y,2,null,occupied,true))||farms.some(p=>!inside(p.x,p.y)||occupied.has(p.y*W+p.x)||at(p.x,p.y).type!=='grass'||housingReservation(p.x,p.y)||!GenesisCity.accepts(at(p.x,p.y),'farm')))continue;
  candidates.push({center:{x,y},sites:[...homes,...farms],road,score:Math.abs(origin.x-x)+Math.abs(origin.y-y)+GenesisWorld.noise(seed+2201,x,y)*12});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const plan of candidates.slice(0,24)){
  const blocked=new Set([...plan.sites.slice(0,3).flatMap(p=>buildingCells(p.x,p.y,2)),...plan.sites.slice(3)].map(p=>p.y*W+p.x));
  const route=routeBetween(origin,plan.center,blocked);if(!route)continue;
  if(route.some(p=>!isRoad(at(p.x,p.y).type)&&(housingReservation(p.x,p.y)||at(p.x,p.y).zone==='green')))continue;
  const roads=new Map();for(const p of [...route,...plan.road])if(['grass','sand'].includes(at(p.x,p.y).type))roads.set(p.y*W+p.x,p);
  return {center:plan.center,sites:plan.sites,roads:[...roads.values()],roadCost:roads.size};
 }
 return null;
}

function foundCity(source=selectedCity,automatic=false,scout=false){if(!automatic&&(mode!=='god'||jumping))return false;syncCity();const origin=cities[source],adults=npcs.filter(n=>(n.city||'capital')===source&&n.age>=18&&n.age<65&&!n.shop);if(!origin||origin.food<120||origin.wood<126||origin.treasury<200||adults.length<8){if(!automatic)$('civilizationMessage').textContent='建城需要原城市糧食 120、木材 126、公庫 200 G 與至少 8 名成年非店主居民（移居 6 人）。';return false}
 let plan=findCitySite(origin);
 if(!plan&&scout&&time-lastExpansion>=28*144&&time-(origin.lastFrontier??-56*144)>=56*144){
   const directions=W<=H*1.7?['east','south']:['south','east'];
   for(const direction of directions){
     plan=expandWorld(direction,bounds=>{const candidate=findCitySite(origin,bounds);return candidate&&origin.wood>=126+(candidate.roadCost||0)?candidate:false});
     if(plan){origin.lastFrontier=time;break;}
   }
 }
 if(!plan){
   if(!automatic)$('civilizationMessage').textContent='尚無足夠連通的建城空間，請確認道路或開拓區域。';
   return false;
 }
 const {center,sites}=plan;
 if(origin.wood<126+(plan.roadCost||0)){if(!automatic)$('civilizationMessage').textContent='建城及實際連接道路需木材 '+(126+(plan.roadCost||0))+'，尚未扣款。';return false}
 const id='city-'+nextCity++,c=GenesisCivilization.city(id,'新城 '+(nextCity-1),center.x,center.y);origin.food-=120;origin.wood-=126+(plan.roadCost||0);origin.treasury-=200;c.food=120;c.wood=30;c.treasury=200;cities[id]=c;territoryOwner=null;
 for(const p of plan.roads||[])Object.assign(at(p.x,p.y),{type:'road',city:Math.abs(p.x-center.x)+Math.abs(p.y-center.y)<9?id:origin.id});
 sites.slice(0,3).forEach(({x,y})=>{
   for(const p of buildingCells(x,y,2)){
     const tile=at(p.x,p.y);
     if(tile.type==='tree')tile.type='grass';
   }
   placeBuilding(x,y,id,'house',1);
   at(x,y).plannedSize=2;
 });
 GenesisAgriculture.ensureCity(c);sites.slice(3).forEach((p,i)=>Object.assign(at(p.x,p.y),{type:'farm',city:id,level:1,growth:0,cropId:Object.keys(GenesisAgriculture.crops)[i%10]}));
 const chosen=[];for(const job of jobs){const n=adults.find(n=>n.baseJob===job&&!chosen.includes(n));if(n)chosen.push(n)}for(const n of adults)if(chosen.length<6&&!chosen.includes(n))chosen.push(n);
 chosen.forEach((n,i)=>{travelIntents.delete(n);n.city=id;n.x=center.x;n.y=center.y;n.home={...sites[i%3]};n.action='探索'});loadCity(cities[activeCity]);lastFounded=time;invalidate();note(origin.name+' 的居民建立了 '+c.name);$('civilizationMessage').textContent=c.name+' 已建立，6 名居民攜帶資源移居。';return true}
// Extending an existing border district uses its normal house/road materials.
// It must not depend on collecting the separate 200 G new-city startup fund.
function expandHousingFrontier(city,population){
 if(terrainVersion<5||city.food<4*(population+1)||city.wood<24||time-lastExpansion<7*144||time-(city.lastHousingFrontier??-7*144)<7*144)return false;
 return withCity(city.id,()=>{
  if(housingCapacity()>population+4)return false;
  const occupied=occupiedCells();if(findConstructionSite('house',occupied,2,true))return false;
  const developed=[...homeList(),...ensureWorldIndex().claimedPositions('road',city.id)],directions=[];
  if(developed.some(p=>p.x>=W-10))directions.push('east');
  if(developed.some(p=>p.y>=H-10))directions.push('south');
  directions.sort((a,b)=>(a==='east'?W:H)-(b==='east'?W:H));
  for(const direction of directions){
   const built=expandWorld(direction,()=>{
    const site=findConstructionSite('house',occupiedCells(),2,true);
    if(!site||wood<24+streetConstructionCost(site.street))return false;
    return construct('house',24);
   });
   if(built){city.lastHousingFrontier=time;city.constructionStatus='原城住宅區向'+(direction==='east'?'東':'南')+'延伸；新增住宅及實際付費支路';return true}
  }
  return false;
 });
}
function developSettlements() {
  const occupied=occupiedCells();
  for(const city of Object.values(cities)){
    const population=npcs.filter(n=>(n.city||'capital')===city.id).length;
    if(population<50)continue;
    if(expandHousingFrontier(city,population))return;
    if(city.food<120||city.wood<126||city.treasury<200)continue;
    const pressure=withCity(city.id,()=>housingCapacity()<=population+4&&!findConstructionSite('house',occupied,2,true));
    if((population>=100||pressure)&&foundCity(city.id,true,pressure))return;
  }
}

// A bridgehead remains part of its funding city. It can open empty land before
// a second city exists, without the separate 200 G municipal startup fund.
const pioneerCosts={bridge:6,road:1,house:24,reserve:24};
function pioneering(city){return city.pioneering??={version:1,lastSurveyAt:-144,lastBuiltAt:-1008,coastCursor:0,bridgeTiles:0,roadsBuilt:0,homesBuilt:0,woodSpent:0,status:'等待拓殖需求'}}
function pioneerRoadAllowed(p){
 const t=at(p.x,p.y);return cityAt(p.x,p.y)===activeCity&&['grass','sand','road','bridge'].includes(t.type)&&
  (isRoad(t.type)||!housingReservation(p.x,p.y)&&(!t.zone||t.zone==='auto'));
}
function pioneerLanding(bank,occupied){
 const queue=[bank],seen=new Set([bank.y*W+bank.x]),lots=[];
 for(let i=0;i<queue.length&&i<256;i++){
  const p=queue[i];
  for(const x of [p.x,p.x-1]){
   const home={x,y:p.y-1},door={x,y:p.y};
   if(!inside(x,home.y-1)||!inside(x+1,home.y)||!residentialLot(x,home.y,2,activeCity,occupied,true))continue;
   const blocked=new Set(buildingCells(x,home.y,2).map(p=>p.y*W+p.x));
   if(blocked.has(bank.y*W+bank.x)||!walk(door.x,door.y))continue;
   lots.push({home,door,blocked,score:Math.abs(x-bank.x)+Math.abs(home.y-bank.y)});
  }
  for(const [dx,dy]of moves){const x=p.x+dx,y=p.y+dy,k=y*W+x;if(!inside(x,y)||seen.has(k)||!walk(x,y)||cityAt(x,y)!==activeCity)continue;seen.add(k);queue.push({x,y})}
 }
 if(seen.size<24)return null;
 lots.sort((a,b)=>a.score-b.score||a.home.y-b.home.y||a.home.x-b.home.x);
 for(const lot of lots.slice(0,12)){const route=sparseRoute(bank,lot.door,lot.blocked);if(route&&route.every(pioneerRoadAllowed))return {home:lot.home,route,landCells:Math.min(256,seen.size)}}
 return null;
}
function planPioneerLink(){
 const city=cities[activeCity],state=pioneering(city),reachable=reachableTiles(),coasts=[],layout=constructionLayout();
 const span=Math.floor((wood-pioneerCosts.reserve-pioneerCosts.house)/pioneerCosts.bridge);if(span<1)return null;
 for(const p of layout.cells())if(walk(p.x,p.y)&&reachable[p.y*W+p.x]&&pioneerRoadAllowed(p))for(const [dx,dy]of moves){
  if(inside(p.x+dx,p.y+dy)&&at(p.x+dx,p.y+dy).type==='water')coasts.push({...p,dx,dy});
 }
 if(!coasts.length){state.status='附近沒有尚待跨越的水岸';return null}
 const resume=state.probe?coasts.findIndex(p=>p.x===state.probe.x&&p.y===state.probe.y&&p.dx===state.probe.dx&&p.dy===state.probe.dy):-1;
 if(resume>=0)state.coastCursor=resume;else delete state.probe;
 const roads=targets('road').filter(p=>reachable[p.y*W+p.x]),occupied=occupiedCells();
 let best=null,visits=0,checked=0;
 // Work budget rotates through coastlines; it is not a bridge-length or
 // population limit. The affordable material budget bounds each crossing.
 while(checked<Math.min(coasts.length,32)&&visits<8192){
  const coast=coasts[(state.coastCursor+checked)%coasts.length];let length=checked===0&&state.probe?state.probe.length:0,x=coast.x+coast.dx*(length+1),y=coast.y+coast.dy*(length+1);
  while(inside(x,y)&&at(x,y).type==='water'&&length<=span&&visits<8192){length++;visits++;x+=coast.dx;y+=coast.dy}
  if(length<=span&&inside(x,y)&&at(x,y).type==='water'&&visits>=8192){state.probe={...coast,length};break}
  delete state.probe;
  checked++;
  if(!length||length>span||!inside(x,y)||!walk(x,y)||reachable[y*W+x]||cityAt(x,y)!==activeCity)continue;
  const landing=pioneerLanding({x,y},occupied);if(!landing)continue;
  const roots=[...roads].sort((a,b)=>Math.abs(a.x-coast.x)+Math.abs(a.y-coast.y)-Math.abs(b.x-coast.x)-Math.abs(b.y-coast.y)).slice(0,3);
  for(const root of roots){
   const access=routeBetween(root,coast);if(!access||!access.every(pioneerRoadAllowed))continue;
   const newRoads=new Map();for(const p of [...access,...landing.route])if(!isRoad(at(p.x,p.y).type))newRoads.set(p.y*W+p.x,p);
   const cost=pioneerCosts.house+length*pioneerCosts.bridge+newRoads.size*pioneerCosts.road;
   const score=cost+Math.abs(coast.x-city.x)+Math.abs(coast.y-city.y);
   if(cost+pioneerCosts.reserve<=wood&&(!best||score<best.score))best={coast,water:Array.from({length},(_,i)=>({x:coast.x+coast.dx*(i+1),y:coast.y+coast.dy*(i+1)})),landing,roads:[...newRoads.values()],cost,score};
   break;
  }
 }
 state.coastCursor=(state.coastCursor+checked)%coasts.length;
 state.status=best?'已找到可定居對岸與完整付費通路':'持續勘查對岸空間與可負擔的通路';
 return best;
}
function buildPioneerLink(plan){
 if(!plan||wood<plan.cost+pioneerCosts.reserve)return false;
 const occupied=occupiedCells(),home=plan.landing.home,houseCells=buildingCells(home.x,home.y,2);
 if(!residentialLot(home.x,home.y,2,activeCity,occupied,true)||!plan.water.every(p=>at(p.x,p.y).type==='water')||
  !plan.roads.every(p=>pioneerRoadAllowed(p)&&!houseCells.some(q=>sameHome(p,q))))return false;
 wood-=plan.cost;
 for(const p of plan.roads)Object.assign(at(p.x,p.y),{type:'road',city:activeCity});
 for(const p of plan.water)Object.assign(at(p.x,p.y),{type:'bridge',bridgeAxis:plan.coast.dx?'horizontal':'vertical',city:activeCity});
 for(const p of houseCells){const t=at(p.x,p.y);if(forestry.plots[t.forestPlot])releaseForestPlot(forestry.plots[t.forestPlot]);if(t.type==='tree')t.type='grass'}
 placeBuilding(home.x,home.y,activeCity,'house',1);at(home.x,home.y).plannedSize=2;
 const state=pioneering(cities[activeCity]);delete state.probe;state.lastBuiltAt=time;state.bridgeTiles+=plan.water.length;state.roadsBuilt+=plan.roads.length;state.homesBuilt++;state.woodSpent+=plan.cost;
 state.lastLanding={x:home.x,y:home.y};state.status='已建跨水橋與橋頭住宅，等待居民沿通路移居';
 if(cities[activeCity].growth)cities[activeCity].growth.roadsBuilt+=plan.roads.length+plan.water.length;
 invalidate();note(cities[activeCity].name+' 建起 '+plan.water.length+' 格跨水橋與橋頭住宅，使用 '+plan.cost+' 木材');return true;
}
function developPioneerLinks(){
 syncCity();
 for(const city of Object.values(cities)){
  const residents=npcs.filter(n=>(n.city||'capital')===city.id);if(!residents.some(n=>n.age>=18&&n.age<65))continue;
  const state=pioneering(city);if(time-state.lastSurveyAt<144||time-state.lastBuiltAt<7*144)continue;
  state.lastSurveyAt=time;
  if(city.food<4*(residents.length+1)){state.status='等待足夠糧食支援拓殖';continue}
  if(city.wood<pioneerCosts.house+pioneerCosts.reserve+pioneerCosts.bridge){state.status='等待橋梁、住宅與保留建材';continue}
  const built=withCity(city.id,()=>{
   if(housingCapacity()>residents.length+Math.max(8,Math.ceil(residents.length*.15))&&wood>=residents.length){state.status='現有土地與木材供應充足';return false}
   return buildPioneerLink(planPioneerLink());
  });
  if(built)return true;
 }
 return false;
}
function validPioneeringState(data){
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 for(const city of Object.values(data.cities||{})){
  const p=city.pioneering;if(p==null)continue;
  if(!p||p.version!==1||!Number.isSafeInteger(p.lastSurveyAt)||p.lastSurveyAt< -144||!Number.isSafeInteger(p.lastBuiltAt)||p.lastBuiltAt< -1008||
   ['coastCursor','bridgeTiles','roadsBuilt','homesBuilt','woodSpent'].some(k=>!integer(p[k]))||typeof p.status!=='string'||p.status.length>160||
   p.lastLanding&&(!integer(p.lastLanding.x)||!integer(p.lastLanding.y)||p.lastLanding.x>=data.W||p.lastLanding.y>=data.H)||
   p.probe&&(!integer(p.probe.x)||!integer(p.probe.y)||p.probe.x>=data.W||p.probe.y>=data.H||!integer(p.probe.length)||!Number.isSafeInteger(p.probe.dx)||!Number.isSafeInteger(p.probe.dy)||Math.abs(p.probe.dx)+Math.abs(p.probe.dy)!==1))return false;
 }
 return true;
}

function festival(id=selectedCity){syncCity();const c=cities[id];if(!c||c.treasury<20)return false;withCity(id,()=>payConstruction(20));c.culture+=10;c.festivals++;for(const n of npcs)if((n.city||'capital')===id){n.affinity=Math.min(100,(n.affinity||0)+5);n.energy=Math.min(100,n.energy+10)}loadCity(cities[activeCity]);note(c.name+' 舉辦文化節慶');return true}
let cityMenuSignature='',researchMenuSignature='';
function renderCivilization(){syncCity();if(!cities[selectedCity])selectedCity='capital';const ids=Object.keys(cities),signature=ids.join('|');if(signature!==cityMenuSignature){cityMenuSignature=signature;$('citySelect').replaceChildren();for(const c of Object.values(cities)){const op=document.createElement('option');op.value=c.id;op.textContent=c.name;$('citySelect').append(op)}}$('citySelect').value=selectedCity;const c=cities[selectedCity],r=c.research,tech=GenesisCivilization.technologies[r.target];const researchSig=selectedCity+'|'+r.unlocked.join(',');if(researchMenuSignature!==researchSig){researchMenuSignature=researchSig;$('researchSelect').replaceChildren();for(const [key,d] of Object.entries(GenesisCivilization.technologies)){const op=document.createElement('option');op.value=key;op.textContent=d.name+' · '+d.description;op.disabled=r.unlocked.includes(key)||!d.requires.every(k=>r.unlocked.includes(k));$('researchSelect').append(op)}}$('researchSelect').value=r.target;
 $('researchReport').textContent=c.name+'\n'+(tech?tech.name+' '+Math.floor(r.points)+' / '+tech.cost:'全部完成')+'\n已研發：'+(r.unlocked.map(k=>GenesisCivilization.technologies[k]?.name||k).join('、')||'無');
 const residents=npcs.filter(n=>(n.city||'capital')===c.id);
 const sick=residents.filter(n=>n.sickUntil>time||GenesisWorldEvents.ill(n,time)).length;
 const index=ensureWorldIndex();const lampCount=index.lamps().filter(i=>cityAt(i%W,Math.floor(i/W))===c.id).length;
 const capacity=index.cells('house').reduce((total,i)=>cityAt(i%W,Math.floor(i/W))===c.id?total+homeCap({x:i%W,y:Math.floor(i/W)}):total,0);
 const hall=index.cells('hall').some(i=>world[i].city===c.id);
 $('civilizationReport').textContent='人口 '+residents.length+'｜公庫 '+Math.floor(c.treasury)+' G\n糧食 '+Math.floor(c.food)+'｜木材 '+Math.floor(c.wood)+'｜礦石 '+Math.floor(c.ore)+'｜纖維 '+Math.floor(c.fiber)+'\n文化 '+Math.floor(c.culture)+'｜節慶 '+c.festivals+' 次\n住房容量 '+capacity+' 人｜空位 '+Math.max(0,capacity-residents.length)+'\n水源 '+Math.round(c.waterSupply??100)+'%｜生病 '+sick+' 人\n議事廳 '+(hall?'已建成':'人口達 50 可興建')+'\n路燈 '+lampCount+' 盞｜'+(c.streetLightingStatus||'等待居民評估街道')+'\n跨水拓殖：'+(c.pioneering?.status||'等待居民勘查')+'\n林業：伐倒 '+forestry.felled+' 棵、補種 '+forestry.planted+' 棵；樹苗30天成熟\n商隊 '+caravans.length+'（受阻 '+caravans.filter(s=>s.blocked).length+'）\n疆域 '+W+' × '+H+' 地塊';for(const id of ['foundCity','festival','tradeOrder','researchSelect'])$(id).disabled=mode!=='god'||jumping;}

function initializeGovernance(newWorld=false){for(const c of Object.values(cities))GenesisCivic.ensure(c,!newWorld)}
function cityWellbeing(id=activeCity){
 syncCity();const city=cities[id],residents=npcs.filter(n=>(n.city||'capital')===id),stores=Object.values(shops).filter(sh=>(sh.city||'capital')===id),capacity=ensureWorldIndex().cells('house').reduce((n,i)=>(world[i].city||cityAt(i%W,Math.floor(i/W)))===id?n+homeCap({x:i%W,y:Math.floor(i/W)}):n,0);return GenesisCivic.measure(city,residents,stores,capacity);
}
function updateCityGovernance(){
 const city=cities[activeCity];syncCity();const metrics=cityWellbeing(activeCity);GenesisCivic.apply(city,metrics,Math.floor(minutes()/1440));
}
function setGovernanceMode(id,modeValue){
 if(!['auto','manual'].includes(modeValue)||!cities[id])return false;
 return withCity(id,()=>{const g=GenesisCivic.ensure(cities[id]);g.mode=modeValue;if(modeValue==='auto'){g.lastDecisionDay=-1;updateCityGovernance()}return true});
}
