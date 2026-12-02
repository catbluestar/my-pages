const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 page.on('dialog',dialog=>dialog.accept());
 const out=process.env.FRONTIER_FORESTRY_SCREENSHOTS||path.resolve('../frontier-forestry-review/browser');fs.mkdirSync(out,{recursive:true});
 try{
  await page.evaluate(()=>{init({seed:5});paused=true;cam={x:8,y:26,z:1.5};for(let y=23;y<=29;y++)for(let x=5;x<=11;x++)Object.assign(at(x,y),{type:'grass',zone:'green'});const n=npcs[0];n.x=7;n.y=26;n.job='伐木工';n.shop=null;n.axe=true;Object.assign(at(8,26),{type:'tree',stock:1,zone:'green',city:'capital'});invalidate();draw()});
  await page.locator('#map').screenshot({path:path.join(out,'forest-before.png')});
  const forest=await page.evaluate(()=>{const n=npcs[0],cash=GenesisCommerce.worldCash(snapshot()),before=wood,result=cutTreeAt({x:8,y:26},1,n);wood+=result.quantity;draw();return {cash,before,wood,tree:at(8,26).type,plot:n.replantPlot}});
  assert.equal(forest.tree,'grass');assert.equal(forest.wood,forest.before+1);
  await page.locator('#map').screenshot({path:path.join(out,'forest-felled.png')});
  assert(await page.evaluate(()=>workReplanting(npcs[0])));assert.equal(await page.evaluate(()=>npcs[0].action),'種植樹苗');
  await page.evaluate(()=>draw());await page.locator('#map').screenshot({path:path.join(out,'forest-sapling.png')});
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot2');await page.locator('#saveName').fill('十年樹苗');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#exportSave').click()]);const backupFile=path.join(out,'forest-backup.json');await download.saveAs(backupFile);
  const backup=JSON.parse(fs.readFileSync(backupFile));assert.equal(backup.data.forestry.planted,1);const plot=backup.data.forestry.plots[forest.plot];assert.equal(plot.plantedAt,backup.data.time);
  await page.evaluate(()=>init({seed:9}));await page.locator('#importSave').setInputFiles(backupFile);await page.waitForFunction(()=>$('saveStatus').textContent.includes('備份已匯入'));await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');await page.getByRole('button',{name:'關閉存檔管理'}).click();
  await page.evaluate(()=>{paused=true;time+=GenesisForestry.maturity-1;updateForestGrowth();draw()});assert.equal(await page.evaluate(()=>at(8,26).type),'grass');
  await page.locator('#map').screenshot({path:path.join(out,'forest-nine-years.png')});
  await page.evaluate(()=>{time++;updateForestGrowth();draw()});assert.equal(await page.evaluate(()=>at(8,26).type),'tree');assert.equal(await page.evaluate(()=>forestry.matured),1);
  assert.equal(await page.evaluate(()=>GenesisCommerce.worldCash(snapshot())),forest.cash);await page.locator('#map').screenshot({path:path.join(out,'forest-mature.png')});
  // A controlled geography, normal residents and normal daily development.
  // This validates crossing behavior, not natural population scale.
  await page.evaluate(()=>{
   init({seed:5});paused=true;for(const t of world){for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',stock:24,growth:0,shade:.5,zone:'auto'})}
   shops={};cities={capital:GenesisCivilization.city('capital','橋頭試驗城',18,16)};activeCity=selectedCity='capital';territoryOwner=null;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(x<28)at(x,y).zone='green';if(x>=28&&x<=39)at(x,y).type='water'}
   for(let x=16;x<28;x++)Object.assign(at(x,16),{type:'road',city:'capital'});for(let x=24;x<28;x++)Object.assign(at(x,16),{type:'grass',zone:'auto'});
   for(const x of [16,20,24]){placeBuilding(x,20,'capital','house',1);at(x,20).plannedSize=2}
   for(const [i,n]of npcs.entries()){n.x=18;n.y=16;n.home={x:16+Math.floor(i/4)*4,y:20};n.shop=null;n.city='capital';n.hunger=10;n.health=100;n.energy=90}
   player.x=18;player.y=16;food=2000;wood=500;treasury=1880;syncCity();invalidate();initializeAgriculture(false);initializeLogistics();initializeCommerce();initializeLife();initializeGovernance(false);initializeWorldEvents(null,false);initializeForestry();enableStreamWorld();const approachPlan=planPioneerLink();if(!approachPlan?.roads.some(p=>p.y===16&&p.x>=24&&p.x<=27))throw Error('bare-bank streamed plan failed');for(let x=24;x<28;x++)at(x,16).type='road';invalidate();cam={x:32,y:16,z:.7};draw();
  });
  await page.locator('#map').screenshot({path:path.join(out,'empty-continent-before.png')});
  const bridge=await page.evaluate(async()=>{const woodBefore=wood,cash=GenesisCommerce.worldCash(snapshot()),start=performance.now();time=143;minutePart=9;await advanceMinuteAsync();syncCity();refresh();draw();return {woodBefore,woodAfter:wood,cash,project:cities.capital.pioneering,population:npcs.length,milliseconds:performance.now()-start}});
  assert.equal(bridge.project.bridgeTiles,12);assert.equal(bridge.population,12);assert(bridge.project.woodSpent>72);assert.equal(await page.evaluate(()=>GenesisCommerce.worldCash(snapshot())),bridge.cash);
  await page.locator('#map').screenshot({path:path.join(out,'bridge-and-starter-house.png')});
  const walkers=await page.evaluate(async()=>{const crossed=new Set();for(let i=0;i<2880;i++){await advanceMinuteAsync();for(const n of npcs)if(n.x>=28&&n.x<=39&&at(n.x,n.y).type==='bridge')crossed.add(n.id);if(i%60===0)await new Promise(r=>setTimeout(r,0))}syncCity();refresh();draw();return {crossed:[...crossed],settlers:npcs.filter(n=>n.home?.x>=40&&n.x>=40).map(n=>n.id),cash:GenesisCommerce.worldCash(snapshot()),valid:GenesisCivilization.validState(snapshot())}});
  assert(walkers.crossed.length>0&&walkers.settlers.length>0);assert(walkers.valid);assert.equal(walkers.cash,bridge.cash);
  await page.locator('#map').screenshot({path:path.join(out,'inhabited-continent-after.png')});
  const heightRollback=await page.evaluate(()=>{const heightBefore=H,s=GenesisStream.store(world);ensureWorldIndex();s.resize(W,H+32);H+=32;chunkWorld.rebuild(world,W,H);invalidate();ensureWorldIndex();let tree=null;for(let y=heightBefore+2;y<Math.min(H,heightBefore+18)&&!tree;y++)for(let x=24;x<Math.min(W,60);x++)if(at(x,y).type==='tree'){tree={x,y};break}if(!tree||!targets('tree').some(p=>p.x===tree.x&&p.y===tree.y))throw Error('temporary southern tree was not indexed');s.resize(W,heightBefore);H=heightBefore;chunkWorld.rebuild(world,W,H);invalidate();const outside=targets('tree').filter(p=>!inside(p.x,p.y));refresh();draw();return {heightBefore,temporaryHeight:heightBefore+32,staleCoordinates:outside.length,valid:GenesisCivilization.validState(snapshot()),cash:GenesisCommerce.worldCash(snapshot())}});assert.equal(heightRollback.staleCoordinates,0);assert(heightRollback.valid);assert.equal(heightRollback.cash,2010);
  await page.setViewportSize({width:390,height:844});await page.locator('#tab-cities').click();await page.screenshot({path:path.join(out,'bridge-forest-mobile.png'),fullPage:true});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  const report={status:'passed',url:session.url,scope:'controlled geography and targeted forest maturity, separate from natural population validation',forest:{finiteTimber:true,vanishes:true,workerReplants:true,maturityDays:30,indexedDB:true,backupImport:true,currencyConserved:true},bridge,walkers,heightRollback,mobile390:true,errors:session.errors,httpErrors:session.httpErrors};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
