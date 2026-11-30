(function(root){
'use strict';
function noise(seed,x,y){let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
function legacyTile(seed,x,y,version){
 const r=noise(seed,0,0),horizontal=r>.5,axis=horizontal?y:x,along=horizontal?x:y;
 const center=(horizontal?2:5)+noise(seed,1,0)*(horizontal?2:7)+Math.sin(along*(.12+noise(seed,2,0)*.22)+r*12)*(1+noise(seed,3,0)*2);
 let d=Math.abs(axis-center);
 if(version>=3){
   // Gradual changes in width, a fork that rejoins the main channel, and a backwater.
   d-=.46*Math.sin(along*.18+r*18)+.18*Math.cos(along*.41);
   const forkStart=horizontal?34:13,forkLength=21+Math.floor(noise(seed,4,0)*16);
   const progress=(along-forkStart)/forkLength;
   if(progress>0&&progress<1){
     const fork=center+(horizontal?1:-1)*Math.sin(progress*Math.PI)*(5+noise(seed,5,0)*7);
     d=Math.min(d,Math.abs(axis-fork)+.22);
   }
   const poolAlong=forkStart+forkLength*.61,poolAxis=center+(horizontal?-1:1)*2;
   const pool=Math.hypot((along-poolAlong)/5,(axis-poolAxis)/3);
   d=Math.min(d,pool*1.3);
 }
 const shade=noise(seed,x,y),patch=noise(seed,Math.floor(x/5),Math.floor(y/5));
 let type=d<1.1?'water':d<2?'sand':shade<.10+patch*.27?'tree':shade>.955?'rock':'grass';
 // Keep a connected starting settlement; the surrounding geography varies by seed.
 if(x>=15&&x<=30&&y>=6&&y<=18)type='grass';
 const horizontalRoad=y===12||x>=40&&y%16===12;
 const verticalRoad=y>=24&&x%16===8;
 if(horizontalRoad||verticalRoad)type=type==='water'?'bridge':'road';
 const result={type,growth:0,shade,stock:24,zone:'auto'};
 if(type==='bridge')result.bridgeAxis=horizontalRoad?'horizontal':'vertical';
 return result;
}
// Version 4 uses shared river mouths at region boundaries. Geometry depends only
// on seed + absolute coordinates, never on map size or the order of expansion.
const REGION=64, riverCache=new Map(), MAX_REGIONS=32;
function riverMouth(seed,x,y,axis){
 const salt=axis==='vertical'?701:907;
 let offset=10+noise(seed+salt,x,y)*44;
 // Route the initial river around the starting settlement instead of cutting it
 // off with the clear-ground reserve. Neighbours use these same shared mouths.
 if(axis==='horizontal'&&x===0&&y===0)offset=43+noise(seed+salt,x,y)*12;
 if(axis==='vertical'&&x===0&&y===0)offset=25+noise(seed+salt,x,y)*10;
 const initial=axis==='vertical'?y===0&&(x===0||x===1):x===0&&(y===0||y===1);
 return {offset,width:1.05+noise(seed+salt+1,x,y)*.85,
   enabled:initial||noise(seed+salt+2,x,y)<.8};
}
function riverPlan(seed,rx,ry){
 const ox=rx*REGION,oy=ry*REGION,initial=rx===0&&ry===0;
 const hub={x:ox+(initial?40+noise(seed+1001,rx,ry)*9:18+noise(seed+1001,rx,ry)*28),
   y:oy+(initial?22+noise(seed+1002,rx,ry)*8:18+noise(seed+1002,rx,ry)*28)};
 const mouths=[
   {side:'north',edge:riverMouth(seed,rx,ry,'horizontal'),x:ox,y:oy,dx:0,dy:1},
   {side:'east',edge:riverMouth(seed,rx+1,ry,'vertical'),x:ox+REGION,y:oy,dx:-1,dy:0},
   {side:'south',edge:riverMouth(seed,rx,ry+1,'horizontal'),x:ox,y:oy+REGION,dx:0,dy:-1},
   {side:'west',edge:riverMouth(seed,rx,ry,'vertical'),x:ox,y:oy,dx:1,dy:0}
 ];
 const active=mouths.filter(m=>m.edge.enabled).length;
 const split=active===4;
 // Two staggered Y junctions make a four-mouth river look like tributaries
 // meeting a main channel rather than a repeating four-way intersection.
 const hubs=split?[
   {x:hub.x-4,y:hub.y+(initial?2:-6)},
   {x:hub.x+5,y:hub.y+(initial?-1:7)}
 ]:[hub];
 const rotation=Math.floor(noise(seed+1003,rx,ry)*4);
 const channels=[];
 function curve(start,end,width,side,inward){
   const vx=end.x-start.x,vy=end.y-start.y,length=Math.hypot(vx,vy);
   const bend=(noise(seed+1010+side,rx,ry)-.5)*(initial?7:20);
   const c1={x:start.x+vx*.38-vy/length*bend,y:start.y+vy*.38+vx/length*bend};
   const c2=inward?{x:end.x+inward.dx*13,y:end.y+inward.dy*13}:
     {x:start.x+vx*.7,y:start.y+vy*.7};
   const points=[];
   for(let i=0;i<=48;i++){
     const t=i/48,u=1-t;
     points.push({x:u*u*u*start.x+3*u*u*t*c1.x+3*u*t*t*c2.x+t*t*t*end.x,
       y:u*u*u*start.y+3*u*u*t*c1.y+3*u*t*t*c2.y+t*t*t*end.y});
   }
   channels.push({side:side===4?'junction':mouths[side].side,width,points});
 }
 for(let side=0;side<mouths.length;side++){
   const m=mouths[side];if(!m.edge.enabled)continue;
   const end={x:m.x+(m.dy?m.edge.offset:0),y:m.y+(m.dx?m.edge.offset:0)};
   const start=split?hubs[(side+rotation)%4<2?0:1]:hub;
   curve(start,end,m.edge.width,side,m);
 }
 if(split)curve(hubs[0],hubs[1],1.7,4);
 return {hub,hubs,channels};
}
function riverField(seed,rx,ry){
 const key=seed+':'+rx+':'+ry;
 let field=riverCache.get(key);
 if(field){riverCache.delete(key);riverCache.set(key,field);return field}
 field=new Float32Array(REGION*REGION);field.fill(99);
 const plan=riverPlan(seed,rx,ry),ox=rx*REGION,oy=ry*REGION;
 for(const channel of plan.channels){
   const points=channel.points;
   for(let i=1;i<points.length;i++){
     const a=points[i-1],b=points[i],vx=b.x-a.x,vy=b.y-a.y,l2=vx*vx+vy*vy;
     const progress=(i-.5)/(points.length-1);
     const width=channel.width+(1-progress)*.45+.18*Math.sin(progress*Math.PI*2);
     const margin=width+1;
     const minX=Math.max(0,Math.floor(Math.min(a.x,b.x)-ox-margin));
     const maxX=Math.min(REGION-1,Math.ceil(Math.max(a.x,b.x)-ox+margin));
     const minY=Math.max(0,Math.floor(Math.min(a.y,b.y)-oy-margin));
     const maxY=Math.min(REGION-1,Math.ceil(Math.max(a.y,b.y)-oy+margin));
     for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
       const px=ox+x,py=oy+y;
       const t=l2?Math.max(0,Math.min(1,((px-a.x)*vx+(py-a.y)*vy)/l2)):0;
       const distance=Math.hypot(px-a.x-t*vx,py-a.y-t*vy)-width;
       const index=y*REGION+x;if(distance<field[index])field[index]=distance;
     }
   }
 }
 if(riverCache.size>=MAX_REGIONS)riverCache.delete(riverCache.keys().next().value);
 riverCache.set(key,field);return field;
}
function tile(seed,x,y,version=4){
 if(version>=5)return variedTile(seed,x,y);
 if(version<4)return legacyTile(seed,x,y,version);
 const rx=Math.floor(x/REGION),ry=Math.floor(y/REGION);
 const distance=riverField(seed,rx,ry)[(y-ry*REGION)*REGION+x-rx*REGION];
 const shade=noise(seed,x,y),patch=noise(seed,Math.floor(x/5),Math.floor(y/5));
 let type=distance<0?'water':distance<.9?'sand':shade<.10+patch*.27?'tree':shade>.955?'rock':'grass';
 if(x>=15&&x<=30&&y>=6&&y<=18)type='grass';
 const horizontalRoad=y===12||x>=40&&y%16===12;
 const verticalRoad=y>=24&&x%16===8;
 if(horizontalRoad||verticalRoad)type=type==='water'?'bridge':'road';
 const result={type,growth:0,shade,stock:24,zone:'auto'};
 if(type==='bridge')result.bridgeAxis=horizontalRoad?'horizontal':'vertical';
 return result;
}
function terrainTile(seed,x,y,version){if(version!==1)return tile(seed,x,y,version);let n=Math.imul(x+seed,374761393)^Math.imul(y+seed,668265263);n=Math.imul(n^(n>>>13),1274126177);let shade=((n^(n>>>16))>>>0)/4294967296,d=Math.abs(x-11-Math.sin(y*.32)*2),forest=x<7||x>32||y<4||y>20,type=d<1.5?'water':d<2.5?'sand':forest&&shade<.24?'tree':forest&&shade>.965?'rock':'grass';if(y===12||x>=40&&y%16===12||y>=24&&x%16===8)type=type==='water'?'bridge':'road';return {type,growth:0,shade,stock:24}}
const landscapes=[
 {id:'plains',name:'開闊平原',forest:.31,ore:.86,river:.8,dry:0},
 {id:'woodland',name:'森林原野',forest:.52,ore:.85,river:.8,dry:0},
 {id:'mineral',name:'礦脈原野',forest:.36,ore:.69,river:.85,dry:0},
 {id:'valleys',name:'支流河谷',forest:.4,ore:.86,river:1.65,dry:0},
 {id:'lakes',name:'湖畔林地',forest:.43,ore:.85,river:1.1,dry:0,lakes:true},
 {id:'terraces',name:'乾燥沙地',forest:.3,ore:.77,river:.65,dry:.51}
];
function profile(seed){return landscapes[Math.floor(noise(seed+1901,0,0)*landscapes.length)]}
const variedContexts=new Map();
function variedContext(seed){
 let c=variedContexts.get(seed);if(c)return c;
 c={p:profile(seed),rotation:Math.floor(noise(seed+1902,0,0)*4),ox:128+Math.floor(noise(seed+1903,0,0)*1024),oy:128+Math.floor(noise(seed+1904,0,0)*1024)};
 if(variedContexts.size>=32)variedContexts.delete(variedContexts.keys().next().value);variedContexts.set(seed,c);return c;
}
function smoothNoise(seed,x,y,scale){
 const fx=x/scale,fy=y/scale,ix=Math.floor(fx),iy=Math.floor(fy),a=fx-ix,b=fy-iy,u=a*a*(3-2*a),v=b*b*(3-2*b);
 return (noise(seed,ix,iy)*(1-u)+noise(seed,ix+1,iy)*u)*(1-v)+(noise(seed,ix,iy+1)*(1-u)+noise(seed,ix+1,iy+1)*u)*v;
}
function variedTile(seed,x,y){
 const {p,rotation,ox,oy}=variedContext(seed);
 const qx=ox+[x,y,-x,-y][rotation],qy=oy+[y,-x,-y,x][rotation],rx=Math.floor(qx/REGION),ry=Math.floor(qy/REGION);
 let distance=riverField(seed+1911,rx,ry)[(qy-ry*REGION)*REGION+qx-rx*REGION]-(p.river-1)*1.6;
 if(p.lakes)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
  const lx=Math.floor(x/48)+dx,ly=Math.floor(y/48)+dy,cx=lx*48+8+noise(seed+1921,lx,ly)*32,cy=ly*48+8+noise(seed+1922,lx,ly)*32;
  const radius=4+noise(seed+1923,lx,ly)*5;distance=Math.min(distance,(Math.hypot((x-cx)*.85,(y-cy)*1.15)-radius));
 }
 const shade=noise(seed,x,y),forest=smoothNoise(seed+1931,x,y,9)*.6+shade*.4,ore=smoothNoise(seed+1932,x,y,7)*.65+noise(seed+1933,x,y)*.35;
 const type=distance<0?'water':distance<.9?'sand':ore>p.ore?'rock':forest<p.forest?'tree':p.dry&&smoothNoise(seed+1934,x,y,13)>p.dry?'sand':'grass';
 return {type,growth:0,shade,stock:12+Math.floor(noise(seed+1935,x,y)*25),zone:'auto'};
}
function newSeed(cryptoSource,last=0,random=Math.random){
 let value;
 try{const words=new Uint32Array(1);cryptoSource.getRandomValues(words);value=words[0]>>>1}catch{value=Math.floor(random()*2147483647)}
 value=Math.max(1,value);if(value===last)value=value===2147483647?1:value+1;return value;
}
function start(seed,width=64,height=32){
 const world=Array.from({length:width*height},(_,i)=>variedTile(seed,i%width,Math.floor(i/width))),p=profile(seed),key=(x,y)=>y*width+x;
 const valid=(x,y)=>x>=0&&y>=0&&x<width&&y<height,dirs=[[1,0],[-1,0],[0,1],[0,-1]],roads=new Set(),reserved=new Set(),homes=[];
 const candidates=[];
 for(let y=7;y<height-7;y++)for(let x=21;x<width-18;x++){
  if(!['grass','sand'].includes(world[key(x,y)].type))continue;
  let open=0;for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)open+=({grass:2,sand:1,tree:-.5,rock:-1,water:-3})[world[key(x+dx,y+dy)].type];
  candidates.push({x,y,score:open+noise(seed+2001,x,y)*30});
 }
 candidates.sort((a,b)=>b.score-a.score||a.y-b.y||a.x-b.x);
 const city=candidates[0]||{x:Math.floor(width/2),y:Math.floor(height/2)};
 const paintRoad=route=>{for(let i=0;i<route.length;i++){const k=route[i],t=world[k],next=route[i+1]??route[i-1]??k;if(t.type==='water'){t.type='bridge';t.bridgeAxis=next%width!==k%width?'horizontal':'vertical'}else if(t.type!=='bridge')t.type='road';roads.add(k)}};
 paintRoad([key(city.x,city.y)]);
 // Dijkstra connects only a few starter paths. It favors open ground and
 // builds bridges where needed; no permanent global street grid is generated.
 function routeTo(end,blocked=reserved){
  const distances=new Float64Array(world.length);distances.fill(Infinity);const parent=new Int32Array(world.length);parent.fill(-1);const heap=[];
  const push=(k,d)=>{let i=heap.length;heap.push({k,d});while(i){const a=(i-1)>>1;if(heap[a].d<=d)break;heap[i]=heap[a];i=a}heap[i]={k,d}};
  const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].d<heap[c].d)c++;if(heap[c].d>=last.d)break;heap[i]=heap[c];i=c}heap[i]=last}return first};
  for(const k of roads){distances[k]=0;parent[k]=k;push(k,0)}
  while(heap.length){const {k,d}=pop();if(d!==distances[k])continue;if(k===end){const route=[];for(let n=k;;n=parent[n]){route.push(n);if(n===parent[n])break}return route.reverse()}
   for(const [dx,dy]of dirs){const x=k%width+dx,y=Math.floor(k/width)+dy,n=key(x,y);if(!valid(x,y)||blocked.has(n))continue;const t=world[n],cost=({road:.1,bridge:.1,grass:1,sand:1.3,tree:3,rock:5,water:7})[t.type];if(cost==null)continue;const total=d+cost+noise(seed+2002,x,y)*.3;if(total<distances[n]){distances[n]=total;parent[n]=k;push(n,total)}}
  }
  return null;
 }
 const rotation=Math.floor(noise(seed+2003,0,0)*4);
 for(let i=0;i<3;i++){const d=dirs[(rotation+i)%4],length=5+Math.floor(noise(seed+2004,i,0)*5),x=Math.max(2,Math.min(width-3,city.x+d[0]*length)),y=Math.max(2,Math.min(height-3,city.y+d[1]*length));const route=routeTo(key(x,y));if(route)paintRoad(route)}
 for(let i=0;i<4;i++){
  const lots=[];
  for(let y=3;y<height-2;y++)for(let x=15;x<width-2;x++){
   const distance=Math.abs(x-city.x)+Math.abs(y-city.y);if(distance<3||distance>16)continue;
   const cells=[key(x,y),key(x+1,y),key(x,y-1),key(x+1,y-1)];
   if(cells.some(k=>roads.has(k)||reserved.has(k)||!['grass','sand','tree'].includes(world[k].type)))continue;
   if(homes.some(h=>Math.abs(h.x-x)<3&&Math.abs(h.y-y)<3))continue;
   const street=Math.min(...[...roads].map(k=>Math.abs(k%width-x)+Math.abs(Math.floor(k/width)-(y+1))));
   lots.push({x,y,cells,score:street*3+distance*.35+noise(seed+2010+i,x,y)*4});
  }
  lots.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  let chosen=null;
  for(const lot of lots.slice(0,32)){const blocked=new Set([...reserved,...lot.cells]),route=routeTo(key(lot.x,lot.y+1),blocked);if(route){chosen=lot;paintRoad(route);break}}
  if(!chosen)throw Error('無法配置可達的初始住宅');
  for(const k of chosen.cells){reserved.add(k);world[k].type='grass'}
  Object.assign(world[key(chosen.x,chosen.y)],{type:'house',city:'capital',level:1,footprint:1,plannedSize:2});homes.push({x:chosen.x,y:chosen.y});
 }
 // All initial fields are connected to the settlement on walkable ground.
 const reachable=new Set(),queue=[],parents=new Int32Array(world.length);
 function visitFields(){
  reachable.clear();queue.length=0;parents.fill(-1);const start=key(city.x,city.y);parents[start]=start;reachable.add(start);queue.push(start);
  for(let i=0;i<queue.length;i++)for(const [dx,dy]of dirs){const x=queue[i]%width+dx,y=Math.floor(queue[i]/width)+dy,k=key(x,y);if(valid(x,y)&&!reachable.has(k)&&['grass','sand','road','bridge'].includes(world[k].type)){reachable.add(k);parents[k]=queue[i];queue.push(k)}}
 }
 visitFields();
 const fx=city.x+(noise(seed+2020,0,0)-.5)*14,fy=city.y+(noise(seed+2021,0,0)-.5)*12,fields=[];
 for(const k of reachable){const x=k%width,y=Math.floor(k/width),distance=Math.abs(x-city.x)+Math.abs(y-city.y);if(distance<3||distance>17||reserved.has(k)||!['grass','sand'].includes(world[k].type)||homes.some(h=>Math.abs(h.x-x)<=2&&Math.abs(h.y-y)<=2))continue;fields.push({x,y,score:Math.abs(x-fx)+Math.abs(y-fy)+noise(seed+2022,x,y)*5})}
 fields.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);const farms=fields.slice(0,18).map(({x,y})=>({x,y}));
 if(farms.length<18){
  const chosen=new Set(farms.map(p=>key(p.x,p.y))),extra=[];
  for(let k=0;k<world.length;k++){const x=k%width,y=Math.floor(k/width),distance=Math.abs(x-city.x)+Math.abs(y-city.y);if(distance<3||distance>24||chosen.has(k)||reserved.has(k)||!['grass','sand','tree'].includes(world[k].type)||homes.some(h=>Math.abs(h.x-x)<=2&&Math.abs(h.y-y)<=2))continue;extra.push({x,y,score:Math.abs(x-fx)+Math.abs(y-fy)+noise(seed+2024,x,y)*5+(world[k].type==='tree'?4:0)})}
  extra.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
  for(const p of extra){if(farms.length>=18)break;const route=routeTo(key(p.x,p.y));if(route){paintRoad(route);farms.push({x:p.x,y:p.y})}}
  visitFields();
 }
 if(farms.length<18)throw Error('初始農地不足');
 const fieldPaths=new Set();
 for(const {x,y}of farms){const k=key(x,y);roads.delete(k);Object.assign(world[k],{type:'farm',city:'capital',growth:noise(seed+2023,x,y)*100});for(let n=k;parents[n]!==n;n=parents[n]){if(parents[n]<0)throw Error('初始農地不連通');fieldPaths.add(n)}}
 // Nearby natural resources differ by seed. Add only a small bootstrap reserve
 // if a chosen clearing lacks reachable wood or ore, avoiding unplayable seeds.
 for(const [type,min]of [['tree',6],['rock',2]]){
  const nearby=[];for(let k=0;k<world.length;k++){const x=k%width,y=Math.floor(k/width),distance=Math.abs(x-city.x)+Math.abs(y-city.y);if(distance>14||reserved.has(k)||!dirs.some(([dx,dy])=>reachable.has(key(x+dx,y+dy))))continue;nearby.push({k,distance,score:distance+noise(seed+2030,x,y)*5})}
  let count=nearby.filter(({k})=>world[k].type===type).length;nearby.sort((a,b)=>a.score-b.score);
  for(const {k}of nearby)if(count<min&&world[k].type==='grass'&&!roads.has(k)&&!fieldPaths.has(k)){world[k].type=type;count++}
 }
 const spawnPoints=[...roads].filter(k=>k!==key(city.x,city.y)).sort((a,b)=>noise(seed+2040,a,0)-noise(seed+2040,b,0)).slice(0,12).map(k=>({x:k%width,y:Math.floor(k/width)}));
 if(spawnPoints.length<12)for(const k of queue)if(spawnPoints.length<12&&!reserved.has(k)&&['grass','sand','farm'].includes(world[k].type))spawnPoints.push({x:k%width,y:Math.floor(k/width)});
 const counts={water:0,tree:0,rock:0,grass:0,sand:0};for(const t of world)if(Object.hasOwn(counts,t.type))counts[t.type]++;
 return {world,city:{x:city.x,y:city.y},player:{x:city.x,y:city.y},homes,farms,spawnPoints,origin:{generation:5,landscape:p.id,label:p.name,initialResources:counts,roads:roads.size}};
}
root.GenesisWorld={noise,tile,riverPlan,terrainTile,profile,newSeed,start};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
const weatherNames={clear:'晴天',cloud:'陰天',rain:'下雨',storm:'雷陣雨',snow:'下雪',drought:'乾旱'};

