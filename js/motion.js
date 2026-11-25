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
    return { sample, reset: () => { states = new WeakMap(); } };
  }
  root.GenesisMotion = { create };
})(typeof window === 'undefined' ? globalThis : window);

// Runtime adapter: extracted without changing function bodies or shared state.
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

function path(n,goals){simulationStats.plans++;if(!goals.length){travelIntents.delete(n);return;}let entry=goalSignatures.get(goals),sig;if(entry&&entry.width===W)sig=entry.sig;else{sig=goals.map(t=>t.y*W+t.x).sort((a,b)=>a-b).join(',');goalSignatures.set(goals,{width:W,sig})}let d=flows.get(sig);if(d){flows.delete(sig);flows.set(sig,d)}if(!d){d=new Int32Array(W*H);d.fill(-1);let q=new Int32Array(W*H),end=0;for(const t of goals){if(!walk(t.x,t.y))continue;let k=t.y*W+t.x;if(d[k]<0){d[k]=0;q[end++]=k}}d.frontier=q;d.head=0;d.tail=end;const maxFlows=Math.max(4,Math.min(512,Math.floor(24*1024*1024/(W*H*8))));while(flows.size>=maxFlows)flows.delete(flows.keys().next().value);flows.set(sig,d)}extendField(d,n);const route=routeFromField(n,d);travelIntents.set(n,{goals,route,index:1,revision:terrainRevision});moveOnField(n,d)}

function extendField(d,n){const goal=n.y*W+n.x;if(!d.frontier||d[goal]>=0)return;while(d.head<d.tail&&d[goal]<0){const k=d.frontier[d.head++],x=k%W,y=Math.floor(k/W);for(const [dx,dy] of moves){const a=x+dx,b=y+dy,j=b*W+a;if(walk(a,b)&&d[j]<0){d[j]=d[k]+1;d.frontier[d.tail++]=j}}}if(d.head===d.tail)d.frontier=null}

function moveOnField(n,d){extendField(d,n);let best=d[n.y*W+n.x];if(best===0)return;for(const [dx,dy] of moves){let x=n.x+dx,y=n.y+dy;if(walk(x,y)&&d[y*W+x]>=0&&(best<0||d[y*W+x]<best)){n.x=x;n.y=y;return}}}

function routeFromField(n,d){const result=[];let x=n.x,y=n.y,best=d[y*W+x];if(best<0)return result;while(best>0){let next=null;for(const [dx,dy] of moves){const a=x+dx,b=y+dy;if(walk(a,b)&&d[b*W+a]>=0&&d[b*W+a]<best){next={x:a,y:b};break}}if(!next)break;result.push(next);x=next.x;y=next.y;best=d[y*W+x]}return result}

function travel(){for(const n of npcs){const intent=travelIntents.get(n);if(intent){if(intent.revision!==terrainRevision){path(n,intent.goals);continue}const next=intent.route[intent.index];if(next){if(walk(next.x,next.y)&&Math.abs(n.x-next.x)+Math.abs(n.y-next.y)===1){n.x=next.x;n.y=next.y;intent.index++}else path(n,intent.goals)}}else if(n.shop&&shops[n.shop]&&n.action.startsWith('經營')){if(!adjacent(n,shops[n.shop]))path(n,around(shops[n.shop]))}else if(n.home&&['回家休息','休息','退休生活','在住宅附近成長'].includes(n.action)){if(!adjacent(n,n.home))path(n,around(n.home))}else if((n.action==='探索'||n.action==='採集野生食材及纖維')&&Math.random()<.2){const [dx,dy]=moves[Math.floor(Math.random()*4)];if(walk(n.x+dx,n.y+dy)){n.x+=dx;n.y+=dy}}}updateLocalFreightPositions()}

function adjacent(n,t){return Math.abs(n.x-t.x)+Math.abs(n.y-t.y)<=1}
