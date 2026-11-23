'use strict';
const assets=GenesisAssets.create(GENESIS_ASSETS, Image), motion=GenesisMotion.create(), indoorMotion=GenesisMotion.create(), clockScheduler=GenesisClock.create(), art=GenesisArt.create();
function sprite(entity, x, y, size, moving, direction) {
  if(!entity)return false;
  const person=entity===room?player:entity;
  const portrait=GenesisArt.portrait(person,coldWeather(),person===player);
  const action=art.action(person,moving)||(!moving&&person!==player?residentArtAction(person):null);
  direction=room&&action?(person===player?'up':'down'):GenesisArt.facing(person,action?.target,direction);
  const body=action&&GenesisArt.workBody(portrait,action.kind);
  const candidates=[body,portrait,...GenesisVillage.appearance(person,person===player,person.coat&&coldWeather())].filter(Boolean);
  for(const id of candidates){
    const d=GENESIS_ASSETS.characters[id];if(!d?.enabled)continue;
    const column=moving||id===body?d.walkFrames[art.frame(d.fps,d.walkFrames.length,(person.id||0)*47)]:d.idleFrame;
    const pixelScale=size/(d.referenceHeight||d.frameHeight);
    if(assets.frame(ctx,'characters',id,column,d.directions[direction]??0,x+size/2,y+size,d.frameWidth*pixelScale,d.frameHeight*pixelScale)){
      if(action)drawActionArt(action,id===body,direction,x,y,size);
      return true;
    }
  }
  return false;
}
const $=id=>document.getElementById(id), canvas=$('map'),ctx=canvas.getContext('2d'),S=24;
ctx.imageSmoothingEnabled=false;
let census={births:0,arrivals:0,departures:0,retired:0,treatments:0,lessons:0},branchKey='',branchListSignature='',lastExpansion=-144;
let room=null,transitioning=false,transitionToken=0,roomMessage='',shopSignature='';
let godCamera=null, moveSelection=null;
let W=40,H=24,seed=1,cam={x:20,y:12,z:1},cache={},flows=new Map(),nextShop=1;
const saveStore=GenesisStorage.create(window.indexedDB,localStorage);let saving=false,lastAutoSave=performance.now();
const goalSignatures=new WeakMap(), npcIndex=new Map();
const worldIndex=GenesisWorldIndex.create(),playerInput=GenesisInput.create();let worldIndexDirty=true,worldRevision=0,simulationMode='auto',currentCityTier='near',routinePlanning=true;const simulationStats={near:0,far:0,plans:0};
const nearestShopLists=new Map();
const chunkWorld=GenesisChunks.create();let cities={},activeCity='capital',selectedCity='capital',nextCity=1,caravans=[],lastFounded=-2016;
let travelIntents=new WeakMap(),terrainRevision=0,minuteDriven=false;
let minutePart=0,terrainVersion=4,zoneOverlay=false,zoneBrush='',policy={tax:'normal',services:'normal'},budgetReport={tax:0,spent:0};
let world,npcs,player,food,wood,time,price,logs,mode='god',tool='inspect',speed=1,paused=false,selected=null,weather='clear',ore=0,shops={},openShop=null,fiber=0,treasury=2000,nextId=1,jumping=false,cancelJump=false;
const names=['艾倫','米雅','諾亞','露娜','芬恩','莉亞'], jobs=['農夫','伐木工','採集者','礦工'];
const weatherNames={clear:'晴天',cloud:'陰天',rain:'下雨',storm:'雷陣雨',snow:'下雪',drought:'乾旱'};
const seasonNames=['春季','夏季','秋季','冬季'];
let weatherOverride=null;
const growthRate={clear:3,cloud:2.5,rain:5,storm:4,snow:.6,drought:.25};
const shopDefs={
bakery:{name:'麵包店',goods:[{key:'bread',name:'麵包',cost:4}],cost:20,pop:8,delay:30,job:'麵包師',color:'#af6546'},
smith:{name:'鐵匠鋪',goods:[{key:'hoe',name:'農用鋤頭',cost:18},{key:'axe',name:'採集斧',cost:22}],cost:40,pop:10,delay:90,job:'鐵匠',color:'#535c65'},
market:{name:'市集',goods:[{key:'food',name:'糧食',cost:3},{key:'wood',name:'木材',cost:3},{key:'fiber',name:'纖維',cost:4},{key:'feed',name:'飼料',cost:2}],cost:45,pop:15,delay:144,job:'商人',color:'#60805d'},
tailor:{name:'裁縫店',goods:[{key:'coat',name:'保暖外套',cost:16}],cost:50,pop:18,delay:288,job:'裁縫師',color:'#966a8a'},
inn:{name:'旅館',goods:[{key:'rest',name:'住宿休息',cost:12}],cost:65,pop:21,delay:432,job:'旅店主人',color:'#b18b4f'},
library:{name:'圖書館',goods:[{key:'study',name:'閱讀學習',cost:0}],cost:75,pop:24,delay:576,job:'管理員',color:'#697d9d'},school:{name:'學校',goods:[{key:'lesson',name:'課程學習',cost:0}],cost:55,pop:22,delay:432,job:'教師',color:'#977f52'},clinic:{name:'診所',goods:[{key:'care',name:'健康照護',cost:5}],cost:60,pop:28,delay:576,job:'醫師',color:'#638f85'}};
const kind=id=>shops[id]?.type||id,def=id=>shopDefs[kind(id)],ofType=t=>Object.keys(shops).filter(id=>kind(id)===t);
const blocked=['water','tree','pasture','house','rock','fence','wall','hall','building-part',...Object.keys(shopDefs)];
const isShop=t=>Object.prototype.hasOwnProperty.call(shopDefs,t);
const moves=[[1,0],[-1,0],[0,1],[0,-1]];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const minutes=()=>480+time*10+minutePart, hour=()=>Math.floor(minutes()%1440/60), day=()=>Math.floor(minutes()/1440)+1;
const phase=()=>hour()<5||hour()>=20?'夜晚':hour()<7?'黎明':hour()>=17?'黃昏':'白天';
const businessHours=()=>hour()>=7&&hour()<20;
const stamp=()=>String(hour()).padStart(2,'0')+':'+String(minutes()%60).padStart(2,'0');
const at=(x,y)=>chunkWorld.get(x,y)||world[y*W+x], inside=(x,y)=>x>=0&&y>=0&&x<W&&y<H, walk=(x,y)=>inside(x,y)&&!blocked.includes(at(x,y).type);
function climateAt(gameMinutes,worldSeed) {
  const date=Math.floor(gameMinutes/1440);
  const season=Math.floor(date/30)%4;
  const localHour=Math.floor(gameMinutes%1440/60);
  const sample=GenesisWorld.noise(worldSeed,date,410);
  const drySpell=GenesisWorld.noise(worldSeed,Math.floor(date/5),411);
  let type='clear';
  if(season===1&&drySpell<.3)type='drought';
  else if(season===1&&localHour>=14&&localHour<17&&sample<.65)type='storm';
  else if(season===3&&sample<.5)type='snow';
  else if(season!==3&&sample<.24)type='rain';
  else if(sample<.62)type='cloud';
  return {season,type};
}

function updateWeather() {
  if(weatherOverride&&minutes()>=weatherOverride.until)weatherOverride=null;
  weather=weatherOverride?.type||climateAt(minutes(),seed).type;
}

function coldWeather() {
  return weather==='snow'||Math.floor(minutes()/43200)%4===3;
}

function updateWaterSupplies() {
  const dailyChange=weather==='drought'?-27:weather==='rain'||weather==='storm'?30:coldWeather()?5:9;
  for(const city of Object.values(cities))city.waterSupply=clamp((city.waterSupply??100)+dailyChange/144,0,100);
}

function refreshWeatherStatus() {
  const season=seasonNames[Math.floor(minutes()/43200)%4];
  const end=weatherOverride?.until;
  const summary=season+'｜'+weatherNames[weather]+(end
    ?'・手動至第 '+(Math.floor(end/1440)+1)+' 天 '+String(Math.floor(end%1440/60)).padStart(2,'0')+':'+String(end%60).padStart(2,'0')
    :'・自動');
  const status=$('weatherStatus');
  if(status.textContent!==summary)status.textContent=summary;
}

function addWeatherControls() {
  const group=document.createElement('div');
  group.className='weather-controls';
  const select=document.createElement('select');
  select.setAttribute('aria-label','選擇天氣');
  for(const [value,name] of [['auto','自動'],...Object.entries(weatherNames)]){
    const option=document.createElement('option');
    option.value=value;
    option.textContent=name;
    select.append(option);
  }
  select.value=weatherOverride?.type||'auto';
  const hours=document.createElement('input');
  hours.type='number';hours.min=1;hours.max=2160;hours.step=1;hours.value=24;
  hours.setAttribute('aria-label','天氣持續遊戲小時');
  const label=document.createElement('label');
  label.append(hours,' 遊戲小時');
  const apply=document.createElement('button');
  apply.textContent='套用天氣';
  apply.onclick=()=>{
    const duration=Number(hours.value);
    if(select.value!=='auto'&&(!Object.hasOwn(weatherNames,select.value)||!Number.isInteger(duration)||duration<1||duration>2160)){
      $('hint').textContent='請輸入 1–2160 個遊戲小時。';
      return;
    }
    weatherOverride=select.value==='auto'?null:{type:select.value,until:minutes()+duration*60};
    updateWeather();
    refreshWeatherStatus();
    note(weatherOverride?'指定天氣：'+weatherNames[weather]+'（'+duration+' 小時）':'恢復自動天氣');
  };
  group.append(select,label,apply);
  $('tools').append(group);
}

