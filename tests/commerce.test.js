const assert=require('node:assert/strict');require('../js/city.js');const C=GenesisCommerce;
const shop={type:'smith',cash:6,sales:0},c=C.ensure(shop,0);for(let i=1;i<=5;i++){C.record(shop,'maintenance',2);const report=C.review(shop,i*144,30);assert(report)}assert.equal(c.status,'closed');assert.equal(c.closedPopulation,30);assert.equal(c.history.length,5);assert.equal(C.review(shop,6*144,30),null);assert(C.reopen(shop,6*144));assert(!C.reopen(shop,6*144));assert.equal(c.status,'open');
C.record(shop,'sales',30);C.record(shop,'purchases',12);C.record(shop,'wages',2);C.record(shop,'foreignRevenue',10);shop.sales=3;shop.cash=30;C.review(shop,7*144,30);assert.equal(c.history.at(-1).cashFlow,16);assert.equal(c.history.at(-1).foreignRevenue,10);
for(let i=8;i<40;i++)C.review(shop,i*144,30);assert.equal(c.history.length,14);
const publicSchool={type:'school',cash:0,sales:0};for(let i=0;i<20;i++)C.review(publicSchool,i*144,30);assert.notEqual(publicSchool.commerce.status,'closed','public education is not a private-profit bankruptcy');
assert.equal(C.validState({shops:{s:shop}}),true);const bad=structuredClone(shop);bad.commerce.period.wages=-1;assert.equal(C.validState({shops:{s:bad}}),false);
console.log('commerce lifecycle: bounded daily accounts, actual cash-flow states, closure/reopen guard and public-service protection passed');
