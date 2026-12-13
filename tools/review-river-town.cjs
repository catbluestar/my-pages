'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const journey=require('../tests/helpers/player-journey.cjs');
(async()=>{
 const repo=path.resolve(__dirname,'..'),input=process.env.RIVER_TOWN_SAVE||path.join(repo,'tests/fixtures/normal-village-v024-river1.json'),out=process.env.RIVER_TOWN_SCREENSHOTS||path.resolve(repo,'../save-safety-review-v0311/river-journey');
 fs.mkdirSync(out,{recursive:true});
 const raw=fs.readFileSync(input),data=JSON.parse(raw),backup=path.join(out,'input-backup.json');
 assert.equal(data.npcs.length,43);fs.writeFileSync(backup,JSON.stringify({format:'GENESIS',version:1,data}));
 const names=Object.keys(JSON.parse(fs.readFileSync(path.join(repo,'validation/market-life-v029.json'))).sourceSHA256),source=Object.fromEntries(names.map(p=>[p,crypto.createHash('sha256').update(fs.readFileSync(path.join(repo,p))).digest('hex')]));
 const session=await require('../tests/helpers/browser-session.cjs').open({seed:7,hasTouch:true}),{page}=session;
 const report={status:'running',source:session.url,sourceSHA256:source,input:path.relative(repo,input),inputSHA256:crypto.createHash('sha256').update(raw).digest('hex'),scope:'Original normallygrown43-person river seed1 saved world. Actual import, descent, keyboard steps along existing bridge/main/square/shop/house lane/outer farm, wholepage IndexedDB and390px. Paused walking isolates existing layout; player/camera and exactly two normal enter/leave journal notes may change. No road construction, teleports, money/resources/NPC injection. This does not prove all urban block/industry quality or novice/physical-device usability.',stages:[]};
 page.on('dialog',d=>d.accept());
 try{
  await journey.pause(page);await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot3');await page.locator('#importSave').setInputFiles(backup);await page.waitForFunction(()=>$('saveStatus').textContent.includes('備份已匯入'));await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');await page.getByRole('button',{name:'關閉存檔管理'}).click();await journey.pause(page);
  assert.equal(await page.evaluate(()=>mode),'god');
  const stable=()=>page.evaluate(()=>{const d=snapshot();delete d.player;delete d.cam;delete d.logs;return JSON.stringify(d)}),unchanged=await stable(),journalBefore=await page.evaluate(()=>logs.slice());
  fs.writeFileSync(path.join(out,'world-before-walk.json'),unchanged);
  const plan=await page.evaluate(()=>{
   const before=JSON.stringify(snapshot()),rng=Math.random;Math.random=()=>{throw Error('river journey planning consumed RNG')};
   try{
    const city=cities.capital,u=city.urbanPlan,hub=u.hubs.find(h=>h.primary&&urbanHubOpen(h)),core=urbanHubEntrance(hub),street=u.streets.find(s=>s.id.startsWith('bridge:')),bridge=street.path[street.path.length-1];
    if(at(bridge.x,bridge.y).type!=='bridge')throw Error('genuine river bridge endpoint missing');
    const main=urbanRoute(bridge,core,null,true);if(!main)throw Error('no existing bridge-to-core street');
    const [marketID,market]=Object.entries(shops).find(([,s])=>s.type==='market'&&(s.city||'capital')==='capital'),marketAccess=buildingAccess(market),marketEntry=marketAccess.entry,marketPath=urbanRoute(core,marketEntry,null,true);if(!marketPath)throw Error('market has no existing paved route from core');
    const homes=homeList().map(home=>{const access=buildingAccess(home),entry=access?.entry,p=entry&&isRoad(at(entry.x,entry.y).type)?urbanRoute(marketEntry,entry,null,true):null;return p?{home,entry,direction:access.direction,role:at(entry.x,entry.y).urbanRole||null,path:p}:null}).filter(Boolean).sort((a,b)=>(a.role==='lane'?-10000:0)-(b.role==='lane'?-10000:0)+a.path.length-b.path.length),house=homes[0];if(!house||house.role!=='lane')throw Error('no reachable real residential lane');
    const farms=targets('farm').filter(p=>urbanDistance(p,hub)>=8).flatMap(farm=>around(farm).filter(p=>isRoad(at(p.x,p.y).type)&&walk(p.x,p.y)).map(entry=>({farm,entry,path:urbanRoute(house.entry,entry,null,true)}))).filter(p=>p.path).sort((a,b)=>a.path.length-b.path.length),farm=farms[0];if(!farm)throw Error('no outer farm next to the existing street network');
    if(JSON.stringify(snapshot())!==before)throw Error('river planning changed world');
    return {population:npcs.length,currency:GenesisCommerce.worldCash(snapshot()),bridge,core,hub:{name:hub.name,x:hub.x,y:hub.y,visits:hub.visits,marketVisits:hub.marketVisits},main,market:{id:marketID,entry:marketEntry,direction:marketAccess.direction,path:marketPath},house,farm,streetName:street.name};
   }finally{Math.random=rng}
  });
  assert.equal(plan.population,43);assert.equal(plan.currency,2010);report.plan=plan;
  await page.getByRole('button',{name:'全圖',exact:true}).click();await page.locator('#map').screenshot({path:path.join(out,'00-original-river-overview.png')});
  await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);
  let walked=0;
  async function follow(points){
   assert.deepEqual(await journey.point(page),points[0]);
   for(const p of points.slice(1)){
    const from=await journey.point(page),dx=p.x-from.x,dy=p.y-from.y,key=dx===1&&dy===0?'d':dx===-1&&dy===0?'a':dy===1&&dx===0?'s':dy===-1&&dx===0?'w':null;assert(key,'adjacent actual street step');await journey.step(page,key);assert.deepEqual(await journey.point(page),p);walked++;
   }
  }
  async function capture(name){
   const state=await page.evaluate(()=>({position:{x:player.x,y:player.y},tile:at(player.x,player.y).type,role:at(player.x,player.y).urbanRole||null,minute:minutes(),population:npcs.length,currency:GenesisCommerce.worldCash(snapshot())}));assert.equal(state.population,43);assert.equal(state.currency,2010);report.stages.push({name,...state});await page.locator('#map').screenshot({path:path.join(out,name+'.png')});
  }
  const approach=await journey.route(page,plan.bridge);assert(approach);await journey.follow(page,approach.keys);walked+=approach.keys.length;assert.deepEqual(await journey.point(page),plan.bridge);await capture('01-real-river-bridge');
  const middle=Math.floor(plan.main.length/2);await follow(plan.main.slice(0,middle+1));await capture('02-existing-main-street');await follow(plan.main.slice(middle));await capture('03-public-market-square');
  await follow(plan.market.path);assert.equal(await page.evaluate(()=>playerShopTarget()),plan.market.id);await capture('04-actual-market-door');await page.keyboard.press('e');await page.waitForFunction(id=>room?.id===id&&!transitioning,plan.market.id);await page.locator('#map').screenshot({path:path.join(out,'04b-actual-market-interior.png')});await page.keyboard.press('e');await page.waitForFunction(()=>!room&&!transitioning);assert.deepEqual(await journey.point(page),plan.market.entry);
  await follow(plan.house.path);await capture('05-residential-lane');await follow(plan.farm.path);await capture('06-outer-working-fields');
  const afterWalk=await stable();fs.writeFileSync(path.join(out,'world-after-walk.json'),afterWalk);
  const beforeData=JSON.parse(unchanged),afterData=JSON.parse(afterWalk),changedKeys=Object.keys(beforeData).filter(k=>JSON.stringify(beforeData[k])!==JSON.stringify(afterData[k]));assert.deepEqual(changedKeys,[],'all original tiles/NPCs/resources/cityhistory/time unchanged');
  const journalAfter=await page.evaluate(()=>logs.slice());assert.deepEqual(journalAfter,['離開市集','降臨者進入市集',...journalBefore].slice(0,18),'only the two actual enter/leave journal notes are added');report.playerJournalNotes=['降臨者進入市集','離開市集'];
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot5');await page.locator('#saveName').fill('河岸橋主街市場住宅田野旅程');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));const stored=await page.evaluate(async()=>JSON.stringify((await saveStore.load('slot5')).data));await page.getByRole('button',{name:'關閉存檔管理'}).click();await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>assets.audit().loading===0&&assets.audit().waiting===0&&npcs.length>0);await journey.pause(page);await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot5');await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');await page.getByRole('button',{name:'關閉存檔管理'}).click();const restored=await page.evaluate(()=>snapshot()),savedWorld=JSON.parse(stored);assert.deepEqual(restored.logs,['讀取成功',...savedWorld.logs].slice(0,18),'normal load adds exactly its read-success journal note');delete restored.logs;delete savedWorld.logs;delete restored.cam;delete savedWorld.cam;const reloadChanges=Object.keys(savedWorld).filter(k=>JSON.stringify(savedWorld[k])!==JSON.stringify(restored[k]));assert.deepEqual(reloadChanges,[],'whole saved gameplay state survives page reload');report.fullPageNamedReload=true;
  if(await page.evaluate(()=>mode==='god')){await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning)}
  await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.screenshot({path:path.join(out,'07-river-journey-mobile390.png'),fullPage:true});assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.status='passed';report.keyboardSteps=walked;report.unchangedOriginalWorld=true;report.mobile390=true;report.errors=session.errors;report.httpErrors=session.httpErrors;console.log(JSON.stringify({status:report.status,keyboardSteps:walked,realStages:report.stages.length,fullPageNamedReload:true,currency:2010,originalResidents:43}));
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