const seasonNames=['春季','夏季','秋季','冬季'];

const growthRate={clear:3,cloud:2.5,rain:5,storm:4,snow:.6,drought:.25};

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

function legacyTile(x,y){return GenesisWorld.terrainTile(seed,x,y,1)}

function generateTile(x,y){return terrainVersion===1?legacyTile(x,y):GenesisWorld.tile(seed,x,y,terrainVersion)}

function expandWorld(direction=W<=H*1.7?'east':'south',accept=()=>true) {
  if(!GenesisStream.is(world)&&(W+32)*(H+32)>16384)enableStreamWorld();
  const old=world, width=W, height=H,stream=GenesisStream.store(world);
  if(direction==='east')W+=32;
  else H+=32;
  if(stream)stream.resize(W,H);
  else {world=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)world.push(x<width&&y<height?old[y*width+x]:generateTile(x,y))}
  chunkWorld.rebuild(world,W,H);worldIndexDirty=true;cache={};flows.clear();terrainRevision++;territoryOwner=null;
  let result;
  try{
    result=accept({width,height});
  }finally{
    if(!result){
      W=width;H=height;world=old;if(stream)stream.resize(W,H);
      chunkWorld.rebuild(world,W,H);worldIndexDirty=true;cache={};flows.clear();terrainRevision++;
      territoryOwner=null;
    }
  }
  if(!result)return false;
  lastExpansion=time;
  invalidate();
  note('新區域開放：'+W+' × '+H);
  return result;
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


