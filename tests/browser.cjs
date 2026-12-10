// Run from the repository root with Playwright installed.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url');const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
 try{
 const page=await browser.newPage({viewport:{width:1200,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 // This legacy UI fixture edits fixed coordinates below. Use its original
 // terrain explicitly; random terrain5 openings have separate browser tests.
 await page.evaluate(()=>init({seed:7,terrainVersion:4}));
 const tab = id => page.click('#tab-' + id);
 const openSaves = () => page.click('#openSaves');
 const closeSaves = () => page.getByRole('button', {name:'關閉存檔管理'}).click();
 await page.locator('#tab-people').focus();
 await page.keyboard.press('ArrowRight');
 assert.equal(await page.locator('#tab-economy').getAttribute('aria-selected'),'true');
 await page.keyboard.press('Home');
 assert.equal(await page.locator('#tab-people').getAttribute('aria-selected'),'true');
 await page.evaluate(()=>{paused=true;time=0;minutePart=0;clockScheduler.reset();paused=false});
 await page.waitForFunction(()=>minutePart>=1);const first=await page.locator('#clock').innerText();assert(first.includes('08:01'));
 await page.waitForFunction(()=>minutePart>=2);assert((await page.locator('#clock').innerText()).includes('08:02'));
 await page.evaluate(()=>{for(let x=16;x<=24;x++)at(x,12).type='road';invalidate();const n=npcs[0];n.x=16;n.y=12;n.action='耕作';path(n,[{x:24,y:12}])});const walkStart=await page.evaluate(()=>npcs[0].x);await page.waitForFunction(x=>npcs[0].x>=x+2,walkStart);assert(await page.evaluate(()=>time===0));
 await page.click('#pause');const frozen=await page.evaluate(()=>minutes());await page.waitForTimeout(1100);assert.equal(await page.evaluate(()=>minutes()),frozen);
 await tab('policy');await page.selectOption('#zonePaint','green');await page.locator('#map').click({position:{x:300,y:200}});assert(await page.evaluate(()=>world.some(t=>t.zone==='green')));
 await page.selectOption('#zonePaint','');await page.selectOption('#taxPolicy','high');await page.selectOption('#servicePolicy','low');
 const seed=await page.evaluate(()=>seed);await openSaves();await page.click('#save');await page.waitForFunction(()=>document.querySelector('#saveStatus').textContent.includes('儲存成功'));await page.evaluate(()=>init());await page.click('#load');await page.waitForFunction(()=>document.querySelector('#saveStatus').textContent==='讀取成功');assert.equal(await page.evaluate(()=>seed),seed);assert.equal(await page.evaluate(()=>policy.tax),'high');assert.equal(await page.evaluate(()=>policy.services),'low');assert(await page.evaluate(()=>world.some(t=>t.zone==='green')));
 await closeSaves();
 await tab('economy');
 const facilitySummary=page.locator('#commerce');
 for(const name of ['麵包店','鐵匠鋪','市集','裁縫店','旅館','圖書館','學校','診所'])
   assert((await facilitySummary.textContent()).includes(name));
 const previousCamera = await page.evaluate(() => ({...cam}));
 await page.click('#mode');
 await page.waitForFunction(() => mode==='player' && !transitioning);
 assert.equal(await page.evaluate(() => cam.z), 2);
 await page.keyboard.press('ArrowRight');
 await page.click('#mode');
 await page.waitForFunction(() => mode==='god' && !transitioning);
 assert.deepEqual(await page.evaluate(() => cam),previousCamera);
 await page.evaluate(()=>{paused=true});const start=await page.evaluate(()=>minutes());await page.click('#jumpSettings summary');await page.fill('#jumpDays','1');await page.click('#jump');await page.waitForFunction(()=>!jumping&&document.querySelector('#jumpNotice').textContent.startsWith('完成'));assert.equal(await page.evaluate(()=>minutes()),start+1440);
 await page.fill('#jumpDays','90');
 await page.click('#jump');
 await page.waitForFunction(() => jumping);
 const miniBounds = await page.locator('#mini').boundingBox();
 await page.locator('#mini').click({position:{x:miniBounds.width*.8,y:miniBounds.height*.8}});
 assert(await page.evaluate(() => jumping && cam.x>W*.75 && cam.y>H*.75));
 const beforePan=await page.evaluate(()=>cam.x);
 const jumpMap=await page.locator('#map').boundingBox();
 await page.mouse.move(jumpMap.x+jumpMap.width*.4,jumpMap.y+jumpMap.height*.3);
 await page.mouse.down();
 await page.mouse.move(jumpMap.x+jumpMap.width*.6,jumpMap.y+jumpMap.height*.3,{steps:3});
 await page.mouse.up();
 assert(await page.evaluate(x=>jumping&&cam.x<x,beforePan));

 await page.click('#cancelJump');
 await page.waitForFunction(() => !jumping);
 // Interior transition and counter transaction on a controlled fixture.
 await page.evaluate(async()=>{time=144;minutePart=0;const id=ofType('bakery')[0],sh=shops[id],owner=npcs[0];sh.owner=owner.id;sh.stock.bread=5;owner.shop=id;owner.action='經營麵包店';const p=approachGoals(sh)[0];owner.x=p.x;owner.y=p.y;player.x=p.x;player.y=p.y;player.gold=100;mode='player';await enterShop(id);room.x=9;room.y=5;act('interact')});
 assert(await page.locator('#shop').evaluate(e=>e.open));await page.locator('#shopItems button').first().click();assert.equal(await page.evaluate(()=>player.bread),1);await page.click('#shopClose');await page.evaluate(async()=>{room.x=9;room.y=10;await leaveShop(true)});assert.equal(await page.evaluate(()=>room),null);
 // Independent IDB slots, automatic slot and portable backup round trip.
 await openSaves();await page.selectOption('#saveSlot','slot2');await page.fill('#saveName','測試世界二');await page.click('#save');await page.waitForFunction(()=>!saving);assert.equal(await page.evaluate(async()=>{const r=await saveStore.load('slot2');return r.name}),'測試世界二');
 await page.evaluate(()=>{lastAutoSave=performance.now()-61000});await page.waitForFunction(async()=>!!await saveStore.load('auto'));assert.equal(await page.evaluate(()=>saveStore.backend),'IndexedDB');
 const downloadPromise=page.waitForEvent('download');await page.click('#exportSave');const download=await downloadPromise;const file=path.join(require('node:os').tmpdir(),'genesis-backup-test-'+Date.now()+'.json');await download.saveAs(file);const backup=JSON.parse(require('node:fs').readFileSync(file,'utf8'));assert.equal(backup.format,'GENESIS');assert.equal(backup.data.seed,seed);assert.equal(backup.data.bridgeVersion,1);
 page.on('dialog',dialog=>dialog.accept());await page.selectOption('#saveSlot','slot3');await page.locator('#importSave').setInputFiles(file);await page.waitForFunction(()=>document.querySelector('#saveStatus').textContent.startsWith('備份已匯入'));assert.equal(await page.evaluate(async()=>{const r=await saveStore.load('slot3');return r.data.seed}),seed);require('node:fs').unlinkSync(file);await closeSaves();
 // v0.7 city controls, independent policy, technology/culture and multi-city save.
 await page.evaluate(()=>{init();paused=true;food=1000;wood=1000;treasury=1000;for(const t of world){t.type='grass';t.zone='auto'}for(let x=0;x<W;x++)at(x,12).type='road';for(const n of npcs){n.age=25;n.shop=null}invalidate()});
 await tab('cities');await page.click('#foundCity');await page.waitForFunction(()=>Object.keys(cities).length===2);await page.waitForFunction(()=>document.querySelector('#citySelect').options.length===2);await page.selectOption('#citySelect','city-1');await tab('policy');await page.selectOption('#taxPolicy','high');assert.equal(await page.evaluate(()=>cities['city-1'].policy.tax),'high');assert.equal(await page.evaluate(()=>cities.capital.policy.tax),'normal');await tab('cities');await page.click('#cityLocate');assert.equal(await page.evaluate(()=>cam.x===cities['city-1'].x),true);
 await page.evaluate(()=>{cities['city-1'].research.unlocked.push('agriculture')});await page.waitForTimeout(300);await tab('research');await page.selectOption('#researchSelect','housing');assert.equal(await page.evaluate(()=>cities['city-1'].research.target),'housing');await tab('cities');await page.click('#festival');assert.equal(await page.evaluate(()=>cities['city-1'].festivals),1);await tab('economy');await page.selectOption('#tradeGood','food');await page.click('#tradeOrder');assert.equal(await page.evaluate(()=>caravans.length),1);
 await openSaves();await page.selectOption('#saveSlot','slot4');await page.click('#save');await page.waitForFunction(()=>!saving);await page.evaluate(()=>init());await page.click('#load');await page.waitForFunction(()=>Object.keys(cities).length===2);assert.equal(await page.evaluate(()=>caravans.length),1);assert.equal(await page.evaluate(()=>cities['city-1'].research.target),'housing');
 await closeSaves();
 await page.waitForFunction(() => !!assets.get('buildings','bakery'));
 assert.equal(await page.evaluate(() => assets.errors.size),0);
 await page.evaluate(() => {
   init({terrainVersion:4});paused=true;
   at(19,7).growth=71;
   at(18,5).type='grass';
 });
 await page.getByRole('button',{name:'搬遷',exact:true}).click();
 const canvasBox=await page.locator('#map').boundingBox();
 const mapClick=(x,y)=>page.locator('#map').click({position:{
   x:(x+.5)*canvasBox.width/40,y:(y+.5)*canvasBox.height/24
 }});
 await mapClick(19,7);
 await mapClick(18,5);
 assert(await page.evaluate(()=>at(18,5).type==='farm'&&at(18,5).growth===71&&at(19,7).type==='grass'));
 await tab('cities');
 await page.waitForFunction(()=>document.querySelector('#civilizationReport').textContent.includes('水源 100%｜生病 0 人'));
 await page.getByLabel('選擇天氣').selectOption('drought');
 await page.getByLabel('天氣持續遊戲小時').fill('1');
 await page.getByRole('button',{name:'套用天氣'}).click();
 await page.waitForFunction(()=>weather==='drought'&&document.querySelector('#weatherStatus').textContent.includes('手動'));
 await openSaves();
 await page.selectOption('#saveSlot','slot5');
 await page.click('#save');
 await page.waitForFunction(()=>!saving);
 await page.evaluate(()=>init());
 await page.click('#load');
 await page.waitForFunction(()=>weatherOverride?.type==='drought');
 await closeSaves();
 await page.evaluate(()=>{paused=true;for(let i=0;i<60;i++)advanceMinute()});
 await page.waitForFunction(()=>weatherOverride===null&&document.querySelector('#weatherStatus').textContent.includes('自動'));
 // Autonomous lighting must run through the regular minute/economy loop.
 await page.evaluate(()=>{init();paused=true;time=167;minutePart=9;food=0;wood=100;shops={};for(const n of npcs)n.age=25;advanceMinute();refresh()});
 await tab('cities');await page.waitForFunction(()=>document.querySelector('#civilizationReport').textContent.includes('路燈 1 盞'));
 assert(await page.evaluate(()=>world.filter(t=>t.streetLamp).length===1&&cities.capital.streetLightingStatus.includes('今日已裝設')));
 await page.evaluate(()=>{time=192;wood=100;develop();refresh()});assert.equal(await page.evaluate(()=>world.filter(t=>t.streetLamp).length),1);
  // v0.8: simulation preference, funded commissions, mining, conversation and held movement.
 await page.evaluate(()=>{init({terrainVersion:4});paused=true;wood=30;treasury=200;player.x=24;player.y=12;player.wood=10;syncCity()});
 await tab('policy');await page.selectOption('#simulationQuality','full');assert.equal(await page.evaluate(()=>simulationMode),'full');await page.selectOption('#simulationQuality','auto');
 await page.click('#mode');await page.waitForFunction(()=>mode==='player'&&!transitioning);await tab('life');await page.selectOption('#commissionGood','wood');await page.click('#acceptCommission');assert.equal(await page.evaluate(()=>treasury),180);await page.click('#deliverCommission');assert.equal(await page.evaluate(()=>player.gold),30);assert.equal(await page.evaluate(()=>wood),40);assert.equal(await page.evaluate(()=>player.reputation.capital),2);
 await page.evaluate(()=>{at(25,12).type='rock';invalidate()});await page.getByRole('button',{name:'採礦',exact:true}).click();assert.equal(await page.evaluate(()=>player.ore),1);
 await page.evaluate(()=>{npcs[0].x=23;npcs[0].y=12;npcs[0].shop=null;npcs[0].playerAffinity=0});await page.click('#talkResident');await page.click('#talkResident');assert.equal(await page.evaluate(()=>npcs[0].playerAffinity),1);
 await page.evaluate(()=>{for(let x=24;x<36;x++)at(x,12).type='road';invalidate()});await page.locator('#map').focus();const heldStart=await page.evaluate(()=>player.x);await page.keyboard.down('ArrowRight');await page.waitForTimeout(650);await page.keyboard.up('ArrowRight');const heldEnd=await page.evaluate(()=>player.x);assert(heldEnd>=heldStart+3&&heldEnd<=heldStart+5);
 await page.keyboard.down('ArrowRight');await openSaves();await page.waitForTimeout(100);const modalPosition=await page.evaluate(()=>player.x);await page.waitForTimeout(400);assert.equal(await page.evaluate(()=>player.x),modalPosition);await closeSaves();await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>player.x),modalPosition);await page.keyboard.up('ArrowRight');
 await page.evaluate(()=>{player.x=24;player.y=12;time=144;wood=0;treasury=200;syncCity()});await page.selectOption('#commissionGood','wood');await page.click('#acceptCommission');assert(await page.evaluate(()=>!!player.contract));await openSaves();await page.selectOption('#saveSlot','slot4');await page.click('#save');await page.waitForFunction(()=>!saving);await page.evaluate(()=>init());await page.click('#load');await page.waitForFunction(()=>!!player.contract);assert.equal(await page.evaluate(()=>simulationMode),'auto');const savedGold=await page.evaluate(()=>player.gold);await closeSaves();await page.evaluate(()=>{time=Math.ceil((player.contract.expires-480)/10);step()});assert.equal(await page.evaluate(()=>player.contract),undefined);assert.equal(await page.evaluate(()=>player.gold),savedGold);
 // A playable village evening: schedules, observation, gifts and public supplies.
 await page.evaluate(()=>{
   init({terrainVersion:4});paused=true;time=59;
   for(const n of npcs){n.age=25;n.shop=null;n.energy=100;n.hunger=0;n.health=100;n.personality='social'}
   const a=npcs[0],b=npcs[1];a.personality=b.personality='family';a.action=b.action='返家陪伴家人';b.home={...a.home};const familyDoor=buildingAccess(a.home).entry;a.x=b.x=familyDoor.x;a.y=b.y=familyDoor.y;
   step();refresh();draw();
 });
 assert.equal(await page.evaluate(()=>npcs[0].routine),'family');assert.equal(await page.evaluate(()=>npcs[0].familyBond),1,JSON.stringify(await page.evaluate(()=>({seed,time,minutePart,weather,a:npcs[0],b:npcs[1],homes:[...villageHomes].map(([key,list])=>({key,ids:list.map(n=>n.id)}))}))));
 await tab('people');await page.selectOption('#residentSelect',await page.evaluate(()=>String(npcs[0].id)));await page.click('#locateResident');assert(await page.locator('#inspect').textContent().then(t=>t.includes('顧家')&&t.includes('家庭時光')));assert(await page.evaluate(()=>cam.x===npcs[0].x+.5));
 if(process.env.VILLAGE_SCREENSHOT)await page.screenshot({path:process.env.VILLAGE_SCREENSHOT,fullPage:true});
 await page.click('#mode');await page.waitForFunction(()=>mode==='player'&&!transitioning);
 await page.evaluate(()=>{player.x=24;player.y=12;player.food=3;player.wood=10;wood=30;selected=npcs[0];npcs[0].x=23;npcs[0].y=12;npcs[0].hunger=40;npcs[0].playerAffinity=0;refresh()});
 await tab('life');await page.click('#giftResident');assert(await page.locator('#giftResident').isDisabled());assert.equal(await page.evaluate(()=>player.food),2);assert.equal(await page.evaluate(()=>npcs[0].hunger),28);assert.equal(await page.evaluate(()=>npcs[0].playerAffinity),2);
 await page.selectOption('#donationGood','wood');await page.fill('#donationQuantity','5');await page.click('#donateResource');assert.equal(await page.evaluate(()=>wood),35);assert.equal(await page.evaluate(()=>player.wood),5);assert.equal(await page.evaluate(()=>player.reputation.capital),1);
 await openSaves();await page.selectOption('#saveSlot','slot3');await page.click('#save');await page.waitForFunction(()=>!saving);await page.evaluate(()=>init());await page.click('#load');await page.waitForFunction(()=>player.reputation?.capital===1);assert.equal(await page.evaluate(()=>npcs[0].playerAffinity),2);assert.equal(await page.evaluate(()=>npcs[0].personality),'family');await closeSaves();
 await tab('policy');assert(await page.evaluate(()=>assets.audit().ready===Object.values(GENESIS_ASSETS).flatMap(g=>Object.values(g)).filter(d=>d.enabled).length&&assets.audit().loading===0&&assets.errors.size===0));
 // Version 4 river network in the rendered game, plus IndexedDB persistence.
 await page.evaluate(()=>{
   init({terrainVersion:4});paused=true;seed=27;W=128;H=128;
   world=Array.from({length:W*H},(_,i)=>generateTile(i%W,Math.floor(i/W)));
   chunkWorld.rebuild(world,W,H);invalidate();cam={x:W/2,y:H/2,z:Math.min(40/W,24/H)};refresh();draw();
 });
 assert.equal(await page.evaluate(()=>terrainVersion),4);
 assert(await page.evaluate(()=>{
   const plan=GenesisWorld.riverPlan(seed,0,0);
   return plan.channels.filter(c=>c.side!=='junction').length===4&&plan.channels.every(c=>c.points.every(p=>['water','bridge'].includes(at(Math.round(p.x),Math.round(p.y)).type)))&&world.some(t=>t.type==='bridge');
 }));
 if(process.env.RIVER_SCREENSHOT)await page.locator('#map').screenshot({path:process.env.RIVER_SCREENSHOT});
 const riverMap=await page.evaluate(()=>JSON.stringify(world));
 await openSaves();await page.selectOption('#saveSlot','slot5');await page.click('#save');await page.waitForFunction(()=>!saving);await page.evaluate(()=>init());await page.click('#load');await page.waitForFunction(()=>W===128&&H===128&&seed===27);assert.equal(await page.evaluate(()=>terrainVersion),4);assert.equal(await page.evaluate(()=>JSON.stringify(world)),riverMap);await closeSaves();
 await page.evaluate(()=>expandWorld('east'));
 assert(await page.evaluate(()=>Array.from({length:32*H},(_,i)=>({x:128+i%32,y:Math.floor(i/32)})).every(p=>at(p.x,p.y).type===GenesisWorld.tile(seed,p.x,p.y,4).type)));
 // Real Chrome stress run using the same finite-world fixture as Node.
 await page.addScriptTag({path:path.resolve('tests/fixtures/large-town.js')});
 const stress=[];
 for(const quality of ['full','auto'])stress.push(await page.evaluate(quality=>{
   makeStressTown(quality);const start=performance.now();for(let i=0;i<12;i++)step();syncCity();
   updateSimulationFocus();const view=getView(),visibleDetailed=npcs.filter(n=>n.x>=view.x&&n.x<=view.x+40/cam.z&&n.y>=view.y&&n.y<=view.y+24/cam.z).every(n=>!n.remoteJourney&&!cities[n.city||'capital'].remote.active);return {visibleDetailed,mode:quality,population:npcs.length,plans:simulationStats.plans,near:simulationStats.near,far:simulationStats.far,ms:performance.now()-start,valid:Object.values(cities).every(c=>['food','wood','ore','fiber','treasury'].every(k=>Number.isFinite(c[k])&&c[k]>=0))};
 },quality));
 assert(stress.every(r=>r.population===1000&&r.valid));assert(stress[1].plans<stress[0].plans);assert(stress[1].far>0&&stress[1].near>0);assert.equal(stress[1].far+stress[1].near,8);assert(stress.every(r=>r.visibleDetailed),'visible residents must use detailed minute movement');
 const eveningStress=await page.evaluate(()=>{time=60;for(let i=0;i<11;i++)step();cam={x:W/2,y:H/2,z:Math.min(40/W,24/H)};const start=performance.now();for(let i=0;i<6;i++)draw();return {social:npcs.filter(n=>n.lastSocialDay===Math.floor(minutes()/1440)).length,drawMeanMs:(performance.now()-start)/6}});
 assert(eveningStress.social>0);assert(Number.isFinite(eveningStress.drawMeanMs));console.log('Chrome 1000 residents',JSON.stringify({stress,eveningStress}));
  await page.setViewportSize({width:390,height:844});await tab('life');await page.waitForTimeout(300);assert.equal(await page.locator('#donationQuantity').getAttribute('max'),'100');assert.equal(await page.locator('#map').count(),1);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);
 console.log('Chrome: minute clock, pause, zoning, policies, save/load, modes, day jump, mobile viewport, IndexedDB slots, autosave, export/import, cities/research/culture/trade, v0.8 commissions/mining/talk/held input, branching rivers/save/expansion, village routines/gifts/donations/observation, 1000-resident simulation/render: passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
