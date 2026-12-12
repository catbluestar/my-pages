'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const out=process.env.CHIMNEY_SMOKE_SCREENSHOTS||path.resolve('../market-recovery-review-v030/chimney-smoke');fs.mkdirSync(out,{recursive:true});
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;
 const report={source:session.url,scope:'Controlled building-orientation/render probes with original 12 residents and 2010 G. Four frame indices are forced only for contact geometry; not a simulation/population or physical-device benchmark.',cases:[]};
 try{
  assert.equal(await page.evaluate(()=>GENESIS_VERSION),'0.30.0');
  report.sourceTailPoints=await page.evaluate(()=>{
   paused=true;const smoke=assets.get('effects','smoke'),c=document.createElement('canvas');c.width=smoke.image.width;c.height=smoke.image.height;const g=c.getContext('2d');g.drawImage(smoke.image,0,0);
   return smoke.def.emissionPoints.map(([x,y],frame)=>{const rgba=Array.from(g.getImageData(frame*32+x,y,1,1).data);if(rgba[3]<128)throw Error('smoke source tail is transparent');return{frame,point:[x,y],rgba}});
  });
  for(const[type,size,directions]of[['house',2,['south','east','west','north']],['house',3,['south','east','west','north']],['bakery',1,['south','east','west','north']],['smith',1,['south','east','west','north']]]){
   for(const direction of directions){
    const row=await page.evaluate(({type,size,direction})=>{
     init({seed:7,terrainVersion:4});paused=true;for(let y=10;y<=22;y++)for(let x=18;x<=34;x++){const t=at(x,y);for(const k of Object.keys(t))delete t[k];Object.assign(t,{type:'grass',shade:.5,city:'capital'})}
     placeBuilding(24,16,'capital',type,size);const middle=Math.floor((size-1)/2),entry={south:[24+middle,17],east:[24+size,16-middle],west:[23,16-middle],north:[24+middle,16-size]}[direction];Object.assign(at(...entry),{type:'road',urbanRole:'main'});invalidate();mode='god';selected=null;cam={x:24+size/2,y:15.5,z:3};controls();refresh();
     const tile=at(24,16),visual=buildingVisual(tile,24*S,16*S,size*S),access=buildingAccess({x:24,y:16}),point=buildingChimneyPoint(tile,24*S,16*S,size*S);if(access.direction!==direction||!point||point.id!==visual.id)throw Error('chimney must follow the actual accepted facade');
     const c=document.createElement('canvas');c.width=visual.asset.image.width;c.height=visual.asset.image.height;const g=c.getContext('2d');g.drawImage(visual.asset.image,0,0);const rgba=Array.from(g.getImageData(...point.sourcePoint,1,1).data);if(rgba[3]<128)throw Error('chimney point is outside the complete source');
     const before=JSON.stringify(snapshot()),rng=Math.random,originalDraw=ctx.drawImage,originalFrame=art.frame,smoke=assets.get('effects','smoke'),frames=[];Math.random=()=>{throw Error('smoke rendering consumed world RNG')};
     try{for(let frame=0;frame<4;frame++){
      const calls=[];ctx.drawImage=function(image,...args){if(image===smoke.image)calls.push(args);return originalDraw.call(this,image,...args)};art.frame=()=>frame;
      ctx.save();ctx.globalAlpha=.73;const alphaBefore=ctx.globalAlpha;const ok=drawBuildingSmoke(tile,24*S,16*S,size*S,.25);if(!ok||calls.length!==1||ctx.globalAlpha!==alphaBefore)throw Error('smoke draw/opacity isolation failed');ctx.restore();
      const[sx,sy,sw,sh,dx,dy,dw,dh]=calls[0],tail=smoke.def.emissionPoints[frame],contact={x:dx+tail[0]/sw*dw,y:dy+tail[1]/sh*dh};if(sx!==frame*32||sy!==0||sw!==32||sh!==32||Math.abs(contact.x-point.x)>1e-9||Math.abs(contact.y-point.y)>1e-9)throw Error('whole smoke frame does not meet source chimney');frames.push({frame,sourceRect:[sx,sy,sw,sh],contact});
     }}finally{ctx.drawImage=originalDraw;art.frame=originalFrame;Math.random=rng}
     if(JSON.stringify(snapshot())!==before)throw Error('smoke mutated the world');
     const definition=visual.asset.def,oldPoint=definition.chimneyPoint;for(const invalid of[null,undefined,[-1,0],[0,Infinity],[999,999]]){definition.chimneyPoint=invalid;if(buildingChimneyPoint(tile,24*S,16*S,size*S)!==null||drawBuildingSmoke(tile,24*S,16*S,size*S)!==false)throw Error('missing/null/invalid chimney created detached smoke')}definition.chimneyPoint=oldPoint;
     draw();return{type,size,direction,asset:visual.id,sourcePoint:point.sourcePoint,rgba,point,frames,worldUnchanged:true,currency:GenesisCommerce.worldCash(snapshot()),population:npcs.length};
    },{type,size,direction});
    assert.equal(row.currency,2010);assert.equal(row.population,12);report.cases.push(row);await page.locator('#map').screenshot({path:path.join(out,type+'-'+size+'-'+direction+'.png')});
   }
  }
  report.noChimney=await page.evaluate(()=>{const t=at(24,16);t.type='market';invalidate();return{point:buildingChimneyPoint(t,24*S,16*S,S),drawn:drawBuildingSmoke(t,24*S,16*S,S)}});assert.equal(report.noChimney.point,null);assert.equal(report.noChimney.drawn,false);
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.status='passed';report.errors=session.errors;report.httpErrors=session.httpErrors;
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
 console.log(JSON.stringify({status:report.status,facades:report.cases.length,wholeSmokeFrames:report.cases.length*4,noDetachedFallback:true,worldUnchanged:true}));
})().catch(e=>{console.error(e);process.exitCode=1});
