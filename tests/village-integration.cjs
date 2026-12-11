// Fixed-coordinate legacy interaction regression; v5 starts are tested separately.
const fs=require('fs'),vm=require('vm');const script=fs.readFileSync('js/game.js','utf8');
for(const seed of [7]) {let random=seed;const math=Object.create(Math);math.random=()=>((random=(random*1664525+1013904223)>>>0)/4294967296);const ctx=new Proxy({measureText:()=>({width:0})},{get:(t,p)=>t[p]||(()=>{})});const els={};function el(id){return els[id]??={id,textContent:'',value:'10',options:[],hidden:true,disabled:false,open:false,style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},getContext:()=>ctx,addEventListener(){},append(){},replaceChildren(){},setAttribute(){},focus(){},showModal(){this.open=true},close(){this.open=false},getBoundingClientRect(){return {left:0,top:0,width:960,height:576}}};}const document={getElementById:el,querySelectorAll:()=>[],createElement:()=>el(Math.random()),activeElement:null};const sandbox={document,window:{addEventListener(){}},Image:function(){},performance:{now:()=>Date.now()},setInterval(){},requestAnimationFrame(){},setTimeout,localStorage:{data:{},setItem(k,v){this.data[k]=v},getItem(k){return this.data[k]||null}},confirm:()=>true,console,Math:math,Map,Set,Int32Array,Promise};sandbox.window.window=sandbox.window;vm.createContext(sandbox);for(const f of ['assets/manifest.js','js/assets.js','js/art.js','js/motion.js','js/clock.js','js/worldgen.js','js/city.js','js/storage.js','js/world-index.js','js/simulation.js','js/input.js','js/contracts.js','js/player-life.js','js/village.js','js/chunks.js','js/civilization.js','js/regions.js','js/economy.js','js/render.js'])vm.runInContext(fs.readFileSync(f,'utf8'),sandbox);Object.assign(sandbox,sandbox.window);vm.runInContext(script,sandbox);vm.runInContext(fs.readFileSync('js/scenes.js','utf8'),sandbox);vm.runInContext('startGame()',sandbox);(async()=>{
const assert=require('node:assert/strict'),run=code=>vm.runInContext(code,sandbox);
run(`init({terrainVersion:4});mode='player';paused=true;player.x=24;player.y=12;player.food=10;const neighbour=npcs[0];neighbour.x=23;neighbour.y=12;neighbour.shop=null;neighbour.hunger=40;selected=neighbour;giftResident();giftResident()`);
assert.equal(run('player.food'),9);assert.equal(run('neighbour.hunger'),28);assert.equal(run('neighbour.playerAffinity'),2);
assert.equal(run('art.action(neighbour,false).kind'),'eat');
run('time+=144;giftResident()');assert.equal(run('player.food'),8);assert.equal(run('neighbour.playerAffinity'),4);
el('donationGood').value='wood';el('donationQuantity').value='5';run('player.wood=20;wood=30;const beforeWood=player.wood+wood;donateResource()');
assert.equal(run('player.wood'),15);assert.equal(run('wood'),35);assert.equal(run('player.wood+wood'),run('beforeWood'));assert.equal(run('player.reputation.capital'),1);
run('donateResource()');assert.equal(run('player.reputation.capital'),1);el('donationQuantity').value='0.5';run('donateResource()');assert.equal(run('player.wood'),10);
// Cross-city donation updates the recipient without overwriting the capital.
run(`cities.east=GenesisCivilization.city('east','East',60,12);territoryOwner=null;player.x=60;player.y=12;syncCity()`);el('donationQuantity').value='5';run('donateResource()');assert.equal(run('cities.east.wood'),5);assert.equal(run('wood'),40);
els.saveSlot.value='slot1';await els.save.onclick();const oldPersonality=run('neighbour.personality');run('init({terrainVersion:4})');await els.load.onclick();assert.equal(run('npcs[0].personality'),oldPersonality);assert.equal(run('npcs[0].playerAffinity'),4);assert.equal(run('player.lastDonationDay.east'),1);assert.equal(run("snapshot().gameVersion"),'0.28.0');
run(`init({terrainVersion:4});paused=true;shops={};const a=npcs[0],b=npcs[1];npcs=[a,b];a.age=b.age=25;a.home=b.home={x:24,y:15};a.x=23;a.y=15;b.x=24;b.y=16;a.hunger=b.hunger=10;a.energy=b.energy=90;a.health=b.health=100;a.personality=b.personality='family';time=60;prepareVillageResidents(npcs);residentCommunityTime(a);residentCommunityTime(b)`);
assert.equal(run('a.routine'),'family');assert.equal(run('a.familyBond'),1);run('residentCommunityTime(a)');assert.equal(run('a.familyBond'),1);
run(`a.personality=b.personality='social';a.x=24;a.y=12;b.x=25;b.y=12;a.friend=b.friend=null;a.affinity=b.affinity=0;a.socialNeed=b.socialNeed=40;prepareVillageResidents(npcs);residentCommunityTime(a);residentCommunityTime(b)`);
assert.equal(run('a.friend'),run('b.id'));assert.equal(run('a.affinity'),2);run('prepareVillageResidents(npcs);residentCommunityTime(a)');assert.equal(run('a.affinity'),2);
// A third resident cannot repeatedly award the same listener a daily bonus.
run(`const visitor={...a,id:999,name:'訪客',x:26,y:12,friend:null,affinity:0,lastSocialDay:undefined};npcs.push(visitor);prepareVillageResidents(npcs);residentCommunityTime(visitor)`);
assert.equal(run('b.affinity'),2);assert.equal(run('visitor.lastSocialDay'),undefined);run('npcs.pop()');
run(`a.hunger=80;prepareVillageResidents(npcs)`);assert.equal(run('residentCommunityTime(a)'),false);
// A real, funded career change is triggered by a material shortage.
run(`time=144;food=0;wood=100;ore=100;a.hunger=0;a.job=a.baseJob='礦工';b.job=b.baseJob='礦工';prepareVillageResidents(npcs);adaptVillageJobs()`);assert.equal(run('a.job'),'農夫');assert.equal(run('a.lastJobChangeDay'),1);
// An inn marked open at night must actually have its keeper working.
run(`init({terrainVersion:4});paused=true;const keeper=npcs[0];keeper.age=30;keeper.hunger=0;keeper.energy=100;keeper.health=100;keeper.x=24;keeper.y=12;keeper.shop='nightInn';shops={nightInn:{type:'inn',city:'capital',x:25,y:12,owner:keeper.id,cash:100,stock:{rest:4},sales:0}};at(25,12).type='inn';wood=0;time=73;invalidate();updateCityEconomy()`);
// The keeper starts beside the rear/side wall; walk to the actual front door first.
run('for(let i=0;i<10&&!ownerPresent("nightInn");i++)travel()');
assert.equal(run('ownerPresent("nightInn")'),true);
run('time=115;updateCityEconomy()');assert.equal(run('ownerPresent("nightInn")'),false);assert.equal(run('keeper.action'),'回家休息');
// Service roads cannot cross reserved green space, water or housing reservations.
run(`for(const t of world){t.type='grass';t.zone='auto';delete t.streetLamp}for(let x=0;x<W;x++)at(x,12).type='road';invalidate()`);
assert.equal(run('serviceStreet(24,8,new Set()).length'),3);
run("at(24,10).zone='green';invalidate()");assert.equal(run('serviceStreet(24,8,new Set())'),null);
run("at(24,10).zone='auto';at(24,10).type='water';invalidate()");assert.equal(run('serviceStreet(24,8,new Set())'),null);
// Real shop placement: a service-gap lot needs a three-cell spur. Buildings
// and all road materials are one transaction, and store funds come from treasury.
run(`init({terrainVersion:4});for(const t of world){t.type='grass';t.zone='green';delete t.streetLamp}for(let x=0;x<W;x++)at(x,12).type='road';at(24,8).zone='industry';for(let y=9;y<=11;y++)at(24,y).zone='auto';shops={bakery:{type:'bakery',city:'capital',x:24,y:13,owner:null,cash:100,sales:0,stock:{bread:0}}};at(24,13).type='bakery';wood=42;treasury=100;invalidate()`);
assert.equal(run("findConstructionSite('smith',occupiedCells()).street.length"),3);
assert.equal(run("buildShop('smith')"),false);assert.equal(run('wood'),42);assert.equal(run("at(24,8).type"),'grass');assert.equal(run("at(24,10).type"),'grass');
run('wood=50');assert.equal(run("buildShop('smith')"),true);assert.equal(run('wood'),7);assert.equal(run('treasury+shops.smith.cash'),100);assert(run("[9,10,11].every(y=>at(24,y).type==='road')"));
// A two-birth population demand cannot move a newborn away from a full family.
run(`init({terrainVersion:4});for(const t of world)t.type='grass';for(let x=0;x<W;x++)at(x,12).type='road';for(const y of [15,23])for(const x of [17,25,33,41,49])placeBuilding(x,y,'capital','house',3);npcs=[];npcIndex.clear();nextId=1;invalidate();for(let i=0;i<70;i++)spawn(24,12);const birthHomes=homeList();for(let i=0;i<70;i++){npcs[i].age=i<2?25:10;npcs[i].home={...birthHomes[i<7?0:1+Math.floor((i-7)/7)]}}food=10000;wood=0;shops={};time=144;const countBeforeBirth=npcs.length;develop()`);
assert.equal(run('npcs.length-countBeforeBirth'),2,'unpartnered adults admit migrants rather than silently forming birth parents');
run(`npcs=npcs.slice(0,70);npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);npcs[0].partnerId=npcs[1].id;npcs[1].partnerId=npcs[0].id;time+=144;develop()`);
assert.equal(run('npcs.length-countBeforeBirth'),1);assert.deepEqual(JSON.parse(run('JSON.stringify(npcs.at(-1).parents)')),[1,2]);assert(run('sameHome(npcs.at(-1).home,npcs[0].home)'));assert.equal(run('npcs.filter(n=>sameHome(n.home,npcs[0].home)).length'),8);
// Old saves acquire resident defaults without regenerating their world.
const legacy=JSON.parse(run('JSON.stringify(snapshot())'));for(const n of legacy.npcs){delete n.personality;delete n.socialNeed;delete n.familyBond;delete n.skill}delete legacy.gameVersion;
run(`localStorage.setItem('genesis-slot-slot1',${JSON.stringify(JSON.stringify({id:'slot1',name:'legacy',data:legacy}))})`);await els.load.onclick();assert(run('npcs.every(n=>GenesisVillage.personalities[n.personality]&&Number.isFinite(n.socialNeed))'));
console.log('village routines/social/family/careers, real gift/donation conservation, daily limits, service roads and legacy saves: passed');
// Residents finish walking home before disappearing indoors, and reappear when
// leaving. Home presence is derived from existing save data, not a saved flag.
run(`const homeDraws=[];const originalHomePerson=person;person=(n,...args)=>{homeDraws.push(n.id);return originalHomePerson(n,...args)};const drawHomeResident=()=>{homeDraws.length=0;draw();return homeDraws.includes(npcs[0].id)}`);
for(const level of [1,2,3]){
 run(`init({terrainVersion:4});paused=true;mode='god';for(const t of world){t.type='grass';delete t.footprint;delete t.anchorX;delete t.anchorY}shops={};npcs=[npcs[0]];npcIndex.clear();npcIndex.set(npcs[0].id,npcs[0]);placeBuilding(24,15,'capital','house',${level});invalidate();Object.assign(npcs[0],{age:30,shop:null,x:20,y:15,home:{x:24,y:15},hunger:0,health:100,energy:90});time=84;cam={x:24,y:15,z:1};motion.reset();updateCityEconomy()`);
 assert.equal(run('npcs[0].action'),'回家休息');assert.equal(run('indoorNPC(npcs[0])'),false);assert.equal(run('drawHomeResident()'),true,'a resident walking home stays visible');
 run('for(let i=0;i<30&&!atApproachTarget(npcs[0],npcs[0].home);i++)travel();motion.reset()');
 assert(run('atApproachTarget(npcs[0],npcs[0].home)'));assert.equal(run('indoorNPC(npcs[0])'),true,`level ${level} home arrival`);
 assert.equal(run('drawHomeResident()'),false,'resident is not rendered outside while resting indoors');
 assert.equal(run('indoorNPC(npcs[0],{moving:true})'),false,'finish the last interpolated step');
 assert.equal(run('indoorNPC(npcs[0],{moving:false})'),true);
 for(const action of ['休息','清晨在家休息','在家準備出門','返家陪伴家人']){run(`npcs[0].action=${JSON.stringify(action)}`);assert.equal(run('drawHomeResident()'),false,action)}
 for(const action of ['耕作','在住處附近休憩','退休生活','在住宅附近成長']){run(`npcs[0].action=${JSON.stringify(action)}`);assert.equal(run('drawHomeResident()'),true,action)}
 run(`npcs[0].action='回家休息';mode='player';Object.assign(player,{x:npcs[0].x,y:npcs[0].y});selected=npcs[0];player.energy=20;var beforeIndoorTalk=npcs[0].playerAffinity||0;act('interact')`);
 assert.equal(run('interactionResident()'),null);assert.equal(run('npcs[0].playerAffinity||0'),run('beforeIndoorTalk'),'outside interaction does not talk through the house');assert.equal(run('player.energy'),100,'outside interact falls back to resting at the house');
 run('mode="god";cam={x:20,y:12,z:1};var homeView=getView();tool="inspect";canvas.onclick({clientX:(npcs[0].x-homeView.x+.5)*24,clientY:(npcs[0].y-homeView.y+.5)*24})');assert.equal(run('selected'),null,'outside inspect cannot pick an indoor resident');
 run('at(24,15).type="grass";motion.reset()');assert.equal(run('drawHomeResident()'),true,'removed home cannot hide a resident');
 run('at(24,15).type="house";npcs[0].home={x:30,y:15}');assert.equal(run('drawHomeResident()'),true,'near another house is not inside their assigned home');
 run('npcs[0].home=null');assert.equal(run('drawHomeResident()'),true,'a resident without a home stays visible');
}
run(`init({terrainVersion:4});paused=true;mode='god';const sleeping=npcs[0];sleeping.home=homeList()[0];Object.assign(sleeping,approachGoals(sleeping.home)[0],{action:'回家休息'});selected=sleeping`);
els.saveSlot.value='slot1';await els.save.onclick();run('init({terrainVersion:4})');await els.load.onclick();
assert.equal(run('indoorNPC(npcs[0])'),true,'old-format saved home and action restore indoor presence');
run('person=originalHomePerson');
console.log('home arrival/rendering, levels 1–3, last-step interpolation, outdoor activities, interaction and save/load: passed');
// Work playback follows successful existing actions, never awards more goods,
// and is transient rather than leaking animation state into saved worlds.
run(`init({terrainVersion:4});mode='player';paused=true;player.x=24;player.y=12;at(25,12).type='rock';invalidate();player.energy=4;player.ore=0;act('mine')`);
assert.equal(run('player.ore'),1);assert.equal(run('player.energy'),2);assert.equal(run('art.action(player,false).kind'),'mine');
assert.equal(run('GenesisArt.facing(player,art.action(player,false).target)'),'right');
run('art.reset();player.energy=0;act("mine")');assert.equal(run('player.ore'),1);assert.equal(run('art.action(player,false)'),null);
run('art.trigger(player,"mine");const stableVisualSnapshot=()=>{const d=snapshot();delete d.cam;return JSON.stringify(d)};const savedVisual=stableVisualSnapshot();draw();draw()');assert(run('stableVisualSnapshot()===savedVisual'),'drawing may follow the player camera but must not change simulation data');
run('init({terrainVersion:4})');assert.equal(run('art.action(player,false)'),null);
})().catch(e=>{console.error(e);process.exitCode=1});}
