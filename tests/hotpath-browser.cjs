'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 const out=process.env.HOTPATH_SCREENSHOTS||path.resolve('../optimization-review-v0182/browser');fs.mkdirSync(out,{recursive:true});
 try{
  const naturalPath=process.env.NATURAL_TEST_SAVE||path.resolve('../town-review-v018/natural-final/seed-2/natural-1000-save.json');
  const saved=JSON.parse(fs.readFileSync(naturalPath));assert(saved.npcs.length>=1000);
  await page.evaluate(data=>{applySavedRecord({name:'自然城市效能驗收',data});paused=true;$('autoSave').checked=false},saved);
  assert.equal(await page.evaluate(()=>GENESIS_VERSION),'0.28.0');
  const catalog=await page.evaluate(()=>{
   const before=JSON.stringify(snapshot());shopDirectoryCache=null;const rebuilds=shopDirectoryStats.rebuilds,scanned=shopDirectoryStats.scanned;
   for(let i=0;i<1000;i++)for(const type of ['library','bakery','market'])localOfType(type);
   const builds=shopDirectoryStats.rebuilds-rebuilds,reads=shopDirectoryStats.scanned-scanned;
   const id=localOfType('library').find(id=>shops[id].commerce);if(!id)throw Error('Natural town has no library');
   const status=shops[id].commerce.status;shops[id].commerce.status='closed';const closed=!localOfType('library').includes(id);shops[id].commerce.status=status;
   return {builds,reads,shops:Object.keys(shops).length,closed,unchanged:before===JSON.stringify(snapshot()),minute:minutes(),population:npcs.length};
  });
  assert.equal(catalog.builds,1);assert.equal(catalog.reads,catalog.shops);assert(catalog.closed&&catalog.unchanged);
  await page.locator('#tab-people').click();if(!await page.locator('#jumpSettings').evaluate(el=>el.open))await page.locator('#jumpSettings > summary').click();
  await page.locator('#jumpDays').fill('1');const started=Date.now();await page.locator('#jump').click();await page.waitForFunction(()=>!jumping&&$('jumpNotice').textContent.startsWith('完成'),null,{timeout:60000});
  const complete=await page.evaluate(()=>({minute:minutes(),population:npcs.length,valid:GenesisCivilization.validState(snapshot()),cash:GenesisCommerce.worldCash(snapshot()),paused,busy:simulationBusy,jumping}));
  assert.equal(complete.minute-catalog.minute,1440);assert(complete.valid&&complete.paused&&!complete.busy&&!complete.jumping);assert.equal(complete.cash,2010);
  const jumpMilliseconds=Date.now()-started;
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot5');await page.locator('#saveName').fill('千人城市優化驗收');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));
  const ids=await page.evaluate(()=>ofType('library').join(','));await page.evaluate(()=>{init({seed:5});paused=true});assert.equal(await page.evaluate(()=>ofType('library').length),0);
  await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');assert.equal(await page.evaluate(()=>ofType('library').join(',')),ids);await page.getByRole('button',{name:'關閉存檔管理'}).click();
  await page.locator('#tab-cities').click();await page.setViewportSize({width:390,height:844});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await page.locator('#map').screenshot({path:path.join(out,'natural-city-mobile.png')});
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  const report={status:'passed',url:session.url,scope:'Genuine natural1420-person save; shared live shop membership, actual one-day UI jump, IndexedDB/new world/load and390px. No synthetic population.',catalog,complete,jumpMilliseconds,errors:session.errors,httpErrors:session.httpErrors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
