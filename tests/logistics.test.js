const assert=require('node:assert/strict');require('../js/economy.js');const L=GenesisLogistics;
const city={id:'capital'},state=L.ensure(city),stock={food:40,wood:20,ore:5,fiber:8,feed:3},buyer={id:'bakery',cash:50};
const start=structuredClone(stock),from={kind:'reserve',id:'capital',x:1,y:1},to={kind:'shop',id:'bakery',x:4,y:1};
let shipment=L.order(city,stock,from,to,{food:20,wood:5},0,buyer);
assert.equal(L.sum(shipment.goods),12);assert.equal(stock.food,28);assert.equal(buyer.cash+shipment.escrow,50);
assert(!L.pickup(shipment,{id:7,x:1,y:1}));assert(L.assign(state,shipment,7));assert(!L.pickup(shipment,{id:7,x:3,y:3}));assert(L.pickup(shipment,{id:7,x:1,y:1}));assert(!L.pickup(shipment,{id:7,x:1,y:1}));
const target={};assert.equal(L.deliver(state,shipment,target,{id:7,x:1,y:1}),null);const result=L.deliver(state,shipment,target,{id:7,x:3,y:1});assert.equal(result.units,12);assert.equal(result.cost,12);assert.equal(target.food+stock.food,start.food);assert.equal(buyer.cash+result.cost,50);assert.equal(L.deliver(state,shipment,target,{id:7,x:3,y:1}),null);L.prune(state);assert.equal(state.shipments.length,0);
// Death drops the same cargo at the actual last position; a different carrier recovers it.
shipment=L.order(city,stock,from,to,{wood:8},10,buyer);L.assign(state,shipment,7);L.pickup(shipment,{id:7,x:1,y:1});L.drop(shipment,{x:2,y:1});assert.equal(shipment.from.kind,'roadside');assert.equal(shipment.status,'waiting');assert.equal(stock.wood+shipment.goods.wood,20);assert(L.assign(state,shipment,8));assert(L.pickup(shipment,{id:8,x:2,y:1}));
// A closed shop is refunded once. Goods must still physically return to reserve.
const before=buyer.cash;assert(L.cancel(shipment,from,buyer));assert.equal(buyer.cash-before,8);assert(!L.cancel(shipment,from,buyer));assert.equal(stock.wood,12);const returned=L.deliver(state,shipment,stock,{id:8,x:2,y:1});assert(returned.returning);assert.equal(stock.wood,20);assert.equal(returned.cost,0);
// Quote respects real units, money and carrying capacity; no negative/fractional stock.
assert.deepEqual(L.quote({ore:10},{ore:10},5,12),{goods:{ore:2},cost:4});assert.equal(L.order(city,stock,from,to,{food:100},11,{cash:0,id:'bakery'}),null);
const wh=L.warehouse('capital-warehouse-1',5,5);wh.stock.food=318;state.warehouses.push(wh);assert.equal(L.space(state,wh),2);
console.log('local logistics: physical pickup/arrival, no duplicate delivery, escrow/refund, dropped-cargo recovery and capacity conservation passed');
