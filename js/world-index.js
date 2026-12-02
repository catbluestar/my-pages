(function(root){
'use strict';
// Streamed cities retain resource/building coordinates, never unloaded terrain
// objects. Chunk loads and edits update this index incrementally. Clean terrain
// outside city service areas is irrelevant to settlement work and is evicted.
function streamingIndex(){
 let source=null,release=null,width=0,height=0,options={},building=false,ownership=null;
 const records=new Map(),types=new Map(),cities=new Map(),lights=new Set(),versions=new Map();
 const keys=type=>type==='road'?['road','bridge']:[type];
 const changed=(city,type)=>{const key=city+':'+type;versions.set(key,(versions.get(key)||0)+1)};
 const typeSet=type=>{if(!types.has(type))types.set(type,new Set());return types.get(type)};
 const citySet=(city,type)=>{if(!cities.has(city))cities.set(city,new Map());const map=cities.get(city);if(!map.has(type))map.set(type,new Set());return map.get(type)};
 function remove(record){typeSet(record.type).delete(record.index);citySet(record.city,record.type).delete(record.index);lights.delete(record.index);changed(record.city,record.type)}
 function add(record){record.index=record.y*width+record.x;typeSet(record.type).add(record.index);citySet(record.city,record.type).add(record.index);if(record.lamp)lights.add(record.index);changed(record.city,record.type)}
 function update(x,y,tile,dirty){
  const key=x+','+y,old=records.get(key),explicit=tile.city||null,lamp=!!tile.streetLamp;
  if(old&&old.type===tile.type&&old.explicit===explicit&&old.lamp===lamp)return;
  if(!dirty&&!old&&options.relevant&&!options.relevant(x,y))return;
  if(['grass','water','sand','building-part'].includes(tile.type)&&!lamp){if(old){if(!building)remove(old);records.delete(key)}return}
  if(old&&!building)remove(old);
  const record={x,y,type:tile.type,explicit,city:explicit||options.owner?.(x,y)||'capital',lamp};records.set(key,record);if(!building)add(record);
 }
 return {
  attach(stream,w,settings){const same=source===stream,reindex=!same||width!==w||height!==stream.height||ownership!==settings.ownership;width=w;height=stream.height;options=settings;ownership=settings.ownership;
   if(!same){release?.();records.clear();source=stream;building=true;release=stream.subscribe(update);building=false}
   if(reindex){types.clear();cities.clear();lights.clear();versions.clear();for(const [key,record]of records){if(record.x>=w||record.y>=stream.height){records.delete(key);continue}if(!record.explicit)record.city=options.owner?.(record.x,record.y)||'capital';add(record)}}
  },
  close(){release?.();source=null;release=null;records.clear();types.clear();cities.clear();lights.clear();versions.clear()},
  cells(type){return keys(type).flatMap(t=>[...(types.get(t)||[])]).sort((a,b)=>a-b)},
  positions(type,city){return keys(type).flatMap(t=>[...(cities.get(city)?.get(t)||[])]).sort((a,b)=>a-b).map(i=>({x:i%width,y:Math.floor(i/width)}))},
  claimedPositions(type,city){return this.positions(type,city).filter(p=>records.get(p.x+','+p.y)?.explicit===city)},
  lamps:()=>[...lights],lamp(x,y,on){const i=y*width+x;if(on)lights.add(i);else lights.delete(i)},
  revision(type,city){return keys(type).map(t=>versions.get(city+':'+t)||0).join(',')},
  get size(){return records.size}
 };
}
function create(){let types=new Map(),lamps=new Set(),width=0,owners=new Map(),streamed=null;const stats={rebuilds:0,scanned:0};return {
 stats,
 rebuild(world,w,options={}){
  const stream=root.GenesisStream?.store(world);
  if(stream){streamed??=streamingIndex();streamed.attach(stream,w,options);width=w;stats.rebuilds++;return}
  streamed?.close();streamed=null;types=new Map();lamps=new Set();owners=new Map();width=w;let scanned=0;for(const [i,t]of world.entries()){scanned++;if(t.city)owners.set(i,t.city);if(!types.has(t.type))types.set(t.type,[]);types.get(t.type).push(i);if(t.streetLamp)lamps.add(i)}stats.rebuilds++;stats.scanned+=scanned;
 },
 cells(type){return streamed?streamed.cells(type):type==='road'?[...(types.get('road')||[]),...(types.get('bridge')||[])].sort((a,b)=>a-b):(types.get(type)||[])},
 positions(type,owner,city){return streamed?streamed.positions(type,city):this.cells(type).filter(i=>(owners.get(i)||owner(i%width,Math.floor(i/width)))===city).map(i=>({x:i%width,y:Math.floor(i/width)}))},
 claimedPositions(type,city){return streamed?streamed.claimedPositions(type,city):this.cells(type).filter(i=>owners.get(i)===city).map(i=>({x:i%width,y:Math.floor(i/width)}))},
 revision(type,city){return streamed?streamed.revision(type,city):''},
 lamps(){return streamed?streamed.lamps():[...lamps]},lamp(x,y,on){if(streamed)return streamed.lamp(x,y,on);const key=y*width+x;if(on)lamps.add(key);else lamps.delete(key)},
 get indexedCoordinates(){return streamed?.size||0}
};}
root.GenesisWorldIndex={create};
})(typeof window==='undefined'?globalThis:window);

function ensureWorldIndex(){
 if(worldIndexDirty){worldIndex.rebuild(world,W,{ownership:Object.keys(cities).join('|'),owner:territoryAt,relevant:(x,y)=>{const city=cities[territoryAt(x,y)];return city&&Math.abs(city.x-x)+Math.abs(city.y-y)<=64}});worldIndexDirty=false}
 return worldIndex;
}
function targets(type,ready=false){
 const index=ensureWorldIndex(),key=activeCity+':'+type,revision=index.revision(type,activeCity);let list=cache[key];
 if(!list||cache[key+':revision']!==revision){cache[key+':revision']=revision;cache[key]=list=index.positions(type,territoryAt,activeCity)}
 return ready?list.filter(t=>at(t.x,t.y).growth>=100):list;
}
