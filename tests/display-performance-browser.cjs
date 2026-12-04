const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const session=await require(path.resolve('tests/helpers/browser-session.cjs')).open({seed:507784373}),{page}=session;
 const out=process.env.DISPLAY_SCREENSHOTS||path.resolve('../display-review');fs.mkdirSync(out,{recursive:true});
 const duration=Number(process.env.DISPLAY_DURATION_MS)||300000;
 const write=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n');
 try{
  await page.evaluate(()=>{paused=true});
  await page.addScriptTag({path:path.resolve('tests/fixtures/scale-town.js')});
  const built=process.env.DISPLAY_SAVE?await page.evaluate(data=>{applySavedRecord({data,name:'自然發展人口驗證'});paused=true;refresh();draw();globalThis.displayTownCenter={x:cities.capital.x,y:cities.capital.y};return {population:npcs.length,cities:Object.keys(cities).length,gameDay:day(),virtualCells:world.length,chunks:chunkWorld.chunks.size,currency:GenesisCommerce.worldCash(snapshot()),kind:'natural simulation save'}},JSON.parse(fs.readFileSync(process.env.DISPLAY_SAVE,'utf8'))):await page.evaluate(()=>{const scene=makeScaleTown();refresh();draw();globalThis.displayTownCenter={x:cities.capital.x,y:cities.capital.y};return {...scene,currency:GenesisCommerce.worldCash(snapshot()),kind:'artificial stress fixture'}});
  await page.evaluate(()=>{
   globalThis.displayProbe={functions:{},slow:[],phase:'paused',frames:0,maxGap:0,sumGap:0,lastFrame:performance.now(),longTasks:0,maxTask:0};
   for(const name of ['draw','drawMini','refresh','updateSimulationFocus','updateCityEconomy','path','sparseRoute','reachableTiles','findConstructionSite','renderCivilization','renderVillageOverview','renderAgriculture','renderGovernance','renderFreight','renderBusiness','commercePanel']){
    const original=globalThis[name];if(typeof original!=='function')continue;
    globalThis[name]=function(...args){const start=performance.now();try{return original.apply(this,args)}finally{const ms=performance.now()-start,s=displayProbe.functions[name]??={calls:0,totalMs:0,maxMs:0};s.calls++;s.totalMs+=ms;s.maxMs=Math.max(s.maxMs,ms);if(ms>40){displayProbe.slow.push({name,ms,phase:displayProbe.phase,minute:minutes(),city:activeCity});if(displayProbe.slow.length>120)displayProbe.slow.shift()}}};
   }
  });
  const paused=[];
  for(const zoom of [1,.35,.15]){
   paused.push(await page.evaluate(async zoom=>{
    cam={...displayTownCenter,z:zoom};updateSimulationFocus();refresh();const begin=performance.now();draw();const cold=performance.now()-begin;
    const before=JSON.stringify(snapshot());draw();const immediateUnchanged=before===JSON.stringify(snapshot()),frames=[];for(let i=0;i<12;i++){await new Promise(r=>requestAnimationFrame(r));const start=performance.now();draw();frames.push(performance.now()-start)}
    return {zoom,coldDrawMs:cold,warmMeanMs:frames.reduce((a,b)=>a+b,0)/frames.length,warmMaxMs:Math.max(...frames),snapshotUnchanged:immediateUnchanged,heap:performance.memory?.usedJSHeapSize,chunks:chunkWorld.chunks.size};
   },zoom));
   assert(paused.at(-1).snapshotUnchanged);write('paused-draw.json',{built,paused});console.log(JSON.stringify({paused:paused.at(-1)}));
  }
  const panel=await page.evaluate(()=>{const values=[];for(let i=0;i<8;i++){const start=performance.now();refresh();values.push(performance.now()-start)}return {meanMs:values.reduce((a,b)=>a+b,0)/values.length,maxMs:Math.max(...values),functions:displayProbe.functions}});
  write('paused-ui.json',panel);console.log(JSON.stringify({panel}));
  if(duration<=0){write('display-performance-report.json',{status:'passed',built,paused,panel});return}
  await page.evaluate(()=>{cam={...displayTownCenter,z:1};if(typeof economySliceStats!=='undefined')Object.assign(economySliceStats,{slices:0,maxMs:0,totalMs:0});Object.assign(displayProbe,{functions:{},slow:[],phase:'live',frames:0,maxGap:0,sumGap:0,lastFrame:performance.now(),longTasks:0,maxTask:0,skipped:0,lastMinute:minutes()});const frame=now=>{const gap=now-displayProbe.lastFrame;displayProbe.lastFrame=now;displayProbe.frames++;displayProbe.sumGap+=gap;displayProbe.maxGap=Math.max(displayProbe.maxGap,gap);const minute=minutes();if(minute-displayProbe.lastMinute>1)displayProbe.skipped++;displayProbe.lastMinute=minute;requestAnimationFrame(frame)};requestAnimationFrame(frame);globalThis.displayObserver=new PerformanceObserver(list=>{for(const e of list.getEntries()){displayProbe.longTasks++;displayProbe.maxTask=Math.max(displayProbe.maxTask,e.duration)}});displayObserver.observe({type:'longtask',buffered:false});paused=false;speed=5;clockScheduler.reset()});
  const cdp=await page.context().newCDPSession(page);await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:1000});await cdp.send('Profiler.start');
  const start=Date.now(),samples=[];
  while(Date.now()-start<duration){await page.waitForTimeout(Math.min(10000,Math.max(1,duration-(Date.now()-start))));const sample=await page.evaluate(()=>({minute:minutes(),population:npcs.length,heap:performance.memory?.usedJSHeapSize,chunks:chunkWorld.chunks.size,loads:chunkWorld.chunks.size&&GenesisStream.store(world)?.stats.loads||0,frames:displayProbe.frames,maxGap:displayProbe.maxGap,maxTask:displayProbe.maxTask,functions:displayProbe.functions}));sample.wallMs=Date.now()-start;samples.push(sample);write('progress.json',{built,paused,panel,duration,samples});console.log(JSON.stringify({minute:sample.minute,wallMs:sample.wallMs,population:sample.population,maxGap:sample.maxGap,maxTask:sample.maxTask}));}
  await page.evaluate(()=>{paused=true});await page.evaluate(()=>waitForSimulation());
  const cpu=await cdp.send('Profiler.stop');write('cpu.cpuprofile',cpu.profile);
  const nodes=new Map(cpu.profile.nodes.map(n=>[n.id,n])),parents=new Map();for(const n of nodes.values())for(const id of n.children||[])parents.set(id,n.id);const self=new Map(),inclusive=new Map();for(let i=0;i<(cpu.profile.samples||[]).length;i++){let id=cpu.profile.samples[i],ms=(cpu.profile.timeDeltas[i]||0)/1000;self.set(id,(self.get(id)||0)+ms);while(id){inclusive.set(id,(inclusive.get(id)||0)+ms);id=parents.get(id)}}
  const table=counts=>[...counts].map(([id,milliseconds])=>({function:nodes.get(id).callFrame.functionName,url:nodes.get(id).callFrame.url,line:nodes.get(id).callFrame.lineNumber+1,milliseconds})).sort((a,b)=>b.milliseconds-a.milliseconds).slice(0,35);
  const final=await page.evaluate(()=>{displayObserver.disconnect();return {functions:displayProbe.functions,slow:displayProbe.slow,frames:displayProbe.frames,meanRafMs:displayProbe.sumGap/displayProbe.frames,maxRafMs:displayProbe.maxGap,longTasks:displayProbe.longTasks,maxTaskMs:displayProbe.maxTask,skipped:displayProbe.skipped,minute:minutes(),population:npcs.length,valid:GenesisCivilization.validState(snapshot()),cash:GenesisCommerce.worldCash(snapshot()),chunks:chunkWorld.chunks.size,heap:performance.memory?.usedJSHeapSize,economySlices:typeof economySliceStats==='undefined'?null:{...economySliceStats},cityCPU:simulationStats.maxCityMs}});
  assert(final.valid&&final.cash===built.currency&&final.skipped===0);assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  await page.locator('#map').screenshot({path:path.join(out,'final-map.png')});
  const report={status:'passed',scope:process.env.DISPLAY_SAVE?'provided natural save; instrumented realChrome; RAF is callback timing, not renderFPS':'deterministic80-city10000-resident artificial fixture; instrumented realChrome; RAF is callback timing, not renderFPS',built,durationRequested:duration,actualMilliseconds:Date.now()-start,paused,panel,samples,final,cpuSelf:table(self),cpuInclusive:table(inclusive),errors:session.errors,httpErrors:session.httpErrors};write('display-performance-report.json',report);console.log(JSON.stringify({final}));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