function note(t){logs.unshift(t);logs=logs.slice(0,18)}
function invalidate(blockingChanged=true){invalidateRenderTerrain();worldIndexDirty=true;worldRevision++;cache={};if(blockingChanged){flows.clear();terrainRevision++}}
function homeList(){return targets('house')}
function homeCap(h){return [4,6,8][clamp((at(h.x,h.y).level||1)-1,0,2)]+(cities[cityAt(h.x,h.y)]?.research.unlocked.includes('housing')?2:0)}
function housingCapacity(){return homeList().reduce((n,h)=>n+homeCap(h),0)}
const sameHome=(a,b)=>a&&b&&a.x===b.x&&a.y===b.y;
function chooseHome(parents=[]){let h=homeList(),count=new Map();for(const n of npcs)if(n.home){let k=n.home.y*W+n.home.x;count.set(k,(count.get(k)||0)+1)}let parent=npcs.find(n=>parents.includes(n.id)&&n.home&&at(n.home.x,n.home.y)?.type==='house');if(parent&&(count.get(parent.home.y*W+parent.home.x)||0)<homeCap(parent.home))return {...parent.home};return h.filter(p=>(count.get(p.y*W+p.x)||0)<homeCap(p)).sort((a,b)=>(count.get(a.y*W+a.x)||0)-(count.get(b.y*W+b.x)||0))[0]||null}
function spawn(x,y,child=false,parents=[]){if(!walk(x,y))return;let id=nextId++,baseJob=jobs[(id-1)%jobs.length],money=child?0:Math.min(10,treasury);treasury-=money;let age=child?0:18+Math.floor(Math.random()*24),home=chooseHome(parents);npcs.push({id,x,y,city:activeCity,name:names[(id-1)%names.length]+id,job:child?'孩童':baseJob,baseJob,hunger:Math.random()*30,energy:90,money,action:'探索',home,age,born:time,ageTick:time,lifespan:78+id%13,parents,health:100,hoe:false,axe:false,coat:false,shop:null,learn:0,friend:null,affinity:0,lastLesson:-144,lastCare:-144});GenesisVillage.ensure(npcs[npcs.length-1],seed);npcIndex.set(id,npcs[npcs.length-1]);delete cache[activeCity+':reachable'];if(time>0){if(child)census.births++;else census.arrivals++}}
function retire(n){if(n.shop&&shops[n.shop])shops[n.shop].owner=null;n.shop=null;n.job='退休居民';census.retired++}
function lifeCycle(){if(time%144!==0)return;for(const n of npcs){if(time-(n.ageTick??n.born)>=432){n.age++;n.ageTick=time;if(n.age===18){n.job=n.baseJob;note(n.name+' 成年，開始工作')}if(n.age===65)retire(n)}if(n.age>=n.lifespan||n.health<=0){if(n.shop&&shops[n.shop])shops[n.shop].owner=null;census.departures++;if((n.city||'capital')==='capital')treasury+=n.money;else if(cities[n.city])cities[n.city].treasury+=n.money;n.departed=true;if(selected===n)selected=null;note(n.name+' 已離世')}}npcs=npcs.filter(n=>!n.departed);npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);let byHome=new Map();for(const n of npcs){let k=n.home?n.home.y*W+n.home.x:-1;if(k<0)continue;if(!byHome.has(k))byHome.set(k,[]);byHome.get(k).push(n)}for(const group of byHome.values())for(let i=0;i<group.length;i++){let n=group[i],other=group[(i+1)%group.length];if(other!==n){if(n.friend===other.id)n.affinity=Math.min(100,n.affinity+5);else{n.friend=other.id;n.affinity=10}}}}

function init(){art.reset();playerInput.clear();commissionMenuSignature='';for(const id of ['lifeMessage','civilizationMessage','jumpNotice','redistributeInfo','shopMessage'])$(id).textContent='';simulationMode='auto';currentCityTier='near';routinePlanning=true;nearestShopLists.clear();worldIndexDirty=true;worldRevision++;cities={capital:GenesisCivilization.city('capital','翠河城',24,12)};weatherOverride=null;shopSiteFailures.clear();activeCity='capital';selectedCity='capital';nextCity=1;caravans=[];lastFounded=-2016;chunkWorld.chunks.clear();travelIntents=new WeakMap();minutePart=0;terrainVersion=4;policy={tax:'normal',services:'normal'};budgetReport={tax:0,spent:0};zoneBrush='';clockScheduler.reset();motion.reset();indoorMotion.reset();clearRoom();census={births:0,arrivals:0,departures:0,retired:0,treatments:0,lessons:0};lastExpansion=-144;branchKey='';branchListSignature='';W=64;H=32;seed=Math.floor(Math.random()*2147483647);cam={x:20,y:12,z:1};godCamera=null;moveSelection=null;nextShop=1;invalidate();world=[];npcs=[];npcIndex.clear();food=80;wood=30;time=0;price=5;logs=[];weather='clear';ore=0;fiber=0;treasury=2000;nextId=1;shops={};openShop=null;selected=null;$('inspect').textContent='點擊居民查看狀態';mode='god';tool='inspect';villageProfiles.clear();paused=false;speed=1;$('pause').textContent='暫停';document.querySelectorAll('[data-speed]').forEach(b=>{const active=b.dataset.speed==='1';b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active))});player={x:21,y:12,food:0,wood:0,gold:10,bread:0,hoe:false,axe:false,coat:false,fiber:0,ore:0,hunger:20,energy:100,knowledge:0,health:100};for(let y=0;y<H;y++)for(let x=0;x<W;x++)world.push(generateTile(x,y));chunkWorld.rebuild(world,W,H);for(let y=10;y<=14;y++)for(let x=31;x<=33;x++)if(y!==12&&(x+y)%2===0)at(x,y).type='rock';for(let x=19;x<25;x++)for(let y=7;y<10;y++)Object.assign(at(x,y),{type:'farm',growth:Math.random()*100});for(let x=16;x<=30;x++)at(x,16).type='road';for(let y=13;y<16;y++)at(16,y).type='road';for(let x=17;x<30;x+=4){placeBuilding(x,15,'capital','house',1);at(x,15).plannedSize=2}invalidate();for(let i=0;i<12;i++)spawn(16+i,12);for(const n of npcs)n.city='capital';for(const h of [...homeList(),...targets('farm')])at(h.x,h.y).city='capital';syncCity();note('文明開始發展');initializeAgriculture(true);updateWeather();controls()}
function legacyTile(x,y){let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=Math.imul(n^(n>>>13),1274126177);let shade=((n^(n>>>16))>>>0)/4294967296,d=Math.abs(x-11-Math.sin(y*.32)*2),forest=x<7||x>32||y<4||y>20,type=d<1.5?'water':d<2.5?'sand':forest&&shade<.24?'tree':forest&&shade>.965?'rock':'grass';if(y===12||x>=40&&y%16===12||y>=24&&x%16===8)type=type==='water'?'bridge':'road';return {type,growth:0,shade,stock:24}}
function generateTile(x,y){return terrainVersion===1?legacyTile(x,y):GenesisWorld.tile(seed,x,y,terrainVersion)}
function expandWorld(direction=W<=H*1.7?'east':'south',accept=()=>true) {
  const old=world, width=W, height=H;
  if(direction==='east')W+=32;
  else H+=32;
  world=[];
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)
    world.push(x<width&&y<height?old[y*width+x]:generateTile(x,y));
  chunkWorld.rebuild(world,W,H);
  let result;
  try{
    result=accept({width,height});
  }finally{
    if(!result){
      W=width;H=height;world=old;
      chunkWorld.rebuild(world,W,H);
      territoryOwner=null;
    }
  }
  if(!result)return false;
  lastExpansion=time;
  invalidate();
  note('新區域開放：'+W+' × '+H);
  return result;
}
function reachableTiles(){
  const key=activeCity+':reachable';
  if(cache[key])return cache[key];
  const seen=new Uint8Array(W*H),queue=[];
  const add=(x,y)=>{if(walk(x,y)&&!seen[y*W+x]){seen[y*W+x]=1;queue.push({x,y})}};
  const city=cities[activeCity];
  if(city)add(city.x,city.y);
  for(const n of npcs)if((n.city||'capital')===activeCity)add(n.x,n.y);
  if(!queue.length){
    const origin=targets('road').reduce((best,p)=>!best||Math.abs(p.x-city.x)+Math.abs(p.y-city.y)<Math.abs(best.x-city.x)+Math.abs(best.y-city.y)?p:best,null);
    if(origin)add(origin.x,origin.y);
  }
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of moves){const x=queue[i].x+dx,y=queue[i].y+dy;if(walk(x,y)&&!seen[y*W+x]){seen[y*W+x]=1;queue.push({x,y})}}
  return cache[key]=seen;
}
function around(t){return moves.map(([dx,dy])=>({x:t.x+dx,y:t.y+dy})).filter(p=>walk(p.x,p.y))}
function approach(n,t){if(!t)return false;if(adjacent(n,t))return true;path(n,around(t));return false}
function wage(n,v){const amount=Math.min(treasury,v);treasury-=amount;n.money+=amount}
function stock(k,delta=0){if(k==='feed'){const a=GenesisAgriculture.ensureCity(cities[activeCity]);a.feed+=delta;return a.feed}if(k==='food'){food+=delta;return food}if(k==='wood'){wood+=delta;return wood}if(k==='ore'){ore+=delta;return ore}if(k==='fiber'){fiber+=delta;return fiber}return 0}
function itemPrice(type,key){let d=def(type).goods.find(g=>g.key===key),base=key==='food'?(cities[shops[type]?.city]?.price||price):key==='bread'?clamp((cities[shops[type]?.city]?.price||price)+2,3,12):d.cost;return Math.round(base*(shops[type]?.priceFactor||1))}
function shopOpen(type){return businessHours()||kind(type)==='inn'&&(hour()>=5||hour()<2)}
function buy(n,type,key){const sh=shops[type],cost=itemPrice(type,key),bal=n===player?'gold':'money';if(!sh||!shopOpen(type)||(sh.stock[key]||0)<=0||n[bal]<cost||(['hoe','axe','coat'].includes(key)&&n[key]))return false;n[bal]-=cost;sh.cash+=cost;sh.stock[key]--;sh.sales++;if(key==='rest')n.energy=100;else if(key==='study'||key==='lesson'){if(n===player)n.knowledge++;else {n.learn++;n.lastLesson=time}census.lessons++}else if(key==='care'){delete n.sickUntil;n.health=Math.min(100,(n.health??100)+35);n.lastCare=time;census.treatments++}else if(['hoe','axe','coat'].includes(key))n[key]=true;else n[key]=(n[key]||0)+1;return true}
const isRoad = type => type === 'road' || type === 'bridge';
const occupiedAt = (x,y) => (player.x === x && player.y === y) || npcs.some(n => n.x === x && n.y === y);

function buildingCells(x,y,size) {
  const cells=[];
  for(let b=y-size+1;b<=y;b++)for(let a=x;a<x+size;a++)cells.push({x:a,y:b});
  return cells;
}

function housingReservation(x,y,ignore) {
  for(let b=y;b<=y+1;b++)for(let a=x-1;a<=x;a++){
    if(!inside(a,b)||sameHome(ignore,{x:a,y:b}))continue;
    const tile=at(a,b);
    if(tile.type==='house'&&tile.plannedSize===2)return true;
  }
  return false;
}

function nextToHousing(x,y) {
  return housingReservation(x,y) || moves.some(([dx,dy])=> {
    const a=x+dx,b=y+dy;
    return inside(a,b) && (housingReservation(a,b)||['house','building-part'].includes(at(a,b).type));
  });
}

// A lot fronts a street along its south or west edge. A short, straight
// extension can link that edge to an existing street.
function housingStreet(x,y,occupied,allowWoodland=false) {
  const limit=allowWoodland?7:4;
  for(const [dx,dy] of [[0,1],[-1,0]]){
    const extension=[];
    for(let i=1;i<=limit;i++){
      const a=x+dx*i,b=y+dy*i;
      if(!inside(a,b))break;
      const tile=at(a,b);
      if(isRoad(tile.type)&&reachableTiles()[b*W+a])return extension;
      if(i===limit||cityAt(a,b)!==activeCity||tile.type!=='grass'&&!(allowWoodland&&tile.type==='tree')||tile.streetLamp||
         (tile.zone&&tile.zone!=='auto')||occupied.has(b*W+a)||housingReservation(a,b))break;
      extension.push({x:a,y:b});
    }
  }
  return null;
}

