'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),journey=require('./helpers/player-journey.cjs');
(async()=>{
 const out=process.env.PLAYER_SCREENSHOTS||path.resolve('../player-experience-review-v019/controls');fs.mkdirSync(out,{recursive:true});
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session,report={source:session.url};
 try{
  assert.equal(await page.evaluate(()=>GENESIS_VERSION),'0.28.0');await journey.pause(page);
  await page.locator('#map').focus();await page.keyboard.press('ArrowLeft');
  const original=await page.evaluate(()=>({...cam})),start=await journey.point(page);report.start={original,player:start};
  // Actual UI descent and real held key, including OS-style duplicate keydown.
  await page.evaluate(()=>{window.flightFrames=[];const sample=()=>{if(worldTransition)flightFrames.push({t:performance.now(),...cam,p:worldTransition.progress});if(transitioning)requestAnimationFrame(sample)};window.addEventListener('click',()=>requestAnimationFrame(sample),{once:true})});
  await page.locator('#mode').click();await page.keyboard.down('w');
  await page.waitForTimeout(140);await page.screenshot({path:path.join(out,'descent-start.png')});
  await page.waitForTimeout(200);await page.screenshot({path:path.join(out,'descent-middle.png')});
  await page.waitForFunction(()=>mode==='player'&&!transitioning);await page.keyboard.down('w');await page.waitForTimeout(230);await page.keyboard.up('w');
  const moved=await journey.point(page);assert(moved.y<start.y,'held key survives descent without a new physical press');
  await page.waitForTimeout(300);assert.deepEqual(await journey.point(page),moved,'keyup stops movement');
  const frames=await page.evaluate(()=>flightFrames);assert(frames.length>=8);assert(new Set(frames.filter(f=>f.p>0&&f.p<1).map(f=>f.z.toFixed(3))).size>=6,'continuous visible camera flight');assert(frames.some(f=>f.x!==original.x&&f.z>original.z&&f.z<2));report.flight=frames;report.heldThroughDescent={start,moved};
  await page.locator('#map').screenshot({path:path.join(out,'descent-arrived.png')});
  await journey.restore(page,start);
  for(const [key,back]of [['w','s'],['a','d'],['s','w'],['d','a'],['ArrowUp','ArrowDown'],['ArrowLeft','ArrowRight'],['ArrowDown','ArrowUp'],['ArrowRight','ArrowLeft']]){
   await journey.step(page,key);assert.notDeepEqual(await journey.point(page),start,'real '+key+' moves');await journey.step(page,back);assert.deepEqual(await journey.point(page),start);
  }
  await page.locator('#cropTool').focus();await page.keyboard.press('w');await page.keyboard.press('ArrowUp');assert.deepEqual(await journey.point(page),start,'select owns arrow/WASD');assert(await page.locator('#resumePlayerControls').isVisible());await page.locator('#resumePlayerControls').click();assert.equal(await page.evaluate(()=>document.activeElement.id),'map');await journey.step(page,'d');await journey.restore(page,start);
  // Walking sprites must advance even while the simulation is paused.
  await page.evaluate(()=>{window.heroFrames=[];window.oldHeroFrame=assets.frame;const hero=GenesisArt.portrait(player,coldWeather(),true);assets.frame=function(...args){if(args[1]==='characters'&&args[2]===hero)heroFrames.push({column:args[3],row:args[4]});return oldHeroFrame.apply(this,args)}});
  const up=page.locator('#tools [data-action="up"]');await up.scrollIntoViewIfNeeded();let box=await up.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.waitForTimeout(600);await page.mouse.up();
  const pointerMoved=await journey.point(page);assert(pointerMoved.y<=start.y-3,'pointer hold repeatedly moves');await page.waitForTimeout(300);assert.deepEqual(await journey.point(page),pointerMoved);const hero=await page.evaluate(()=>{assets.frame=oldHeroFrame;return heroFrames});assert(new Set(hero.map(f=>f.column)).size>=2,'visible walk frames advance in paused world');report.pointer={start,end:pointerMoved,frames:hero};await journey.restore(page,start);
  // Real terrain, reached by actual walking. No teleports or replacement world.
  const edge=await journey.route(page,{blocked:true,max:12});assert(edge);await journey.follow(page,edge.keys);
  const block=await page.evaluate(()=>{for(const [key,dx,dy,direction]of [['w',0,-1,'up'],['a',-1,0,'left'],['s',0,1,'down'],['d',1,0,'right']])if(inside(player.x+dx,player.y+dy)&&!walk(player.x+dx,player.y+dy))return {key,direction,type:at(player.x+dx,player.y+dy).type}}),atEdge=await journey.point(page);
  await journey.step(page,block.key);assert.deepEqual(await journey.point(page),atEdge);assert.equal(await page.evaluate(()=>motion.sample(player,performance.now(),180,false).direction),block.direction);assert((await page.locator('#playerControlHint').innerText()).includes('前方'));report.collision={...block,atEdge};await page.locator('#map').screenshot({path:path.join(out,'collision.png')});await journey.restore(page,start);
  await page.locator('#openSaves').click();await page.locator('#saveName').fill('wasd 方向鍵不應移動');await page.keyboard.press('ArrowLeft');assert.deepEqual(await journey.point(page),start,'modal input never moves player');await page.getByRole('button',{name:'關閉存檔管理'}).click();await page.locator('#map').focus();await journey.step(page,'d');await journey.restore(page,start);
  await page.locator('#mode').click();await page.waitForFunction(()=>mode==='god'&&!transitioning);assert.deepEqual(await page.evaluate(()=>cam),original,'return restores exact pre-descent camera');
  await page.locator('#mode').click();await page.keyboard.press('Escape');await page.waitForFunction(()=>mode==='player'&&!transitioning);
  await page.locator('#mode').click();await page.locator('#skipWorldTransition').click();await page.waitForFunction(()=>mode==='god'&&!transitioning);assert.deepEqual(await page.evaluate(()=>cam),original);
  await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);await journey.step(page,'d');await journey.restore(page,start);await page.locator('#mode').click();await page.waitForFunction(()=>mode==='god'&&!transitioning);assert.deepEqual(await page.evaluate(()=>cam),original);await page.emulateMedia({reducedMotion:'no-preference'});
  // World clock stays alive throughout camera presentation.
  await page.locator('#pause').click();const minute=await page.evaluate(()=>minutes());await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);await page.locator('#mode').click();await page.waitForFunction(()=>mode==='god'&&!transitioning);assert(await page.evaluate(t=>minutes()>t,minute));await journey.pause(page);report.clock={before:minute,after:await page.evaluate(()=>minutes())};
  report.final=await page.evaluate(()=>({cash:GenesisCommerce.worldCash(snapshot()),valid:GenesisCivilization.validState(snapshot()),mode,transitioning}));assert.equal(report.final.cash,2010);assert(report.final.valid);assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.errors=session.errors;report.httpErrors=session.httpErrors;
 }finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
 // Actual Chromium touch input at390px, not a desktop click labelled mobile.
 const mobile=await require('./helpers/browser-session.cjs').open({seed:7,viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 try{
  const p=mobile.page;await journey.pause(p);await p.locator('#mode').click();await p.waitForFunction(()=>mode==='player'&&!transitioning);const start=await journey.point(p),button=p.locator('#tools [data-action="up"]');await button.scrollIntoViewIfNeeded();const b=await button.boundingBox(),cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,radiusX:4,radiusY:4,force:1}]});await p.waitForTimeout(600);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});const end=await journey.point(p);assert(end.y<=start.y-3,'touch hold walks');await p.waitForTimeout(300);assert.deepEqual(await journey.point(p),end,'touch release stops');assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:path.join(out,'touch-390.png'),fullPage:true});assert.deepEqual(mobile.errors,[]);assert.deepEqual(mobile.httpErrors,[]);report.mobile={start,end,viewport:390,source:'Chromium touch emulation, not physical device'};
 }finally{await mobile.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n')}
 console.log('Product controls passed: actual descent, continuous camera, held WASD,8 directions, pause-independent walk frames, focus recovery, pointer/touch hold-stop, real collision, exact return camera, skip/reduced motion and live world clock');
})().catch(e=>{console.error(e);process.exitCode=1});
