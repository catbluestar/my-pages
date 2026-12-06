'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const output=process.env.FACADE_SCREENSHOTS||path.resolve('../facade-review-v022/facade-directions');fs.mkdirSync(output,{recursive:true});
 const session=await require('./helpers/browser-session.cjs').open({seed:7,beforeReady:p=>p.evaluate(()=>{paused=true;for(const id of ['house-1-east-original','house-1-west-original','house-1-north-original','house-1-north-porch']){const d=GENESIS_ASSETS.buildings[id];d.enabled=d.qualityAccepted=true}assets.preload()})}),{page}=session;
 const report={source:session.url,scope:'Controlled orientation/depth/season fixtures; one staged resident is not a natural town or population result.',directions:[]};
 try{
  for(const direction of ['east','west','north']){
   const geometry=await page.evaluate(direction=>{
    init({seed:7,terrainVersion:4});paused=true;
    for(let y=10;y<=20;y++)for(let x=20;x<=30;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',shade:.5,city:'capital'})}
    placeBuilding(24,16,'capital','house',1);const points={east:{x:25,y:16},west:{x:23,y:16},north:{x:24,y:15}},entry=points[direction];at(entry.x,entry.y).type='road';invalidate();
    window.facadeActor=npcs[0];npcs=[facadeActor];npcIndex.clear();npcIndex.set(facadeActor.id,facadeActor);Object.assign(facadeActor,{...entry,home:{x:24,y:16},age:30,shop:null,job:'農夫',coat:false,action:'在街道散步'});selected=null;mode='god';cam={x:24,y:15.8,z:2.4};motion.reset();
    const before=JSON.stringify(snapshot()),random=Math.random;Math.random=()=>{throw Error('facade draw used simulation randomness')};const tile=at(24,16),access=buildingAccess({x:24,y:16}),visual=buildingVisual(tile,24*S,16*S),rear=buildingRearLayer(tile,24*S,16*S);
    try{draw()}finally{Math.random=random}
    if(access.direction!==direction||access.entry.x!==entry.x||access.entry.y!==entry.y||visual.id!=='house-1-'+direction+'-original')throw Error('orientation/access mismatch');
    if(before!==JSON.stringify(snapshot()))throw Error('facade presentation altered saved world');
    if(direction==='north'&&!rear)throw Error('north entrance has no complete rear component');
    return {direction,entry,asset:visual.id,displayWidth:visual.width,footprint:tile.footprint,rear,worldUnchanged:true};
   },direction);
   const row={...geometry,scenes:[]};
   for(const [name,weather,tick]of [['day','clear',0],['night','clear',84],['snow','snow',0]]){
    const data=await page.evaluate(({weather:choice,tick})=>{weather=choice;time=tick;invalidateRenderTerrain();const before=JSON.stringify(snapshot());draw();if(before!==JSON.stringify(snapshot()))throw Error('season rendering changed model');return {lights:sceneDetailStats.windowLights,worldUnchanged:true}},{weather,tick});
    await page.locator('#map').screenshot({path:path.join(output,direction+'-'+name+'.png')});row.scenes.push({name,...data});
   }
   row.nativePoints=await page.evaluate(()=>{
    const visual=buildingVisual(at(24,16),24*S,16*S),a=visual.asset,c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.drawImage(a.image,0,0);
    return (a.def.windowPoints||[]).map(([x,y])=>{const rgba=[...g.getImageData(x,y,1,1).data];if(rgba[3]<128)throw Error('window anchor outside native facade');return{point:[x,y],rgba}});
   });
   if(direction==='north'){
    row.depth=await page.evaluate(()=>{
     weather='clear';time=0;motion.reset();const ids=['house-1-north-porch','house-1-north-original'],images=ids.map(id=>assets.get('buildings',id).image),personImage=assets.get('characters','farmer').image,drawImage=ctx.drawImage,order=[],before=JSON.stringify(snapshot());
     ctx.drawImage=function(image,...args){if(image===images[0])order.push('porch');if(image===personImage)order.push('resident');if(image===images[1])order.push('body');return drawImage.call(this,image,...args)};
     try{draw()}finally{ctx.drawImage=drawImage}
     if(!(order.indexOf('porch')>=0&&order.indexOf('porch')<order.indexOf('resident')&&order.indexOf('resident')<order.indexOf('body')))throw Error('rear porch, resident and roof are not ordered: '+order);
     const d=GENESIS_ASSETS.buildings['house-1-north-porch'];d.qualityAccepted=false;invalidate();const blocked=buildingAccess({x:24,y:16}).direction;d.qualityAccepted=true;invalidate();if(blocked==='north')throw Error('incomplete facade group enabled a logical north entry');
     if(before!==JSON.stringify(snapshot()))throw Error('depth/gating changed saved world');return{order,incompleteGroupRejected:true,worldUnchanged:true};
    });
    row.connection=await page.evaluate(()=>{
     const visual=buildingVisual(at(24,16),24*S,16*S),rear=buildingRearLayer(at(24,16),24*S,16*S),read=image=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.drawImage(image,0,0);return g.getImageData(0,0,96,96).data},body=read(visual.asset.image),porch=read(assets.get('buildings',rear.id).image),offset=(rear.anchorY-(visual.y+visual.height))/visual.height*96;let overlap=0,porchPixels=0;
     for(let y=0;y<96;y++)for(let x=0;x<96;x++)if(porch[(y*96+x)*4+3]>32){porchPixels++;const by=Math.floor(y+offset);if(by>=0&&by<96&&body[(by*96+x)*4+3]>32)overlap++}
     if(overlap<porchPixels*.95)throw Error('rear door projects as a floating roof portal instead of staying under the roof');return{opaqueSourceOverlap:overlap,porchPixels,doorHiddenUnderNormalRoof:true,verticalOffsetInSourcePixels:offset};
    });
    await page.evaluate(()=>{selected=facadeActor;draw()});await page.waitForFunction(()=>buildingFades.get(at(24,16)).alpha<=.36,{},{timeout:2000});
    row.rearDoorReveal=await page.evaluate(()=>{const alpha=buildingFades.get(at(24,16)).alpha;if(alpha>.36)throw Error('roof hides the real rear doorway at the player/resident threshold: '+JSON.stringify({alpha,selected:selected?.id,actor:facadeActor.id,point:{x:facadeActor.x,y:facadeActor.y},option:visualPreferences.revealCanopy,entry:buildingAccess({x:24,y:16}).entry,visual:buildingVisual(at(24,16),24*S,16*S)?.id}));return{alpha,completeRearDoorVisibleThroughRoof:true}});
    await page.locator('#map').screenshot({path:path.join(output,'north-door-revealed.png')});
    await page.evaluate(()=>{selected=null;draw()});await page.waitForFunction(()=>buildingFades.get(at(24,16)).alpha===1,{},{timeout:2000});assert.equal(await page.evaluate(()=>buildingFades.get(at(24,16)).alpha),1);
    await page.setViewportSize({width:390,height:844});await page.evaluate(()=>{mode='god';player.x=24;player.y=14;controls();refresh();draw()});await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);await page.locator('#map').screenshot({path:path.join(output,'north-player-390.png')});
    row.narrow=await page.evaluate(()=>({cssWidth:canvas.getBoundingClientRect().width,zoom:cam.z,direction:buildingAccess({x:24,y:16}).direction,overflow:document.documentElement.scrollWidth>innerWidth+1,touchEmulation:false,physicalDevice:false}));assert.equal(row.narrow.zoom,3);assert(!row.narrow.overflow);
   }
   report.directions.push(row);
  }
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.errors=session.errors;report.httpErrors=session.httpErrors;report.status='passed';
 }finally{fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
 console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1});
