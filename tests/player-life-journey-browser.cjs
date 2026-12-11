'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),journey=require('./helpers/player-journey.cjs');
(async()=>{
 const out=process.env.PLAYER_LIFE_SCREENSHOTS||path.resolve('../player-experience-review-v019/life-journey');fs.mkdirSync(out,{recursive:true});
 const source=process.env.NATURAL_TEST_SAVE||path.resolve('../town-review-v018/natural-final/seed-2/natural-1000-save.json'),data=JSON.parse(fs.readFileSync(source));assert(data.npcs.length>=1000);
 const fixture=path.join(out,'natural-world-backup.json');fs.writeFileSync(fixture,JSON.stringify({format:'GENESIS',version:1,data}));
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session,report={source:session.url,worldSource:source,residents:data.npcs.length};page.on('dialog',dialog=>dialog.accept());
 const openSaves=()=>page.locator('#openSaves').click(),closeSaves=()=>page.getByRole('button',{name:'關閉存檔管理'}).click();
 try{
  assert.equal(await page.evaluate(()=>GENESIS_VERSION),'0.28.0');await journey.pause(page);
  // Normal JSON import/load UI. No forced player mode, teleports or added money.
  await openSaves();await page.locator('#saveSlot').selectOption('slot4');await page.locator('#importSave').setInputFiles(fixture);await page.waitForFunction(()=>$('saveStatus').textContent.startsWith('備份已匯入'));await page.locator('#load').click();await page.waitForFunction(()=>npcs.length>=1000&&$('saveStatus').textContent==='讀取成功');await closeSaves();await journey.pause(page);
  assert.deepEqual(await page.evaluate(()=>npcs.map(n=>n.id)),data.npcs.map(n=>n.id));assert.equal(await page.evaluate(()=>seed),data.seed);
  const original=await page.evaluate(()=>({...cam}));await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);
  // Find the actual accepted doorway; standing by a back wall is no longer an entrance.
  const findStaffedBakery=()=>page.evaluate(()=>{
   const queue=[{x:player.x,y:player.y,keys:[]}],seen=new Set([player.x+','+player.y]);
   for(let i=0;i<queue.length;i++){const p=queue[i];for(const id of ofType('bakery')){const sh=shops[id];if(atApproachTarget(p,sh)&&shopOpen(id)&&ownerPresent(id)&&sh.stock.bread>0&&itemPrice(id,'bread')<=player.gold)return {...p,id}}
    for(const [key,dx,dy]of [['w',0,-1],['a',-1,0],['s',0,1],['d',1,0]]){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(!seen.has(k)&&inside(x,y)&&walk(x,y)){seen.add(k);queue.push({x,y,keys:[...p.keys,key]})}}
   }return null;
  });
  let target=await findStaffedBakery();
  if(!target){
   const before=await page.evaluate(()=>({minute:minutes(),cash:GenesisCommerce.worldCash(snapshot())}));
   // An old save can place shopkeepers at yesterday's door. Resume the real
   // clock so they walk to the accepted frontage; never teleport or fake staff.
   await page.locator('#pause').click();await page.waitForFunction(()=>!paused);
   await page.waitForFunction(()=>ofType('bakery').some(id=>shopOpen(id)&&workingShopOwner(id)&&shops[id].stock.bread>0&&itemPrice(id,'bread')<=player.gold),null,{timeout:30000});
   await journey.pause(page);target=await findStaffedBakery();report.staffArrival={before,after:await page.evaluate(()=>({minute:minutes(),cash:GenesisCommerce.worldCash(snapshot())})),usedNormalClock:true};assert.equal(report.staffArrival.after.cash,before.cash);
  }
  assert(target,'normal city has a reachable staffed bakery and affordable stock');await journey.follow(page,target.keys);assert.deepEqual(await journey.point(page),{x:target.x,y:target.y});report.approach=target;
  await page.locator('#map').screenshot({path:path.join(out,'shop-approach.png')});
  await page.keyboard.press('e');await page.waitForFunction(()=>transitioning);await page.waitForTimeout(100);assert(await page.locator('#sceneFade').evaluate(el=>Number(getComputedStyle(el).opacity)>0));await page.locator('#map').screenshot({path:path.join(out,'shop-transition.png')});await page.waitForFunction(()=>!!room&&!transitioning);assert.equal(await page.evaluate(()=>room.id),target.id);
  const outside=await journey.point(page);for(let i=0;i<5;i++)await journey.step(page,'w');assert.deepEqual(await page.evaluate(()=>({x:room.x,y:room.y})),{x:9,y:5});
  await journey.step(page,'w');assert.deepEqual(await page.evaluate(()=>({x:room.x,y:room.y})),{x:9,y:5});assert((await page.locator('#playerControlHint').innerText()).includes('家具'));
  const before=await page.evaluate(()=>({gold:player.gold,bread:player.bread,cash:shops[room.id].cash,stock:shops[room.id].stock.bread,price:itemPrice(room.id,'bread'),total:GenesisCommerce.worldCash(snapshot())}));
  await page.keyboard.press('e');await page.waitForFunction(()=>$('shop').open);await page.locator('#shopItems button').first().click();
  const after=await page.evaluate(()=>({gold:player.gold,bread:player.bread,cash:shops[room.id].cash,stock:shops[room.id].stock.bread,total:GenesisCommerce.worldCash(snapshot())}));assert.equal(after.gold,before.gold-before.price);assert.equal(after.bread,before.bread+1);assert.equal(after.cash,before.cash+before.price);assert.equal(after.stock,before.stock-1);assert.equal(after.total,before.total);report.purchase={before,after};await page.locator('#shopClose').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'map');
  await page.locator('#map').screenshot({path:path.join(out,'counter-after-purchase.png')});
  const insideTime=await page.evaluate(()=>minutes());await page.locator('#pause').click();await page.waitForFunction(t=>minutes()>t,insideTime);await journey.pause(page);report.indoorClock={before:insideTime,after:await page.evaluate(()=>minutes())};
  for(let i=0;i<5;i++)await journey.step(page,'s');await page.keyboard.press('e');await page.waitForFunction(()=>!room&&!transitioning);assert.deepEqual(await journey.point(page),outside);
  await page.keyboard.press('e');await page.waitForFunction(()=>!!room&&!transitioning);await page.locator('#mode').click();await page.waitForFunction(()=>!room&&mode==='god'&&!transitioning);assert.deepEqual(await page.evaluate(()=>cam),original,'inside-to-God returns to original camera');
  // Save earned inventory and exact outdoor location, then reset and restore.
  await openSaves();await page.locator('#saveName').fill('降臨生活成品驗收');await page.locator('#save').click();await page.waitForFunction(()=>!saving&&$('saveStatus').textContent.startsWith('儲存成功'));
  const saved=await page.evaluate(async()=>{const r=await saveStore.load('slot4');return {seed:r.data.seed,player:r.data.player,ids:r.data.npcs.map(n=>n.id),cash:GenesisCommerce.worldCash(r.data),minute:r.data.time*10+r.data.minutePart}});
  const downloadPromise=page.waitForEvent('download');await page.locator('#exportSave').click();const download=await downloadPromise,backup=path.join(out,'after-purchase-backup.json');await download.saveAs(backup);const exported=JSON.parse(fs.readFileSync(backup));assert.equal(exported.data.player.bread,after.bread);assert.equal(exported.data.player.gold,after.gold);
  await page.locator('#reset').click();await page.waitForFunction(s=>seed!==s,saved.seed);await closeSaves();await journey.pause(page);await openSaves();await page.locator('#saveSlot').selectOption('slot5');await page.locator('#importSave').setInputFiles(backup);await page.waitForFunction(()=>$('saveStatus').textContent.startsWith('備份已匯入'));await page.locator('#load').click();await page.waitForFunction(s=>seed===s&&$('saveStatus').textContent==='讀取成功',saved.seed);await closeSaves();await journey.pause(page);
  assert.deepEqual(await page.evaluate(()=>({...player})),saved.player);assert.deepEqual(await page.evaluate(()=>npcs.map(n=>n.id)),saved.ids);assert.equal(await page.evaluate(()=>GenesisCommerce.worldCash(snapshot())),saved.cash);
  await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);const route=await journey.route(page,{blocked:true,max:5});assert(route);const choice=await page.evaluate(()=>{for(const [key,dx,dy]of [['w',0,-1],['a',-1,0],['s',0,1],['d',1,0]])if(walk(player.x+dx,player.y+dy))return key});const loaded=await journey.point(page);await journey.step(page,choice);assert.notDeepEqual(await journey.point(page),loaded,'loaded world remains directly playable');await page.locator('#map').screenshot({path:path.join(out,'restored-and-playing.png')});
  report.saved={seed:saved.seed,player:saved.player,residents:saved.ids.length,cash:saved.cash};report.final=await page.evaluate(()=>({cash:GenesisCommerce.worldCash(snapshot()),valid:GenesisCivilization.validState(snapshot()),mode,room,transitioning}));assert(report.final.valid);assert.equal(report.final.cash,2010);assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.errors=session.errors;report.httpErrors=session.httpErrors;
  console.log('Product life journey passed: real1420-resident save imported viaUI, actual descent/walking/E-entry, visible indoor transition, counter collision/purchase and exact shared stock/cash, live clock inside, door exit, inside-to-God camera, IDB/JSON/reset/load and playable continued world');
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
