(function (root) {
  'use strict';
  function create() {
    let states = new WeakMap();
    function sample(entity, now, duration, snap) {
      let s = states.get(entity);
      if (!s) { s = { x: entity.x, y: entity.y, fromX: entity.x, fromY: entity.y, at: now, direction: 'down' }; states.set(entity, s); }
      const interpolate = () => {
        const t = Math.max(0, Math.min(1, (now - s.at) / Math.max(1, duration)));
        return { x: s.fromX + (s.x - s.fromX) * t, y: s.fromY + (s.y - s.fromY) * t, moving: t < 1 && (s.fromX !== s.x || s.fromY !== s.y) };
      };
      if (s.x !== entity.x || s.y !== entity.y) {
        const previous = interpolate(), dx = entity.x - s.x, dy = entity.y - s.y;
        if (Math.abs(dx) + Math.abs(dy) === 1) s.direction = dx ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
        const teleport = snap || Math.abs(dx) + Math.abs(dy) !== 1;
        s.fromX = teleport ? entity.x : previous.x; s.fromY = teleport ? entity.y : previous.y;
        s.x = entity.x; s.y = entity.y; s.at = now;
      }
      return { ...interpolate(), direction: s.direction };
    }
    function face(entity,direction,now=0){
      if(!entity||!['up','down','left','right'].includes(direction))return;
      if(!states.has(entity))sample(entity,now,130,false);
      states.get(entity).direction=direction;
    }
    return { sample, face, reset: () => { states = new WeakMap(); } };
  }
  root.GenesisMotion = { create };
})(typeof window === 'undefined' ? globalThis : window);

// Runtime adapter: extracted without changing function bodies or shared state.
function reachableTiles(){
  const key=activeCity+':reachable';
  if(cache[key])return cache[key];
  const sparse=GenesisStream.is(world),seen=sparse?GenesisStream.sparse(0):new Uint8Array(W*H),queue=[],layout=sparse?constructionLayout():null;
  const add=(x,y)=>{if((!sparse||layout.contains(x,y))&&walk(x,y)&&!seen[y*W+x]){seen[y*W+x]=1;queue.push({x,y})}};
  const city=cities[activeCity];
  if(city)add(city.x,city.y);
  for(const n of npcs)if((n.city||'capital')===activeCity)add(n.x,n.y);
  if(!queue.length){
    const origin=targets('road').reduce((best,p)=>!best||Math.abs(p.x-city.x)+Math.abs(p.y-city.y)<Math.abs(best.x-city.x)+Math.abs(best.y-city.y)?p:best,null);
    if(origin)add(origin.x,origin.y);
  }
  for(let i=0;i<queue.length;i++)for(const [dx,dy] of moves){const x=queue[i].x+dx,y=queue[i].y+dy;if(!seen[y*W+x]&&(!sparse||layout.contains(x,y))&&walk(x,y)){seen[y*W+x]=1;queue.push({x,y})}}
  return cache[key]=seen;
}

function around(t){return moves.map(([dx,dy])=>({x:t.x+dx,y:t.y+dy})).filter(p=>walk(p.x,p.y))}

