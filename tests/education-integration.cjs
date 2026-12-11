'use strict';
const assert=require('node:assert/strict'),create=require('./helpers/game-vm.cjs');
require('../js/city.js');
const C=GenesisCity,G=GenesisCivic;
const students=[{id:1,age:30,city:'capital',shop:'near',x:3,y:3},{id:2,age:40,city:'capital',shop:'far',x:20,y:3},{id:3,age:9,city:'capital',home:{x:4,y:4},x:4,y:5},{id:4,age:12,city:'capital',home:{x:5,y:4},x:5,y:5},{id:5,age:18,city:'capital',home:{x:4,y:4}}];
const stores={near:{type:'school',city:'capital',x:3,y:2,owner:1,cash:0,sales:0,stock:{lesson:0}},far:{type:'school',city:'capital',x:20,y:2,owner:2,cash:0,sales:0,stock:{lesson:0}}};
const before=JSON.stringify({students,stores}),random=Math.random;Math.random=()=>{throw Error('education planning used world RNG')};const plan=G.educationPlan(students,stores);Math.random=random;
assert.deepEqual(plan,{schools:[{id:'near',pupils:2}]});assert.equal(JSON.stringify({students,stores}),before);
for(const mutate of[(r,s)=>r[0].age=65,(r,s)=>r[0].age=17,(r,s)=>r[0].shop=null,(r,s)=>r[0].city='foreign',(r,s)=>s.near.commerce={status:'closed'}]){const r=structuredClone(students),s=structuredClone(stores);mutate(r,s);assert.deepEqual(G.educationPlan(r,s),{schools:[{id:'far',pupils:r[0].age===17?3:2}]})}
const metric=G.measure({food:100,treasury:0},students,Object.values(stores),10);assert.equal(metric.students,2);assert.equal(metric.unfundedSchools,2);assert.equal(G.decide({...metric,health:100,careNeed:0}).services,'normal','actual school need must not be cut to zero by an impossible per-capita reserve');
const manual={policy:{tax:'low',services:'low'},governance:{mode:'manual',priority:'finance',lastDecisionDay:-1,reasons:[],history:[]}};assert.equal(G.apply(manual,metric,1),false);assert.deepEqual(manual.policy,{tax:'low',services:'low'});
const sum=(s,t)=>t+Object.values(s).reduce((n,sh)=>n+sh.cash,0);
// Even when health is urgent and the tax-paying private shop is listed last,
// two actual pupils' schools retain a small operating balance; clinics receive
// only the actual remaining funds. No created cash or fictitious paid lesson.
for(const priority of ['health','finance']){
 const s={clinic:{type:'clinic',cash:0,sales:0,stock:{care:0}},a:{type:'school',cash:0,sales:0,stock:{lesson:0}},b:{type:'school',cash:0,sales:0,stock:{lesson:0}},bakery:{type:'bakery',cash:120,sales:0,stock:{bread:0}}},initial=sum(s,0),p={schools:[{id:'a',pupils:9},{id:'b',pupils:3}]},r=C.daily(s,0,{tax:'high',services:'high'},priority,p);
 assert.equal(r.tax,17);assert(s.a.cash>=1&&s.b.cash>=1);assert(r.schoolGrants>=6);assert.equal(r.schoolsSupported,2);assert(s.clinic.publicCareCredit>0);assert.equal(sum(s,r.treasury),initial);assert(GenesisCommerce.validState({shops:s}));assert.equal(s.a.stock.lesson,0,'a grant alone does not create a class');
}
for(const cash of [0,2,3]){const s={school:{type:'school',cash:0,sales:0,stock:{lesson:0}}},r=C.daily(s,cash,{tax:'high',services:'normal'},'finance',{schools:[{id:'school',pupils:1}]});assert.equal(sum(s,r.treasury),cash);assert.equal(s.school.cash,cash===3?1:0);assert.equal(s.school.stock.lesson,0)}
{const s=structuredClone(stores),r=C.daily(s,50,{tax:'normal',services:'low'},'finance');assert.equal(r.spent,0);assert.equal(sum(s,r.treasury),50);assert.equal(s.near.cash,0,'manual low subsidy remains zero')}
for(const stream of [false,true]){
 const {run}=create(7);
 run(`init({seed:7,terrainVersion:4});paused=true;
 for(let y=12;y<=19;y++)for(let x=20;x<=30;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',city:'capital',stock:24,shade:.5})}
 for(let x=16;x<=30;x++)at(x,17).type='road';placeBuilding(24,16,'capital','school',1);placeBuilding(29,12,'capital','bakery',1);at(29,13).type='road';
 const teacher=npcs[0],pupil=npcs[1],baker=npcs[2];Object.assign(teacher,{age:32,shop:'school',job:'教師',city:'capital',x:24,y:17,home:{x:17,y:15},action:'經營學校',health:100,energy:100,hunger:5});Object.assign(pupil,{age:9,shop:null,job:'學童',city:'capital',x:17,y:16,home:{x:17,y:15},learn:0,lastLesson:-144,health:100,energy:100,hunger:5});Object.assign(baker,{age:32,shop:'bakery',job:'麵包師',city:'capital',x:29,y:13,action:'經營麵包店',health:100,energy:100,hunger:5});
 shops={school:{type:'school',city:'capital',x:24,y:16,owner:teacher.id,cash:0,sales:0,stock:{lesson:0}},bakery:{type:'bakery',city:'capital',x:29,y:12,owner:baker.id,cash:10,sales:0,stock:{bread:0},materials:{food:30}}};food-=30;treasury-=10;treasury+=pupil.money;pupil.money=0;const reserve=treasury-30;treasury=30;npcs[11].money+=reserve;time=143;minutePart=9;invalidate();syncCity();const original2010=GenesisCommerce.worldCash(snapshot());const educationPracticeBefore=teacher.profession.actions;const originalCollectFees=collectPrivateBusinessUpkeep;let feeCalls=0,feePaid=0,schoolBeforeFees=null;collectPrivateBusinessUpkeep=()=>{feeCalls++;schoolBeforeFees=shops.school.cash;const cash=shops.bakery.cash;originalCollectFees();feePaid+=cash-shops.bakery.cash};`);
 if(stream)run('enableStreamWorld()');
 assert.equal(run('original2010'),2010);assert.equal(run('GenesisCivic.educationPlan(npcs,shops).schools[0].id'),'school');
 const positions=new Set();let passed=false;
 for(let minute=0;minute<240;minute++){run('advanceMinute()');positions.add(run('pupil.x+","+pupil.y'));assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);if(run('pupil.learn')>0){passed=true;break}}
 if(!passed)console.log(run('JSON.stringify({time,minutePart,treasury,policy,budgetReport,teacher,pupil,school:shops.school,open:shopOpen("school"),provider:workingShopOwner("school")?.id,plan:GenesisCivic.educationPlan(npcs,shops)})'));
 assert(passed,'real pupil must walk to a funded, staffed existing school during normal minute advancement');assert(positions.size>1);assert(run('atApproachTarget(pupil,shops.school)'));assert.equal(run('pupil.learn'),1);assert(run('pupil.lastLesson>=144'));assert.equal(run('teacher.profession.actions-educationPracticeBefore'),1);assert.equal(run('pupil.money'),0,'free public lesson must not charge a poor child');assert(run('budgetReport.schoolGrants>=3'));assert.equal(run('budgetReport.schoolsSupported'),1);assert.equal(run('feeCalls'),1);assert.equal(run('feePaid'),2);assert.equal(run('schoolBeforeFees'),0,'private maintenance is collected exactly once, before funding');
 run('const learnedAt=pupil.lastLesson;for(let i=0;i<30;i++)advanceMinute()');assert.equal(run('pupil.learn'),1);assert.equal(run('pupil.lastLesson'),run('learnedAt'));assert(run('GenesisCivilization.validState(snapshot())'));
 run('globalThis.schoolSave=snapshot();applySavedRecord({name:"真實學校經費與課程",data:schoolSave});paused=true');assert.equal(run('npcs.find(n=>n.id===2).learn'),1);assert.equal(run('cities.capital.budgetReport.schoolsSupported'),1);assert.equal(run('GenesisCommerce.worldCash(snapshot())'),2010);assert(run('GenesisCivilization.validState(snapshot())'));
 assert.equal(run('npcs.find(n=>n.id===1).profession.actions-educationPracticeBefore'),1);run('npcs[0].x=21;globalThis.unstaffedLessonBefore=JSON.stringify(snapshot())');assert.equal(run('buy(npcs[1],"school","lesson")'),false);assert(run('JSON.stringify(snapshot())===unstaffedLessonBefore'),'absent teacher cannot deliver even a previously funded free course');
}
console.log('Education: actual pupil demand, no-RNG plan, real-tax/fee-funded school operation with health coexistence, no-grant/no-staff safeguards, manual policy, normal pupil walking/lesson/practice, dense+stream and saved 2010G passed');