function enableStreamWorld(){
 if(GenesisStream.is(world))return false;
 world=GenesisStream.fromDense(world,W,H,seed,terrainVersion,GenesisWorld.terrainTile);
 cam.z=Math.max(.15,cam.z);if(godCamera)godCamera.z=Math.max(.15,godCamera.z);
 chunkWorld.rebuild(world,W,H);territoryOwner=null;invalidate();primeCityTerrain();note('已啟用分區載入，既有地形與建設保留。');return true;
}
function ensureExplorable(x,y){
 const stream=GenesisStream.store(world);if(!stream||x<0||y<0||x<W&&y<H)return;
 const width=Math.max(W,Math.ceil((x+33)/32)*32),height=Math.max(H,Math.ceil((y+33)/32)*32);
 stream.resize(width,height);W=width;H=height;chunkWorld.rebuild(world,W,H);territoryOwner=null;invalidate();
}


const primedCityTerrain=new WeakMap();
function primeCityTerrain(){
 const stream=GenesisStream.store(world);if(!stream)return;
 ensureWorldIndex();let primed=primedCityTerrain.get(stream);if(!primed){primed=new Map();primedCityTerrain.set(stream,primed)}
 for(const city of Object.values(cities)){const key=city.x+','+city.y;if(primed.get(city.id)===key)continue;stream.visible(Math.max(0,city.x-16),Math.max(0,city.y-16),32,32);primed.set(city.id,key)}
}
