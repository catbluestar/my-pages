(function(root){
'use strict';
const SIZE=32;
function create(){const chunks=new Map();let width=0,height=0,rows=[],stream=null;
 return {get chunks(){return stream?stream.chunks:chunks},
 rebuild(world,w,h){stream=root.GenesisStream?.store(world)||null;if(stream){width=w;height=h;chunks.clear();rows=[];return}chunks.clear();rows=[];width=w;height=h;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const cx=Math.floor(x/SIZE),cy=Math.floor(y/SIZE),key=cx+','+cy;let chunk=chunks.get(key);if(!chunk){chunk={x:cx,y:cy,tiles:new Array(SIZE*SIZE)};chunks.set(key,chunk);(rows[cy]??=[])[cx]=chunk}chunk.tiles[(y%SIZE)*SIZE+x%SIZE]=world[y*w+x]}},
 get(x,y){if(stream)return stream.get(x,y);if(x<0||y<0||x>=width||y>=height)return undefined;return rows[Math.floor(y/SIZE)]?.[Math.floor(x/SIZE)]?.tiles[(y%SIZE)*SIZE+x%SIZE]},
 visible(x,y,w,h){if(stream)return stream.visible(x,y,w,h);const result=[];for(let cy=Math.max(0,Math.floor(y/SIZE));cy<=Math.floor(Math.min(height-1,y+h)/SIZE);cy++)for(let cx=Math.max(0,Math.floor(x/SIZE));cx<=Math.floor(Math.min(width-1,x+w)/SIZE);cx++){const c=chunks.get(cx+','+cy);if(c)result.push(c)}return result}
 };
}
root.GenesisChunks={SIZE,create};
})(typeof window==='undefined'?globalThis:window);

