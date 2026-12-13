'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
(async()=>{
 const out=process.env.DUCK_PICKUP_SCREENSHOTS||path.resolve('../town-life-review-v031/duck-pickup-browser');fs.mkdirSync(out,{recursive:true});
 const input=path.join(__dirname,'fixtures/normal-village-v024-woodland12.json'),raw=fs.readFileSync(input),data=JSON.parse(raw);assert.equal(data.npcs.length,43);
 const session=await require('./helpers/browser-session.cjs').open({seed:7}),{page}=session;page.on('dialog',d=>d.accept());
 const report={source:session.url,inputSHA256:crypto.createHash('sha256').update(raw).digest('hex'),scope:'Original normally-grown43 save through real import/descent/keyboard/button; mature crop harvest/drop/ground pickup/full-page IndexedDB/return and visible ordinary working-resident quack response. No positions, stock, maturity, money, people or needs injected. Detached call observer only.'};
 async function pause(){if(!await page.evaluate(()=>paused))await page.locator('#pause').click();await page.waitForFunction(()=>paused&&!simulationBusy)}
 async function resume(){if(await page.evaluate(()=>paused))await page.locator('#pause').click();await page.waitForFunction(()=>!paused&&!simulationBusy);await page.locator('#map').focus()}
 async function shot(name){await page.locator('#map').screenshot({path:path.join(out,name+'.png')})}
 async function saveOpen(){await page.locator('#openSaves').click();await page.selectOption('#saveSlot','slot5')}
 const saveClose=()=>page.getByRole('button',{name:'關閉存檔管理'}).click();
 try{
  await pause();await saveOpen();await page.locator('#importSave').setInputFiles({name:'normal43-crop.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({format:'GENESIS',version:1,data}))});await page.waitForFunction(()=>$('saveStatus').textContent.startsWith('備份已匯入'));await page.locator('#load').click();await page.waitForFunction(()=>npcs.length===43&&$('saveStatus').textContent==='讀取成功');await saveClose();await pause();
  const human=await page.evaluate(()=>({gold:player.gold,bread:player.bread,food:player.food,feed:player.feed,energy:player.energy,hunger:player.hunger}));
  await page.selectOption('#descentForm','duck');await page.locator('#mode').click();await page.waitForFunction(()=>animalActive()&&mode==='player'&&!transitioning);
  await page.locator('#animalFind').click();assert((await page.locator('#animalOpportunity').innerText()).includes('成熟'));await shot('01-real-ripe-crop-wayfinding');
  // Read-only route to an actual ripe crop, excluding a bakery door which
  // correctly takes precedence. Only real keys move the duck along the route.
  const target=await page.evaluate(()=>{
   const dirs=[['w',0,-1],['a',-1,0],['s',0,1],['d',1,0]],queue=[{x:player.x,y:player.y,keys:[]}],seen=new Set([player.x+','+player.y]);
   const breadEntries=Object.keys(shops).filter(id=>shops[id].stock?.bread>0&&shopOpen(id)&&ownerPresent(id)).map(id=>buildingAccess(shops[id])?.entry).filter(Boolean);
   for(let i=0;i<queue.length&&i<1536;i++){const p=queue[i];if(!breadEntries.some(e=>Math.abs(e.x-p.x)+Math.abs(e.y-p.y)<=1))for(const [dx,dy]of [[0,0],...moves]){const crop=animalCropAt({x:p.x+dx,y:p.y+dy});if(crop)return {...p,crop}}
    for(const[key,dx,dy]of dirs){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(!seen.has(k)&&animalWalk(x,y)){seen.add(k);queue.push({x,y,keys:[...p.keys,key]})}}
   }return null;
  });assert(target,'normally grown village has an actual reachable ripe crop');
  await resume();for(const key of target.keys){await page.keyboard.press(key);await page.waitForTimeout(195)}await pause();
  assert.equal(await page.evaluate(()=>animalPickupOffer()?.kind),'crop');await resume();await page.keyboard.press('e');await page.waitForFunction(()=>animalHeld()?.origin==='farm');await pause();
  const held=await page.evaluate(()=>({...animalHeld()}));report.crop={cropId:held.cropId,good:held.good,origin:held.farm,realKeys:target.keys.length,quantity:held.quantity};assert.equal(held.quantity,1);assert.equal(await page.evaluate(p=>at(p.x,p.y).growth,held.farm),0);assert((await page.locator('#animalStatus').innerText()).includes(await page.evaluate(()=>animalItemName(animalHeld()))));await shot('02-real-crop-in-duck-beak');
  await resume();await page.keyboard.press('e');await page.waitForFunction(()=>!animalHeld()&&player.duck.items.some(i=>i.status==='ground'));await page.waitForTimeout(620);await pause();await shot('03-physical-crop-on-ground');
  await saveOpen();await page.locator('#saveName').fill('鴨子田邊失物');await page.locator('#save').click();await page.waitForFunction(()=>!saving&&$('saveStatus').textContent.startsWith('儲存成功'));
  const saved=await page.evaluate(async()=>{const r=await saveStore.load('slot5');return {player:r.data.player,ids:r.data.npcs.map(n=>n.id),currency:GenesisCommerce.worldCash(r.data)}});await saveClose();
  await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>assets.audit().loading===0&&npcs.length>0);await pause();await saveOpen();await page.locator('#load').click();await page.waitForFunction(()=>animalActive()&&$('saveStatus').textContent==='讀取成功');await saveClose();
  assert.deepEqual(await page.evaluate(()=>({...player})),saved.player);assert.deepEqual(await page.evaluate(()=>npcs.map(n=>n.id)),saved.ids);assert.equal(await page.evaluate(()=>GenesisCommerce.worldCash(snapshot())),2010);
  if(await page.evaluate(()=>mode==='god')){await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning)}await pause();
  await page.setViewportSize({width:390,height:844});await resume();await page.locator('#animalPick').click();await page.waitForFunction(()=>!!animalHeld());await pause();assert.equal(await page.evaluate(()=>animalHeld().id),held.id);await page.screenshot({path:path.join(out,'04-mobile390-ground-repickup.png'),fullPage:true});
  await resume();await page.locator('#animalReturn').click();await page.waitForFunction(()=>player.duck.items.length===0);await pause();report.fullPageCropReload=true;report.returnedOnce=await page.evaluate(()=>player.duck.stats.returned);assert(report.returnedOnce>=1);
  await page.setViewportSize({width:1440,height:1050});
  // Keep the real clock/work running. This observer records the synchronous
  // call result and never alters residents, positions, eligibility or RNG.
  await page.evaluate(()=>{const original=animalCall;window.observedDuckCalls=[];animalCall=function(...args){const before=new Map(npcs.map(n=>[n.id,{action:n.action,x:n.x,y:n.y}])),result=original(...args);observedDuckCalls.push({result,responses:[...animalRuntime.notices].map(([id,notice])=>({id,name:npcIndex.get(id)?.name,before:before.get(id),after:{action:npcIndex.get(id)?.action,x:npcIndex.get(id)?.x,y:npcIndex.get(id)?.y},recruited:animalOwnsResident(npcIndex.get(id)),label:notice.label}))});return result}});
  await resume();await page.locator('#animalQuack').click();await page.waitForFunction(()=>animalRuntime.notices.size>0);await page.waitForFunction(()=>villageLabels.visible.some(p=>p.id.startsWith('duck-reaction:')));await pause();
  report.call=await page.evaluate(()=>({observation:observedDuckCalls.at(-1),visibleLabels:villageLabels.visible.filter(p=>p.id.startsWith('duck-reaction:')).map(p=>({id:p.id,text:p.text})),feedback:$('animalMessage').textContent}));
  assert(report.call.observation.responses.length>0);const working=report.call.observation.responses.filter(r=>!r.recruited&&/耕作|採收|採集|開採|經營|運輸|工作|種植/.test(r.before.action));assert(working.length>0,'an actual working resident visibly acknowledges without losing the work');for(const r of working)assert.deepEqual(r.after,r.before);
  assert(report.call.visibleLabels.length>0);await shot('05-real-working-resident-visible-response');
  assert.deepEqual(await page.evaluate(()=>({gold:player.gold,bread:player.bread,food:player.food,feed:player.feed,energy:player.energy,hunger:player.hunger})),human);assert.equal(await page.evaluate(()=>GenesisCommerce.worldCash(snapshot())),2010);assert(await page.evaluate(()=>GenesisCivilization.validState(snapshot())));
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);report.mobile390={overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)};assert(!report.mobile390.overflow);report.currency=2010;report.errors=session.errors;report.httpErrors=session.httpErrors;report.status='passed';
 }catch(e){report.status='failed';report.failure=e.stack;await page.screenshot({path:path.join(out,'failure.png'),fullPage:true}).catch(()=>{});throw e}
 finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');await session.close()}
 console.log(JSON.stringify({status:report.status,crop:report.crop,fullPageCropReload:report.fullPageCropReload,visibleRealResponses:report.call?.visibleLabels.length,currency:report.currency}));
})().catch(e=>{console.error(e);process.exitCode=1});