// One doorway contract is shared by navigation, indoor presence, the guide and
// rendering. Only accepted facade definitions may add directions. Geometry is
// derived from the real footprint; it never creates streets or rewrites saves.
const buildingAccessCache=new WeakMap();
function buildingBaseId(tile){return tile.type==='house'?'house-'+(tile.level||1):isShop(tile.type)||['hall','warehouse'].includes(tile.type)?tile.type:null}
function buildingAccess(point){
 if(!point||!inside(point.x,point.y))return null;
 const tile=at(point.x,point.y),base=buildingBaseId(tile);if(!base)return null;
 const previous=buildingAccessCache.get(tile);
 if(previous&&previous.world===world&&previous.revision===worldRevision&&previous.width===W&&previous.x===point.x&&previous.y===point.y&&previous.base===base)return previous.value;
 const size=tile.footprint||1,middle=Math.floor((size-1)/2),positions={south:{x:point.x+middle,y:point.y+1},east:{x:point.x+size,y:point.y-middle},west:{x:point.x-1,y:point.y-middle},north:{x:point.x+middle,y:point.y-size}},candidates=[];
 for(const direction of ['south','east','west','north']){
  const id=base+(direction==='south'?'-original':'-'+direction+'-original'),definition=GENESIS_ASSETS.buildings[id],entry=positions[direction];
  if(!definition||definition.enabled===false||direction!=='south'&&(!definition.qualityAccepted||definition.facade!==direction)||!inside(entry.x,entry.y)||!walk(entry.x,entry.y))continue;
  if(definition.rearLayer){const layer=GENESIS_ASSETS.buildings[definition.rearLayer.id];if(!layer?.enabled||!layer.qualityAccepted)continue}
  candidates.push({direction,id,entry,road:isRoad(at(entry.x,entry.y).type)});
 }
 const selected=candidates.find(c=>c.road)||candidates[0];
 // An old/edited building with no usable accepted doorway retains its former
 // emergency access. Missing artwork must never strand residents or old saves.
 const value=selected?{base,direction:selected.direction,assetId:selected.id,entry:selected.entry,goals:[selected.entry],fallback:false}:{base,direction:null,assetId:base+'-original',entry:null,goals:null,fallback:true};
 buildingAccessCache.set(tile,{world,revision:worldRevision,width:W,x:point.x,y:point.y,base,value});return value;
}
function approachGoals(target){return buildingAccess(target)?.goals||around(target)}
function atApproachTarget(person,target){const entry=buildingAccess(target)?.entry;return entry?sameHome(person,entry):adjacent(person,target)}
function approach(n,t){if(!t)return false;if(remoteEligible(n)){advanceRemoteResident(n);if(atApproachTarget(n,t))return true;remotePath(n,approachGoals(t));return false}if(atApproachTarget(n,t))return true;path(n,approachGoals(t));return false}

let residentRoutePlans=new WeakMap();
function path(n,goals){if(remoteEligible(n)){remotePath(n,goals);return}simulationStats.plans++;if(!goals.length){travelIntents.delete(n);return;}let entry=goalSignatures.get(goals),sig;if(entry&&entry.width===W)sig=entry.sig;else{sig=goals.map(t=>t.y*W+t.x).sort((a,b)=>a-b).join(',');goalSignatures.set(goals,{width:W,sig})}const sparse=GenesisStream.is(world);if(sparse){const nearest=goals.reduce((a,b)=>Math.abs(a.x-n.x)+Math.abs(a.y-n.y)<=Math.abs(b.x-n.x)+Math.abs(b.y-n.y)?a:b);if(Math.abs(nearest.x-n.x)+Math.abs(nearest.y-n.y)>160){const route=sparseRoute(n,nearest)?.slice(1)||[];travelIntents.set(n,{goals,route,index:1,revision:terrainRevision});if(route[0])Object.assign(n,route[0]);return}sig+='@'+Math.floor(n.x/32)+','+Math.floor(n.y/32)}const previous=residentRoutePlans.get(n),next=previous?.route[previous.index],atPrevious=previous?.route[previous.index-1];if(previous&&previous.signature===sig&&previous.revision===terrainRevision&&atPrevious&&sameHome(n,atPrevious)&&next&&walk(next.x,next.y)&&Math.abs(next.x-n.x)+Math.abs(next.y-n.y)===1){previous.goals=goals;n.x=next.x;n.y=next.y;previous.index++;travelIntents.set(n,previous);simulationStats.routeHits=(simulationStats.routeHits||0)+1;return}let d=flows.get(sig);if(d){flows.delete(sig);flows.set(sig,d)}if(!d){d=sparse?GenesisStream.sparse():new Int32Array(W*H);if(!sparse)d.fill(-1);let q=sparse?[]:new Int32Array(W*H),end=0;if(sparse)d.bounds=navigationBounds(n,goals,32);for(const t of goals){if(!walk(t.x,t.y))continue;let k=t.y*W+t.x;if(d[k]<0){d[k]=0;q[end++]=k}}d.frontier=q;d.head=0;d.tail=end;const maxFlows=sparse?48:Math.max(4,Math.min(512,Math.floor(24*1024*1024/(W*H*8))));while(flows.size>=maxFlows)flows.delete(flows.keys().next().value);flows.set(sig,d)}extendField(d,n);const route=routeFromField(n,d);const intent={goals,route,index:1,revision:terrainRevision,signature:sig};travelIntents.set(n,intent);residentRoutePlans.set(n,intent);moveOnField(n,d)}

function extendField(d,n){const goal=n.y*W+n.x;if(!d.frontier||d[goal]>=0)return;while(d.head<d.tail&&d[goal]<0){const k=d.frontier[d.head++],x=k%W,y=Math.floor(k/W);for(const [dx,dy] of moves){const a=x+dx,b=y+dy,j=b*W+a;if(d[j]<0&&inNavigationBounds(d.bounds,a,b)&&walk(a,b)){d[j]=d[k]+1;d.frontier[d.tail++]=j}}}if(d.head===d.tail)d.frontier=null}

