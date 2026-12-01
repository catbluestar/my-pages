const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
const {run}=create(7);
run(`init({seed:5});paused=true;for(const t of world)Object.assign(t,{type:'grass',zone:'auto',growth:0,stock:24});shops={};for(const n of npcs){n.home=null;n.x=24;n.y=12}player.x=24;player.y=12;invalidate()`);
const original=run('JSON.stringify(world)');
run(`tool='lake';terrainEditor.size=5;beginTerrainStroke(8,20);finishTerrainStroke()`);
assert(run("world.some(t=>t.type==='water')&&world.some(t=>t.type==='sand')"));assert.equal(run('terrainEditor.history.length'),1);
assert(run('undoTerrain()'));assert.equal(run('JSON.stringify(world)'),original);assert(run('undoTerrain(true)'));
const changed=run('JSON.stringify(world)');run(`at(8,20).stock=23`);const conflict=run('JSON.stringify(world)');assert.equal(run('undoTerrain()'),false);assert.equal(run('JSON.stringify(world)'),conflict,'undo cannot erase subsequent world changes');assert.notEqual(changed,conflict);
run(`resetTerrainHistory();tool='island';terrainEditor.size=3;for(let y=23;y<=25;y++)for(let x=3;x<=5;x++)at(x,y).type='water';invalidate();beginTerrainStroke(4,24);finishTerrainStroke()`);
assert.equal(run('at(4,24).type'),'grass');
run('npcs[0].x=4;npcs[0].y=24');assert.equal(run('undoTerrain()'),false,'undo cannot flood an island now occupied by a resident');assert.equal(run('at(4,24).type'),'grass');
run('npcs[0].x=24;npcs[0].y=12');assert(run('undoTerrain()'));assert.equal(run('at(4,24).type'),'water');
// Existing buildings, people and access corridors are protected by broad brushes.
run(`placeBuilding(9,10,'capital','house',1);at(9,10).plannedSize=2;tool='water';terrainEditor.size=5;beginTerrainStroke(9,10);finishTerrainStroke()`);
assert.equal(run('at(9,10).type'),'house');assert.notEqual(run('at(24,12).type'),'water');
run(`resetTerrainHistory();zoneBrush='commercial';beginTerrainStroke(30,20);finishTerrainStroke()`);assert.equal(run('at(30,20).zone'),'commercial');assert(run('undoTerrain()'));assert.equal(run('at(30,20).zone'),'auto');run(`zoneBrush='';enableStreamWorld();tool='tree';terrainEditor.size=3;beginTerrainStroke(32,24);finishTerrainStroke()`);assert.equal(run('at(32,24).type'),'tree');assert(run('undoTerrain()'));assert.equal(run('at(32,24).type'),'grass');
// The only buildable home lies west of the old fixed x=15 boundary. Its street
// must turn east around the future 2x2 footprint to reach the existing road.
run(`init({seed:5});paused=true;cities.capital.x=12;cities.capital.y=12;for(const t of world)Object.assign(t,{type:'grass',zone:'green'});shops={};for(const n of npcs){n.home=null;n.x=12;n.y=12}player.x=12;player.y=12;for(let y=12;y<=16;y++)Object.assign(at(12,y),{type:'road',zone:'auto'});for(let x=8;x<12;x++)at(x,16).zone='auto';for(let y=14;y<=15;y++)for(let x=8;x<=9;x++)at(x,y).zone='residential';wood=19;invalidate();updateCityGrowthPlan()`);
const before=run('JSON.stringify(world)');assert.equal(run("construct('house',16)"),null);assert.equal(run('wood'),19);assert.equal(run('JSON.stringify(world)'),before);
run(`wood=20;const built=construct('house',16);syncCity()`);assert.equal(run('built.x'),8);assert.equal(run('built.y'),15);assert.equal(run('wood'),0);assert.equal(run('cities.capital.growth.roadsBuilt'),4);assert(run("[8,9,10,11].every(x=>at(x,16).type==='road')"));
assert(run('GenesisCivilization.validState(snapshot())'));assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);
assert(run(`cityGrowthDemand(16,16,100,100,20,0,true,true,0).housing===100`));
console.log('City sandbox: protected lake/island/zoning brushes, atomic conflict-safe undo, streaming, organic paid streets west of x15 and demand passed');
