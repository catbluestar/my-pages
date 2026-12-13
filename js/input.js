(function(root){
'use strict';
const directions={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right'};
const physicalKeys={KeyW:'w',KeyA:'a',KeyS:'s',KeyD:'d',KeyE:'e'};
function key(event){return physicalKeys[event.code]||String(event.key||'').toLowerCase()}
function create(interval=180){const held=new Map();let last=-Infinity;return {
 press(key,now,direction){key=key.toLowerCase();direction=direction||directions[key];if(!['up','down','left','right'].includes(direction))return null;if(held.has(key))return null;held.set(key,direction);last=now;return direction},
 release(key){held.delete(key.toLowerCase())},
 next(now,enabled,preserve=false,delay=interval){if(!enabled){if(!preserve)this.clear();return null}if(!held.size||now-last<delay)return null;last=now;return [...held.values()].at(-1)},
 clear(){held.clear();last=-Infinity}
};}
root.GenesisInput={create,key};
})(typeof window==='undefined'?globalThis:window);

// Runtime adapter: extracted without changing function bodies or shared state.
function moveBuildingTool(x,y) {
  if(!moveSelection){
    const tile=at(x,y);
    if(tile.type==='building-part'){x=tile.anchorX;y=tile.anchorY;}
    if(!inside(x,y))return;
    const type=at(x,y).type;
    if(!['house','farm','pasture','warehouse','hall'].includes(type)&&!isShop(type)){
      $('hint').textContent='請先點選要搬遷的住宅、農田或設施。';
      return;
    }
    moveSelection={x,y};
    $('hint').textContent='已選定。請點同城空地的左下角，或再點原位置取消。';
    return;
  }
  if(sameHome(moveSelection,{x,y})){moveSelection=null;controls();return;}
  if(!relocateBuilding(moveSelection,x,y)){
    $('hint').textContent='無法搬到此處。請選同城且空間足夠的空地。';
    return;
  }
  moveSelection=null;
  $('hint').textContent='搬遷完成。可繼續選擇其他住宅、農田或設施。';
}

function redistributeShops(){if(mode!=='god'||jumping||transitioning||room)return;let ids=Object.keys(shops),done=[],moved=0,remaining=0;const conflict=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<(a.type===b.type?10:5);for(const id of ids){let sh=shops[id];if(done.some(other=>conflict(sh,shops[other]))){let old={x:sh.x,y:sh.y};const p=construct(sh.type,0);if(p){Object.assign(at(old.x,old.y),{type:'grass',growth:0,level:1});sh.x=p.x;sh.y=p.y;invalidate();moved++}else remaining++}done.push(id)}branchListSignature='';$('redistributeInfo').textContent='已搬遷 '+moved+' 間'+(remaining?'；尚有 '+remaining+' 間待安排，請開拓區域後再操作。':'；間距符合新規則。');if(moved)note('城市重新規劃：'+moved+' 間設施遷址，原有店主與庫存保留');commercePanel();return {moved,remaining}}

function controls(){$('mode').textContent=mode==='god'?'降臨世界':'返回上帝模式';$('tools').replaceChildren();const options=mode==='god'?[['inspect','觀察'],['relocate','搬遷'],['grass','草地'],['water','河道／護城河'],['lake','湖泊'],['island','島嶼'],['sand','沙灘'],['tree','森林'],['farm','農田'],['pasture','牧場 4×4'],['warehouse','倉庫 2×2'],['house','住宅 1×1'],['house2','住宅 2×2'],['house3','住宅 3×3'],['road','道路／橋'],['fence','圍欄'],['wall','城市圍牆'],['lamp','路燈'],['rock','礦石區'],['npc','新增居民'],['food','投放糧食']]:animalActive()?[['up','↑'],['left','←'],['down','↓'],['right','→'],['interact','E 叼起／放下'],['quack','嘎！叫喚'],['sprint','短跑'],['returnItem','歸還麵包']]:room?[['up','↑'],['left','←'],['down','↓'],['right','→'],['interact','E 交易 / 互動'],['leave','門口離開'],['eat','吃麵包'],['meal','吃糧食']]:[['up','↑'],['left','←'],['down','↓'],['right','→'],['plant','種植'],['harvest','採收'],['feedAnimals','餵養牲畜'],['collectAnimals','收取畜產'],['gather','採集'],['mine','採礦'],['interact','互動'],['trade','出售糧食'],['eat','吃麵包'],['meal','吃糧食'],['rest','休息']];for(const [id,label] of options){let b=document.createElement('button');b.textContent=label;setArtIcon(b,({house:'housing',house2:'housing',house3:'housing',road:'logistics',tree:'gather',npc:'people',lamp:'weather',grass:'weather',water:'weather',rock:'mine',food:'eat',relocate:'relocate',interact:'talk',meal:'eat',harvest:'harvest',gather:'gather',mine:'mine',trade:'trade',rest:'rest',plant:'plant',inspect:'inspect'})[id]||id);if(mode==='god'){b.classList.toggle('active',id===tool);b.setAttribute('aria-pressed',String(id===tool))}b.dataset.action=id;wireMovementButton(b,id);b.onclick=event=>{if(mode==='player'){if(!movementClickHandled(b,event))act(id)}else{tool=id;moveSelection=null;zoneBrush='';$('zonePaint').value='';controls()}};$('tools').append(b)}addAgricultureControls();if(mode==='god'){addWeatherControls();$('hint').textContent=tool==='relocate'?'點選住宅、農田或設施，再點同城空地搬遷。':'道路跨河會成為橋。住宅從左下角放置，居民新建住宅會預留升級空間。'}}

function act(a){if(jumping||transitioning||$('shop').open||$('saveManager').open)return;if(animalActive()){animalAct(a);return;}if(room){actInterior(a);return}if(['feedAnimals','collectAnimals','cullAnimal'].includes(a)){playerPastureAction(({feedAnimals:'feed',collectAnimals:'collect',cullAnimal:'cull'})[a]);return}let dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};if(dirs[a]){let [dx,dy]=dirs[a];ensureExplorable(player.x+dx,player.y+dy);motion.face(player,a,performance.now());if(walk(player.x+dx,player.y+dy)){player.x+=dx;player.y+=dy;playerFeedback.until=0;sound.effect('step',performance.now())}else playerMessage('前方是'+(at(player.x+dx,player.y+dy)?.urbanObstacle?'公共設施':({'water':'水面，請尋找橋梁','tree':'樹木','rock':'岩石','house':'住宅','building-part':'建築','wall':'城牆','fence':'圍欄'})[at(player.x+dx,player.y+dy)?.type]||'障礙')+'，請換方向或繞行。');renderPlayerExperienceUI();return}let near=nearPlayerTiles();if(a==='plant'){let t=at(player.x,player.y);if(t.type==='grass'&&!t.streetLamp&&!housingReservation(player.x,player.y)){releaseUrbanTile(t);Object.assign(t,{type:'farm',growth:0,cropId:player.cropChoice,cropLocked:true,city:cityAt(player.x,player.y)});invalidate();art.trigger(player,'farm',{x:player.x,y:player.y})}}
if(a==='harvest'){let f=near.find(o=>o.t.type==='farm'&&o.t.growth>=100);if(f&&player.energy>=2){const result=harvestField(f.t,(player.hoe?6:4)+careerRank('farming'),player);player.energy-=2;art.trigger(player,'farm',f);gainCareer('farming');note('玩家採收'+GenesisAgriculture.crop(result.id).name+'，取得'+(result.feed?result.feed+'飼料':result.food+'糧食'))}}
if(a==='gather'){let t=near.find(o=>o.t.type==='tree'&&o.t.stock>=1);if(t&&player.energy>=2){const {quantity:qty}=cutTreeAt(t,player.axe?2:1,player);player.wood+=qty;player.fiber++;gainCareer('gathering');player.energy-=2;art.trigger(player,'chop',t);note('玩家採集木材與纖維')}}
if(a==='mine'){let t=near.find(o=>o.t.type==='rock');if(t&&player.energy>=2){player.ore=(player.ore||0)+(careerRank('mining')>=2?2:1);gainCareer('mining');player.energy-=2;art.trigger(player,'mine',t);note('玩家開採礦石')}}
if(a==='eat'&&player.bread>0){player.bread--;player.hunger=Math.max(0,player.hunger-45);art.trigger(player,'eat')}if(a==='meal'&&player.food>0){player.food--;player.hunger=Math.max(0,player.hunger-30);art.trigger(player,'eat')}if(a==='rest'){if(nearHouse(near)){player.energy=100;art.trigger(player,'rest')}else note('請在住宅旁休息，或前往旅館')}
if(a==='trade'){if(shops.market&&!ofType('market').some(id=>adjacent(player,shops[id])&&shopOpen(id))){note('請前往營業中的市集出售資源');return}sellResources()}
if(a==='interact'){const id=playerShopTarget();if(id){enterShop(id);return}if(nearbyWarehouse()){logisticsMessage='倉庫已開放現場交易，請在經濟面板選物資與數量。';$('tab-economy').click?.();renderFreight();return}if(nearbyPasture()){playerPastureAction('collect');return}let n=npcs.find(n=>!indoorNPC(n)&&adjacent(player,n));if(n){talkToResident(n)}else if(nearHouse(near))act('rest');else if(shopDoorHint()){playerMessage(shopDoorHint())}else act('harvest')}}

