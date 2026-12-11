// Real Canvas and saved-world regression; optionally verify the deployed URL.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
 try{
  const page=await browser.newPage({viewport:{width:1200,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const url=process.env.GENESIS_TEST_URL||pathToFileURL(path.resolve('index.html')).href;
  await page.goto(url);await page.evaluate(()=>{paused=true});
  await page.waitForFunction(()=>!!assets.get('characters','farmer')&&assets.audit().loading===0);
  const cases=[];
  for(const level of [1,2,3]){
   cases.push(await page.evaluate(level=>{
    init();paused=true;mode='god';weather='clear';shops={};npcs=[npcs[0]];
    npcIndex.clear();npcIndex.set(npcs[0].id,npcs[0]);
    for(const t of world){t.type='grass';delete t.footprint;delete t.anchorX;delete t.anchorY;delete t.streetLamp}
    placeBuilding(24,15,'capital','house',level);at(30,16).type='farm';at(30,16).growth=100;invalidate();
    const n=npcs[0];Object.assign(n,{age:30,job:'農夫',baseJob:'農夫',shop:null,home:{x:24,y:15},x:20,y:15,hunger:0,health:100,energy:90,personality:'diligent'});
    selected=n;cam={x:24,y:15,z:1};time=84;minutePart=0;motion.reset();updateCityEconomy();
    const body=assets.get('characters','farmer').image,originalDraw=ctx.drawImage,originalFill=ctx.fillRect;
    let bodyCalls=0,overviewCalls=0;
    ctx.drawImage=function(...args){if(args[0]===body)bodyCalls++;return originalDraw.apply(this,args)};
    ctx.fillRect=function(...args){if(ctx.fillStyle==='#f0d8a0'&&args[2]===5&&args[3]===5)overviewCalls++;return originalFill.apply(this,args)};
    function check(condition,message){if(!condition)throw Error('home '+level+': '+message)}
    function rendered(){bodyCalls=overviewCalls=0;draw();return {body:bodyCalls,dot:overviewCalls}}
    function advanceVisual(ms){for(let left=ms;left>0;left-=200){const now=performance.now();art.tick(now,false);art.tick(now+Math.min(200,left),false)}}
    try{
     check(n.action==='回家休息'&&!indoorNPC(n),'real nighttime decision plans home');
     check(rendered().body>0,'walking home body visible');
     for(let i=0;i<30&&!atApproachTarget(n,n.home);i++){
      advanceMinute();const moving=rendered();check(moving.body>0,'body visible during every minute step');advanceVisual(901);
      if(!atApproachTarget(n,n.home))check(rendered().body>0,'still visible before entrance');
     }
     check(atApproachTarget(n,n.home),'minute travel reaches assigned home doorway');
     for(let i=0;i<16&&motion.sample(n,art.now,900,false).moving;i++){advanceVisual(250);rendered()}
     check(motion.sample(n,art.now,900,false).moving===false,'last visual step finished');
     check(rendered().body===0,'no body outside after home arrival');
     selected=null;cam.z=.3;check(rendered().dot===0,'overview hides indoor marker');
     selected=n;cam.z=1;check(rendered().body===0,'selection does not reveal indoor body');
     for(const action of ['休息','清晨在家休息','在家準備出門','返家陪伴家人']){n.action=action;check(rendered().body===0,action)}
     n.action='在住處附近休憩';check(rendered().body>0,'explicit outdoor rest stays visible');
     n.action='回家休息';mode='player';Object.assign(player,{x:n.x,y:n.y});const affinity=n.playerAffinity||0;player.energy=20;act('interact');
     check(!interactionResident()&&(n.playerAffinity||0)===affinity&&player.energy===100,'no exterior talking or gifting through house');
     mode='god';time=12;updateCityEconomy();check(!indoorNPC(n)&&rendered().body>0,'daytime work brings resident outside');
     advanceMinute();rendered();check(!atApproachTarget(n,n.home)||motion.sample(n,art.now,900,false).moving,'resident actually walks away '+JSON.stringify({x:n.x,y:n.y,action:n.action,routine:n.routine,intent:travelIntents.get(n)}));
     const front=buildingAccess(n.home).entry;n.x=front.x;n.y=front.y;n.action='回家休息';motion.reset();check(rendered().body===0,'home restored');
     const data=snapshot();delete data.cam;const before=JSON.stringify(data);rendered();rendered();const after=snapshot();delete after.cam;
     check(before===JSON.stringify(after),'rendering leaves world state unchanged');
     at(24,15).type='grass';check(rendered().body>0,'demolished home reveals resident');
     at(24,15).type='house';n.home={x:30,y:15};check(rendered().body>0,'reassigned home does not hide resident at former home');
     n.home=null;check(rendered().body>0,'unhoused resident stays visible');
     n.home={x:24,y:15};n.action='回家休息';motion.reset();
     return {level,nightDecision:'passed',minuteTravel:'passed',lastVisualStep:'passed',indoorBody:'hidden',overview:'hidden',daytimeExit:'passed',outsideInteractions:'passed',removedOrReassignedHome:'passed',renderSnapshotUnchanged:true};
    }finally{ctx.drawImage=originalDraw;ctx.fillRect=originalFill}
   },level));
  }
  // Exercise the real storage restore with no new indoor field or migration.
  await page.evaluate(async()=>{
   const data=snapshot();for(const n of data.npcs){delete n.inside;delete n.indoor;delete n.personality}
   await saveStore.save('slot1','existing home save',data);
   document.getElementById('saveSlot').value='slot1';init();await document.getElementById('load').onclick();
   if(!indoorNPC(npcs[0]))throw Error('loaded existing home save must remain inside');
  });
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{controls();refresh();draw()});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  const report={url,status:'passed',scope:'actual Chrome / Canvas / minute simulation / saved world',cases,oldSaveRestore:'passed',mobile390:'passed',pageErrors:errors};
  if(process.env.HOME_REPORT)fs.writeFileSync(process.env.HOME_REPORT,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
