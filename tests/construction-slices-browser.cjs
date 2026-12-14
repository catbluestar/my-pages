'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 const out=process.env.CONSTRUCTION_SCREENSHOTS||path.resolve('../construction-review-v0183/browser');fs.mkdirSync(out,{recursive:true});
 const data=JSON.parse(fs.readFileSync(process.env.NATURAL_TEST_SAVE||path.resolve('../town-review-v018/natural-final/seed-2/natural-1000-save.json')));
 try{
  assert.equal(await page.evaluate(()=>GENESIS_VERSION),'0.31.2');assert(data.npcs.length>=1000);
  const prepare=async()=>page.evaluate(data=>{applySavedRecord({name:'自然千人建設分段',data});paused=true;$('autoSave').checked=false;for(let i=0;i<239;i++)advanceMinute();Object.assign(developmentSliceStats,{slices:0,maxMs:0,totalMs:0,lastStage:''});return {minute:minutes(),population:npcs.length}},data);
  const jumpStart=await prepare();
  // Hold one actual construction yield solely to make interaction checks
  // deterministic. This controlled gate is not a latency measurement.
  await page.evaluate(()=>{
   window.originalConstructionYield=yieldSimulationTask;window.constructionGate=false;
   yieldSimulationTask=async()=>{if(!constructionGate&&developmentSliceStats.slices>0){constructionGate=true;await new Promise(resolve=>window.releaseConstructionYield=resolve)}return originalConstructionYield()};
  });
  await page.locator('#tab-people').click();if(!await page.locator('#jumpSettings').evaluate(el=>el.open))await page.locator('#jumpSettings > summary').click();await page.locator('#jumpDays').fill('1');await page.locator('#jump').click();await page.waitForFunction(()=>constructionGate&&simulationBusy,null,{timeout:30000});
  const held=await page.evaluate(()=>({city:activeCity,people:npcs.length,indexed:npcIndex.size,cash:GenesisCommerce.worldCash(snapshot()),depth:shopDirectoryDepth,stage:developmentSliceStats.lastStage,camX:cam.x,camY:cam.y}));
  assert.equal(held.city,'capital');assert.equal(held.people,held.indexed);assert.equal(held.cash,2010);assert.equal(held.depth,0);
  const box=await page.locator('#map').boundingBox();await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.5+45,box.y+box.height*.5+20,{steps:3});await page.mouse.up();
  assert(await page.evaluate(p=>cam.x!==p.camX||cam.y!==p.camY,held),'camera remains operable during a construction yield');
  await page.locator('#cancelJump').click();await page.evaluate(()=>{yieldSimulationTask=originalConstructionYield;releaseConstructionYield()});await page.waitForFunction(()=>!jumping&&!simulationBusy);
  const stopped=await page.evaluate(()=>({minute:minutes(),paused,valid:GenesisCivilization.validState(snapshot()),cash:GenesisCommerce.worldCash(snapshot()),notice:$('jumpNotice').textContent}));assert(stopped.paused&&stopped.valid);assert.equal(stopped.cash,2010);assert.equal(stopped.minute,jumpStart.minute+1,'cancel completes exactly the pending construction tick');assert(stopped.notice.includes('已停止'));

  const saveStart=await prepare();
  await page.evaluate(()=>{
   window.originalConstructionTimer=window.setTimeout;window.normalConstructionGate=false;
   window.setTimeout=function(fn,delay,...args){if(delay===0&&simulationBusy&&developmentSliceStats.slices>0&&!normalConstructionGate){normalConstructionGate=true;window.releaseNormalConstruction=()=>originalConstructionTimer(fn,0,...args);return -1}return originalConstructionTimer(fn,delay,...args)};
   window.constructionUpdate=advanceMinuteAsync();
  });
  await page.waitForFunction(()=>normalConstructionGate&&simulationBusy);
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot4');await page.locator('#saveName').fill('建設完成後儲存');await page.locator('#save').click();
  let downloaded=false;page.once('download',()=>downloaded=true);const backupPromise=page.waitForEvent('download');await page.locator('#exportCurrent').click();await page.waitForTimeout(30);
  assert.equal(downloaded,false,'backup waits for the complete simulation tick');assert(await page.evaluate(()=>saving&&simulationBusy&&!$('saveStatus').textContent.includes('儲存成功')));
  await page.evaluate(()=>{window.setTimeout=originalConstructionTimer;releaseNormalConstruction()});await page.evaluate(()=>constructionUpdate);await page.waitForFunction(()=>!saving&&$('saveStatus').textContent.includes('儲存成功'));
  const download=await backupPromise,backupPath=path.join(out,'construction-complete-backup.json');await download.saveAs(backupPath);const backup=JSON.parse(fs.readFileSync(backupPath));
  const stored=await page.evaluate(async()=>{const r=await saveStore.load('slot4');return {minute:480+r.data.time*10+r.data.minutePart,ids:r.data.npcs.map(n=>n.id),liveIds:npcs.map(n=>n.id),valid:GenesisCivilization.validState(r.data),cash:GenesisCommerce.worldCash(r.data),liveMinute:minutes()}});
  assert.equal(stored.minute,saveStart.minute+1);assert.equal(stored.minute,stored.liveMinute);assert.deepEqual(stored.ids,stored.liveIds);assert(stored.valid);assert.equal(stored.cash,2010);assert.deepEqual(backup.data.npcs.map(n=>n.id),stored.ids);assert.equal(480+backup.data.time*10+backup.data.minutePart,stored.minute);
  await page.getByRole('button',{name:'關閉存檔管理'}).click();await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('#map').screenshot({path:path.join(out,'construction-mobile.png')});
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  const report={status:'passed',url:session.url,scope:'Genuine natural1420 save, actual construction stages with controlled gates for interleaving correctness; gates are not performance measurements',initialPopulation:data.npcs.length,held,stopped,stored:{minute:stored.minute,population:stored.ids.length,valid:stored.valid,cash:stored.cash},camera:true,cancelAtCompleteTick:true,IndexedDBAndBackupWaitForTick:true,mobile390:true,errors:session.errors,httpErrors:session.httpErrors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
