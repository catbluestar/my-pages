const assert=require('node:assert/strict');const {run,el}=require('./helpers/game-vm.cjs')(41);
(async()=>{
run("paused=true;for(const n of npcs){n.health=50;n.hunger=70}food=10;wood=200;ore=30;treasury=500;cities.capital.governance.lastDecisionDay=-1;updateCityGovernance()");assert.equal(run('cities.capital.governance.priority'),'health');assert.equal(run('policy.services'),'high');assert.equal(run('cities.capital.governance.metrics.hungry'),12);assert.equal(run('cities.capital.governance.metrics.health'),50);
run('time=1000');assert.equal(run("shopBlocker('clinic',{wood,ore,food,governance:cities.capital.governance},12)"),'');
// Manual policy edits are respected at the next review, not silently overwritten.
el('taxPolicy').value='low';el('taxPolicy').onchange();assert.equal(run('cities.capital.governance.mode'),'manual');run('time+=144;updateCityGovernance()');assert.equal(run('policy.tax'),'low');
// Per-city autonomy changes the selected city only.
run("syncCity();cities.east=GenesisCivilization.city('east','東城',60,12);cities.east.food=10;cities.east.treasury=0;const capitalTax=policy.tax");assert(run("setGovernanceMode('east','auto')"));assert.equal(run('cities.east.policy.tax'),'high');assert.equal(run('policy.tax'),run('capitalTax'));assert.equal(run('cities.capital.policy.tax'),'low');
// Legacy saves retain manual policy choices, while new worlds opt into autonomy.
run("delete cities.capital.governance;initializeGovernance(false)");assert.equal(run('cities.capital.governance.mode'),'manual');assert(run("setGovernanceMode('capital','auto')"));assert.equal(run('cities.capital.governance.mode'),'auto');
el('saveSlot').value='slot1';await el('save').onclick();run('init()');await el('load').onclick();assert.equal(el('saveStatus').textContent,'讀取成功');assert.equal(run('cities.capital.governance.mode'),'auto');assert.equal(run('cities.east.governance.mode'),'auto');assert(run('GenesisCivilization.validState(snapshot())'));
console.log('governance: measured food/health/housing/jobs, actual autonomous policy/clinic priority, manual override, independent cities and saved decisions passed');
})().catch(e=>{console.error(e);process.exitCode=1});
