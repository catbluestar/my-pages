const assert=require('node:assert/strict'),{run}=require('./helpers/game-vm.cjs')(7);
run(`init({seed:5});paused=true;enableStreamWorld();ensureWorldIndex();
 const originalHeight=H,originalWidth=W,stream=GenesisStream.store(world),originalSnapshot=JSON.stringify(snapshot());
 stream.resize(W,H+32);H+=32;chunkWorld.rebuild(world,W,H);invalidate();ensureWorldIndex();
 let extraTree=null;
 for(let y=originalHeight+2;y<Math.min(H,originalHeight+18)&&!extraTree;y++)for(let x=24;x<Math.min(W,60);x++){
  const tile=at(x,y);if(tile.type==='tree'){extraTree={x,y};break}
 }
 if(!extraTree)throw Error('fixture requires a generated tree in the temporary southern region');
 const seenDuringProbe=targets('tree').some(p=>p.x===extraTree.x&&p.y===extraTree.y);`);
assert(run('seenDuringProbe'));
run(`stream.resize(W,originalHeight);H=originalHeight;chunkWorld.rebuild(world,W,H);invalidate();
 const afterRollback=targets('tree'),outsideAfterRollback=afterRollback.filter(p=>!inside(p.x,p.y));`);
assert.equal(run('outsideAfterRollback.length'),0,'height-only rollback must remove temporary indexed terrain');
assert(run('afterRollback.every(p=>at(p.x,p.y)?.type===\'tree\')'));
assert.equal(run('W'),run('originalWidth'));
assert(run('JSON.stringify(snapshot())===originalSnapshot'),'temporary read-only probe and rollback must preserve the entire saved world');
assert(run('GenesisStream.valid(snapshot().streamWorld)'));
assert(run('GenesisCivilization.validState(snapshot())'));
console.log('Streaming index: temporary south expansion, generated clean tree discovery, height-only rollback, valid resource coordinates and save');
