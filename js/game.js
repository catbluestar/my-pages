'use strict';
const GENESIS_VERSION='0.31.1';
const assets=GenesisAssets.create(GENESIS_ASSETS, Image), motion=GenesisMotion.create({project:residentEntranceProjection,intent:residentEntranceIntent}), indoorMotion=GenesisMotion.create(), clockScheduler=GenesisClock.create(), art=GenesisArt.create(),sound=GenesisAudio.create(window,localStorage);

const $=id=>document.getElementById(id), canvas=$('map'),ctx=canvas.getContext('2d'),S=24;

let census={births:0,arrivals:0,departures:0,retired:0,treatments:0,lessons:0},branchKey='',branchListSignature='',lastExpansion=-144;
let room=null,transitioning=false,transitionToken=0,roomMessage='',shopSignature='',worldTransition=null;
let godCamera=null, moveSelection=null;
let W=40,H=24,seed=1,cam={x:20,y:12,z:1},cache={},flows=new Map(),nextShop=1;
const saveStore=GenesisStorage.create(window.indexedDB,localStorage);let saving=false,lastAutoSave=performance.now();
const goalSignatures=new WeakMap(), npcIndex=new Map();
const worldIndex=GenesisWorldIndex.create(),playerInput=GenesisInput.create();let worldIndexDirty=true,worldRevision=0,simulationMode='auto',currentCityTier='near',routinePlanning=true;const simulationStats={near:0,far:0,plans:0};
const nearestShopLists=new Map();
const chunkWorld=GenesisChunks.create();let cities={},activeCity='capital',selectedCity='capital',nextCity=1,caravans=[],lastFounded=-2016;
let travelIntents=new WeakMap(),terrainRevision=0,minuteDriven=false;
let minutePart=0,terrainVersion=5,zoneOverlay=false,zoneBrush='',policy={tax:'normal',services:'normal'},budgetReport={tax:0,spent:0};
let world,npcs,player,food,wood,time,price,logs,mode='god',tool='inspect',speed=1,paused=false,selected=null,weather='clear',ore=0,shops={},openShop=null,fiber=0,treasury=2000,nextId=1,jumping=false,cancelJump=false;

let weatherOverride=null;
let worldEvents=GenesisWorldEvents.create(false);
let chronicle=null,chronicleEventPhase='';
let forestry=GenesisForestry.create(),forestryNextCheck=Infinity,forestryRevision=0;
const forestryQueues=new Map();

