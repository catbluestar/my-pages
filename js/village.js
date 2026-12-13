(function(root){
  'use strict';
  const personalities={diligent:'勤勉',social:'外向',family:'顧家',curious:'好學'};
  function ensure(n,seed){
    if(typeof n.personality!=='string'||!Object.hasOwn(personalities,n.personality))n.personality=Object.keys(personalities)[((Math.imul(n.id,31)^seed)>>>0)%4];
    n.socialNeed=Number.isFinite(n.socialNeed)?Math.max(0,Math.min(100,n.socialNeed)):30;
    n.skill=Number.isFinite(n.skill)?Math.max(0,Math.min(100,n.skill)):0;
    n.familyBond=Number.isFinite(n.familyBond)?Math.max(0,Math.min(100,n.familyBond)):0;
    return n;
  }
  function routine(n,minute){
    const clock=((minute%1440)+1440)%1440;
    if(clock<360||clock>=1200)return 'sleep';
    if(n.age<18)return clock>=480&&clock<840&&n.age>=6?'school':clock>=960?'family':'play';
    if(n.age>=65)return clock>=1080?'family':'leisure';
    const start=n.personality==='diligent'?360:420+(n.id%3)*10;
    if(clock<start)return 'home';
    const lunch=720+(n.id%4)*10;
    if(clock>=lunch&&clock<lunch+20)return 'lunch';
    if(clock>=(n.personality==='diligent'?1140:1080))return n.personality==='family'?'family':'leisure';
    return 'work';
  }
  function character(seed,id,counts){
    const salt=[...id].reduce((a,c)=>a+c.charCodeAt(0),0);
    const focus=counts.water>22?'river':counts.rocks>counts.trees*.18?'mining':counts.trees>80?'woodland':'farming';
    return {focus,rotation:((seed^salt)>>>0)%4};
  }
  function zone(dx,dy,profile){
    for(let i=0;i<profile.rotation;i++){const old=dx;dx=-dy;dy=old}
    if(Math.abs(dx)+Math.abs(dy)<5)return 'public';
    if(profile.focus==='mining'&&dx>4&&dy<=3&&dy>=-4)return 'industry';
    if(profile.focus==='woodland'&&dx<-5&&Math.abs(dy)<5)return 'industry';
    if(dy<-4)return 'agriculture';
    if(dy>3)return 'residential';
    return dx>5?'industry':'commercial';
  }
  function parents(residents,capacity=()=>Infinity){
    if(root.GenesisLife&&residents.some(n=>n.lifeVersion===1))return root.GenesisLife.parents(residents,capacity);
    const homes=new Map(),occupants=new Map();
    for(const n of residents)if(n.home){const key=n.home.x+','+n.home.y;occupants.set(key,(occupants.get(key)||0)+1)}
    for(const n of residents)if(n.home&&n.age>=18&&n.age<=54&&n.health>60){
      const key=n.home.x+','+n.home.y,other=homes.get(key);
      if(other&&(occupants.get(key)||0)<capacity(n.home))return [other.id,n.id];homes.set(key,n);
    }
    return [];
  }
  function growthWave(population,capacity,food){
    return Math.max(0,Math.min(6,Math.max(1,Math.ceil(population/40)),capacity-population,Math.floor(food/4)-population));
  }
  function appearance(n,playerEntity,cold=true){
    if(playerEntity)return n.coat&&cold?['adult-coat']:['adult'];
    if(n.age<18)return ['child'];
    if(n.age>=65)return ['elder'];
    if(n.coat&&cold)return ['adult-coat'];
    return [n.shop?'merchant':({'農夫':'farmer','畜牧人':'farmer','運輸員':'gatherer','伐木工':'woodcutter','礦工':'miner'})[n.job]||'adult-npc','adult-npc'];
  }
  function validState(d){
    const finite=n=>Number.isFinite(n)&&n>=0;
    for(const n of d.npcs||[]){
      if(n.personality!=null&&(typeof n.personality!=='string'||!Object.hasOwn(personalities,n.personality)))return false;
      for(const key of ['socialNeed','skill','familyBond'])if(n[key]!=null&&(!finite(n[key])||n[key]>100))return false;
      for(const key of ['lastGiftDay','lastFamilyDay','lastSocialDay','lastStudyDay','lastJobChangeDay'])if(n[key]!=null&&(!Number.isSafeInteger(n[key])||n[key]<0))return false;
    }
    for(const key of ['reputation','lastDonationDay']){
      const value=d.player?.[key];if(value==null)continue;
      if(typeof value!=='object'||Array.isArray(value)||Object.values(value).some(n=>!finite(n)||key==='lastDonationDay'&&!Number.isSafeInteger(n)))return false;
    }
    return true;
  }
  root.GenesisVillage={personalities,ensure,routine,character,zone,parents,growthWave,appearance,validState};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapters retain the existing minute movement, city accounts and paths.
let villageBuckets=new Map(),villageHomes=new Map(),villagePairs=new Set(),villageProfiles=new Map();
const routineNames={sleep:'夜間休息',home:'準備出門',school:'上學時段',play:'童年活動',lunch:'午餐小憩',work:'工作時段',family:'家庭時光',leisure:'鄰里時光'};
function prepareVillageResidents(residents){
  villageBuckets=new Map();villageHomes=new Map();villagePairs=new Set();
  for(const n of residents){
    GenesisVillage.ensure(n,seed);const next=GenesisVillage.routine(n,minutes());if(next!==n.routine)travelIntents.delete(n);n.routine=next;
    if(n.home){const home=n.home.x+','+n.home.y;if(!villageHomes.has(home))villageHomes.set(home,[]);villageHomes.get(home).push(n)}
    n.socialNeed=Math.min(100,n.socialNeed+(n.personality==='social'?.12:.06));
    const key=Math.floor(n.x/4)+','+Math.floor(n.y/4);
    if(!villageBuckets.has(key))villageBuckets.set(key,[]);villageBuckets.get(key).push(n);
  }
}
function nearbyResident(n){
  let best=null,score=Infinity;
  for(let y=Math.floor(n.y/4)-2;y<=Math.floor(n.y/4)+2;y++)for(let x=Math.floor(n.x/4)-2;x<=Math.floor(n.x/4)+2;x++){
    const neighbours=villageBuckets.get(x+','+y)||[],offset=(n.id+Math.floor(time/144))%Math.max(1,neighbours.length);for(let i=0;i<Math.min(16,neighbours.length);i++){const other=neighbours[(offset+i)%neighbours.length];
      if(other===n||other.shop||other.routine==='sleep')continue;
      const d=Math.abs(other.x-n.x)+Math.abs(other.y-n.y);
      const value=d-(n.friend===other.id?4:0);
      if(d<=8&&value<score){best=other;score=value}
    }
  }
  return best;
}
function communityApproach(n,target){
  if(atApproachTarget(n,target))return true;
  const intent=travelIntents.get(n);
  if(routinePlanning||!intent||intent.index>=intent.route.length)approach(n,target);
  return false;
}
function urbanCommunityTime(n,routine){
 if(!['lunch','leisure','play'].includes(routine)||n.hunger>60||n.health<65||n.energy<30||GenesisWorldEvents.ill(n,time))return false;
 const city=cities[activeCity],hub=urbanActiveHub(city,n);if(!hub||urbanDistance(hub,n)>22)return false;
 if(n.urbanVisit&&n.urbanVisit.hub!==hub.id)delete n.urbanVisit;
 const today=Math.floor(minutes()/1440);
 if(routine==='lunch'){
  if(n.urbanMealDay===today)return false;
  let id=n.urbanVisit?.day===today&&n.urbanVisit.activity==='market'?n.urbanVisit.shop:null;
  if(!id||!shops[id]||!shopOpen(id)||shops[id].stock.food<1)id=localOfType('market').find(id=>shopOpen(id)&&ownerPresent(id)&&shops[id].stock.food>0&&n.money>=itemPrice(id,'food')&&urbanDistance(n,shops[id])<=12);
  if(!id)return false;
  n.urbanVisit={hub:hub.id,day:today,activity:'market',shop:id};n.action='前往'+hub.name+'採買午餐';
  if(communityApproach(n,shops[id])&&buy(n,id,'food')){n.food--;n.hunger=Math.max(0,n.hunger-25);n.energy=Math.min(100,n.energy+2);n.urbanMealDay=today;hub.marketVisits++;n.action='在'+hub.name+'購買並享用午餐'}
  return true;
 }
 let visit=n.urbanVisit;
 if(visit?.day===today&&visit.activity==='rest'&&visit.arrived&&minutes()>=visit.until)return false;
 if(n.urbanRestDay===today&&(!visit||visit.activity!=='rest'||!visit.arrived))return false;
 if(!(visit?.day===today&&visit.activity==='rest')&&(Math.floor(minutes()/20)+n.id)%3!==0)return false;
 if(!visit||visit.day!==today||visit.activity!=='rest')visit=n.urbanVisit={hub:hub.id,day:today,activity:'rest',arrived:false};
 const half=(hub.size-1)/2,spots=[{x:hub.x-half,y:hub.y+half},{x:hub.x+half,y:hub.y-half},{x:hub.x,y:hub.y+half},{x:hub.x-half,y:hub.y}].filter(p=>walk(p.x,p.y));
 if(!spots.length)return false;const target=urbanRestTarget(n,hub,spots[n.id%spots.length]);
 if(!walk(target.x,target.y))return false;
 n.action='前往'+hub.name+(n.age<18?'遊玩':'休憩');
 if(communityApproach(n,target)){
  travelIntents.delete(n);delete n.remoteJourney;
  if(!visit.arrived){visit.arrived=true;visit.until=minutes()+20;n.urbanRestDay=today;hub.visits++}
  n.action='在'+hub.name+(n.age<18?'與鄰里遊玩':'休憩交流');n.energy=Math.min(100,n.energy+2);n.socialNeed=Math.max(0,n.socialNeed-3);
 }
 return true;
}
function residentCommunityTime(n){
  const chosen=n.decision?.tick===time?n.decision.activity:null;
  const routine=chosen==='family'?'family':chosen==='social'||chosen==='study'?'leisure':chosen==='rest'&&n.routine==='work'?'home':chosen==='work'?'work':n.routine;
  if(urbanCommunityTime(n,routine))return true;
  if(['work','school','play'].includes(routine))return false;
  if(n.hunger>60||n.health<65||n.energy<30)return false;
  const today=Math.floor(minutes()/1440);
  if(routine==='lunch'){
    travelIntents.delete(n);delete n.remoteJourney;n.action='午餐與小憩';n.energy=Math.min(100,n.energy+2);
    if(n.hunger>35&&food>=1){food--;n.hunger=Math.max(0,n.hunger-25);const paid=Math.min(n.money,price);n.money-=paid;treasury+=paid}
    return true;
  }
  if(routine==='family'||routine==='home'||routine==='sleep'){
    n.action=routine==='family'?'返家陪伴家人':routine==='sleep'?'清晨在家休息':'在家準備出門';
    if(!n.home||communityApproach(n,n.home)){
      n.energy=Math.min(100,n.energy+1);
      if(routine==='family'&&n.lastFamilyDay!==today&&n.home&&(villageHomes.get(n.home.x+','+n.home.y)||[]).some(other=>other!==n&&Math.abs(other.x-n.home.x)+Math.abs(other.y-n.home.y)<=2)){
        n.familyBond=Math.min(100,n.familyBond+1);n.lastFamilyDay=today;
      }
    }
    return true;
  }
  if((chosen==='study'||n.personality==='curious')&&n.lastStudyDay!==today){
    const id=nearestShop(n,'library','study');
    if(id){n.action='前往圖書館自學';if(communityApproach(n,shops[id])&&buy(n,id,'study'))n.lastStudyDay=today;return true}
  }
  const other=n.socialNeed>10?nearbyResident(n):null;
  if(other){
    n.action='與 '+other.name+' 交流';
    if(adjacent(n,other)){
      travelIntents.delete(n);delete n.remoteJourney;
      const pair=[n.id,other.id].sort((a,b)=>a-b).join(':');
      if(!villagePairs.has(pair)&&n.lastSocialDay!==today&&other.lastSocialDay!==today){
        villagePairs.add(pair);n.lastSocialDay=other.lastSocialDay=today;n.socialNeed=Math.max(0,n.socialNeed-20);other.socialNeed=Math.max(0,other.socialNeed-20);
        if(!n.friend||n.friend===other.id){n.friend=other.id;n.affinity=Math.min(100,(n.affinity||0)+2)}
        if(!other.friend||other.friend===n.id){other.friend=n.id;other.affinity=Math.min(100,(other.affinity||0)+2)}
      }
    }else if(routinePlanning)approach(n,other);
  }else{n.action='在住處附近休憩';if(n.home)communityApproach(n,n.home);n.energy=Math.min(100,n.energy+1)}
  return true;
}
function adaptVillageJobs(){
  if(time%144!==0)return;
  const city=cities[activeCity],today=Math.floor(minutes()/1440),pop=npcs.length;
  if(city.lastJobReviewDay===today)return;city.lastJobReviewDay=today;
  const needed=food<pop*4&&targets('farm').length?'農夫':wood<Math.max(32,pop)&&targets('tree').length?'伐木工':ore<8&&targets('rock').length?'礦工':null;
  if(!needed||npcs.filter(n=>n.job===needed).length>=Math.max(2,pop*.3))return;
  const worker=npcs.find(n=>!n.shop&&n.age>=18&&n.age<65&&n.job!==needed&&today-(n.lastJobChangeDay??-7)>=7&&n.health>=65);
  if(worker){worker.job=worker.baseJob=needed;worker.lastJobChangeDay=today;travelIntents.delete(worker);note(worker.name+' 因城鎮需求轉任'+needed)}
}
function settlementProfile(city){
  const cached=villageProfiles.get(city.id);
  if(cached&&cached.revision===worldRevision&&cached.city===city)return cached.profile;
  const counts={trees:0,rocks:0,water:0};
  for(let y=Math.max(0,city.y-12);y<Math.min(H,city.y+13);y++)for(let x=Math.max(0,city.x-12);x<Math.min(W,city.x+13);x++){
    const type=at(x,y).type;if(type==='tree')counts.trees++;else if(type==='rock')counts.rocks++;else if(type==='water'||type==='bridge')counts.water++;
  }
  const profile=GenesisVillage.character(seed,city.id,counts);
  villageProfiles.set(city.id,{revision:worldRevision,city,profile});return profile;
}
function villageZone(city,x,y){return city.urbanPlan?.hubs.length?GenesisUrban.zone(city.urbanPlan,x,y):GenesisVillage.zone(x-city.x,y-city.y,settlementProfile(city))}
function serviceStreet(x,y,occupied,type='bakery'){
  let best=null;
  for(const [dx,dy] of moves){
    const route=[];
    for(let i=1;i<=5;i++){
      const a=x+dx*i,b=y+dy*i;if(!inside(a,b))break;
      const tile=at(a,b);
      if(isRoad(tile.type)&&reachableTiles()[b*W+a]){if(!best||route.length<best.length)best=route;break}
      if(tile.type!=='grass'||tile.streetLamp||occupied.has(b*W+a)||housingReservation(a,b)||
        cityAt(a,b)!==activeCity||tile.zone&&tile.zone!=='auto')break;
      route.push({x:a,y:b});
    }
  }
  return best||(terrainVersion>=5?organicStreet(x,y,1,type,occupied):null);
}
function branchNeeded(type,ids){
  if(!ids.length)return true;
  const homes=homeList();
  return homes.some(h=>ids.every(id=>Math.abs(h.x-shops[id].x)+Math.abs(h.y-shops[id].y)>=12))||
    ids.some(id=>shops[id].sales-(shops[id].previousSales||0)>8);
}
function renderVillageOverview(visibleOnly=false){
  const showCity=!visibleOnly||!$('panel-cities').hidden,showPeople=!visibleOnly||!$('panel-people').hidden;
  const city=cities[selectedCity];
  const labels={river:'河岸集鎮',woodland:'林業聚落',mining:'礦業聚落',farming:'農耕聚落'};
  const residents=npcs.filter(n=>(n.city||'capital')===city.id);
  if(showCity){const profile=city.urbanPlan?{focus:city.urbanPlan.form}:settlementProfile(city);
  const need=[],capacity=ensureWorldIndex().cells('house').reduce((sum,i)=>cityAt(i%W,Math.floor(i/W))===city.id?sum+homeCap({x:i%W,y:Math.floor(i/W)}):sum,0);
  if(capacity<=residents.length)need.push('住房');
  if(city.food<residents.length*4)need.push('糧食儲備');if(city.wood<32)need.push('建材');
  if((city.waterSupply??100)<40)need.push('水源');
  if(Object.values(shops).some(sh=>(sh.city||'capital')===city.id&&!sh.owner))need.push('店主人力');
  $('settlementReport').textContent=labels[profile.focus]+'｜'+(need.length?'優先需求：'+need.join('、'):'民生供給穩定')+'\n道路沿建築需求延伸；商鋪依人口與服務距離增建。'+(city.constructionStatus?'\n'+city.constructionStatus:'');
  }
  if(!showPeople)return;
  renderCitizenDirectory();
  if(selected){GenesisVillage.ensure(selected,seed);$('inspect').textContent+='\n個性：'+GenesisVillage.personalities[selected.personality]+'｜'+(routineNames[selected.routine]||'觀察中')+'\n社交需求 '+Math.round(selected.socialNeed)+'｜家庭連結 '+Math.round(selected.familyBond)+'｜職業熟練 '+Math.round(selected.skill)}
}

// Indexed world adapters for the agriculture data module. City feed stays on
// the city object, so withCity never writes another city's inventory to capital.
let agricultureCache={world:null,tick:-1,revision:-1,cities:new Map()};
let agricultureMessage='';
function agricultureOverview(id=activeCity){
 if(agricultureCache.world!==world||agricultureCache.tick!==time||agricultureCache.revision!==worldRevision){
  const byCity=new Map(Object.keys(cities).map(key=>[key,{counts:{},farms:0,pens:[]}]));
  for(const i of ensureWorldIndex().cells('farm')){
   const t=world[i],data=byCity.get(t.city||cityAt(i%W,Math.floor(i/W)));if(!data)continue;
   const key=Object.hasOwn(GenesisAgriculture.crops,t.cropId)?t.cropId:'wheat';data.counts[key]=(data.counts[key]||0)+1;data.farms++;
  }
  for(const i of ensureWorldIndex().cells('pasture')){
   const t=world[i],data=byCity.get(t.city||cityAt(i%W,Math.floor(i/W)));
   if(data&&t.ranch)data.pens.push({x:i%W,y:Math.floor(i/W),tile:t});
  }
  agricultureCache={world,tick:time,revision:worldRevision,cities:byCity};
 }
 return agricultureCache.cities.get(id)||{counts:{},farms:0,pens:[]};
}
function initializeAgriculture(newWorld=false){
 primeCityTerrain();
 for(const c of Object.values(cities))GenesisAgriculture.ensureCity(c);
 player.feed??=0;player.cropChoice??='wheat';player.livestockChoice??='chicken';
 let i=0;const ids=Object.keys(GenesisAgriculture.crops);
 for(const index of ensureWorldIndex().cells('farm')){
  const tile=world[index];tile.city??=cityAt(index%W,Math.floor(index/W));if(!tile.cropId)tile.cropId=newWorld?ids[i++%ids.length]:'wheat';
 }
 for(const sh of Object.values(shops))if(sh.type==='market')sh.stock.feed??=0;
 agricultureCache.world=null;agricultureMessage='';
}
function harvestField(tile,base,actor=null){
 const result=GenesisAgriculture.harvest(tile,base);if(!result)return null;
 if(actor){actor.food+=result.food;actor.feed=(actor.feed||0)+result.feed}
 else{
  food+=result.food;GenesisAgriculture.ensureCity(cities[activeCity]).feed+=result.feed;
 }
 const id=tile.city||activeCity,a=GenesisAgriculture.ensureCity(cities[id]||cities[activeCity]);
 a.harvests[result.id]=(a.harvests[result.id]||0)+result.food+result.feed;
 if(!tile.cropLocked){
  const overview=agricultureOverview(id),counts=overview.counts;
  counts[result.id]=Math.max(0,(counts[result.id]||1)-1);
  const reserve=overview.pens.reduce((sum,p)=>sum+GenesisAgriculture.dailyFeed(p.tile.ranch)*3,0);
  const feed=overview.pens.reduce((sum,p)=>sum+p.tile.ranch.feed,0)+a.feed;
  tile.cropId=GenesisAgriculture.choose(counts,seed+time+(tile.shade||0)*1000,feed<reserve,Math.floor(minutes()/43200)%4);
  counts[tile.cropId]=(counts[tile.cropId]||0)+1;
 }
 return result;
}
function feedReserve(id=activeCity){return agricultureOverview(id).pens.reduce((sum,p)=>sum+GenesisAgriculture.dailyFeed(p.tile.ranch)*2,0)}
function cropForNewField(x,y){
 const data=agricultureOverview(),a=GenesisAgriculture.ensureCity(cities[activeCity]);
 return GenesisAgriculture.choose(data.counts,seed+x*31+y*17,a.feed<feedReserve(),Math.floor(minutes()/43200)%4);
}
function fillPasture(pen,actor=null){
 const need=Math.max(0,Math.ceil(GenesisAgriculture.dailyFeed(pen)*2-pen.feed));if(!need)return 0;
 let total=0;
 if(actor){
  const ration=Math.min(actor.feed||0,need);actor.feed=(actor.feed||0)-ration;total=ration;
  const grain=Math.min(Math.max(0,Math.floor(actor.food)),Math.ceil(need-total));actor.food-=grain;total+=grain;
 }else{
  const a=GenesisAgriculture.ensureCity(cities[activeCity]),ration=Math.min(a.feed,need);a.feed-=ration;total=ration;
  const grain=Math.min(Math.max(0,Math.floor(food-npcs.length*4)),Math.ceil(need-total));food-=grain;total+=grain;
 }
 pen.feed+=total;return total;
}
function collectPasture(pen,actor=null){
 const result=GenesisAgriculture.collect(pen,actor?undefined:{food:storageSpace('food'),fiber:storageSpace('fiber')});
 if(actor){actor.food+=result.food;actor.fiber+=result.fiber}else{food+=result.food;fiber+=result.fiber}
 return result;
}
function pastureReservation(x,y){return !!at(x,y)?.pastureAccess||!!at(x,y)?.logisticsAccess||inside(x,y-1)&&['pasture','warehouse'].includes(at(x,y-1).type)}
// Check access with the future 2x2 footprint already excluded. A tile reachable
// through the proposed pen itself is not a usable entrance after construction.
function pastureAccess(x,y,size=2){
 const city=cities[activeCity],goal={x,y:y+1},blocked=new Set(buildingCells(x,y,size).map(p=>p.y*W+p.x));
 if(!walk(goal.x,goal.y)||!walk(city.x,city.y))return null;
 if(GenesisStream.is(world))return sparseRoute(city,goal,blocked)?.slice(1).reverse()||null;
 const start=city.y*W+city.x,end=goal.y*W+goal.x,parents=new Int32Array(W*H);parents.fill(-1);
 if(blocked.has(start))return null;const queue=[start];parents[start]=start;
 for(let i=0;i<queue.length;i++){
  const key=queue[i];if(key===end)break;
  for(const [dx,dy] of moves){const a=key%W+dx,b=Math.floor(key/W)+dy,next=b*W+a;if(walk(a,b)&&!blocked.has(next)&&parents[next]===-1){parents[next]=key;queue.push(next)}}
 }
 if(parents[end]===-1)return null;
 const route=[];for(let key=end;key!==start;key=parents[key])route.push({x:key%W,y:Math.floor(key/W)});
 return route;
}
function pastureRoadCost(route){return route.filter(p=>['grass','sand'].includes(at(p.x,p.y).type)).length}
function connectPastureAccess(route){
 const cost=pastureRoadCost(route);wood-=cost;
 for(const p of route){const tile=at(p.x,p.y);tile.pastureAccess=true;if(['grass','sand'].includes(tile.type)){tile.type='road';tile.city=activeCity}}
 return cost;
}
function buildPasture(species,point=null,size=4){
 if(![2,4].includes(size))return false;
 const d=GenesisAgriculture.livestock[species];if(!Object.hasOwn(GenesisAgriculture.livestock,species))return false;
 const a=GenesisAgriculture.ensureCity(cities[activeCity]),ration=Math.ceil(d.feed*4),price=d.price*2;
 const population=npcs.filter(n=>(n.city||'capital')===activeCity).length;
 if(wood<24||treasury<price||Math.floor(a.feed)+Math.max(0,Math.floor(food-population*4))<ration){agricultureMessage='建造'+d.building+'需木材24、公庫'+price+'G與飼料'+ration+'（保留居民糧食）。';return false}
 const occupied=occupiedCells(),site=point||findConstructionSite('pasture',occupied);
 const access=site?pastureAccess(site.x,site.y,size):null;
 if(!site||!access||!canPlaceBuilding(site.x,site.y,size,'pasture',activeCity,occupied)){agricultureMessage='牧場需同城'+size+'×'+size+'農業空地與連通城市的南側入口，不能佔用住宅預留或綠地。';return false}
 const roadCost=pastureRoadCost(access);if(wood<24+roadCost){agricultureMessage='牧場及支路共需'+(24+roadCost)+'木材，資源未扣除。';return false}
 wood-=24;treasury-=price;recordExternalPayment(price);placeBuilding(site.x,site.y,activeCity,'pasture',size);
 connectPastureAccess(access);
 const pen=GenesisAgriculture.createPen(species,activeCity+'-pen-'+a.nextPenId++);at(site.x,site.y).ranch=pen;
 const supplied=Math.min(Math.floor(a.feed),ration);a.feed-=supplied;food-=ration-supplied;pen.feed=ration;
 a.lastPastureDay=Math.floor(minutes()/1440);cities[activeCity].constructionStatus='近期工程：'+d.building;
 invalidate();agricultureMessage=d.building+'已建成，購入一對成年種畜。';note(agricultureMessage);return true;
}
function expandPasture(point){
 const t=at(point.x,point.y);if(t.type!=='pasture'||t.footprint!==2){agricultureMessage='這座牧場已是4×4場地。';return false}
 const occupied=occupiedCells(),access=pastureAccess(point.x,point.y,4);
 if(!access||!canPlaceBuilding(point.x,point.y,4,'pasture',activeCity,occupied,null,false,true)){agricultureMessage='周圍沒有完整4×4空地或入口受阻；不會覆蓋道路、農田、建築、居民或預留地，可先搬到空地。';return false}
 const cost=24+pastureRoadCost(access);if(wood<cost){agricultureMessage='擴建及支路共需'+cost+'木材，資源未扣除。';return false}
 wood-=24;placeBuilding(point.x,point.y,activeCity,'pasture',4);connectPastureAccess(access);invalidate();
 agricultureMessage='牧場已擴建為4×4，原牲畜、飼料與待收產品保留。';note(agricultureMessage);return true;
}
function tickCityPastures(){
 const a=GenesisAgriculture.ensureCity(cities[activeCity]),pens=agricultureOverview().pens;
 for(const p of pens){const result=GenesisAgriculture.tickPen(p.tile.ranch,cities[activeCity].waterSupply??100);for(const [key,qty] of Object.entries(result.produced))a.production[key]+=qty}
 if(!pens.length)return;
 const adults=npcs.filter(n=>n.age>=18&&n.age<65&&!n.shop&&n.health>=65);
 const needed=Math.min(Math.ceil(pens.length/3),Math.max(1,Math.floor(adults.length/5)));
 let have=adults.filter(n=>n.job==='畜牧人').length;
 if(have<needed&&food>npcs.length*2){
  const farmers=adults.filter(n=>n.job==='農夫').length;
  const worker=adults.find(n=>n.job==='採集者')||adults.find(n=>n.job!=='畜牧人'&&(n.job!=='農夫'||farmers>2));
  if(worker){worker.job=worker.baseJob='畜牧人';travelIntents.delete(worker)}
 }
}
function workPasture(n){
 const pens=agricultureOverview().pens;if(!pens.length)return false;
 let target=null,best=Infinity;const reachable=reachableTiles();
 for(const p of pens){
  if(!p.tile.ranch.animals.length&&!Object.values(p.tile.ranch.products).some(Boolean)||!around(p).some(q=>reachable[q.y*W+q.x]))continue;
  const score=(p.tile.ranch.lastCare??-144)+.02*(Math.abs(p.x-n.x)+Math.abs(p.y-n.y));if(score<best){best=score;target=p}
 }
 if(!target)return false;
 const pen=target.tile.ranch,d=GenesisAgriculture.livestock[pen.species];
 if(adjacent(n,target)){
  travelIntents.delete(n);fillPasture(pen);
  if(pen.species==='pig'&&food<npcs.length*12&&GenesisAgriculture.cull(pen))GenesisAgriculture.ensureCity(cities[activeCity]).production.meat+=d.meat;
  const result=collectPasture(pen);if(result.food||result.fiber){wage(n,2);gainWorkSkill(n,result.food+result.fiber)}
  pen.lastCare=time;n.action='照料'+d.name+'與收取畜產品';
 }else{n.action='前往'+d.building;if(routinePlanning)path(n,around(target))}
 return true;
}
function developAgriculture(){
 if(time%144!==0||npcs.length<16||wood<72||food<npcs.length*8||treasury<160)return;
 const data=agricultureOverview(),a=GenesisAgriculture.ensureCity(cities[activeCity]);
 if(a.lastPastureDay===Math.floor(minutes()/1440)||data.pens.length>=Math.ceil(npcs.length/12))return;
 const ids=Object.keys(GenesisAgriculture.livestock),counts=Object.fromEntries(ids.map(id=>[id,0]));
 for(const p of data.pens)counts[p.tile.ranch.species]++;
 const species=ids.reduce((best,id)=>counts[id]<counts[best]?id:best,ids[0]);buildPasture(species);
}
function nearbyPasture(entity=player){
 const id=cityAt(entity.x,entity.y);
 return agricultureOverview(id).pens.find(p=>adjacent(entity,p))||null;
}
function playerPastureAction(kind){
 if(mode!=='player'||room||jumping||transitioning)return false;
 const p=nearbyPasture();if(!p||player.energy<2){agricultureMessage='請帶著飼料或糧食走近牧場入口，並保留2體力。';return false}
 const pen=p.tile.ranch,d=GenesisAgriculture.livestock[pen.species];let done=false;
 if(kind==='feed'){
  const amount=fillPasture(pen,player);done=amount>0;agricultureMessage=done?'餵入'+amount+'份飼料。':'飼料槽已滿，或背包沒有飼料／糧食。';
 }else if(kind==='cull'){
  if(GenesisAgriculture.cull(pen)){GenesisAgriculture.ensureCity(playerCity()).production.meat+=d.meat;collectPasture(pen,player);done=true;agricultureMessage='出欄一隻成年'+d.name+'並收取肉品，保留繁殖種畜。'}else agricultureMessage='需有多餘成年牲畜；最後一對繁殖種畜會保留。';
 }else{
  const result=collectPasture(pen,player);done=!!(result.food||result.fiber);agricultureMessage=done?'收取畜產品：糧食'+result.food+'、纖維'+result.fiber+'。':'目前沒有可收取的畜產品。';
 }
 if(done){gainCareer('husbandry');player.energy-=careerRank('husbandry')>=2?1:2;art.trigger(player,kind==='feed'?'eat':'farm',{x:p.x,y:p.y});note(agricultureMessage)}
 return done;
}
function removeEmptyPasture(point){
 const t=at(point.x,point.y);if(t.type!=='pasture')return false;
 if(t.ranch.animals.length){agricultureMessage='牧場仍有活畜，不能直接覆蓋；可搬遷牧場保留牲畜。';return false}
 const a=GenesisAgriculture.ensureCity(cities[activeCity]),products=t.ranch.products;if(storageSpace('food')<products.eggs+products.milk*2+products.meat*3||storageSpace('fiber')<products.wool*2||storageSpace('feed')<t.ranch.feed){agricultureMessage='城市儲備已滿，請先騰出空間或收取剩餘畜產品。';return false}a.feed+=t.ranch.feed;collectPasture(t.ranch);
 for(const p of buildingCells(point.x,point.y,t.footprint||2)){const tile=at(p.x,p.y);tile.type='grass';for(const key of ['ranch','footprint','anchorX','anchorY'])delete tile[key]}
 invalidate();return true;
}

(function(root){
 'use strict';
 const activities={work:'工作',family:'家庭時光',social:'鄰里交流',study:'學習',rest:'休息'};
 function ensure(n){
  n.lifeVersion=1;n.partnerId??=null;n.partnerSinceDay??=null;n.widowedDay??=null;n.guardianIds??=[];if(n.age>=18)n.guardianIds=[];n.relations??={};n.courtshipPeer??=null;n.courtshipDays??=0;if(Number.isSafeInteger(n.courtshipDays)&&n.courtshipDays>3)n.courtshipDays=3;n.lastCourtshipDay??=-1;n.profession??={rank:Math.min(4,Math.floor((n.skill||0)/25)),actions:0,lastWorkTick:0};return n;
 }
 function related(a,b){return a.parents?.includes(b.id)||b.parents?.includes(a.id)||(a.parents||[]).some(id=>b.parents?.includes(id))}
 function relation(a,b,amount){
  ensure(a);const key=String(b.id);a.relations[key]=Math.min(100,(a.relations[key]||0)+amount);
  const entries=Object.entries(a.relations).sort((x,y)=>y[1]-x[1]||Number(x[0])-Number(y[0]));for(const [id]of entries.slice(8))delete a.relations[id];
 }
 function choose(n,context){
  const scores=[{activity:'work',score:context.workNeeded?60:5,reason:context.urgent?'城市有急需的物資或貨物':'履行今天的工作'}];
  if(n.personality==='diligent')scores[0].score+=15;if(context.urgent)scores[0].score+=45;
  const evening=['family','leisure','home'].includes(context.routine),family=!!n.partnerId||context.children;
  scores.push({activity:'family',score:(context.routine==='family'?85:evening?50:10)+(family?20:0)+(n.personality==='family'?15:0),reason:family?'回家陪伴伴侶或照顧孩子':'與同住家人相處'});
  scores.push({activity:'social',score:(n.socialNeed||0)*.65+(evening?30:0)+(n.personality==='social'?15:0),reason:'需要和鄰居交流'});
  if(context.library&&n.lastStudyDay!==context.day)scores.push({activity:'study',score:(n.personality==='curious'?70:20)+(evening?20:0),reason:'到圖書館充實知識'});
  scores.push({activity:'rest',score:context.routine==='lunch'?100:context.routine==='home'?85:context.routine==='sleep'?200:!context.workNeeded?45:10,reason:!context.workNeeded?'物資或工作量已足夠，稍作休息':'恢復體力'});
  if(n.energy<30)return {activity:'rest',score:300,reason:'體力不足，先休息'};
  return scores.sort((a,b)=>b.score-a.score||a.activity.localeCompare(b.activity))[0];
 }
 function review(residents,capacity,day,allResidents=residents){
  const index=new Map(allResidents.map(n=>[n.id,n])),homes=new Map(),formed=[],widowed=[];
  for(const n of residents){ensure(n);if(n.partnerId&&!index.has(n.partnerId)){n.partnerId=null;n.partnerSinceDay=null;n.widowedDay=day;widowed.push(n.id)}if(n.home){const key=n.home.x+','+n.home.y;if(!homes.has(key))homes.set(key,[]);homes.get(key).push(n)}}
  for(const group of homes.values()){
   const adults=group.filter(n=>n.age>=18&&n.health>40);
   const adultSet=new Set(adults);for(const [position,n]of adults.entries()){if(n.friend&&index.has(n.friend))relation(n,index.get(n.friend),Math.max(0,(n.affinity||0)-(n.relations[n.friend]||0)));for(let offset=1;offset<=Math.min(8,adults.length-1);offset++)relation(n,adults[(position+offset)%adults.length],2)}
   for(const n of adults.sort((a,b)=>a.id-b.id)){
    if(n.partnerId||n.lastCourtshipDay===day)continue;
    const other=Object.keys(n.relations).map(id=>index.get(Number(id))).filter(o=>o&&adultSet.has(o)).find(o=>o!==n&&!o.partnerId&&!related(n,o)&&Math.abs(n.age-o.age)<=20&&(n.relations[o.id]||0)>=40&&(o.relations[n.id]||0)>=40&&o.lastCourtshipDay!==day);
    if(!other)continue;
    for(const [a,b]of [[n,other],[other,n]]){a.courtshipDays=a.courtshipPeer===b.id?Math.min(3,a.courtshipDays+1):1;a.courtshipPeer=b.id;a.lastCourtshipDay=day}
    if(n.courtshipDays>=3&&other.courtshipDays>=3){for(const [a,b]of [[n,other],[other,n]]){a.partnerId=b.id;a.partnerSinceDay=day;a.courtshipDays=0}formed.push([n.id,other.id])}
   }
   for(const child of group.filter(n=>n.age<18)){const carers=(child.parents||[]).map(id=>index.get(id)).filter(n=>n&&adultSet.has(n));for(const adult of adults.slice(0,2))if(carers.length<2&&!carers.includes(adult))carers.push(adult);child.guardianIds=carers.slice(0,2).map(n=>n.id)}
  }
  // Move an orphan's home assignment into a real household with a free bed.
  const foster=[...homes.values()].filter(g=>g.some(n=>n.age>=18&&n.health>40)&&g.length<capacity(g[0].home));
  for(const child of residents.filter(n=>n.age<18&&!n.guardianIds.length)){
   const group=foster.find(g=>g.length<capacity(g[0].home));if(!group)continue;child.home={...group[0].home};group.push(child);child.guardianIds=group.filter(n=>n.age>=18&&n.health>40).slice(0,2).map(n=>n.id);
  }
  return {formed,widowed};
 }
 function parents(residents,capacity){
  const ids=new Map(residents.map(n=>[n.id,n])),counts=new Map();for(const n of residents)if(n.home){const key=n.home.x+','+n.home.y;counts.set(key,(counts.get(key)||0)+1)}
  for(const n of residents){const p=ids.get(n.partnerId);if(p&&p.partnerId===n.id&&n.id<p.id&&[n,p].every(a=>a.age>=18&&a.age<=54&&a.health>60)&&n.home&&p.home&&n.home.x===p.home.x&&n.home.y===p.home.y&&(counts.get(n.home.x+','+n.home.y)||0)<capacity(n.home))return [n.id,p.id]}
  return [];
 }
 function validState(data){
  const list=data.npcs||[],index=new Map(list.map(n=>[n.id,n]));
  for(const n of list){if(n.lifeVersion==null)continue;
   if(n.lifeVersion!==1||n.partnerId!=null&&(!Number.isSafeInteger(n.partnerId)||n.partnerId===n.id||n.age<18||!index.has(n.partnerId)||index.get(n.partnerId).age<18||index.get(n.partnerId).partnerId!==n.id)||!Array.isArray(n.guardianIds)||n.guardianIds.length>2||n.guardianIds.some(id=>!Number.isSafeInteger(id)||!index.has(id)||index.get(id).age<18)||!n.relations||Array.isArray(n.relations)||Object.keys(n.relations).length>8||Object.entries(n.relations).some(([id,value])=>!/^\d+$/.test(id)||!Number.isFinite(value)||value<0||value>100)||!Number.isInteger(n.courtshipDays)||n.courtshipDays<0||n.courtshipDays>3&&data.gameVersion!=='0.12'||!Number.isSafeInteger(n.lastCourtshipDay)||n.lastCourtshipDay< -1||!n.profession||!Number.isInteger(n.profession.rank)||n.profession.rank<0||n.profession.rank>4||!Number.isSafeInteger(n.profession.actions)||n.profession.actions<0||!Number.isSafeInteger(n.profession.lastWorkTick)||n.profession.lastWorkTick<0)return false;
  }
  if(data.player?.career&&Object.entries(data.player.career).some(([key,xp])=>!['farming','gathering','mining','husbandry','trade'].includes(key)||!Number.isSafeInteger(xp)||xp<0||xp>1000))return false;
  return true;
 }
 root.GenesisLife={activities,ensure,relation,choose,review,parents,validState};
})(typeof window==='undefined'?globalThis:window);

function initializeLife(){
 player.career??={};for(const n of npcs)GenesisLife.ensure(n);dialogueSession=null;updateResidentFamilies();
}
function updateResidentFamilies(force=false){
 const today=Math.floor(minutes()/1440);
 for(const city of Object.values(cities)){
  if(!force&&city.lastHouseholdReviewDay===today)continue;city.lastHouseholdReviewDay=today;
  const residents=npcs.filter(n=>(n.city||'capital')===city.id),report=GenesisLife.review(residents,homeCap,today,npcs);
  for(const [a,b]of report.formed)note((npcIndex.get(a)?.name||a)+'與'+(npcIndex.get(b)?.name||b)+'建立家庭。');
 }
}
function chooseResidentActivity(n){
 GenesisLife.ensure(n);const state=GenesisLogistics.ensure(cities[activeCity]),job=n.job,cargo=localCargoVisual.get(n),urgent=food<npcs.length*4||!!cargo;
 const needed=job==='農夫'?storageSpace('food')>=8||storageSpace('feed')>=24:job==='伐木工'?storageSpace('wood')>0:job==='礦工'?storageSpace('ore')>0:job==='採集者'?storageSpace('food')>0||storageSpace('fiber')>0:job==='運輸員'?state.shipments.length>0:job==='畜牧人'?agricultureOverview().pens.length>0:true;
 const group=n.home?villageHomes.get(n.home.x+','+n.home.y)||[]:[],choice=GenesisLife.choose(n,{workNeeded:needed,urgent,routine:n.routine,children:group.some(p=>p.age<18),library:localOfType('library').some(shopOpen),day:Math.floor(minutes()/1440)});n.decision={...choice,tick:time};
}
function gainWorkSkill(n,units=1){
 if(n.age<18)return;GenesisLife.ensure(n);const rank=n.profession.rank;n.skill=Math.min(100,(n.skill||0)+.03*Math.min(5,Math.max(1,units)));n.profession.actions++;n.profession.rank=Math.min(4,Math.floor(n.skill/25));n.profession.lastWorkTick=time;if(n.profession.rank>rank&&n===selected)note(n.name+'的'+n.job+'熟練提升。');
}
function careerRank(key){const xp=player.career?.[key]||0;return xp>=100?3:xp>=50?2:xp>=20?1:0}
function gainCareer(key){player.career??={};player.career[key]=Math.min(1000,(player.career[key]||0)+1)}

// Runtime adapter: extracted without changing function bodies or shared state.
const names=['艾倫','米雅','諾亞','露娜','芬恩','莉亞'], jobs=['農夫','伐木工','採集者','礦工'];

function chooseHome(parents=[]){let h=homeList(),count=new Map();for(const n of npcs)if(n.home){let k=n.home.y*W+n.home.x;count.set(k,(count.get(k)||0)+1)}let parent=npcs.find(n=>parents.includes(n.id)&&n.home&&at(n.home.x,n.home.y)?.type==='house');if(parent&&(count.get(parent.home.y*W+parent.home.x)||0)<homeCap(parent.home))return {...parent.home};return h.filter(p=>(count.get(p.y*W+p.x)||0)<homeCap(p)).sort((a,b)=>(count.get(a.y*W+a.x)||0)-(count.get(b.y*W+b.x)||0))[0]||null}

function spawn(x,y,child=false,parents=[]){if(!walk(x,y))return;let id=nextId++,baseJob=jobs[(id-1)%jobs.length],money=child?0:Math.min(10,treasury);treasury-=money;let age=child?0:18+Math.floor(Math.random()*24),home=chooseHome(parents);npcs.push({id,x,y,city:activeCity,name:names[(id-1)%names.length]+id,job:child?'孩童':baseJob,baseJob,hunger:Math.random()*30,energy:90,money,action:'探索',home,age,born:time,ageTick:time,lifespan:78+id%13,parents,health:100,hoe:false,axe:false,coat:false,shop:null,learn:0,friend:null,affinity:0,lastLesson:-144,lastCare:-144});GenesisVillage.ensure(npcs[npcs.length-1],seed);GenesisLife.ensure(npcs[npcs.length-1]);if(child)npcs[npcs.length-1].guardianIds=parents.filter(parent=>npcIndex.get(parent)?.age>=18).slice(0,2);npcIndex.set(id,npcs[npcs.length-1]);delete cache[activeCity+':reachable'];if(time>0){if(child)census.births++;else census.arrivals++}}

function retire(n){if(n.shop&&shops[n.shop])shops[n.shop].owner=null;n.shop=null;n.job='退休居民';census.retired++}

function lifeCycle(){if(time%144!==0)return;for(const n of npcs){if(time-(n.ageTick??n.born)>=432){n.age++;n.ageTick=time;if(n.age===18){n.job=n.baseJob;note(n.name+' 成年，開始工作')}if(n.age===65)retire(n)}if(n.age>=n.lifespan||n.health<=0){if(n.shop&&shops[n.shop])shops[n.shop].owner=null;census.departures++;if((n.city||'capital')==='capital')treasury+=n.money;else if(cities[n.city])cities[n.city].treasury+=n.money;n.departed=true;if(selected===n)selected=null;note(n.name+' 已離世')}}npcs=npcs.filter(n=>!n.departed);npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);let byHome=new Map();for(const n of npcs){let k=n.home?n.home.y*W+n.home.x:-1;if(k<0)continue;if(!byHome.has(k))byHome.set(k,[]);byHome.get(k).push(n)}for(const group of byHome.values())for(let i=0;i<group.length;i++){let n=group[i],other=group[(i+1)%group.length];if(other!==n){if(n.friend===other.id)n.affinity=Math.min(100,n.affinity+5);else{n.friend=other.id;n.affinity=10}}}}

function nearestShop(n,type,key,quote=false){
 const city=n.city||activeCity;if(city!==activeCity)return withCity(city,()=>nearestShop(n,type,key,quote));
 const listKey=city+':'+type;let entry=nearestShopLists.get(listKey);
 if(!entry||entry.shops!==shops||entry.tick!==time){const home=cities[city],neighbours=new Set(Object.values(cities).filter(c=>Math.abs(c.x-home.x)+Math.abs(c.y-home.y)<=80).map(c=>c.id));entry={shops,tick:time,ids:ofType(type).filter(id=>neighbours.has(shops[id].city||'capital'))};nearestShopLists.set(listKey,entry)}
 let best=null,bestCost=0,bestDistance=0,score=Infinity;
 // All quotes and eligibility remain live. Reject an unaffordable purchase
 // before checking its provider; return this search's own price/distance when
 // requested, instead of querying the winning shop a second time.
 for(const id of entry.ids){const sh=shops[id];
  // Proven lower bounds of the live formula, never cached quotes: market
  // food >=2; bread base >=3 and factor >=.5 rounds to >=2. Legacy tiny-factor
  // or free bread and all prepaid care still go through the full live checks.
  if(n.money<2&&((sh.type||id)==='market'&&key==='food'||key==='bread'&&(sh.priceFactor||1)>=.5))continue;
  const cost=itemPrice(id,key);if(!shopOpen(id)||!(sh.stock[key]>0)||n.money<cost&&!(key==='care'&&canUsePublicCare(n,id,cost))||!workingShopOwner(id)&&!(key==='care'&&clinicianSelfCare(n,id)))continue;const distance=Math.abs(n.x-sh.x)+Math.abs(n.y-sh.y);if((sh.city||'capital')!==city&&(distance>48||!around(sh).some(p=>reachableTiles()[p.y*W+p.x])))continue;const value=distance+cost*2;if(value<score){best=id;score=value;bestCost=cost;bestDistance=distance}}
 return quote&&best?{id:best,cost:bestCost,distance:bestDistance}:best;
}

function nearTile(n,type,test=()=>true){let best=null;for(const [dx,dy] of [[0,0],...moves]){let x=n.x+dx,y=n.y+dy;if(inside(x,y)&&at(x,y).type===type&&cityAt(x,y)===activeCity&&test(at(x,y))&&(!best||y*W+x<best.y*W+best.x))best={x,y}}return best}
