const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7});
 const out=process.env.QUALITY_SCREENSHOTS||path.resolve('../shop-quality-review/quality');fs.mkdirSync(out,{recursive:true});
 try{
  const results=[];
  for(const dpr of [1,2,3]){
   const context=await session.browser.newContext({viewport:{width:1440,height:1050},deviceScaleFactor:dpr}),page=await context.newPage(),errors=[],pending=new Map(),httpErrors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>pending.set(r,r.url()));page.on('requestfinished',r=>pending.delete(r));page.on('requestfailed',r=>pending.delete(r));page.on('response',r=>{if(r.status()>=400&&/\.(js|css|png)(\?|$)/.test(r.url()))httpErrors.push({url:r.url(),status:r.status()})});
   // Readiness is the complete game asset audit; network quiescence can stall a fresh public context.
   try{await page.goto(session.url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>typeof assets!=='undefined'&&assets.audit().loading===0&&assets.audit().waiting===0)}catch(e){const state=await Promise.race([page.evaluate(()=>({audit:typeof assets!=='undefined'?assets.audit():null,title:document.title,body:document.body.innerText.slice(0,200)})),new Promise(r=>setTimeout(()=>r('page did not answer in5seconds'),5000))]);console.error(JSON.stringify({phase:'load-readiness',dpr,state,pending:[...pending.values()],errors,httpErrors}));throw e}const assetAudit=await page.evaluate(()=>assets.audit());assert.equal(assetAudit.error,0);assert(assetAudit.ready>0);assert.deepEqual(httpErrors,[]);console.log(JSON.stringify({phase:'assets-ready',dpr,assetAudit}));await page.addScriptTag({path:path.resolve('tests/fixtures/art-town.js')});await page.evaluate(()=>prepareArtTown());
   await page.waitForTimeout(120);
   const result=await page.evaluate(()=>{
    const unchanged=JSON.stringify(snapshot());draw();const sameWorld=unchanged===JSON.stringify(snapshot()),bounds=canvas.getBoundingClientRect();
    const cacheSizes=[...new Set([...overviewGroundCache.values()].map(c=>c.width))];
    const durations=[];for(let i=0;i<60;i++){const started=performance.now();draw();durations.push(performance.now()-started)}
    return {dpr:devicePixelRatio,cssWidth:bounds.width,width:canvas.width,height:canvas.height,sameWorld,cacheSizes,cacheBytes:overviewGroundStats.pixels*4,cacheCapBytes:groundPixelBudget*4,transform:ctx.getTransform().a,smoothing:ctx.imageSmoothingEnabled,meanDrawMs:durations.reduce((a,b)=>a+b,0)/durations.length,maxDrawMs:Math.max(...durations)};
   });
   assert(result.sameWorld);assert.equal(result.width/960,result.height/576);assert(Math.abs(result.transform-result.width/960)<1e-6);assert.equal(result.smoothing,false);assert(result.width<=2400&&result.width>=960);assert(result.cacheBytes<=result.cacheCapBytes);assert.equal(result.width,Math.max(960,Math.min(2400,Math.ceil(result.cssWidth*Math.min(dpr,2)/5)*5)));
   if(dpr>=2)assert(result.cacheSizes.includes(1024),'near terrain retains original32px source');
   await page.locator('#map').screenshot({path:path.join(out,'world-dpr'+dpr+'.png')});
   // The map uses its displayed bounds, independently of backing-pixel density.
   const target=await page.evaluate(()=>{cam={x:32,y:16,z:1};const n=npcs[0];n.x=22;n.y=13;n.action='在街道散步';selected=null;motion.reset();draw();const v=getView();return {id:n.id,x:(n.x+.5-v.x)*cam.z/40,y:(n.y+.5-v.y)*cam.z/24}}),box=await page.locator('#map').boundingBox();
   await page.locator('#map').click({position:{x:box.width*target.x,y:box.height*target.y}});assert.equal(await page.evaluate(()=>selected?.id),target.id);
   await page.locator('#zoomIn').click();assert.equal(await page.evaluate(()=>cam.z),1.3);
   await page.setViewportSize({width:2560,height:1440});await page.waitForTimeout(200);await page.evaluate(()=>draw());assert(await page.evaluate(()=>canvas.width<=2400&&canvas.height<=1440));
   await page.setViewportSize({width:390,height:844});await page.waitForTimeout(200);await page.evaluate(()=>draw());assert(await page.evaluate(()=>canvas.width===960&&document.documentElement.scrollWidth<=innerWidth+1));
   await page.locator('#map').screenshot({path:path.join(out,'mobile-dpr'+dpr+'.png')});assert.deepEqual(errors,[]);results.push({...result,assetAudit,hitTest:'passed',zoom:'passed',resize:'passed',mobile390:'passed',errors});await context.close();
  }
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);const report={status:'passed',url:session.url,fixture:'14-person manually arranged art fixture, not natural growth or long endurance',results,errors:session.errors,httpErrors:session.httpErrors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
