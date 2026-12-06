const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 const out=process.env.SHOP_SCREENSHOTS||path.resolve('../shop-quality-review/entry');fs.mkdirSync(out,{recursive:true});
 try{
  await page.addScriptTag({path:path.resolve('tests/fixtures/art-town.js')});
  await page.evaluate(()=>{prepareArtTown();initializeCommerce();mode='player';for(const [i,id]of Object.keys(shops).entries()){const sh=shops[id],n=npcs[i];sh.owner=n.id;n.shop=id;n.x=sh.x;n.y=sh.y+1;n.action='經營'+def(id).name}controls()});
  const approach=async(id,x=0,y=1)=>{
   await page.evaluate(({id,x,y})=>{clearRoom();time=24;minutePart=0;mode='player';const sh=shops[id];player.x=sh.x+x;player.y=sh.y+y;motion.reset();controls();refresh();draw();canvas.focus()}, {id,x,y});
  };
  const enter=async id=>{await page.keyboard.press('e');await page.waitForFunction(id=>room?.id===id&&!transitioning,id)};
  const entered=[];
  for(const id of ['bakery','smith','market','tailor','inn','library','school','clinic']){await approach(id);await enter(id);entered.push(id)}
  // Chinese-character key with the same physicalKeyE. This exercises actual
  // browser dispatch; it is not a claim of testing a hardware operating-system IME.
  await approach('bakery');await page.evaluate(()=>canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'ㄍ',code:'KeyE',bubbles:true})));await page.waitForFunction(()=>room?.id==='bakery'&&!transitioning);
  await approach('bakery',1,1);await enter('bakery');
  await approach('bakery',0,2);await enter('bakery');
  await approach('bakery',1,1);await page.evaluate(()=>{at(8,12).type='wall';at(9,11).type='wall';invalidate()});await page.keyboard.press('e');await page.waitForTimeout(650);assert.equal(await page.evaluate(()=>room),null);assert.equal(await page.evaluate(()=>playerShopTarget()),null);
  await page.evaluate(()=>{at(8,12).type='road';at(9,11).type='grass';invalidate()});
  await approach('bakery');await page.evaluate(()=>{time=84;refresh();draw()});await page.keyboard.press('e');assert.equal(await page.evaluate(()=>room),null);await page.waitForTimeout(300);assert((await page.locator('#hint').innerText()).includes('營業時間 07:00–20:00'));
  await page.locator('#map').screenshot({path:path.join(out,'closed-shop.png')});
  await approach('bakery');await page.evaluate(()=>{shops.bakery.commerce.status='closed';refresh()});await page.keyboard.press('e');assert.equal(await page.evaluate(()=>room),null);assert((await page.locator('#hint').innerText()).includes('停業整頓'));await page.evaluate(()=>{shops.bakery.commerce.status='open'});
  // Match actual south-door distances: the player stands between two doorways.
  // An open branch wins the tie without reaching a farther shop.
  await approach('bakery',1,1);await page.evaluate(()=>{shops.bakery.commerce.status='closed';const sh=shops.market;at(sh.x,sh.y).type='grass';sh.x=10;sh.y=11;at(10,11).type='market';invalidate()});await enter('market');
  await page.evaluate(()=>{prepareArtTown();initializeCommerce();mode='player';const sh=shops.bakery,n=npcs[0];sh.owner=n.id;n.shop='bakery';n.x=sh.x;n.y=sh.y+1;n.action='經營麵包店';player.gold=100;controls()});await approach('bakery');
  await page.locator('#tab-economy').click();await page.locator('#branchDetails > summary').click();await page.locator('#branchSelect').focus();assert.equal(await page.evaluate(()=>document.activeElement.id),'branchSelect');await page.keyboard.press('e');await page.waitForTimeout(650);assert.equal(await page.evaluate(()=>room),null);
  // Clicking the map hands keyboard control back from a settings selector.
  await page.locator('#map').click();assert.equal(await page.evaluate(()=>document.activeElement===canvas),true);assert.equal(await page.evaluate(()=>room),null);
  await page.keyboard.press('Control+e');await page.waitForTimeout(650);assert.equal(await page.evaluate(()=>room),null);await enter('bakery');
  await page.evaluate(()=>{room.x=9;room.y=5;draw()});await page.keyboard.press('e');await page.waitForFunction(()=>$('shop').open);
  const before=await page.evaluate(()=>({gold:player.gold,bread:player.bread,cash:shops.bakery.cash,stock:shops.bakery.stock.bread,price:itemPrice('bakery','bread')}));
  await page.locator('#shopItems button').first().click();assert.deepEqual(await page.evaluate(()=>({gold:player.gold,bread:player.bread,cash:shops.bakery.cash,stock:shops.bakery.stock.bread})),{gold:before.gold-before.price,bread:before.bread+1,cash:before.cash+before.price,stock:before.stock-1});
  await page.locator('#shopClose').click();await page.evaluate(()=>{room.x=9;room.y=10});await page.keyboard.press('e');await page.waitForFunction(()=>!room&&!transitioning);
  // Physical movement also works with localized key labels and releases cleanly.
  const startX=await page.evaluate(()=>player.x);await page.evaluate(()=>{canvas.focus();window.dispatchEvent(new KeyboardEvent('keydown',{key:'ㄎ',code:'KeyD',bubbles:true}));window.dispatchEvent(new KeyboardEvent('keyup',{key:'ㄎ',code:'KeyD',bubbles:true}))});assert.equal(await page.evaluate(()=>player.x),startX+1);await page.waitForTimeout(350);assert.equal(await page.evaluate(()=>player.x),startX+1);
  const save=await page.evaluate(async()=>{const data=createSaveSnapshot();await saveStore.save('slot5','商鋪進入回歸',data);const record=await saveStore.load('slot5');applySavedRecord(record);paused=true;return {gold:player.gold,bread:player.bread,backend:saveStore.backend}});assert.equal(save.gold,before.gold-before.price);assert.equal(save.bread,before.bread+1);assert.equal(save.backend,'IndexedDB');
  await approach('bakery',1,1);await page.locator('#map').screenshot({path:path.join(out,'entry-hint.png')});assert((await page.locator('#hint').innerText()).includes('按 E 進入麵包店'));await enter('bakery');
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  const report={status:'passed',url:session.url,entered,localizedPhysicalKey:'browser KeyboardEvent, not hardware IME',diagonalAndTwoTileApproach:'passed',wallBlocked:'passed',closedHoursAndBusiness:'passed',branchTie:'passed',focusAndModifierGuards:'passed',counterPurchaseAndExit:'passed',save,errors:session.errors,httpErrors:session.httpErrors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
