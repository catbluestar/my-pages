const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const root=process.cwd(),output=process.env.AGRICULTURE_SCREENSHOTS||path.resolve('../agriculture-review');fs.mkdirSync(output,{recursive:true});let browser,server;
 try{
  let url=process.env.GENESIS_TEST_URL;
  if(!url){server=http.createServer((req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error();res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res)}catch{res.writeHead(404).end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));url='http://127.0.0.1:'+server.address().port}
  browser=await chromium.launch({headless:true,...(process.env.CHROME_EXECUTABLE?{executablePath:process.env.CHROME_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:1050}}),errors=[],httpErrors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&/\.(js|css|png)(\?|$)/.test(r.url()))httpErrors.push(r.url())});
  await page.goto(url,{waitUntil:'networkidle'});await page.waitForFunction(()=>typeof GenesisAgriculture!=='undefined'&&assets.audit().loading===0);
  const audit=await page.evaluate(()=>assets.audit()),definitions=await page.evaluate(()=>Object.values(GENESIS_ASSETS).reduce((n,g)=>n+Object.keys(g).length,0));assert.deepEqual(audit,{ready:definitions,loading:0,waiting:0,error:0});
  assert.equal(await page.locator('#cropTool option').count(),10);assert.equal(await page.locator('#livestockTool option').count(),5);
  const cells=await page.evaluate(()=>{
   let count=0;
   for(const group of ['crops','animals'])for(const [id,def] of Object.entries(GENESIS_ASSETS[group])){
    // Animal-player actions share the loader namespace; this test verifies
    // exactly the original ten crops and five livestock, not optional actions.
    if(group==='animals'&&!Object.hasOwn(GenesisAgriculture.livestock,id))continue;
    const asset=assets.get(group,id),feet=[];if(!asset)throw Error('Missing '+group+'/'+id);
    for(let row=0;row<def.rows;row++){
     const unique=new Set();for(let column=0;column<4;column++){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;const g=canvas.getContext('2d');g.drawImage(asset.image,column*32,row*32,32,32,0,0,32,32);const bytes=g.getImageData(0,0,32,32).data;let visible=0,bottom=0;
      for(let y=0;y<32;y++)for(let x=0;x<32;x++)if(bytes[(y*32+x)*4+3]){visible++;bottom=Math.max(bottom,y);if(x<2||y<2||x>29||y>29)throw Error('Clipped '+id+':'+row+':'+column)}
      if(!visible)throw Error('Blank frame '+id);unique.add(Array.from(bytes).join(','));feet.push(bottom);count++;
     }if(unique.size!==4)throw Error('Duplicate phase '+id);
    }if(group==='animals'&&Math.max(...feet)-Math.min(...feet)>2)throw Error('Feet drift '+id);
   }return count;
  });assert.equal(cells,120);
  await page.evaluate(()=>{
   // This fixed five-pen layout needs the matching fixed legacy city centre.
   // A random v5 centre can legitimately route an earlier pen across a later lot.
   init({terrainVersion:4});paused=true;weather='clear';world=world.map(()=>({type:'grass',shade:.5,city:'capital',zone:'agriculture'}));chunkWorld.rebuild(world,W,H);for(const n of npcs){n.x=24;n.y=14;n.home=null}player.x=21;player.y=14;food=2500;wood=500;treasury=2000;shops={};invalidate();initializeAgriculture(false);cam={x:28,y:12,z:1.35};
   let i=0;for(const id of Object.keys(GenesisAgriculture.crops)){Object.assign(at(16+i*2,2),{type:'farm',growth:100,cropId:id,cropLocked:true});i++}invalidate();refresh();draw();
  });
  await page.locator('#tab-economy').click();await page.locator('#agriculturePanel summary').click();await page.locator('#livestockChoice').selectOption('cow');await page.locator('#placePasture').click();
  const placement=await page.evaluate(()=>{const view=getView(),r=canvas.getBoundingClientRect();return {x:r.left+(30.5-view.x)*cam.z/40*r.width,y:r.top+(8.5-view.y)*cam.z/24*r.height}});
  await page.mouse.click(placement.x,placement.y);assert.equal(await page.evaluate(()=>at(30,8).ranch?.species),'cow');assert.equal(await page.evaluate(()=>wood+world.filter(t=>t.type==='road').length),476);assert.equal(await page.evaluate(()=>treasury),1944);
  await page.evaluate(()=>{
   for(const [species,x] of [['chicken',18],['duck',22],['sheep',26],['pig',34]]){player.livestockChoice=species;editMapTile(x,8,'pasture');if(at(x,8).ranch?.species!==species)throw Error('Pen placement failed '+species)}
   player.livestockChoice='cow';controls();refresh();draw();
  });
  assert.equal(await page.locator('#pastureSelect option').count(),5);assert.equal(await page.locator('#tradeGood option[value=feed]').count(),1);
  await page.locator('#map').screenshot({path:path.join(output,'farm-overview.png')});await page.locator('#agriculturePanel').screenshot({path:path.join(output,'farm-management.png')});
  const animation=await page.evaluate(()=>{
   const state=JSON.stringify(snapshot()),pen=at(30,8).ranch,first=animalPose(pen.animals[0],art.now),seen=new Set();let moving=false;
   for(let i=0;i<300;i++){art.tick(1000000,false);art.tick(1000033,false);draw();const pose=animalPose(pen.animals[0]);seen.add(pose.direction+':'+pose.frame);if(Math.abs(pose.x-first.x)>.05||Math.abs(pose.y-first.y)>.05)moving=true}
   if(JSON.stringify(snapshot())!==state)throw Error('Animal drawing mutated save or produced goods');if(!moving||seen.size<4)throw Error('Animals are not smoothly animated');return {phases:seen.size,moving,saveUnchanged:true};
  });
  const frozen=await page.evaluate(()=>JSON.stringify(agricultureOverview().pens.map(p=>p.tile.ranch.animals.map(a=>animalPose(a)))));await page.waitForTimeout(180);assert.equal(await page.evaluate(()=>{draw();return JSON.stringify(agricultureOverview().pens.map(p=>p.tile.ranch.animals.map(a=>animalPose(a))))}),frozen);
  // Real mode switch and buttons interact with a nearby herd, not a UI-only counter.
  await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);
  await page.evaluate(()=>{player.x=30;player.y=9;player.energy=30;player.feed=12;player.food=0;at(30,8).ranch.feed=0;at(30,8).ranch.products.milk=2;refresh();draw()});
  await page.locator('#feedPasture').click();assert.equal(await page.evaluate(()=>player.energy),28);assert(await page.evaluate(()=>at(30,8).ranch.feed>0));
  await page.locator('#collectPasture').click();assert.equal(await page.evaluate(()=>player.food),4);assert.equal(await page.evaluate(()=>player.energy),26);
  await page.locator('#cullPasture').click();assert.equal(await page.evaluate(()=>at(30,8).ranch.animals.length),2);assert.equal(await page.evaluate(()=>player.energy),26);
  // Random capital positions can put a paid pasture access road at the old
  // fixed coordinate. Exercise planting on actual free grass, preserving roads.
  await page.locator('#cropTool').selectOption('pumpkin');
  const cropPlot=await page.evaluate(()=>{for(let y=11;y<=15;y++)for(let x=20;x<=36;x++)if(at(x,y).type==='grass'&&!housingReservation(x,y)){player.x=x;player.y=y;return {x,y}}throw Error('No free crop fixture plot')});
  await page.getByRole('button',{name:'種植',exact:true}).click();assert.equal(await page.evaluate(p=>at(p.x,p.y).cropId,cropPlot),'pumpkin');
  await page.evaluate(p=>{at(p.x,p.y).growth=100},cropPlot);await page.getByRole('button',{name:'採收',exact:true}).click();assert.equal(await page.evaluate(p=>at(p.x,p.y).growth,cropPlot),0);assert.equal(await page.evaluate(()=>player.food),11);
  // IndexedDB and the public export button round-trip the new canonical data.
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot1');await page.locator('#saveName').fill('農牧驗收');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.includes('儲存成功'));
  const stored=await page.evaluate(async()=>{const r=await saveStore.load('slot1');return {version:r.data.gameVersion,cow:r.data.world[8*r.data.W+30].ranch.species,feed:r.data.player.feed}});assert.equal(stored.version,'0.30.0');assert.equal(stored.cow,'cow');
  const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#exportSave').click()]);await download.saveAs(path.join(output,'farm-backup.json'));const backup=JSON.parse(fs.readFileSync(path.join(output,'farm-backup.json'),'utf8'));assert.equal(backup.data.gameVersion,'0.30.0');assert.equal(backup.data.world[8*backup.data.W+30].ranch.animals.length,2);
  await page.getByRole('button',{name:'關閉存檔管理'}).click();await page.setViewportSize({width:390,height:844});await page.locator('#tab-economy').click();await page.locator('#agriculturePanel').screenshot({path:path.join(output,'farm-mobile.png')});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);assert.deepEqual(httpErrors,[]);
  const report={url,audit,sourceFrames:cells,animation,paused:'passed',fivePaidPens:'passed',npcRules:'covered by integration',playerFeedingCollectingPlanting:'passed',breedingPairProtected:'passed',indexedDB:stored,backup:'passed',mobile390:'passed',errors,httpErrors};fs.writeFileSync(path.join(output,'agriculture-browser-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