const blocked=['water','tree','pasture','warehouse','house','rock','fence','wall','hall','building-part',...Object.keys(shopDefs)];
const blockedTypes=new Set(blocked);
const isShop=t=>Object.prototype.hasOwnProperty.call(shopDefs,t);
const moves=[[1,0],[-1,0],[0,1],[0,-1]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const minutes=()=>480+time*10+minutePart, hour=()=>Math.floor(minutes()%1440/60), day=()=>Math.floor(minutes()/1440)+1;
const phase=()=>hour()<5||hour()>=20?'夜晚':hour()<7?'黎明':hour()>=17?'黃昏':'白天';
const businessHours=()=>hour()>=7&&hour()<20;
const stamp=()=>String(hour()).padStart(2,'0')+':'+String(minutes()%60).padStart(2,'0');
const at=(x,y)=>chunkWorld.get(x,y)||world[y*W+x], inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H, walk=(x,y)=>{if(!inside(x,y))return false;const tile=at(x,y);return !blockedTypes.has(tile.type)&&!tile.urbanObstacle};

function note(t){logs.unshift(t);logs=logs.slice(0,18)}
function invalidate(blockingChanged=true){if(!GenesisStream.is(world))invalidateRenderTerrain();worldIndexDirty=true;worldRevision++;cache={};if(blockingChanged){flows.clear();terrainRevision++}}

const sameHome=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;

function chooseWorldSeed(requested){
 if(Number.isSafeInteger(requested)&&requested>0&&requested<=2147483647)return requested;
 let previous=0;try{previous=Number(localStorage.getItem('genesis-last-world-seed'))||0}catch{}
 const next=GenesisWorld.newSeed(window.crypto,previous);
 try{localStorage.setItem('genesis-last-world-seed',String(next))}catch{}
 return next;
}

// Fresh games use generator5; explicit versions1–4 reproduce legacy starter worlds.
function init(options={}){resetSaveContext();resetTerrainHistory();resetOfflineState();art.reset();playerInput.clear();commissionMenuSignature='';for(const id of ['lifeMessage','civilizationMessage','jumpNotice','redistributeInfo','shopMessage'])$(id).textContent='';simulationMode='auto';currentCityTier='near';routinePlanning=true;nearestShopLists.clear();worldIndexDirty=true;worldRevision++;cities={capital:GenesisCivilization.city('capital','翠河城',24,12)};weatherOverride=null;shopSiteFailures.clear();activeCity='capital';selectedCity='capital';nextCity=1;caravans=[];lastFounded=-2016;chunkWorld.chunks.clear();travelIntents=new WeakMap();minutePart=0;terrainVersion=Number.isInteger(options.terrainVersion)&&options.terrainVersion>=1&&options.terrainVersion<=5?options.terrainVersion:5;policy={tax:'normal',services:'normal'};budgetReport={tax:0,spent:0};zoneBrush='';clockScheduler.reset();motion.reset();indoorMotion.reset();clearRoom();census={births:0,arrivals:0,departures:0,retired:0,treatments:0,lessons:0};lastExpansion=-144;branchKey='';branchListSignature='';W=64;H=32;seed=chooseWorldSeed(options.seed);const opening=terrainVersion>=5?GenesisWorld.start(seed,W,H):null;if(opening){Object.assign(cities.capital,opening.city);cities.capital.origin=opening.origin}territoryOwner=null;cam=opening?{...opening.city,z:.85}:{x:20,y:12,z:1};godCamera=null;moveSelection=null;nextShop=1;invalidate();world=[];npcs=[];npcIndex.clear();food=80;wood=30;time=0;price=5;logs=[];weather='clear';ore=0;fiber=0;treasury=2000;nextId=1;shops={};openShop=null;selected=null;$('inspect').textContent='點擊居民查看狀態';mode='god';tool='inspect';villageProfiles.clear();paused=false;speed=1;$('pause').textContent='暫停';document.querySelectorAll('[data-speed]').forEach(b=>{const active=b.dataset.speed==='1';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});player={x:opening?.player.x??21,y:opening?.player.y??12,food:0,wood:0,gold:10,bread:0,hoe:false,axe:false,coat:false,fiber:0,ore:0,hunger:20,energy:100,knowledge:0,health:100};if(opening){world=opening.world;chunkWorld.rebuild(world,W,H)}else{for(let y=0;y<H;y++)for(let x=0;x<W;x++)world.push(generateTile(x,y));chunkWorld.rebuild(world,W,H);for(let y=10;y<=14;y++)for(let x=31;x<=33;x++)if(y!==12&&(x+y)%2===0)at(x,y).type='rock';for(let x=19;x<25;x++)for(let y=7;y<10;y++)Object.assign(at(x,y),{type:'farm',growth:Math.random()*100});for(let x=16;x<=30;x++)at(x,16).type='road';for(let y=13;y<16;y++)at(16,y).type='road';for(let x=17;x<30;x+=4){placeBuilding(x,15,'capital','house',1);at(x,15).plannedSize=2}}invalidate();for(const point of opening?.spawnPoints??Array.from({length:12},(_,i)=>({x:16+i,y:12})))spawn(point.x,point.y);for(const n of npcs)n.city='capital';for(const h of [...homeList(),...targets('farm')])at(h.x,h.y).city='capital';syncCity();note(opening?'新世界：'+opening.origin.label+'｜種子 '+seed:'文明開始發展');initializeAgriculture(true);initializeLogistics();initializeCommerce();initializeLife();initializeGovernance(true);initializeWorldEvents(null,true);initializeGrowthPlanning();initializeForestry();initializeUrbanTowns(false);initializeChronicle();updateWeather();resetAnimalRuntime();controls()}

const isRoad = type => type === 'road' || type === 'bridge';
const occupiedAt = (x,y) => (player.x === x && player.y === y) || npcs.some(n => n.x === x && n.y === y);

// A lot fronts a street along its south or west edge. A short, straight
// extension can link that edge to an existing street.

let jumpPan=null, suppressMapClick=false;

function startGame(){
 assets.preload();init();let lastUI=0,lastDraw=-Infinity,lastClock='',drawCamera={};
 function loop(){
  if(!jumping)updateSimulationFocus();const now=performance.now();sound.update({now,weather,hour:hour(),indoor:!!room,hidden:document.hidden,jumping,paused});
  const heldAction=playerInput.next(now,playerInputEnabled(),preservePlayerInput(),playerMoveDuration());if(heldAction)act(heldAction);
  if(now-lastAutoSave>=60000&&$('autoSave').checked&&!terrainEditor.stroke&&!jumping&&!transitioning&&!document.hidden){lastAutoSave=now;saveCurrent(true)}
  if(clockScheduler.ready(now,speed,!paused&&!jumping&&!document.hidden&&!simulationBusy))advanceMinuteAsync().catch(e=>{paused=true;note('世界更新中止：'+e.message)});
  const clockText='第 '+day()+' 天　'+stamp()+'　'+phase();if(clockText!==lastClock){$('clock').textContent=clockText;lastClock=clockText}
  const moved=cam.x!==drawCamera.x||cam.y!==drawCamera.y||cam.z!==drawCamera.z;
  if(now-lastDraw>=1000/30&&(!jumping||moved||now-lastDraw>=120)){if(jumping)updateSimulationFocus();draw();lastDraw=now;drawCamera={x:cam.x,y:cam.y,z:cam.z}}
  if(miniMapWork&&!document.hidden&&!jumping)drawMini();
  if(now-lastUI>(jumping?300:200)){if(!jumping)refresh();else if(managementVisible('panel-cities'))renderChronicle();lastUI=now}
  requestAnimationFrame(loop);
 }
 loop();
}

// All domain functions are loaded by the existing script order.
setupGameControls();
