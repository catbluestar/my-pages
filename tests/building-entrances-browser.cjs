'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const output=process.env.ENTRANCE_SCREENSHOTS||path.resolve('../entrance-visual-review-v027/targeted/legacy-entrances');fs.mkdirSync(output,{recursive:true});
 // Enable the local candidate only in this rehearsal before the helper's
 // unchanged strict readiness gate. Production stays disabled until accepted.
 const session=await require('./helpers/browser-session.cjs').open({seed:7,beforeReady:p=>p.evaluate(()=>{paused=true;window.entranceOriginalGate={enabled:GENESIS_ASSETS.buildings['house-1-east-original'].enabled,accepted:GENESIS_ASSETS.buildings['house-1-east-original'].qualityAccepted};const d=GENESIS_ASSETS.buildings['house-1-east-original'];d.enabled=d.qualityAccepted=true;assets.preload()})}),{page}=session,report={source:session.url,scope:'Controlled actual Chrome entrance/animation/rendering regression; fixtures are not natural growth evidence.'};
 try{
  await page.waitForFunction(()=>assets.audit().loading===0&&!!assets.get('buildings','house-1-east-original'));
  report.rehearsalGate=await page.evaluate(()=>entranceOriginalGate);
  report.geometry=await page.evaluate(()=>{
   init({seed:7,terrainVersion:4});paused=true;
   for(let y=12;y<=19;y++)for(let x=20;x<=29;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',shade:.5,city:'capital'})}
   placeBuilding(24,16,'capital','house',1);at(25,16).type='road';invalidate();
   const tile=at(24,16),before=JSON.stringify(snapshot()),random=Math.random;Math.random=()=>{throw Error('door rendering consumed simulation randomness')};
   let result;try{
    const access=buildingAccess({x:24,y:16}),visual=buildingVisual(tile,24*S,16*S),expected=assets.get('buildings','house-1-east-original'),calls=[],drawImage=ctx.drawImage;
    ctx.drawImage=function(...args){if(args[0]===expected.image)calls.push(args.slice(1));return drawImage.apply(this,args)};
    try{drawBuilding(24*S,16*S,tile)}finally{ctx.drawImage=drawImage}
    if(access.direction!=='east'||access.entry.x!==25||access.entry.y!==16||visual.id!=='house-1-east-original')throw Error('facade and logical entry disagree');
    if(calls.length!==1||calls[0].slice(0,4).join(',')!=='0,0,96,96')throw Error('facade source was cropped');
    if(Math.abs(visual.width-33.6)>.00001||visual.width!==visual.height||tile.footprint!==1)throw Error('scale distorted collision or image');
    const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.drawImage(expected.image,0,0);const points=[...expected.def.windowPoints,expected.def.doorPoint,expected.def.chimneyPoint].map(([x,y])=>({point:[x,y],rgba:[...g.getImageData(x,y,1,1).data]}));if(points.some(p=>p.rgba[3]<128))throw Error('native fixture point outside building');
    result={direction:access.direction,entry:access.entry,asset:visual.id,fullNativeSource:[0,0,96,96],display:[visual.width,visual.height],footprint:tile.footprint,points};
   }finally{Math.random=random}
   if(before!==JSON.stringify(snapshot()))throw Error('door queries/drawing changed saved world');return {...result,worldAndRandomUnchanged:true};
  });
  await page.evaluate(()=>{
   window.entranceActor=npcs[0];Object.assign(entranceActor,{x:24,y:15,home:{x:24,y:16},shop:null,energy:20,action:'回家休息'});selected=entranceActor;cam={x:24,y:16,z:2.4};motion.reset();
   // Capture the actual renderer's arrival sample before a second DevTools
   // round-trip can outlast the900ms visual step under concurrent load.
   window.entranceArrivalCapture=null;window.entranceOriginalSample=motion.sample;
   motion.sample=function(entity,now,duration,snap){const sample=entranceOriginalSample(entity,now,duration,snap);if(entity===entranceActor&&entity.x===25&&entity.y===16&&sample.moving&&!entranceArrivalCapture)entranceArrivalCapture={position:{x:entity.x,y:entity.y},moving:sample.moving,indoor:indoorNPC(entity,sample),action:entity.action,actualDuration:duration,renderNow:now,capture:'original renderer motion.sample result'};return sample};draw();
   if(indoorNPC(entranceActor,{moving:false}))throw Error('north wall counts as east doorway');
  });
  await page.locator('#map').screenshot({path:path.join(output,'before-east-door.png')});
  await page.locator('#pause').click();await page.waitForFunction(()=>!paused);
  await page.evaluate(()=>{approach(entranceActor,entranceActor.home);draw()});
  await page.waitForFunction(()=>!!entranceArrivalCapture,{},{timeout:8000});
  report.arrival=await page.evaluate(()=>entranceArrivalCapture);
  assert(report.arrival.moving&&!report.arrival.indoor,'NPC remains visible during the final real interpolated step');
  await page.locator('#map').screenshot({path:path.join(output,'last-step-at-east-door.png')});
  await page.waitForFunction(()=>indoorNPC(entranceActor,motion.sample(entranceActor,performance.now(),900,false)),{},{timeout:4000});
  await page.locator('#pause').click();await page.waitForFunction(()=>paused);report.arrival.finishedIndoors=await page.evaluate(()=>{motion.sample=entranceOriginalSample;return indoorNPC(entranceActor,{moving:false})});
  await page.locator('#map').screenshot({path:path.join(output,'inside-after-walking.png')});
  report.scenes=[];
  for(const [name,type,tick]of [['day','clear',0],['night','clear',84],['rain','rain',0],['snow','snow',0],['drought','drought',0]]){
   const row=await page.evaluate(({type,tick})=>{weather=type;time=tick;selected=null;invalidateRenderTerrain();const before=JSON.stringify(snapshot()),random=Math.random;Math.random=()=>{throw Error('facade scene consumed simulation randomness')};try{draw()}finally{Math.random=random}if(before!==JSON.stringify(snapshot()))throw Error('facade scene changed model');return {weather,time,facade:buildingVisual(at(24,16),24*S,16*S).id,lights:sceneDetailStats.windowLights,worldUnchanged:true}}, {type,tick});
   await page.locator('#map').screenshot({path:path.join(output,name+'.png')});report.scenes.push({name,...row});
  }
  report.lightsAndRoof=await page.evaluate(()=>{
   const tile=at(24,16),visual=buildingVisual(tile,24*S,16*S),native=visual.asset,locations=[],oldFrame=assets.frame,before=JSON.stringify(snapshot());
   assets.frame=function(...args){if(args[1]==='effects'&&args[2]==='light')locations.push({x:args[5],y:args[6]});return oldFrame.apply(this,args)};
   try{drawBuildingWindowLights(tile,24*S,16*S,S,.5)}finally{assets.frame=oldFrame}
   const [px,py]=native.def.windowPoints[0],x=visual.x+px/96*visual.width,y=visual.y+py/96*visual.height;
   if(locations.length!==1||Math.abs(locations[0].x-x)>.00001||Math.abs(locations[0].y-y)>.00001)throw Error('window light retained south coordinates');
   const focus={x:visual.x+visual.width*.5,head:visual.y+visual.height*.3,foot:visual.y+visual.height*.3+S*.7};
   buildingOpacity(tile,24*S,16*S,S,focus,0);const faded=buildingOpacity(tile,24*S,16*S,S,focus,240),restored=buildingOpacity(tile,24*S,16*S,S,null,480);
   if(faded>.36||restored!==1)throw Error('new silhouette opacity failed');
   if(before!==JSON.stringify(snapshot()))throw Error('window/occlusion changed world');return {sourceWindow:[px,py],worldWindow:[x,y],locations,faded,restored,worldUnchanged:true};
  });
  report.legacy=await page.evaluate(()=>{const d=GENESIS_ASSETS.buildings['house-1-east-original'],west=GENESIS_ASSETS.buildings['house-1-west-original'],north=GENESIS_ASSETS.buildings['house-1-north-original'];d.enabled=west.enabled=north.enabled=false;invalidate();const south=buildingAccess({x:24,y:16});at(24,17).type='wall';invalidate();const fallback=buildingAccess({x:24,y:16});d.enabled=west.enabled=north.enabled=true;invalidate();const east=buildingAccess({x:24,y:16});return{disabledKeepsSouth:south.direction==='south',blockedOldBuildingHasFallback:fallback.fallback,newAcceptedResolvesEast:east.direction==='east'}});
  assert(report.legacy.disabledKeepsSouth&&report.legacy.blockedOldBuildingHasFallback&&report.legacy.newAcceptedResolvesEast);
  await page.evaluate(()=>{
   time=0;weather='clear';at(24,16).type='bakery';at(24,17).type='road';shops.bakery={type:'bakery',city:'capital',x:24,y:16,owner:npcs[1].id,cash:100,sales:0,stock:{bread:8}};
   Object.assign(npcs[1],{x:24,y:17,shop:'bakery',action:'經營麵包店'});Object.assign(player,{x:24,y:15});selected=null;invalidate();controls();refresh();draw();
  });
  await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);await page.locator('#map').focus();await page.keyboard.press('e');
  assert.equal(await page.evaluate(()=>room),null,'real E at rear wall cannot enter');
  const journey=require('./helpers/player-journey.cjs'),route=await journey.route(page,{x:24,y:17});assert(route&&route.keys.length>0);await journey.follow(page,route.keys);
  assert.equal(await page.evaluate(()=>playerShopTarget()),'bakery');await page.keyboard.press('e');await page.waitForFunction(()=>room?.id==='bakery'&&!transitioning);
  await page.keyboard.press('e');await page.waitForFunction(()=>!room&&!transitioning);report.realE={rearBlocked:true,walkedKeys:route.keys,enteredAndExitedThroughDoor:true};
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.errors=session.errors;report.httpErrors=session.httpErrors;report.status='passed';
 }finally{fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
 console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1});