function residentialLot(x,y,size,city,occupied,clearTrees=false) {
  return canPlaceBuilding(x,y,size,'house',city,occupied,null,clearTrees)&&
    buildingCells(x,y,size).every(p=>!nextToHousing(p.x,p.y));
}

function canPlaceBuilding(x,y,size,type,city,occupied,clearedFarm,clearTrees=false) {
  return buildingCells(x,y,size).every(({x:a,y:b}) => {
    if (!inside(a,b)||(city!=null&&cityAt(a,b)!==city)) return false;
    const t=at(a,b);
    if (a===x&&b===y&&type==='house'&&t.type==='house') return true;
    if (t.type==='building-part'&&t.anchorX===x&&t.anchorY===y) return true;
    return !housingReservation(a,b,{x,y})&&!pastureReservation(a,b)&&!occupied.has(b*W+a)&&(t.type==='grass'||clearTrees&&t.type==='tree'||t.type==='farm'&&sameHome(clearedFarm,{x:a,y:b}))&&!t.streetLamp&&GenesisCity.accepts(t,type);
  });
}

function placeBuilding(x,y,city,type,size) {
  for(const cell of buildingCells(x,y,size)){
    if(cell.x===x&&cell.y===y)continue;
    Object.assign(at(cell.x,cell.y),{type:'building-part',anchorX:x,anchorY:y,growth:0,city});
  }
  Object.assign(at(x,y),{type,footprint:size,growth:0,level:type==='house'?size:1,city});
}

function occupiedCells() {
  const occupied=new Set();
  for(const n of npcIndex.values())occupied.add(n.y*W+n.x);
  occupied.add(player.y*W+player.x);
  return occupied;
}

function crossingAxis(x,y) {
  const score=(dx,dy)=>{
    if(!inside(x+dx,y+dy))return 0;
    const t=at(x+dx,y+dy);
    if(isRoad(t.type))return t.type==='bridge'&&t.bridgeAxis&&t.bridgeAxis!==(dx?'horizontal':'vertical')?0:2;
    return t.type==='water'?-1:0;
  };
  return score(0,-1)+score(0,1)>score(-1,0)+score(1,0)?'vertical':'horizontal';
}

function editMapTile(x,y,type) {
  const tile = at(x,y);
  if(type==='pasture'){withCity(cityAt(x,y),()=>buildPasture(player.livestockChoice,{x,y}));$('hint').textContent=agricultureMessage;return}
  if(tile.type==='pasture'){if(!withCity(cityAt(x,y),()=>removeEmptyPasture({x,y}))){$('hint').textContent=agricultureMessage;return}}
  if(pastureReservation(x,y)&&!['grass','sand','road','bridge','farm','lamp'].includes(type)){$('hint').textContent='這一格是牧場南側入口，請保留通行。';return}
  if (type === 'lamp') {
    if (walk(x,y) && (tile.streetLamp||!housingReservation(x,y)) && ['grass','sand','road','bridge'].includes(tile.type)) {tile.streetLamp = !tile.streetLamp;invalidate(false)}
    return;
  }
  if (isShop(tile.type) || ['building-part','hall'].includes(tile.type) || occupiedAt(x,y)) return;
  if (tile.type!=='house' && housingReservation(x,y)) {
    $('hint').textContent='此空地預留給住宅升級。可先搬遷住宅，再改用這塊地。';
    return;
  }
  const size={house:1,house2:2,house3:3}[type];
  if (size) {
    const city=cityAt(x,y);
    if (tile.type!=='grass' || !canPlaceBuilding(x,y,Math.max(2,size),'house',city,occupiedCells())) {
      $('hint').textContent = '住宅需 '+Math.max(2,size)+'×'+Math.max(2,size)+' 同城空地（含升級預留），請點左下角。';
      return;
    }
    placeBuilding(x,y,city,'house',size);
    if(size===1)at(x,y).plannedSize=2;
    $('hint').textContent = '已放置 '+size+' 級住宅（'+size+'×'+size+'）。';
  } else {
    if (['fence','wall'].includes(type) && !['grass','sand','fence','wall'].includes(tile.type)) return;
    if (tile.type === 'house') {
      if (npcs.some(n => sameHome(n.home,{x,y}))) {
        $('hint').textContent = '這棟住宅仍有居民入住。';
        return;
      }
      for (const cell of buildingCells(x,y,tile.footprint||1)) {
        if (!inside(cell.x,cell.y)) continue;
        const part=at(cell.x,cell.y);
        if(part.type==='building-part'&&part.anchorX===x&&part.anchorY===y){
          part.type='grass';
          delete part.anchorX;
          delete part.anchorY;
        }
      }
      delete tile.footprint;
      delete tile.plannedSize;
    }
    const crossing = type==='road'&&tile.type==='water' || type==='water'&&isRoad(tile.type);
    const nextType = crossing || type==='road'&&tile.type==='bridge' ? 'bridge' : type;
    const streetLamp = tile.streetLamp && ['grass','sand','road','bridge'].includes(nextType);
    const bridgeAxis = nextType==='bridge' ? tile.bridgeAxis || crossingAxis(x,y) : undefined;
    Object.assign(tile,{type:nextType,growth:0,stock:24,city:cityAt(x,y),streetLamp,bridgeAxis});
    if(nextType==='farm'){tile.cropId=player.cropChoice;tile.cropLocked=true}else{delete tile.cropId;delete tile.cropLocked}
  }
  invalidate();
}

function findConstructionSite(type,occupied,houseSize=2,allowWoodland=false) {
  const commercial=isShop(type), existing=Object.values(shops),city=cities[activeCity];
  const distance=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
  const homes=commercial?homeList():[], reachable=reachableTiles();
  let best=null;const pastureSites=[];
  for(let y=3;y<H-2;y++)for(let x=15;x<W-2;x++){
    const p={x,y},tile=at(x,y);
    const woodland=(commercial||allowWoodland)&&tile.type==='tree'&&(!tile.zone||tile.zone==='auto');
    if(cityAt(x,y)!==activeCity||(tile.type!=='grass'&&!woodland)||tile.streetLamp||occupied.has(y*W+x)||
       !GenesisCity.accepts(tile,type)||housingReservation(x,y))continue;
    let street=[];
    if(type==='house'){
      if(!residentialLot(x,y,houseSize,activeCity,occupied,allowWoodland))continue;
      street=housingStreet(x,y,occupied,allowWoodland);
      if(!street)continue;
    }else{
      if(type==='farm'&&nextToHousing(x,y)||['hall','pasture'].includes(type)&&!canPlaceBuilding(x,y,2,type,activeCity,occupied))continue;
      if(type==='pasture'?!walk(x,y+1)||!reachable[(y+1)*W+x]:!around(p).some(q=>reachable[q.y*W+q.x]))continue;
    }
    if(commercial&&existing.some(sh=>distance(p,sh)<(sh.type===type?10:5)))continue;
    if(commercial){street=serviceStreet(x,y,occupied);if(!street)continue;}
    const road=around(p).some(q=>isRoad(at(q.x,q.y).type));
    const dx=Math.abs(x-city.x);
    let score=['farm','pasture'].includes(type)?Math.abs(y-(city.y-4))+dx*.4:
      type==='house'?Math.abs(y-(city.y+3))+dx*.4+street.length*3:
      (road?0:9)+Math.min(16,homes.reduce((m,h)=>Math.min(m,distance(h,p)),30))*.5+Math.abs(y-city.y)*.15+dx*.1;
    if(preferredZone(x,y)!==GenesisCity.zoneFor(type))score+=12;
    if(commercial)score+=street.length*3;
    if(commercial&&woodland)score+=18;
    if(type==='house'&&allowWoodland){
      score+=8*[...buildingCells(x,y,houseSize),...street].filter(p=>at(p.x,p.y).type==='tree').length;
    }
    if(type==='pasture')pastureSites.push({x,y,score,street});
    else if(!best||score<best.score)best={x,y,score,street};
  }
  return type==='pasture'?pastureSites.sort((a,b)=>a.score-b.score).find(p=>pastureAccess(p.x,p.y))||null:best;
}

function paveHousingStreet(street,city) {
  for(const p of street)Object.assign(at(p.x,p.y),{type:'road',city});
}

function construct(type,cost) {
  if(wood<cost){cities[activeCity].constructionStatus='等待建材：需 '+cost+' 木材';return null;}
  const occupied=occupiedCells();
  const site=findConstructionSite(type,occupied)||(type==='house'?findConstructionSite(type,occupied,2,true):null);
  if(!site){cities[activeCity].constructionStatus='等待合適建地與連通街道';return null;}
  const {x,y,street}=site;
  const roadCost=street.length;
  if(wood<cost+roadCost){cities[activeCity].constructionStatus='等待建材：建築與支路共需 '+(cost+roadCost)+' 木材';return null;}
  wood-=cost+roadCost;
  if(type==='house'){
    for(const p of buildingCells(x,y,2)){
      const tile=at(p.x,p.y);
      if(tile.type==='tree')tile.type='grass';
    }
    placeBuilding(x,y,activeCity,'house',1);
    at(x,y).plannedSize=2;
    paveHousingStreet(street,activeCity);
  }else if(type==='hall')placeBuilding(x,y,activeCity,'hall',2);
  else Object.assign(at(x,y),{type,growth:0,level:1,city:activeCity,...(type==='farm'?{cropId:cropForNewField(x,y)}:{})});
  if(isShop(type))paveHousingStreet(street,activeCity);
  cities[activeCity].constructionStatus='近期工程：'+(shopDefs[type]?.name||({'house':'住宅','farm':'農田','hall':'議事廳'})[type]||type)+(roadCost?'，延伸 '+roadCost+' 格支路':'');
  invalidate(type!=='farm');
  return site;
}