// Sparse terrain keeps only a bounded LRU of generated chunks. Player/NPC
// changes live separately, so eviction never discards buildings or goods.
(function(root){
'use strict';
const stores=new WeakMap(),SIZE=32,MAX=96,unsafe=new Set(['__proto__','constructor','prototype']);
const validTypes=new Set(['grass','water','sand','road','bridge','farm','pasture','warehouse','tree','house','rock','fence','wall','hall','building-part','bakery','smith','market','tailor','inn','library','school','clinic']);
function dimensions(w,h){return Number.isSafeInteger(w)&&Number.isSafeInteger(h)&&w>0&&h>0&&Number.isSafeInteger(w*h)}
function valid(d){
 if(!d||d.version!==1||!dimensions(d.width,d.height)||!Number.isSafeInteger(d.seed)||d.seed<0||![1,2,3,4,5].includes(d.terrainVersion)||!Array.isArray(d.patches))return false;
 const seen=new Set();for(const p of d.patches){if(!p||!Number.isSafeInteger(p.x)||!Number.isSafeInteger(p.y)||p.x<0||p.y<0||p.x>=d.width||p.y>=d.height||!p.values||Array.isArray(p.values)||typeof p.values!=='object'||!Array.isArray(p.removed)||Object.keys(p.values).some(k=>unsafe.has(k))||p.removed.some(k=>typeof k!=='string'||unsafe.has(k))||p.values.type!=null&&!validTypes.has(p.values.type))return false;const key=p.x+','+p.y;if(seen.has(key))return false;seen.add(key)}return true;
}
function create(meta,generator,dense=null){
 if(!valid(meta))throw Error('分區世界資料不符');
 let width=meta.width,height=meta.height,revision=0;
 const listeners=new Set();const chunks=new Map(),dirty=new Map(),patches=new Map(meta.patches.map(p=>[p.x+','+p.y,p]));
 const visualVersions=new Map(),visualFields=new Set(['type','streetLamp','level','footprint','anchorX','anchorY','bridgeAxis','shade','forestPlot','urbanRole','urbanFeature','urbanObstacle','urbanHub']);
 function markVisual(x,y){
  // Surface corner masks read diagonal neighbors too. Visit each affected
  // chunk once; ordinary interior edits need one stamp rather than five.
  for(let cy=Math.floor(Math.max(0,y-1)/SIZE);cy<=Math.floor(Math.min(height-1,y+1)/SIZE);cy++)for(let cx=Math.floor(Math.max(0,x-1)/SIZE);cx<=Math.floor(Math.min(width-1,x+1)/SIZE);cx++){
   const key=cx+','+cy;visualVersions.set(key,(visualVersions.get(key)||0)+1);
  }
 }
 const stats={loads:0,evictions:0,limit:MAX};
 const inBounds=(x,y)=>Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<width&&y<height;
 const keyOf=(x,y)=>x+','+y;
 function base(x,y){return generator(meta.seed,x,y,meta.terrainVersion)}
 function delta(target,x,y){const original=base(x,y),values={},removed=[];for(const k of Object.keys(original))if(!Object.hasOwn(target,k))removed.push(k);for(const [k,v]of Object.entries(target))if(!Object.hasOwn(original,k)||v!==original[k])values[k]=v;return {x,y,values,removed}}
 function changed(target,x,y){const p=delta(target,x,y),key=keyOf(x,y);if(Object.keys(p.values).length||p.removed.length)dirty.set(key,{x,y,target,proxy:wrapped.get(target)});else dirty.delete(key)}
 const wrapped=new WeakMap();
 function wrap(target,x,y){if(wrapped.has(target))return wrapped.get(target);const proxy=new Proxy(target,{set(t,k,v){if(typeof k==='string'&&unsafe.has(k))throw Error('不合法的地塊欄位');if(t[k]!==v){t[k]=v;dirty.set(keyOf(x,y),{x,y,target:t,proxy:wrapped.get(t)});if(visualFields.has(k))markVisual(x,y);if(['type','city','streetLamp'].includes(k))revision++;for(const listener of listeners)listener(x,y,wrapped.get(t),true)}return true},deleteProperty(t,k){if(Object.hasOwn(t,k)){delete t[k];changed(t,x,y);if(visualFields.has(k))markVisual(x,y);revision++;for(const listener of listeners)listener(x,y,wrapped.get(t),true)}return true}});wrapped.set(target,proxy);return proxy}
 function tile(x,y){const key=keyOf(x,y),saved=dirty.get(key);if(saved)return saved.proxy;let target=base(x,y);const p=patches.get(key);if(p){for(const k of p.removed)delete target[k];Object.assign(target,p.values);patches.delete(key)}const proxy=wrap(target,x,y);if(p)changed(target,x,y);return proxy}
 function chunk(cx,cy){const key=keyOf(cx,cy);let c=chunks.get(key);if(c){chunks.delete(key);chunks.set(key,c);return c}
  c={x:cx,y:cy,tiles:new Array(SIZE*SIZE)};for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const a=cx*SIZE+x,b=cy*SIZE+y;if(inBounds(a,b))c.tiles[y*SIZE+x]=tile(a,b)}
  while(chunks.size>=MAX){chunks.delete(chunks.keys().next().value);stats.evictions++;revision++}chunks.set(key,c);stats.loads++;revision++;for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const a=cx*SIZE+x,b=cy*SIZE+y,t=c.tiles[y*SIZE+x];if(t)for(const listener of listeners)listener(a,b,t,dirty.has(keyOf(a,b)))}return c;
 }
 function get(x,y){if(!inBounds(x,y))return undefined;const saved=dirty.get(keyOf(x,y));if(saved)return saved.proxy;if(patches.has(keyOf(x,y)))return tile(x,y);return inBounds(x,y)?chunk(Math.floor(x/SIZE),Math.floor(y/SIZE)).tiles[(y%SIZE)*SIZE+x%SIZE]:undefined}
 // Iterate materialized cells plus persistent changes, never the virtual area.
 function* entries(){const seen=new Set();for(const [key,p]of patches){if(!dirty.has(key)){const value=tile(p.x,p.y);dirty.set(key,{x:p.x,y:p.y,target:value,proxy:value})}}
  for(const d of dirty.values()){const i=d.y*width+d.x;seen.add(i);yield [i,d.proxy]}
  for(const c of [...chunks.values()])for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const a=c.x*SIZE+x,b=c.y*SIZE+y,i=b*width+a,t=c.tiles[y*SIZE+x];if(t&&!seen.has(i)){seen.add(i);yield [i,t]}}
 }
 // Display-only traversal never materializes saved patches or generates chunks.
 function* displayEntries(){
  for(const d of dirty.values())yield [d.y*width+d.x,d.target.type];
  for(const [key,p]of patches)if(!dirty.has(key)){let type=Object.hasOwn(p.values,'type')?p.values.type:p.removed.includes('type')?undefined:base(p.x,p.y).type;yield [p.y*width+p.x,type]}
  for(const c of [...chunks.values()])for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const a=c.x*SIZE+x,b=c.y*SIZE+y,t=c.tiles[y*SIZE+x],key=keyOf(a,b);if(t&&!dirty.has(key)&&!patches.has(key))yield [b*width+a,t.type]}
 }
 function peek(x,y){const key=keyOf(x,y),d=dirty.get(key);if(d)return d.proxy;const p=patches.get(key);if(p){const t=base(x,y);for(const k of p.removed)delete t[k];return Object.assign(t,p.values)}return base(x,y)}
 function encode(){const list=[...patches.values()];for(const d of dirty.values()){const p=delta(d.target,d.x,d.y);if(Object.keys(p.values).length||p.removed.length)list.push(p)}list.sort((a,b)=>a.y-b.y||a.x-b.x);return {version:1,width,height,seed:meta.seed,terrainVersion:meta.terrainVersion,patches:JSON.parse(JSON.stringify(list))}}
 const api={chunks,stats,get,peek,base,entries,displayEntries,encode,visualRevision(cx,cy){return visualVersions.get(cx+','+cy)||0},stockAt(x,y){const key=keyOf(x,y),d=dirty.get(key);if(d)return d.target.stock;const p=patches.get(key);return p?.removed.includes('stock')?undefined:p?.values.stock??24},modified(type){for(const p of [...patches.values()])tile(p.x,p.y);return [...dirty.values()].filter(d=>d.target.type===type).map(d=>({x:d.x,y:d.y,tile:d.proxy}))},subscribe(listener){listeners.add(listener);for(const [i,t]of entries()){const x=i%width,y=Math.floor(i/width);listener(x,y,t,dirty.has(keyOf(x,y)))}return ()=>listeners.delete(listener)},get revision(){return revision},get width(){return width},get height(){return height},resize(w,h){if(!dimensions(w,h))throw Error('世界尺寸超出可精確表示範圍');width=w;height=h;chunks.clear();revision++},visible(x,y,w,h){const list=[];for(let cy=Math.max(0,Math.floor(y/SIZE));cy<=Math.floor(Math.min(height-1,y+h)/SIZE);cy++)for(let cx=Math.max(0,Math.floor(x/SIZE));cx<=Math.floor(Math.min(width-1,x+w)/SIZE);cx++)list.push(chunk(cx,cy));return list}};
 const iterator=()=> (function*(){for(const [,t]of entries())yield t})();
 const array=new Proxy([],{get(target,key){if(key==='length')return width*height;if(key===Symbol.iterator||key==='values')return iterator;if(key==='entries')return entries;if(key==='toJSON')return ()=>[];
  if(typeof key==='string'&&/^\d+$/.test(key)){const i=Number(key);return i<width*height?get(i%width,Math.floor(i/width)):undefined}
  if(['map','filter','some','every','find','findIndex','forEach'].includes(key))return (fn,thisArg)=>{const result=[];for(const [i,t]of entries()){const v=fn.call(thisArg,t,i,array);if(key==='map')result.push(v);else if(key==='filter'&&v)result.push(t);else if(key==='some'&&v)return true;else if(key==='every'&&!v)return false;else if(key==='find'&&v)return t;else if(key==='findIndex'&&v)return i}return key==='some'?false:key==='every'?true:key==='find'?undefined:key==='findIndex'?-1:key==='forEach'?undefined:result};
  if(key==='reduce')return function(fn,initial){let value=initial,has=arguments.length>1;for(const [i,t]of entries()){if(!has){value=t;has=true}else value=fn(value,t,i,array)}if(!has)throw TypeError('empty world reduction');return value};
  return Reflect.get(target,key)},set(target,key,value){if(typeof key==='string'&&/^\d+$/.test(key)){const i=Number(key),x=i%width,y=Math.floor(i/width);if(!inBounds(x,y)||!value||typeof value!=='object')throw Error('地塊位置不符');const p=wrap(value,x,y);markVisual(x,y);dirty.set(keyOf(x,y),{x,y,target:value,proxy:p});const c=chunk(Math.floor(x/SIZE),Math.floor(y/SIZE));c.tiles[(y%SIZE)*SIZE+x%SIZE]=p;revision++;for(const listener of listeners)listener(x,y,p,true);return true}throw Error('串流地圖請使用座標及resize修改')}});
 stores.set(array,api);
 if(dense){for(let i=0;i<dense.length;i++){const t=dense[i],x=i%width,y=Math.floor(i/width),p=delta(t,x,y);if(Object.keys(p.values).length||p.removed.length){const proxy=wrap(t,x,y);dirty.set(keyOf(x,y),{x,y,target:t,proxy})}}}
 return array;
}
function fromDense(world,width,height,seed,terrainVersion,generator){return create({version:1,width,height,seed,terrainVersion,patches:[]},generator,world)}
function sparse(defaultValue=-1){const values=new Map();return new Proxy({values},{get:(t,k)=>typeof k==='string'&&/^\d+$/.test(k)?(values.get(Number(k))??defaultValue):t[k],set:(t,k,v)=>{if(typeof k==='string'&&/^\d+$/.test(k))values.set(Number(k),v);else t[k]=v;return true}})}
root.GenesisStream={create,fromDense,valid,store:world=>stores.get(world),is:world=>stores.has(world),sparse,view(data){if(!data?.streamWorld||stores.has(data.world))return data?.world;if(!valid(data.streamWorld)||data.W!==data.streamWorld.width||data.H!==data.streamWorld.height||data.seed!==data.streamWorld.seed||(data.terrainVersion||1)!==data.streamWorld.terrainVersion)throw Error('分區世界與存檔資料不符');return create(data.streamWorld,root.GenesisWorld.terrainTile)}};
})(typeof window==='undefined'?globalThis:window);
