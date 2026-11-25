(function(root){
'use strict';
function tier(city,view,forced,mode){if(mode==='full'||forced.includes(city.id))return 'near';return city.x>=view.x-10&&city.x<=view.x+view.w+10&&city.y>=view.y-10&&city.y<=view.y+view.h+10?'near':'far'}
function due(id,tick,tier){let phase=0;for(const c of id)phase=(phase+c.charCodeAt(0))%4;return tier==='near'||tick%4===phase}
root.GenesisSimulation={tier,due};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function step(){if(!minuteDriven){for(let i=0;i<9;i++){advanceCaravans();travel()}advanceCaravans()}time++;updateWeather();updateWaterSupplies();lifeCycle();updateResidentFamilies(time%144===0);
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
