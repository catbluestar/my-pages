// Artificial finite 80-city / 10,000-person performance scene. This exercises
// genuine streamed terrain and existing homes, farming, needs and economy.
function makeScaleTown(){
 init();paused=true;const template={...npcs[0]};W=832;H=672;
 world=GenesisStream.create({version:1,width:W,height:H,seed,terrainVersion,patches:[]},GenesisWorld.terrainTile);chunkWorld.rebuild(world,W,H);cities={};shops={};caravans=[];npcs=[];npcIndex.clear();nextId=1;
 for(let row=0;row<8;row++)for(let column=0;column<10;column++){
  const number=row*10+column,id=number?'city-'+number:'capital',x=40+column*80,y=40+row*80,city=GenesisCivilization.city(id,'測試城 '+number,x,y);
  Object.assign(city,{food:500,wood:400,ore:60,fiber:100,treasury:10000});cities[id]=city;
  for(let b=y-16;b<=y+16;b++)for(let a=x-16;a<=x+16;a++)Object.assign(at(a,b),{type:'grass',city:id,zone:'auto',growth:0,stock:24});
  for(let a=x-14;a<=x+14;a++)at(a,y).type='road';const homes=[];
  for(let j=0;j<20;j++){const home={x:x-10+j%5*4,y:y+3+Math.floor(j/5)*3};placeBuilding(home.x,home.y,id,'house',3);homes.push(home)}
  for(let j=0;j<20;j++)Object.assign(at(x-8+j%5*4,y-5-Math.floor(j/5)*2),{type:'farm',city:id,cropId:Object.keys(GenesisAgriculture.crops)[j%10],cropLocked:false,growth:100});
  for(let j=0;j<16;j++){at(x-14,y-8+j).type='tree';at(x+14,y-8+j).type='rock'}
  for(let j=0;j<125;j++){const home=homes[j%homes.length],npc={...template,id:nextId++,city:id,name:'測試居民 '+nextId,x:home.x-1,y:home.y,age:25,ageTick:0,born:0,lifespan:90,parents:[],guardianIds:[],partnerId:null,partnerSinceDay:null,widowedDay:null,relations:{},courtshipPeer:null,courtshipDays:0,lastCourtshipDay:-1,profession:{rank:0,actions:0,lastWorkTick:0},home:{...home},job:jobs[j%jobs.length],baseJob:jobs[j%jobs.length],shop:null,hunger:0,energy:100,health:100,money:10,action:'在家準備出門',skill:0,socialNeed:30,familyBond:0,friend:null,affinity:0,lastLesson:-144,lastCare:-144,hoe:false,axe:false,coat:false};delete npc.remoteJourney;delete npc.decision;GenesisVillage.ensure(npc,seed);GenesisLife.ensure(npc);city.treasury-=10;npcs.push(npc);npcIndex.set(npc.id,npc)}
 }
 activeCity='capital';selectedCity='capital';nextCity=80;loadCity(cities.capital);territoryOwner=null;selected=null;player.x=37;player.y=40;cam={x:40,y:40,z:1};simulationMode='auto';time=0;minutePart=0;weatherOverride={type:'clear',until:minutes()+1000000};invalidate();initializeAgriculture(false);initializeLogistics();initializeCommerce();initializeLife();initializeGovernance(true);initializeWorldEvents(null,false);simulationStats.plans=0;clockScheduler.reset();motion.reset();
 return {population:npcs.length,cities:Object.keys(cities).length,virtualCells:world.length,chunks:chunkWorld.chunks.size};
}
