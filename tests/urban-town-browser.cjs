const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:507784373}),{page}=session;
 const out=process.env.TOWN_SCREENSHOTS||path.resolve('../town-review-v018/chrome-town');fs.mkdirSync(out,{recursive:true});const report={fixtures:[],oldSaves:[],surfaces:[],mobile:null};
 try{
  await page.evaluate(()=>{paused=true});await page.addScriptTag({path:path.resolve('tests/fixtures/urban-town.js')});
  for(const form of ['river','farming','woodland','mining']){
   const scene=await page.evaluate(form=>prepareUrbanTown(form),form);assert(scene.valid);assert(scene.hubs&&scene.blocks&&scene.yards);
   const checks=await page.evaluate(()=>{
    const p=cities.capital.urbanPlan,h=p.hubs[0],houses=homeList();const surface=assets.get('terrain','urban-main-road')&&assets.get('terrain','urban-plaza');
    const before=JSON.stringify(snapshot()),originalRandom=Math.random;Math.random=()=>{throw Error('render consumed world randomness')};try{draw();refresh()}finally{Math.random=originalRandom}
    const road=p.streets.find(s=>s.id.startsWith('bridge:'));
    return {snapshotUnchanged:before===JSON.stringify(snapshot()),surfaceReady:!!surface,wellBlocked:!walk(h.well.x,h.well.y),bridgeMain:!!road&&road.path.some(q=>at(q.x,q.y).type==='bridge'),frontages:houses.filter(p=>isRoad(at(p.x,p.y+1).type)).length,houses:houses.length,outerFarms:targets('farm').every(f=>urbanDistance(f,h)>=8),hall:targets('hall').length,market:localOfType('market').length,freight:cities.capital.logistics.warehouses.length,pastures:targets('pasture').length,reserve:p.forestReserve?.points.filter(p=>protectedWoodlandTree(at(p.x,p.y))).length||0,forest:p.forestBelt||null,promenade:p.promenade||null};
   });assert(checks.snapshotUnchanged&&checks.wellBlocked&&checks.bridgeMain&&checks.outerFarms&&checks.hall&&checks.market&&checks.freight&&checks.pastures);assert.equal(checks.frontages,checks.houses);assert(checks.surfaceReady,'formal street and plaza PNGs must be accepted before final browser pass');
   if(form==='woodland'){assert(checks.forest?.trees>0);assert(checks.reserve>=6);}if(form==='river')assert(checks.promenade?.length>0);
   report.fixtures.push({scene,checks});await page.locator('#map').screenshot({path:path.join(out,form+'-town.png')});
  }
  await page.locator('#tab-cities').click();await page.locator('#urbanHistory summary').click();await page.evaluate(()=>refresh());assert((await page.locator('#urbanTownReport').innerText()).includes('礦業工坊鎮'));await page.locator('#urbanHubLocate').click();
  assert(await page.evaluate(()=>cam.z>=.85));await page.screenshot({path:path.join(out,'town-panel-desktop.png'),fullPage:true});
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'town-panel-mobile.png'),fullPage:true});
  report.mobile=await page.evaluate(()=>({width:innerWidth,documentWidth:document.documentElement.scrollWidth,text:$('urbanTownReport').textContent}));assert(report.mobile.documentWidth<=390);
  await page.setViewportSize({width:1440,height:1050});
  for(const savedPath of (process.env.TOWN_OLD_SAVES||'../frontier-forestry-review/natural-final/seed-2/natural-1000-save.json;../frontier-forestry-review/natural-final/seed-1-stream/natural-1000-save.json').split(';')){
   const data=JSON.parse(fs.readFileSync(savedPath));
   const proof=await page.evaluate(data=>{applySavedRecord({data,name:'v0.17舊城'});paused=true;const before=JSON.stringify(snapshot()),cash=GenesisCommerce.worldCash(snapshot()),n=npcs.length;draw();refresh();return {n,cash,unchanged:JSON.stringify(snapshot())===before,legacy:Object.values(cities).every(c=>c.urbanPlan.legacy),valid:GenesisCivilization.validState(snapshot()),seed,terrainVersion,W,H}},data);
   assert(proof.unchanged&&proof.legacy&&proof.valid);assert.equal(proof.n,data.npcs.length);assert.equal(proof.cash,2010);assert.equal(proof.seed,data.seed);assert.equal(proof.W,data.W);assert.equal(proof.H,data.H);report.oldSaves.push({path:savedPath,...proof});
  }
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.status='passed';report.errors=session.errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
