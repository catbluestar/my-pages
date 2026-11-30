const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session,out=process.env.PASTURE_SCREENSHOTS||path.resolve('../shop-quality-review/pasture');fs.mkdirSync(out,{recursive:true});
 try{
  await page.evaluate(()=>{
   paused=true;weather='clear';world=world.map(()=>({type:'grass',shade:.5,city:'capital',zone:'agriculture'}));chunkWorld.rebuild(world,W,H);for(const n of npcs){n.x=24;n.y=14;n.home=null}player.x=21;player.y=14;food=2500;wood=1000;treasury=2000;shops={};invalidate();initializeAgriculture(false);
   for(const [species,x]of [['chicken',18],['duck',22],['sheep',26],['cow',30],['pig',34]])if(!buildPasture(species,{x,y:8}))throw Error('cannot build '+species);
   if(!buildPasture('cow',{x:42,y:20},2)||!buildPasture('sheep',{x:54,y:24},2))throw Error('legacy fixtures');at(56,22).type='house';invalidate();cam={x:30,y:13,z:1};controls();refresh();draw();
  });
  await page.locator('#tab-economy').click();await page.locator('#agriculturePanel > details > summary').click();
  const legacy=await page.evaluate(()=>at(42,20).ranch.id);await page.locator('#pastureSelect').selectOption(legacy);
  const before=await page.evaluate(()=>({herd:JSON.stringify(at(42,20).ranch),wood}));await page.locator('#expandPasture').click();assert.equal(await page.evaluate(()=>at(42,20).footprint),4);assert.equal(await page.evaluate(()=>JSON.stringify(at(42,20).ranch)),before.herd);assert.equal(await page.evaluate(()=>wood),before.wood-24);assert(await page.locator('#expandPasture').isDisabled());
  const blocked=await page.evaluate(()=>at(54,24).ranch.id);await page.locator('#pastureSelect').selectOption(blocked);const state=await page.evaluate(()=>JSON.stringify(snapshot()));await page.locator('#expandPasture').click();assert.equal(await page.evaluate(()=>JSON.stringify(snapshot())),state);assert((await page.locator('#agricultureMessage').innerText()).includes('沒有完整4×4空地'));
  const visual=await page.evaluate(()=>{
   const before=JSON.stringify(snapshot()),poses=[],pen=at(30,8).ranch;
   for(let now=0;now<120000;now+=100)poses.push(animalPose(pen.animals[0],now,4,pen.id));
   for(let i=0;i<120;i++){art.tick(1000000+i*33,false);drawPasture(30*S,8*S,pen,4)}
   if(before!==JSON.stringify(snapshot()))throw Error('roaming changes model');
   return {xRange:Math.max(...poses.map(p=>p.x))-Math.min(...poses.map(p=>p.x)),yRange:Math.max(...poses.map(p=>p.y))-Math.min(...poses.map(p=>p.y)),directions:new Set(poses.map(p=>p.direction)).size,frames:new Set(poses.map(p=>p.frame)).size,bounded:poses.every(p=>p.x>=.95&&p.x<=3.05&&p.y>=1.35&&p.y<=3.35),snapshotUnchanged:true};
  });assert(visual.bounded&&visual.xRange>1.8&&visual.yRange>1.8&&visual.directions===4&&visual.frames===4);
  await page.evaluate(()=>{cam={x:28,y:10,z:1};draw()});await page.locator('#map').screenshot({path:path.join(out,'five-wide-pens.png')});
  await page.evaluate(()=>{cam={x:31,y:8,z:2};draw()});await page.locator('#map').screenshot({path:path.join(out,'cow-roaming-before.png')});
  const pose=await page.evaluate(()=>animalPose(at(30,8).ranch.animals[0],art.now,4,at(30,8).ranch.id));
  await page.locator('#pause').click();await page.waitForTimeout(2800);const later=await page.evaluate(()=>animalPose(at(30,8).ranch.animals[0],art.now,4,at(30,8).ranch.id));assert(Math.hypot(later.x-pose.x,later.y-pose.y)>.05);
  await page.locator('#pause').click();await page.waitForTimeout(100);const frozen=await page.evaluate(()=>JSON.stringify(agricultureOverview().pens.map(p=>p.tile.ranch.animals.map(a=>animalPose(a,art.now,p.tile.footprint,p.tile.ranch.id)))));await page.waitForTimeout(500);assert.equal(await page.evaluate(()=>JSON.stringify(agricultureOverview().pens.map(p=>p.tile.ranch.animals.map(a=>animalPose(a,art.now,p.tile.footprint,p.tile.ranch.id))))),frozen);await page.locator('#map').screenshot({path:path.join(out,'cow-roaming-after.png')});
  const roundTrip=await page.evaluate(async()=>{const data=createSaveSnapshot();await saveStore.save('slot4','大牧場回歸',data);applySavedRecord(await saveStore.load('slot4'));paused=true;return {wide:at(42,20).footprint,legacy:at(54,24).footprint,valid:GenesisCivilization.validState(snapshot()),count:agricultureOverview().pens.length}});assert.deepEqual(roundTrip,{wide:4,legacy:2,valid:true,count:7});
  await page.setViewportSize({width:390,height:844});await page.locator('#agriculturePanel').screenshot({path:path.join(out,'pasture-mobile.png')});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);
  const report={status:'passed',url:session.url,fixture:'manually arranged five species plus two legacy pens',footprint:'new4x4, legacy2x2 preserved until paid safe expansion',expansion:'UI success and blocked-site atomicity passed',visual,realTimeMovement:'passed',pause:'passed',roundTrip,mobile390:'passed',errors:session.errors,httpErrors:session.httpErrors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{await session.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
