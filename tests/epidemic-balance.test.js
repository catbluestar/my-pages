const assert=require('node:assert/strict');require('../js/civilization.js');require('../js/worldgen.js');require('../js/village.js');
const E=GenesisWorldEvents;
const s=E.create(true,12);let rolls=0;const miss=()=>{rolls++;return .8};
assert.equal(E.checkAuto(s,49,0,miss),null);assert.equal(rolls,0);
assert.equal(E.checkAuto(s,50,1,miss),null);assert.equal(rolls,1);assert.equal(s.populationChecks.next,100);
for(const count of [50,45,49,50,99])assert.equal(E.checkAuto(s,count,2,miss),null);
assert.equal(rolls,1,'population rebound must not replay a milestone');
assert.equal(E.checkAuto(s,100,3,()=>.049),100);assert.equal(s.populationChecks.evaluated,2);
assert.equal(E.start(s,'plague',1,2,3,true),null,'population never unlocks automatic severe plague');assert.equal(E.start(s,'fever',2,2,3,true),null);
assert(E.start(s,'influenza',1,2,3,true));assert.equal(E.checkAuto(s,150,4,miss),null);assert.equal(s.populationChecks.next,200);assert.equal(rolls,1);
const loaded=JSON.parse(JSON.stringify(s));loaded.active=null;loaded.cooldownUntil=100;assert.equal(E.checkAuto(loaded,200,10,miss),null);assert.equal(loaded.populationChecks.next,250);assert.equal(E.checkAuto(loaded,200,101,miss),null);assert.equal(rolls,1,'cooldown milestones must not queue for later');
let hits=0;for(let seed=1;seed<=2000;seed++){const state=E.create(true,12);if(E.checkAuto(state,50,0,m=>GenesisWorld.noise(seed+5201,m,0))!==null)hits++}
assert(hits>60&&hits<140,'5% lottery should contain many misses and rare hits');
for(const [kind,k] of Object.entries(E.kinds))for(const strength of [1,2,3]){
 const state=E.create(),city={id:'capital',food:1000},people=Array.from({length:12},(_,id)=>({id,city:'capital',x:10,y:10,home:{x:10,y:10},age:30,health:70,money:10}));
 E.start(state,kind,strength,14,0);for(const n of people)E.infect(state,n,0,true);
 for(let t=1;t<=14*144+400;t++)E.tickCity(state,city,people,t,()=>0);
 assert.equal(state.active.cases,people.length,'one resident must not repeatedly catch the same event');
 assert(people.every(n=>n.health>=40&&n.epidemic.damage<=n.epidemic.damageLimit+1e-6));assert(people.every(n=>n.sickUntil===undefined),'an outbreak must not also apply generic water-sickness damage');assert(people.every(n=>n.epidemic.until>=state.active.until+E.immunity));
}
const legacy=E.create(true,120),patient={id:1,city:'capital',health:0,money:7};E.start(legacy,'plague',1,3,0);E.infect(legacy,patient,0,true);patient.sickUntil=patient.epidemic.until;legacy.version=1;delete legacy.populationChecks;delete legacy.active.source;delete patient.epidemic.damage;delete patient.epidemic.damageLimit;
assert(E.validState({worldEvents:legacy,cities:{capital:{id:'capital'}},npcs:[patient]}));const result=E.migrate(legacy,[patient],24);assert(result.migrated);assert.equal(patient.health,70);assert.equal(patient.money,7);assert.equal(patient.epidemic.stage,'recovered');assert.equal(patient.sickUntil,undefined);assert.equal(legacy.active.phase,'recovery');assert(legacy.cooldownUntil>=24+30*144);assert(E.validState({worldEvents:legacy,cities:{capital:{id:'capital'}},npcs:[patient]}));
assert.equal(GenesisVillage.growthWave(100,200,10000),3);assert.equal(GenesisVillage.growthWave(100,100,10000),0);assert.equal(GenesisVillage.growthWave(100,200,403),0);assert.equal(GenesisVillage.growthWave(100,200,404),1);assert.equal(GenesisVillage.growthWave(10000,10010,100000),6);
console.log(JSON.stringify({status:'passed',lottery:{trials:2000,hits,rate:hits/2000,noReplay:true,cooldownNoQueue:true},allKindsAndSeveritiesBounded:true,noRepeatedEventInfection:true,legacyRepair:true,growthBoundByHousingAndFood:true}));