function relocateBuilding(source,x,y) {
  const original=at(source.x,source.y),type=original.type,city=cityAt(source.x,source.y);
  const shop=Object.values(shops).find(s=>s.x===source.x&&s.y===source.y);
  if(type!=='house'&&type!=='farm'&&type!=='pasture'&&type!=='hall'&&!shop)return false;
  const access=type==='pasture'?withCity(city,()=>pastureAccess(x,y)):null;
  if(type==='pasture'&&(!access||(city===activeCity?wood:cities[city].wood)<pastureRoadCost(access)))return false;
  const size=original.footprint||1, occupied=occupiedCells();
  const copy={...original};
  const plannedSize=type==='house'&&(original.level||1)===1?2:0;
  if(!canPlaceBuilding(x,y,Math.max(size,plannedSize),type,city,occupied)||
     at(x,y).type!=='grass'||type==='farm'&&nextToHousing(x,y))return false;
  if(shop&&Object.values(shops).some(other=>other!==shop&&
     Math.abs(x-other.x)+Math.abs(y-other.y)<(other.type===shop.type?10:5)))return false;
  if(!around({x,y}).some(q=>q.x<x||q.y>y)&&size>1)return false;
  for(const p of buildingCells(source.x,source.y,size)){
    const tile=at(p.x,p.y);
    tile.type='grass';
    for(const k of ['anchorX','anchorY','footprint','plannedSize','level','growth','cropId','cropLocked','ranch'])delete tile[k];
  }
  if(['house','hall','pasture'].includes(type))placeBuilding(x,y,city,type,size);
  const destination=at(x,y);
  Object.assign(destination,{type,city,growth:copy.growth??0,level:copy.level||1});
  if(type==='farm'){destination.cropId=copy.cropId||'wheat';destination.cropLocked=!!copy.cropLocked}if(type==='pasture'){destination.ranch=copy.ranch;withCity(city,()=>connectPastureAccess(access))}
  if(plannedSize)destination.plannedSize=plannedSize;
  if(shop){shop.x=x;shop.y=y;branchListSignature='';}
  if(type==='house')for(const resident of npcIndex.values()){
    if(sameHome(resident.home,source))resident.home={x,y};
  }
  travelIntents=new WeakMap();
  invalidate();
  return true;
}

function moveBuildingTool(x,y) {
  if(!moveSelection){
    const tile=at(x,y);
    if(tile.type==='building-part'){x=tile.anchorX;y=tile.anchorY;}
    if(!inside(x,y))return;
    const type=at(x,y).type;
    if(!['house','farm','pasture','hall'].includes(type)&&!isShop(type)){
      $('hint').textContent='請先點選要搬遷的住宅、農田或設施。';
      return;
    }
    moveSelection={x,y};
    $('hint').textContent='已選定。請點同城空地的左下角，或再點原位置取消。';
    return;
  }
  if(sameHome(moveSelection,{x,y})){moveSelection=null;controls();return;}
  if(!relocateBuilding(moveSelection,x,y)){
    $('hint').textContent='無法搬到此處。請選同城且空間足夠的空地。';
    return;
  }
  moveSelection=null;
  $('hint').textContent='搬遷完成。可繼續選擇其他住宅、農田或設施。';
}

function improveHousing() {
  if (housingCapacity()>=npcs.length+10) return;
  if (wood>=30&&Math.floor(time/24)%2===0) {
    const occupancy=new Map(),occupied=occupiedCells(),relocationSites=new Map();
    for(const n of npcs)if(n.home){
      const k=n.home.y*W+n.home.x;
      occupancy.set(k,(occupancy.get(k)||0)+1);
    }
    for(const home of homeList()){
      const {x,y}=home,level=at(x,y).level||1;
      if(level>=3||(occupancy.get(y*W+x)||0)<homeCap(home)-1)continue;
      let target=home;
      if(!canPlaceBuilding(x,y,level+1,'house',activeCity,occupied)){
        const lot=buildingCells(x,y,level+1).filter(p=>inside(p.x,p.y));
        const farm=lot.find(p=>at(p.x,p.y).type==='farm');
        const farmSite=farm&&canPlaceBuilding(x,y,level+1,'house',activeCity,occupied,farm)
          ?findConstructionSite('farm',occupied):null;
        if(farmSite&&!lot.some(p=>sameHome(p,farmSite))&&relocateBuilding(farm,farmSite.x,farmSite.y)){
          note('居民搬遷農田，騰出住宅升級空間');
        }else{
          if(at(x,y).plannedSize)continue;
          if(!relocationSites.has(level))relocationSites.set(level,findConstructionSite('house',occupied,level+1));
          const site=relocationSites.get(level);
          if(!site||!relocateBuilding(home,site.x,site.y))continue;
          paveHousingStreet(site.street,activeCity);
          target=site;
        }
      }
      placeBuilding(target.x,target.y,activeCity,'house',level+1);
      delete at(target.x,target.y).plannedSize;
      wood-=30;
      invalidate();
      note('住宅升級至 '+(level+1)+'×'+(level+1));
      return;
    }
  }
  if(construct('house',24))note('居民合力建成新住宅');
}

function buildStreetLamp() {
  const city=cities[activeCity],cost=8,housingReserve=24,today=Math.floor(minutes()/1440);
  const wait=reason=>{city.streetLightingStatus=reason;return false};
  if(city.lastStreetLampDay===today)return wait('今日已裝設，明日續建');
  if(wood<cost+housingReserve)return wait('需 32 木材（花費 8，保留 24）');
  if(!npcs.some(n=>(n.city||'capital')===activeCity&&n.age>=18&&n.age<65))return wait('等待成年居民');
  const roads=targets('road');
  if(!roads.length)return wait('等待城市道路');
  const reachable=reachableTiles();let best=null,connected=false,nearBuilding=false;
  for(const p of roads){
    if(!reachable[p.y*W+p.x])continue;
    connected=true;
    if(at(p.x,p.y).streetLamp)continue;
    let nearbyBuildings=0,nearbyLamp=false;
    for(let dy=-4;dy<=4;dy++)for(let dx=-4+Math.abs(dy);dx<=4-Math.abs(dy);dx++){
      const x=p.x+dx,y=p.y+dy;
      if(!inside(x,y))continue;
      const tile=at(x,y);
      if(tile.streetLamp)nearbyLamp=true;
      if(Math.abs(dx)+Math.abs(dy)<=2&&cityAt(x,y)===activeCity&&
         (tile.type==='house'||tile.type==='building-part'||isShop(tile.type)))nearbyBuildings++;
    }
    if(nearbyBuildings)nearBuilding=true;
    if(!nearbyLamp&&nearbyBuildings&&(!best||nearbyBuildings>best.nearbyBuildings))best={...p,nearbyBuildings};
  }
  if(!best)return wait(!connected?'道路尚未連通居住區':!nearBuilding?'等待住宅或商鋪旁的街道':'鄰近街道已有照明，待街區擴展');
  at(best.x,best.y).streetLamp=true;ensureWorldIndex().lamp(best.x,best.y,true);wood-=cost;city.lastStreetLampDay=today;city.streetLightingStatus='今日已裝設，明日續建';
  note(city.name+' 的居民在街道裝設路燈');return true;
}

function buildTownHall() {
  if(npcs.length<50||treasury<120||targets('hall').length)return;
  if(construct('hall',80)){
    treasury-=120;
    note(cities[activeCity].name+' 建成城邦議事廳');
  }
}

