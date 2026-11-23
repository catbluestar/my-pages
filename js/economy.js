'use strict';
function updateCityEconomy(){const night=phase()==='夜晚';prepareVillageResidents(npcs);adaptVillageJobs();
const water=cities[activeCity].waterSupply??100, cold=coldWeather();
const waterStress=Math.max(0,(55-water)/55);

tickCityPastures();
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
if(n.job==='畜牧人'&&workPasture(n))continue;
if(n.job==='農夫'&&farms.length){n.action='耕作';let f=nearTile(n,'farm',t=>t.growth>=100);if(f){travelIntents.delete(n);const result=harvestField(at(f.x,f.y),(n.hoe?6:4)+Math.min(2,Math.floor(n.learn/5))+Math.floor(n.skill/50));readyFarms=null;wage(n,3);n.action=result.feed?'採收牧草':'採收糧食'}else if(routinePlanning){if(!readyFarms)readyFarms=farms.filter(t=>at(t.x,t.y).growth>=100);path(n,readyFarms)}}
else if(n.job==='伐木工'&&trees.length){n.action='採集木材';let t=nearTile(n,'tree',t=>t.stock>=1);if(t){travelIntents.delete(n);let qty=Math.min(Math.floor(at(t.x,t.y).stock),n.axe?2:1);at(t.x,t.y).stock-=qty;wood+=qty;wage(n,qty)}else if(routinePlanning)path(n,treeGoals)}
else if(n.job==='礦工'&&rocks.length){n.action='開採礦石';if(nearTile(n,'rock')){travelIntents.delete(n);if(time%3===0){ore++;wage(n,2)}}else if(routinePlanning)path(n,rockGoals)}
else{n.action=n.job==='採集者'?'採集野生食材及纖維':'探索';if(Math.random()<.2){let [dx,dy]=moves[Math.floor(Math.random()*4)];if(walk(n.x+dx,n.y+dy)){n.x+=dx;n.y+=dy}}if(n.job==='採集者'&&time%8===0){food+=2;fiber++;wage(n,2)}}
}
price=clamp(Math.round(30*npcs.length/(food+20)*(cold?1.32:1)),1,15);develop();if(minutes()%1440===0)note('第 '+day()+' 天｜人口 '+npcs.length+'｜糧食 '+food+'｜住宅 '+homeList().length);if(openShop&&!jumping)renderShop()
}

