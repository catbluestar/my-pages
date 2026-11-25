(function(root){
'use strict';
function create(){let types=new Map(),lamps=new Set(),width=0;const stats={rebuilds:0,scanned:0};return {
 stats,
 rebuild(world,w){types=new Map();lamps=new Set();width=w;for(let i=0;i<world.length;i++){const t=world[i];if(!types.has(t.type))types.set(t.type,[]);types.get(t.type).push(i);if(t.streetLamp)lamps.add(i)}stats.rebuilds++;stats.scanned+=world.length},
 cells(type){return type==='road'?[...(types.get('road')||[]),...(types.get('bridge')||[])].sort((a,b)=>a-b):(types.get(type)||[])},
 positions(type,owner,city){return this.cells(type).filter(i=>owner(i%width,Math.floor(i/width))===city).map(i=>({x:i%width,y:Math.floor(i/width)}))},
 lamps(){return [...lamps]},lamp(x,y,on){const key=y*width+x;if(on)lamps.add(key);else lamps.delete(key)}
};}
root.GenesisWorldIndex={create};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function ensureWorldIndex(){if(worldIndexDirty){worldIndex.rebuild(world,W);worldIndexDirty=false}return worldIndex}

function targets(type,ready=false){const key=activeCity+':'+type;let list=cache[key];if(!list)cache[key]=list=ensureWorldIndex().positions(type,cityAt,activeCity);return ready?list.filter(t=>at(t.x,t.y).growth>=100):list}