function assignOwner(id) {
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

function path(n,goals){simulationStats.plans++;if(!goals.length){travelIntents.delete(n);return;}let entry=goalSignatures.get(goals),sig;if(entry&&entry.width===W)sig=entry.sig;else{sig=goals.map(t=>t.y*W+t.x).sort((a,b)=>a-b).join(',');goalSignatures.set(goals,{width:W,sig})}let d=flows.get(sig);if(d){flows.delete(sig);flows.set(sig,d)}if(!d){d=new Int32Array(W*H);d.fill(-1);let q=new Int32Array(W*H),end=0;for(const t of goals){if(!walk(t.x,t.y))continue;let k=t.y*W+t.x;if(d[k]<0){d[k]=0;q[end++]=k}}d.frontier=q;d.head=0;d.tail=end;const maxFlows=Math.max(4,Math.min(512,Math.floor(24*1024*1024/(W*H*8))));while(flows.size>=maxFlows)flows.delete(flows.keys().next().value);flows.set(sig,d)}extendField(d,n);const route=routeFromField(n,d);travelIntents.set(n,{goals,route,index:1,revision:terrainRevision});moveOnField(n,d)}
function extendField(d,n){const goal=n.y*W+n.x;if(!d.frontier||d[goal]>=0)return;while(d.head<d.tail&&d[goal]<0){const k=d.frontier[d.head++],x=k%W,y=Math.floor(k/W);for(const [dx,dy] of moves){const a=x+dx,b=y+dy,j=b*W+a;if(walk(a,b)&&d[j]<0){d[j]=d[k]+1;d.frontier[d.tail++]=j}}}if(d.head===d.tail)d.frontier=null}
function moveOnField(n,d){extendField(d,n);let best=d[n.y*W+n.x];if(best===0)return;for(const [dx,dy] of moves){let x=n.x+dx,y=n.y+dy;if(walk(x,y)&&d[y*W+x]>=0&&(best<0||d[y*W+x]<best)){n.x=x;n.y=y;return}}}
function routeFromField(n,d){const result=[];let x=n.x,y=n.y,best=d[y*W+x];if(best<0)return result;while(best>0){let next=null;for(const [dx,dy] of moves){const a=x+dx,b=y+dy;if(walk(a,b)&&d[b*W+a]>=0&&d[b*W+a]<best){next={x:a,y:b};break}}if(!next)break;result.push(next);x=next.x;y=next.y;best=d[y*W+x]}return result}
function travel(){for(const n of npcs){const intent=travelIntents.get(n);if(intent){if(intent.revision!==terrainRevision){path(n,intent.goals);continue}const next=intent.route[intent.index];if(next){if(walk(next.x,next.y)&&Math.abs(n.x-next.x)+Math.abs(n.y-next.y)===1){n.x=next.x;n.y=next.y;intent.index++}else path(n,intent.goals)}}else if(n.shop&&shops[n.shop]&&n.action.startsWith('經營')){if(!adjacent(n,shops[n.shop]))path(n,around(shops[n.shop]))}else if(n.home&&['回家休息','休息','退休生活','在住宅附近成長'].includes(n.action)){if(!adjacent(n,n.home))path(n,around(n.home))}else if((n.action==='探索'||n.action==='採集野生食材及纖維')&&Math.random()<.2){const [dx,dy]=moves[Math.floor(Math.random()*4)];if(walk(n.x+dx,n.y+dy)){n.x+=dx;n.y+=dy}}}}

function ensureWorldIndex(){if(worldIndexDirty){worldIndex.rebuild(world,W);worldIndexDirty=false}return worldIndex}
function targets(type,ready=false){const key=activeCity+':'+type;let list=cache[key];if(!list)cache[key]=list=ensureWorldIndex().positions(type,cityAt,activeCity);return ready?list.filter(t=>at(t.x,t.y).growth>=100):list}
function nearestShop(n,type,key){const city=n.city||activeCity,listKey=city+':'+type;let entry=nearestShopLists.get(listKey);if(!entry||entry.shops!==shops||entry.tick!==time){entry={shops,tick:time,ids:ofType(type).filter(id=>(shops[id].city||'capital')===city)};nearestShopLists.set(listKey,entry)}let best=null,score=Infinity;for(const id of entry.ids){const sh=shops[id];if(!shopOpen(id)||!(sh.stock[key]>0)||n.money<itemPrice(id,key))continue;const value=Math.abs(n.x-sh.x)+Math.abs(n.y-sh.y)+itemPrice(id,key)*2;if(value<score){best=id;score=value}}return best}
function nearTile(n,type,test=()=>true){let best=null;for(const [dx,dy] of [[0,0],...moves]){let x=n.x+dx,y=n.y+dy;if(inside(x,y)&&at(x,y).type===type&&cityAt(x,y)===activeCity&&test(at(x,y))&&(!best||y*W+x<best.y*W+best.x))best={x,y}}return best}
function adjacent(n,t){return Math.abs(n.x-t.x)+Math.abs(n.y-t.y)<=1}
function buildShop(type){nearestShopLists.clear();let d=shopDefs[type],p=construct(type,d.cost);if(!p)return false;let cash=Math.min(80,treasury);treasury-=cash;let id=shops[type]?type+'-'+nextShop++:type;shops[id]={type,city:activeCity,x:p.x,y:p.y,stock:Object.fromEntries(d.goods.map(g=>[g.key,0])),cash,sales:0,owner:null};note('第 '+day()+' 天 '+stamp()+'｜'+d.name+' 開幕');assignOwner(id);return true}
function logistics(){for(const sh of Object.values(shops)){if((sh.city||'capital')!==activeCity)continue;sh.materials??={};if(sh.delivery&&sh.delivery.arrives<=time){for(const [k,v] of Object.entries(sh.delivery.goods))sh.materials[k]=(sh.materials[k]||0)+v;sh.delivery=null}if(time%24!==0||sh.delivery)continue;let target={bakery:{food:12},smith:{ore:4,wood:8},market:{food:12,wood:12,fiber:8,feed:8},tailor:{fiber:12}}[sh.type];if(!target)continue;let goods={},cost=0;for(const [k,cap] of Object.entries(target)){let available=stock(k)-(k==='food'?npcs.length*2:k==='feed'?feedReserve():0),q=Math.min(Math.max(0,cap-(sh.materials[k]||0)),Math.max(0,Math.floor(available)),Math.max(0,Math.floor(sh.cash-cost)));if(q){goods[k]=q;cost+=q}}if(!cost)continue;for(const [k,v] of Object.entries(goods))stock(k,-v);sh.cash-=cost;treasury+=cost;sh.delivery={goods,arrives:time+Math.max(1,Math.ceil((Math.abs(sh.x-cities[activeCity].x)+Math.abs(sh.y-cities[activeCity].y))/(cities[activeCity]?.research.unlocked.includes('roads')?6:4)))}}}
function advanceMinute(){advanceCaravans();minutePart++;if(minutePart===10){minutePart=0;minuteDriven=true;try{step()}finally{minuteDriven=false}}else{if(weatherOverride&&minutes()>=weatherOverride.until)updateWeather();travel()}expirePlayerContract()}
function produce(id){let type=kind(id),sh=shops[id],n=npcIndex.get(sh.owner);if(!n||!adjacent(n,sh)||!shopOpen(id)||time%4!==0)return;
function make(key,inputs,qty,cap){if((sh.stock[key]||0)>=cap)return;let cost=Object.values(inputs).reduce((a,b)=>a+b,0);if(Object.entries(inputs).some(([k,v])=>(sh.materials?.[k]||0)<v))return;for(let [k,v] of Object.entries(inputs))sh.materials[k]-=v;sh.stock[key]=Math.min(cap,(sh.stock[key]||0)+qty)}
if(type==='bakery'&&food>npcs.length*2)make('bread',{food:2},3,30);
if(type==='smith'){make('hoe',{ore:1,wood:2},1,6);make('axe',{ore:1,wood:2},1,6)}
if(type==='market'){make('food',{food:3},3,24);make('wood',{wood:3},3,24);make('fiber',{fiber:2},2,16);make('feed',{feed:2},2,16)}
if(type==='tailor')make('coat',{fiber:3},1,8);
if(type==='inn')sh.stock.rest=4;if(sh.cash>0){if(type==='library')sh.stock.study=8;if(type==='school')sh.stock.lesson=12;if(type==='clinic')sh.stock.care=12}
if(time%12===0&&sh.cash>10){sh.cash-=2;n.money+=2}}
function stage(){return npcs.length>=250?'區域都會':npcs.length>=100?'成熟城鎮':npcs.length>=50?'商業城鎮':shops.library?'繁榮村鎮':shops.smith?'商業村落':shops.bakery?'發展中村落':'初始聚落'}
const shopRatios={bakery:60,smith:110,market:100,tailor:140,inn:140,library:180,school:90,clinic:100};
const shopSiteFailures=new Map();

function shopBlocker(type,city,population) {
  const d=shopDefs[type];
  if(population<d.pop)return '需 '+d.pop+' 位居民';
  if(time<d.delay)return '尚待發展';
  if(city.wood<d.cost)return '需 '+d.cost+' 木材';
  if(type==='smith'&&city.ore<4)return '需 4 礦石';
  if(['bakery','market'].includes(type)&&city.food<Math.max(30,population*2))return '需足夠糧食儲備';
  return '';
}

function develop() {
  logistics();
  if(time%144===0){
    const report=GenesisCity.daily(Object.fromEntries(Object.entries(shops).filter(([,sh])=>(sh.city||'capital')===activeCity)),treasury,policy);
    treasury=report.treasury;
    budgetReport=report;
  }
  for(const type of Object.keys(shopDefs)){
    const ids=localOfType(type),population=npcs.length;
    if(time%24===0&&ids.length<Math.max(1,Math.floor(population/shopRatios[type]))&&
       !shopBlocker(type,{wood,ore,food},population)&&branchNeeded(type,ids)){
      const key=activeCity+':'+type;
      if(buildShop(type))shopSiteFailures.delete(key);
      else shopSiteFailures.set(key,true);
    }
    for(const id of ids){assignOwner(id);produce(id);}
  }
if(time%24===0){if(localOfType('market').length&&food>npcs.length*12){let q=Math.min(Math.max(60,npcs.length*2),food-npcs.length*12);food-=q;treasury+=q*2}if(localOfType('market').length&&wood>npcs.length*8){let q=Math.min(Math.max(30,npcs.length),wood-npcs.length*8);wood-=q;treasury+=q*2}improveHousing();buildStreetLamp();if(time%144===0)buildTownHall();if(targets('farm').length<npcs.length*1.4)construct('farm',8);developAgriculture()}
if(time%72===0&&housingCapacity()>npcs.length&&food>npcs.length*4){let p=targets('road').find(t=>Math.abs(t.x-cities[activeCity].x)+Math.abs(t.y-cities[activeCity].y)<8),family=GenesisVillage.parents(npcs,homeCap),child=time%144===0&&family.length===2;if(p){let count=Math.min(4,Math.max(1,Math.floor(npcs.length/35)),housingCapacity()-npcs.length,child?homeCap(npcIndex.get(family[0]).home)-npcs.filter(n=>sameHome(n.home,npcIndex.get(family[0]).home)).length:Infinity);for(let j=0;j<count;j++)spawn(p.x,p.y,child,child?family:[]);note(child?'新一代居民誕生':'旅人移居村莊')}}}

function step(){if(!minuteDriven){for(let i=0;i<9;i++){advanceCaravans();travel()}advanceCaravans()}time++;updateWeather();updateWaterSupplies();lifeCycle();
const cold=coldWeather(), baseGrowth=growthRate[weather]*(cold&&weather!=='snow'?.65:1);
const cropGrowth=Object.fromEntries(Object.values(cities).map(city=>[
  city.id,baseGrowth*(.3+.7*(city.waterSupply??100)/100)*(city.research.unlocked.includes('agriculture')?1.25:1)
]));
const index=ensureWorldIndex();for(const i of index.cells('farm')){const t=world[i];t.growth=Math.min(100,t.growth+(cropGrowth[t.city||'capital']??baseGrowth)*GenesisAgriculture.growth(t,Math.floor(minutes()/43200)%4,cities[t.city||'capital']?.waterSupply??100))}for(const i of index.cells('tree')){const t=world[i];t.stock=Math.min(24,(t.stock??24)+.12)}
if(mode==='player'&&!jumping){player.hunger=clamp(player.hunger+(cold?.22:.15),0,100);player.health=clamp((player.health??100)+(player.hunger>85?-.2:player.hunger<40?.05:0)-(cold&&!player.coat?.04:0)-Math.max(0,(40-(cities[cityAt(player.x,player.y)].waterSupply??100))/40)*.08,1,100);player.energy=clamp(player.energy-(cold&&!player.coat?.15:.07),0,100)}
const allResidents=npcs,groups=new Map(Object.keys(cities).map(id=>[id,[]]));for(const n of allResidents)groups.get(n.city||'capital')?.push(n);const view=getView(),focus={...view,w:40/cam.z,h:24/cam.z},forced=[...(mode==='player'?[cityAt(player.x,player.y)]:[]),...(room?[shops[room.id].city||'capital']:[]),...(selected?[selected.city||'capital']:[])];simulationStats.near=0;simulationStats.far=0;
for(const id of Object.keys(cities)){const members=groups.get(id);const count=members.length;currentCityTier=GenesisSimulation.tier(cities[id],focus,forced,simulationMode);routinePlanning=GenesisSimulation.due(id,time,currentCityTier);simulationStats[currentCityTier]++;withCity(id,()=>{npcs=members;updateCityEconomy();if(time%144===0){syncCity();const unlocked=GenesisCivilization.daily(cities[id],npcs,Object.values(shops).filter(sh=>(sh.city||'capital')===id));if(unlocked)note(cities[id].name+' 研發完成：'+GenesisCivilization.technologies[unlocked].name)}});if(members.length>count)allResidents.push(...members.slice(count));npcs=allResidents}currentCityTier='near';routinePlanning=true;expirePlayerContract();
if(time%144===0){autoTrade();if(time%(7*144)===0&&time-lastFounded>=2016)developSettlements()}
}
let summarySignature='';
function redistributeShops(){if(mode!=='god'||jumping||transitioning||room)return;let ids=Object.keys(shops),done=[],moved=0,remaining=0;const conflict=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<(a.type===b.type?10:5);for(const id of ids){let sh=shops[id];if(done.some(other=>conflict(sh,shops[other]))){let old={x:sh.x,y:sh.y};const p=construct(sh.type,0);if(p){Object.assign(at(old.x,old.y),{type:'grass',growth:0,level:1});sh.x=p.x;sh.y=p.y;invalidate();moved++}else remaining++}done.push(id)}branchListSignature='';$('redistributeInfo').textContent='已搬遷 '+moved+' 間'+(remaining?'；尚有 '+remaining+' 間待安排，請開拓區域後再操作。':'；間距符合新規則。');if(moved)note('城市重新規劃：'+moved+' 間設施遷址，原有店主與庫存保留');commercePanel();return {moved,remaining}}
$('redistribute').onclick=()=>{if(mode!=='god'||jumping)return;if(confirm('重新分散密集的既有商鋪？店主、商品與資金不變。'))redistributeShops()};
function commercePanel(){let ids=Object.keys(shops),sig=ids.join('|');if(sig!==branchListSignature){branchListSignature=sig;let select=$('branchSelect');select.replaceChildren();for(let id of ids){let op=document.createElement('option');op.value=id;op.textContent=(cities[shops[id].city||'capital']?.name||'主城')+' · '+def(id).name+(id.includes('-')?' #'+id.split('-').pop():'')+' ('+shops[id].x+','+shops[id].y+')';select.append(op)}if(!ids.includes(branchKey))branchKey=ids[0]||'';select.value=branchKey}
const city=cities[selectedCity]||cities.capital;
const residents=npcs.filter(n=>(n.city||'capital')===city.id).length;
const rows=Object.entries(shopDefs).map(([type,d])=>{
  const group=ofType(type),local=group.filter(id=>(shops[id].city||'capital')===city.id);
  const staffed=local.filter(id=>npcIndex.has(shops[id].owner));
  const open=staffed.filter(shopOpen).length;
  const detail=local.length
    ?'本城 '+local.length+' 間・'+open+' 開｜全域 '+group.length+(local.length>staffed.length?'｜待店主 '+(local.length-staffed.length):'')
    :('本城 '+(shopBlocker(type,city,residents)||(shopSiteFailures.has(city.id+':'+type)?'缺合適店址':'可籌建'))+(group.length?'｜全域 '+group.length+' 間':''));
  return [d.name,detail];
});
const signature=rows.flat().join('|');
if(signature!==summarySignature){
  summarySignature=signature;
  const summary=$('commerce');
  summary.replaceChildren();
  for(const [name,detail] of rows){
    const line=document.createElement('div'), title=document.createElement('span'), info=document.createElement('b');
    line.className='commerceType';
    title.textContent=name;
    info.textContent=detail;
    line.append(title,info);
    summary.append(line);
  }
}
let sh=shops[branchKey];$('branchInfo').textContent=sh?def(branchKey).name+'｜'+(shopOpen(branchKey)?'營業中':'休息中')+'\n店主 '+(npcIndex.get(sh.owner)?.name||'待分配')+'｜交易 '+sh.sales+' 次\n資金 '+sh.cash+' G\n'+def(branchKey).goods.map(g=>g.name+' '+sh.stock[g.key]).join(' / ')+'\n原料 '+JSON.stringify(sh.materials||{})+'\n'+(sh.delivery?'配送中｜約 '+Math.max(0,sh.delivery.arrives-time)*10+' 分鐘後到貨':'無配送')+'\n價格係數 '+(sh.priceFactor||1).toFixed(2):'尚無設施';$('locateBranch').disabled=!sh||mode!=='god'||jumping||transitioning;$('redistribute').disabled=!ids.length||mode!=='god'||jumping||transitioning;
let child=npcs.filter(n=>n.age<18).length,elder=npcs.filter(n=>n.age>=65).length,student=npcs.filter(n=>n.age<18&&n.age>=6).length,health=npcs.length?Math.round(npcs.reduce((a,n)=>a+n.health,0)/npcs.length):0;$('socialStats').textContent='孩童 '+child+'｜成人 '+(npcs.length-child-elder)+'｜長者 '+elder+'\n學齡 '+student+'｜平均健康 '+health+'%\n出生 '+census.births+'｜移入 '+census.arrivals+'｜離世 '+census.departures+'\n課程 '+census.lessons+'｜照護 '+census.treatments}
$('branchSelect').onchange=()=>{branchKey=$('branchSelect').value;commercePanel()};$('locateBranch').onclick=()=>{let sh=shops[branchKey];if(sh&&mode==='god'&&!jumping){cam.x=sh.x+.5;cam.y=sh.y+.5;cam.z=Math.max(1,cam.z)}};

let lastWorldStats = '';
function renderWorldStats() {
  const entries = [
    '全域人口 '+npcs.length, '主城糧食 '+food, '木材 '+wood, '糧價 '+price+' G',
    '礦石 '+ore, weatherNames[weather], '纖維 '+fiber, '公庫 '+treasury+' G', '文明 '+stage()
  ];
  const signature = entries.join('|');
  if (signature === lastWorldStats) return;
  lastWorldStats = signature;
  $('stats').replaceChildren(...entries.map(value => {
    const entry = document.createElement('span');
    entry.textContent = value;const icon=['people','food','wood','gold','ore','weather','fiber','gold','culture'][entries.indexOf(value)];if(icon)setArtIcon(entry,icon,GENESIS_ASSETS.items[icon]?'items':'ui');
    return entry;
  }));
}
function refresh(){renderCivilization();renderAgriculture();$('simulationQuality').value=simulationMode;$('simulationReport').textContent=simulationMode==='full'?'所有城市維持完整規劃。':'近景維持完整規劃；遠景每 40 遊戲分鐘評估例行工作，生存與收支仍每 10 分鐘計算。';if(!$('panel-life').hidden)renderPlayerLife();refreshWeatherStatus();$('taxPolicy').value=(cities[selectedCity]?.policy||policy).tax;$('servicePolicy').value=(cities[selectedCity]?.policy||policy).services;$('cityReport').textContent='世界種子 '+seed+'\n昨日稅收 '+cities[selectedCity].budgetReport.tax+' G｜公共補助 '+cities[selectedCity].budgetReport.spent+' G\n配送中 '+Object.values(shops).filter(s=>s.delivery).length+' 筆\n分區：住宅綠、農業黃、商業藍、工坊棕、公共紫；選停止繪製返回原工具；自動規劃可清除手繪分區。';renderWorldStats();$('clock').textContent='第 '+day()+' 天　'+stamp()+'　'+phase();$('log').textContent=logs.join('\n');commercePanel();let next=Object.keys(shopDefs).find(k=>!shops[k]);$('growth').textContent='地圖 '+W+' × '+H+'｜商鋪 '+Object.keys(shops).length+' 間\n住宅 '+homeList().length+' 棟｜容量 '+housingCapacity()+' 人｜主城農田 '+targets('farm').length+' 塊\n'+(next?'下一設施：'+shopDefs[next].name+'（人口 '+shopDefs[next].pop+'、木材 '+shopDefs[next].cost+'）':'商鋪持續按人口需求擴展');$('log').style.whiteSpace='pre-line';if(selected)$('inspect').textContent=selected.name+'｜'+selected.job+'｜'+selected.action+'｜飢餓 '+Math.round(selected.hunger)+'｜體力 '+Math.round(selected.energy)+'｜金錢 '+selected.money+' G\n年齡 '+selected.age+'｜健康 '+Math.round(selected.health)+'%'+(selected.sickUntil>time?'・生病':'')+'｜住所 '+(selected.home?selected.home.x+','+selected.home.y:'無')+'\n家庭：'+(selected.parents.map(id=>npcs.find(n=>n.id===id)?.name||'未知').join('、')||'無紀錄')+'\n教育 '+selected.learn+'｜好友 '+(npcs.find(n=>n.id===selected.friend)?.name||'尚無')+' ('+(selected.affinity||0)+')';renderVillageOverview();renderAssetStatus();refreshArtUI();$('sceneBadge').textContent=room?def(room.id).name+' · '+(shopOpen(room.id)?'營業中':'休息中'):(cities[mode==='god'?selectedCity:cityAt(player.x,player.y)]?.name||'翠河城')+' · '+(mode==='god'?'上帝模式':'降臨模式');drawMini();if(mode==='player')$('hint').textContent=(room?(roomMessage||'WASD 移動至櫃台前按 E；走到門口按 E 離開。')+'\n':'WASD / 方向鍵移動，靠近商鋪按 E 進入。\n')+'背包：糧食 '+player.food+'、木材 '+player.wood+'、金幣 '+player.gold+'、麵包 '+player.bread+'、纖維 '+player.fiber+'、礦石 '+(player.ore||0)+'\n飢餓 '+Math.round(player.hunger)+'%｜體力 '+Math.round(player.energy)+'%｜健康 '+Math.round(player.health??100)+'%｜知識 '+player.knowledge+'｜工具 '+([player.hoe?'鋤頭':'',player.axe?'採集斧':'',player.coat?'外套':''].filter(Boolean).join('、')||'無')}
function controls(){$('mode').textContent=mode==='god'?'降臨世界':'返回上帝模式';$('tools').replaceChildren();const options=mode==='god'?[['inspect','觀察'],['relocate','搬遷'],['grass','草地'],['water','河道／護城河'],['tree','森林'],['farm','農田'],['pasture','牧場 2×2'],['house','住宅 1×1'],['house2','住宅 2×2'],['house3','住宅 3×3'],['road','道路／橋'],['fence','圍欄'],['wall','城市圍牆'],['lamp','路燈'],['rock','礦石區'],['npc','新增居民'],['food','投放糧食']]:room?[['up','↑'],['left','←'],['down','↓'],['right','→'],['interact','E 交易 / 互動'],['leave','門口離開'],['eat','吃麵包'],['meal','吃糧食']]:[['up','↑'],['left','←'],['down','↓'],['right','→'],['plant','種植'],['harvest','採收'],['feedAnimals','餵養牲畜'],['collectAnimals','收取畜產'],['gather','採集'],['mine','採礦'],['interact','互動'],['trade','出售糧食'],['eat','吃麵包'],['meal','吃糧食'],['rest','休息']];for(const [id,label] of options){let b=document.createElement('button');b.textContent=label;setArtIcon(b,({house:'housing',house2:'housing',house3:'housing',road:'logistics',tree:'gather',npc:'people',lamp:'weather',grass:'weather',water:'weather',rock:'mine',food:'eat',relocate:'relocate',interact:'talk',meal:'eat',harvest:'harvest',gather:'gather',mine:'mine',trade:'trade',rest:'rest',plant:'plant',inspect:'inspect'})[id]||id);if(mode==='god'){b.classList.toggle('active',id===tool);b.setAttribute('aria-pressed',String(id===tool))}b.onclick=()=>{if(mode==='player')act(id);else{tool=id;moveSelection=null;zoneBrush='';$('zonePaint').value='';controls()}};$('tools').append(b)}addAgricultureControls();if(mode==='god'){addWeatherControls();$('hint').textContent=tool==='relocate'?'點選住宅、農田或設施，再點同城空地搬遷。':'道路跨河會成為橋。住宅從左下角放置，居民新建住宅會預留升級空間。'}}
function act(a){if(jumping||transitioning||$('shop').open||$('saveManager').open)return;if(room){actInterior(a);return}if(['feedAnimals','collectAnimals','cullAnimal'].includes(a)){playerPastureAction(({feedAnimals:'feed',collectAnimals:'collect',cullAnimal:'cull'})[a]);return}let dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};if(dirs[a]){let [dx,dy]=dirs[a];if(walk(player.x+dx,player.y+dy)){player.x+=dx;player.y+=dy}return}let near=nearPlayerTiles();if(a==='plant'){let t=at(player.x,player.y);if(t.type==='grass'&&!t.streetLamp&&!housingReservation(player.x,player.y)){Object.assign(t,{type:'farm',growth:0,cropId:player.cropChoice,cropLocked:true,city:cityAt(player.x,player.y)});invalidate();art.trigger(player,'farm',{x:player.x,y:player.y})}}
if(a==='harvest'){let f=near.find(o=>o.t.type==='farm'&&o.t.growth>=100);if(f&&player.energy>=2){const result=harvestField(f.t,player.hoe?6:4,player);player.energy-=2;art.trigger(player,'farm',f);note('玩家採收'+GenesisAgriculture.crop(result.id).name+'，取得'+(result.feed?result.feed+'飼料':result.food+'糧食'))}}
if(a==='gather'){let t=near.find(o=>o.t.type==='tree'&&o.t.stock>=1);if(t&&player.energy>=2){let qty=Math.min(Math.floor(t.t.stock),player.axe?2:1);t.t.stock-=qty;player.wood+=qty;player.fiber++;player.energy-=2;art.trigger(player,'chop',t);note('玩家採集木材與纖維')}}
if(a==='mine'){let t=near.find(o=>o.t.type==='rock');if(t&&player.energy>=2){player.ore=(player.ore||0)+1;player.energy-=2;art.trigger(player,'mine',t);note('玩家開採礦石')}}
if(a==='eat'&&player.bread>0){player.bread--;player.hunger=Math.max(0,player.hunger-45);art.trigger(player,'eat')}if(a==='meal'&&player.food>0){player.food--;player.hunger=Math.max(0,player.hunger-30);art.trigger(player,'eat')}if(a==='rest'){if(near.some(o=>o.t.type==='house')){player.energy=100;art.trigger(player,'rest')}else note('請在住宅旁休息，或前往旅館')}
if(a==='trade'){if(shops.market&&!ofType('market').some(id=>adjacent(player,shops[id])&&shopOpen(id))){note('請前往營業中的市集出售資源');return}sellResources()}
if(a==='interact'){let type=Object.keys(shops).find(k=>adjacent(player,shops[k]));if(type){enterShop(type);return}if(nearbyPasture()){playerPastureAction('collect');return}let n=npcs.find(n=>!indoorNPC(n)&&adjacent(player,n));if(n){talkToResident(n)}else if(near.some(o=>o.t.type==='house'))act('rest');else act('harvest')}}
function sellResources(){return withCity(cityAt(player.x,player.y),()=>{let total=0;for(const k of ['food','wood','fiber','ore','feed']){let p=k==='food'?price:k==='feed'?1:k==='wood'?2:3,q=Math.min(Math.floor(player[k]||0),Math.floor(treasury/p));if(q>0){player[k]-=q;stock(k,q);treasury-=q*p;player.gold+=q*p;total+=q*p}}note(total?'玩家出售資源，收入 '+total+' G':'無可出售資源或公庫資金不足')})}
function showShop(type){if(!room||room.id!==type||!atCounter()||!shopOpen(type)||!ownerPresent(type))return;openShop=type;shopSignature='';$('shopMessage').textContent='';renderShop();if(!$('shop').open)$('shop').showModal()}
function renderShop(){if(!openShop)return;let type=openShop,definition=def(type),shop=shops[type];if(!shop)return;const signature=JSON.stringify([type,player.gold,player.hoe,player.axe,player.coat,shop.stock,shopOpen(type),ownerPresent(type),price]);if(signature===shopSignature)return;shopSignature=signature;$('shopName').textContent=definition.name;$('shopInfo').textContent='金幣 '+player.gold+' G｜'+(shopOpen(type)?'營業中':'休息中')+'｜店主 '+(npcs.find(n=>n.id===shop.owner)?.name||'未分配');let list=$('shopItems');list.replaceChildren();for(const item of definition.goods){let row=document.createElement('div');row.className='shoprow';let span=document.createElement('span');setArtIcon(span,item.key,'items');span.textContent=item.name+' · '+itemPrice(type,item.key)+' G · 庫存 '+(shop.stock[item.key]||0);let b=document.createElement('button');let owned=['hoe','axe','coat'].includes(item.key)&&player[item.key];b.textContent=owned?'已擁有':'購買';b.disabled=owned||!ownerPresent(type)||!shopOpen(type)||(shop.stock[item.key]||0)<=0||player.gold<itemPrice(type,item.key);b.onclick=()=>{if(room&&room.id===type&&atCounter()&&ownerPresent(type)&&buy(player,type,item.key)){if(item.key==='study'||item.key==='lesson')art.trigger(player,'read',null,1400);else if(item.key==='rest')art.trigger(player,'rest',null,1400);$('shopMessage').textContent='已購買 '+item.name;note('玩家於'+definition.name+'購買'+item.name);renderShop()}};row.append(span,b);list.append(row)}if(kind(type)==='market'){let b=document.createElement('button');b.textContent='出售背包資源';b.disabled=!shopOpen(type)||!ownerPresent(type);b.onclick=()=>{if(room&&room.id===type&&atCounter()&&ownerPresent(type)&&shopOpen(type)){sellResources();renderShop()}};list.append(b)}}

