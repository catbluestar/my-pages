const fs=require('node:fs'),assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
(async()=>{
 const sync=create(31),asyncWorld=create(31),fixture=fs.readFileSync('tests/fixtures/large-town.js','utf8');
 for(const g of [sync,asyncWorld]){g.run(fixture);g.run("makeStressTown('full');minutePart=9");}
 let clock=0;asyncWorld.sandbox.performance.now=()=>++clock;
 sync.run('advanceMinute()');const cash=asyncWorld.run('GenesisCommerce.worldCash(snapshot())');const pending=asyncWorld.run('advanceMinuteAsync()');let observations=0;
 while(asyncWorld.run('simulationBusy')){
  assert.equal(asyncWorld.run('activeCity'),'capital','each yield restores active-city accounts');assert.equal(asyncWorld.run('shopDirectoryDepth'),0,'shop query guard is restored before every browser yield');assert.equal(asyncWorld.run('npcs.length'),1000,'all residents remain visible between slices');assert.equal(asyncWorld.run('GenesisCommerce.worldCash(snapshot())'),cash,'no temporary city account duplication or lost wages');
  asyncWorld.run('draw();refresh()');observations++;await new Promise(r=>setTimeout(r,0));
 }
 await pending;assert(observations>8,'large cities must yield within their own resident update');assert.equal(asyncWorld.run('JSON.stringify(snapshot())'),sync.run('JSON.stringify(snapshot())'),'interleaved rendering and cooperative scheduling preserve the full world model');assert(asyncWorld.run('GenesisCivilization.validState(snapshot())'));
 console.log('Cooperative1000/8city: yielded inside cities, all NPCs restored,original cash conserved and exact sync model despite interleaved render passed; observations='+observations);
})().catch(e=>{console.error(e);process.exitCode=1});
