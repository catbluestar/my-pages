const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');const context={};vm.createContext(context);for(const f of ['js/worldgen.js','js/chunks.js'])vm.runInContext(fs.readFileSync(f,'utf8'),context);const {GenesisWorld:terrain,GenesisStream:S,GenesisChunks:C}=context;
for(const version of [1,2,3,4,5]){
 const w=64,h=32,seed=517,dense=Array.from({length:w*h},(_,i)=>terrain.terrainTile(seed,i%w,Math.floor(i/w),version));dense[33]={...dense[33],type:'farm',cropId:'wheat',growth:53};dense[44]={...dense[44],ranch:{animals:[{id:1,health:100}]}};
 const world=S.fromDense(dense,w,h,seed,version,terrain.terrainTile),store=S.store(world);assert(Array.isArray(world));assert.equal(world.length,w*h);assert.deepEqual(JSON.parse(JSON.stringify(world[33])),dense[33]);store.resize(200000,100000);
 for(let i=0;i<115;i++)store.get(256+i*32,64);
 assert.equal(store.chunks.size,96);assert(store.stats.evictions>=19);assert.deepEqual(JSON.parse(JSON.stringify(store.get(100500,4123))),JSON.parse(JSON.stringify(terrain.terrainTile(seed,100500,4123,version))));
 store.get(44,0).ranch.animals[0].health=72;store.get(33,0).growth=74;const saved=JSON.parse(JSON.stringify(store.encode()));assert.equal(saved.patches.length,2);const before=JSON.stringify(saved);store.visible(10000,2000,90,90);assert.equal(JSON.stringify(store.encode()),before,'reading terrain never changes serialized world');
 const restored=S.create(saved,terrain.terrainTile),back=S.store(restored);assert.equal(back.get(33,0).growth,74);assert.equal(back.get(44,0).ranch.animals[0].health,72);const index=C.create();index.rebuild(restored,200000,100000);assert.equal(index.get(33,0),back.get(33,0));assert(world.filter(t=>t.type==='farm').length>=1);
 assert(!S.valid({...saved,width:Infinity}));assert(!S.valid({...saved,patches:[...saved.patches,saved.patches[0]]}));assert(!S.valid({...saved,patches:[{x:0,y:0,values:JSON.parse('{"__proto__":{"evil":true}}'),removed:[]}]}));
}
console.log('sparse terrain: four legacy generators, bounded load/eviction, nested changes, huge virtual bounds, unchanged read snapshots and validation passed');