{let op=document.createElement('option');op.value='';op.textContent='停止繪製';$('zonePaint').append(op)}$('citySelect').onchange=()=>{selectedCity=$('citySelect').value};
$('cityLocate').onclick=()=>{const c=cities[selectedCity];if(c&&mode==='god'){cam.x=c.x;cam.y=c.y;cam.z=1}};
$('foundCity').onclick=()=>{if(mode==='god'&&!jumping)foundCity()};
$('festival').onclick=()=>{if(mode==='god'&&!jumping)$('civilizationMessage').textContent=festival()?'節慶已舉辦':'公庫不足 20 G'};
$('tradeOrder').onclick=()=>{if(mode==='god'&&!jumping)$('civilizationMessage').textContent=orderTrade(selectedCity,$('tradeGood').value)?'採購已發出，請等待商隊到貨':'沒有可供貨且道路連通的城市，或公庫不足'};
$('researchSelect').onchange=()=>{const target=$('researchSelect').value,c=cities[selectedCity],d=GenesisCivilization.technologies[target];if(mode==='god'&&!jumping&&d&&!c.research.unlocked.includes(target)&&d.requires.every(k=>c.research.unlocked.includes(k)))c.research.target=target};

for(const [id,z] of Object.entries(GenesisCity.zones)){let op=document.createElement('option');op.value=id;op.textContent=z.name;$('zonePaint').append(op)}
$('zoneView').onclick=()=>{zoneOverlay=!zoneOverlay;$('zoneView').textContent=zoneOverlay?'隱藏分區':'顯示分區'};
$('zonePaint').onchange=()=>{zoneBrush=$('zonePaint').value;zoneOverlay=true};
$('taxPolicy').onchange=()=>{if(mode==='god'&&!jumping){cities[selectedCity].policy.tax=$('taxPolicy').value;if(selectedCity==='capital')policy=cities.capital.policy}};
$('servicePolicy').onchange=()=>{if(mode==='god'&&!jumping){cities[selectedCity].policy.services=$('servicePolicy').value;if(selectedCity==='capital')policy=cities.capital.policy}};
$('shopClose').onclick=()=>$('shop').close();$('shop').addEventListener('close',()=>{openShop=null;shopSignature='';canvas.focus()});
let jumpPan=null, suppressMapClick=false;
canvas.addEventListener('pointerdown',event=>{
  if(!event.isPrimary)return;
  suppressMapClick=false;
  if(!jumping||event.button!==0||jumpPan)return;
  const bounds=canvas.getBoundingClientRect();
  jumpPan={id:event.pointerId,x:event.clientX,y:event.clientY,camX:cam.x,camY:cam.y,
    scaleX:40/(cam.z*bounds.width),scaleY:24/(cam.z*bounds.height)};
  suppressMapClick=true;
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointermove',event=>{
  if(!jumping||jumpPan?.id!==event.pointerId)return;
  cam.x=clamp(jumpPan.camX-(event.clientX-jumpPan.x)*jumpPan.scaleX,0,W);
  cam.y=clamp(jumpPan.camY-(event.clientY-jumpPan.y)*jumpPan.scaleY,0,H);
});

