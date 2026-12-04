'use strict';
const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
const {run}=create(7);
// This is a synthetic catalog, not a natural-population/performance claim.
run(`paused=true;shops={};for(let i=0;i<600;i++)shops['branch-'+i]={type:i%2?'library':'market',city:i%3?'capital':'other',stock:{food:2},commerce:{status:i%7?'open':'closed'}};shops.library={city:'capital',stock:{study:1}};invalidate();const catalogBefore=shopDirectoryStats.rebuilds,scanBefore=shopDirectoryStats.scanned;`);
for(let i=0;i<200;i++){
 assert(run(`JSON.stringify(ofType('market'))===JSON.stringify(Object.keys(shops).filter(id=>(shops[id].type||id)==='market'))`));
 assert(run(`JSON.stringify(localOfType('library'))===JSON.stringify(Object.keys(shops).filter(id=>(shops[id].type||id)==='library'&&(shops[id].city||'capital')===activeCity&&shops[id].commerce?.status!=='closed'))`));
}
assert.equal(run('shopDirectoryStats.rebuilds-catalogBefore'),1,'all residents share a catalog build');
assert.equal(run('shopDirectoryStats.scanned-scanBefore'),601,'each shop scanned once, not per resident');
run(`const checksBeforeBatch=shopDirectoryStats.keyChecks;withShopDirectory(()=>{for(let i=0;i<1000;i++){localOfType('library');ofType('market')}})`);
assert.equal(run('shopDirectoryStats.keyChecks-checksBeforeBatch'),1,'validate keys once for a synchronous resident batch');
assert.equal(run('shopDirectoryDepth'),0,'query scope never leaks to browser callbacks');
assert.throws(()=>run(`withShopDirectory(()=>{throw Error('expected batch interruption')})`),/expected batch interruption/);
assert.equal(run('shopDirectoryDepth'),0,'errors restore the directory guard');
run(`ofType('market').reverse();localOfType('library').length=0`);
assert.equal(run(`ofType('market')[0]`),'branch-0','returned arrays cannot corrupt stable tie order');
assert(run(`localOfType('library').includes('library')`),'legacy type inferred from ID');
run(`shops['branch-1'].commerce.status='closed'`);
assert.equal(run(`localOfType('library').includes('branch-1')`),false,'closing takes effect within the same tick');
run(`shops['branch-1'].commerce.status='open'`);
assert(run(`localOfType('library').includes('branch-1')`),'reopening takes effect within the same tick');
run(`activeCity='other'`);
assert(run(`localOfType('market').every(id=>shops[id].city==='other'&&shops[id].commerce.status!=='closed')`));
run(`activeCity='capital';shops['branch-1'].type='market';time++`);
assert(run(`ofType('market').includes('branch-1')`),'tick refresh detects changed legacy membership');
run(`shops['branch-1'].city='other';invalidate(false)`);
assert.equal(run(`localOfType('market').includes('branch-1')`),false,'world edit invalidates city membership');
run(`shops={market:{type:'market',city:'capital',stock:{food:1}}}`);
assert.equal(run(`ofType('market').join(',')`),'market','replacing a world invalidates the old catalog');
run(`shops.extra={type:'market',city:'capital',stock:{food:1}}`);
assert.equal(run(`ofType('market').join(',')`),'market,extra','same-tick insertion refreshes an existing type');
run(`delete shops.market`);
assert.equal(run(`localOfType('market').join(',')`),'extra','same-tick removal refreshes city membership');
run(`delete shops.extra;shops.replacement={type:'library',city:'capital',stock:{study:1}}`);
assert.equal(run(`localOfType('market').length`),0,'same-size replacement cannot retain removed membership');
assert.equal(run(`ofType('library').join(',')`),'replacement','same-size replacement indexes new IDs');

// Actual construction must publish a new branch immediately, even after a
// directory has been queried during the current simulation tick.
run(`init({terrainVersion:4});paused=true;for(const t of world){t.type='grass';t.zone='auto';delete t.urbanRole;delete t.urbanFeature;delete t.streetLamp;delete t.plannedSize}for(let x=0;x<W;x++)at(x,12).type='road';for(const n of npcs){n.x=24;n.y=12;n.home=null}wood=300;food=400;invalidate();const paidCash=GenesisCommerce.worldCash(snapshot());ofType('market');localOfType('market');`);
assert(run(`buildShop('market')`));
assert.equal(run(`localOfType('market').join(',')`),'market');
assert.equal(run(`GenesisCommerce.worldCash(snapshot())`),run('paidCash'),'construction funding remains a real transfer');
run(`const paidSave=JSON.stringify(snapshot());ofType('market');init({seed:1})`);
assert.equal(run(`ofType('market').length`),0,'new game clears old membership');
run(`applySavedRecord({name:'catalog round trip',data:JSON.parse(paidSave)})`);
assert.equal(run(`ofType('market').join(',')`),'market');
assert(run(`GenesisCivilization.validState(snapshot())`));

// Test the navigation boundaries and real changed obstruction, including the
// square's well on an otherwise passable road. No cached passability can outlive
// an edit, and dense/streamed worlds use the same observable walk rules.
for(const streamed of [false,true]){
 run(`init({terrainVersion:4});paused=true;${streamed?'enableStreamWorld();':''}Object.assign(at(20,12),{type:'road',urbanObstacle:false});invalidate();`);
 assert(run('walk(20,12)'));run('at(20,12).urbanObstacle=true;invalidate()');assert.equal(run('walk(20,12)'),false);
 run(`at(20,12).urbanObstacle=false;at(20,12).type='water';invalidate()`);assert.equal(run('walk(20,12)'),false);
 run(`at(20,12).type='bridge';invalidate()`);assert(run('walk(20,12)'));
 for(const point of ['-1,0','0,-1','W,0','0,H'])assert.equal(run(`walk(${point})`),false);
 run(`globalThis.traveler=npcs[0];traveler.x=20;traveler.y=12;for(let x=19;x<=25;x++)for(let y=10;y<=14;y++)Object.assign(at(x,y),{type:'grass',urbanObstacle:false});Object.assign(at(22,12),{type:'road',urbanObstacle:true});invalidate();path(traveler,[{x:24,y:12}]);for(let i=0;i<12;i++)travel();`);
 assert(run('traveler.x===24&&traveler.y===12'),'route reaches goal around the well');
 assert(run('!travelIntents.get(traveler).route.some(p=>p.x===22&&p.y===12)'),'route does not cross public obstacle');
}
console.log('Hot paths: one shared601-shop scan, stable ties/legacy types, live close/reopen, cross-city/new game/save/construction membership; exact navigation obstruction and boundary behavior in dense+stream passed. Synthetic catalog is not natural-growth evidence.');
