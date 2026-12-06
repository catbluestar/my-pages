'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 const output=process.env.SCENE_POLISH_SCREENSHOTS||path.resolve('../art-completion-review-v021/scene-regression');fs.mkdirSync(output,{recursive:true});
 const report={url:session.url,scope:'rendering correctness and arranged occlusion probes; normal-village visual matrix is recorded separately'};
 try{
  report.roads=await page.evaluate(()=>{
   paused=true;const saved=JSON.stringify(snapshot()),road=assets.get('terrain','road-connections'),surface=roadSurface(road),original=document.createElement('canvas');original.width=road.image.naturalWidth;original.height=road.image.naturalHeight;const g=original.getContext('2d');g.drawImage(road.image,0,0);
   const src=g.getImageData(0,0,original.width,original.height).data,dst=surface.getContext('2d').getImageData(0,0,surface.width,surface.height).data;let grass=0,roadPixels=0;
   for(let p=0;p<src.length;p+=4){const background=src[p+1]>src[p]*1.07&&src[p+1]>src[p+2]*1.06;
    if(background){if(dst[p+3]!==0)throw Error('old green background remains');grass++}
    else{if([0,1,2,3].some(c=>dst[p+c]!==src[p+c]))throw Error('native road pixel changed');roadPixels++}
   }
   if(surface!==roadSurface(road)||JSON.stringify(snapshot())!==saved)throw Error('road mask cache or world preservation');
   return {oldBackgroundRemoved:grass,exactRoadPixels:roadPixels,sourceSize:[surface.width,surface.height],cached:true,worldUnchanged:true};
  });assert(report.roads.oldBackgroundRemoved>0);assert(report.roads.exactRoadPixels>0);
  report.readbackFallback=await page.evaluate(async()=>{
   const a=assets.get('terrain','road-connections'),image=new Image();image.src=a.image.src;await image.decode();const read=CanvasRenderingContext2D.prototype.getImageData;
   let road=null;const tile={type:'house',level:2,footprint:1},v=buildingVisual(tile,100,200),focus={x:v.x+v.width/2,head:v.y+v.height*.4,foot:220},before=JSON.stringify(snapshot());
   CanvasRenderingContext2D.prototype.getImageData=function(){throw new DOMException('origin readback blocked in regression probe','SecurityError')};
   try{road=roadSurface({image,def:a.def});buildingOpacity(tile,100,200,S,focus,0);if(buildingOpacity(tile,100,200,S,focus,240)>.36)throw Error('opaque-origin focus fallback failed')}finally{CanvasRenderingContext2D.prototype.getImageData=read}
   if(road!==image||roadSurface({image,def:a.def})!==image||before!==JSON.stringify(snapshot()))throw Error('origin fallback lost full source/cache/world');
   return {originalRoadPreserved:true,readFailureCached:true,conservativeOcclusion:true,worldUnchanged:true};
  });
  report.edges=await page.evaluate(()=>{
   init({seed:7,terrainVersion:4});paused=true;world=Array.from({length:W*H},()=>({type:'grass',shade:.5}));chunkWorld.rebuild(world,W,H);at(31,15).type='sand';invalidate();
   const tile=at(31,15),before=JSON.stringify(snapshot()),c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.fillStyle='#ff00ff';g.fillRect(0,0,48,48);drawStaticGround(g,tile,31,15,8,8,32);const base=g.getImageData(8,8,32,32).data;
   const grass=document.createElement('canvas');grass.width=grass.height=32;const gg=grass.getContext('2d');drawStaticGround(gg,{type:'grass',shade:.5},31,15,0,0,32);const meadow=gg.getImageData(0,0,32,32).data;
   const rng=Math.random;Math.random=()=>{throw Error('edge consumed world randomness')};try{drawNaturalGroundEdge(g,tile,31,15,8,8,32)}finally{Math.random=rng}
   const pixels=g.getImageData(8,8,32,32).data;let replaced=0;
   for(let p=0;p<pixels.length;p+=4){const a=[0,1,2,3].every(k=>pixels[p+k]===base[p+k]),b=[0,1,2,3].every(k=>pixels[p+k]===meadow[p+k]);if(!a&&!b)throw Error('edge invented or blended source colors');if(!a)replaced++}
   for(let y=12;y<20;y++)for(let x=12;x<20;x++)for(let k=0;k<4;k++)if(pixels[(y*32+x)*4+k]!==base[(y*32+x)*4+k])throw Error('sand center changed');
   const margin=g.getImageData(0,0,48,48).data;for(let y=0;y<48;y++)for(let x=0;x<48;x++)if(x<8||x>=40||y<8||y>=40){const p=(y*48+x)*4;if(margin[p]!==255||margin[p+1]!==0||margin[p+2]!==255||margin[p+3]!==255)throw Error('edge painted outside its cell')}
   const chunks=[chunkWorld.chunks.get('0,0'),chunkWorld.chunks.get('1,0')];chunks.forEach(chunk=>overviewGround(chunk,24));const builds=overviewGroundStats.builds;at(31,15).type='grass';invalidateRenderTile(31,15);chunks.forEach(chunk=>overviewGround(chunk,24));if(overviewGroundStats.builds-builds!==2)throw Error('adjacent chunk edge cache stale');at(31,15).type='sand';
   if(JSON.stringify(snapshot())!==before)throw Error('composition changed saved world');
   return {replacedPixels:replaced,originalSourcesOnly:true,sandCenterPreserved:true,noCellOverflow:true,neighborChunkInvalidation:true,worldUnchanged:true};
  });assert(report.edges.replacedPixels>0);
  report.streamCorners=await page.evaluate(()=>{
   init({seed:7,terrainVersion:4});paused=true;enableStreamWorld();const store=GenesisStream.store(world);store.resize(64,64);H=64;
   for(let y=30;y<=33;y++)for(let x=30;x<=33;x++)at(x,y).type='sand';at(32,32).type='grass';invalidateRenderTerrain();
   const chunk=chunkWorld.visible(0,0,1,1)[0];overviewGround(chunk,24);const version=store.visualRevision(0,0),builds=overviewGroundStats.builds;at(32,32).type='water';
   if(store.visualRevision(0,0)<=version)throw Error('diagonal streamed corner remains stale');const before=JSON.stringify(snapshot());overviewGround(chunk,24);
   if(overviewGroundStats.builds-builds!==1||before!==JSON.stringify(snapshot()))throw Error('stream corner redraw or model preservation');
   return {diagonalStampUpdated:true,affectedCacheRebuilt:true,worldUnchanged:true,loadedChunks:store.chunks.size,chunkLimit:store.stats.limit};
  });assert(report.streamCorners.loadedChunks<=report.streamCorners.chunkLimit);
  report.interiors=[];
  for(const cssWidth of [961,1031,1379]){
   const row=await page.evaluate(cssWidth=>{
    mapSurface.cssWidth=cssWidth;mapSurface.dirty=true;mapSurface.measure=false;prepareMapSurface();worldPixelGrid.scale=mapSurface.scale;worldPixelGrid.x=worldPixelGrid.y=0;
    const a=assets.get('interiors','inn-floor'),source=document.createElement('canvas');source.width=a.def.frameWidth;source.height=a.def.frameHeight;const g=source.getContext('2d');g.drawImage(a.image,a.def.sourceX||0,a.def.sourceY||0,a.def.frameWidth,a.def.frameHeight,0,0,source.width,source.height);const src=g.getImageData(0,0,source.width,source.height).data,colors=new Set();for(let i=0;i<src.length;i+=4)colors.add([src[i],src[i+1],src[i+2],src[i+3]].join(','));
    ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();tileInterior('inn','floor',0,0,960,576);
    const pixels=ctx.getImageData(1,1,canvas.width-2,canvas.height-2).data;let foreign=0;for(let i=0;i<pixels.length;i+=4)if(!colors.has([pixels[i],pixels[i+1],pixels[i+2],pixels[i+3]].join(',')))foreign++;
    if(foreign)throw Error('floor gaps or adjacent atlas bleeding: '+foreign+' at '+cssWidth);
    return {cssWidth,backingWidth:canvas.width,foreignSourcePixels:foreign};
   },cssWidth);report.interiors.push(row);
  }
  report.occlusion=await page.evaluate(()=>{
   init({seed:7,terrainVersion:4});paused=true;world=Array.from({length:W*H},()=>({type:'grass',shade:.5}));chunkWorld.rebuild(world,W,H);const tile=at(24,16);Object.assign(tile,{type:'house',level:1,footprint:1});invalidate();
   const visual=buildingVisual(tile,24*S,16*S),asset=visual.asset;const source=document.createElement('canvas');source.width=asset.def.frameWidth;source.height=asset.def.frameHeight;const g=source.getContext('2d');g.drawImage(asset.image,0,0);const pixels=g.getImageData(0,0,source.width,source.height).data;
   let focus=null;for(let y=25;y<70&&!focus;y++)for(let x=25;x<70;x++)if(pixels[(y*source.width+x)*4+3]>200){focus={x:visual.x+(x+.5)/source.width*visual.width,head:visual.y+(y+.5)/source.height*visual.height,foot:visual.y+(y+.5)/source.height*visual.height+S*.7};if(focus.foot<16*S+S-.5)break;focus=null}
   if(!focus)throw Error('no real foreground roof probe');const before=JSON.stringify(snapshot());buildingOpacity(tile,24*S,16*S,S,focus,0);const faded=buildingOpacity(tile,24*S,16*S,S,focus,240);if(faded>.36)throw Error('opaque roof hides focus');
   const restored=buildingOpacity(tile,24*S,16*S,S,null,480);if(restored!==1)throw Error('building did not restore');visualPreferences.revealCanopy=false;const disabled=buildingOpacity(tile,24*S,16*S,S,focus,720);visualPreferences.revealCanopy=true;if(disabled!==1)throw Error('occlusion preference ignored');
   const transparent={...focus,x:visual.x-2*S};if(buildingOpacity(tile,24*S,16*S,S,transparent,960)!==1)throw Error('building faded outside its image');
   if(JSON.stringify(snapshot())!==before)throw Error('roof opacity changed model');return {actualSourceAlpha:true,faded,restored,disabled,worldUnchanged:true};
  });
  report.lighting=await page.evaluate(()=>{
   const points=[];for(const [id,locations]of Object.entries(buildingWindowPoints)){
    const a=assets.get('buildings',id),c=document.createElement('canvas');c.width=a.def.frameWidth;c.height=a.def.frameHeight;const g=c.getContext('2d');g.drawImage(a.image,0,0);
    for(const [x,y]of locations)if(x<0||y<0||x>=c.width||y>=c.height||g.getImageData(x,y,1,1).data[3]<128)throw Error('light outside visible building '+id);
    points.push({id,locations});
   }
   if(buildingWindowPoints['market-original'])throw Error('unlit outdoor market has invented lamps');
   const n=npcs[0];Object.assign(n,{x:24,y:17,age:25,shop:null,coat:false,job:'農夫',home:null,action:'在街道散步'});npcs=[n];selected=null;mode='god';time=84;weather='clear';cam={x:24,y:16,z:2};motion.reset();
   const sourceHouse=assets.get('buildings','house-1-original').image,sourceLight=assets.get('effects','light').image,sourcePerson=assets.get('characters','farmer').image,drawImage=ctx.drawImage,order=[];const before=JSON.stringify(snapshot());
   ctx.drawImage=function(image,...args){if(image===sourceHouse)order.push('house');if(image===sourceLight)order.push('light');if(image===sourcePerson)order.push('person');return drawImage.call(this,image,...args)};
   try{draw()}finally{ctx.drawImage=drawImage}
   if(!(order.indexOf('house')>=0&&order.indexOf('house')<order.indexOf('light')&&order.lastIndexOf('light')<order.indexOf('person')))throw Error('window glows draw over foreground resident: '+order);
   if(before!==JSON.stringify(snapshot()))throw Error('night lighting changed world');
   return {nativePoints:points,sourceAlphaVerified:true,foregroundDepthOrder:order,worldUnchanged:true};
  });
  await page.addScriptTag({path:path.resolve('tests/fixtures/art-town.js')});await page.evaluate(()=>{prepareArtTown();paused=true;mode='god';const n=npcs[0];Object.assign(n,{x:15,y:17,action:'在街道散步',home:null});selected=n;cam={x:15,y:18,z:2.5};motion.reset();draw()});await page.waitForTimeout(400);await page.evaluate(()=>draw());assert(await page.evaluate(()=>sceneDetailStats.fadedBuildings>0));await page.locator('#map').screenshot({path:path.join(output,'resident-behind-real-cottage.png')});
  report.stableFrames=await page.evaluate(()=>{const before=JSON.stringify(snapshot()),builds=overviewGroundStats.builds;for(let i=0;i<30;i++)draw();if(before!==JSON.stringify(snapshot())||builds!==overviewGroundStats.builds)throw Error('stable frames mutated/rebuilt');return {frames:30,additionalGroundBuilds:0,worldUnchanged:true,cacheBytes:overviewGroundStats.pixels*4,budgetBytes:groundPixelBudget*4}});assert(report.stableFrames.cacheBytes<=report.stableFrames.budgetBytes);
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.status='passed';report.errors=session.errors;report.httpErrors=session.httpErrors;
 }finally{fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
 console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1});