canvas.addEventListener('lostpointercapture',event=>{
  if(jumpPan?.id===event.pointerId)jumpPan=null;
});

canvas.onclick=e=>{if(suppressMapClick)return;let r=canvas.getBoundingClientRect(),v=getView(),x=Math.floor(v.x+(e.clientX-r.left)/r.width*40/cam.z),y=Math.floor(v.y+(e.clientY-r.top)/r.height*24/cam.z);if(jumping||transitioning||!inside(x,y)||mode!=='god')return;if(zoneBrush){if(!housingReservation(x,y)||['auto','residential'].includes(zoneBrush))at(x,y).zone=zoneBrush;return}if(tool==='inspect'){selected=npcs.find(n=>!indoorNPC(n)&&n.x===x&&n.y===y)||null;$('inspect').textContent=selected?'':'此處沒有居民'}else if(tool==='npc')withCity(cityAt(x,y),()=>spawn(x,y));else if(tool==='food'){withCity(cityAt(x,y),()=>food+=20);note('玩家投入糧食')}else if(tool==='relocate')moveBuildingTool(x,y);else editMapTile(x,y,tool)};
$('zoomIn').onclick=()=>cam.z=clamp(cam.z*1.3,.15,3);$('zoomOut').onclick=()=>cam.z=clamp(cam.z/1.3,.15,3);$('overview').onclick=()=>{cam={x:W/2,y:H/2,z:Math.min(40/W,24/H)}};$('expand').onclick=()=>{if(mode==='god'&&!jumping&&!transitioning)expandWorld()};window.addEventListener('keydown',e=>{if(mode!=='god'||transitioning||$('saveManager').open||e.defaultPrevented||['INPUT','SELECT'].includes(document.activeElement?.tagName))return;let d={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];if(d){e.preventDefault();cam.x=clamp(cam.x+d[0],0,W);cam.y=clamp(cam.y+d[1],0,H)}});$('mode').onclick=()=>toggleWorldMode();$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'繼續':'暫停'};document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{speed=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})});function playerInputEnabled(){return mode==='player'&&!document.hidden&&!jumping&&!transitioning&&!$('shop').open&&!$('saveManager').open&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)}
window.addEventListener('keydown',e=>{if(!playerInputEnabled()||e.defaultPrevented)return;const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();if(e.repeat)return;const action=playerInput.press(key,performance.now());if(action)act(action)}else if(key==='e'&&!e.repeat){e.preventDefault();act('interact')}});
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)playerInput.clear()});window.addEventListener('keyup',e=>playerInput.release(e.key));window.addEventListener('blur',()=>playerInput.clear());
$('simulationQuality').onchange=()=>{simulationMode=$('simulationQuality').value==='full'?'full':'auto';travelIntents=new WeakMap()};setupPlayerLife();$('locateResident').onclick=()=>{if(mode!=='god')return;selected=npcIndex.get(Number($('residentSelect').value))||null;if(selected){cam.x=selected.x+.5;cam.y=selected.y+.5;cam.z=Math.max(.8,cam.z);refresh()}};
function snapshot(){syncCity();return JSON.parse(JSON.stringify({gameVersion:'0.10',simulationMode,cities,selectedCity,nextCity,caravans,lastFounded,minutePart,terrainVersion,policy,budgetReport,world,npcs,player,food,wood,time,price,logs,weather,weatherOverride,ore,shops,fiber,treasury,nextId,W,H,seed,nextShop,cam:godCamera||cam,census,lastExpansion,bridgeVersion:1}))}
async function refreshSlots(){try{const records=await saveStore.list();for(const option of $('saveSlot').options){const record=records.find(r=>r.id===option.value);option.textContent=(option.value==='auto'?'自動存檔':'存檔 '+option.value.slice(-1))+(record?' · '+record.name+' · '+new Date(record.updatedAt).toLocaleString('zh-TW'):' · 空白')}}catch(e){$('saveStatus').textContent='讀取存檔清單失敗：'+e.message}}
async function saveCurrent(auto=false){if(saving||jumping||transitioning)return;saving=true;try{const id=auto?'auto':$('saveSlot').value,name=auto?'自動存檔':($('saveName').value.trim()||'第 '+day()+' 天');await saveStore.save(id,name,snapshot());$('saveStatus').textContent=(auto?'自動':'')+'儲存成功 · '+saveStore.backend;await refreshSlots()}catch(e){$('saveStatus').textContent='儲存失敗：'+e.message;note('儲存失敗，請匯出備份')}finally{saving=false}}
$('save').onclick=()=>saveCurrent();
$('exportSave').onclick=()=>{try{const blob=new Blob([JSON.stringify({format:'GENESIS',version:1,exportedAt:new Date().toISOString(),data:snapshot()})],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='genesis-day-'+day()+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('saveStatus').textContent='已匯出目前世界備份'}catch(e){$('saveStatus').textContent='備份失敗：'+e.message}};
$('importSave').onchange=async e=>{const file=e.target.files[0];if(!file||saving||jumping)return;try{if(file.size>50*1024*1024)throw Error('備份超過 50 MB');const backup=JSON.parse(await file.text()),d=backup.data;if(!GenesisCivilization.validState(d||{})||backup.format!=='GENESIS'||backup.version!==1||!d||!Number.isInteger(d.W)||!Number.isInteger(d.H)||d.W<1||d.H<1||!Array.isArray(d.world)||d.world.length!==d.W*d.H||!Array.isArray(d.npcs)||!d.player||!d.shops||!['time','food','wood','ore','fiber','treasury','nextId','seed'].every(k=>Number.isFinite(d[k])&&d[k]>=0)||!Array.isArray(d.logs)||!Number.isInteger(d.player.x)||!Number.isInteger(d.player.y)||d.world.some(t=>!t||!['grass','water','sand','road','bridge','farm','pasture','tree','house','rock','fence','wall','hall','building-part',...Object.keys(shopDefs)].includes(t.type))||d.npcs.some(n=>!n||!Number.isFinite(n.id)||!Array.isArray(n.parents)||!['hunger','energy','money','health','age','learn'].every(k=>Number.isFinite(n[k]))||!Number.isInteger(n.x)||!Number.isInteger(n.y)||n.x<0||n.y<0||n.x>=d.W||n.y>=d.H)||Object.values(d.shops).some(sh=>!sh||!shopDefs[sh.type]||!Number.isFinite(sh.cash)||!sh.stock||Object.values(sh.stock).some(v=>!Number.isFinite(v)||v<0)))throw Error('備份格式或資料不符');if(!confirm('將備份匯入目前選擇的存檔欄位？'))return;await saveStore.save($('saveSlot').value,file.name,d);await refreshSlots();$('saveStatus').textContent='備份已匯入，按讀取開啟'}catch(err){$('saveStatus').textContent='匯入失敗：'+err.message}finally{e.target.value=''}};
let slotNameRequest = 0;
$('saveSlot').onchange = async () => {
  const request = ++slotNameRequest;
  const name = $('saveName');
  name.value = '';
  try {
    const record = await saveStore.load($('saveSlot').value);
    if (request === slotNameRequest && !name.value) name.value = record?.name || '';
  } catch (error) {
    if (request === slotNameRequest) $('saveStatus').textContent = error.message;
  }
};
refreshSlots();
$('load').onclick=async()=>{if(transitioning||jumping||saving)return;try{const record=await saveStore.load($('saveSlot').value);let d=record?.data;if(!d||d.world.length!==(d.W||40)*(d.H||24)||!GenesisCivilization.validState(d))throw Error();art.reset();simulationMode=d.simulationMode==='auto'?'auto':'full';worldIndexDirty=true;worldRevision++;nearestShopLists.clear();playerInput.clear();minutePart=Number.isInteger(d.minutePart)&&d.minutePart>=0&&d.minutePart<10?d.minutePart:0;terrainVersion=d.terrainVersion||1;policy={tax:'normal',services:'normal',...d.policy};budgetReport=d.budgetReport||{tax:0,spent:0};travelIntents=new WeakMap();clockScheduler.reset();motion.reset();indoorMotion.reset();W=d.W||40;H=d.H||24;seed=d.seed||1;nextShop=d.nextShop||1;cam=d.cam||{x:20,y:12,z:1};godCamera=null;moveSelection=null;shopSiteFailures.clear();invalidate();({world,npcs,player,food,wood,time,price,logs,weather,ore,shops,fiber,treasury,nextId}=d);clearRoom();if(mode==='player'){godCamera={...cam};cam={x:player.x+.5,y:player.y+.5,z:2}}if(!d.bridgeVersion)for(let i=0;i<world.length;i++){if(world[i].type==='road'){const generated=generateTile(i%W,Math.floor(i/W));if(generated.type==='bridge')Object.assign(world[i],{type:'bridge',bridgeAxis:generated.bridgeAxis})}}chunkWorld.rebuild(world,W,H);cities=d.cities||{capital:GenesisCivilization.city('capital','翠河城',24,12)};weatherOverride=d.weatherOverride&&Object.hasOwn(weatherNames,d.weatherOverride.type)&&Number.isSafeInteger(d.weatherOverride.until)?d.weatherOverride:null;updateWeather();activeCity='capital';selectedCity=cities[d.selectedCity]?d.selectedCity:'capital';nextCity=d.nextCity||1;caravans=d.caravans||[];lastFounded=d.lastFounded??time;for(const n of npcs)n.city=d.cities?(n.city||'capital'):'capital';for(const sh of Object.values(shops))sh.city=d.cities?(sh.city||'capital'):'capital';syncCity();npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);census=d.census||{births:0,arrivals:0,departures:0,retired:0,treatments:0,lessons:0};lastExpansion=d.lastExpansion??-144;branchListSignature='';branchKey='';player.health??=100;player.ore??=0;for(const n of npcs){GenesisVillage.ensure(n,seed);n.ageTick??=time;n.lifespan??=78+n.id%13;n.friend??=null;n.affinity??=0;n.lastLesson??=-144;n.lastCare??=-144;if(n.age>=65&&n.job!=='退休居民')retire(n)}for(const id of Object.keys(shops))shops[id].type=shops[id].type||id;selected=null;$('inspect').textContent='點擊居民查看狀態';syncCity();initializeAgriculture(false);controls();$('saveName').value=record.name;$('saveStatus').textContent='讀取成功';note('讀取成功')}catch(e){$('saveStatus').textContent='讀取失敗：'+e.message;note('沒有可用存檔')}};$('reset').onclick=()=>{if(transitioning||jumping)return;if(confirm('建立新世界？目前未儲存的進度將消失。'))init()};async function jumpDays(days){if(jumping||transitioning||mode!=='god'||!Number.isInteger(days)||days<1||days>90)return false;clockScheduler.reset();motion.reset();const oldPaused=paused,start=time,initialPop=npcs.length,initialShops=Object.keys(shops).length,total=days*144;jumping=true;canvas.classList.add('jump-panning');cancelJump=false;paused=true;const buttons=[...document.querySelectorAll('#mode,#pause,[data-speed],#expand,#tools button,#tools select,#tools input,#jump,#jumpDays,#save,#load,#reset')];buttons.forEach(b=>b.disabled=true);$('cancelJump').hidden=false;$('jumpProgress').hidden=false;$('jumpProgress').max=total;$('jumpProgress').value=0;try{while(time-start<total&&!cancelJump){const sliceStart=performance.now();do{for(let minute=0;minute<10;minute++)advanceMinute()}while(time-start<total&&!cancelJump&&performance.now()-sliceStart<8);$('jumpProgress').value=time-start;$('jumpNotice').textContent='模擬中 '+Math.floor((time-start)/144)+' / '+days+' 天｜第 '+day()+' 天 '+stamp();await new Promise(resolve=>setTimeout(resolve,0))}note('跳越完成：'+((time-start)/144).toFixed(2)+' 天，人口 '+initialPop+' → '+npcs.length+'，設施 '+initialShops+' → '+Object.keys(shops).length);$('jumpNotice').textContent=(cancelJump?'已停止':'完成')+'｜第 '+day()+' 天 '+stamp()+'｜人口 '+initialPop+' → '+npcs.length+'｜新增設施 '+(Object.keys(shops).length-initialShops);return true}finally{clockScheduler.reset();motion.reset();jumping=false;jumpPan=null;canvas.classList.remove('jump-panning');paused=oldPaused;buttons.forEach(b=>b.disabled=false);$('cancelJump').hidden=true;$('jumpProgress').hidden=true}}
$('jump').onclick=()=>{if(mode!=='god'){$('jumpNotice').textContent='請先返回上帝模式再跳越';return}let n=Number($('jumpDays').value);if(!Number.isInteger(n)||n<1||n>90){$('jumpNotice').textContent='請輸入 1–90 的整數天數';return}jumpDays(n).catch(e=>{$('jumpNotice').textContent='模擬中斷：'+e.message})};$('cancelJump').onclick=()=>{cancelJump=true};

function startGame(){assets.preload();init();let lastUI=0,lastDraw=-Infinity,lastClock='';function loop(){const now=performance.now(),heldAction=playerInput.next(now,playerInputEnabled());if(heldAction)act(heldAction);if(now-lastAutoSave>=60000&&$('autoSave').checked&&!jumping&&!transitioning&&!document.hidden){lastAutoSave=now;saveCurrent(true)}if(clockScheduler.ready(now,speed,!paused&&!jumping&&!document.hidden))advanceMinute();let clockText='第 '+day()+' 天　'+stamp()+'　'+phase();if(clockText!==lastClock){$('clock').textContent=clockText;lastClock=clockText}if(now-lastDraw>=1000/30){draw();lastDraw=now}if(now-lastUI>200){refresh();lastUI=now}requestAnimationFrame(loop)}loop();}
