(function(root){
'use strict';
function tier(city,view,forced,mode){if(mode==='full'||forced.includes(city.id))return 'near';return city.x>=view.x-10&&city.x<=view.x+view.w+10&&city.y>=view.y-10&&city.y<=view.y+view.h+10?'near':'far'}
function due(id,tick,tier){let phase=0;for(const c of id)phase=(phase+c.charCodeAt(0))%4;return tier==='near'||tick%4===phase}
root.GenesisSimulation={tier,due};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function* simulationSteps(){if(!minuteDriven){for(let i=0;i<9;i++){advanceCaravans();travel()}advanceCaravans()}time++;scheduleWorldEvents();updateWeather();updateWaterSupplies();lifeCycle();updateResidentFamilies(time%144===0);
const cold=coldWeather(), baseGrowth=growthRate[weather]*(cold&&weather!=='snow'?.65:1);
const cropGrowth=Object.fromEntries(Object.values(cities).map(city=>[
  city.id,baseGrowth*(.3+.7*(city.waterSupply??100)/100)*(city.research.unlocked.includes('agriculture')?1.25:1)
]));
const index=ensureWorldIndex();for(const i of index.cells('farm')){const t=world[i];t.growth=Math.min(100,t.growth+(cropGrowth[t.city||'capital']??baseGrowth)*GenesisAgriculture.growth(t,Math.floor(minutes()/43200)%4,cities[t.city||'capital']?.waterSupply??100))}updateForestGrowth()
if(mode==='player'&&!jumping&&!animalActive()){player.hunger=clamp(player.hunger+(cold?.22:.15),0,100);player.health=clamp((player.health??100)+(player.hunger>85?-.2:player.hunger<40?.05:0)-(cold&&!player.coat?.04:0)-Math.max(0,(40-(cities[cityAt(player.x,player.y)].waterSupply??100))/40)*.08,1,100);player.energy=clamp(player.energy-(cold&&!player.coat?.15:.07),0,100)}
const allResidents=npcs,groups=new Map(Object.keys(cities).map(id=>[id,[]]));for(const n of allResidents)groups.get(n.city||'capital')?.push(n);const {focus,forced}=simulationFocus(allResidents);simulationStats.near=0;simulationStats.far=0;simulationStats.cityWorkMs=0;simulationStats.maxCityMs=0;
for(const id of Object.keys(cities)){
 const members=groups.get(id),count=members.length;
 currentCityTier=GenesisSimulation.tier(cities[id],focus,forced,simulationMode);routinePlanning=GenesisSimulation.due(id,time,currentCityTier);simulationStats[currentCityTier]++;
 prepareRemoteCohort(cities[id],members,currentCityTier);const work=cityEconomySteps(minuteDriven);let completed=false,cityWorkMs=0;
 while(!completed){
  const sliceStart=performance.now();
  try{completed=withCity(id,()=>{npcs=members;const result=withShopDirectory(()=>work.next());if(result.done&&time%144===0){syncCity();const unlocked=GenesisCivilization.daily(cities[id],npcs,Object.values(shops).filter(sh=>(sh.city||'capital')===id));if(unlocked){note(cities[id].name+' 研發完成：'+GenesisCivilization.technologies[unlocked].name);recordMajorEvent('research','research:'+id+':'+unlocked,id,cities[id].name+'研發完成：'+GenesisCivilization.technologies[unlocked].name,cities[id])}}return result.done})}
  finally{npcs=allResidents;cityWorkMs+=performance.now()-sliceStart}
  // withCity is fully synchronous and restores the active-city accounts before
  // each browser yield. Saving/editing remains locked until the complete tick.
  if(!completed)yield id;
 }
 if(members.length>count)allResidents.push(...members.slice(count));npcs=allResidents;
 simulationStats.focusRevision=(simulationStats.focusRevision||0)+1;simulationStats.cityWorkMs+=cityWorkMs;simulationStats.maxCityMs=Math.max(simulationStats.maxCityMs,cityWorkMs);
 currentCityTier='near';routinePlanning=true;yield id;
}currentCityTier='near';routinePlanning=true;const endedEvent=worldEvents.active;if(GenesisWorldEvents.finish(worldEvents,time)){note('世界事件結束，各城供應與生活逐步恢復');recordMajorEvent('event-ended',endedEvent.id+':ended',null,GenesisWorldEvents.kinds[endedEvent.kind].name+'結束，累計 '+endedEvent.cases+' 例；各城恢復日常生活。')}observeChronicleEvent();expirePlayerContract();
if(!minuteDriven)updateAnimalMinute();if(time%144===0){autoTrade();developPioneerLinks();if(time%(7*144)===0&&time-lastFounded>=2016)developSettlements()}
}

function step(){const iterator=simulationSteps();while(!iterator.next().done){}}

// Remote cities share routes and settle movement in ten-minute cohorts. Needs,
// work, stock, wages and individuals still use the existing economic rules.
// Couriers and caravans keep their minute-by-minute physical simulation.
function remoteState(city){return city.remote??=( {version:1,active:false,nextRoute:1,routes:{},stats:{routesBuilt:0,routeHits:0,cohortUpdates:0}})}
function remoteEligible(n){return currentCityTier==='far'&&simulationMode==='auto'&&n.job!=='運輸員'}
function advanceRemoteResident(n,now=minutes()){
 if(!n.remoteJourney)return;
 const state=remoteState(cities[n.city||'capital']),trip=n.remoteJourney,route=state.routes[trip.route]?.points;
 if(!route){delete n.remoteJourney;return}
 const count=Math.max(0,Math.floor(now-trip.minute));let walked=0;
 while(walked<count&&trip.index+1<route.length){const p=route[trip.index+1];if(!walk(p.x,p.y)){trip.blocked=true;break}trip.index++;n.x=p.x;n.y=p.y;walked++}
 trip.minute=now;
 if(trip.index===route.length-1){delete n.remoteJourney;return}
}
function remotePath(n,goals){
 if(!goals.length)return false;advanceRemoteResident(n);
 if(n.remoteJourney&&!n.remoteJourney.blocked){const destination=stateForResident(n)?.points.at(-1);if(destination&&goals.some(p=>sameHome(p,destination)))return true;}
 delete n.remoteJourney;travelIntents.delete(n);const state=remoteState(cities[n.city||'capital']);state.active=true;
 const ordered=goals.map(p=>({p,d:Math.abs(p.x-n.x)+Math.abs(p.y-n.y)})).sort((a,b)=>a.d-b.d).slice(0,6);
 for(const {p}of ordered){if(sameHome(n,p))return true;const key=n.x+','+n.y+'>'+p.x+','+p.y;let record=state.routes[key];
  if(record&&record.revision!==terrainRevision){if(!record.points.every(q=>walk(q.x,q.y)))record=null;else record.revision=terrainRevision}
  if(record)state.stats.routeHits++;else{const points=sparseRoute(n,p);if(!points)continue;record=state.routes[key]={points,revision:terrainRevision};state.stats.routesBuilt++;simulationStats.plans++}
  n.remoteJourney={route:key,index:0,minute:minutes(),blocked:false};return true;
 }
 return false;
}
function prepareRemoteCohort(city,members,detail){
 const state=remoteState(city);for(const n of members)advanceRemoteResident(n);
 if(detail==='near'){
  for(const n of members){const trip=n.remoteJourney;if(!trip)continue;const points=state.routes[trip.route]?.points||[],route=points.slice(trip.index+1);if(route.length)travelIntents.set(n,{goals:[points.at(-1)],route,index:0,revision:terrainRevision});delete n.remoteJourney}
  state.active=false;
 }else{state.active=true;state.stats.cohortUpdates++}
 const used=new Set(members.map(n=>n.remoteJourney?.route).filter(Boolean)),keys=Object.keys(state.routes);let spare=0;for(let i=keys.length-1;i>=0;i--)if(!used.has(keys[i])&&++spare>128)delete state.routes[keys[i]];
}
let presentationFocusKey='',presentationFocusWorld=null,presentationFocusResidents=null;
function updateSimulationFocus(force=false){
 const key=[minutes(),cam.x,cam.y,cam.z,mode,simulationMode,selected?.id,room?.id,player.x,player.y,worldRevision,terrainRevision,simulationStats.focusRevision||0,npcs.length].join('|');
 if(!force&&presentationFocusKey===key&&presentationFocusWorld===world&&presentationFocusResidents===npcs)return;
 presentationFocusKey=key;presentationFocusWorld=world;presentationFocusResidents=npcs;
 const activeCities=Object.values(cities).filter(city=>city.remote?.active);if(!activeCities.length)return;
 const {focus,forced}=simulationFocus();
 for(const city of activeCities)if(GenesisSimulation.tier(city,focus,forced,simulationMode)==='near')prepareRemoteCohort(city,npcs.filter(n=>(n.city||'capital')===city.id),'near');
}
function validRemoteState(data){
 const point=p=>p&&Number.isSafeInteger(p.x)&&Number.isSafeInteger(p.y)&&p.x>=0&&p.y>=0&&p.x<data.W&&p.y<data.H;
 for(const city of Object.values(data.cities||{})){const r=city.remote;if(!r)continue;if(r.version!==1||typeof r.active!=='boolean'||!r.routes||Array.isArray(r.routes)||!r.stats||['routesBuilt','routeHits','cohortUpdates'].some(k=>!Number.isSafeInteger(r.stats[k])||r.stats[k]<0))return false;
  for(const record of Object.values(r.routes))if(!record||!Array.isArray(record.points)||!record.points.length||!record.points.every((p,i)=>point(p)&&(!i||Math.abs(p.x-record.points[i-1].x)+Math.abs(p.y-record.points[i-1].y)===1)))return false;
 }
 for(const n of data.npcs||[]){const t=n.remoteJourney;if(!t)continue;const r=data.cities?.[n.city||'capital']?.remote?.routes[t.route];if(!r||!Number.isSafeInteger(t.index)||t.index<0||t.index>=r.points.length||!Number.isSafeInteger(t.minute)||t.minute<0||typeof t.blocked!=='boolean'||!sameHome(n,r.points[t.index]))return false}
 return true;
}

function stateForResident(n){return cities[n.city||'capital']?.remote?.routes[n.remoteJourney?.route]}


function simulationFocus(residents=npcs){
 const view=getView(),focus={...view,w:40/cam.z,h:24/cam.z},forced=new Set([...(mode==='player'?[cityAt(player.x,player.y)]:[]),...(room?[shops[room.id].city||'capital']:[]),...(selected?[selected.city||'capital']:[])]),now=minutes();
 for(const n of residents){
  let position=n;const trip=n.remoteJourney;
  if(trip&&!trip.blocked){const points=cities[n.city||'capital']?.remote?.routes[trip.route]?.points;if(points)position=points[Math.min(points.length-1,trip.index+Math.max(0,Math.floor(now-trip.minute)))]||n}
  if(position.x>=focus.x-6&&position.x<=focus.x+focus.w+6&&position.y>=focus.y-6&&position.y<=focus.y+focus.h+6)forced.add(n.city||'capital');
 }
 return {focus,forced:[...forced]};
}

let worldEventMessage='';
function initializeWorldEvents(saved=null,newWorld=false){
 worldEvents=saved||GenesisWorldEvents.create(newWorld&&terrainVersion>=5,npcs.length);const migration=GenesisWorldEvents.migrate(worldEvents,npcs,time);worldEventMessage=migration.migrated?'已套用事件平衡修正：舊事件轉入復原、仍在世的病患清理過量傷害，人口抽籤從新的里程碑開始。':'';
 for(const city of Object.values(cities))GenesisWorldEvents.ensureCity(city);
}
function eventNoise(id,tick){return GenesisWorld.noise(seed+5107+worldEvents.nextId*731,id,tick)}
function beginWorldEvent(kind,strength=1,days=3,automatic=false){
 if(!automatic&&(mode!=='god'||simulationBusy||jumping||transitioning||room||$('saveManager').open))return false;
 if(!GenesisWorldEvents.start(worldEvents,kind,strength,days,time,automatic))return false;
 const groups=new Map(Object.keys(cities).map(id=>[id,[]]));for(const n of npcs)groups.get(n.city||'capital')?.push(n);
 syncCity();
 for(const city of Object.values(cities)){
  const members=groups.get(city.id);GenesisWorldEvents.seedCity(worldEvents,city,members,time,eventNoise);
  const market=GenesisWorldEvents.market(worldEvents,city.id);market.population=members.length;market.ill=members.filter(n=>GenesisWorldEvents.ill(n,time)).length;
  const base=clamp(Math.round(30*members.length/(city.food+20)*(coldWeather()?1.32:1)),1,15);city.price=GenesisWorldEvents.foodPrice(worldEvents,city.id,base);
  for(const n of members)if(GenesisWorldEvents.ill(n,time)){travelIntents.delete(n);delete n.remoteJourney}
 }
 price=cities[activeCity].price;worldEventMessage='全世界進入'+GenesisWorldEvents.kinds[kind].name+'，各城將面臨休養、供應與物價壓力。';note(worldEventMessage);observeChronicleEvent();return true;
}
function scheduleWorldEvents(){
 const threshold=GenesisWorldEvents.checkAuto(worldEvents,npcs.length,time,milestone=>GenesisWorld.noise(seed+5201,milestone,0));
 if(threshold==null)return;
 const kind=GenesisWorld.noise(seed+5202,threshold,0)<.75?'influenza':'fever';beginWorldEvent(kind,1,2,true);
}
function updateCityOutbreak(){
 const city=cities[activeCity],health=GenesisWorldEvents.ensureCity(city);
 if(worldEvents.active&&health.response==='care'&&health.fundedUntil<=time){
  const cost=Math.max(1,Math.ceil(npcs.length/50)),recipient=npcs.find(n=>n.age>=18&&!GenesisWorldEvents.ill(n,time)&&n.shop&&shops[n.shop]?.type==='clinic')||npcs.find(n=>n.age>=18&&!GenesisWorldEvents.ill(n,time));
  if(recipient&&treasury>=cost){treasury-=cost;recipient.money+=cost;health.spent+=cost;health.fundedUntil=time+24}
 }
 GenesisWorldEvents.tickCity(worldEvents,city,npcs,time,eventNoise);
}
function residentWorkPaused(n){
 if(GenesisWorldEvents.ill(n,time))return true;
 return !!worldEvents.active&&GenesisWorldEvents.effectiveResponse(cities[n.city||'capital'],time)==='distance'&&(n.id+time)%5===0;
}

function recordMajorEvent(kind,key,cityId,summary,point=null,minute=minutes()){
 if(!chronicle)return false;
 return GenesisChronicle.append(chronicle,{kind,key,cityId,cityName:cityId?cities[cityId]?.name||cityId:'全世界',summary,minute,x:point?.x??null,y:point?.y??null});
}
function observeChronicleEvent(){
 const e=worldEvents.active,key=e?e.id+':'+e.phase:'';if(key===chronicleEventPhase)return;chronicleEventPhase=key;if(!e)return;
 const name=GenesisWorldEvents.kinds[e.kind].name;
 recordMajorEvent(e.phase==='outbreak'?'outbreak':'recovery',key,null,e.phase==='outbreak'?name+'爆發，已出現 '+e.cases+' 例；各城開始應對供應與健康影響。':name+'進入復原期，居民繼續休養，物價與供應逐步恢復。');
}
function initializeChronicle(saved=null,legacy=false){
 chronicle=saved||GenesisChronicle.create(minutes());chronicleEventPhase=worldEvents.active?worldEvents.active.id+':'+worldEvents.active.phase:'';
 if(saved)return;
 if(!legacy){recordMajorEvent('world','world-start',null,'新世界開始，居民依地形與資源建立生活。');recordMajorEvent('city-founded','city:capital','capital',cities.capital.name+'建立，首批居民開始生活。',cities.capital);return}
 for(const c of Object.values(cities))recordMajorEvent('city-known','city:'+c.id,c.id,'讀入已存在的'+c.name+'；舊存檔未保存建城時間。',c,null);
 const retained=[];for(const h of worldEvents.history){const name=GenesisWorldEvents.kinds[h.kind].name;retained.push({kind:'outbreak',key:h.id+':outbreak',minute:480+h.start*10,summary:name+'爆發（由舊檔保留紀錄還原）。'},{kind:'event-ended',key:h.id+':ended',minute:480+h.ended*10,summary:name+'結束，累計 '+h.cases+' 例（舊檔紀錄）。'})}
 if(worldEvents.active){const e=worldEvents.active,name=GenesisWorldEvents.kinds[e.kind].name;retained.push({kind:'outbreak',key:e.id+':outbreak',minute:480+e.start*10,summary:name+'爆發（由舊檔保留事件還原）。'});if(e.phase==='recovery')retained.push({kind:'recovery',key:e.id+':recovery',minute:null,summary:name+'目前處於復原期；舊檔未保存進入復原的時間。'})}
 retained.sort((a,b)=>(a.minute??-1)-(b.minute??-1));for(const e of retained)recordMajorEvent(e.kind,e.key,null,e.summary,null,e.minute);
}
