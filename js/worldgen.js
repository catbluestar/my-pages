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
root.GenesisWorld={noise,tile,riverPlan,terrainTile};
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
