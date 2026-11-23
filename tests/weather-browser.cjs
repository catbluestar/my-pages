const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const root=process.cwd(),output=process.env.WEATHER_SCREENSHOTS||path.resolve('../weather-review');
 fs.mkdirSync(output,{recursive:true});let browser,server;
 try{
  let url=process.env.GENESIS_TEST_URL;
  if(!url){
   server=http.createServer((req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(name==='/'?'/index.html':name));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)}catch{res.writeHead(404).end()}});
   await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port;
  }
  browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1200,height:1000}}),errors=[],httpErrors=[],pngRequests=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/\.png(\?|$)/.test(r.url()))pngRequests.push(r.url())});
  page.on('response',r=>{if(r.status()>=400&&/\.(js|css|png)(\?|$)/.test(r.url()))httpErrors.push({url:r.url(),status:r.status()})});
  await page.goto(url,{waitUntil:'networkidle'});
  for(let retry=0;retry<20&&!await page.evaluate(()=>typeof GenesisArt.createWeather==='function');retry++){await page.waitForTimeout(2000);await page.reload({waitUntil:'networkidle'})}
  await page.waitForFunction(()=>typeof GenesisArt.createWeather==='function'&&assets.audit().loading===0);
  const audit=await page.evaluate(()=>assets.audit()),expected=await page.evaluate(()=>Object.values(GENESIS_ASSETS).reduce((n,group)=>n+Object.keys(group).length,0));assert.deepEqual(audit,{ready:expected,loading:0,waiting:0,error:0});
  const requestCount=pngRequests.length;
  const sourceCrops=await page.evaluate(()=>{
   const result=[];
   for(const [id,crops] of [['rain',[GenesisArt.weatherSprites.rain]],['snow',GenesisArt.weatherSprites.snow]])for(const source of crops){
    const asset=assets.get('effects',id),[sx,sy,w,h]=source,c=document.createElement('canvas');c.width=w;c.height=h;
    const g=c.getContext('2d');g.drawImage(asset.image,sx,sy,w,h,0,0,w,h);const pixels=g.getImageData(0,0,w,h).data;let visible=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]){visible++;if(!x||!y||x===w-1||y===h-1)throw Error('Weather source rectangle cuts a particle '+id)}
    if(!visible)throw Error('Blank weather particle '+id);result.push({id,source,visible});
   }
   return result;
  });
  await page.addScriptTag({path:path.join(root,'tests/fixtures/art-town.js')});
  await page.evaluate(()=>{
   prepareArtTown();paused=true;room=null;cam={x:25,y:15,z:1.15};motion.reset();weatherEffects.reset();weather='clear';draw();
   window.weatherFrame=(ms=33)=>{art.tick(1000000,false);art.tick(1000000+ms,false);draw()};
   window.weatherPositions=()=>JSON.stringify([weatherEffects.state.time,weatherEffects.state.rain.slice(0,weatherEffects.state.rainCount),weatherEffects.state.snow.slice(0,weatherEffects.state.snowCount),weatherEffects.state.splashes]);
  });
  const scenes=[];
  for(const type of ['rain','storm','snow']){
   const detail=await page.evaluate(type=>{
    weather=type;const before=JSON.stringify(snapshot());for(let i=0;i<180;i++)weatherFrame();
    if(JSON.stringify(snapshot())!==before)throw Error('Weather rendering changed world/save state');
    const s=weatherEffects.state;return {type,rain:s.rainCount,snow:s.snowCount,layers:[...new Set((type==='snow'?s.snow:s.rain).map(p=>p.layer))],wind:s.wind,poolCapacity:s.rain.length+s.snow.length+s.splashes.length};
   },type);scenes.push(detail);await page.locator('#map').screenshot({path:path.join(output,type+'.png')});
  }
  assert(scenes[1].rain>scenes[0].rain);assert.equal(scenes[2].snow,126);assert(scenes.every(s=>s.poolCapacity===368&&s.layers.length===3));
  const frozen=await page.evaluate(()=>weatherPositions());await page.waitForTimeout(140);assert.equal(await page.evaluate(()=>{draw();return weatherPositions()}),frozen,'paused weather moved');
  const background=await page.evaluate(()=>{
   const before=weatherPositions();Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});paused=false;
   try{draw();return before===weatherPositions()}finally{delete document.hidden;paused=true}
  });assert(background,'hidden page must not advance visual weather');
  await page.getByLabel('選擇天氣',{exact:true}).selectOption('rain');
  await page.getByRole('button',{name:'套用天氣',exact:true}).click();
  assert(await page.evaluate(()=>{draw();return weather==='rain'&&weatherEffects.state.rainCount===150&&weatherEffects.state.snowCount===0}),'paused manual weather control must apply');
  await page.evaluate(()=>{weather='snow';draw()});
  const transitions=await page.evaluate(()=>{
   weather='rain';weatherFrame();const s=weatherEffects.state;
   if(!s.rainCount||!s.snowCount)throw Error('Weather switch did not cross-fade');
   for(let i=0;i<180;i++)weatherFrame();
   for(const p of s.rain){p.x=480;p.y=200}const far=s.rain[0].x,near=s.rain[2].x;cam.x++;draw();
   if(!(Math.abs(s.rain[2].x-near)>Math.abs(s.rain[0].x-far)))throw Error('Camera lost depth parallax');
   const before=weatherPositions();room={id:'library',x:9,y:6};for(let i=0;i<60;i++)weatherFrame();
   if(weatherPositions()!==before)throw Error('Outdoor weather moved while inside');room=null;
   const y=s.rain[0].y;weatherFrame();if(Math.abs(s.rain[0].y-y)>40)throw Error('Leaving room caused catch-up leap');
   weather='clear';for(let i=0;i<180;i++)weatherFrame();
   if(s.rainCount||s.snowCount||s.levels.cloud)throw Error('Weather did not fade completely');
   return {crossFade:'passed',cameraParallax:'passed',indoorAndResume:'passed',clear:'passed'};
  });
  const performanceSample=await page.evaluate(()=>{
   const original=npcs[0];npcs=Array.from({length:1000},(_,i)=>({...original,id:90000+i,x:10+i%30,y:5+Math.floor(i/30)%20,shop:null,action:'在街道散步'}));npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);
   cam={x:25,y:15,z:1};motion.reset();const result={population:npcs.length};
   for(const type of ['clear','storm']){weather=type;for(let i=0;i<180;i++)weatherFrame();const start=performance.now();for(let i=0;i<30;i++)weatherFrame();result[type+'MeanMs']=(performance.now()-start)/30}
   return result;
  });assert(Number.isFinite(performanceSample.stormMeanMs)&&performanceSample.stormMeanMs<100,'weather rendering exceeded bounded short-fixture budget');
  assert.equal(pngRequests.length,requestCount,'weather decoded/requested additional PNGs while animating');
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{prepareArtTown();paused=true;weather='snow';weatherEffects.reset();draw()});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'weather mobile layout overflow');
  await page.locator('#map').screenshot({path:path.join(output,'snow-mobile.png')});
  let video=null;
  if(process.env.WEATHER_RECORD==='1'){
   const bytes=await page.evaluate(async()=>{
    const recorder=new MediaRecorder(canvas.captureStream(30),{mimeType:'video/webm;codecs=vp9'}),parts=[];
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};const stopped=new Promise(resolve=>recorder.onstop=resolve);
    mode='god';room=null;cam={x:25,y:15,z:1.15};paused=false;weather='rain';weatherEffects.reset();recorder.start();
    for(const type of ['rain','storm','snow']){weather=type;await new Promise(r=>setTimeout(r,2200))}
    paused=true;recorder.stop();await stopped;for(const track of recorder.stream.getTracks())track.stop();return Array.from(new Uint8Array(await new Blob(parts).arrayBuffer()));
   });video=path.join(output,'weather-preview.webm');fs.writeFileSync(video,Buffer.from(bytes));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
  const report={status:'passed',url,scope:'actual Chrome; manually arranged isolated art village and short1000residentfixture',audit,sourceCrops,scenes,pause:'passed',pausedManualWeatherControl:'passed',background:'passed',...transitions,saveAndSimulationUntouched:'passed',additionalPngRequests:0,performanceSample,mobile390:'passed',pageErrors:errors,httpErrors,video};
  fs.writeFileSync(path.join(output,'weather-browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
