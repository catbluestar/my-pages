'use strict';
// Real-input product review of an unchanged, normally grown saved village.
// Only detached observation logs are installed in the page. No world state,
// inventory, residents, needs, money or clock is injected by the review.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),journey=require('../tests/helpers/player-journey.cjs');
const root=path.resolve('..'),out=process.env.NORMAL_PLAYER_OUTPUT||path.join(root,'market-life-review-v029/normal-player-life'),duration=Number(process.env.NORMAL_PLAYER_SECONDS||900)*1000;
fs.mkdirSync(out,{recursive:true});
const source=process.env.NORMAL_PLAYER_SAVE||path.join(root,'town-polish-review-v024/normal-four-forms/woodland-seed-12/normal-village-save.json'),raw=fs.readFileSync(source),data=JSON.parse(raw),backup=path.join(out,'original-normal-village-backup.json');
assert.equal(data.npcs.length,43);assert.equal(data.seed,12);fs.writeFileSync(backup,JSON.stringify({format:'GENESIS',version:1,data}));
const frozen=JSON.parse(fs.readFileSync(path.join(root,'GENESIS_MARKET_LIFE_FROZEN_SOURCE.json'))),sourceGuard=()=>{for(const[p,h]of Object.entries(frozen))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),h,p)};
const report={status:'running',worldSource:source,worldSourceSHA256:crypto.createHash('sha256').update(raw).digest('hex'),sourceSHA256:frozen,requestedWallSeconds:duration/1000,scope:'Actual43-person normallygrown seed12 world imported with real UI. Keyboard walking, gathering/mining/harvest, funded private supplies/public sales, goods/service purchases, rest/eating, ordinary1x clock and final named save/backup. Read-only route/state queries and detached successful buy/produce observation only; no gameplay data injections, jump or clock replacement. Automated real-input review, not a physical-phone or novice usability claim.',actions:[],samples:[],failures:[]};
(async()=>{
 sourceGuard();const session=await require('../tests/helpers/browser-session.cjs').open({seed:7}),{page}=session;page.on('dialog',d=>d.accept());
 const snapshot=()=>page.evaluate(()=>({minute:minutes(),stamp:stamp(),population:npcs.length,census:{...census},gold:player.gold,bag:{food:player.food,bread:player.bread,wood:player.wood,ore:player.ore,fiber:player.fiber},hunger:player.hunger,energy:player.energy,knowledge:player.knowledge,hoe:player.hoe,axe:player.axe,coat:player.coat,career:{...player.career},position:{x:player.x,y:player.y},room:room?.id||null,publicCash:playerCity().treasury,publicFood:playerCity().food,currency:GenesisCommerce.worldCash(snapshot()),valid:GenesisCivilization.validState(snapshot()),privateShops:Object.entries(shops).map(([id,s])=>({id,cash:s.cash,sales:s.sales,stock:{...s.stock},materials:{...s.materials}}))}));
 const log=async(kind,details={})=>{const row={wallSeconds:Math.round((Date.now()-report.startedAt)/1000),kind,...details,state:await snapshot()};assert.equal(row.state.currency,2010);assert(row.state.valid);report.actions.push(row)};
 const saveReport=()=>fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
 async function walkTo(goal){
  const route=await journey.route(page,goal);if(!route||route.keys.length>120)return false;
  await page.locator('#map').click();await journey.follow(page,route.keys);return JSON.stringify(await journey.point(page))===JSON.stringify({x:goal.x,y:goal.y});
 }
 const resourceGoal=kind=>page.evaluate(kind=>{
  const q=[{x:player.x,y:player.y,d:0}],seen=new Set([player.x+','+player.y]);
  for(let i=0;i<q.length&&i<4096;i++){
   const p=q[i],near=moves.map(([dx,dy])=>({x:p.x+dx,y:p.y+dy,t:at(p.x+dx,p.y+dy)}));
   if(near.some(r=>kind==='house'?r.t?.type==='house'||r.t?.type==='building-part'&&at(r.t.anchorX,r.t.anchorY)?.type==='house':kind==='farm'?r.t?.type==='farm'&&r.t.growth>=100:kind==='tree'?r.t?.type==='tree'&&r.t.stock>=1:r.t?.type==='rock'))return{x:p.x,y:p.y};
   if(p.d>=70)continue;for(const[dx,dy]of moves){const x=p.x+dx,y=p.y+dy,k=x+','+y;if(!seen.has(k)&&inside(x,y)&&walk(x,y)){seen.add(k);q.push({x,y,d:p.d+1})}}
  }return null;
 },kind);
 const shopOptions=()=>page.evaluate(()=>Object.entries(shops).filter(([id,s])=>(s.city||'capital')===cityAt(player.x,player.y)&&workingShopOwner(id)).map(([id,s])=>({id,type:s.type,entry:buildingAccess(s)?.entry,distance:Math.abs(s.x-player.x)+Math.abs(s.y-player.y),offers:Object.keys(localMaterialTargets[s.type]||{}).map(key=>shopSupplyQuote(id,key)),goods:def(id).goods.map((g,index)=>({key:g.key,index,price:itemPrice(id,g.key),stock:s.stock[g.key]||0})),cash:s.cash})).sort((a,b)=>a.distance-b.distance));
 async function visit(option,operation){
  if(!option.entry||!await walkTo(option.entry))return false;
  if(!await page.evaluate(id=>playerShopTarget()===id&&!!workingShopOwner(id),option.id))return false;
  await page.keyboard.press('e');await page.waitForFunction(()=>!transitioning);if(!await page.evaluate(id=>room?.id===id,option.id))return false;
  for(let i=0;i<5;i++)await journey.step(page,'w');assert(await page.evaluate(()=>atCounter()));await page.keyboard.press('e');
  if(await page.evaluate(()=>$('shop').open)){await operation();await page.locator('#shopClose').click()}
  for(let i=0;i<5;i++)await journey.step(page,'s');await page.keyboard.press('e');await page.waitForFunction(()=>!transitioning);assert.equal(await page.evaluate(()=>room),null);return true;
 }
 try{
  assert.equal(await page.evaluate(()=>GENESIS_VERSION),'0.29.0');await journey.pause(page);await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot2');await page.locator('#importSave').setInputFiles(backup);await page.waitForFunction(()=>$('saveStatus').textContent.startsWith('備份已匯入'));await page.locator('#load').click();await page.waitForFunction(()=>npcs.length===43&&$('saveStatus').textContent==='讀取成功');await page.getByRole('button',{name:'關閉存檔管理'}).click();await journey.pause(page);
  assert.deepEqual(await page.evaluate(()=>npcs.map(n=>n.id)),data.npcs.map(n=>n.id));assert.equal(await page.evaluate(()=>GenesisCommerce.worldCash(snapshot())),2010);
  await page.evaluate(()=>{
   window.normalLifeTrades=[];window.normalLifeMade=[];window.normalLifeOriginalBuy=buy;window.normalLifeOriginalProduce=produce;
   buy=function(n,id,key){const before={minute:minutes(),id,key,actor:n===player?'player':n.id,price:itemPrice(id,key),wallet:n===player?n.gold:n.money,stock:shops[id]?.stock[key]};const ok=normalLifeOriginalBuy(n,id,key);if(ok&&normalLifeTrades.length<6000)normalLifeTrades.push({...before,walletAfter:n===player?n.gold:n.money,stockAfter:shops[id].stock[key]});return ok};
   produce=function(id){const before={...shops[id]?.stock},materials={...shops[id]?.materials};normalLifeOriginalProduce(id);const made=Object.fromEntries(Object.entries(shops[id]?.stock||{}).filter(([k,q])=>q>(before[k]||0)).map(([k,q])=>[k,q-(before[k]||0)]));if(Object.keys(made).length&&normalLifeMade.length<6000)normalLifeMade.push({minute:minutes(),id,made,materialsBefore:materials,materialsAfter:{...shops[id].materials}})};
  });
  await page.locator('#mode').click();await page.waitForFunction(()=>mode==='player'&&!transitioning);await page.locator('[data-speed="1"]').click();await page.locator('#pause').click();await page.waitForFunction(()=>!paused);report.startedAt=Date.now();report.initial=await snapshot();let round=0,lastSample=-60;
  while(Date.now()-report.startedAt<duration){
   sourceGuard();round++;let state=await snapshot(),done=false;
   if(state.hunger>=50&&(state.bag.bread>0||state.bag.food>0)){
    const action=state.bag.bread>0?'eat':'meal';await page.locator('#tools [data-action="'+action+'"]').click();await log('eat',{action});done=true;
   }else if(state.energy<30){
    const home=await resourceGoal('house');if(home&&await walkTo(home)){await page.locator('#tools [data-action="rest"]').click();await log('rest-at-real-home');done=true}
   }else{
    const options=await shopOptions(),offerShop=options.find(s=>s.offers.some(q=>q.quantity>0));
    if(offerShop){
     done=await visit(offerShop,async()=>{for(const q of offerShop.offers)if(q.quantity>0){const b=page.locator('#shop [data-supply="'+q.key+'"]');if(await b.isEnabled()){const before=await snapshot();await b.click();await log('private-supply',{shop:offerShop.id,key:q.key,beforeGold:before.gold,message:await page.locator('#shopMessage').innerText()})}}});
    }else{
     const purchase=options.map(s=>({s,good:s.goods.find(g=>g.stock>0&&g.price<=state.gold&&(state.bag.food+state.bag.bread<2&&['food','bread'].includes(g.key)||!state.hoe&&g.key==='hoe'||!state.axe&&g.key==='axe'||state.gold>=20&&!state.coat&&g.key==='coat'||round%7===0&&['lesson','study'].includes(g.key)))})).find(p=>p.good);
     if(purchase)done=await visit(purchase.s,async()=>{const b=page.locator('#shopItems .shoprow button').nth(purchase.good.index);if(await b.isEnabled()){const before=await snapshot();await b.click();await log('buy',{shop:purchase.s.id,key:purchase.good.key,beforeGold:before.gold,message:await page.locator('#shopMessage').innerText()})}});
     if(!done){
      const pending=options.flatMap(s=>s.offers.filter(q=>q.need>0&&s.cash>=q.unitPrice).map(q=>({shop:s.id,key:q.key}))),desired=pending.find(p=>p.key==='food')?.key||pending[0]?.key||(['food','wood','ore'][round%3]);
      const resource=desired==='food'?'farm':desired==='ore'?'rock':'tree',goal=await resourceGoal(resource);
      if(goal&&await walkTo(goal)){const action=resource==='farm'?'harvest':resource==='rock'?'mine':'gather',before=await snapshot();for(let i=0;i<(action==='harvest'?2:4);i++)await page.locator('#tools [data-action="'+action+'"]').click();await log('work',{action,desired,beforeBag:before.bag});done=true}
     }
    }
    // Keep the existing public-market route distinct from private procurement.
    if(!done||round%9===0){state=await snapshot();const market=options.find(s=>s.type==='market');if(market&&state.publicCash>0&&state.bag.wood+state.bag.ore+state.bag.fiber>=8)done=await visit(market,async()=>{const b=page.getByRole('button',{name:'出售背包資源（城市公庫）'});if(await b.isEnabled()){const before=await snapshot();await b.click();await log('public-sale',{beforeGold:before.gold,message:await page.locator('#shopMessage').innerText()})}})||done}
   }
   if(!done){
    // Walk to an existing public place, rather than inventing a task or reward.
    const hub=await page.evaluate(()=>{const c=playerCity(),h=c.urbanPlan?.hubs?.find(h=>urbanHubOpen(h));return h?{x:h.x,y:h.y}:null});if(hub&&await walkTo(hub)){await page.locator('#tab-life').click();const talk=page.locator('#talkResident');if(await talk.isEnabled()){await talk.click();await log('talk-existing-resident')};await page.locator('#map').click()}
    await page.waitForTimeout(1000);
   }
   const elapsed=(Date.now()-report.startedAt)/1000;if(elapsed-lastSample>=60){lastSample=elapsed;const state=await snapshot();assert.equal(state.currency,2010);assert(state.valid);report.samples.push({wallSeconds:Math.round(elapsed),...state});report.rounds=round;report.actualWallSeconds=Math.round(elapsed);saveReport();console.log(JSON.stringify({seconds:report.actualWallSeconds,rounds:round,actions:report.actions.length,population:state.population,gold:state.gold,gameMinute:state.minute,currency:state.currency}),null,0);await page.locator('#map').screenshot({path:path.join(out,'normal-world-'+Math.round(elapsed)+'s.png')})}
  }
  report.actualWallSeconds=Math.round((Date.now()-report.startedAt)/1000);await journey.pause(page);report.final=await snapshot();report.trades=await page.evaluate(()=>normalLifeTrades);report.manufacturing=await page.evaluate(()=>normalLifeMade);report.npcMarketMeals=report.trades.filter(t=>t.actor!=='player'&&t.key==='food');assert(report.npcMarketMeals.length>0,'normal residents actually purchase and consume market food');assert(report.actions.some(a=>a.kind==='work'));assert(report.actions.some(a=>a.kind==='buy'));assert(report.final.currency===2010&&report.final.valid);assert(report.final.minute>report.initial.minute);
  await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot2');await page.locator('#saveName').fill('正常村莊持續生活驗收');await page.locator('#save').click();await page.waitForFunction(()=>$('saveStatus').textContent.startsWith('儲存成功'));const downloadPromise=page.waitForEvent('download');await page.locator('#exportSave').click();await(await downloadPromise).saveAs(path.join(out,'after-normal-play-backup.json'));await page.getByRole('button',{name:'關閉存檔管理'}).click();const saved=await page.evaluate(()=>JSON.stringify({player,ids:npcs.map(n=>n.id),cash:GenesisCommerce.worldCash(snapshot()),minute:minutes()}));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>assets.audit().loading===0&&assets.audit().waiting===0&&npcs.length>0);await journey.pause(page);await page.locator('#openSaves').click();await page.locator('#saveSlot').selectOption('slot2');await page.locator('#load').click();await page.waitForFunction(()=>$('saveStatus').textContent==='讀取成功');await page.getByRole('button',{name:'關閉存檔管理'}).click();assert.equal(await page.evaluate(()=>JSON.stringify({player,ids:npcs.map(n=>n.id),cash:GenesisCommerce.worldCash(snapshot()),minute:minutes()})),saved);report.fullPageNamedReload=true;
  assert.deepEqual(session.errors,[]);assert.deepEqual(session.httpErrors,[]);sourceGuard();report.status='passed';report.qualifiesFor15MinuteReview=duration>=900000&&report.actualWallSeconds>=900;report.errors=session.errors;report.httpErrors=session.httpErrors;console.log(JSON.stringify({status:report.status,seconds:report.actualWallSeconds,actions:report.actions.length,npcMarketMeals:report.npcMarketMeals.length,fullPageNamedReload:true}));
 }catch(error){report.status='failed';report.failures.push({message:error.message,stack:error.stack});throw error}
 finally{saveReport();await session.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
