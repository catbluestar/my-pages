// Shared artificial 8-city / 1,000-resident fixture for Node and real Chrome.
// Finite inventories and existing game constructors; no population cap.
function makeStressTown(quality){
init();
paused=true;
W=160;
H=96;
world=Array.from({length:W*H},(_,i)=>({type:'grass',shade:.5,growth:0,stock:24,zone:'auto'}));
chunkWorld.rebuild(world,W,H);
cities={};
const centers=[];
for(const y of [16,64])for(const x of [24,56,88,120])centers.push({x,y});
centers.forEach((p,i)=>{const id=i===0?'capital':'city-'+i,c=GenesisCivilization.city(id,'Town '+i,p.x,p.y);
Object.assign(c,{food:10000,wood:1000,ore:100,fiber:100,treasury:10000});
cities[id]=c;
for(let x=p.x-14;
x<=p.x+14;
x++)at(x,p.y).type='road';
for(let j=0;
j<20;
j++)placeBuilding(p.x-10+j%5*4,p.y+3+Math.floor(j/5)*3,id,'house',3);
for(let j=0;
j<20;
j++)Object.assign(at(p.x-8+j%5*4,p.y-5-Math.floor(j/5)*2),{type:'farm',city:id,growth:100});
for(let j=0;
j<16;
j++){at(p.x-14,p.y-8+j).type='tree';
at(p.x+14,p.y-8+j).type='rock'}});
territoryOwner=null;
activeCity='capital';
loadCity(cities.capital);
npcs=[];
npcIndex.clear();
nextId=1;
invalidate();
for(const city of Object.values(cities))withCity(city.id,()=>{for(let i=0;
i<125;
i++){spawn(city.x,city.y);
const n=npcs[npcs.length-1];
n.age=25;
n.hunger=0;
n.energy=100;
n.health=100}});
initializeWorldEvents(null,false);
simulationMode=quality;
weatherOverride={type:'clear',until:minutes()+1000};
simulationStats.plans=0;

}
