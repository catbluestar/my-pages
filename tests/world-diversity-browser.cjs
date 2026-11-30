const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=data=>crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open(),{page}=session,out=process.env.WORLD_DIVERSITY_SCREENSHOTS||path.resolve('../world-diversity-review/browser');fs.mkdirSync(out,{recursive:true});
 try{
  const sample=async()=>page.evaluate(()=>{paused=true;return {seed,terrainVersion,city:{x:cities.capital.x,y:cities.capital.y},origin:cities.capital.origin,world:world.map(t=>({...t})),homes:homeList(),farms:targets('farm'),population:npcs.length,valid:GenesisCivilization.validState(snapshot())}});
  const original=await sample();await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot4');await page.locator('#saveName').fill('保留原世界');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));const record=await page.evaluate(()=>saveStore.load('slot4'));await page.getByRole('button',{name:'關閉存檔管理'}).click();
  const openings=[];
  for(let i=0;i<6;i++){
   if(i){await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>typeof assets!=='undefined'&&assets.audit().loading===0)}
   const current=await sample();assert.equal(current.terrainVersion,5);assert(current.valid);assert.equal(current.population,12);assert.equal(current.homes.length,4);assert.equal(current.farms.length,18);
   openings.push({seed:current.seed,terrainVersion:5,city:current.city,landscape:current.origin.label,counts:current.origin.initialResources,mapHash:hash(current.world),layoutHash:hash({city:current.city,homes:current.homes,farms:current.farms})});
   await page.locator('#map').screenshot({path:path.join(out,'opening-'+i+'.png')});assert.deepEqual(await page.evaluate(()=>saveStore.load('slot4')),record,'new opening must not replace a named save');
  }
  assert.equal(new Set(openings.map(r=>r.seed)).size,6);assert.equal(new Set(openings.map(r=>r.mapHash)).size,6);assert.equal(new Set(openings.map(r=>r.layoutHash)).size,6);
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot4');await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');const restored=await sample();assert.equal(restored.seed,original.seed);assert.equal(hash(restored.world),hash(original.world));assert.deepEqual(restored.origin,original.origin);await page.getByRole('button',{name:'關閉存檔管理'}).click();
  // Six controlled examples make the geographic differences reviewable.
  const landscapes=[];
  for(const seed of [1,2,5,7,9,23]){const t=await page.evaluate(seed=>{init({seed});paused=true;draw();return {seed,origin:cities.capital.origin,city:{x:cities.capital.x,y:cities.capital.y},valid:GenesisCivilization.validState(snapshot())}},seed);assert(t.valid);landscapes.push(t);await page.locator('#map').screenshot({path:path.join(out,'landscape-'+seed+'.png')})}
  assert.equal(new Set(landscapes.map(p=>p.origin.landscape)).size,6);
  await page.locator('#tab-policy').click();await page.locator('#worldOriginPanel').scrollIntoViewIfNeeded();assert((await page.locator('#worldOriginReport').innerText()).includes('開局全圖'));await page.locator('#worldOriginPanel').screenshot({path:path.join(out,'world-origin.png')});
  await page.setViewportSize({width:390,height:844});await page.locator('#worldOriginPanel').screenshot({path:path.join(out,'mobile-world-origin.png')});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  page.on('dialog',d=>d.accept());await page.locator('#openSaves').click();const prior=await page.evaluate(()=>seed);await page.locator('#reset').click();await page.waitForFunction(previous=>seed!==previous,prior);assert.deepEqual(await page.evaluate(()=>saveStore.load('slot4')),record);
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);const report={status:'passed',url:session.url,openings,allFreshSeeds:true,allFreshMaps:true,allFreshLayouts:true,namedSavePreserved:true,exactWorldRestored:true,landscapes,randomReset:'passed',mobile390:'passed',audit:await page.evaluate(()=>assets.audit()),errors:session.errors,httpErrors:session.httpErrors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({status:report.status,openings:openings.map(({seed,landscape,city})=>({seed,landscape,city})),namedSavePreserved:true,exactWorldRestored:true,landscapes:landscapes.length}));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
