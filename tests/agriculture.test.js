const assert=require('node:assert/strict');
require('../js/city.js');const A=GenesisAgriculture;
assert.equal(Object.keys(A.crops).length,10);assert.equal(Object.keys(A.livestock).length,5);
assert.equal(GenesisCity.zoneFor('pasture'),'agriculture');
const harvests=[];
for(const id of Object.keys(A.crops)){
 const tile={cropId:id,growth:100},result=A.harvest(tile,4);assert.equal(tile.growth,0);assert.equal(A.harvest(tile,4),null);
 assert(result.food>0||result.feed>0);assert.equal(result.food>0,id!=='fodder');harvests.push(result);
 assert(A.growth(tile,0,100)>0);
}
assert.equal(A.harvest({growth:100},4).food,4,'legacy wheat remains usable');
assert(A.growth({cropId:'rice'},1,100)>A.growth({cropId:'rice'},1,20));
assert(A.growth({cropId:'tomato'},1,100)>A.growth({cropId:'tomato'},3,100));
const counts={};for(let i=0;i<10;i++){const id=A.choose(counts,73+i,false,0);counts[id]=(counts[id]||0)+1}assert.equal(Object.keys(counts).length,10);
assert.equal(A.choose({wheat:3,rice:2},9,true,0),'fodder');
for(const species of Object.keys(A.livestock)){
 const pen=A.createPen(species,'test-'+species),d=A.livestock[species];assert.equal(pen.animals.length,2);assert(!A.cull(pen),'breeding pair protected');
 let consumed=0,births=0;pen.feed=1000;const before=pen.feed;
 for(let i=0;i<d.gestation+1;i++){const r=A.tickPen(pen,100);consumed+=r.feedUsed;births+=r.births}
 assert(births>0);assert(Math.abs(before-pen.feed-consumed)<.0001,'feed accounting includes birth cost');
 assert(pen.animals.length<=d.capacity);
 if(d.product){assert(pen.products[d.product]>0);const expectedMax=Math.floor((d.gestation+1)/d.period)*d.quantity*(species==='sheep'?2:1);assert(pen.products[d.product]<=expectedMax,'males must not lay eggs or yield milk')}
 const collected=A.collect(pen);assert.equal(A.collect(pen).food,0);assert.equal(A.collect(pen).fiber,0);
 assert(collected.food>=0&&collected.fiber>=0);
 pen.animals.at(-1).age=d.mature;assert(A.cull(pen));assert.equal(pen.animals.length,2);assert.equal(A.collect(pen).food,d.meat*3);
 pen.feed=0;pen.products=A.emptyProducts();const oldCount=pen.animals.length;
 for(let i=0;i<500;i++)A.tickPen(pen,100);
 assert(pen.animals.length<=oldCount);assert(Object.values(pen.products).every(n=>n===0),'unfed animals do not make products');
 assert(pen.animals.every(n=>n.hunger>80&&n.health<100));
}
const city={};const a=A.ensureCity(city);a.feed=12;assert.equal(A.ensureCity(city).feed,12);
const world=Array.from({length:4},()=>({type:'building-part',anchorX:0,anchorY:1}));world[2]={type:'pasture',footprint:2,ranch:A.createPen('cow','capital-1')};
const valid={W:2,H:2,world,cities:{capital:city},player:{feed:0,cropChoice:'carrot',livestockChoice:'cow'}};
assert(A.validState(valid));assert(A.validState({world:[{type:'farm',growth:20}],player:{},cities:{}}));
for(const modify of [d=>d.player.feed=-1,d=>d.player.cropChoice='__proto__',d=>d.world[2].ranch.species='toString',d=>d.world[2].ranch.animals.push(null),d=>d.world[2].ranch.animals[0].cycle=Infinity,d=>d.cities.capital.agriculture.feed=NaN,d=>d.world[0].anchorX=1]){
 const copy=JSON.parse(JSON.stringify(valid));modify(copy);assert.equal(A.validState(copy),false);
}
assert.equal(A.createPen('__proto__','bad'),null);
console.log('ten crops, seasonal/water yield, five livestock, feed/birth/production conservation, protected breeding and migration: passed');
