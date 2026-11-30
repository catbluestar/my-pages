const assert=require('node:assert/strict'),crypto=require('node:crypto');require('../js/worldgen.js');
const digest=data=>crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex'),layouts=new Set(),maps=new Set(),profiles=new Map(),summaries=[];
const seeds=[...Array.from({length:128},(_,i)=>i+1),1783359989,2147483646,2147483647];
for(const seed of seeds){
 const plan=GenesisWorld.start(seed),{world,city,homes,farms,spawnPoints}=plan,W=64,H=32,key=(x,y)=>y*W+x;
 const reachable=new Set([key(city.x,city.y)]),queue=[key(city.x,city.y)],walk=k=>world[k]&&!['water','tree','rock','house'].includes(world[k].type);
 for(let i=0;i<queue.length;i++)for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=queue[i]%W+dx,y=Math.floor(queue[i]/W)+dy,k=key(x,y);if(x>=0&&x<W&&y>=0&&y<H&&walk(k)&&!reachable.has(k)){reachable.add(k);queue.push(k)}}
 assert.equal(homes.length,4);assert.equal(farms.length,18);assert.equal(spawnPoints.length,12);assert.equal(new Set(spawnPoints.map(p=>key(p.x,p.y))).size,12);
 for(const p of farms)assert(reachable.has(key(p.x,p.y)),`unreachable farm seed${seed}`);
 for(const p of homes){assert(reachable.has(key(p.x,p.y+1)),`home entrance seed${seed}`);for(const [dx,dy]of [[0,-1],[1,-1],[1,0]])assert.equal(world[key(p.x+dx,p.y+dy)].type,'grass')}
 for(const p of spawnPoints)assert(reachable.has(key(p.x,p.y)));
 for(const type of ['tree','rock'])assert(world.some((t,k)=>t.type===type&&[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>reachable.has(key(k%W+dx,Math.floor(k/W)+dy)))),`accessible ${type} seed${seed}`);
 const shape={city,homes,farms,spawnPoints};layouts.add(digest(shape));maps.add(digest(world));profiles.set(plan.origin.landscape,(profiles.get(plan.origin.landscape)||0)+1);
 summaries.push({seed,...plan.origin});
 if(seed<=6)assert.deepEqual(GenesisWorld.start(seed),plan,'same seed reproduces complete terrain and starter layout');
}
assert.equal(layouts.size,seeds.length);assert.equal(maps.size,seeds.length);assert.equal(profiles.size,6);
const average=(id,key)=>{const rows=summaries.filter(p=>p.landscape===id);return rows.reduce((sum,p)=>sum+p.initialResources[key],0)/rows.length};assert(average('woodland','tree')>average('plains','tree')*2);assert(average('mineral','rock')>average('plains','rock')*2);
const fixed={getRandomValues(words){words[0]=0}};assert.equal(GenesisWorld.newSeed(fixed,1),2);assert.equal(GenesisWorld.newSeed(null,10,()=>10/2147483647),11);assert.equal(GenesisWorld.newSeed(null,0,()=>0),1);
console.log(JSON.stringify({status:'passed',seeds:seeds.length,distinctMaps:maps.size,distinctSettlements:layouts.size,profiles:Object.fromEntries(profiles),sameSeedReproducible:true,allStartingAccessValid:true}));
