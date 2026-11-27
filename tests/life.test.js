const assert=require('node:assert/strict');require('../js/village.js');const L=GenesisLife;
const person=(id,age=25)=>({id,age,health:100,energy:90,personality:'family',socialNeed:30,skill:0,affinity:0,parents:[],home:{x:2,y:2}});
const a=person(1),b=person(2),child=person(3,8);L.ensure(a);L.ensure(b);a.relations[2]=45;b.relations[1]=45;
for(let day=0;day<3;day++)L.review([a,b,child],()=>6,day);assert.equal(a.partnerId,2);assert.equal(b.partnerId,1);assert.deepEqual(child.guardianIds,[1,2]);assert.deepEqual(L.parents([a,b,child],()=>6),[1,2]);assert.equal(L.validState({npcs:[a,b,child]}),true);
const before=a.courtshipDays;L.review([a,b,child],()=>6,2);assert.equal(a.courtshipDays,before);
L.review([a,child],()=>6,3);assert.equal(a.partnerId,null);assert.equal(a.widowedDay,3);assert.deepEqual(child.guardianIds,[1]);
const teen=person(4,16),adult=person(5);L.ensure(teen);L.ensure(adult);teen.relations[5]=100;adult.relations[4]=100;for(let day=0;day<10;day++)L.review([teen,adult],()=>6,day);assert.equal(teen.partnerId,null);assert.equal(adult.partnerId,null);
const siblings=[person(7),person(8)];siblings.forEach(n=>{n.parents=[90];L.ensure(n)});siblings[0].relations[8]=100;siblings[1].relations[7]=100;for(let day=0;day<10;day++)L.review(siblings,()=>6,day);assert.equal(siblings[0].partnerId,null);
const worker={...person(10),personality:'diligent',socialNeed:100};assert.equal(L.choose(worker,{workNeeded:true,urgent:true,routine:'work',children:false,library:false,day:0}).activity,'work');assert.notEqual(L.choose(worker,{workNeeded:false,urgent:false,routine:'leisure',children:false,library:true,day:0}).activity,'work');worker.energy=10;assert.equal(L.choose(worker,{workNeeded:true,routine:'work'}).activity,'rest');
console.log('life: adult mutual households, child guardians/orphan recovery, kinship protection, bounded relationships and needs-based choices passed');

// One adult can finish building trust before the other. Progress remains at
// three until both are ready; historical v0.12 values migrate without loss.
{const a=person(40),b=person(41);L.ensure(a);L.ensure(b);a.relations[41]=60;b.relations[40]=60;a.courtshipPeer=41;b.courtshipPeer=40;a.courtshipDays=3;b.courtshipDays=1;L.review([a,b],()=>6,1);assert.equal(a.partnerId,null);assert.equal(a.courtshipDays,3);assert.equal(b.courtshipDays,2);assert(L.validState({npcs:[a,b]}));L.review([a,b],()=>6,2);assert.equal(a.partnerId,41);assert.equal(b.partnerId,40);a.courtshipDays=6;assert(!L.validState({gameVersion:'0.13',npcs:[a,b]}));assert(L.validState({gameVersion:'0.12',npcs:[a,b]}));L.ensure(a);assert.equal(a.courtshipDays,3);assert(L.validState({gameVersion:'0.13',npcs:[a,b]}));}
