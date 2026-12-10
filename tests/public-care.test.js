'use strict';
const assert=require('node:assert/strict');require('../js/city.js');
const C=GenesisCity,G=GenesisCivic;
function sum(shops,treasury){return treasury+Object.values(shops).reduce((v,s)=>v+s.cash,0)}
const shops={clinic:{type:'clinic',cash:0,sales:0,stock:{care:0}},bakery:{type:'bakery',cash:120,sales:0,stock:{bread:0}}},before=sum(shops,0),daily=C.daily(shops,0,{tax:'high',services:'high'},'health');
assert.equal(daily.tax,17);assert.equal(daily.spent,12);assert.equal(shops.clinic.publicCareCredit,12);assert.equal(shops.clinic.publicCareFunded,12);assert.equal(shops.clinic.cash,10);assert.equal(sum(shops,daily.treasury),before);assert(GenesisCommerce.validState({shops}));
const m={population:1598,foodDays:20,health:52,capacity:1604,homeless:0,working:1400,adults:1500,openShops:100,riskShops:0,clinics:15,schools:15,treasury:67};assert.equal(G.decide(m).services,'high');assert.equal(G.decide({...m,treasury:0}).services,'normal');assert.equal(G.decide(m).priority,'health');
assert.equal(G.decide({...m,health:85,careNeed:300}).priority,'health','mean health must not hide a group still needing care');assert.equal(G.decide({...m,health:85,careNeed:10}).priority,'finance');
const empty={clinic:{type:'clinic',cash:0,sales:0,stock:{care:0}}},zero=C.daily(empty,0,{tax:'normal',services:'normal'},'health');assert.equal(zero.spent,0);assert.equal(zero.treasury,0);assert(!Object.hasOwn(empty.clinic,'publicCareCredit'),'no unpaid entitlement from no grant');
const city={policy:{tax:'low',services:'low'},governance:{mode:'manual',priority:'finance',lastDecisionDay:-1,reasons:[],history:[]}};assert.equal(G.apply(city,m,1),false);assert.deepEqual(city.policy,{tax:'low',services:'low'});
for(const mutate of[d=>d.clinic.publicCareCredit=-1,d=>d.clinic.publicCareCredit=C.publicCareCap+1,d=>d.clinic.publicCareFunded=1,d=>d.clinic.publicCareVisits=.5,d=>d.clinic.type='bakery']){const bad=structuredClone(shops);mutate(bad);assert.equal(GenesisCommerce.validState({shops:bad}),false)}
const rich={clinic:{type:'clinic',cash:0,sales:0,stock:{care:0}}};let treasury=1000;for(let i=0;i<20;i++)treasury=C.daily(rich,treasury,{tax:'low',services:'high'}).treasury;assert.equal(rich.clinic.publicCareCredit,C.publicCareCap);assert(rich.clinic.publicCareFunded>C.publicCareCap);assert.equal(sum(rich,treasury),1000);assert(GenesisCommerce.validState({shops:rich}));
console.log('Public care: real paid grants only, health tax collection before prioritized clinics, reachable budget, manual policy, credit cap/backing/schema and currency conservation passed');
