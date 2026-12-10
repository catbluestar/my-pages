'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),create=require('./helpers/game-vm.cjs');
const rows=[];
for(const streamed of [false,true]){
 const {run}=create(7);
 run(`init({seed:7,terrainVersion:4});paused=false;${streamed?'enableStreamWorld();':''}
  for(let y=5;y<23;y++)for(let x=5;x<35;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',growth:0,shade:.5,city:'capital'})}
  shops={};placeBuilding(12,12,'capital','bakery',1);at(12,13).type='road';at(15,13).type=at(16,13).type='water';at(13,14).type='wall';
  const keeper=npcs[0];Object.assign(keeper,{x:12,y:13,age:30,job:'麵包師',hunger:10,energy:100,health:100,home:null,shop:'bakery',action:'經營麵包店',routine:'work',sickUntil:0});
  shops.bakery={x:12,y:12,type:'bakery',city:'capital',owner:keeper.id,stock:{bread:8},cash:100,sales:0};npcs=npcs.slice(0,5);npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);invalidate();player.x=12;player.y=13;
  const humanBefore=JSON.stringify(Object.fromEntries(Object.entries(player).filter(([k])=>!['x','y','form','duck'].includes(k))));const stockBefore=shops.bakery.stock.bread;const moneyBefore=player.gold+shops.bakery.cash;animalFormChange('duck');mode='player';const duck=player.duck;`);
 assert(run('animalActive()'));assert(run('GenesisAnimal.validState(snapshot())'));
 run(`animalAct('interact')`);assert.equal(run('duck.items.length'),1);assert.equal(run('shops.bakery.stock.bread'),7);assert.equal(run('animalHeld().status'),'carried');
 run(`animalAct('right');animalAct('right');animalAct('right')`);assert.equal(run('player.x'),15);assert.equal(run('at(player.x,player.y).type'),'water');assert.equal(run("animalFormChange('human')"),false);
 run(`minutePart++;updateAnimalMinute()`);assert(run('duck.items[0].noticed'));assert(run('duck.completed.borrow!=null'));assert(run('duck.completed.hello!=null'));
 run(`animalAct('interact')`);assert.equal(run('duck.held'),null);assert.equal(run('duck.items[0].status'),'ground');assert.equal(run('shops.bakery.stock.bread'),7,'dropping in water never invents return stock');
 run(`const waterSave=snapshot();applySavedRecord({name:'水中鴨子',data:waterSave});paused=false;mode='player'`);assert(run('animalActive()'));assert.equal(run('player.duck.items.length'),1);assert.equal(run('at(player.x,player.y).type'),'water');
 run(`animalAct('interact');animalAct('left');animalAct('left');animalAct('left')`);assert(run('player.duck.completed.swim!=null'));assert.equal(run('animalHeld().status'),'carried');
 run(`animalReturn()`);assert.equal(run('shops.bakery.stock.bread'),8);assert.equal(run('player.duck.items.length'),0);assert.equal(run('player.duck.held'),null);assert(run('player.duck.completed.returned!=null'));assert.equal(run('animalReturn()'),false,'cannot return an object twice');
 assert.equal(run('player.gold+shops.bakery.cash'),run('moneyBefore'));
 assert.equal(run("JSON.stringify(Object.fromEntries(Object.entries(player).filter(([k])=>!['x','y','form','duck'].includes(k))))"),run('humanBefore'),'human inventory, needs and money remain sealed');
 // Pause freezes animal input; ordinary human pause behavior is unchanged.
 run(`paused=true;const stopped=JSON.stringify({x:player.x,y:player.y,items:player.duck.items});animalAct('right');animalAct('quack')`);assert.equal(run('JSON.stringify({x:player.x,y:player.y,items:player.duck.items})'),run('stopped'));
 run(`paused=false;animalFormChange('human')`);assert.equal(run('animalActive()'),false);
 run(`animalFormChange('duck');mode='player';player.x=12;player.y=13;animalSetPosition();keeper.x=12;keeper.y=13;keeper.action='經營麵包店';player.duck.cooldowns={};animalAct('interact');animalAct('right');animalAct('right');`);
 // A real owner follows land one cell/minute, recovers the one reserved unit,
 // then ceases interfering with normal life; nobody receives free currency.
 run(`const pursuit=[];for(let i=0;i<25;i++){const before={x:keeper.x,y:keeper.y};minutePart++;if(minutePart===10){minutePart=0;time++}updateAnimalMinute();pursuit.push({dx:Math.abs(keeper.x-before.x)+Math.abs(keeper.y-before.y),x:keeper.x,y:keeper.y})}`);
 assert(run('pursuit.every(p=>p.dx<=1&&walk(p.x,p.y))'));assert.equal(run('player.duck.items.length'),0);assert.equal(run('shops.bakery.stock.bread'),8);assert.equal(run('player.duck.reactors.length'),0);assert(!run("keeper.action.startsWith('鴨子：')"));
 // Curious reactions cannot conscript children, ill/hungry residents, couriers
 // or a working shopkeeper; at most three adults can respond.
 run(`time=66;minutePart=0;keeper.x=12;keeper.y=13;keeper.hunger=90;player.duck.cooldowns={};for(let i=1;i<npcs.length;i++)Object.assign(npcs[i],{x:13+i,y:13,age:30,home:null,shop:null,action:'廣場休憩',routine:'leisure',hunger:10,energy:90,health:100,sickUntil:0});player.x=15;player.y=13;at(15,13).type='grass';animalSetPosition();animalRuntime.callReady=0;animalCall()`);
 assert.equal(run('player.duck.reactors.length'),3);assert(!run('animalOwnsResident(keeper)'));run('minutePart++;updateAnimalMinute()');assert(run('player.duck.completed.crowd!=null'));assert.equal(run('Object.keys(player.duck.completed).length'),5,'all five wishes reflect real actions/reactions in this controlled fixture');
 run(`for(const r of player.duck.reactors){const n=npcIndex.get(r.id);n.hunger=90}minutePart++;updateAnimalMinute()`);assert.equal(run('player.duck.reactors.length'),0,'urgent food needs preempt reactions');
 // Queries/rendering may use cached presentation data, never mutate the ledger
 // or consume simulation RNG.
 run(`const queryBefore=JSON.stringify(snapshot()),savedRandom=Math.random;let queryRandom=0;Math.random=()=>{queryRandom++;return .5};for(let i=0;i<4;i++){animalOpportunities();renderAnimalUI();draw()}Math.random=savedRandom`);
 assert.equal(run('JSON.stringify(snapshot())'),run('queryBefore'));assert.equal(run('queryRandom'),0);
 run(`const good=snapshot();const malformed=JSON.parse(JSON.stringify(good));malformed.player.duck.items=[{id:'duck:1',status:'carried'}]`);assert.equal(run('GenesisAnimal.validState(malformed)'),false);
 assert(run('GenesisCivilization.validState(good)'));assert(run('good.player.duck.reactors.length<=3'));
 rows.push({streamed,physicalOneUnit:true,waterAndShore:true,humanInventorySealed:true,recoveryAndNeeds:true,queriesPure:true,saveValid:true});
}
// Old worlds remain valid and acquire no animal state merely by being observed.
{
 const {run}=create(1);run('paused=true;const oldState=JSON.stringify(snapshot());for(let i=0;i<5;i++){renderAnimalUI();animalOpportunities();updateAnimalMinute()}');assert.equal(run('JSON.stringify(snapshot())'),run('oldState'));assert.equal(run('player.duck'),undefined);
 const raw=fs.readFileSync('../town-review-v018/natural-final/seed-2/natural-1000-save.json','utf8');run('const genuine='+raw+';applySavedRecord({name:"真1420人舊城",data:genuine});paused=true');assert.equal(run('npcs.length'),1420);assert(run('GenesisCivilization.validState(snapshot())'));assert(run("animalFormChange('duck')"));assert(run('GenesisCivilization.validState(snapshot())'));rows.push({natural1420OldSave:true,noInjectedPopulation:true});
}
{
 const {run}=create(7);run('paused=true;enableStreamWorld();GenesisStream.store(world).resize(8192,8192);W=H=8192;animalFormChange("duck");const sparseBefore=JSON.stringify(snapshot()),oldRandom=Math.random;let sparseRandom=0;Math.random=()=>{sparseRandom++;return .5};animalOpportunities();renderAnimalUI();Math.random=oldRandom');assert.equal(run('JSON.stringify(snapshot())'),run('sparseBefore'));assert.equal(run('sparseRandom'),0);assert(run('GenesisCivilization.validState(snapshot())'));rows.push({sparse8192World:true,boundedQueries:true,noWorldMutationOrRNG:true});
}
console.log(JSON.stringify({status:'passed',scope:'Controlled correctness fixtures plus genuine old-save compatibility, not natural-growth evidence',rows},null,2));
