const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 const out=process.env.VISUAL_POLISH_SCREENSHOTS||path.resolve('../visual-refresh-review/browser');fs.mkdirSync(out,{recursive:true});
 try{
  const source=await page.evaluate(async()=>{
   const a=assets.get('terrain','grass-refined');if(!a)throw Error('accepted grass missing');
   const original=new Image();original.src=new URL('art-review/quality-v015/source/grass-refined-source-rgba.png',document.baseURI).href;await original.decode();
   const pixels=image=>{const c=document.createElement('canvas');c.width=image.naturalWidth;c.height=image.naturalHeight;const g=c.getContext('2d');g.drawImage(image,0,0);return g.getImageData(0,0,c.width,c.height).data};
   const actual=pixels(a.image),expected=pixels(original);if(actual.length!==expected.length||actual.some((v,i)=>v!==expected[i]))throw Error('source pixels changed');
   if(actual.some((v,i)=>i%4===3&&v!==255))throw Error('grass not opaque');
   const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.imageSmoothingEnabled=false;
   for(let y=0;y<2;y++)for(let x=0;x<2;x++)drawStaticGround(g,{type:'grass',shade:.5},x,y,x*32,y*32,32);
   const recombined=g.getImageData(0,0,64,64).data;let exact=false;
   for(let variant=0;variant<4;variant++){let same=true;for(let y=0;y<64&&same;y++)for(let x=0;x<64&&same;x++)for(let k=0;k<4;k++)if(recombined[(y*64+x)*4+k]!==actual[(y*256+variant*64+x)*4+k]){same=false;break}if(same)exact=true}
   if(!exact)throw Error('four adjacent cells must reproduce one complete source frame');
   return {nativeDimensions:[a.image.naturalWidth,a.image.naturalHeight],exactSourceRGBA:true,complete2x2Surface:true,opaque:true};
  });
  const seams=await page.evaluate(()=>{
   const image=assets.get('terrain','water-original').image;ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,400,400);
   Object.assign(worldPixelGrid,{scale:1.317,x:.37,y:.23});ctx.setTransform(1.317,0,0,1.317,.37,.23);
   for(let y=0;y<8;y++)for(let x=0;x<8;x++)drawWorldImage(image,0,0,32,32,x*S,y*S,S,S);
   ctx.restore();const pixels=ctx.getImageData(2,2,248,248).data;
   for(let i=0;i<pixels.length;i+=4)if(pixels[i]===255&&pixels[i+1]===0&&pixels[i+2]===255)throw Error('visible fractional tile gap');
   draw();return {fractionalScale:1.317,subpixelCamera:true,interiorGapPixels:0};
  });
  await page.addScriptTag({path:path.resolve('tests/fixtures/art-town.js')});
  await page.evaluate(()=>{prepareArtTown();paused=true;cam={x:18,y:14,z:1.25};draw()});
  const initial=await page.evaluate(()=>JSON.stringify(snapshot()));await page.locator('#map').screenshot({path:path.join(out,'soft-meadow-town.png')});
  await page.locator('#tab-policy').click();await page.locator('#groundStyle').selectOption('classic');
  assert.equal(await page.evaluate(()=>JSON.stringify(snapshot())),initial);await page.locator('#map').screenshot({path:path.join(out,'classic-town.png')});
  await page.locator('#groundStyle').selectOption('meadow');
  const focus=await page.evaluate(()=>{const n=npcs[0];Object.assign(n,{x:20,y:12,shop:null,action:'在街道散步'});Object.assign(at(20,13),{type:'tree',shade:.5});mode='god';selected=n;cam={x:20,y:13,z:2};motion.reset();invalidate();draw();return JSON.stringify(snapshot())});
  await page.waitForTimeout(400);await page.evaluate(()=>draw());assert(await page.evaluate(()=>sceneDetailStats.fadedTrees>0));
  const revealed=await page.evaluate(()=>canvas.toDataURL());await page.locator('#map').screenshot({path:path.join(out,'resident-visible-behind-tree.png')});
  assert.equal(await page.evaluate(()=>JSON.stringify(snapshot())),focus);
  await page.locator('#revealCanopy').uncheck();await page.waitForTimeout(500);await page.evaluate(()=>draw());
  assert.equal(await page.evaluate(()=>sceneDetailStats.fadedTrees),0);assert.notEqual(await page.evaluate(()=>canvas.toDataURL()),revealed);
  await page.locator('#map').screenshot({path:path.join(out,'opaque-tree-comparison.png')});assert.equal(await page.evaluate(()=>JSON.stringify(snapshot())),focus);
  await page.locator('#revealCanopy').check();
  const rendering=await page.evaluate(()=>{
   const before=JSON.stringify(snapshot()),random=Math.random,start=performance.now();let randomCalls=0;Math.random=()=>{randomCalls++;throw Error('render consumed world randomness')};
   try{for(let i=0;i<30;i++)draw()}finally{Math.random=random}
   return {drawMeanMs:(performance.now()-start)/30,worldUnchanged:before===JSON.stringify(snapshot()),worldRandomCalls:randomCalls,shadowCount:sceneDetailStats.shadows,cacheBytes:overviewGroundStats.pixels*4,cacheBudgetBytes:groundPixelBudget*4};
  });
  assert(rendering.worldUnchanged);assert.equal(rendering.worldRandomCalls,0);assert(rendering.shadowCount>0);assert(rendering.cacheBytes<=rendering.cacheBudgetBytes);
  // Named save and portable backup retain the original world and terrain5.
  await page.evaluate(()=>{init({seed:9});paused=true});const saved=await page.evaluate(()=>({seed,world:JSON.stringify(world),origin:cities.capital.origin}));
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot2');await page.locator('#saveName').fill('視覺更新世界');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));
  await page.evaluate(()=>init({seed:5}));await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');
  assert.deepEqual(await page.evaluate(()=>({seed,world:JSON.stringify(world),origin:cities.capital.origin})),saved);await page.getByRole('button',{name:'關閉存檔管理'}).click();
  for(const seed of [5,7,9]){await page.evaluate(seed=>{init({seed});paused=true;draw()},seed);await page.locator('#map').screenshot({path:path.join(out,'landscape-'+seed+'.png')})}
  await page.locator('#tab-policy').click();await page.locator('#groundStyle').selectOption('classic');await page.reload({waitUntil:'networkidle'});await page.waitForFunction(()=>assets.audit().loading===0);
  assert.equal(await page.evaluate(()=>visualPreferences.ground),'classic');await page.locator('#tab-policy').click();assert.equal(await page.locator('#groundStyle').inputValue(),'classic');await page.locator('#groundStyle').selectOption('meadow');
  await page.setViewportSize({width:390,height:844});await page.locator('#visualStylePanel').screenshot({path:path.join(out,'mobile-style-settings.png')});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  const report={status:'passed',url:session.url,scope:'same-world visual comparison; arranged village and sampled natural maps, not long endurance',source,seams,canopy:{actualImageChanged:true,worldUnchanged:true,preferenceSwitch:true},rendering,saveRestore:'passed',preferencesPersisted:'passed',mobile390:'passed',audit:await page.evaluate(()=>assets.audit()),errors:session.errors,httpErrors:session.httpErrors};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