function moveOnField(n,d){extendField(d,n);let best=d[n.y*W+n.x];if(best===0)return;for(const [dx,dy] of moves){let x=n.x+dx,y=n.y+dy,value=d[y*W+x];if(value>=0&&(best<0||value<best)&&walk(x,y)){n.x=x;n.y=y;return}}}

function routeFromField(n,d){const result=[];let x=n.x,y=n.y,best=d[y*W+x];if(best<0)return result;while(best>0){let next=null;for(const [dx,dy] of moves){const a=x+dx,b=y+dy,value=d[b*W+a];if(value>=0&&value<best&&walk(a,b)){next={x:a,y:b};break}}if(!next)break;result.push(next);x=next.x;y=next.y;best=d[y*W+x]}return result}

function travel(){for(const n of npcs){if(animalOwnsResident(n))continue;if(n.remoteJourney)continue;const intent=travelIntents.get(n);if(intent){if(intent.revision!==terrainRevision){path(n,intent.goals);continue}const next=intent.route[intent.index];if(next){if(walk(next.x,next.y)&&Math.abs(n.x-next.x)+Math.abs(n.y-next.y)===1){n.x=next.x;n.y=next.y;intent.index++}else path(n,intent.goals)}}else if(n.shop&&shops[n.shop]&&n.action.startsWith('經營')){if(!atApproachTarget(n,shops[n.shop]))path(n,approachGoals(shops[n.shop]))}else if(n.home&&['回家休息','休息','退休生活','在住宅附近成長'].includes(n.action)){if(!atApproachTarget(n,n.home))path(n,approachGoals(n.home))}else if((n.action==='探索'||n.action==='採集野生食材及纖維')&&Math.random()<.2){const [dx,dy]=moves[Math.floor(Math.random()*4)];if(walk(n.x+dx,n.y+dy)){n.x+=dx;n.y+=dy}}}updateLocalFreightPositions()}

function adjacent(n,t){return Math.abs(n.x-t.x)+Math.abs(n.y-t.y)<=1}

function navigationBounds(n,goals,padding=24){const points=[n,...goals];return {left:Math.max(0,Math.min(...points.map(p=>p.x))-padding),top:Math.max(0,Math.min(...points.map(p=>p.y))-padding),right:Math.min(W-1,Math.max(...points.map(p=>p.x))+padding),bottom:Math.min(H-1,Math.max(...points.map(p=>p.y))+padding)}}
function inNavigationBounds(box,x,y){return !box||x>=box.left&&x<=box.right&&y>=box.top&&y<=box.bottom}
// A* bounds work by visited nodes rather than allocating the virtual map area.
// An interrupted/unreachable route leaves cargo in place and can be retried.
function sparseRoute(from,to,excluded=new Set()){
 if(!from||!to||!walk(from.x,from.y)||!walk(to.x,to.y))return null;
 const start=from.y*W+from.x,end=to.y*W+to.x,parents=new Map([[start,start]]),distance=new Map([[start,0]]),heap=[];
 const estimate=(x,y)=>Math.abs(x-to.x)+Math.abs(y-to.y);
 const push=(key,score)=>{let i=heap.length;heap.push({key,score});while(i){const p=(i-1)>>1;if(heap[p].score<=score)break;heap[i]=heap[p];i=p}heap[i]={key,score}};
 const pop=()=>{const first=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].score<heap[c].score)c++;if(heap[c].score>=last.score)break;heap[i]=heap[c];i=c}heap[i]=last}return first};
 const budget=Math.max(8192,Math.min(131072,estimate(from.x,from.y)*24));let visits=0;push(start,estimate(from.x,from.y));
 while(heap.length&&visits++<budget){const {key,score}=pop(),x=key%W,y=Math.floor(key/W),cost=distance.get(key);if(score!==cost+estimate(x,y))continue;if(key===end){const result=[];for(let k=end;;k=parents.get(k)){result.push({x:k%W,y:Math.floor(k/W)});if(k===start)break}return result.reverse()}
  for(const [dx,dy]of moves){const a=x+dx,b=y+dy,k=b*W+a;if(!inside(a,b)||excluded.has(k)||(distance.get(k)??Infinity)<=cost+1||!walk(a,b))continue;distance.set(k,cost+1);parents.set(k,key);push(k,cost+1+estimate(a,b))}
 }
 return null;
}
