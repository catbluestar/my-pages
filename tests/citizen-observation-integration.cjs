'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),create=require('./helpers/game-vm.cjs');
require('../js/city.js');
{
 const data={cities:{capital:{id:'capital',treasury:12,finance:{externalGold:3},logistics:{shipments:[{escrow:2}]}},other:{id:'other',treasury:20,finance:{externalGold:2},logistics:{shipments:[{escrow:1}]}}},npcs:[{money:5},{city:'other',money:8}],shops:{s:{cash:7},t:{city:'other',cash:11}},player:{gold:9,contract:{city:'capital',reward:4}}},before=JSON.stringify(data),a=GenesisCivic.accountBreakdown(data,'capital'),b=GenesisCivic.accountBreakdown(data,'other');
 assert.equal(a.cityTotal,33);assert.equal(a.playerWallet,9);assert.equal(b.cityTotal,42);assert.equal(a.worldTotal,84);assert.equal(a.cityTotal+b.cityTotal+a.playerWallet,a.worldTotal);assert.equal(a.worldTotal,GenesisCommerce.worldCash(data));assert.equal(JSON.stringify(data),before,'partition query cannot modify accounts');
}
for(const stream of[false,true]){
 const {run,el}=create(12),raw=fs.readFileSync(path.resolve('../town-polish-review-v024/normal-four-forms/woodland-seed-12/normal-village-save.json'),'utf8');run('applySavedRecord({name:"正常43人村",data:'+raw+'});paused=true');if(stream)run('enableStreamWorld()');
 run('selected=npcs.find(n=>n.job===\'伐木工\');globalThis.queryBefore=JSON.stringify(snapshot());globalThis.queryRandom=Math.random;Math.random=()=>{throw Error(\'read-only citizen query consumed simulation RNG\')};');
 run('for(let i=0;i<1000;i++){citizenObservation(selected);GenesisCivic.accountBreakdown({cities,npcs,shops,player},\'capital\');renderCitizenObservation()}');assert(run('JSON.stringify(snapshot())===queryBefore'));
 run('Math.random=queryRandom;globalThis.locateBefore=JSON.stringify(snapshot());mode=\'god\'');assert(run('locateObservedCitizen(\'resident\')'));assert.equal(run('cam.x'),run('selected.x+.5'));assert(run('locateObservedCitizen(\'home\')'));assert.equal(run('cam.x'),run('selected.home.x+.5'));assert(run('JSON.stringify({...snapshot(),cam:JSON.parse(locateBefore).cam})===locateBefore'),'camera buttons preserve saved world');
 run('selected=npcs.find(n=>n.shop);globalThis.queryBefore=JSON.stringify(snapshot())');assert(run('locateObservedCitizen(\'work\')'));assert.equal(run('cam.x'),run('shops[selected.shop].x+.5'));assert(run('JSON.stringify({...snapshot(),cam:JSON.parse(queryBefore).cam})===queryBefore'),'only existing saved camera changes');assert(run('citizenObservation({...selected})===null'),'stale resident object not followed after loading');
 for(const flag of['jumping','simulationBusy','transitioning']){run(flag+'=true');assert.equal(run('locateObservedCitizen(\'resident\')'),false);run(flag+'=false')}
 run('mode=\'player\'');assert.equal(run('locateObservedCitizen(\'home\')'),false);run('mode=\'god\';selected=null;renderCitizenObservation()');assert(el('citizenHomeLocate').disabled&&el('citizenWorkLocate').disabled);
 run('globalThis.closedBefore=JSON.stringify(snapshot());Math.random=()=>{throw Error(\'fund report RNG\')};');el('treasuryDistribution').open=true;run('renderTreasuryDistribution(cities.capital)');assert(el('treasuryDistributionReport').textContent.includes('全世界總金額 2010 G'));assert(run('JSON.stringify(snapshot())===closedBefore'));run('Math.random=queryRandom');assert(run('GenesisCivilization.validState(snapshot())'));
}
console.log('Citizen observation: actual resident/route/home/shop,1000pure queries, stale-reference guards, no-RNG camera-only controls, all locks, dense+stream and real account partition passed');