function nearHouse(tiles){return tiles.some(({t})=>t.type==='house'||t.type==='building-part'&&inside(t.anchorX,t.anchorY)&&at(t.anchorX,t.anchorY).type==='house')}
function sellResources(){if(animalActive())return false;return withCity(playerCity().id,()=>{let total=0;for(const k of ['food','wood','fiber','ore','feed']){let p=k==='food'?price:k==='feed'?1:k==='wood'?2:3,q=Math.min(Math.floor(player[k]||0),Math.floor(treasury/p));if(q>0){player[k]-=q;stock(k,q);treasury-=q*p;player.gold+=q*p;total+=q*p}}note(total?'玩家出售資源，收入 '+total+' G':'無可出售資源或公庫資金不足')})}

function playerInputEnabled(){return (!animalActive()||!paused)&&mode==='player'&&!document.hidden&&!jumping&&!transitioning&&!$('shop').open&&!$('saveManager').open&&!document.activeElement?.isContentEditable&&!['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)}

let playerFeedback={text:'',until:0,entity:null};
function gameplayTextFocused(){return !!document.activeElement?.isContentEditable||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName)}
function preservePlayerInput(){return transitioning&&(mode==='player'||worldTransition?.kind==='descent')&&!document.hidden&&!jumping&&!gameplayTextFocused()&&!$('shop').open&&!$('saveManager').open}
function playerMessage(text){playerFeedback={text,until:performance.now()+2600,entity:player};renderPlayerExperienceUI()}
function wireMovementButton(button,direction){
 if(!['up','down','left','right'].includes(direction))return;
 button.classList.add('movement-button');button.setAttribute('aria-label',({up:'向上移動',down:'向下移動',left:'向左移動',right:'向右移動'})[direction]);
 let pointer=null;
 button.addEventListener('pointerdown',event=>{
  if(!event.isPrimary||event.button!==0||mode!=='player'||transitioning||jumping||$('shop').open||$('saveManager').open)return;
  event.preventDefault();canvas.focus({preventScroll:true});pointer='pointer:'+event.pointerId;button.movementPointerClick=true;
  try{button.setPointerCapture(event.pointerId)}catch{}
  const action=playerInput.press(pointer,performance.now(),direction);if(action)act(action);
 });
 const release=()=>{if(pointer)playerInput.release(pointer);pointer=null};
 for(const event of ['pointerup','pointercancel','lostpointercapture','pointerleave'])button.addEventListener(event,release);
}
function movementClickHandled(button,event){const handled=button.movementPointerClick&&event?.detail!==0;button.movementPointerClick=false;return handled}
function setupPlayerExperienceUI(){
 canvas.setAttribute('aria-describedby','playerControlHint');
 const panel=document.createElement('section');panel.id='playerControlPanel';panel.className='player-controls';
 panel.innerHTML='<div class="player-controls-heading"><strong id="playerModeStatus"></strong><span id="playerControlPosition"></span><button id="resumePlayerControls" type="button">返回鍵盤操作</button></div><p id="playerControlHint" role="status" aria-live="polite"></p>';
 $('hint').before?.(panel);
 $('resumePlayerControls').onclick=()=>{playerInput.clear();canvas.focus({preventScroll:true});renderPlayerExperienceUI()};
 document.addEventListener?.('focusin',()=>{if(gameplayTextFocused())playerInput.clear();renderPlayerExperienceUI()});
 renderPlayerExperienceUI();
}
function renderPlayerExperienceUI(){
 if(!player||!cities?.capital)return;
 const active=mode==='player',field=gameplayTextFocused();
 const set=(id,text)=>{const element=$(id);if(element.textContent!==text)element.textContent=text};
 set('playerModeStatus',active?(room?'降臨 · '+def(room.id).name:'降臨 · '+(cities[cityAt(player.x,player.y)]?.name||'世界')):'上帝模式 · 觀察與建設');
 set('playerControlPosition',active?'位置 '+(room?room.x:player.x)+', '+(room?room.y:player.y)+(paused?' · 世界已暫停':''):'');
 $('resumePlayerControls').hidden=!active||transitioning;
 let text=active?(room?'WASD／方向鍵或按住下方箭頭移動；到櫃台按 E 交易，到出口按 E 離開。':'WASD／方向鍵或按住下方箭頭移動；E 互動。鏡頭會跟隨你的角色。'):'按「降臨世界」進入居民生活；方向鍵可移動上帝視角。';
 if(worldTransition?.kind==='ascent')text='正在返回上帝視角；Esc／空白鍵可略過過場。';
 else if(transitioning)text='正在切換視角；按住的方向會在完成後接續，放開即可取消移動。';
 else if(active&&($('shop').open||$('saveManager').open))text='關閉目前視窗後，即可繼續行走。';
 else if(active&&field)text='正在操作輸入欄位；點「返回鍵盤操作」或地圖，繼續控制角色。';
 else if(playerFeedback.entity===player&&performance.now()<playerFeedback.until)text=playerFeedback.text;
 else if(active&&paused)text+=' 世界暫停時，你仍可行走與互動。';
 set('playerControlHint',text);
 renderVillageGuide();renderAnimalUI();
}

function setupGameControls(){
ctx.imageSmoothingEnabled=false;
setupMapSurface();
setupPlayerExperienceUI();
$('reset').textContent='建立隨機新世界';
$('redistribute').onclick=()=>{if(mode!=='god'||jumping)return;if(confirm('重新分散密集的既有商鋪？店主、商品與資金不變。'))redistributeShops()};
$('branchSelect').onchange=()=>{branchKey=$('branchSelect').value;commercePanel()};
$('locateBranch').onclick=()=>{let sh=shops[branchKey];if(sh&&mode==='god'&&!jumping){cam.x=sh.x+.5;cam.y=sh.y+.5;cam.z=Math.max(1,cam.z)}};
{let op=document.createElement('option');op.value='';op.textContent='停止繪製';$('zonePaint').append(op)}
$('citySelect').onchange=()=>{selectedCity=$('citySelect').value};
$('cityLocate').onclick=()=>{const c=cities[selectedCity];if(c&&mode==='god'){cam.x=c.x;cam.y=c.y;cam.z=1}};
$('foundCity').onclick=()=>{if(mode==='god'&&!simulationBusy&&!jumping)foundCity()};
$('festival').onclick=()=>{if(mode==='god'&&!simulationBusy&&!jumping)$('civilizationMessage').textContent=festival()?'節慶已舉辦':'公庫不足 20 G'};
$('tradeOrder').onclick=()=>{if(mode==='god'&&!simulationBusy&&!jumping)$('civilizationMessage').textContent=orderTrade(selectedCity,$('tradeGood').value)?'採購已發出，請等待商隊到貨':'沒有可供貨且道路連通的城市，或公庫不足'};
$('researchSelect').onchange=()=>{const target=$('researchSelect').value,c=cities[selectedCity],d=GenesisCivilization.technologies[target];if(mode==='god'&&!simulationBusy&&!jumping&&d&&!c.research.unlocked.includes(target)&&d.requires.every(k=>c.research.unlocked.includes(k)))c.research.target=target};
for(const [id,z] of Object.entries(GenesisCity.zones)){let op=document.createElement('option');op.value=id;op.textContent=z.name;$('zonePaint').append(op)}
$('zoneView').onclick=()=>{zoneOverlay=!zoneOverlay;$('zoneView').textContent=zoneOverlay?'隱藏分區':'顯示分區'};
$('zonePaint').onchange=()=>{zoneBrush=$('zonePaint').value;zoneOverlay=true};
$('taxPolicy').onchange=()=>{if(mode==='god'&&!simulationBusy&&!jumping){GenesisCivic.ensure(cities[selectedCity]).mode='manual';cities[selectedCity].policy.tax=$('taxPolicy').value;if(selectedCity==='capital')policy=cities.capital.policy}};
$('servicePolicy').onchange=()=>{if(mode==='god'&&!simulationBusy&&!jumping){GenesisCivic.ensure(cities[selectedCity]).mode='manual';cities[selectedCity].policy.services=$('servicePolicy').value;if(selectedCity==='capital')policy=cities.capital.policy}};
$('shopClose').onclick=()=>$('shop').close();
$('shop').addEventListener('close',()=>{openShop=null;shopSignature='';canvas.focus()});
canvas.addEventListener('pointerdown',event=>{
  if(!event.isPrimary)return;
  if(mode==='player'){playerInput.clear();canvas.focus({preventScroll:true})}
  suppressMapClick=false;
  if(!jumping||event.button!==0||jumpPan)return;
  const bounds=canvas.getBoundingClientRect();
  jumpPan={id:event.pointerId,x:event.clientX,y:event.clientY,camX:cam.x,camY:cam.y,
    scaleX:40/(cam.z*bounds.width),scaleY:24/(cam.z*bounds.height)};
  suppressMapClick=true;
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove',event=>{
  if(!jumping||jumpPan?.id!==event.pointerId)return;
  ensureExplorable(jumpPan.camX-(event.clientX-jumpPan.x)*jumpPan.scaleX+20/cam.z,jumpPan.camY-(event.clientY-jumpPan.y)*jumpPan.scaleY+12/cam.z);
  cam.x=clamp(jumpPan.camX-(event.clientX-jumpPan.x)*jumpPan.scaleX,0,W);
  cam.y=clamp(jumpPan.camY-(event.clientY-jumpPan.y)*jumpPan.scaleY,0,H);
});
canvas.addEventListener('lostpointercapture',event=>{
  if(jumpPan?.id===event.pointerId)jumpPan=null;
});
canvas.onclick=e=>{if(suppressMapClick)return;let r=canvas.getBoundingClientRect(),v=getView(),x=Math.floor(v.x+(e.clientX-r.left)/r.width*40/cam.z),y=Math.floor(v.y+(e.clientY-r.top)/r.height*24/cam.z);if(jumping||transitioning||simulationBusy&&tool!=='inspect'||!inside(x,y)||mode!=='god')return;if(zoneBrush){if(!housingReservation(x,y)||['auto','residential'].includes(zoneBrush))at(x,y).zone=zoneBrush;return}if(tool==='inspect'){selected=npcs.find(n=>!indoorNPC(n)&&n.x===x&&n.y===y)||null;$('inspect').textContent=selected?'':'此處沒有居民'}else if(tool==='npc')withCity(cityAt(x,y),()=>spawn(x,y));else if(tool==='food'){withCity(cityAt(x,y),()=>food+=20);note('玩家投入糧食')}else if(tool==='relocate')moveBuildingTool(x,y);else if(terrainBrushTools.has(tool)){if(beginTerrainStroke(x,y))finishTerrainStroke()}else{const before=worldRevision;editMapTile(x,y,tool);if(worldRevision!==before)sound.effect('build',performance.now())}};
$('zoomIn').onclick=()=>cam.z=clamp(cam.z*1.3,.15,3);
$('zoomOut').onclick=()=>cam.z=clamp(cam.z/1.3,.15,3);
$('overview').onclick=()=>{const zoom=Math.min(40/W,24/H);if(GenesisStream.is(world))cam.z=Math.max(.15,zoom);else cam={x:W/2,y:H/2,z:zoom}};
$('expand').onclick=()=>{if(mode==='god'&&!simulationBusy&&!jumping&&!transitioning)expandWorld()};
window.addEventListener('keydown',e=>{if(mode!=='god'||transitioning||$('saveManager').open||e.defaultPrevented||gameplayTextFocused()||e.ctrlKey||e.metaKey||e.altKey)return;let d={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];if(d){e.preventDefault();ensureExplorable(cam.x+d[0]+20/cam.z,cam.y+d[1]+12/cam.z);cam.x=clamp(cam.x+d[0],0,W);cam.y=clamp(cam.y+d[1],0,H)}else if(['w','a','s','d'].includes(GenesisInput.key(e)))playerMessage('目前是上帝模式；按「降臨世界」後，WASD 才會控制角色。')});
$('mode').onclick=()=>{if(simulationBusy)playerMessage('城市正在完成當刻結算，請稍候再切換視角。');else{const form=$('descentForm')?.value||'human';if(mode==='god'&&form!==(animalActive()?'duck':'human')&&!animalFormChange(form)){$('descentForm').value=animalActive()?'duck':'human';return}toggleWorldMode()}};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'繼續':'暫停'};
document.querySelectorAll('[data-speed]').forEach(b=>b.onclick=()=>{speed=+b.dataset.speed;document.querySelectorAll('[data-speed]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))})});
window.addEventListener('keydown',e=>{if(worldTransition&&['Escape',' '].includes(e.key)&&!gameplayTextFocused()){e.preventDefault();skipWorldTransition();return}if((!playerInputEnabled()&&!preservePlayerInput())||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;const key=GenesisInput.key(e);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(key)){e.preventDefault();const action=playerInput.press(key,performance.now());if(action&&playerInputEnabled())act(action)}else if(animalActive()&&[' ','shift'].includes(key)&&!e.repeat&&playerInputEnabled()){e.preventDefault();act(key===' '?'quack':'sprint')}else if(key==='e'&&!e.repeat&&playerInputEnabled()){e.preventDefault();act('interact')}});
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)playerInput.clear()});
window.addEventListener('keyup',e=>playerInput.release(GenesisInput.key(e)));
window.addEventListener('blur',()=>playerInput.clear());
$('simulationQuality').onchange=()=>{simulationMode=$('simulationQuality').value==='full'?'full':'auto';travelIntents=new WeakMap()};
setupPlayerLife();
$('locateResident').onclick=()=>{if(mode!=='god'||simulationBusy||jumping||transitioning)return;const resident=npcIndex.get(Number($('residentSelect').value));if(!resident)return;selected=resident;tool='inspect';zoneBrush='';moveSelection=null;$('zonePaint').value='';controls();locateObservedCitizen('resident');refresh()};
$('save').onclick=()=>saveCurrent();
$('exportSave').onclick=async()=>{await waitForSimulation();try{const blob=new Blob([JSON.stringify({format:'GENESIS',version:1,exportedAt:new Date().toISOString(),data:createSaveSnapshot()})],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='genesis-day-'+day()+'-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('saveStatus').textContent='已匯出目前世界備份'}catch(e){$('saveStatus').textContent='備份失敗：'+e.message}};
$('importSave').onchange=async e=>{const file=e.target.files[0];if(!file||saving||jumping)return;try{if($('saveSlot').value===GenesisStorage.recoveryId)throw Error('保護備份不能覆寫，請選擇其他欄位匯入');if(file.size>50*1024*1024)throw Error('備份超過 50 MB');const backup=JSON.parse(await file.text()),d=backup.data;if(!GenesisCivilization.validState(d||{})||backup.format!=='GENESIS'||backup.version!==1||!d||!Number.isInteger(d.W)||!Number.isInteger(d.H)||d.W<1||d.H<1||!validWorldShape(d)||!Array.isArray(d.npcs)||!d.player||!d.shops||!['time','food','wood','ore','fiber','treasury','nextId','seed'].every(k=>Number.isFinite(d[k])&&d[k]>=0)||!Array.isArray(d.logs)||!Number.isInteger(d.player.x)||!Number.isInteger(d.player.y)||GenesisStream.view(d).some(t=>!t||!['grass','water','sand','road','bridge','farm','pasture','warehouse','tree','house','rock','fence','wall','hall','building-part',...Object.keys(shopDefs)].includes(t.type))||d.npcs.some(n=>!n||!Number.isFinite(n.id)||!Array.isArray(n.parents)||!['hunger','energy','money','health','age','learn'].every(k=>Number.isFinite(n[k]))||!Number.isInteger(n.x)||!Number.isInteger(n.y)||n.x<0||n.y<0||n.x>=d.W||n.y>=d.H)||Object.values(d.shops).some(sh=>!sh||!shopDefs[sh.type]||!Number.isFinite(sh.cash)||!sh.stock||Object.values(sh.stock).some(v=>!Number.isFinite(v)||v<0)))throw Error('備份格式或資料不符');if(!confirm('將備份匯入目前選擇的存檔欄位？'))return;if($('saveSlot').value==='auto'){await saveStore.saveAuto(file.name,d,true);lastAutoGeneration=-1}else await saveStore.save($('saveSlot').value,file.name,d);await refreshSlots();$('saveStatus').textContent='備份已匯入，按讀取開啟'}catch(err){$('saveStatus').textContent='匯入失敗：'+err.message}finally{e.target.value=''}};
$('saveSlot').onchange = async () => {
  renderSaveSafety();
  const request = ++slotNameRequest;
  const name = $('saveName');
  name.value = '';
  try {
    const record = await saveStore.load($('saveSlot').value);
    if (request === slotNameRequest && !name.value) name.value = record?.name || '';
  } catch (error) {
    if (request === slotNameRequest) $('saveStatus').textContent = error.message;
  }
};
refreshSlots();
$('load').onclick=async()=>{if(transitioning||jumping||saving||simulationBusy)return;try{const record=await saveStore.load($('saveSlot').value);applySavedRecord(record);offerOffline(record)}catch(e){$('saveStatus').textContent='讀取失敗：'+e.message;note('沒有可用存檔')}};
$('reset').onclick=()=>{if(saving){$('saveStatus').textContent='正在儲存，完成後才能建立新世界。';return}if(transitioning||jumping||simulationBusy)return;if(confirm('建立新世界？目前未儲存的進度將消失。'))init()};
$('jump').onclick=()=>{if(mode!=='god'){$('jumpNotice').textContent='請先返回上帝模式再跳越';return}let n=Number($('jumpDays').value);if(!Number.isInteger(n)||n<1||n>90){$('jumpNotice').textContent='請輸入 1–90 的整數天數';return}jumpDays(n).catch(e=>{$('jumpNotice').textContent='模擬中斷：'+e.message})};
$('cancelJump').onclick=()=>{cancelJump=true};
setupTerrainBrushUI();
}


function validWorldShape(data){
 if(!data||!Array.isArray(data.world))return false;
 if(data.streamWorld){try{return !!GenesisStream.view(data)}catch(e){return false}}
 return data.world.length===(data.W||40)*(data.H||24);
}

function applySavedRecord(record){let d=record?.data;if(!d||!validWorldShape(d)||!GenesisCivilization.validState(d))throw Error();art.reset();simulationMode=d.simulationMode==='auto'?'auto':'full';worldIndexDirty=true;worldRevision++;nearestShopLists.clear();playerInput.clear();minutePart=Number.isInteger(d.minutePart)&&d.minutePart>=0&&d.minutePart<10?d.minutePart:0;terrainVersion=d.terrainVersion||1;policy={tax:'normal',services:'normal',...d.policy};budgetReport=d.budgetReport||{tax:0,spent:0};travelIntents=new WeakMap();clockScheduler.reset();motion.reset();indoorMotion.reset();W=d.W||40;H=d.H||24;seed=d.seed||1;nextShop=d.nextShop||1;cam=d.cam||{x:20,y:12,z:1};godCamera=null;moveSelection=null;shopSiteFailures.clear();invalidate();({world,npcs,player,food,wood,time,price,logs,weather,ore,shops,fiber,treasury,nextId}=d);if(d.streamWorld){world=GenesisStream.view(d);cam.z=Math.max(.15,cam.z)}clearRoom();if(mode==='player'){godCamera={...cam};cam={x:player.x+.5,y:player.y+.5,z:playerViewZoom()}}if(!d.bridgeVersion)for(const [i,tile]of world.entries()){if(tile.type==='road'){const generated=generateTile(i%W,Math.floor(i/W));if(generated.type==='bridge')Object.assign(world[i],{type:'bridge',bridgeAxis:generated.bridgeAxis})}}chunkWorld.rebuild(world,W,H);cities=d.cities||{capital:GenesisCivilization.city('capital','翠河城',24,12)};territoryOwner=null;villageProfiles.clear();if(!d.cities)GenesisCivic.ensure(cities.capital).mode='manual';weatherOverride=d.weatherOverride&&Object.hasOwn(weatherNames,d.weatherOverride.type)&&Number.isSafeInteger(d.weatherOverride.until)?d.weatherOverride:null;updateWeather();activeCity='capital';selectedCity=cities[d.selectedCity]?d.selectedCity:'capital';nextCity=d.nextCity||1;caravans=d.caravans||[];lastFounded=d.lastFounded??time;for(const n of npcs)n.city=d.cities?(n.city||'capital'):'capital';for(const sh of Object.values(shops))sh.city=d.cities?(sh.city||'capital'):'capital';syncCity();npcIndex.clear();for(const n of npcs)npcIndex.set(n.id,n);census=d.census||{births:0,arrivals:0,departures:0,retired:0,treatments:0,lessons:0};lastExpansion=d.lastExpansion??-144;branchListSignature='';branchKey='';player.health??=100;player.ore??=0;for(const n of npcs){GenesisVillage.ensure(n,seed);n.ageTick??=time;n.lifespan??=78+n.id%13;n.friend??=null;n.affinity??=0;n.lastLesson??=-144;n.lastCare??=-144;if(n.age>=65&&n.job!=='退休居民')retire(n)}for(const id of Object.keys(shops))shops[id].type=shops[id].type||id;selected=null;$('inspect').textContent='點擊居民查看狀態';syncCity();initializeAgriculture(false);initializeLogistics();initializeCommerce();initializeLife();initializeGovernance(false);initializeWorldEvents(d.worldEvents,false);initializeGrowthPlanning(true);initializeForestry(d.forestry);initializeUrbanTowns(true);initializeChronicle(d.chronicle,true);resetTerrainHistory();resetAnimalRuntime();resetSaveContext();controls();$('saveName').value=record.name;$('saveStatus').textContent='讀取成功';note('讀取成功')}


let simulationLockedControls=[];
function setSimulationLock(locked){
 if(locked){simulationLockedControls=[...document.querySelectorAll('#reset,#load,#expand,#foundCity,#mode,#jump,#offlineEnabled,#resumeOffline,#skipOffline,#triggerWorldEvent,#stopWorldEvent,#autoWorldEvents,#eventResponse,#terrainSize,#terrainShape,#terrainUndo,#terrainRedo,#paintResidential,#paintCommercial,#paintIndustry')].map(element=>({element,disabled:element.disabled}));for(const item of simulationLockedControls)item.element.disabled=true}
 else{for(const item of simulationLockedControls)item.element.disabled=item.disabled;simulationLockedControls=[]}
}

const terrainBrushTools=new Set(['grass','sand','water','tree','rock','road','lake','island']);
const terrainEditor={size:1,shape:'circle',hover:null,stroke:null,pan:null,space:false,history:[],redo:[],world:null,occupied:null,occupiedAt:-Infinity};
function resetTerrainHistory(){terrainEditor.history=[];terrainEditor.redo=[];terrainEditor.stroke=null;terrainEditor.hover=null;terrainEditor.world=null;terrainEditor.occupied=null}
function terrainBrushActive(){return mode==='god'&&!room&&!jumping&&!transitioning&&!simulationBusy&&!$('saveManager').open&&!$('shop').open&&(!!zoneBrush||terrainBrushTools.has(tool))}
function terrainPointer(event){const r=canvas.getBoundingClientRect(),v=getView();return {x:Math.floor(v.x+(event.clientX-r.left)/r.width*40/cam.z),y:Math.floor(v.y+(event.clientY-r.top)/r.height*24/cam.z)}}
function terrainOccupied(){const now=performance.now();if(!terrainEditor.occupied||now-terrainEditor.occupiedAt>150){terrainEditor.occupied=occupiedCells();terrainEditor.occupiedAt=now}return terrainEditor.occupied}
function terrainBrushCells(x,y){
 const r=(terrainEditor.size-1)/2,cells=[];
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
  const distance=Math.hypot(dx,dy);if(terrainEditor.shape==='circle'&&distance>r+.3)continue;
  let type=tool;if(type==='lake')type=r&&distance>r-.8?'sand':'water';if(type==='island')type=r&&distance>r-.8?'sand':'grass';
  cells.push({x:x+dx,y:y+dy,type});
 }
 return cells;
}
function terrainCellAllowed(p,occupied=terrainOccupied()){
 if(!inside(p.x,p.y))return false;const tile=at(p.x,p.y);
 if(zoneBrush)return !housingReservation(p.x,p.y)||['auto','residential'].includes(zoneBrush);
 if(occupied.has(p.y*W+p.x)||['house','hall','pasture','warehouse','building-part','fence','wall'].includes(tile.type)||isShop(tile.type))return false;
 if(housingReservation(p.x,p.y))return false;
 const next=p.type==='water'&&isRoad(tile.type)?'bridge':p.type;
 if(pastureReservation(p.x,p.y)&&!['grass','sand','road','bridge'].includes(next))return false;
 if(tile.streetLamp&&!['grass','sand','road','bridge'].includes(next))return false;
 return !(tile.type==='water'&&['tree','rock'].includes(next));
}
function terrainSignature(tile,fields){return JSON.stringify(fields.map(k=>[k,tile[k]??null]))}
function terrainHistoryApply(command,undo){
 if(command.world!==world)return false;const occupied=occupiedCells();
 for(const e of command.entries){if(!inside(e.x,e.y)||terrainSignature(at(e.x,e.y),e.fields)!==terrainSignature(undo?e.after:e.before,e.fields))return false;const source=undo?e.before:e.after;if(e.fields.includes('type')&&(blocked.includes(source.type)||source.urbanObstacle)&&(occupied.has(e.y*W+e.x)||housingReservation(e.x,e.y)||pastureReservation(e.x,e.y)))return false}
 for(const e of command.entries){const tile=at(e.x,e.y),source=undo?e.before:e.after;for(const key of e.fields){if(Object.hasOwn(source,key))tile[key]=source[key];else delete tile[key]}}
 invalidate();return true;
}
function undoTerrain(redo=false){
 if(mode!=='god'||room||transitioning||jumping||simulationBusy||terrainEditor.stroke||$('saveManager').open||$('shop').open)return false;
 const from=redo?terrainEditor.redo:terrainEditor.history,to=redo?terrainEditor.history:terrainEditor.redo,command=from.at(-1);if(!command)return false;
 if(!terrainHistoryApply(command,!redo)){$('terrainNotice').textContent='這一筆之後已有生產或建設，保留目前世界，無法復原。';return false}
 from.pop();to.push(command);$('terrainNotice').textContent=redo?'已重做這筆地形。':'已復原這筆地形。';refreshTerrainEditorUI();return true;
}
function paintTerrainDab(x,y){
 const stroke=terrainEditor.stroke;if(!stroke||stroke.world!==world)return;let count=0;
 for(const p of terrainBrushCells(x,y)){
  if(stroke.entries.size>=1024)break;if(!terrainCellAllowed(p,stroke.occupied))continue;
  const tile=at(p.x,p.y),fields=zoneBrush?['zone']:['type','growth','stock','city','streetLamp','bridgeAxis','cropId','cropLocked','urbanRole','urbanFeature','urbanObstacle','urbanHub'];
  const key=p.x+','+p.y,before=Object.fromEntries(fields.filter(k=>tile[k]!==undefined).map(k=>[k,tile[k]]));
  if(zoneBrush)tile.zone=zoneBrush;
  else{
   const crossing=p.type==='water'&&isRoad(tile.type)||p.type==='road'&&['water','bridge'].includes(tile.type),type=crossing?'bridge':p.type;
   releaseUrbanTile(tile);
   Object.assign(tile,{type,growth:0,stock:24,city:cityAt(p.x,p.y),streetLamp:!!tile.streetLamp&&['grass','sand','road','bridge'].includes(type)});
   if(type==='bridge')tile.bridgeAxis=tile.bridgeAxis||crossingAxis(p.x,p.y);else delete tile.bridgeAxis;
   delete tile.cropId;delete tile.cropLocked;
  }
  const after=Object.fromEntries(fields.filter(k=>tile[k]!==undefined).map(k=>[k,tile[k]]));
  if(terrainSignature(before,fields)===terrainSignature(after,fields))continue;
  const old=stroke.entries.get(key);stroke.entries.set(key,{x:p.x,y:p.y,fields,before:old?.before||before,after});count++;
 }
 if(count)invalidate();stroke.last={x,y};$('terrainNotice').textContent='本筆已整理 '+stroke.entries.size+' 格'+(stroke.entries.size>=1024?'，放開後可繼續。':'；建築、入口及居民位置會保留。');
}
function beginTerrainStroke(x,y){
 if(!terrainBrushActive())return false;if(terrainEditor.world!==world){resetTerrainHistory();terrainEditor.world=world}
 terrainEditor.occupied=null;terrainEditor.stroke={world,paused,entries:new Map(),occupied:terrainOccupied(),last:{x,y}};paused=true;suppressMapClick=true;paintTerrainDab(x,y);return true;
}
function finishTerrainStroke(cancel=false){
 const s=terrainEditor.stroke;if(!s)return;
 if(s.entries.size){const command={world:s.world,entries:[...s.entries.values()]};if(cancel)terrainHistoryApply(command,true);else{terrainEditor.history.push(command);if(terrainEditor.history.length>12)terrainEditor.history.shift();terrainEditor.redo=[]}}
 terrainEditor.stroke=null;paused=s.paused;suppressMapClick=true;refreshTerrainEditorUI();
}
function refreshTerrainEditorUI(){
 if(!$('terrainBrushPanel'))return;$('terrainBrushPanel').hidden=mode!=='god'||!!room;
 $('terrainUndo').disabled=!terrainEditor.history.length||!!terrainEditor.stroke||jumping||simulationBusy;
 $('terrainRedo').disabled=!terrainEditor.redo.length||!!terrainEditor.stroke||jumping||simulationBusy;
}
function setupTerrainBrushUI(){
 const panel=document.createElement('section');panel.id='terrainBrushPanel';panel.className='terrain-brush-panel';
 panel.innerHTML='<label>筆刷範圍<select id="terrainSize"><option value="1">1 格</option><option value="3">3 格</option><option value="5">5 格</option><option value="9">9 格</option></select></label><label>形狀<select id="terrainShape"><option value="circle">圓形</option><option value="square">方形</option></select></label><button id="terrainUndo">復原地形</button><button id="terrainRedo">重做地形</button><span id="terrainNotice" role="status">選地形後拖曳繪製；觀察工具拖曳可移動鏡頭，空白鍵或中鍵也可拖曳。</span>';
 if(typeof $('tools').after==='function')$('tools').after(panel);else $('panel-policy').append(panel);
 $('terrainSize').value='1';$('terrainShape').value='circle';$('terrainSize').onchange=()=>{const n=Number($('terrainSize').value);terrainEditor.size=[1,3,5,9].includes(n)?n:1};$('terrainShape').onchange=()=>terrainEditor.shape=$('terrainShape').value==='square'?'square':'circle';$('terrainUndo').onclick=()=>undoTerrain();$('terrainRedo').onclick=()=>undoTerrain(true);
 canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||mode!=='god'||room||jumping||transitioning||simulationBusy)return;
  canvas.focus({preventScroll:true});
  if(e.button===1||e.button===2||terrainEditor.space||tool==='inspect'&&!zoneBrush){const r=canvas.getBoundingClientRect();terrainEditor.pan={id:e.pointerId,x:e.clientX,y:e.clientY,camX:cam.x,camY:cam.y,sx:40/(cam.z*r.width),sy:24/(cam.z*r.height),moved:false};canvas.setPointerCapture(e.pointerId);return}
  if(e.button!==0)return;const p=terrainPointer(e);if(beginTerrainStroke(p.x,p.y)){canvas.setPointerCapture(e.pointerId);e.preventDefault()}
 });
 canvas.addEventListener('pointermove',e=>{
  if(!e.isPrimary)return;const p=terrainPointer(e);terrainEditor.hover=p;
  const pan=terrainEditor.pan;if(pan?.id===e.pointerId){if(Math.hypot(e.clientX-pan.x,e.clientY-pan.y)>4)pan.moved=true;if(pan.moved){suppressMapClick=true;cam.x=clamp(pan.camX-(e.clientX-pan.x)*pan.sx,0,W);cam.y=clamp(pan.camY-(e.clientY-pan.y)*pan.sy,0,H)}return}
  const stroke=terrainEditor.stroke;if(!stroke)return;const previous=stroke.last,distance=Math.max(Math.abs(p.x-previous.x),Math.abs(p.y-previous.y)),steps=Math.min(64,distance);
  for(let i=1;i<=steps;i++)paintTerrainDab(Math.round(previous.x+(p.x-previous.x)*i/steps),Math.round(previous.y+(p.y-previous.y)*i/steps));
 });
 const release=e=>{if(terrainEditor.pan?.id===e.pointerId){suppressMapClick=terrainEditor.pan.moved||e.button!==0;terrainEditor.pan=null}finishTerrainStroke();if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId)};
 canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',e=>{finishTerrainStroke(true);terrainEditor.pan=null});canvas.addEventListener('pointerleave',()=>{if(!terrainEditor.stroke&&!terrainEditor.pan)terrainEditor.hover=null});
 canvas.addEventListener('contextmenu',e=>{if(mode==='god')e.preventDefault()});
 window.addEventListener('keydown',e=>{if(mode!=='god'||e.altKey||$('saveManager').open||$('shop').open||['INPUT','SELECT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(e.code==='Space'&&!e.ctrlKey&&!e.metaKey){terrainEditor.space=true;e.preventDefault()}if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();undoTerrain(e.key.toLowerCase()==='y'||e.shiftKey)}if(e.key==='Escape')finishTerrainStroke(true)});
 window.addEventListener('keyup',e=>{if(e.code==='Space')terrainEditor.space=false});window.addEventListener('blur',()=>{terrainEditor.space=false;finishTerrainStroke();terrainEditor.pan=null});
}
function drawTerrainBrushPreview(view){
 if(!terrainBrushActive()||!terrainEditor.hover)return;const occupied=terrainOccupied();ctx.save();ctx.lineWidth=1;ctx.globalAlpha=.65;
 for(const p of terrainBrushCells(terrainEditor.hover.x,terrainEditor.hover.y)){if(!inside(p.x,p.y))continue;ctx.strokeStyle=terrainCellAllowed(p,occupied)?'#ffe39b':'#d77b70';ctx.strokeRect((p.x-view.x)*S*cam.z+.5,(p.y-view.y)*S*cam.z+.5,S*cam.z-1,S*cam.z-1)}ctx.restore();
}
